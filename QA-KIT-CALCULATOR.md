# Kit calculator QA —05.12.2026

- Nine Node assertions passed: pricing boundaries, default kit, option normalization, dynamic stages, weighted playback at90fps and bidirectional time/scrub conversion.
- Desktop1280×900 Naina: default original packaged kit; selected foundation/assembly/roof/treatment produce329 visible parts, treatment1, camera2.400m. No page errors.
- Desktop scale click at41% jumps straight to33.3%; dragging to44.4% remains continuous then settles at50%. All seven fixed labels fit on desktop.
- Georgian390×844: five fixed labels and conveyor for crowded stages; no horizontal overflow. English mobile Elza and Diogu load their own kit geometry with no house parts at default. No page errors.
- Orbit regression passed: pinch and drag preserve playback, stationary tap freezes both progress and camera, camera yields during held final gesture, remains above ground and returns to2.4m. QA uses a four-times slower clock only to allow separate CDP commands under software rendering; production speed unchanged.
- WebGL-disabled regression retains product photo, translated retry notice and enquiry form. An obsolete frame animation is not substituted for selected services.
- Impeccable detector on calculator UI sources: no findings.
- Banner desktop regression includes30second threshold, old storage flags, blocked storage, hidden time, modal/form restore, reload, dismissal and actual-success suppression. See scripts/check-promo-banner.mjs.

Quiz MP4 and original GLB were not edited. People stay in the original quiz film. The extracted pallet GLB and calculator scene adapter are separate new assets. Price rates remain explicitly illustrative; a real lead endpoint, phone/contact and promotion values require owner configuration as documented previously.
