# Taxi Rush · The morning shift

First design proposal for mobile review. No game code yet.

## What we know

The brief describes [Meter Down](https://meterdown.dhaiwat.com/) as a cartoon race with traffic, hazards, boosts and competition. A 390 × 844 touch-enabled Chromium session failed before the page loaded. The cloud proxy returned HTTP 403. No gameplay or screenshots were available. Everything below is a Taxi Rush proposal. Timings are starting points for playtesting.

When access or a recording is available, review one clean run and one messy run. Log timestamps and capture the following moments for private reference.

| Moment | What to measure | Why it matters |
| --- | --- | --- |
| Start to first steering input | Setup steps, camera, acceleration, visible control hints | How quickly a new player can drive |
| Two quick direction changes | Lane snapping or continuous steering, input during an existing turn | How to make thumb controls predictable |
| First sight of a hazard to impact | Warning time, speed loss, recovery, repeat damage | Whether a player can anticipate and recover |
| Pickup to expiry | Trigger, duration, feedback, collisions during boost | Whether a pickup creates a useful choice |
| Overtake, finish and retry | Position, clock, scoring, opponent labels, taps to restart | What motivates another race |

A name above a vehicle alone cannot establish live multiplayer. Check for matchmaking, a shared start or an explicit mode description. A video may leave input timing and network behaviour unresolved.

## A Cape Town run

The sliding door shuts at a Salt River rank. A passenger says, “My shift starts at eight!” The taxi pulls into left-hand traffic. A delivery rider indicates around a parked car just as a gap opens by the kerb. Do you stay behind the rider or take the outside lane for a boost? At the Civic Centre the door opens and the passengers step out. The result shows arrival time, margin to 08:00 and race place.

Use a compressed route with original cartoon art. Start with corrugated workshop roofs and railway fencing. Pass Woodstock shopfronts and murals, then reveal the Foreshore flyovers and City Bowl towers. Keep Table Mountain’s flat top and Devil’s Peak legible above the skyline, with the harbour to the right on the westbound approach. Use slow distant layers and fast kerb posts to communicate speed. Test the scene without place names. Ask Cape Town players which city they see and where the route feels wrong.

Give the white minibus a bold original stripe, a rear route placard and a slight lean in turns. Keep the camera high enough to see the road ahead. Reserve the strongest colours on the road for hazards and pickups. Put commuters at stops and behind the kerb.

## First playable target

- Run a 60–90 second trip with automatic acceleration. Tap the left or right half to change one of three lanes. Support arrow keys. Buffer one extra tap and cancel stale inputs when paused.
- Use a cracked rim and dark centre for a stationary pothole. Cars brake with visible lights. A turquoise grocery courier signals before moving one lane. Teach each cue alone before mixing hazards.
- Collect a lightning token to bank one two-second burst. Tap a dedicated boost button to use it on a clear stretch. Consume the tap so it cannot also steer. Give a collision a short slowdown and recovery window. Never penalise the same contact twice.
- Make a timely arrival the primary goal. Show race place separately so finishing first but late has a clear meaning. Start with two clearly labelled computer rivals. Let the player retry the same traffic pattern with one tap.
- Keep the clock, position and remaining distance above the road. Pause on backgrounding. Resume with a countdown. Provide visible cues with sound muted and a reduced-motion option.

## Decisions and build order

1. **Prove the drive.** Start with TypeScript, Vite and a Canvas 2D road projected into perspective. Scale sprites by depth. Keep lane, distance, speed and collision calculations independent of screen size. Use a fixed simulation step and seeded traffic. A low-poly Three.js scene is a good alternative if turns and camera movement become central, with extra modelling and phone GPU work. The [web development skills pack](https://github.com/MathDestruction/webdev-3d-skills) includes React Three Fiber and WebGL QA guidance for that path.
2. **Prove fairness.** Check reachable lanes through each upcoming hazard group using actual lane-change duration and maximum boost speed. Reject patterns without an escape. Test rapid taps, boost near a pothole, impact recovery and finishing during a slowdown. Replay identical timed inputs at 30 and 60 Hz and compare the finish order.
3. **Make the commute recognisable.** Add the three scenery sections, minibus and distinct traffic silhouettes. Check portrait layouts at 360 × 800 and 390 × 844, then test on Android Chrome and iPhone Safari. Aim for smooth 60 fps and measure the worst busy section on a real midrange phone. Verify one-handed retry, safe areas and interruption recovery.
4. **Race other people.** A daily course with shared traffic and recorded opponent runs lets friends compete at different times. Store the course seed, simulation version and timed inputs. Validate runs server-side before ranking. Live racing would need a shared clock, authoritative simulation and reconnect handling. Choose it earlier if simultaneous racing is essential.
5. **Add Joburg after Cape Town plays well.** Keep skyline layers, streetside props, route signs and colour palette in city data. Try the Hillbrow Tower and Nelson Mandela Bridge on a separate route. Reuse the driving rules.

## Working from a phone

For each playable milestone, check the current remote revision, commit one reviewable change, push it and verify the remote commit. Share a short GitHub link, mobile capture, checks run, known issues and one decision for the next session. Keep the first playtest focused on whether players can steer, avoid the first pothole and explain the finish result without coaching.
