# Explicit calculation flow —05.12.2026

- Desktop1280×900: model/options on left, same-scene static preview on right. Amount, deadline and lead form hidden until the action. No Three.js/GLB requests before calculation, including after checkbox edits.
- Draft/applied integration passed: choosing foundation/assembly/roof leaves playback idle; calculation reveals the amount and completes selected geometry. Scrubbing to50% walls, selecting treatment and recalculating keeps the completed floor, finishes remaining structure and darkens wood. Draft treatment never enters the previous quote payload. Reverting the draft restores a still-valid result. Changing model hides/reset result without autoplay.
- Georgian and English390×844: options initially open, visual hidden; calculate collapses options and reveals amount with live scene; no horizontal overflow. Georgian long quote label wraps safely. Footer switches between calculation and enquiry.
- Forward/reverse roof transition regression passed with explicit calculate actions and intermediate frames; existing floor/walls/foundation/joinery remain unchanged.
- Tap/orbit regression passed after calculation: pinch continues, tap freezes model/camera, held ending gesture yields, final camera2.4m. Twelve pure price/plan tests passed. Impeccable detector: no findings.
- New preview.webp files are captures of the actual live model canvas with original quiz landscape and no people; provenance JSON included. Quiz assets/scripts unchanged.

Screens: art/assembly/calculate-first-desktop-before.png, calculate-first-desktop-after.png, calculate-first-mobile-ka-before.png, calculate-first-mobile-ka-after.png. Initial captures preceded the final static-preview and word-wrap refinements; functional assertions were rerun with those refinements. No real enquiry was sent during QA.

Release: code1b556d1 pushed; Cloudflare6cbd467c published. Explicit calculation integration passed on the main technical domain for desktop and Georgian/English mobile. Russian320px initial form has no overflow. Final desktop screenshot: calculate-first-desktop-before-final.png. Static3D preview, hidden initial amount and calculate6 module verified live.
