# Design: road atlas

The page is a road-atlas sheet: a route from the factory in Belarus to the visitor's own plot in Georgia. Every colour is a legend entry with one job.

## Colour roles

| Token | Value | Job |
|---|---|---|
| `--paper` | `#edf0e9` | Map paper, page ground (hero carries faint contour lines) |
| `--sheet` | `#f8f9f5` | Inset panels, form cards, tables |
| `--ink` | `#16201b` | Text, 2 px rules, asphalt bands (season, tally, footer) |
| `--ink-2` / `--ink-3` | `#3d4a42` / `#55615a` | Secondary and tertiary text |
| `--route` | `#c4301c` | Route line and the primary action. Nothing else is red |
| `--price` | `#f2c12e` | Prices: the price sign, the whole price section |
| `--land` | `#23603f` | "In the kit" and the request territory |
| `--water` | `#1d5a96` | Information: fixed-size notice, links to sources, focus ring |
| hatch | 45° stripes of `--ink-3` | "Not in the kit, separate work" |

## Type

FiraGO (Spiekermann wayfinding lineage), one family for Mkhedruli, Cyrillic and Latin. 400 body, 700 labels, 900 headlines (place-name style, tracking −0.02em). Georgian headlines step down ~15% and open line height. Every number uses tabular figures.

## Components

- **Route strip** — km-post squares numbered by stage, red trace drawn on scroll-in; last stop is a red pin. Typing a village into the hero form writes it on the last stop. Vertical on phones.
- **Signs** — price (yellow) and assembly (white) plates with 2 px ink border, radius 8.
- **Model rows** — timetable rows with fixed columns: render · specs · SVG plan generated from data.
- **Section cut** — the kit house in section; green parts are in the kit, hatched parts are not; list items highlight their layer.
- **Ledger** — the price section is a checklist on yellow with a dark tally that lists the chosen lines.
- **Legend sheet** — 2 × 2 grid with ink rules for winter / uses / showroom / custom size.
- Buttons are road-sign plates: red fill for the one action, ink outline for the rest.
- **Calculator 3D assembly** — measured catalogue reconstructions in Blender, photographed from a fixed orthographic camera. Actual geometry moves between construction stages; interior surfaces, occlusion and shadows are rendered. A native range gives keyboard/touch stage inspection; a roof toggle shows the real roofless scene. The visual describes the base model; extra work stays in the price specification. No photo clipping. Only the current model loads, decoded image memory is bounded, playback stops on interruption/hidden page and reduced motion keeps the ready house with manual inspection.
- **Orbit and site composition** — the primary calculator now displays those construction meshes directly through lazy-loaded GLB/Three.js. Mouse/finger orbit stays above ground with pan disabled. The user-selected hero view is at2.4m; after assembly it restores that angle and reveals the site image, which disappears on interaction. One combined assembly/time slider moves continuously and eases to the nearest construction boundary after release. Devices without WebGL retain the product photo and enquiry form with a translated model-loading notice. Renderer work is demand-driven and replaced model resources are disposed.
- **Tap playback** — a stationary scene tap pauses or continues from the displayed stage; drag and pinch retain camera control. Camera return and photo reveal preserve their paused position. Visible pause/continue actions and Space/Enter agree with the scene state; a completed scene can replay.  Reduced-motion continuation shows the completed poster.
- **Promo race** — a small poster teaser appears after30foreground seconds, clears the mobile dock and opens a native dialog only by visitor action. Original Naina film, 12 small stage stops and a drifting, edge-faded title conveyor. Keep the final surface concise: one heading, film, scale and one quiz question. Goal → village → priority → phone with optional name. A first goal selection starts the film; buttons advance the choice questions. Never stack with the calculator or claim a lead/code on unavailable or failed submission. Poster is immediate, MP4 loads on opening, local Three.js and race meshes load after the ending and reuse their scene. Reduced motion keeps a stationary stage title.
- **Stage conveyor** — the calculator inherits the film prototype's moving/fading stage names, aligned to its own geometry/snap boundaries; one range and one duration remain. The tiny marks explain snap positions without numeric clutter. Keyboard names stay available through the slider; decorative moving names stay out of the tab sequence.
- **Camera during assembly** — slow automatic orbit while construction plays (approximately one turn per67seconds). Drag, pinch, wheel, keyboard camera input and panel scroll do not pause construction. Yield the camera during the gesture and650ms afterward; the ending returns from that pose to the agreed2.4m site view. Scene tap/playback controls pause both clocks. No auto orbit in reduced motion or after completion, no separate permanent render loop. This supersedes the older interaction-pauses-construction behavior.

## Layout

Width 1320 max, gutter `clamp(16px, 4vw, 56px)`. Sections `clamp(64px, 8vw, 112px)` vertical. Breakpoints 1100 (menu collapses), 900 (single column), 760 (phone: vertical route, sticky dock with CTA + WhatsApp).

## Calculator kit and quiz geometry update,05.12.2026

The default is a self-assembly kit on pallets. Selected foundation, assembly and wood treatment add their corresponding stages; assembly groups floor, walls, roof, and joinery. The Naina calculator reuses the unchanged quiz GLB with its part metadata at90fps equivalent (three times source speed), without people. Quiz video, people and quiz scene behavior remain unchanged. Other catalogue models keep their own geometry. Detailed Naina ends on the agreed2.4m camera without an incompatible photographic backdrop. Wood treatment darkens materials.

Clicks jump directly to a stage; dragging stays continuous and eases to a boundary on release. Fixed stage names alternate above/below the track wherever they fit. Crowded names remain available through the moving conveyor. A visual panel taller than the dialog scrolls normally so its controls cannot be trapped behind the footer.

Promo banner now uses30foreground seconds. Legacy seen flags no longer suppress it; transient form/dialog hiding restores the teaser afterward. Explicit dismissal remains seven days and actual successful lead thirty days.

## Original quiz site and incremental construction

All calculator models now keep the quiz's real grass/gravel ground,34 trees, sky and procedural pine material, with AgX daylight and real shadows. These are geometry and materials, not a flat photograph. People are excluded only from calculator assets; quiz code, original GLB and film remain unchanged. Naina retains338 individually timed source objects. Diogu and Elza expose240/239 genuine loose board components from their measured Blender sources. Source surfaces, vertex counts and world bounds are preserved. Different models retain their dimensions, windows and terrace geometry.

Foundation precedes assembly in the option list. Each scene keeps continuous per-operation amounts. An option change builds only missing work or removes later work backwards; completed phases remain fixed. Mid-transition changes and pause/continue start from the displayed state. A deliberate replay still starts from the kit. The real plot remains present through camera return and orbit; the former flat-photo ending is retired.

## Explicit calculation, choices first

User flow: choose model, services and delivery first; press the estimated-cost action; show the amount and animate from the existing construction state to the chosen specification. Draft edits never apply to the scene, timeline or enquiry payload. They hide an obsolete amount, deadline and lead form until recalculation. Reverting exactly to the last calculated specification restores its valid result. No Three.js or GLB request occurs before first calculation.

Desktop: choices on the left, static own-scene preview and then amount/3D on the right. Mobile: options start open and the visual is initially hidden. Calculation collapses choices, reveals/focuses the amount and starts the retained scene. The sticky footer switches from calculate/recalculate to enquiry for a current result. The phone form follows the result and visualization. Scene preview images use the actual same2.4m camera, quiz ground and materials; no old studio render is shown initially. Existing identity, quiz and people remain unchanged.
