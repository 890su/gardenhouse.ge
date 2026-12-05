# Diogu reconstruction

Source: manufacturer catalogue 2025 pp36-37 (local references/page-036.png and page-037.png), standard windows/doors p3. Factory hero, front/right/back/top and open-roof views inspected.

Confirmed: nominal 5x4m; floor17.5m2; wall44mm; wall height2.0m; ridge height2.6m; two double windows; one single door. Front window to the left of the door, right-wall window near its centre; back and left walls closed. Ridge runs along Y (depth), two symmetric slopes.

Reconstruction: wall outer spans4.8x3.8m with log ends reaching nominal5x4; inner clear area4.712x3.712=17.491m2. Openings use catalogue standard1.38x1.05m and0.85x1.92m. Foundation0.24m; roof overhang0.25m beyond nominal footprint; exact vertical origin, timber joinery, overhang and rafter spacing are visual reconstruction, not fabrication documentation.

Deliverables: editable model.py and model.blend; measured check; fixed eight-view review sheet; fixed-camera 3D assembly frames. No source-photo cuts, synthetic erasure plates or CSS perspective substitutes.

## iter_01

Blockout gate: inspect roof alignment, count/position of openings, real dimensions, and connected parts before materials/frame rendering.

Result: 0 errors, 0 warnings, 240 connected mesh components. Eight views inspected: two consistent slopes, correct front/right openings, closed back/left. Overall including roof/foundation5.545x4.555x2.932m. Factory body nominal5x4m and44mm walls verified. Pine materials, milled course edges, true apertures, frames, mullions and standing-seam roof modelled before the first blockout pass; shaded appearance still to inspect.

## iter_02

Shared builder extended for Elza and Naina using factory views. Corrected Naina: large second window is on the left wall, small bathroom window on right, internal bathroom partition and door included. Elza body dimension adjusted to plan clear room3.6x3.218m;1.2m terrace and bench included. Diogu geometry remains unchanged.

Iter02 also recesses glazing to12mm behind the90mm joinery so actual mullions remain visible, and softens procedural wood contrast/bump. Numeric gate remains0 errors/0 warnings. First EEVEE shaded preview was inspected; final sequence uses Cycles CPU because the workstation GPU driver cannot load Blender5.1 CUDA kernels. No driver or user preferences were changed.

Final:61 Cycles CPU construction frames plus complete/cutaway; full roof, real interior, frame alignment and landed rafters inspected. Editable sequence/assembly.blend saved. Web assets0.48MiB; local browser autoplay and roof removal passed without script errors. Moving roof pieces enter from above; the complete house fits the fixed camera.

iter_04: live GLB source, no0.5mm course overlap,2.5mm course chamfers; unchanged nominal dimensions/openings. Geometry check0 errors/0 warnings. Eight views inspected. Portable UV/wood material exported for real-time rotation. User selected camera height2.4m after comparison; actual web bounds5.545x2.932x4.555m (Y-up).
