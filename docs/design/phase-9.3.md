# Phase 9.3 · Load the same valley faster

Keep the original camera, existing graphics settings, simulation, shadow maps, texture sizes, foliage distribution, rider detail, audio and all three grids. No earlier gameplay events. Freeze the Phase 9 kit and the 9.2 reference.

## Baseline and decisions

The [9.2 tests](../reports/P09.2.md) measured 15.22 s median ready and 6.27 s first grid with emulated slowdown. A [CPU sample](../../review/P09.3/profile-before.txt) of an unminified local build showed expensive shader first use, geometry assembly, repeated terrain evaluations, coat coloring and uniform construction. Sampling itself adds overhead. Use the production site for timings.

1. Overlap discovery of Sienna with JavaScript and CSS where safe. Keep relative paths, single downloads and file-based play. Start shader work early using the real lights and materials. Gate optional work on WebGL support and preserve error diagnostics.
2. Stream small shapes into contiguous attributes and reuse unit geometry for repeated details. Keep positions, normals, winding, color, joints and appearance. Eliminate duplicate terrain and planting work.
3. Reduce grid construction work per horse and track. Make repeated visits cheap. Check cancel and re-entry and keep race clock, real loading and active play separate.
4. Compare matched scenes to 9.2 and collect fresh cold runs, race times, slow CPU input and resource counts. Aim under 5 s local and 10 s stressed to ride, 2 s and 4 s for first grid, 4 MB estimated transfer. Treat a real low-end device as a separate test. Check SDK mock, storage, fallback graphics, context loss and both control schemes. Publish a development candidate only.

## Research

- [CrazyGames technical requirements](https://docs.crazygames.com/requirements/technical/) specify 50 MB initial download for Basic and 20 MB for mobile homepage eligibility. Keep the stricter internal budget.
- [WebGL good practices](https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices) and [Three.js WebGLRenderer](https://threejs.org/docs/pages/WebGLRenderer.html) describe avoiding synchronous driver waits and using parallel compilation. Precompiling every possible material can also add work. Measure the result.
- [Preloading critical assets](https://web.dev/articles/preload-critical-assets) explains matching fetch credentials and resource type so a hint can be reused. [Long task guidance](https://web.dev/articles/optimize-long-tasks) supports yielding to browser work. Preserve input cancellation points and reduce CPU work inside each task.
