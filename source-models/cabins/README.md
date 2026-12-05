# Catalogue cabins: editable 3D and assembly renders

Each model contains `model.py`, `spec.json`, reconstruction notes, an eight-view geometry review in `renders/iter_02/`, and the final editable `renders/sequence/assembly.blend`. Shared geometry lives in `shared/cabin_builder.py`. All dimensions are metres, Z is up and front is -Y.

Latest live-view meshes are in `renders/iter_04/model.blend`: timber courses no longer overlap by0.5mm and their edge chamfers are2.5mm. Each numeric check reports0 errors/0 warnings; all updated multi-view sheets were inspected. `shared/export_web.py` exports these checked meshes, metre scale and ten stage names into self-contained `landing-variants/dist/assets/assembly-3d/<id>/cabin.glb`, with portable UV/wood materials. The GLB conversion is Y-up/front+Z. Original fixed-camera frame sequences remain the device fallback.

Browser view: actual mouse/finger orbit, no panning, bounded elevation/zoom above ground; user-selected final camera height2.4m with measured-bounds framing. A photo backdrop appears after the final angle settles and disappears on interaction. One combined assembly/time range moves continuously and eases to the nearest construction boundary after release. These are illustrative catalogue reconstructions.

Factory reference: [Borisov DOK catalogue](https://www.borisovdok.by/storage/docs/June2025/ZJ2F9cX56oCyrsxGApw1.pdf), locally retained under `diogu/references/`. Diogu pages36–37, Elza34–35, Naina73–74. Overall dimensions/opening arrangement follow these views; foundation, joinery, overhangs and framing details are illustrative reconstruction, not fabrication documentation.

Ten independently named mesh groups: foundation, floor, back/left/right/front walls, windows/doors, rafters and two roof slopes. The rendered sequence uses real intermediate 3D translations, a fixed camera and renderer-computed shadows/occlusion. `cutaway.png` is a fresh roofless render, not an image mask. The animation is a visual assembly explanation rather than a construction method statement.

Rebuild with the installed blender-modeler `scripts/bmod.py`, passing `--model <id>/model.py --spec <id>/spec.json --out <new iteration> --mode clay`. Run the same helper with `--script shared/render_assembly.py --blend <iteration>/model.blend --out <sequence> -- --out <absolute sequence> --engine BLENDER_EEVEE --frames 6 --size 800` for assembly frames. `landing-variants/scripts/export-assembly-3d.mjs` compresses the rendered frames and records per-raster provenance. No generated photographs are used in this animation.
