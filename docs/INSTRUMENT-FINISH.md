# Instrument finish

The instrument needs to read as a physical object at phone size. Its pitches, playing area and folding sequence should stay predictable. Keep variation deterministic so a bar looks like the same piece of wood when the player switches labels, rotates the phone or returns from a landscape.

## References and interpretation

[Studio 49's SX 2000](https://studio49.de/en/shop/sx-2000-soprano-xylophone-series-2000-german-incl-2-mallets-s-5-1838) and [AM 1000 chromatic extension](https://studio49.de/en/shop/h-am-1000-chromatic-addition-for-am-1000-1866) illustrate the different material combinations for wooden and aluminium bars on wooden resonators. Our application retains its seven pitch colours as translucent-looking stains. The proportions, colours and folding frame are application design choices.

[Blender's bevel guide](https://docs.blender.org/manual/en/4.5/render/shader_nodes/input/bevel.html) explains why a small radius helps highlights describe an edge. The web model uses rounded mesh edges. [Three.js shadow rendering](https://threejs.org/manual/pages/shadows.html) informs the single directional light and the decision to cache the shadow pass between changes to the frame.

## Working settings

These values use scene units and are tuned for the app's cameras. They are not dimensions for manufacturing.

| Element | Setting | Visual check |
| --- | --- | --- |
| Natural and accidental bars | Widths 0.89 and 0.74, thickness 0.238, centre spacing 1.03 | Preserve gaps and the order of the two rows. |
| Rounded ends | Radius 0.122–0.148, edge bevel 0.053–0.065 | Look for a narrow highlight at the upper edge and a flat centre. |
| Fitting variation | Up to 0.32° of yaw per bar, stable slot rotation per pin | Keep the middle split between B4 and C5 clear. |
| Wood | Longitudinal fibres on keys, transverse grain across the case, roughness about 0.57–0.62 | Check that the grain stays fixed under label changes. |
| Brushed metal | Transverse brushing, roughness about 0.35–0.39, metalness 0.38 | Check the leftmost bars under the brightest light. |
| Note legends | Full roughness in the print mask | Check C4, D4 and the accidental labels in both languages. |
| Lighting | Key from upper left and behind, hemisphere fill, opposing rim, 1024² filtered depth map | Look for shadows under the upper bars, readable dark keys, and contact at the feet. |

## Review sequence

1. Compare both instruments on the same background at 1200 × 760 and 390 × 844. Use the same label mode.
2. Switch between Hebrew, pitch notation and hidden labels. Check the grain, mounting pins and dark lettering under both warm and cool scene lighting.
3. Test the shortest black bars at 844 × 260 and the outermost bars with asymmetric safe insets. Keep the existing touch and width assertions in the browser suite.
4. Enter calm mode and reverse midway. Check that shadows follow the frame, including after rotation. Confirm the compact fallback remains playable without WebGL.
5. Before a release, check a physical phone for input latency, frame pacing and legibility in bright light.
