# Pothole Montréal

[Play in your browser](https://almiche.github.io/pothole/)

A masked road crew, a dually and an unexplained stack of duplicate invoices. Drive through Montréal and give the next bus a smoother ride. Built with Three.js and Rapier.

## Drive

Tap **Play** or press Enter. The truck cruises automatically. Use the menu to change season, music, graphics quality, tilt or automatic throttle.

- Drag from the middle of the steering pad or press either arrow. On a keyboard use A/D or the arrow keys.
- Tap **Gas** or W to resume cruise. Hold for full throttle. **Brake** or Space cancels cruise and stops the truck. Once stopped, release and hold **Back** to reverse, or use S.
- **Boost** or B adds speed. Hard turns drift automatically. Shift extends the slide on a keyboard. Hard steering trims boost speed so the truck can take a corner.
- Follow the arrow to the yellow parking bay and stop facing east. Press E or **Start job**. **Repair** can take you straight there for the fuel cost of the trip.
- **Depot** or G takes three seconds to restore the 60 L tank and 1,700 L asphalt load. Boost burns extra fuel. **Reset** or R returns you to the start with your existing supplies.
- **Briefing** or I opens your current call. Fourteen story calls and four optional goals share a rotating set of four work sites. The holes change when you revisit a site. Retry keeps the same shape. The route, completed surfaces, supplies and respect save in the current browser.
- Patrols start automatically on calls 3, 6, 9 and 13 and after roadside jobs if you have enough fuel. The patrol can catch you at cruising speed. Build a 55 m lead for 1.35 seconds and cover at least 155 m. Try **Patrol run** in the menu.
- Tap **Tar** or press X on the road to drop a slick behind the truck. Each drop uses 45 L of asphalt. You get two per chase with five seconds between drops. Watch the rear view for a skid and boost away.
- Capture costs three respect. At City Hall, tap **Break** or press Space on green to leave a small pothole and recover one respect per strike. After three cuts, follow **Lead** to a witness. M. Quota, Mme Flash, the Baron du sel and La Signataire each have a different racket. Earn silver or better and meet the witness’s target for 12 bonus REP. Pending leads survive a reload.

## Around town

Play opens with a skippable wheel-to-skyline flyover. Replay scene shows the current call’s three story panels, including Lise’s morning bus ride on call one. Tap **Skip** or press Escape, Space or Enter. Use **Replay scene** in the menu to see the current one again. The final sequence follows the fourteenth call. Watch for bricks from the city truck, slick loading areas and a visitor from orbit.

Green pavement chevrons and the SOS arrow follow the street network to the latest call. A translucent green column marks each waiting resident. Within 16 metres, tap the yellow message or **Fix here** to help early. At the green tube the game pauses. Choose **Start repair** (E) or **Keep driving** (Escape). Drive away and return to get the prompt again. Away from a resident, **Repair** takes you to the story job. Four roadside jobs rotate independently of the campaign and refresh away from the player. Rush hour brings heavier, slower traffic during each three-minute driving cycle.

The driving grid compresses downtown Montréal. Try the shorter passages at Square-Victoria, Jeanne-Mance and De La Gauchetière. Look for Humaniti’s hotel bridge between René-Lévesque and Viger, near De Bleury. The Olympic Stadium and Biodôme, Mount Royal, Habitat 67, the Biosphère and Jacques Cartier Bridge are skyline scenery beyond the driving perimeter.

Look for the BIXI kiosk on the right past the first repair bay. Nine stations serve six bike circuits, with individual riders and three road cycling pelotons. Starting positions, colours and pace vary by session. The racks and riders are scenery. The pickup remains the playable vehicle.

Civilian traffic brakes and queues behind a blocked lane. During an impact the simulation separates the car from the pickup every physics step, including while the car is skidding back toward its lane.

Open **Garage** in the menu to visit the shop. You can also drive to the depot and tap **Garage** when nearby. Repair grades, SOS bonuses and escapes earn spendable REP. Improving a repair on retry pays the difference. Buy fuel and boost upgrades, a better blower, extra work time, a rocket tamper or a boost-powered glide. Purchases save in this browser and leave your public respect intact.

## Repair

The 75-second clock starts when the cones are in place. Night shift adds ten seconds.

1. Sweep debris with a finger, the mouse or the blower controls. On a keyboard, hold Space and aim with WASD or the arrows.
2. Each hole splits into four to eight pockets. Hold **Load**, Space or the highlighted pocket and release when the white marker reaches green. A short pour needs a top-up. Orange means a bump. **Skim** or X recovers 80% of the excess before compaction. **Refill** or F costs ten seconds.
3. The tamper moves to each pocket automatically. Tap **Hit** or press Space on green to pack it in one strike. Misses need extra hits. **Tamp** and **Fill** or Q switch tools manually. Every third consecutive accurate load or hit adds up to two seconds. Gold with a streak at least as long as the pocket count pays four extra REP.
4. Tap **Finish** or press Enter to watch the road test. The car responds to the same surface you built. Your grade combines coverage, flatness, compaction and the deadline. Retry with R or advance with Enter.

## Phone steering

In the menu, tap **Enable tilt**, grant permission if prompted and hold the phone steady in your driving position. Tap **Recenter** to recalibrate. Touch steering takes over when you touch the pad. Motion is opt-in, local to your device and experimental. The [standalone steering test](https://almiche.github.io/pothole/controls/) can also simulate different angles.

## Development

Use Node.js 24. From `game/`, run `npm ci` and `npm run dev`. Run `npm run build` for a type-checked production build. Assets resolve relative to the deployment directory.

- Run `node --experimental-transform-types geometry.mjs` to check 256 generated basins, saved geometry, material conservation and suspension. Run `node controls.test.mjs` for the standalone input checks.
- Install Chromium with `npx playwright install chromium` and serve the build with `npx vite preview --port 4196`. From another terminal in `game/`, run `node test.mjs`, `node verify.mjs`, `node turns.mjs`, `node quality.mjs`, `node sequence.mjs`, `node repair-check.mjs`, `node repair-check.mjs --lead`, `node pursuit-check.mjs`, `node route.mjs`, `node phone.mjs`, `node playtest.mjs`, `node slide.mjs`, `node cinema.mjs`, `node incidents.mjs`, `node campaign-check.mjs`, `node traffic-check.mjs` and `node cycling-check.mjs`. The browser checks can also target a deployed build using a `SITE` URL with its trailing slash. Motion events in these checks are simulated.

## City references

The street grid is compressed for gameplay. The models draw on the [Palais des congrès](https://aedifica.com/fr/projets/palais-des-congres-montreal), [Hydro-Québec headquarters](https://www.hydroquebec.com/renovations-siege-social/), [Sainte-Catherine Ouest redevelopment](https://montreal.ca/sujets/projet-sainte-catherine-ouest) and [De Bleury street views](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=45.5063873,-73.5671002). All new geometry is built in Three.js.

## Publishing

Each push to `main` runs [Deploy Pothole](https://github.com/almiche/pothole/actions/workflows/pages.yml). It installs the locked dependencies, builds the game and publishes only `game/dist` to GitHub Pages. A failed build leaves the last successful deployment online.

Audio credits and the FluidR3 distribution notice are in [game/public](game/public/).
