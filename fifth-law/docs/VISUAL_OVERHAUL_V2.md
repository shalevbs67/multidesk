# Visual overhaul v2

Requested after the first build looked poor on the owner's iPad. Same-camera comparison (left `ee963b5`, right this version): `docs/shots/before-after.webp`.

## Audit: what was wrong
- Tablets were given the `low` tier: 70% resolution, simplified characters beyond 3.5 m, no bloom.
- Light was nearly frontal with bright ambient, so forms looked flat and colours neon.
- Three house shapes repeated; the portal stood alone in a field; cliffs were soft lumps.
- The action button did nothing, silently, when no target was in range.

## Reference to implementation
| Concept image | Implementation | State |
|---|---|---|
| Blue-domed academy with a glowing portal | `town.py: academy`, terrace in `layout.ts` | done |
| Grand stair, arcades, wall fountains | `town.py: stairs, arcade, pool`, walkable, covered by e2e | done |
| Varied balconied houses, towers, signs | 7 archetypes in `town.py`, 10 placements | done |
| Purple market stalls, planters, banners | `village.ts` | done |
| Chiselled mossy cliffs | sculpted in Blender: `tools/blender/rocks.py` | done |
| Crystal fountain | twinned leaders, leaning ring, small crust; new crystal shader | done |
| Many townspeople | 6 new (14 in all), sharing 2 existing bodies with re-dyed clothes | partial |
| Academy, shop and house interiors, port, creature habitats | not built | open |

## Materials and light
12 tileable relief families made by our own `tools/assets/mats.py` (normal + tone), sampled as one texture array in `uber.ts`. Side-lit warm sun, cooler shade, lower saturation, new cumulus sprites. No third-party art is used.

## Interaction contract
Acts, or says why not: `act.noTarget`, `act.tooFar`, `act.unavailable`, `act.failed`. The button lights up when something is in reach. `tests/e2e/action.test.mjs` presses it by touch at 1180x820.

## Animation and flight
Character clips and flight physics are unchanged in this pass. Cloak embroidery and outlines are thinner; the fire effect was reworked.

## Performance
Medium tier, headless, plaza: about 680 draw calls, 460 active meshes, 115 MB estimated GPU memory. 
**Frame rate on a real iPad has not been measured.** Neither Safari nor the installed-app bottom-strip fix could be tested here.

### Smoothness pass
Reported on the owner's iPad: stutter and flicker. Causes found and changes:
- Growing a grass cell froze the game for 50-75 ms every few steps. It now grows in slices of about 2 ms.
- The adaptive resolution resized the canvas after drawing, which blanked it for a frame. It resizes before drawing, only steps down, and remembers its level (`src/rendering/pacer.ts`).
- Devices that cannot hold 60 are capped to an even 30.
- Grass blades popped as the player moved; each blade now sinks smoothly by distance.
- Shadow edges crawled with the sun; the shadow light follows in 0.3 degree steps. Distance switching has a dead zone.
