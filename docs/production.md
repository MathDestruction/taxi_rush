# From concept to first race

The [three studies](../README.md) explore different camera distances, liveries and interface treatments. The [video review](race-review.md) records the evidence behind them. The [Cape Town guide](cape-town.md) sets out the controls, fairness checks and mobile workflow. The choices below are proposals.

## First playable prototype

Use placeholder shapes and colours for the player taxi, two bot taxis, traffic, potholes, boost pickups and scenery. Keep the approved artwork as reference. Prioritise the chase camera, continuous steering across the road, speed, collisions, boost, race position and retry. Test a short course on a phone and refine the feel with the player before introducing finished assets. Add a third bot only if useful for playtesting.

After the gameplay and mechanics are approved, replace placeholders incrementally with reviewed low-poly assets. Tripo and other model-generation tools are optional for that later stage.

## Asset pass after gameplay approval

1. Use the [five-view sheet](concepts/taxi-01.png) for the braided graphics and plain rear glass. Establish wheel centres, sliding door and window proportions. Use one body with colour variants for rivals.
2. Put a simple van shape on a curved road before detailing the model. Start near 30% of frame height with the horizon around 40%. Compare with the closer market concept. Check that a player can see a hazard and steer around it at boost speed. Keep body roll and landing bounce separate from the camera.
3. Use the [obstacle sheets](../README.md#obstacle-concepts) to model a cracked pothole, Checkers Sixty60 motorcycle with a round headlamp, exposed engine, spoked wheels and square delivery box, lime charge token and red VW Citi Golf from the driving camera. Test recognition at phone size, then add white Toyota Hilux double cabs, Golden Arrow electric buses and construction barriers. Keep pedestrians on pavements.
4. Build a reusable workshop wall, roller door, awning, vendor stall, pavement, tree and lamp. Vary paint and signs along Woodstock. Use a layered mountain silhouette before spending time on distant geometry.

Keep editable Blender sources and export runtime models as GLB with consistent metre scale, separate wheels and simple collision shapes. Check each asset in the same daylight and chase view. Concept images are references only.

## Full route after the 30-second test

Salt River rank and railway warehouses → Woodstock murals and narrow gaps → Foreshore jump → City Bowl office traffic → fast harbour bend past cranes → Civic Centre drop-off. Compress geography for racing. Bring Table Mountain back into view at changes of district. Test a circuit separately if laps prove useful.

## Seven playable milestones

1. **Drive.** TypeScript, Vite and Three.js with custom arcade handling. Test touch drag and arrow keys or WASD. Add automatic acceleration, turns and a chase camera.
2. **Interact.** Add charge, Space or thumb boost, traffic, potholes, impact sparks and brief recoverable speed loss. Test the jump. Keep steering responsive through an overtake.
3. **Place the route.** Replace test shapes with Cape Town scenery and measure performance on phones. Use simple materials, repeated geometry and shadows before considering peripheral blur.
4. **Race.** Start with two AI rivals. Optionally add a third bot. Count only the player and bot taxis in race position. Use HTML/CSS for position, speed, charge, pause, clock and results. Compare route progress against a minimap. Show elapsed race time separately from the 08:00 deadline.
5. **Give the trip character.** Use Web Audio for a sliding door, working hooter, passenger reactions and locally inspired original music. Try humorous adverts and custom liveries. Optional experiments include passenger satisfaction and a load-shedding event with dark traffic lights and clearly signalled cross traffic.
6. **Compete online.** Try daily leaderboards, challenges and recorded rivals before deciding on live multiplayer.
7. **Visit Johannesburg.** Reuse the driving system with a new route, landmarks, obstacles and street props.

Evaluate Vercel or Cloudflare Pages for phone playtests once the static build works. At each milestone push the reviewed change, confirm the remote revision and share a capture with the checks completed and one decision for the next session.
