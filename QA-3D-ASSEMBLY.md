# 3D assembly verification

Scope: real Blender reconstructions of the factory Diogu 5x4, Elza 3.8x4.8 and Naina 5x5. Fixed-camera renders of ten independently positioned construction groups. Base-model visualisation; extras remain a separate estimate. This is not engineering documentation.

Checks before release:

- Measured geometry: zero errors/warnings for each model, eight-view clay sheets, catalogue opening positions and coherent gable roof.
- Render evidence: foundation, moving floor/walls, joinery, rafters, roof slopes, complete house and actual roofless view. Check upper/side frame bounds during movement.
- Desktop: open model from catalogue and deep link, autoplay, stop, replay, seek, roof removal/restoration, floor-plan tab and model changes.
- Mobile: 390px and 320px widths, Georgian/Russian/English content, collapsed options, footer price/CTA, touch slider, no horizontal overflow.
- Existing business flow: options change estimate, model retains selection, included Elza terrace, roof-only replay, configuration JSON and phone/place validation, truthful demo submission.
- Accessibility: keyboard slider/arrows and tabs, focus return on close, reduced-motion completion with manual stage controls still usable.
- Off-path: switch model mid-load/playback, repeated seek/replay, a failed frame request with retry, hidden-page cancellation, no stale frame from a previous model.
- Performance: lazy model-specific frame fetch, bounded decoded-image cache, finite animation, no background loop; inspect console/network errors.

Verified before publication:

- All three numeric checks:0 errors/0 warnings; all three updated eight-view sheets inspected. Sources: manufacturer catalogue views and dimension tables.
- All three models:61 genuine Blender construction frames each, plus complete/cutaway. Every shipped raster decoded and checked; compressed sequence+posters Diogu0.48MiB, Elza0.69MiB, Naina0.68MiB.
- Chromium desktop1440x1000 and mobile390x844, Georgian320x740: correct fit, no horizontal overflow; mobile options initially collapsed. Russian, Georgian and English rendered and inspected. Screenshots retained in `../art/assembly/3d-*`.
- Autoplay, stop, replay, keyboard/touch range, exact end-stage label, roofless/restore, floor-plan tab and model changes mid-playback passed. Reduced motion shows the complete model immediately; manual inspection still works.
- Estimate changes remain correct; selected configuration accompanies phone/place form. Demo submission explicitly reports that nothing was sent. The six existing quote-engine checks pass.
- An aborted frame request showed a useful error; retry completed successfully. Only the chosen model sequence is requested, playback is finite, and decoded-image storage is capped at eight frames.
- Mechanical design scan: no findings. No browser script errors during successful flows. Roof pieces deliberately enter from above; assembled geometry fits the fixed camera.
- Independent motion review: one issue found and fixed. Hiding the page or changing reduced-motion preferences now preserves the current frame and its roof/slider state. Browser verification confirmed the roofless image, label and toggle remain consistent; reviewer final verdict:ship, no open findings.

Final Diogu browser check: autoplay completed, complete/cutaway images and true openings inspected, model identity/stage controls correct, zero script errors. Editable `assembly.blend` files and all source PNGs retained under `../models/cabins/`. Deployment uses the existing owner-only Site through the supported source/package workflow; the native deployment result is the publication evidence.
