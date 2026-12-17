# Phase 9.4 · Shorter waits on constrained hardware

The [9.3 traces](../../review/P09.3/comparison.json) put median cold readiness at 12.039 s and first Red Sail entry at 4.857 s under Chrome 4× CPU, 10 Mbps down and 80 ms latency. In those trials the horse was downloaded by 1.6 s. Significant CPU work remains in terrain, instanced vegetation, track construction and the rider meshes.

1. Move deterministic CPU geometry generation off the rendering thread. Overlap it with WebGL and image setup. Transfer the original typed arrays, including vertex colors, normals, joint IDs and culling bounds. Keep the shader, animation, camera, collision and reward paths on the original thread.
2. Generate the selected course alongside the field. Preserve cancellation, on-demand loading and the complete six-horse grid. Keep a fallback for missing workers or failed jobs. Do not advance the clock or SDK events to lower a timing.
3. Measure cold medians against **10 s ready and 4 s first grid** at the same resolution, throttling and measurement endpoints. Test first input, repeat entry, blocked workers, failed assets, alternate courses, context loss, offline play, SDK integration, and storage. Compare fixed-tick images, geometry counts and buffer bytes with 9.3. Respect the existing 4 MB estimated transfer budget.
4. Leave the existing Phase 9 archive and media, all prior builds and earlier reviews alone. Publish only the development build, code and evidence.

The [web.dev worker guide](https://web.dev/articles/off-main-thread) explains the scheduling tradeoff. [MDN's ownership transfer guide](https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Transferable_objects) explains why each attribute needs an independently owned buffer, with no retained live view on the sender. [Three.js geometry](https://threejs.org/docs/pages/BufferGeometry.html) keeps GPU submission local. The [CrazyGames constraints](https://docs.crazygames.com/requirements/technical/) allow a much larger payload, but a smaller transfer helps slow connections.

## Profiling decisions

- Use the [GLTFLoader plugin hook](https://threejs.org/docs/pages/GLTFLoader.html) to skip construction of reference animation tracks for gameplay only. Study mode retains the original twelve clips. Compare indices, attributes, joints and inverse bind matrices.
- Schedule [shader preparation](https://threejs.org/docs/pages/WebGLRenderer.html) as soon as the landmark materials exist. Use [ImageBitmap](https://developer.mozilla.org/en-US/docs/Web/API/Window/createImageBitmap) with the vertical flip applied before upload. Keep the HTML image path if conversion fails.
- Compare the same rendered images offline. Keep render statistics, buffer bytes and pose fixed. Fail the visual check at mean RGB error ≥1 level or ≥1.5% of pixels with summed channel error over 30. Report the range of cold results as well as the median.
