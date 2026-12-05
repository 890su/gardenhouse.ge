---
version: 1
slug: "calculator"
primary_target: "dist/calculator.js"
related_targets: ["calculator-view.mjs", "calculator-copy.mjs", "dist/calculator.css", "dist/quote-engine.mjs"]
---

# Surface brief: catalogue house configurator

Mode: Operate. Local extension of the existing road-atlas landing pages, preserving DESIGN.md.
User pinned: calculator button beside each actual model; responsive modal; collapsible options on mobile; short lead form; use the existing house images.

## Direction contract

THESIS: Keep the chosen factory house recognizable while the visitor scopes and prices work around it. Familiar modal, large image, specification and two-field enquiry.
OWN-WORLD: Inherit FiraGO, map-paper ground, red actions, yellow estimate field, green included work, blue information. A fixed-camera Blender reconstruction makes the actual house structure visible.
STORY: Choose a real catalogue model, configure work, see budget and timing, send this exact specification with phone and village.
FIRST VIEWPORT: Desktop image and four-stage schedule on the left; options and budget on the right, with a persistent enquiry action. Mobile photo first, collapsed options drawer, budget and short enquiry in the same scroll surface.
FORM: Precisely specified local extension; seed: not applicable (new-work section 3 excludes precisely specified local extensions from concept-seed). Existing generated renders and floor-plan data are reused. Demo prices are isolated from the real catalogue and visibly labelled; actual submissions follow the existing endpoint / WhatsApp / demo route.
FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Motion correction, 05.12.2026

User rejected clipped photographs. Build measured Blender geometry from the factory catalogue views and dimensions for Diogu, Elza and Naina. Focal moment: actual 3D parts descend/slide into place, with renderer-computed occlusion, interiors and contact shadows. Continuity: every frame uses one stationary orthographic camera; no photo cuts or generated empty plates. Feedback: scrub assembly with a keyboard/touch range; remove/restore the roof; replay only roof installation when enabled. Budget: finite image sequence, compressed assets fetched only for the chosen model, at most eight decoded frames, no WebGL dependency or permanent loop. Reduced motion shows the complete model immediately and retains manual stage inspection. Geometry is a catalogue reconstruction, not fabrication documentation; visual stages describe the base house, while budget options remain explicitly separate.

## Interactive camera and unified scale, 05.12.2026

User requested mouse/finger orbit and a final site composition. Supersedes the fixed-camera runtime above: lazy-load self-contained GLB files with ten construction groups into Three.js. Keep the existing render sequence as an explicit fallback when WebGL is unavailable. Pan is disabled; polar/zoom limits keep the camera above ground. Stop motion on interaction or hidden page and retain the current visible state. Render on demand and dispose replaced geometry/materials/textures.

User rejected the high camera and selected comparison2: hero camera height2.4m, front/right azimuth0.61rad, perspective field of view30deg; fit the measured world bounds while preserving the chosen height. Assembly uses the elevated construction view, then turns smoothly to the agreed hero angle and reveals the inherited photorealistic empty-site backdrop. Drag/zoom removes the flat background; the site button restores its aligned view. Backgrounds remain labelled visualisations.

The assembly slider and completion-time timeline are now one control. Drag is continuous (0.1% input steps); releasing eases over280ms to the nearest actual construction boundary (10% intervals). The same eased progress updates both model geometry and thumb. Arrow/Home/End/Page keys move between boundaries. Show one duration, one slider with boundary ticks, and three broad structural labels; no duplicate progress line. Total price/time stay estimate-engine outputs, not the duration of the animation.

Latest refinement replaces the three fixed structural labels with the supplied prototype's stage-title conveyor. Titles drift, accelerate between stages and fade at the edges; calculator boundaries centre the stopped title. Reduced motion uses a stationary current title. Keep keyboard/touch range and its geometry snap unchanged. Explanations of the implementation are removed from the visual caption; budget examples remain honestly labelled.

## Scene tap playback, 05.12.2026

User requested a simple scene tap to continue to the end or pause. A primary stationary pointer release (8px movement tolerance) toggles true pause/continue; camera drag, pinch, cancellation and secondary mouse buttons do not toggle. Defer the tap until pointer release completes, cancel stale taps on interruption, and guard against model changes. Space/Enter on the focused 3D canvas and the visible play/pause button provide equivalent actions, with translated loading/paused/continue feedback and matching icons.

Preserve actual construction progress and resume the remaining sequence; preserve camera position and partial photo opacity if paused during the ending. A finished scene tap replays; a manually chosen stage continues from that stage. Roofless inspection resumes roof installation. Hidden pages and reduced-motion changes pause active playback. The frame fallback retains its frame cursor and requested playback mode, including pause during buffering; reduced-motion continuation reveals the completed poster instead of retaining a partial frame. All motion remains finite and demand-driven.

## Independent camera input, latest request

Camera input no longer pauses construction. Reuse construction ticks for slow automatic orbit; do not create an idle rendering loop. Manual drag, wheel/zoom, pinch and keyboard camera movements yield automatic camera work without changing the construction token, progress or playback state. At the ending, a camera revision protects input from the return tween and photo fade; release/650ms idle allows a fresh return from the new pose. The agreed final view and photo remain. Tap, Space/Enter and the playback button retain explicit pause/continue; timeline/model/close lifecycle behavior remains. Reduced motion disables auto orbit.

## Original plot and incremental options, latest request

Keep the original quiz's sky, grass, trees, daylight materials and individually animated logs/boards for every calculator model; exclude people only from this scene. The quiz remains untouched. World dimensions of the own-model exports remain unchanged. Foundation comes before assembly. Changes of selected services preserve completed work, animate only the difference and reverse removed work; pauses and further changes preserve the exact visible state. Keep immediate stage-track clicks and continuous drag/snap behavior. A deliberate replay remains a full reconstruction.

## Choices before explicit calculation

Desktop options left; preview, amount and live scene right. Mobile options open first; reveal visualization after the calculate action and collapse options. Draft/applied configuration are distinct. Checkbox or delivery edits trigger neither a sum update nor construction. The action commits the estimate/lead payload and transitions from displayed geometry to the selected target, including reverse motion. Stale amount and deadline stay hidden until recalculated; form follows result. No live3D loads before the first calculation. Keep scene tap/orbit and original quiz unchanged.
