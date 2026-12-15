import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const ROOT = path.resolve(process.cwd());
const config = JSON.parse(fs.readFileSync(path.join(ROOT, 'config/shots.json'), 'utf8'));
const { width, height, fps, duration } = config.meta;
const totalFrames = Math.round(duration * fps);

const outDir = path.join(ROOT, 'output');
fs.mkdirSync(outDir, { recursive: true });
const audioPath = path.join(outDir, 'master_audio.wav');
const videoOut = path.join(outDir, 'vapor-cone-9x16.mp4');

// 1. Start Vite preview/dev server
const vite = spawn('npx', ['vite', '--port', '4173', '--strictPort'], {
  cwd: ROOT,
  stdio: 'pipe',
});

await new Promise((resolve, reject) => {
  const timeout = setTimeout(() => reject(new Error('Vite startup timed out')), 20000);
  vite.stdout.on('data', (chunk) => {
    if (chunk.toString().includes('4173')) {
      clearTimeout(timeout);
      resolve();
    }
  });
  vite.stderr.on('data', (d) => process.stderr.write(d));
});

console.log(`[render] Vite ready. Capturing ${totalFrames} frames (${width}x${height} @ ${fps}fps)...`);

// 2. Launch headless Chromium with WebGL SwiftShader/ANGLE support for GitHub Actions Ubuntu runners
const browser = await chromium.launch({
  headless: true,
  args: [
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-webgl',
    '--ignore-gpu-blocklist',
    '--no-sandbox',
  ],
});

const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
await page.goto('http://localhost:4173/?render=1', { waitUntil: 'networkidle' });
await page.waitForFunction(() => typeof window.__setRenderTime === 'function');

// 3. Pipe raw PNG frames directly into FFmpeg (zero temp-disk bloat!)
const ffmpegArgs = [
  '-y',
  '-f', 'image2pipe',
  '-vcodec', 'png',
  '-framerate', String(fps),
  '-i', '-',
];

if (fs.existsSync(audioPath)) {
  ffmpegArgs.push('-i', audioPath);
}

ffmpegArgs.push(
  '-c:v', 'libx264',
  '-pix_fmt', 'yuv420p',
  '-preset', 'medium',
  '-crf', '18',
  '-movflags', '+faststart'
);

if (fs.existsSync(audioPath)) {
  ffmpegArgs.push('-c:a', 'aac', '-b:a', '192k', '-shortest');
}

ffmpegArgs.push(videoOut);

const ffmpeg = spawn('ffmpeg', ffmpegArgs, { stdio: ['pipe', 'inherit', 'inherit'] });

try {
  for (let frame = 0; frame < totalFrames; frame++) {
    const t = frame / fps;
    await page.evaluate((timeSec) => window.__setRenderTime(timeSec), t);
    const pngBuffer = await page.screenshot({ type: 'png' });
    if (!ffmpeg.stdin.write(pngBuffer)) {
      await new Promise((res) => ffmpeg.stdin.once('drain', res));
    }
    if (frame % 150 === 0 || frame === totalFrames - 1) {
      console.log(`[render] Frame ${frame + 1}/${totalFrames} (${((frame + 1) / totalFrames * 100).toFixed(1)}%)`);
    }
  }
} finally {
  ffmpeg.stdin.end();
  await new Promise((resolve, reject) => {
    ffmpeg.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`FFmpeg exited ${code}`))));
  });
  await browser.close();
  vite.kill('SIGTERM');
}

console.log(`[render] Done! Exported: ${videoOut}`);
