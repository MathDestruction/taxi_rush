# Taxi Rush

[Play Taxi Rush](https://taxi-rush-beryl.vercel.app/) · [Watch 18 seconds of gameplay](https://taxi-rush-beryl.vercel.app/cape-town-playtest.mp4?v=f13b259) · [Traffic and fares](docs/playtests/README.md#traffic-and-fares) · [Compare cruise and boost](docs/playtests/README.md#camera-comparison) · [Controls](#play-the-driving-prototype)

Beat two rival taxis to the Civic Centre on a 2.16 km Cape Town circuit. This prototype uses simple shapes to test handling, traffic and camera movement. The modelling studies below describe the intended art direction.

The current prototype adds 13 moving vehicles, breakable cargo and three optional passenger pickups. Look for the **3 optional fares** tip on the start screen. A yellow warning triangle marks the next pothole. It turns coral if your current line would take you through the hole.

[Six modelling references and low-poly guide](docs/concepts/README.md) · [Gameplay and camera review](docs/race-review.md) · [Driving and mobile test plan](docs/cape-town.md) · [Production roadmap](docs/production.md)

## Taxi 01 · Vehicle reference

![Front, side, rear and two three-quarter views](docs/concepts/taxi-01.png)

Use this sheet for the high roof, segmented glass, yellow side stripe, woven ribbons and rear 100 disc. Match the unbadged sheet where the scene renders differ. Confirm dimensions before modelling.

## Obstacle concepts

Drive Taxi 01 freely across the road against two bot taxis, with an optional third. Only racing taxis count toward position. The original Woodstock, Foreshore and Harbour mock-ups below set the gameplay style. Their 3/11 indicators and older taxi graphics are placeholders.

### 02 · Delivery rider
![Checkers Sixty60 motorcyclist in five poses](docs/concepts/02-rider.png)

The Checkers Sixty60 rider signals before drifting around slower traffic. The square box and helmet keep the silhouette readable from behind.

### 03 · City traffic
![Hatchback, bakkie and city bus](docs/concepts/03-traffic.png)

Use the red VW Citi Golf for braking cues, the white Toyota Hilux double cab for slower traffic and the Golden Arrow electric bus for a longer overtake.

### 04 · Road hazards
![Dry and wet potholes, cones, barriers, drum and chevrons](docs/concepts/04-hazards.png)

The cracked edge marks both pothole variants. Use cones to preview a narrowing road and chevrons to point toward the open side.

## Preferred gameplay style

Foreshore is a district within Cape Town. The original direction signs are placeholders. Verify destinations and arrows against the approach before placing signs in the game.

These are generated studies for a landscape phone screen. The instruments show sample values. The playable prototype uses a three-taxi field and an elapsed timer.

### Woodstock · Choose a gap

![Market street with a courier on the left and broken tar on the right](docs/concepts/woodstock.png)

Use this street as the first test scene. Pull the camera back until a pothole ahead stays visible over the roof. Keep the bright shopfronts and distant mountain.

### Foreshore · Clear the crossing

![Minibus jumping the unfinished freeway above traffic](docs/concepts/foreshore.png)

Use the wider framing to reveal the landing. Replace the far concrete lip with a clearly reachable road deck. Try a construction board reading “Completion expected Monday.”

### Harbour · Take the charge

![A lime pickup between a hatchback and a delivery rider on the harbour bend](docs/concepts/harbour.png)

Keep the lightning symbol consistent between the pickup and the thumb gauge.

## Cinematic studies

These cinematic angles show vehicle details. Pull back for playable steering.

### Woodstock · Market bend
![Courier, hatchback and pothole](docs/concepts/market.png)

### Foreshore · Freeway jump
![Taxi above crossing traffic](docs/concepts/jump.png)

### Sea Point · Coastal chase
![Two taxis and a rider on the promenade road](docs/concepts/sea-point.png)

## Play the driving prototype

[Play on Vercel](https://taxi-rush-beryl.vercel.app/) or run `npm ci` and `npm run dev` locally. The mobile prototype uses placeholder vehicles and scenery.

- **Steer** by dragging sideways. The first 12 CSS pixels on starting or reversing a turn absorb thumb tremor. Move freely across the road.
- **Boost** by swiping up, holding the upper third of the road or using the Boost button. The lime BOOSTING label stays above your speed while charge is being spent. Collect lightning rings to refill.
- **Brake** by pulling down 56–70 CSS pixels, depending on screen height, or holding Brake. A resting thumb near the bottom leaves your speed alone.
- **Combine inputs** by continuing to steer during either swipe or by using the buttons with a second thumb. Flick for a burst or keep the swipe held for continuous input. On a keyboard use arrows or WASD, with Space as an extra boost key.

One lap typically takes 60–90 seconds. The course compresses Salt River, Woodstock, the Foreshore, the harbour, Sea Point and the Civic Centre into a fictional circuit. The top display shows the district and distance left. The position display shows the distance to the next place, or your lead if you are first. Follow the minimap, line up for the automatic jump and cross the chequered line.

For a fare, follow the blue **Fare left** or **Fare right** prompt. Enter the blue bay at 80 km/h or slower to pick up a commuter and earn up to 35% of a full boost gauge. You can also race straight through. The commuters stay on the pavement.

Pause with the button or Escape. The pause screen shows the build above **Paused**. On Vercel, compare its seven characters with the latest commit on GitHub. Resume or restart from the same screen. Retries use the same starting conditions. The results show your time, fares, lightning bolts, close passes and impacts. Your fastest time stays visible until you reload the page.

The scenery and vehicles are simple geometry. Race position counts only the two computer taxis and the player. Timing, impacts and steering are still being tuned. Run `npm run build` for the production bundle.

### Handling playtest

Try a gentle correction through a bend, then reverse direction quickly. Compare a glancing side impact with following a bus too closely. Steer around slower traffic to regain speed. Passing close without touching the other vehicle earns up to 10% of a full boost gauge once your taxi is clear. Rivals can take lightning bolts before you do. Watch for blinking indicators on couriers, hatchbacks and buses, bright brake lights and yellow chevrons pointing to the open road at construction zones.

A hard rear hit can send a bike spinning. A fast boost can knock a hatchback aside or smash through a stack of orange cargo with less speed loss. Buses and bakkies still block the taxi. Impacts cost speed and count on the results screen.

The flyover launches automatically with a minimum takeoff speed so the gap is always reachable. Boost before the lip for a higher, shorter flight. Steering authority is reduced in midair.

Toggle sound and vibration together on the start or pause screen. Vibration depends on browser support. System reduced motion disables the camera shake, bank, steering lag in the camera, boost zoom, peripheral blur and speed streaks.

Run `npm test` to check touch controls, course layout, traffic, collisions and vehicle models. Run [the mobile browser checks](docs/playtests/README.md#mobile-browser-checks) with `npm run test:mobile`.
