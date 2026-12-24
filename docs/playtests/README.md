# Cape Town handling playtest

[Play the prototype](https://taxi-rush-beryl.vercel.app/) · [Return to the project](../../README.md)

Drive the white minibus ahead of the gold and violet rivals. The 2.16 km loop compresses six areas of Cape Town. It is a fictional route for testing controls, obstacles and sightlines. Every scene uses placeholder geometry. The screenshots show the playable Three.js build in Chromium at 844 × 390 or 390 × 844.

[Watch the earlier 16-second gameplay clip](https://taxi-rush-beryl.vercel.app/cape-town-playtest.mp4) · [MP4 in the repo](../../public/cape-town-playtest.mp4)

This clip predates the lower camera. It cuts between three parts of one scripted lap. Watch the opening overtake, the narrowing road in Woodstock at 6 seconds and the approach to the Foreshore jump at 11 seconds. Chromium rendered the game at fixed intervals for the recording.

If a browser cannot start WebGL 2, the menu shows a still of the starting grid and a **Watch gameplay** link. Try the game link in a standalone browser to drive. The video downloads only when opened.

## Traffic and fares

This is the Phase 5 handling prototype. Check for **3 optional fares** on the start screen. The vehicle and street shapes are still placeholders. The camera, free steering, pedals and 2.16 km route are unchanged.

| What to try | What to look for |
| --- | --- |
| Watch the first pothole, about 93 m after the start | A yellow triangle floats over the hazard. Coral means your current lateral position overlaps the hit area. Steer until it turns yellow. The broken black and yellow rim allows a small graze. |
| Keep right through the opening bend | A stack of orange cargo sits about 129 m from the grid. There are six stacks in total. Hitting one breaks it and costs speed. Boost reduces the penalty. |
| Follow a courier, hatchback or bus | Of the 39 civilian vehicles, 14 are couriers, 15 are cars, six are buses and four are bakkies. Watch for a flashing indicator before a planned change of line. Some buses pull over to the left, slow down and indicate before pulling back out. |
| Compare a close pass, a scrape and a direct hit | A clean close pass earns up to 10% boost. A hard rear hit can spin a bike clear. Catch a hatchback squarely at over 112 km/h under boost to knock it aside. Either spin counts as an impact. Bakkies and buses still require steering around. |
| Find a waving commuter | A blue prompt temporarily replaces the district and distance. Follow the indicated side and slow to 80 km/h or below inside the marked bay. Each fare earns up to 35% of a full boost gauge, once. Skipping one has no direct penalty. |

The three optional bays end around 274 m on the right in Salt River, 754 m on the left in Woodstock and 1,683 m on the right in Sea Point. Each bay is 24 m long. Try braking just before the first blue markings. Pause to check your fare count. Compare finishing time, fares, bolts, close passes and impacts after two runs.

### Racing the other taxis

The gold and violet taxis have different cruising speeds. They accelerate to close a gap and ease off when they pull ahead. Both need lightning bolts for their fastest bursts. The top-left display gives your lead in metres when you are first, or the gap to the next place. **Done** means that rival has crossed the finish line.

Two scripted routes in [input.test.js](../../input.test.js) check that a clean win is possible with either strategy.

| Route | Time | Bolts | Close passes | Impacts |
| --- | ---: | ---: | ---: | ---: |
| Hold boost and skip the bays | 59.658 s | 22 | 0 | 0 |
| Switch the second thumb to brake in each bay | 59.725 s | 21 | 1 | 0 |

The first route replays at 30, 60 and 120 Hz in both orientations. The all-fares route uses a 30 Hz portrait recording. A separate [rival check](../../rivals.test.js) holds boost without steering and finishes third. The times describe specific inputs. The small difference between the two winning runs is not a general estimate of the cost of a fare.

### Rendering checks

Chromium with software WebGL sampled 51 frames of a simulated lap at 844 × 390 with a 1.5× drawing buffer. The counters include the boost pass. Draw calls averaged 35.7 and peaked at 48. Triangle counts averaged 46,996 and peaked at 65,675. After warmup, the renderer stayed at 33 geometries, one texture and ten shader programs through 12 restarts. The canvas fit after rotation to 375 × 812 and back. These figures describe rendering work. Phone frame rate and thumb feel still need physical-device testing.

## Camera comparison

These captures hold position and traffic fixed in Woodstock. The first image in each pair shows 104 km/h at cruise and the second shows 135 km/h under boost. The camera sits 3.75 metres above a flat road. A steering change lets the taxi move sideways before the camera catches up. On the flyover the view rises to reveal the landing.

<img src="portrait-cruise.png" alt="Portrait cruise" width="45%"> <img src="portrait-woodstock.png" alt="Portrait boost" width="45%">

![Landscape cruise](landscape-cruise.png)
![Landscape boost](woodstock-boost.png)

Boost pulls the camera back by 48 cm and adds 7.5 degrees to the vertical field of view, on top of the speed adjustment. Radial blur increases toward the edges. Follow the road through the middle of the screen and check whether you can still spot the courier and the first narrowing barrier. System reduced motion disables the blur, lateral lag and boost zoom.

## A lap on a phone

### Salt River and Woodstock

Start with your thumb resting on the road near the bottom. A short downward movement should leave your speed alone. Drag slowly sideways, hold the new line and reverse. The taxi should settle between the painted markings without snapping. Try boosting while steering past the courier. Look for the lime **BOOSTING** label above your speed, exhaust jets and a falling charge gauge.

### Foreshore

Try the flyover once at cruising speed and again with boost before the arrows. Watch the landing as you clear the cars underneath. The automatic launch keeps the gap reachable. Steering is less responsive in the air.

![A minibus above crossing traffic with the landing visible ahead](foreshore-jump.png)

### Harbour, Sea Point and Civic Centre

At the harbour, aim toward the cones on the left, then steer away. The first intentional reversal should pull the taxi off the barrier. The chevrons point toward the open side. Before the finish, compare following a bus with overtaking it closely. A clean close pass gives up to 10% of a full boost gauge after you clear the other vehicle.

![Earlier camera view of roadworks narrowing the harbour bend beside the cranes](harbour-works.png)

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

In portrait, the camera limits lateral movement and widens the field of view. The framing tests project the van's corners near both kerbs and during turns. They also check that the centre of the road stays in frame 35 m ahead. Verify obstacle visibility with your own thumbs on screen.

The finish screen reports place, time, pickups, close passes and impacts. Timing records last until you reload. Retry to compare different lines through the same traffic. A visit to another app pauses the race. If the browser temporarily drops WebGL, the game waits for the 3D view to recover before it enables Resume.

## Replay a clean lap

Run `node --test --test-name-pattern=replays input.test.js` to check the full course after changing the steering, traffic or timing. The [recorded inputs](../../input.test.js) hold Boost with one thumb and make 27 timed drags with the other. They go through the same pointer handlers and fixed physics steps as the game. Each screen orientation has its own drag distances.

The scripted driver finished first in **60.35 seconds** with **21 pickups and zero impacts**. The finish time and totals were identical at 30, 60 and 120 simulated frames per second in both orientations. This establishes that a clean route exists. The next check is how comfortably a person can spot the gaps and make those turns on a phone.

## What to report

Send the phone model, orientation, district and approximate distance remaining. For handling, describe the thumb movement and what the taxi did. For traffic, note whether you could see the warning and an escape route soon enough. For the flyover, note when you first saw the landing.

## Browser measurements before the camera update

These measurements predate the boost blur. The new effect adds a framebuffer copy and a fullscreen draw during boost and its brief fade. Check performance on a physical phone.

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
