# Promo integration QA

## Inventory before signoff

- Delayed banner: absent before 120 foreground seconds; appears afterward without opening a dialog or stealing focus; close suppresses 7 days; sent lead suppresses 30 days. Test visible/hidden tab time, focused form, open calculator, blocked storage.
- Entry points: banner, menu, Naina card; native dialog Esc/close and focus restoration; no stacked calculator/promo dialogs; close mid-race stops media; reopening resets incomplete race.
- Loading: no MP4 or race GLB/Three.js before opening; video opens lazily; 3D only after completion, local imports; failure gives retry/fallback. Verify MP4 hash matches prototype.
- Race/quiz: goal → place → priority → required phone / optional name; next/back/Enter; selected answer auto-advances even after returning; first goal starts race; deadline result won/late; duplicate submit lock; endpoint error retry; unavailable handler explicitly unsent; attribution and race metadata; real endpoint success alone emits lead/suppression.
- Finished player: real video playback then pause/continue via tap, stage travel/snap in both directions, keyboard slider and canvas, drag into 3D and tap camera return. Camera remains above ground; close stops rendering; reopen uses previous instance.
- Calculator: same actual model/estimate; smooth slider and snap unchanged; conveyor changes continuously in both directions, edge fading, reduced-motion alternative; tap/drag regression.
- Visual coverage: 1440x900,1280x800,375x812,390x844; Russian/English/Georgian; banner above dock; idle and every quiz step, long purpose choice; no overflow; important controls visible; focus/disabled/loading/error.
- Off-happy-path: interrupt video loading then close/reopen; open/close promo after calculator and vice versa; block storage and WebGL; failed endpoint followed by retry.

## Results

Latest urgency/count pass: real goal→place→priority→contact→back flow verified on RU/KA/EN at375×812. Captured remaining counts4→3→2→1→2, including Russian singular «1шаг». Header row fits on all3 languages; no pageerrors or horizontal overflow. Screenshot: `art/promo-remaining-steps-ru.png`.

Latest copy pass: RU1440×900, KA/EN375×812 rendered without overflow/internal scrolling. New consultation→purchase promo headline, condition and buttons verified. No old last-step/tap instructions in the visible dialog; no pageerrors. Screenshots: `art/promo-copy-ru.png`, `art/promo-copy-ka.png` under the project root.

Chromium/Playwright checks passed on 05.12.2026:

- 119 foreground seconds: banner hidden; at 121 seconds: visible, zero open dialogs, exactly one view event. No MP4, race GLB or Three.js request before opening. Simulated 10 minutes hidden did not count toward the delay.
- Focused form and open native calculator block the banner. Leaving the field allows it. Closing persists across reload; blocked Storage still allows one banner per load. At 700px width banner clears the site's mobile dock by84px.
- Real card/menu/deep-link entry, first-choice start, four steps with last-only phone, city Enter, back and reselecting a checked goal/priority all passed. Company removed, name optional. Blank phone reports validation, absent endpoint reports unsent and emits no lead.
- Mocked local endpoint:500 then200 gives recoverable error then success; goal/place/priority/phone/name, `race:won`, seconds, promo, UTM all present. QA-only code appears only after success, one lead event. No real contact endpoint was invoked.
- Naturally completed32.53s film, slider Home back to0 and post-finish submission remains `late` with empty promo. Tap resumes/pauses after the film.
- Slow mocked response: submit, close, reopen, release200. New quiz remains at1/4, code hidden, real-success event retained. Independent source review found stale promise callbacks; token guards and immutable seconds snapshot fixed them. Final reviewer disposition: SHIP.
- Video network failure → Retry recovers; simulated absent WebGL shows a translated fallback hint and film tap playback still works. This forced-ended fallback fixture is separate from the natural video completion check.
- Calculator:34.6% release settles at30%, stage name centred; reduced-motion static title; normal scene tap pauses. Existing price engine and geometry unchanged.
- Final Russian1440×900/1280×800 and Georgian375×812 screens inspected; goal and contact steps fit without internal scrolling (`738/738` on375×812), no horizontal overflow. English mobile banner inspected. No pageerrors on checked paths.
- MP4 SHA256 matches source exactly:01E98857857046DD43818B1DD39B7BD645ADFB114E715AA33E48B2E45E578B44.9 pages rebuilt; all6 changed runtime modules passed syntax checks. Impeccable detector on changed UI sources returned no findings.

Screenshots in `D:/aibrain/04_projects/GHGE/art/`: `promo-desktop-goal-final.png`, `promo-mobile-goal-final.png`, `promo-phone-last-mobile-ka.png`, `promo-banner-mobile-en.png`, `promo-calculator-conveyor.png`.

External WhatsApp sending and a real lead backend were not exercised. Configuration still has no endpoint/WhatsApp/code/discount; actual submissions need those owner-supplied values. Physical-device keyboard/safe-area behavior and Georgian native-speaker review remain outside this browser-emulation pass.
