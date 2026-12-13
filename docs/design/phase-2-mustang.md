# P2 / Sienna, the Mill Trail Mustang

**14 December 2026 · Working plan**  
Author one Kiger-inspired dun mare. Use the same rig in both saddle cameras and in a separate inspection view. Preserve the P1 HTML and all P1 evidence. Stop at the P2 review.

## Reference decisions

- [BLM Kiger herd](https://www.blm.gov/programs/wild-horse-and-burro/herd-management/herd-management-areas/oregon-washington/kiger) describes dun coloration with dorsal and leg markings. Give this individual a sooty muzzle, dark stockings, warm golden guard hairs and a dark dorsal stripe. Her conformation and markings are artistic choices.
- Follow [Minnesota Extension’s conformation landmarks](https://extension.umn.edu/agriculture/animals-and-livestock/horse/conformation-of-the-horse) and [Arkansas Extension’s limb diagrams](https://www.uaex.uada.edu/publications/pdf/FSA3029_2020.pdf). Set withers around 1.5 m. Shape the croup, flank hollow, barrel, sloping scapula, sternum, crest, cheek, lips, cannon, flexed pasterns and hoof walls separately. Check a six-view contact sheet before final detail.
- [EquiFACS](https://pmc.ncbi.nlm.nih.gov/articles/PMC4526551/) informs independent ear rotation, a brief eyelid closure and dilation at the nostrils. Use asymmetric timing and vary breath and ear carriage with effort. Keep eyes, bit and crownpiece fixed to the skull.
- [Stride research](https://pubmed.ncbi.nlm.nih.gov/17050854/) and [incline data](https://pubmed.ncbi.nlm.nih.gov/18310119/) inform the shortening support interval with speed. These are racehorse data. Tune reach for the game’s smaller animal. Use the relative timing of [head, withers and pelvic movement](https://pmc.ncbi.nlm.nih.gov/articles/PMC9657284/) to separate the motions of these masses. Keep rider motion within the P1 comfort limits.
- Use [Three.js GLTFLoader](https://threejs.org/docs/pages/GLTFLoader.html) and [SkeletonUtils](https://threejs.org/docs/pages/module-SkeletonUtils) for a shared binary with independent skeletons. Bake named in-place clips from the same procedural solver used in play. This permits continuous changes in stride length and contact with the terrain.

## Production order

1. Build the primary volumes, named joints and sockets, then check front, back, both sides, three-quarter and saddle view. Use metres, Y up, forward −Z in Three.js. Keep a reproducible generator and an editable Blender master.
2. Detail the face, coat, ear pinnae, mane, tail, saddle, bridle, reins and hands. Budget 36,000 triangles including the rider foreground. Keep strand detail grouped. Compare transfer sizes against the 2.4 MB hero allocation.
3. Use a shared contact table for all gaits and both leads. Solve stance and swing, add takeoff, flight and landing, then test transitions, diagonal pairs, support slip, rein attachments, clone isolation and compressed data integrity.
4. Re-run the P1 ride suite on the new horse. Inspect the real exported skin at riding speed and quarter speed, measure frames, and document performance, audio sync and outstanding limitations. Keep racing, world production and portal submission outside this phase.
