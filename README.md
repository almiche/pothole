# Pothole

[Play in your browser](https://almiche.github.io/pothole/)

Drive a crew-cab dually through Montréal, take a shortcut over a ramp and fix a crater before the clock runs out. This playable prototype runs on Three.js and Rapier.

## Play

Tap **Play** or press Enter to begin. Music is on by default. Use the menu to mute, change season, try the powder course, or turn automatic throttle off.

- Slide the steering control or use A/D or the arrow keys. The truck slides through fast turns and straightens when you let go.
- **GO** or W adds power. Brake with Space. Hold the touch brake to reverse, or use S. Tap GO to resume cruising after a stop.
- **Boost** or B adds speed. **Drift** or Shift holds a longer slide.
- Tap **Repair** to jump to the work site, or stop at the marked site and press E. Clear debris, spread the fill and tamp it level.
- **Reset** or R returns the truck to the starting street.

## Optional steering test

Open the [phone steering test](https://almiche.github.io/pothole/controls/) to compare relative thumb drag with opt-in tilt. Sensor input stays on your device. These inputs affect only the test page. Run `node controls.test.mjs` from `game/` for simulated orientation and permission checks.

## Development

Use Node.js 24. From `game/`, run `npm ci` and `npm run dev`. Run `npm run build` for a type-checked production build. Assets resolve relative to the deployment directory.

For browser checks, install Chromium with `npx playwright install chromium` and serve the build with `npx vite preview --port 4196`. From another terminal in `game/`, run `npm test`, `node verify.mjs` and `node quality.mjs`. These cover the title, audio signal, automatic driving, braking, slides, jumps, boundaries, winter and timed repair.

## Publishing

Each push to `main` runs [Deploy Pothole](../../actions/workflows/pages.yml). It installs the locked dependencies, builds the game and publishes only `game/dist` to GitHub Pages. A failed build leaves the last successful deployment online.

Audio credits and the FluidR3 distribution notice are in [game/public](game/public/).
