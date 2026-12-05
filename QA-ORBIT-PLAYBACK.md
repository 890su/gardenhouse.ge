# Camera and assembly independence

Motion contract: slow automatic orbit during construction, then the agreed2.4m hero angle and site reveal. Camera drag/pinch/wheel/keyboard never pause the construction clock. Yield camera motion during input and for650ms afterward; restore the final pose from the visitor's new angle. Tap and visible/keyboard playback actions pause/resume. Closing, model changes and hidden tabs retain lifecycle cleanup. Reduced motion has no automatic orbit.

## QA inventory

- Auto orbit changes azimuth while assembly progress advances; tap freezes both, next tap continues.
- Mouse drag and wheel zoom during assembly change camera, keep playback active and advance progress. Keyboard rotation also preserves playback.
- Mobile touch drag and two-finger pinch do not toggle pause; final stationary tap does.
- During final camera/background sequence, drag and wheel retain control, do not jump back mid-gesture or pause; releasing allows the final view to settle.
- Dialog scroll does not pause; above-ground limits remain; model switch/close stops old work. Reduced motion disables auto orbit.
- Existing slider snap and final hero/photo still work. Frame fallback keeps playback with wheel/drag, tap still pauses it.

## Results

Passed Chromium checks on05.12.2026:

- Auto azimuth changed0.4909→0.4132 while assembly progressed50.6→77.5%. Direct scene tap held progress3.6% and camera0.6100 unchanged; continuation proceeded.
- Mouse drag changed azimuth, and wheel/keyboard camera plus panel scroll left playback `playing`; progress continued to31.2%. No pageerrors.
- `node scripts/check-orbit-playback.mjs`: real CDP two-finger pinch retained playback, touch tap froze camera/model; held touch drag during the ending kept playback active without camera snapback. On release the final site view restored at2.400m. Reduced-motion static camera checked. Script ended `ORBIT_PLAYBACK_OK`, exit0.
- An initial mixed touch/mouse test hit Chromium's compatibility-mouse suppression after pinch; corrected to real touch events for the mobile path. Earlier locator auto-wait also clicked after natural completion; direct CDP input isolated the actual pause behavior.
- New orbit uses the existing finite construction tween, so no additional animation loop survives completion/close. Frame fallback has no camera; input handlers no longer cancel its playback. No changes to frame renderer or price calculations.

Screenshot: `D:/aibrain/04_projects/GHGE/art/assembly/orbit-final.png`.
