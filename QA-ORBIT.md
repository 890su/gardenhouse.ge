# Interactive cabin camera verification

Requirements: true model rotation with mouse and finger; no below-ground camera; retained assembly/scrubbing/roof toggle; end-of-assembly turn into a chosen hero angle and fade-in of a photorealistic site background. A flat site image is shown only in the aligned hero view; interaction restores neutral 3D ground.

Checks before publication:

- Exported geometry: ten named construction groups, metre scale, Y-up conversion and world bounds match the checked Blender mesh.
- Desktop drag in both axes; full horizontal rotation; extreme downward drag/zoom and arrow keys never cross the ground. Pan disabled. Home/button restores hero angle and background.
- Mobile actual touch drag and pinch, 390px/320px layouts, no blocked enquiry or options. KA/RU/EN copy fits.
- Assembly finishes with camera turn then background reveal; drag interrupts motion and removes the fixed photograph. Seek/roof removal/model change preserve correct model/labels and cancel prior work.
- Reduced motion skips choreography, retains manual rotation and immediate site view. Hidden page cancels animation while preserving image/control consistency.
- WebGL unavailable uses the existing real-render frame viewer and states that rotation is unavailable. GLB network error supports retry; no stale late model after switching.
- Price/options/form behavior preserved; render on demand, no perpetual animation loop; dispose replaced geometry/materials/textures.

Results:

- All three iter04 meshes:0 geometry errors/0 warnings; all eight-view sheets inspected. Removed the0.5mm timber-course overlap and increased the small edge chamfer for clearer seams. GLB world bounds match the checked source, with axes converted to Y-up. Model size approximately1MiB; local MIT-licensed Three.js0.187.0 is shared and lazy-loaded.
- User selected camera comparison2:2.4m height. Final browser diagnostics: Diogu5.545x2.932x4.555m, Elza4.345x2.932x5.355m, Naina5.545x2.932x5.555m; all home camera heights2.400m. Extreme downward rotation plus zoom remained above ground (observed minimum1.458m).
- Desktop drag, actual emulated touch drag, keyboard orbit, site return, roof removal, reduced motion and changing model mid-build passed. Background is removed on interaction; after build/home it appears only after the camera settles.
- Unified range: exactly one slider; held54% snaps down to50%, held56% snaps up to60%; arrow key moves to the next boundary. Actual emulated mobile touch held54% then released to50%. Thumb and geometry use the same280ms ease. Georgian320px page had0 horizontal overflow.
- Forced WebGL unavailability showed the real-render fallback with an honest rotation-unavailable hint and disabled site-view action. An aborted GLB fetch showed retry text; replay loaded and assembled the model successfully. Georgian root import-map path was corrected and its interactive mode retested.
- Estimate changes and selected model/options in the short enquiry remain correct. Demo submission explicitly reports that nothing was sent. No page errors in successful browser flows.
- Independent code review:ship; no blocking cancellation/model-switch/seek/snap/visibility/reduced-motion/fallback defects found. Visual/browser checks were performed by the primary agent.
- Dense-screen check at device pixel ratio3: drawing-buffer width640px matched the1.75 DPR cap; only4 buffer-dimension writes occurred across the whole build. Sizing uses the renderer's floor rounding, avoiding repeated reallocations on fractional pixel sizes.

Evidence: `../art/assembly/orbit-*`, camera comparison images and `models/cabins/*/renders/iter_04/`. Existing photo backgrounds retain their generated-visualisation provenance. The source GLB is a catalogue reconstruction with illustrative construction details, not a fabrication model.
