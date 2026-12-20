# Taxi Rush modelling references

Use these six originals together. The vehicle sheets take priority for shapes and liveries. The original gameplay mock-ups set the camera, colour and level of detail in the world. Their older vehicles, signage and race counts are placeholders.

## Models

| Sheet | Preserve at driving distance |
| --- | --- |
| [Taxi 01](taxi-01.png) | Default player taxi. High roof, segmented tinted windows, yellow side stripe, braided ribbons and rear 100 disc. |
| [Checkers Sixty60 rider](02-rider.png) | Motorcycle with round headlamp, exposed engine, turquoise helmet, reflective bands and square box. |
| [Cape Town traffic](03-traffic.png) | Red Citi Golf with four round lamps, white Hilux double cab and Golden Arrow electric bus with green skirt and orange stripe. Prepare each separately. |

## Original gameplay mock-ups

| View | Use for |
| --- | --- |
| [Woodstock](woodstock.png) | Market colours, workshop shapes and hazard visibility in traffic |
| [Foreshore](foreshore.png) | Wider camera, jump framing and traffic below the deck |
| [Harbour](harbour.png) | Open bends, distant skyline and pickup contrast |

## First mobile build

Keep the full-resolution PNGs as source art. Make a low-poly test render of Taxi 01 first. Compare it with the rear view on the sheet and at the chase-camera distance on a phone. Preserve the outline, wheel spacing and readable rear markings. Use textures for stripes, grille details and badges. Simplify spokes and interiors before cutting into the silhouette.

For image-to-3D generation, isolate one subject per input and keep only matching angles of that subject. Exclude titles, swatches and other vehicles. Check wheel placement, scale and rear details before exporting GLB.

Image resolution and mesh complexity are separate. Record triangles, texture sizes, draw calls and frame time with the player, two bot taxis and civilian traffic visible. Use those measurements to decide whether distant vehicles need simpler meshes or smaller textures.
