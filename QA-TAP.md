# Scene tap pause/continue

Motion contract: a stationary primary-pointer tap toggles pause/continue, starting from the displayed construction progress. Camera drag, wheel/pinch and cancelled/multi-touch gestures are not taps. Camera return and background fade are resumable too. A tap after completion replays the assembly. Space/Enter on the focused scene and the visible play/pause button provide equivalent controls. Model, stage slider, selected 2.4m camera, estimate and enquiry remain intact.

Verification inventory:

- Desktop: tap during construction freezes exact progress; tap resumes without rewinding, completes camera/background; tap at completion replays. Pause during camera return/fade and verify continuity.
- Manual seek/snap followed by tap continues from that stage. Roofless inspection followed by tap installs the roof. Camera drag rotates without toggling; tiny movement, pinch, cancellation and repeated taps do not leave stale playback.
- Touch at390/320px, Russian/Georgian/English labels; visible button and Space/Enter agree with current playback state. Close/model switch/hidden page cancel old work and preserve paused position as appropriate.
- Reduced motion retains immediate completion; WebGL-unavailable frame player pauses and resumes from its frame index. Load failure/retry still works. No extra permanent render loop.

Results:

- Real Chromium/SwiftShader playback: selected40% stage, tap to continue, tap to pause; progress remained unchanged while held, and the next tap completed the build, returned the2.4m camera and revealed the site background. Tests use actual pointer input, not player internals.
- Emulated390px touch: pause froze48.1% and retained it; a touch drag changed camera azimuth without resuming. Another tap completed the scene. Camera/background pause retained both azimuth and opacity and resumed correctly. Georgian mobile capture retained in `../art/assembly/tap-final-mobile-ka.png`.
- Space and visible continue/pause button passed; translated label and play/pause icon state match playback. Paused Russian capture: `../art/assembly/tap-paused-controls-ru.png`. No page errors in successful paths.
- Forced WebGL unavailability: frame pause retained the same frame and continued to completion. Turning on reduced motion while paused, then continuing, hid the partial canvas and showed the complete poster.
- Roof buffering edge: on a fresh page, roof frame requests were held, playback was paused during loading and resumed after release. The DOM stage history included Rafters and only the roof sequence; no restart at foundation/walls and no premature end from a stale last-frame cursor.
- Syntax checks and the manual design scan passed. Helpers are `scripts/check-tap.mjs` and `scripts/check-tap-inputs.mjs`; `--keys`, `--flat` and `--roof` scope additional cases. Browser software rendering is used for reliable headless input checks; physical-device performance is not claimed.
- Independent code review: two fallback edge cases were fixed and browser-checked; final verdict ship, no open findings for the checked changes.
