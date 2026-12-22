# Cape Town handling playtest

[Play the prototype](https://taxi-rush-beryl.vercel.app/) · [Return to the project](../../README.md)

Drive the white minibus ahead of the gold and violet rivals. The 2.16 km loop compresses six areas of Cape Town. It is a fictional route for testing controls, obstacles and sightlines. Every scene uses placeholder geometry. The screenshots show the playable Three.js build in Chromium at 844 × 390 or 390 × 844.

[Watch the 16-second gameplay clip](https://taxi-rush-beryl.vercel.app/cape-town-playtest.mp4) · [MP4 in the repo](../../public/cape-town-playtest.mp4)

The silent clip cuts between three parts of one scripted lap. Watch the opening overtake, the narrowing road in Woodstock at 6 seconds and the approach to the Foreshore jump at 11 seconds. Chromium rendered the game at fixed intervals for the recording.

If a browser cannot start WebGL 2, the menu shows a still of the starting grid and a **Watch gameplay** link. Try the game link in a standalone browser to drive. The video downloads only when opened.

## A lap on a phone

### Salt River and Woodstock

Start with your thumb resting on the road near the bottom. A short downward movement should leave your speed alone. Drag slowly sideways, hold the new line and reverse. The taxi should settle between the painted markings without snapping. Try boosting while steering past the courier. Look for the lime **BOOSTING** label above your speed, exhaust jets and a falling charge gauge.

![Boosting past the market toward a gap between traffic and roadworks](woodstock-boost.png)

### Foreshore

Try the flyover once at cruising speed and again with boost before the arrows. Watch the landing as you clear the cars underneath. The automatic launch keeps the gap reachable. Steering is less responsive in the air.

![A minibus above crossing traffic with the landing visible ahead](foreshore-jump.png)

### Harbour, Sea Point and Civic Centre

At the harbour, aim toward the cones on the left, then steer away. The first intentional reversal should pull the taxi off the barrier. The chevrons point toward the open side. Before the finish, compare following a bus with overtaking it closely. A clean close pass gives up to 10% of a full boost gauge after you clear the other vehicle.

![Roadworks narrowing the harbour bend beside the cranes](harbour-works.png)

## Current control settings

| Input | Activation | Release |
| --- | --- | --- |
| Steering | More than 12 CSS pixels at the start or on reversal | Lift to stop commanding a turn |
| Boost | Swipe up 28–40 px, hold still in the upper third for 0.23 s or use Boost | Return to within 14 px of the starting height after a swipe, or lift |
| Brake | Pull down 56–70 px or hold Brake | Return to within 28 px or lift |
| Flick | Finish a vertical swipe in under 0.28 s | Boost lasts 0.85 s and braking lasts 0.48 s |

The thresholds scale with screen size. A stationary thumb in the lower third never applies the brake by itself. Both pedals support a second thumb. Brake takes priority if both are pressed. Pause or switch apps to clear all inputs. Restart from the pause screen to repeat the opening without waiting for the finish.

## Handling and camera checks

On a straight at 29 m/s, a 60 px drag in a 390 px viewport selected a line 2.79 m away. With the revised steering the taxi moved 0.98 m in the first 200 ms, overshot the target by 6 cm and stayed within 10 cm of the chosen line after 0.53 s. The steering test also holds a steady bend with five pixels of simulated thumb movement in either direction.

In portrait, the camera turns partly toward the taxi and widens the field of view. The framing tests project the van's corners near both kerbs and during turns. They also check that the centre of the road stays in frame 35 m ahead. Verify obstacle visibility with your own thumbs on screen.

<img src="portrait-woodstock.png" alt="Portrait view of a taxi boosting towards roadworks with another minibus and courier ahead" width="260">

The finish screen reports place, time, pickups, close passes and impacts. Timing records last until you reload. Retry to compare different lines through the same traffic. A visit to another app pauses the race. If the browser temporarily drops WebGL, the game waits for the 3D view to recover before it enables Resume.

## Replay a clean lap

Run `node --test --test-name-pattern=replays input.test.js` to check the full course after changing the steering, traffic or timing. The [recorded inputs](../../input.test.js) hold Boost with one thumb and make 27 timed drags with the other. They go through the same pointer handlers and fixed physics steps as the game. Each screen orientation has its own drag distances.

The scripted driver finished first in **60.35 seconds** with **21 pickups and zero impacts**. The finish time and totals were identical at 30, 60 and 120 simulated frames per second in both orientations. This establishes that a clean route exists. The next check is how comfortably a person can spot the gaps and make those turns on a phone.

## What to report

Send the phone model, orientation, district and approximate distance remaining. For handling, describe the thumb movement and what the taxi did. For traffic, note whether you could see the warning and an escape route soon enough. For the flyover, note when you first saw the landing.

## Browser measurements

The same scripted input was sampled at 27 points through each version in Chromium with software WebGL at 844 × 390. The test includes launch, takeoff and landing, then recreates the race 12 times without remounting the canvas. Values are per sampled frame except for memory counts.

| Metric | Earlier circuit (`58f34b5`) | Six-section circuit |
| --- | ---: | ---: |
| Mean draw calls | 107.6 | 32.9 |
| Peak draw calls | 149 | 42 |
| Mean triangles | 68,571 | 46,143 |
| Peak triangles | 69,208 | 60,450 |
| Geometries after warmup and 12 restarts | 42 → 42 | 22 → 22 |

The expanded circuit kept the canvas at the requested size when rotating from 844 × 390 to 375 × 812 and back. The checks found no uncaught errors, lost contexts or shader errors. SwiftShader logged GPU readback stalls, so these results describe rendering workload only.

Chromium touch tests covered a 39 px downward drift, a 60 px brake pull in landscape, release, boost, two-thumb steering, cancellation, pause and rotation to portrait. The layout checks covered 18 viewport sizes. A separate forced WebGL interruption paused the timer and required a deliberate resume after recovery.

Run `npm test` for the simulation and gesture checks, then `npm run build` to create the production bundle. The [WebDev 3D skills](https://github.com/MathDestruction/webdev-3d-skills) guided the separation of controls and rendering, geometry reuse, and WebGL checks. Desktop emulation cannot establish real phone frame rates or how the controls feel on a physical touchscreen.
