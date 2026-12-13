# Pothole Montréal

[Play in your browser](https://almiche.github.io/pothole/)

A masked road crew, a dually and an unexplained stack of duplicate invoices. Drive through Montréal and give the next bus a smoother ride. Built with Three.js and Rapier.

## Drive

Tap **Play** or press Enter. The truck cruises automatically. Use the menu to change season, music, graphics quality, tilt or automatic throttle.

- Drag from the middle of the steering pad or press either arrow. On a keyboard use A/D or the arrow keys.
- **GO** or W accelerates. **Brake** or Space stops cruise. Hold the touch brake to reverse, or use S. Press GO to resume.
- **Boost** or B adds speed. **Drift** or Shift holds a longer slide. Hard steering trims boost speed so the truck can take a corner.
- Follow the arrow to the yellow parking bay and stop facing east. Press E or **Start job**. **Repair** can take you straight there for the fuel cost of the trip.
- **Depot** or G takes three seconds to restore the 60 L tank and 1,700 L asphalt load. Boost burns extra fuel. **Reset** or R returns you to the start with your existing supplies.
- **Briefing** or I opens your current call. Fourteen story calls and four optional goals share a rotating set of four work sites. The holes change when you revisit a site. Retry keeps the same shape. The route, completed surfaces, supplies and respect save in the current browser.
- A patrol follows every second call if there is enough fuel. Build a lead of 40 metres and keep driving, or sustain a smaller lead over a longer route. Capture costs three respect and sends you to the depot. Try **Patrol run** in the menu.

## Repair

The 75-second clock begins once the crew is ready. Drag on the street to aim and work, or move with WASD and the arrows and hold Space. Touch controls also work without dragging.

1. Sweep through the debris with the blower.
2. Pour in short passes. Blue needs more mix, green is level and orange will leave a bump. **Skim** or X recovers 80% of loose excess near the cursor. An emergency refill costs ten seconds. Tap **Refill** or press F.
3. Use **Tamp** or Q. Tap the surface or hit Space on the lime pulse. Every third consecutive accurate hit on loose mix adds two seconds. Switch back with **Fill** or Q.
4. Tap **Finish** or press Enter to watch the road test. The car responds to the same surface you built. Your grade combines coverage, flatness, compaction and the deadline. Retry with R or advance with Enter.

## Phone steering

In the menu, tap **Enable tilt**, grant permission if prompted and hold the phone steady in your driving position. Tap **Recenter** to recalibrate. Touch steering takes over when you touch the pad. Motion is opt-in, local to your device and experimental. The [standalone steering test](https://almiche.github.io/pothole/controls/) can also simulate different angles.

## Development

Use Node.js 24. From `game/`, run `npm ci` and `npm run dev`. Run `npm run build` for a type-checked production build. Assets resolve relative to the deployment directory.

- Run `node --experimental-transform-types geometry.mjs` to check 256 generated basins, saved geometry, material conservation and suspension. Run `node controls.test.mjs` for the standalone input checks.
- Install Chromium with `npx playwright install chromium` and serve the build with `npx vite preview --port 4196`. From another terminal in `game/`, run `node test.mjs`, `node verify.mjs`, `node turns.mjs`, `node quality.mjs`, `node sequence.mjs`, `node route.mjs`, `node phone.mjs` and `node playtest.mjs`. The browser checks can also target a deployed build using a `SITE` URL with its trailing slash. Motion events in these checks are simulated.

## Publishing

Each push to `main` runs [Deploy Pothole](https://github.com/almiche/pothole/actions/workflows/pages.yml). It installs the locked dependencies, builds the game and publishes only `game/dist` to GitHub Pages. A failed build leaves the last successful deployment online.

Audio credits and the FluidR3 distribution notice are in [game/public](game/public/).
