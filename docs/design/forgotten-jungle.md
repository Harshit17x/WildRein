# The Forgotten Jungle

[Play the offline build](../../output/Wildrein-Forgotten-Jungle.html) · [Watch an 18-second ride](../../review/Jungle/ride.mp4)

![Veilwood Falls](../../review/Jungle/gate.jpg)

## First ride

Use **J** while riding in Emerald Valley, or choose **Free ride · The Forgotten Jungle** on the Valley map. On touch devices, use the map. There is no course boundary along the clay trail. Hold forward from the entrance to build enough speed for the rope bridge. Its planks drop from the side you entered. If you stop too long, the horse recovers on the near bank.

The first abandoned camp introduces the green lanterns. After that, the rider chooses a direction. Look for a stream of light moving away from the trail. Blue moths lead to wildlife and warm moths to stone circles. When the horse is still, the calls in the trees and sound of the falls are easier to hear.

Use **V** or **Field map** to see the paths and the rider's heading. Numbered locations appear after a close approach. Choose a journal entry to start there again. **T** returns to a recovery point. **R** starts at the jungle entrance. **J** or **Return to Emerald Valley** restores the valley ride. The valley steering assist stays off in the jungle.

## Design and progression

The world spans 2,304 metres on each side, about 5.3 km² inside the boundary. The linked paths total about 21.4 km. Veilwood Falls leads into Mothwood. The amber mist of Orchid Reach, cooler Sunless Ridge and blue-green Drowned Way give the longer rides distinct landmarks and lighting.

![The moths and the herd](../../review/Jungle/herd.jpg)

The fourteen encounters comprise four explorer camps, three stag clearings, three stone circles, two buried temples and two timed obstacle courses. The first camp, temples and race gates are fixed. The remaining nine locations vary by save. The seed also determines the order of the seals and the direction of the later lantern routes.

Each first completion earns 25 gold and 40 XP. Jump amber logs and duck under teal vines on the two 19-second time trials. Replay them to improve your personal records. Six completed stories including at least one temple unlock the **Jungle Phantom** coat. The field map can switch it on and off. It recolors the current horse inside the jungle and preserves its breed, bond and performance.

The profile stores the encounter seed, locations found, completions, best times and coat selection. Leaving partway through a challenge resets that attempt. A new visit begins at the entrance with journal travel available. The browser determines storage for local files, so use the same browser and file path when returning to an offline ride.

## Implementation

The [land survey](../../src/jungle/land.ts) drives elevation, trail distance, the field map and horse support. Static trees use the same placement function for drawing and collisions. Terrain streams in 32 m tiles. Instance buffers keep nearby shadow casters and omit groups outside the camera view. The [expedition controller](../../src/jungle/expedition.ts) runs at the horse's 60 Hz simulation rate. The [world renderer](../../src/jungle/world.ts) uses the same bridge timer to animate falling boards.

Run `npm run build` to generate the standalone HTML. The Basic Launch package is separate. Run `npm run typecheck`, `npm test` and `npx playwright test tests/jungle.spec.ts` to check the build. The browser tests ride across the first bridge, use controlled positions to exercise the journal and unlock, reload the save and verify touch navigation.

The [preview](../../review/Jungle/ride.mp4) is silent, with cuts between locations and the HUD hidden. The game itself has sound.
