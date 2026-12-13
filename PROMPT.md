Build me Rubcraft, a first-person voxel game where I can explore and build right in
my browser. I also want to fly through the same world on a cinematic FPV drone tour.

I want the opening shot to make me stop and look. Ten seconds later, when I wonder
whether I can actually reach that snowy peak in the distance, I want to fly up
there, land and carve a step into the rock.

The opening shot

Use the reference image as a guide. I’m standing on a terraced riverbank beneath a
cherry tree in full bloom. Pink branches frame the upper left corner. Sunlight
filters through the leaves and catches the mist rising from a series of waterfalls.
On the right, across the water, stands a timber and stone mill with red tile roofs,
glowing lanterns, a wheel turning in the current and a little wooden dock.

At my feet, I can see individual stones through the turquoise shallows and patterns
of light sliding across the lake bed. Farther out, the water reflects the sky and
the mill. Ducks weave between lily pads. Leave a gap in the middle of the frame
where I can see fir trees, snowy peaks and a floating island in the distance.

Keep the blocky shapes all the way down to the flowers, the animals and the hand
holding a block. Build the whole scene in 3D. I want to walk behind the mill and
find a view just as beautiful from the opposite bank.

Beyond the valley

Generate the world as I explore, across roughly 210 km on each side. The same
coordinates should always produce the same terrain, whichever direction I approach
from. Save my changes locally.

Let me walk, run, jump, swim, fly, speed up, break blocks and place them. Give me a
seven-slot hotbar, keyboard, mouse and touch controls, a compass and a shortcut to
hide the entire interface. Keep all in-game text in English.

Give each region a distinctive skyline and atmosphere. Take me through orchards,
forests, marshes, sand dunes, ochre canyons, scorched land and alpine peaks. Design
40 different landmarks in addition to the mill. Scatter floating islands of
different shapes and sizes across the world, with buildings, trees and waterfalls of
their own. Add a Travel Journal so I can visit each landmark.

The world should feel just as alive several kilometres from the starting point as it
does by the mill. Create 50 animated animal species and a Wildlife Guide to help me
find them. Populate each habitat with smaller creatures too. Let bees gather around
blossoms, flies and dragonflies skim the marshes, and tiny lizards and scorpions
dart across the sand.

Light and weather

Use Three.js r187, WebGPU and TSL, with a WebGL 2 fallback. Pay close attention to
contact shadows, shafts of sunlight through the trees, atmospheric depth and planar
reflections distorted by waves. Use GTAO for ambient occlusion, subtle bloom around
lanterns and anti-aliasing that keeps the edges of blocks crisp. Raindrops should
send ripples across the lake.

Let the weather change gradually as I travel. I want to fly into a downpour around
the marsh lighthouse, climb into a snowstorm at high altitude and emerge into golden
desert light. Give storm clouds depth by moving several layers in parallax as I fly.
If I build a roof, the rain should stop at the roof. Blend 3D colour LUTs by biome
and let me import my own .cube files.

Smooth motion matters as much as detail. Keep the terrain at a single level of
detail so ridgelines never flicker as I approach. Use Three.js r187’s
MeshletDrawingPipeline, cull hidden geometry, reuse GPU buffers and preload terrain
along the flight path. Check frame times during the fastest crossings.

The FPV flight

Plan one continuous shot covering about 4.3 km in 2 minutes and 20 seconds. Skim the
lily pads, brush past the waterwheel and climb towards a pagoda on a floating
island. Dive towards the lighthouse in a storm. Fly through a turquoise palace in
the dunes, skim snowy ridges, follow a red stone aqueduct and slip between the
streams of lava pouring from a monumental gate. Orbit a crystal suspended inside a
ring, then dive back towards the falls and settle into the exact opening frame.

The journey between landmarks is part of the spectacle. Stay low, accelerate over
the terrain and ease off early enough for the next landmark to come into view. No
cuts or teleporting. I want to feel the drone’s momentum. Let the camera look into
turns, bank with the curves and steady the horizon as it pulls out of a dive. Give
me a motion blur toggle and use depth to keep silhouettes from smearing into the
sky.

Include a faster two-minute version. For the main flight, reduce cruising speed
between landmarks by 30% while keeping the pace of the orbits. Give me a real-time
player with eight chapters, pause, fullscreen and a timeline I can scrub through. If
I rewind to the lighthouse, the rain should be there at exactly the same moment.
