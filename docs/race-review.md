# What makes the race feel fast?

[Meter Down](https://meterdown.dhaiwat.com/) · Video review for [Taxi Rush](cape-town.md)

The most useful moment is **10.95–11.67**. The exhaust goes quiet visually, the player lines up with a token, a green ring confirms collection and the flames return. Within three quarters of a second the road has offered a goal, the driver has acted and the game has shown the reward. A player looking straight down the road can understand the exchange without checking the gauge.

## Evidence and limits

Times below are seconds into the supplied 15.18 s landscape recording (1258 × 720, 60 fps). The race clock jumps between excerpts. The first frame already shows 5.23 seconds on the clock and the last shows about 47.76. The clip cannot establish lap duration, typical boost availability, start or finish flow, or how often jumps occur. The capture rate does not measure the renderer's frame rate.

| Clip time | What the picture shows | Design lesson |
| --- | --- | --- |
| 0–1.0 | Seventh of eleven, 121 km/h at entry. Similar rickshaws fan across a right bend. The player passes one, reaches sixth and skirts a dark, striped road opening. | The pack immediately shows relative speed. A road hazard stays put while traffic moves, so the two need different silhouettes. |
| 1.0–2.6 | A labelled scooter rises and tumbles above the pack. The player slips between vehicles, reaches fifth and gets a ring of sparkles under a lightning emblem. | Secondary action can be spectacular above the road while the next gap remains visible below it. The exact cause of the launch is unclear. |
| 2.88–3.4 | An orange burst and comic lettering appear at the right rear. Speed reads about 115, then climbs toward 135 km/h. Fourth place appears before the edit. | The impact costs momentum for a fraction of a second in this instance. It leaves the race in progress. No basis here for assuming every collision has the same penalty. |
| ≈3.5–5.8 | Clock skips to about 21 s and position is now first. A bus occupies the left edge. A narrow market corridor funnels the player past riders and a road opening into a bend. | First place still demands active driving. Traffic and pickup placement carry the challenge once the pack is behind. The pass into first happens off screen. |
| ≈5.8–8.0 | The road rises between barriers. Yellow markings lead to a gap. The camera looks down over a crossing bus, then the far road grows back into view. An Ejipura Flyover sign is visible at 7.0. | A short change in height gives the player relief from weaving. The sign points to Bengaluru and makes an infrastructure joke part of the course. No jump button is evident. |
| ≈8.0–11.0 | The clock skips to about 41 s. Another dark hole, a bus and several riders pass. Water opens up on the left. The boost bar empties and the jets disappear. | Moving from walls to open water changes the feeling of speed even with similar speedometer readings. |
| 11.0–15.18 | Charge returns, the player threads past a red courier and a bus at a crossing, then meets another line of pickups. The clip ends in first, mid-bend. | Offset rewards turn a straight into a series of small steering choices. No finish or victory state is shown. |

## The visual language

### A camera that leaves room to plan

In the fairly straight view at 1.5 s the player spans roughly 12% of frame width and 27% of height. Its roof sits halfway down the image and wheels near 76%. The road converges around the upper two fifths. At 6.5 s the airborne vehicle is closer to 8% of frame width. More road appears underneath it. These are screen measurements, not camera settings.

The camera follows the route while allowing the vehicle to move either side of centre. You see the side panels on a turn. The body rolls, its shadow stays on the road and the skyline stays comparatively level. This sells weight while keeping the horizon readable. The traffic crosses painted lines and the player's path looks smooth. That does not establish whether the inputs are analogue, digital or assisted.

**For the minibus** start with a slightly elevated rear view. A high square roof can hide the next hazard. Test with a pothole directly beyond the roof and raise the camera until there is time to react. Let the body rock on its suspension while the camera follows the road tangent ahead. On the jump, widen the view gently and keep the landing visible. Let the suspension absorb touchdown.

### Big shapes first, local details second

The look is consistent with stylised 3D. Buildings have deep awnings, stacked bands of windows and large flat colour areas. Trees use clustered masses with faceted highlights. Wheels, windows, plates and lamps read as simple graphic shapes. Dark contact shadows anchor the vehicles. Soft warm haze reduces detail in the distance. Thin bright road dashes and alternating kerb blocks stream past at different rates, making depth visible even in a still.

Repeated props form distinct neighbourhoods. Market awnings and overhead pennants compress the street, the flyover reveals layers of roads, and the waterfront trades one wall for sky, railings and palms. A landmark works best when the player can see it between those denser sections.

**Cape Town colour study** · Suggested starting swatches for our own artwork

| Role | Proposed colour | Use |
| --- | --- | --- |
| Road | Slate #454D59 | Quiet midtone under white paint and warning shapes |
| Taxi | Warm white #FFF4DA with navy #142F43 | Bright roof, dark rear glass, unmistakable route board and diagonal stripe |
| Distance | Mountain blue #708CA3 and sky #74CDE3 | Separate Table Mountain from nearer roofs through value and haze |
| Street | Clay #C26849 and sage #719470 | Workshop brick, corrugated sheds and trees |
| Action | Electric lime #C1F64C and orange #FF6939 | Charge and danger respectively, always paired with a distinct shape |

### Speed is visible in several places

1. **World motion.** Buildings smear at the edges while road users ahead remain comparatively sharp. Near poles and kerbs move fastest. Distant roofs barely move.
2. **Vehicle motion.** Body tilt and an offset shadow signal a turn. Orange exhaust trails stretch back along the road under thrust. They shorten or vanish as the bar empties.
3. **Screen effects.** Peripheral white streaks converge toward the path. A pickup produces a cool circular sparkle. Contact produces a warm angular burst. Those opposite shapes work with sound off.
4. **Instruments.** The speed display often sits near 135 km/h in boosted footage. Repetition suggests a plateau, though the clip does not establish a hard limit. The most useful comparison is how fast surrounding traffic falls behind.

For lower-end phones, begin with scrolling kerbs, projected shadows and short exhaust ribbons. Add sparse edge streaks next. Full-screen blur can wait. Reduced motion should retain the pickup flash, charge gauge and impact cue while removing streaks and camera kicks.

### Interface and attention

The top row answers place, pause and elapsed time. The lower corners carry a route outline with markers and a circular digital/analogue speedometer. Bottom centre pairs SPACE with a depleting bar. Rounded dark teal panels, pale outlines and chunky numerals stay readable as the scenery changes. A cursor and keyboard prompt are visible. There is no evidence of a touch layout, local or online opponents, or a specific game engine.

For Taxi Rush, put rank and time left to work at the top. Put the charge arc around the right thumb's boost button. Let the left thumb steer in a wide invisible zone with an initial hint. Keep both thumbs out of the van's path. Start with a destination progress strip and test whether a map improves anticipation. A phone developer workflow does not require a portrait-only game. Try landscape first for the overtaking sightlines and test portrait separately.

## The first stretch worth building

Make a repeatable 30-second route before modelling a city. These timings are proposed for a playable test.

| Seconds | Driver choice | Cape Town cue |
| --- | --- | --- |
| 0–6 | Pull out of a pack of minibuses and take an easy first charge | Salt River rank, sliding door, painted destination boards, workshop sawtooth roofs |
| 6–14 | Follow a safe outer line or cut inside for a second charge past a signalled turquoise courier and a broken patch of tar | Woodstock roller doors, murals and rail fencing |
| 14–21 | Line up for a broad automatic jump with a forgiving landing | Fictional completed-for-one-morning Foreshore freeway gap, with a “Completion expected Monday” sign |
| 21–30 | Spend the remaining charge to pass a rival before the drop-off | Harbour cranes to the right, mountain revealed across the City Bowl, Civic Centre queue |

Run two versions with identical traffic. In one, pickups refill a gauge that drains while held. In the other, a tap spends one stored burst. Compare how often new players steer into a pickup intentionally, accidentally boost, or hit a vehicle while looking down. Choose the simpler control if it produces equally deliberate overtakes.

**Acceptance check.** A new player should identify Cape Town with signs hidden, spot the landing before takeoff ends, distinguish a courier from a racing rival, explain why the taxi slowed down and collect a second charge without reading instructions. Record the first point of confusion in each run. If the clock and rank compete, ask players what winning means before adding more UI.
