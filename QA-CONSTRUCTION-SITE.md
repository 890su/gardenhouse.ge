# Original site and incremental calculator QA

05.12.2026. Initial deployed state committed and pushed to890su/gardenhouse.ge before these changes (c85dc72); existing history retained.

- Geometry export: Diogu240 parts, Elza239 parts, original Naina338 timed objects. Blender export checks zero drift of world vertex bounds, unchanged vertex count, surface-area drift below0.001m². GLB exports and editable source.blend files included.
- Environment: original quiz Ground, Gravel_pad and34 Tree objects extracted to site.glb; Naina retains them directly. Sky, AgX, pine-grain shader and daylight taken from quiz3D look. No people in calculator assets. Quiz script, scene, video and styling have an empty git diff against the initial push.
- Twelve Node tests passed: price engine, selected stages, weighted speed, time/progress round trips, incremental roof changes, physical reverse order, continuation from partial construction.
- Desktop1280×900 actual Naina assembly sampled41 scene frames; foundation remained1 throughout; eight distinct visible-part counts during wall construction, proving individual timber arrivals. Actual roof removal/addition sampled13/8 intermediate frames with unchanged foundation, floor and walls. No page errors.
- Diogu full240-part scene inspected; Naina partial log-wall stage inspected; Georgian390×844 Elza scene inspected with239 parts and wood treatment1. No horizontal overflow or page errors. First option order is foundation, assembly.
- Orbit regression passed: pinch continues, tap freezes both clocks, ending camera yields to touch, camera stays above ground and returns to2.4m. Test scroll setup now uses instant positioning to avoid measuring a moving touch target. QA clock slowdown stays test-only.
- Impeccable detector on changed UI sources: no findings.

Images: art/assembly/quiz-site-diogu-desktop.png, quiz-site-naina-half-built.png, quiz-site-elza-mobile-ka.png (local review files outside deployed dist).

The calculator still labels illustrative prices; no real contact endpoint or new discount terms were introduced. A native-speaker review and physical-device performance remain outside browser emulation.

Release: feature commit f1b06ef pushed to origin/main. Cloudflare deployment7210f25d published. Main technical domain verified with live Three.js scene and no page errors; roof forward/reverse regression passed on production. Local preview remains available on127.0.0.1:5173 for the user's existing tab.
