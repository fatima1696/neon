# Transonic Vapor Cone — 9:16 3D Explainer (GitHub Actions Ready)

An original, copyright-safe 66-second vertical (`1080x1920`, 30 fps) Three.js explainer video explaining how transonic fighter jet vapor cones form — built for one-click cloud rendering on GitHub Actions.

## What Was Changed for Originality
- **Original Script**: Completely rewritten narration in a fresh second-person explainer voice.
- **Original 3D Jet**: Custom procedural swept-delta canard interceptor (replaces the reference F/A-18).
- **Original Visual Design**: Dark aerospace telemetry slate, cyan/coral-amber accents, radial barometric ring + vertical thermal column, and twilight ocean-to-desert transition (removes blue grid, hazard stripes, and baked-in watermarks).
- **Clean Frames**: No baked-in captions or social UI chrome; timed subtitles are exported separately as `output/captions.srt`.

## Render on GitHub (No Local GPU Needed)
1. Create a new GitHub repository and upload all files from this folder (including `.github/workflows/render.yml`).
2. Open the **Actions** tab in your GitHub repository.
3. Select **Render 9x16 Vapor Cone Explainer** and click **Run workflow**.
4. Once complete, download `vapor-cone-9x16-video` from the **Artifacts** section (`vapor-cone-9x16.mp4` + `captions.srt`).

## Local Preview & Render
```bash
npm install
npx playwright install chromium
pip install -r requirements.txt

# Live interactive browser preview
npm run dev

# Full audio + 1080x1920 MP4 export
npm run render:full
```
