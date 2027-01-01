# Tornado mascot assets

Generated with the Higgsfield connector. Total 14.25 credits (83 to 68.75): 2.25 for three images, 12 for the model.

**Shader target: `look-a.png`.** Stronger S-curve, brighter magenta inside the folds, more contrast than `look-b.png`. `look-b.png` is a usable alternate with a slimmer trunk and tighter banding.

## Files

| File | What | Model | Job id | Credits |
| --- | --- | --- | --- | --- |
| `look-a.png` | Look reference, 2720x1530 | Nano Banana 3, 2k, 16:9 | `6fb8db24-8da8-41db-be2f-0001e83c1032` | 0.75 |
| `look-b.png` | Look reference, 2720x1530 | Nano Banana 3, 2k, 16:9 | `a29aac76-585c-4705-9a1a-31ab7d9b6866` | 0.75 |
| `model-reference.png` | Grey clay maquette, 1752x2336, `look-a` as image reference | Nano Banana 3, 2k, 3:4 | `02ec842d-de1b-46f6-ac24-8af3008b6ed3` | 0.75 |
| `tornado.glb` | Geometry-only mesh from `model-reference.png`, 8.6 MB | Hunyuan 3D v3.1, `generate_type: Geometry`, `face_count: 500000`, no prompt | `146a6067-7be2-4988-afac-70981dfdf457` | 12 |

## Prompts

`look-a.png` and `look-b.png` (one prompt, two variants):

> A photorealistic, physically believable tornado sculpted by studio light, a single hero object centred on a flat seamless pale green-grey studio background, colour #E1EAE4. Tall rope-to-wedge condensation funnel with a clear elegant S-curve, narrow lower trunk widening upward into a flared rotating cloud base at the top. Helical striations spiral tightly around the funnel, layered translucent water vapour with a dense solid core and fine wispy torn edges, deep grooves and folds between the bands. At the foot a churning debris skirt of swirling dust and vapour. A scatter of small round smooth coin-like discs caught in the wind, orbiting the funnel. Colour grade: deep forest green shadows #12463B, chalk white highlights #F1F5F1, strong magenta light #E23C98 falling to #A00A66 raking across one side of the funnel and glowing inside the folds. Rich micro detail, volumetric depth, cinematic contrast, crisp focus. No landscape, no ground horizon, no sky, no buildings, no people, no text, no logos.

`model-reference.png`:

> Turn the tornado funnel from the reference into a single solid sculpture, a studio maquette carved from matte light grey clay, keeping the same silhouette and clear S-curve. One continuous opaque watertight form, whole and centred with generous margin, seen straight on from the front with a slight elevation. Narrow lower trunk widening upward into a broad flared cloud base at the top made of chunky rounded solid billows, with a small solid rounded foot at the bottom. Deep, crisp, clearly separated helical grooves and ridges spiralling continuously around the whole funnel from foot to top, like twisted rope strands of different widths. Neutral even soft studio light, gentle ambient occlusion in the grooves, plain flat white-grey background. No floating debris, no coins, no dust, no thin wisps, no smoke, no transparency, no base plinth, no text.

## GLB facts

- 500,000 triangles, 250,002 vertices, one connected piece, no open or non-manifold edges. Signed volume 0.096 (positive, outward winding).
- One mesh, one node with no transform. `POSITION` (float32) and uint32 indices only: no normals, UVs, materials or textures. Compute normals after loading.
- **Y is up.** Front (the view in `model-reference.png`) faces +Z.
- Bounds: x -0.422 to 0.407, y 0 to 0.952, z -0.456 to 0.291. The origin sits at the foot. Height 0.952.

### Centre line (area centroid of each horizontal slice)

`t = y / 0.952`. Radii are the outermost surface from that centre.

| t | x | z | mean r | max r |
| --- | --- | --- | --- | --- |
| 0.01 | -0.005 | 0.079 | 0.130 | 0.137 |
| 0.10 | -0.015 | 0.081 | 0.055 | 0.062 |
| 0.20 | 0.009 | 0.106 | 0.072 | 0.083 |
| 0.30 | 0.066 | 0.110 | 0.089 | 0.103 |
| 0.40 | 0.090 | 0.079 | 0.097 | 0.118 |
| 0.50 | 0.023 | 0.052 | 0.123 | 0.154 |
| 0.60 | -0.023 | 0.032 | 0.151 | 0.172 |
| 0.71 | -0.027 | 0.008 | 0.208 | 0.221 |
| 0.80 | -0.010 | -0.103 | 0.337 | 0.394 |
| 0.90 | -0.011 | -0.021 | 0.366 | 0.425 |

### Is r(angle, height) single-valued?

Share of 256 rays per slice that cross the surface exactly once, from the centre line:

| t | once | never | more than once |
| --- | --- | --- | --- |
| 0 to 0.62 | about 99% | 0% | about 1% |
| 0.62 to 0.80 | 93% | 0% | 7% |
| 0.80 to 1.00 (cloud cap) | 57% | 13% | 30% |

The funnel bakes cleanly. The cloud cap is lumpy and layered, so a height map keeps only its outer envelope.

### How to bake (256x256)

1. Rows are height `y = (row + 0.5) / 256 * 0.952`, columns are `theta = col / 256 * 2π` with `theta = atan2(z - cz, x - cx)`.
2. Slice the mesh with the plane at `y`. Take the signed-area centroid of the loops as `(cx, cz)`, then smooth the centre line over the rows (Gaussian, sigma about 4 rows).
3. Above `t = 0.92` the slices are broken lumps and the centroid jumps (at t = 0.99 it is off by 0.25). Hold the value from t = 0.92.
4. Cast a ray per column and keep the **outermost** hit. Where nothing is hit (top rows only), store 0 or fade density out.
5. Store the centre line as a separate 1D table, so the shader can bend or animate the spine independently of the radius.
6. Surface detail channel: `r - blur(r)`, a box of about ±12 columns and ±12 rows. This isolates the helical ridges.
7. Grooves fall in height as `theta` increases, by roughly 0.3 to 0.45 of the total height per full turn (t 0.1 to 0.6). Scroll or twist noise along the same slant.
8. The solid disc at `t < 0.05` is the sculpture's foot. Fade it and let the particle debris skirt replace it.
