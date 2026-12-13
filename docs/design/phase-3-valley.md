# Emerald Valley · A summer crossing

**14 December 2026** · Production plan for S–B–F–M. Preserve the course, both approaches to each obstacle, the eight-pass loop and the existing study and Phase 2 builds. Hold the actual sprint and rivals for Phase 4.

## Visual rules

Read [Plate I](../art/01-the-red-sail.png) in three bands. At saddle height a dark vaulted oak frames a warm, worn road and gold wildflowers. A cool ribbon of river light intersects it. The eye should reach the cream tower and single carmine sail beyond. At the left, a broken arch frames a suspended bell. Compress the distant arch into the opening vista for this slice. Keep actual input, steering and physics on the Phase 1 survey. Follow the red swallowtails to the mill. A forked post and a repeating slotted bell signal the quieter route.

- Use dark cool shadows, sage and emerald field margins, warm green heights, pale limestone, chestnut beams and peach-gold sunlight from the left. Keep saturated reds on movement cues and race cloth. Avoid black shadow floors. Compare colour and greyscale.
- Build irregular crowns around branching silhouettes. Grade silhouettes from individual blades, flowers, roots and fasteners within 10 m through foliage groups and stone courses to bands of trees on far folds. Use angular rock planes and rough timber. Reserve bright, shifting highlights for water, brass and the eye. Keep the sky behind all the moving geometry.
- Detail targets are 128–256 source pixels per metre on close ground, clustered foliage using atlas cells, broad painterly colour above the treeline. Inspect eye-height captures on both sides of the river at 1280 × 720 and at the small-player size. Keep visual landmarks and subtitle hints in Safe and while muted.

## Research decisions

- [The Wildlife Trusts on oxeye daisies](https://www.wildlifetrusts.org/wildlife-explorer/wildflowers/oxeye-daisy) and [yellow rattle](https://www.wildlifetrusts.org/wildlife-explorer/wildflowers/yellow-rattle) informed patchy white and yellow hay meadow colonies. Reserve larger sunflowers for cultivated edges. Use reeds by the water.
- [National Trust tower mill archive](https://heritagerecords.nationaltrust.org.uk/HBSMR/MonRecord.aspx?uid=MNA138538) informed the raised base, masonry and separate cap. The large red cloth is a navigation choice. Keep sail tips above the horse.
- [GPU Gems on waving grass](https://developer.nvidia.com/gpugems/gpugems/part-i-natural-effects/chapter-7-rendering-countless-blades-waving-grass) informs vertex-weighted, grouped vegetation. Share a wind direction across cloth, tips and leaves. Keep roots fixed. [Three.js instancing](https://threejs.org/docs/pages/InstancedMesh.html) guides batch bounds. Use a cutout atlas with mipmaps.
- [GPU Gems water](https://developer.nvidia.com/gpugems/gpugems/part-i-natural-effects/chapter-1-effective-water-simulation-physical-models) separates coarse waves and finer ripples. Approximate reflection by sampling sky colour. [Three.js shadow costs](https://threejs.org/manual/pages/shadows.html) motivate a single short-range light plus baked shade. Avoid another scene pass for water.
- [CrazyGames technical requirements](https://docs.crazygames.com/requirements/technical/) inform a separate deployable folder and early transfer checks. Apply the stricter local budget of 4 MB through first motion and 8 MB total starter content. Do not count review files as game assets. Defer SDK measurement and upload.

## Order and checks

1. Verify sightlines on the survey, then bake masks, horizon and signed-off clearances. Keep borders shared within 1 cm. Test S, B and F before populating the scene.
2. Build core scenery and both levels of meadow detail. Keep optional 64 m regions cancellable and disposable with deterministic placement. Exercise 20 reversals under delayed, failed and late replies. Benchmark Safe and Balanced.
3. Add the moving sail, flags, river, listening ear, two directional bell strikes and caption. Never overwrite an urgent obstacle prompt. Pose a second horse only in review captures.
4. Review A/B rider frames, motion and visibility. Check frame intervals, draw/triangle budgets, cold network load, offline packaging, reset, touch input, pause and recovery. Save evidence and tag the review build before considering the next phase.
