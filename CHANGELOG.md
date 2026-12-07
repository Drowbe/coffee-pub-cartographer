# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).


## [Unreleased]

### FIXED

- **On a scene with several levels, the wall tools work only on the level in view** (`scripts/utils-autowall.js`, `scripts/manager-autowall.js`, `scripts/manager-walljoin.js`, `scripts/manager-drawing.js`). Every wall lookup searched all levels, so where floors line up **Select** could turn a wall on another floor into the door or window, saying it had done so while nothing in view changed. Snapping to wall ends, fitting and cutting doors and windows, Ctrl-click cutting, joint dragging and **Clean up walls** reached other floors the same way. All now take only the walls Foundry shows on the viewed level, including walls that belong to every level. **Verified** by `tests/test-autowall-flow.mjs` and `tests/test-autowall-join.mjs`. **Not yet walked in a running world.** Walls a joint drag or clean-up already moved on another level are not put back.
- **A door cut into a wall shared by several levels no longer leaves a hole on the others** (`scripts/utils-autowall.js`, `scripts/manager-autowall.js`, `scripts/manager-drawing.js`). The door or window was put on the viewed level while the wall was cut short on every level it was on. The other levels now keep a wall where the opening goes, from both the Map tab and the sketching tool, and Undo removes it with the opening. **Verified** by `tests/test-autowall-scene.mjs` and `tests/test-drawing-scene.mjs`. **Not yet walked in a running world.**
- **Undo in the Walls section takes back the last run made on the level in view** (`scripts/manager-autowall.js`). It took the latest run on the scene, even one on a level not being viewed. Walls from before this change are matched by the level they are on. **Verified** by `tests/test-autowall-scene.mjs`.
- **Select changes a shared wall on the level in view only** (`scripts/manager-autowall.js`). Turning a wall that belongs to several levels into a terrain wall, door or window changed it on all of them. The wall now becomes that on the viewed level, and the other levels get a copy of it as it was; Undo last puts back the one wall. **Verified** by `tests/test-autowall-flow.mjs`. **Not yet walked in a running world.**
- **The walls tool keeps its cursor, and Select has its own** (`scripts/manager-autowall.js`, `styles/tool-autowall.css`). The crosshair was set once, and Foundry replaced it with its own hand or arrow as soon as the pointer crossed a wall or token. It now stays. **Select** shows an arrow, and a pointing hand over a wall that a click would change (or, with Ctrl held, cut). **Verified** by `tests/test-autowall-flow.mjs`. **Not yet walked in a running world.**

## [14.3.2]

### CHANGED

- **Ctrl-click cuts a wall with the walls tool open** (`scripts/manager-autowall.js`, `scripts/manager-walljoin.js`, `lang/en.json`). Cutting a scene wall in two was switched off the whole time the walls window was open. On the Draw tab, while drawing is on, Ctrl-click (Command-click on a Mac) now cuts the wall under the pointer with Points, Sketch or Select, places no point, and leaves a chain where it was; **Undo last** (Backspace) makes the wall whole again. With drawing off, and on the Options tab, it works on the Walls layer as it does with the window closed. The Map tab still cuts only the walls it has found. **Verified** by `tests/test-autowall-flow.mjs` and `tests/test-autowall-join.mjs`. **Not yet walked in a running world.**

## [14.3.1]

### ADDED

- **Terrain walls on the walls tool's Draw tab** (`scripts/manager-autowall.js`, `scripts/window-autowall.js`, `lang/en.json`). **What you draw** has a fourth choice, **Terrain**, between Wall and Door. Points and Sketch draw it as Foundry's own terrain wall tool does: movement stopped, and light, sight and sound limited, so they pass one terrain wall but not two. The line while drawing is amber, the colour the sketching tool's terrain wall uses. **Select** with Terrain chosen turns a wall, door or window into a terrain wall, dropping any door and threshold; Undo last puts it back. The Map tab is unchanged: a terrain wall is not something it finds in the picture. **Verified** by `tests/test-autowall-flow.mjs` and `tests/test-autowall-window.mjs`. **Walked in a running world**: Points drew walls and terrain walls, and every wall was kept.

### FIXED

- **Walls drawn on the Draw tab can be seen as they are drawn** (`scripts/manager-autowall.js`). Foundry shows walls only while its Walls controls are open, so drawing from any other layer made walls nobody could see: only the point marker moved, and it looked as if each wall replaced the last. **Start drawing** now opens Foundry's Walls controls, toolbar and all, unless they are open already. **Verified** by `tests/test-autowall-flow.mjs` and in a running world, from the Tokens layer.

## [14.3.0]

### ADDED

- **Select: turn a wall into a door or a window with a click** (`scripts/manager-autowall.js`, `scripts/window-autowall.js`, `lang/en.json`). A third tool on the Draw tab, beside Points and Sketch. With **Door** or **Window** chosen under What you draw, clicking a wall on the scene changes it to that, using the settings on the tab: a door's state, sound and animation, a window's see-through distance and attenuation. The wall under the pointer is outlined in the kind's colour first. A door made a window loses its door, and a window made a door loses its threshold, so either can be changed to the other. Undo last (Backspace) puts the wall back as it was, one click at a time. With Wall chosen, Select does nothing and says so. **Not yet walked in a running world.**

### CHANGED

- **A right click ends a chain on the Draw tab** (`scripts/manager-autowall.js`, `lang/en.json`). While drawing points, a right click that does not move ends the chain, as Esc and Enter do and as Foundry's own tools do; a right-drag still pans. **Not yet walked in a running world.**


## [14.2.1]

### FIXED

- **Terrain is under stamps, and a painted pond is one pond** (`scripts/utils-layers.js`, `scripts/utils-terrain.js`, `scripts/utils-stamps.js`, `scripts/manager-drawing.js`). Ground patches, paths and the pond were all on the one Ground layer, where what is drawn later is on top, so dirt drawn after a pond covered it, and a road and a patch fought over each other. There is a new **Path** layer between Ground and Ankle: ground patches are the very bottom, roads and streams are over them, and the pond is now on Ankle, over every patch and path. A boardwalk stays on Ankle. Ponds had also stopped running into one: giving every stamp a block of the order of its own put a later pond's shore over an earlier pond's water. A stroke is now put on its layer as one block, so the first piece of every stamp in it (the shore) is under the second of every one (the water), as ground patches painted into one are. A pond put down on its own, one click at a time, now runs into the others too: its shore is written in the lower half of the Ankle layer and its water in the upper half (`under` in the stamp rules, `stampUnder`), so every shore is under every water. **Verified** by new sections of `tests/test-layers.mjs` and `tests/test-drawing-scene.mjs`. **Not yet seen on the map**; temporary ponds are still separate drawings, and drawings kept before this change keep the layer they were written on.

## [14.2.0]

### ADDED

- **A bushier hedge** (`scripts/utils-drawing.js`). A hedge was a smooth green band with a few leaf dabs on it, which read as a road. Its core is narrower and clumps of leaf now bulge from alternate sides, so the edge is scalloped, with lighter leaves on top and the odd berry; about the same number of pieces. **Verified** by `tests/test-stamps.mjs`; how it looks is not yet seen in a running world.

- **Terrain walls round trees and the like** (`scripts/manager-drawing.js`, `scripts/utils-drawing.js`, `scripts/utils-stamps.js`). A new **Terrain walls** switch on the Stamps tab (the GM's, off) rings a stamp that is in the way -- a tree, a pine, a shrub, a boulder or a stump (a `blocks` rule in the catalogue) -- with six of Foundry's terrain walls (`ringWalls`) when it is kept on the scene: movement stopped, sight, light and sound cut short. They carry the stamp's group, so undo, and the eraser, take them with it, and a painted stroke of trees is walled and written together. Fences and hedges are the Walls tab's, which already writes them as walls. **Verified** by new sections of `tests/test-drawing-scene.mjs` and `tests/test-drawing-window.mjs`. **Not yet walked in a running world**: how big a ring is round each tree, and that terrain walls from a ring behave in play.

- **Paths have ends** (`scripts/utils-terrain.js`). A path was a thick line, and a thick line stops dead, square, at both ends. Each end is now closed with a round cap in the edge, the ground and the worn middle, and a boardwalk is closed with a board across it. Six more pieces for a path (two for a boardwalk) when it is kept on the scene. **Verified** by `tests/test-stamps.mjs`; how it looks is not yet seen in a running world.

- **Fewer Drawings for a textured wall** (`scripts/utils-drawing.js`). Every plank, stone and brick of a wall is a Drawing of its own, so a wooden room was 100-140 of them and a brick or iron one 250-350. The most pieces of decoration one stroke may have (`MAX_WALL_DECOR`) is cut from 240 to 80, and a long stroke spaces its boards, stones and posts out further instead: the same room is now about 60-100 (wood), 90-100 (stone, brick, fence) or 150 (iron). A Drawing's polygon is a single path, so the pieces cannot be folded into one Drawing without a trick that is not checked here; that, and a Low-detail choice, are left for when the result is seen on the map. Verified by the existing cap test in `tests/test-stamps.mjs`; how it looks is not yet seen in a running world.

- **Rules for each stamp, and layers** (`scripts/utils-layers.js`, `scripts/utils-stamps.js`, `scripts/manager-drawing.js`, `scripts/window-drawing.js`). A stamp now follows rules that depend on what it is (`paint`, `size`, `turn` and `layer` in the catalogue). Trees, plants, rocks, ponds and ground are painted by a drag; furniture, storage, kitchen things, a stump, a log and boulders go down one to a click and no longer run together. Trees, plants, rocks and ponds scale with Size and vary a little each time; furniture, crates and crops are a fixed size, and the Size control does not change them. Trees, plants and rocks turn and flip at random; furniture and crates stay as placed and are turned a quarter at a time by a new **Turn** control; crops are not turned. A new **Snap to grid** puts a fixed-size stamp with its edges on the grid lines, from the whole squares it covers (`stampFootprint`): a bed is one by two, and turned, two by one. What is drawn is put on a **layer** by what it is: Ground, Ankle, Waist, Eye, Above and Sky. A layer is a band of the Drawing's `sort` (the order within a layer being the clock, so what is drawn later is on top, and a door over its wall), with the layer in the Drawing's flags, so dirt is under the cabbage that grows in it whichever was drawn first. This also mends stamps drawn on top of each other, whose pieces all began at the same sort and interleaved. Temporary stamps and paths are drawn in the same order. A new setting, **Draw Above and Sky layers over tokens** (off), raises those two layers in `elevation` so a canopy is drawn over a token under it. The eraser gets **Erase from**: every layer, or the one. Hovering a stamp says which it is. **Verified** by `tests/test-layers.mjs` (the layers, their order, the rules of every stamp, the footprints) and new sections of `tests/test-drawing-scene.mjs` (one to a click, size, turn, snapping, the layer and order of what is written, temporary order, the layer filter of the eraser) and `tests/test-drawing-window.mjs`. **Not yet walked in a running world**: that v14 draws a Drawing's `sort` and `elevation` as written (in particular that a raised Drawing is over a token, and that `elevation` has no other effect with scene levels), and how the snapping lands on a real grid.

- **A drawing tools window, nature stamps, and walls drawn as lines** (`scripts/window-drawing.js`, `scripts/utils-stamps.js`, `scripts/utils-drawing.js`, `scripts/manager-drawing.js`, `styles/tool-drawing.css`). A **Drawing Tools** button among Foundry's own scene controls (with the drawing tools, or the token tools for a user who has none; it opens the window and closes it again), a **Tools** button in a new Drawing Tools section of the Cartographer bar, and a Drawing Tools entry in its right-click menu, open a Blacksmith tool window with a **Drawing** tab -- sketch, line, box, ellipse, the weight, style and colour of the brush, clearing, and timed erase -- and a **Stamps** tab. The buttons already in the bar stay, and bar and window follow each other. Choosing a tool or stamp in the window starts drawing, and a stroke there is press, drag, release with the left button (right-drag still pans), not the hotkey's hold; a right-click (not a right-drag, which pans) or Stop in its footer ends it, and Undo takes back whatever was drawn last. The stamps are drawn in code, from a seed, so they take the brush colour or their own, are never the same twice, and look the same on every client: trees, pines, shrubs, grass, flowers, rocks, boulders, stumps, logs, ponds and campfires, beside the existing markers. A faint preview follows the pointer showing the stamp as it will land; dragging scatters several, at a spacing set in the window; a stamp can be turned, flipped and varied in size at random. **Keep on the scene** writes a stamp as Foundry Drawings instead of a temporary graphic, for anyone allowed to create Drawings. **Terrain paths** -- dirt, gravel, sand, cobbles, mud, a boardwalk and a stream -- are laid by dragging along the map in a **Terrain** tab, smoothed into a ribbon with an edge, a worn middle and the ground's own texture, at a width of half a square to two (`scripts/utils-terrain.js`); temporary or, with Keep on the scene, written as Drawings. **Ground patches** -- dirt, gravel, sand, mud and snow -- are soft, large stamps whose edges fade, on the Terrain tab, painted continuously while the button is down (a dab every fifth of a patch, with no gaps in a fast drag, one stroke to undo and, kept on the scene, one batch to write), for hinting at ground, not filling a scene with it. A **Utilities** tab holds an **eraser** that removes what was drawn, whole, with a wall stroke's walls, and puts it back with Undo; Erase all, Clear mine and Clear everyone's, Timed erase, and, for the GM, Token vision, Global illumination and Darkness for the scene. More stamps: **furniture** (table, round table, chair, bed, cabinet, workbench), **storage** (box, crate, barrel, chest, apple crate) and **kitchen and produce** (stove, cauldron, pumpkins, melons). **Fields and crops** on the Terrain tab -- corn, wheat, cabbage, a pumpkin patch, carrots -- are plants on soil that go on a lattice as wide as themselves, so a drag lays rows. Walls are as thick as a part of a grid square -- an eighth, a fifth or a third -- chosen as Thin, Medium or Thick, and not the brush's pixels. Walls have a **material** -- stone, brick, wood, a fence, iron bars, a hedge -- chosen apart from their kind, drawn as blocks, courses, planks, rails and posts, bars or leaves (`wallLineDrawings` in `scripts/utils-drawing.js`). The window's tabs are in its bar, so they stay when the body scrolls; each control is above what it controls, and switches are in a grid. Walls are drawn with the drawing tools' own four shapes -- sketch, line, box (a room of four walls) and ellipse (a ring of walls). A **Walls** tab, for the GM, draws real walls by dragging, with a line over them as one thing for Undo to take back; straight or freehand, snapped to Foundry's wall snap points or not. A door, secret door or window is always two points, whatever shape is chosen; drawn along a solid wall it is fitted onto it and the wall is cut around it (what is before and after stay walls, and a door that fills a wall replaces it), undone to a whole wall, and drawn with a leaf, a dot or a pane as its button shows. Every wall line has a dark edge and round ends and corners. It draws seven kinds -- a wall, an invisible wall, a terrain wall, an ethereal wall, a door (closed, open or locked), a secret door and a window -- each written as Foundry's own wall tools write it, and each with a line of its own colour (`wallKindData` in `scripts/utils-drawing.js`). Stamp sizes are measured in grid squares, so they suit any map: a tree is 1, 3 and 6 squares across at Small, Medium and Large, and every other stamp is a third of its Medium size at Small and double at Large (`squares` in `scripts/utils-stamps.js`). Documented in `documentation/userguides/userguide-sketching.md`. **Verified** by `tests/test-stamps.mjs` (the geometry, the colours, the data written for Drawings and the walls a stroke makes), `tests/test-drawing-scene.mjs` (what is written to a scene and taken back, against a stand-in scene) and `tests/test-drawing-window.mjs` (the window's HTML and its joins). **Not yet walked in a running world**: that Foundry accepts the Drawings and walls written, how the stamps look on the map, and the window, are for the map to show.

- **Walls, doors and windows from a painted map** (`scripts/manager-autowall.js`, `scripts/window-autowall.js`, `scripts/utils-autowall.js`, `styles/tool-autowall.css`). A GM clicks a wall on the scene's background image and the walls along it are drawn down the middle of the painted wall, previewed over the map before anything is written. Everything of the same material, joined to the click, is taken to be that wall: pixels are compared in Lab so that light and shadow across a wall do not stop it, the mask is thinned to a centreline, and the centreline is simplified to the wall's own thickness so a chipped wall is a plain line and not a string of points. A click that spreads into a room is refused, by width, instead of drawn. Shift-click adds more of a wall that changes material. A window with Walls, Doors and Windows modes holds Map and Options tabs; it is a Blacksmith tool window, so it can be moved, and it remembers where it was put. A door or window is found as the gap between the two facing wall ends around the click; where a wall was drawn straight across it, the opening is placed on the wall and the wall is cut around it when added, and undo makes the wall whole; the picture is used only when there is neither. It is written the way Foundry's own door and window tools write them: a door's state, sound and animation are chosen in the window, and a window's see-through distance and attenuation. Every end of a run is a handle that can be dragged; with Join nearest endpoints on, a dropped end snaps onto a nearby wall end and two walls left running straight become one; Ctrl-click puts a point in a wall the tool has found, and cuts a wall on the scene in two when the Walls layer is active. The tool has a button among Foundry's own wall tools. The picture is read from where the click lands: the top-most tile with a picture there, turned or flipped as it is on the scene, and the background when there is none. A Draw tab places walls by hand, by clicking points, each joined to the last and able to begin on an existing wall end, or by sketching a line freehand, as a wall, door or window. Clean up keeps a curved wall curved, merging walls only where every point merged stays within a few pixels of the result, and says when ends that nearly meet are just beyond the join distance. Clean up walls joins the ends of every wall on the scene within a distance and merges walls that run on straight, never merging doors or windows, and can be undone; Undo takes back a whole run. The GM's wall edits in Foundry itself now treat walls that meet as a joint (`scripts/manager-walljoin.js`, settings Join Walls Where They Meet and Join Distance, on by default): a wall end let go near another's end, dragged or drawn, snaps onto it; moving an end that other walls meet at moves their ends with it; Shift places an end freely. Documented in `documentation/userguides/userguide-walls.md`, `documentation/userguides/userguide-settings.md` and `documentation/architecture/architecture-autowall.md`. **Verified** by `tests/test-autowall-join.mjs` (the hook, against a stand-in scene), `tests/test-autowall.mjs` (the tracer on painted pictures), `tests/test-autowall-openings.mjs` (the data written for a door and a window), `tests/test-autowall-scene.mjs` (clean-up, undo, cutting a wall around a door, and adding a run, against a stand-in scene), `tests/test-autowall-flow.mjs` (the whole manager run in node against stand-ins), `tests/test-autowall-window.mjs` and `tests/test-autowall-wiring.mjs`; the tracer was also run on screenshots of the author's map, and its first stages, up to wall previews on the real scene, were walked in Foundry. The window, doors, windows, Options and clean-up have not yet been walked in a running world, which `documentation/TODO.md` tracks.


### FIXED

- **Map a Wall refused to start on a scene with no still background image** (`scripts/manager-autowall.js`). It logged "no still image" as an error and stopped, even on a scene built from tiles, which it can read from. It now goes on without a background when the scene has a still tile, says in the window that only tiles can be read, and says so when a click lands where there is none. A scene with nothing to read ends the run with a message that says why, and points to the Walls tab of the Drawing Tools window, which draws walls without a picture. **Verified** by `tests/test-autowall-flow.mjs`.


### CHANGED

- **Requires Coffee Pub Blacksmith 14.4.1** (`module.json`), for `pins.setLivePosition`: the party marker moves smoothly along a route, and the GM can pick it up mid-trip, rather than jumping at each stop.


## [14.1.0]

### ADDED

- **Routes** (`scripts/manager-routes.js`, `scripts/window-routes.js`, `scripts/utils-routes.js`). Anyone draws a route on a map scene by clicking waypoints, with the distance following the pointer; it is saved in the scene -- a player's through the active GM, who checks it is theirs -- and drawn, labelled with its name and length, for everyone. Its maker and the GM can drag its waypoints, double-click its line to add one, remove them, rename, recolour, delete, and hide it from players; anyone can turn routes off on their own screen. Each leg has a terrain (road, open ground, forest, hills, mountains, swamp, desert, snow, water); difficult terrain halves the pace in travel times and draws dashed. A waypoint drawn or dragged near another route's end snaps onto it, and routes can be ordered into journeys, each route running whichever way joins the last, with gaps found and shown; the odometer can follow a journey as well as a route. Progress is kept on the map, on the route, as effort -- difficult terrain costs double -- so every client works out the same place; an animated scene following a trip is a view of it: it tells the trip Play and Pause, its odometer reads it, and its scenery keeps its own speed. A Blacksmith pin marks the party on the map (`scripts/manager-travelpins.js`): one per map, labelled with the party's name from Blacksmith, styled in Blacksmith's Configure Pin, shown or hidden from the Routes window, moved every frame with Blacksmith's client-local `pins.setLivePosition` (saved only at rest), picked up and put down by the GM, and, deleted by the GM, kept off until added back. A route's or journey's pace is the party's speed and the bar sets time: without the world clock, how fast travel time runs (1x real time up to an hour a second); with it, only onward or back, the clock's rate shown. The Routes window has a Setup tab for what a map's routes share -- grid, pace for times, travel day, the world clock, the party marker -- and following the world clock is the map's setting, for all its routes and journeys, rather than each one's; a route's colour is chosen with a colour picker. A route or journey that follows the world clock goes with the date and time: its place is read from a timeline of changes against the world time, so the clock running moves the party, and scrubbing time moves them forward or back to where they would be then. A route or journey can be run from its map (`scripts/manager-journeys.js`): Play/Pause, Stop (the trip ends and the party stays where it is, on no route), Back to the start, Turn round, the time rate and the pace in the Routes window's bar and on the odometer, and a Play button in the sub-menubar; animated scenes that follow it move with it though they are not on screen, and the GM's client stops it at the end. A journey is a bundle of routes: the party is always on a route, progress and direction are the route's, and following a journey it goes on from each route to the next, the way they join, keeping its speed (a journey's progress from before moves onto its route once). What the map runs is chosen on purpose -- in the bar, which offers No route, by clicking a route on the map, or by dropping the party on one -- and choosing never moves the party marker: standing on the trip's line, the party is put there, and anywhere else the GM is told to move the marker onto it before it can set out. Dropped by a route, the party lands on that route (within the journey being followed, if it is one of its routes), exactly where it was put or at an end when near one; dropped at the end it was heading for, it sets out from there -- on to the journey's next route, or turned round. A route's two ends are named (Start, End, and an optional Name), filled from map notes at its ends, and it is called by them the way it is run ("Zhentil Keep → Phlan"); older names of two places are split into ends once. An animated scene can follow the party's trip on a map -- whatever is chosen there -- and one showing its odometer with no route chosen does so by itself. A trip under way when the GM's client loads is paused where the party was last seen, not where the hours the world sat closed would put it. The odometer holds its width (a minimum width, digits of equal width, a padded arrival time, a long trip name cut short), shows an icon for how the party travels (on foot, running, mounted, by boat, in the air) from its pace, and a trip with no pace chosen sets out at the system's normal pace. The Routes window closes on a scene with no routes and comes back on one with routes, as the Scene Motion window does. Travel times read as hours of travel and, past a day, days of the map's planned travel day, with warnings for long days on mounts and for forced marches. Distance is measured on square and hex grids alike: a hex's step is read from Foundry's grid as the distance between neighbouring centres, which the odometer's grid maths now uses too. A Routes window lists each route's length, its legs, and its travel time at a pace from the game system's rules or everyday ones. Scene motion's odometer can follow a route on any map: its length, converted to the scene's units, becomes the destination. `api.routes` lists routes and gives the point a distance along one reaches, for the planned progress marker. Documented in `documentation/userguides/userguide-routes.md`. **Verified** by `tests/test-scene-motion-timing.mjs` (geometry, hex steps and conversion), `tests/test-scene-motion-managers.mjs` (who may change which route, the GM relay, and simultaneous changes) and `tests/test-scene-motion-wiring.mjs` (the window's actions, strings, styles and imports); drawing walked by the GM on a square map, the rest not yet.
- **Scene motion: parallax layers, animated tiles and collections** (`scripts/manager-parallax.js`, `scripts/manager-tilemotion.js`, `scripts/manager-collections.js`, `scripts/window-parallax.js`). A GM window, opened from a new Scene Motion section of the sub-menubar, with three modes. **Parallax** scrolls layers of scenery at their own speeds -- above or below tokens, tiled or as bands, with direction, depth that follows the camera, and a start position each. **Tiles** spins managed tiles about a chosen pivot and scrolls their images within their frames. **Collections** saves which layer groups and tile groups are on and switches both at once. Groups add together and fade in and out over the mode's ease time; Play and Stop ease rather than snap. Nothing streams: every client computes positions from a few shared numbers and the server clock, so all stay in step through reloads. Layers, groups and settings can be copied from another scene, exported to a file and imported. An odometer reads distance from the ground layer's scroll on the scene's grid. Its pace is chosen from the game system's rules (D&D 5e's slow, normal and fast) or from real-world paces, or typed, and sets the ground layer's speed from the grid, scaling the other layers with it. It can follow Coffee Pub Blacksmith's world clock (`api.worldClock.rate` and the `blacksmith.worldClockRateChanged` hook), so in-world time drives the distance and the scenery speeds up with the clock to four times its pace; a stopped clock stops both. It has a destination, an ETA, and a draggable on-screen display for everyone. Every on/off setting in the window is the same switch. Documented in `documentation/userguides/userguide-scene-motion.md` and `documentation/architecture/architecture-scene-motion.md`. **Verified** by `tests/test-scene-motion-timing.mjs`, `tests/test-scene-motion-managers.mjs` and `tests/test-scene-motion-wiring.mjs`; not yet walked in a running world, which `documentation/TODO.md` tracks.

### FIXED

- **The map window offered Foundry's Detach and Re-attach Window twice on v14** (`scripts/window-mapping.js`). Its `DEFAULT_OPTIONS` copied the base class's options in before adding its own, and v14 concatenates the window controls each copying level re-contributes. It is now a plain object holding only this window's options, as Blacksmith's own windows declare theirs. **Verified** by inspection against `window-tool-base.js` in Blacksmith, whose comment records the same fault and measurement.


## [14.0.0]

### CHANGED

- **Foundry v14 is verified; v13 is still supported** (`module.json`, `README.md`). `compatibility` moves to `verified: "14"` with `minimum` held at 13, so this release runs on both. The Blacksmith requirement gained a floor of 14.1.0, where before it carried an empty `compatibility` object and therefore asserted nothing. README carries a green v14 badge beside the yellow v13 one, and the requirements in `README.md`, `documentation/home.md`, `documentation/userguides/userguide-getting-started.md` and `testing/testing-guide.md` say 13 or 14. **Verified** on the author's 14.367.0 client: PIXI reports 7.4.3 with `canvas.app.stage`, `.renderer` and `.view` intact, so the drawing tool's twenty-two PIXI call sites are unaffected; `CONFIG.Canvas.polygonBackends.sight` is still `ClockwiseSweepPolygon` with `testCollision` present; `CONFIG.Token.movement.actions` is unchanged in shape; `foundry.applications.instances` and `ApplicationV2.prototype._insertElement` are unchanged, so the serialized-window-open guard added in 13.2.2 is still required. Verified in play as well as by inspection: all five drawing shapes render and synchronise to a second client, a token walked past a closed door leaves the room behind it unmapped, a teleporting token draws no corridor between its endpoints, opening the map window twice in quick succession yields one window and no console error, and activating sketch mode with Foundry's own Drawings layer active steps off that layer and draws a Cartographer sketch.
- **The sense-type constant is read by its current name** (`scripts/atlas-mapping.js:145`). `CONST.WALL_SENSE_TYPES` is deprecated as of v14 and is removed in v16, and reading it logs a deprecation warning against this module on every scene load. The atlas now reads `CONST.EDGE_SENSE_TYPES ?? CONST.WALL_SENSE_TYPES ?? {}`, preferring the current name and falling back to the old one, so it stops warning on v14 and still resolves on 13 whichever name that version supplies. **Verified** by the 17 test suites, which exercise the atlas through the seeding and region tests, and on a running 14.367.0 world: the deprecation warning was observed against Cartographer before the change and is absent after it.
- **`canvas.drawings.controls` does not exist on v14**, so the two guarded blocks in `scripts/manager-drawing.js` that set `visible` and `active` on it are inert there. They are guarded, so nothing throws and sketch mode is unaffected. Whether v13 had that member -- and therefore whether those blocks ever suppressed anything -- is not established, because no v13 install was available to check; a grep of the local `foundry.mjs` answers for v14 only. They are kept rather than deleted: v13 is still supported, a guarded no-op costs nothing, and removing them would be a silent behaviour change on a version that cannot currently be tested. Tracked in `documentation/TODO.md`.

### FIXED

- **A teleporting token no longer risks drawing a corridor it did not walk.** No code changed: the check reads `CONFIG.Token.movement.actions[action]?.teleport === true`, which is data-driven, and v14 marks both jumping actions -- `blink` and `displace` -- as `teleport: true` while the eight travelling actions are false. Recorded here because it was a specific migration risk and the answer is that the existing shape is correct, including for module-contributed actions. **Verified** by enumerating all ten actions and their `teleport` values on the 14.367.0 client.


## [13.2.3]

### FIXED

- **An official map's row said its kind twice** (`scripts/window-mapping.js`, `_groupMaps`). A row's subtitle is built from who owns the map and what kind it is, joined with a separator -- but an artifact is owned by nobody and therefore takes its kind as its owner label, so the two halves were the same words and the row read "Official Map - Official Map". The subtitle is now built through a Set, so a value cannot appear twice however the two halves are derived. Nothing in the source suggested it: both fields were correct, and only seeing them side by side showed they were the same string. **Verified** by `tests/test-list-order.mjs`, which covers an artifact, a party map, and a player map grouped both ways, and by the screenshot in `documentation/assets/cartographer-maps.webp` that surfaced it.

### CHANGED

- **The documentation follows the suite-wide standard.** Thirteen files at the root of `documentation/` became `architecture/`, `plans/`, `userguides/` and `assets/`, with the verification backlog moved to `testing/` at the repository root; filenames are lowercase and prefixed by folder, because a filename becomes a wiki page name. Four files were deleted rather than filed: a forked copy of Blacksmith's API notes, two starter-template documents about how to build a Coffee Pub module rather than how this one works, and a resolved support ticket whose central claim had been false since April. **Verified** by `node tools/check-docs-structure.mjs`.
- **The documentation publishes to the wiki.** The five publisher files are copied from Blacksmith unchanged, and every commit to `main` touching `documentation/` now builds and pushes the wiki. **Verified** by `node tools/wiki-sync.mjs build` producing the pages, the sidebar and the Home page, with asset paths rewritten to absolute URLs.
- **Eight user guides, where there were none.** Getting started, sketching, recording a map, marking up a map, kinds of map, a player guide, a GM guide, and every setting by its on-screen name. They are written from source and from four product screenshots; nothing in them has been walked in a running world yet, and `documentation/TODO.md` records which claims are unverified and which guide is likeliest to be wrong.
- **`TODO.md` holds work, and `known-issues.md` holds defects.** Two entries that described shipped defects rather than planned work moved to the new `known-issues.md`, completed entries were deleted, and the list is prose rather than checkboxes.


## [13.2.2]

### FIXED

- **Opening the mapper twice at once built two windows, and the second broke the first**: Nothing said a window was on its way. The manager's reference to it is assigned only once opening has finished, and Foundry registers an application during its first render rather than when it is constructed, so for the length of that render both guards read empty and a second ask started a second window. Two windows sharing an id are not two windows: `_insertElement` replaces whatever it finds under that id, so the second took the first's place in the document and left the first holding an element with no parent — still believing itself rendered, because nothing had closed it. Anything that then measured it read a width off nothing. That surfaced as `Cannot read properties of null (reading 'offsetWidth')` from a `requestAnimationFrame` a frame later, with no part of this module in the stack and the window looking fine. Opening is now serialized: a second ask joins the open already in flight and receives the same window. The window also declines to position itself when it has no frame, which costs nothing — there is nothing to position — and keeps a stray measurement from throwing rather than passing quietly.

### CHANGED

- **The map window's base class is imported rather than read from `module.api`**: `extends` is evaluated when the file holding it is, so a base class resolved from `game.modules.get(...)` at the top of that file depends on `game` already existing — and a module that throws while evaluating is cached as failed rather than retried, so it would stay dead for the session. Cartographer was not exposed to that, because the map window is only ever imported when the window is first opened, long after `init`. It was still the wrong shape, and Blacksmith now publishes the base classes from its API bridge, which is a real ES module and resolves at evaluation time, so that is where the class comes from. `module.api` remains right for anything resolved after `init`, which is where the window registration continues to read it.
- **Requires Blacksmith 13.19.1 or later**, which is the release that made the window base classes importable from the API bridge.


## [13.2.1]

### NEW FEATURES

- **A map now belongs to somebody, and there are three kinds of somebody**: A map's identity used to *be* an Actor — it was filed under one, permissioned through one, and named after one — which left no way to express a map that is the party's or a map that is an artifact. A record now carries what owns it. A **player map** is a character's own, recorded as their token walks. The **party map** is held in common, one to a scene. An **official map** is an artifact: a plan of a place rather than a record of a visit. Everything that used to ask "does this user own the Actor?" now asks the question appropriate to the kind, and a record written before any of this reads as a player map — which is what it was — so nothing needs migrating.
- **Player maps are private until shared**: A character's map is now theirs alone, with an eye on its row to hand it to the rest of the party. Worth being plain about what that means: the record still travels to every client inside the scene flag, exactly as the walls themselves always have, so this decides whose list a map appears in rather than what a determined player could reach with a console open. For a table of people playing a game together that is the useful meaning of private, and the honest one to claim.
- **The party map, and two ways to fill it**: One shared map per scene, which any member may edit and only the GM may delete. It is filled by **donating** a map already recorded, or by pressing **Record** while looking at it — which gives the party everything as it is walked. The second is the first done continuously, and neither diverts the recording: the character always gets their own map of everywhere they went, because it is one reveal writing to both. Contributing is a decision, never implied by exploring; a player may keep their own map to themselves for their own reasons. The merge only ever adds, so donating twice does nothing the second time, and a square a character struck off their own map is *not* struck off the party's — somebody else may have walked it and given it to them, and their exploration is not the donor's to erase.
- **Official maps, authored rather than explored**: A GM names one and the whole scene arrives already mapped, as though a token had walked every part of it — no token involved, because a token was only ever a proxy for somebody having been somewhere and an artifact claims nothing of the sort. What counts as *inside* is settled by flooding inward from the edge of the scene: whatever the open ground cannot reach is enclosed, which needs no starting square to be guessed at, and doors seal the flood as walls do or it pours in through the front door. A scene whose rooms are not sealed has no inside to find and the map arrives blank, which is said out loud rather than left looking like a fault. From there the existing **Fix Things** and **Floor Type** menus are the drawing tools.
- **An artifact is hidden until it is found**: A plan of a dungeon is the sort of thing a party is meant to turn up, so an official map starts unseen and the GM reveals it when they have. Once revealed the party may write in its margins but not rub out what its author drew — each person may take back their own additions and nothing else, which is what makes it an artifact rather than another map to edit.
- **How heavily the squares are ruled**: A **Grid** submenu on every square offers Off, Light, Medium and Dark. It is a reading preference rather than anything about the map, so it is kept per person, sits outside every ownership check, and a player may turn the ruling down on a map they do not own without changing anybody else's view. Medium is exactly what every theme was drawn at before this was adjustable.
- **Plain floor shades**: Three flat washes with no pattern at all, alongside the seven materials. What a plain old-school map often wants is one room told apart from the next by tone rather than by what its floor is made of — and being pattern-free they are the cheapest thing the renderer draws.
- **Clearing a whole area of floor**: **Fix Things** gains *This whole area is not floor* beside the single square. The two answer different complaints and the wrong one is destructive: striking one square is how a misread corner gets fixed, and flooding from there would take the entire room that corner opens onto. The area version is bounded exactly as surfacing a floor is bounded, so it stops at the walls and doorways the map already knows about.
- **A note can hold a paragraph**: The note field was a single line of 240 characters, which made anything past a label feel like a misuse of the box it was typed into. It is now eight lines of a thousand, and the line breaks inside are kept — a room is worth a few sentences. Still only text, which is the whole convention: these are maps drawn in pencil, not documents.

### CHANGED

- **Floor patterns are quieter, and drawn at map scale**: A surface was heavier than the grid line it sat under, so the eye read it as linework rather than as texture; it is now roughly half the weight, below the ruling, where it belongs at the bottom of the hierarchy. Dirt, grass and rock were thinned to about a third of their density — at 36 pixels a square the old spacing read as noise rather than ground. Cobbles were an offset lattice of identical ellipses, which is a second grid laid over the map's own and exactly what a cobbled floor does not look like; they are now assorted sizes, each turned a different way. Boulders are angular outlines rather than circles, three to a tile instead of seven and half again as large, because a circle reads as a ball and a boulder is a lump. Brick, board and flagstone keep their lattices — that is what makes them read as brick, board and flagstone — but at half again the period and a lighter line, so they sit under the linework instead of arguing with the grid.
- **A map is named after its scene**: Titles carried the character, the party or the word *Official* as well, which said the same thing three times over — the row already names who mapped it and the heading above it says so again. Titles generated under the old scheme are cleaned up as they are read, matched exactly, so a name somebody chose for themselves survives untouched.
- **The Recorded Maps list follows the tool windows**: Maps are gathered into sections with a heading and a count and drawn as rows with a thumbnail, a title and its actions — the shape the other tool windows in the suite use. It is described entirely in the tool window's own palette, which is restated per theme, so it is correct in Light, Dark and Glass without this module deciding any of it. Within a section the shared maps lead: the artifact of the place, then the map the party holds together, then everybody's own. Recency is the right order among personal maps and the wrong one for those two, which are the same maps every time the list is opened and should not wander about in it.
- **Thumbnails show a corner of the map rather than all of it**: Fitting a whole dungeon into a 96-pixel tile put several squares in each pixel, so what survived was their average and every map came back the same grey blob. Squares are now held to a size that still reads as a square once the tile is scaled down, and the thumbnail shows as much as fits — a room and its corridors. It is framed on where the squares actually are rather than the middle of their bounding box, since one long corridor off to a side drags that middle into empty ground and the tile comes back blank. Small maps still fit whole, exactly as before.
- **Fitting the map is always offered**: It used to trade places with centring on the party, so the moment recording began the one control that recovers a lost view disappeared. Every map can be fitted; centring is the one that can be meaningless, since an artifact has nobody standing on it, so that is the one that now comes and goes.

### FIXED

- **Choosing any floor but Default made mapping crawl**: Every surfaced square became its own masked layer — thousands of them, re-rastered on every zoom step, each phased to its own position so no two could share a raster. The rock hatching had always done the identical per-square phasing with an ordinary background and never crawled, which is what identified the cause: the layer count, not the pattern. A surface is now one layer for the whole map, tiled once and cut to the squares carrying it, so at most one layer per material exists however large the map grows. Surfaces are also genuinely continuous now rather than thousands of separately aligned tiles talked into meeting at their seams — and pattern detail stopped being a performance question at all, which is why the patterns could then be redrawn freely.
- **A surface could cross a doorway**: A square that a curve cuts through skipped the boundary test entirely, because the curve cutting it *is* the wall it lies against and asking would have stopped it ever taking a surface. But a doorway is not that wall — it is a boundary the party recorded — so a surface could cross one whenever that doorway's square happened to be cut by a curve as well, and then carry on into the next room. Such a square is now asked half the question rather than none of it.
- **Clearing a floor could leave part of it behind**: Taking a surface away was bounded by the walls as they stand now, so a scene whose walls have been edited since, or a square struck off by hand, could split what was one area in two and leave the half the click did not land in unreachable except a square at a time. Clearing now follows the material wherever it runs. Two adjacent rooms of the same surface do clear together — they read as one expanse of stone, so clearing them as one is the honest reading of the click.
- **Anyone could mark up any map**: Placing and removing symbols are open to the whole party by design, and that exemption skipped every check rather than only the ownership one — so the rule was enforced by the client that asked and nothing else. A map somebody cannot see is not a map they may write on, which stopped being a theoretical distinction the moment artifacts began arriving hidden.
- **Asking whether a square is on the map no longer scans the whole map**: Six places answered it by walking an array that can hold a six-figure number of squares, once for every context menu opened and once for every change made. The answer is now worked out once per map and held against the record itself, so it cannot go stale: every write replaces the record whole, and a new one simply has no answer yet.
- **The window chrome could be built for the wrong view**: Rendering the body yields, and the toolbar was assembled afterwards from whatever view the window was in by then rather than the one the body had been drawn from — so anything switching views mid-render left the chrome reading a field that view never fills in. The chrome is now built from the same snapshot as the body, and a fresh render puts both right.


## [13.2.0]

### CHANGED

- **The map is read from the scene, not guessed at a fragment at a time**: The mapper used to derive architecture from whatever walls were visible from each square the party crossed, snapping each fragment to the grid and then reconciling it against everything earlier passes had decided. Snapping is a decision, and those decisions were being made without enough information to make them — which boundary a wall sits on, how wide a doorway is, whether two fragments are one opening, where a corner closes. Seen from somewhere else the same wall answered differently, so the record carried merge, retraction and per-source attribution layers purely to argue with itself, and the map you ended up with depended on the route you walked. Some of those questions cannot be answered from a partial view at all: a corner needs both of its walls, a run of collinear wall needs the whole run, and a curve needs the whole fan of chords that drew it. The scene's architecture is now settled once, from the walls Foundry already holds, with everything in hand — and exploration is simply a mask over it. Walking around reveals this map; it no longer computes one.
- **The GM's trace is normalized, not reproduced**: A Foundry wall is not the architecture — it is a GM's mouse-trace over a *picture* of the architecture, laid down without ever seeing the line they were following. So it wanders a couple of degrees off square, overshoots its corners, and carries jogs where a click landed badly. None of that is intentional, and nobody in play ever sees it, because all a wall does for them is stop movement and sight. What the artist drew underneath was almost certainly square, so that is what gets drawn. A run is broken into the pieces it is really made of by asking where it stops being straight — a stretch that stays within half a square of the line between its own ends *is* that line, whatever wandering it did on the way, which disposes of every kind of trace noise at once because noise is by definition small. Straight is two things, not one: staying near that line **and pointing along it**, so a wall that steps from row to row is drawn as steps rather than flattened into one long diagonal. Anything under a square is not architecture and is dropped, and a wall that goes out and comes straight back has drawn nothing at all.
- **Straight walls are square, angled walls keep their angle, curves stay curved**: A run within a few degrees of square is made exactly square, on one shared row or column, so corners close by construction rather than by luck — and a long wall that genuinely drifts across a row steps rather than averaging onto the mean, which used to put one end a full square from where it belonged. A wall set at a real angle keeps it, drawn corner to corner so it still lands on the grid. A curve keeps its true shape and is redrawn smoothly through the points the trace gave, because a wide sweep is only ever traced as a handful of long chords and drawing those chords is drawing a polygon. What separates an arc from an angular room is the turn at each joint, not the length of the chords — an arc drawn with N chords across a quarter turn bends by 90/N at each joint, while a cut corner bends by forty-five however it was traced — and an arc has to actually bow away from the line between its own ends, or a wall that merely drifted would be kept crooked.
- **Rooms come out whole**: A boundary is drawn as soon as either square it separates has been explored, so standing in a room gives you the room rather than the fragments your sightlines happened to touch. Gaps mid-wall, corners that never closed, and walls drawn as several parallel offset lines are all gone with the incremental snapping that caused them. A wall crossing a square is drawn whole or not at all: smoothing leaves a curve as a chain of short pieces, and judging them one by one cut the middle out of every crossing.
- **Floor stops at the walls**: A map drawn on squares used to fill every explored square edge to edge, which turned a curved corridor into a staircase of blocks — the walls swept round while the floor beneath them stepped. Where a wall crosses a square, the floor is now cut back to it, with rock drawn behind the part cut away so the wall reads as the end of the floor rather than a line drawn over it. Which side is floor is settled when the square is first seen and never revisited: the point the party actually stood at, or the middle of the square if they saw it. Working it out afresh at drawing time meant reading the squares around it, and those change as the party walks — so a square would swap its floor for rock, or spill floor out past a wall, long after anyone had been near it.
- **Half-squares at the walls are floor too**: Seeing a square means seeing the middle of it, which is the right question for open floor and the wrong one for a square a wall runs through — the middle of one of those is very often inside the wall, so the party could be standing against it, looking straight at the floor in it, and the square still answered no. That left the far side of a curved corridor reading as solid rock until it had been walked square by square. Those squares are now taken on wherever they touch something seen, and cut back to their share. A room's flooring reaches them too, so a surface no longer stops short of its own edges.
- **Doors take their width and kind from Foundry**: Door, locked door and window come straight from the wall document, and an opening's width is measured from the whole cluster of fragments that authored it, so a one-square doorway is never drawn as a double door.
- **Wall edits are simply correct**: Adding, moving or deleting a wall rebuilds the scene's map. There is nothing to retract and nothing to reconcile.
- **Records only hold what is the party's**: A map now stores where they have been, the surfaces they chose, the symbols they placed, the secret doors they found, which way the floor lies in each square, and nothing else. The architecture is derived from the scene and never saved.
- **Detection window**: Now purely how far the party sees around their token as they walk, rather than how much the mapper re-examines per step.
- **One way to start a map, and it starts**: The plus button in the window's chrome is gone. Creating a map is what the card at the head of the Recorded Maps list is for, and having a second way to do it made the card look optional — while the card was the one that named the scene it would map. That card is now always offered, so a GM, who can record into anybody's map, can still start another once one exists. Choosing it begins recording rather than leaving Record to be pressed: it is offered only when a token is selected and it makes a map for that token on this scene, so pressing Record afterwards was a step with one sensible answer.

- **Rules for round rooms cannot reach square ones**: Everything the curve handling needs hangs off the scene's true wall lines, and a rectilinear scene produces none — no half-squares, no barriers, no floor clipping. A hand-traced dungeon of ordinary rooms and corridors is laid on the grid and left entirely alone by the machinery that draws caves and arcs.

### NEW FEATURES

- **The map list is gathered**: A campaign grows one map per character per scene, so the Recorded Maps list became a wall of near-identical rows, every one reading *someone at somewhere*, with no way to pick out the wanted one. Maps now sit under headings, read three ways from tabs in the top bar — **Scene**, **Character**, and **Just Mine** — with each row only having to name whichever of scene or character its heading does not. All three are on screen at once, so which one is in effect is read rather than inferred, and the choice is remembered per player. Whatever is in front of the reader comes first: the scene being stood in, or the character selected. The rest follow by how recently they were drawn on. **Just Mine** shows only the reader's own, by scene — and since Foundry considers a GM the owner of every actor, a GM's own maps are whichever token they have selected, the character they are currently speaking for, while a player gets every character they own rather than one of them.
- **Fix Things**: The mapper reads walls a GM traced over a picture of walls, so now and then it renders a corner the way the trace describes it rather than the way the room plainly is. Rather than guess harder, the map takes being told. Clicking any square offers **This is a floor** and **This is not a floor**, and marking sticks — a square struck off stays off however convincingly the sightlines later argue for it, and walking past cannot quietly restore it. Where in the square the click landed is kept and used: a square a wall cuts through is part floor and part rock, and the point clicked is known to be on the floor side of it, which is the one thing about such a square that nothing else can establish. A square marked as floor also joins the flooring of the room it joins. Rock offers the Fix menu alone, since every other annotation belongs to floor.

### FIXED

- **The menubar's map menu does something**: Every item in it named its handler `callback` -- which is what Foundry's own context menus use, and what the map window's menus use -- while the menubar calls `onClick`. So the menu opened, listed the right things, and did nothing whichever one was chosen, leaving the button looking like it only opened the window. The menu also now offers pausing and resuming, so recording can be run from the bar without the map open, which is the whole point of the button. Starting to record refreshes the button where the mode is actually set rather than where it is announced, so the icon cannot be left reporting the wrong state by a path that changes mode quietly. The icon itself needed a fix in Blacksmith to move at all: the menubar decides between rebuilding and a cheap refresh from a fingerprint that did not include a tool's icon, so the button kept whichever icon it was first drawn with however often it was re-registered. **Requires Blacksmith 13.15.4 or later.**
- **Following actually follows**: The view was centred on the party when following began and then left there. Every step after that redrew the map around a camera still pointing at where the party started, so the marker walked off the edge while the window sat still. Two separate things had to be true for the view to move and only one of them was: it re-centred on a redraw when the party was being *recorded*, never when they were merely being followed. The party is also drawn from the move itself now rather than from the token document -- following redraws the instant a move is reported, and at that point the document can still be carrying the coordinates it is moving away from, which is what put the marker a square behind the party. Following pins the marker at the centre of the view the way recording does, so the party no longer drifts while the camera catches up.
- **A step writes one map, not the whole scene**: A scene flag has no partial update of its own, so every change wrote the entire container back -- every character's map on the scene, serialized to the database and broadcast to every connected client -- for one party's single step. With a full party on a well-explored scene that was a quarter of a megabyte a move, growing all session as the maps filled in. A document update addresses a path, and the path can reach inside the container to one Actor's key, so now only the map that changed crosses the wire: five to six times less at party scale, and flat as the maps grow rather than rising with them. The forced-replacement marker is used only where there is already a map to replace, since Foundry drops one whose target does not exist and that would have lost a character's first map on a scene somebody else had already mapped. Deletions still speak for the whole scene, because an absence cannot be sent as a record.
- **Nothing is read until it is looked at**: Every map in the world was read, validated and held in memory when the module loaded, and again on every scene change -- for maps on scenes nobody had visited, belonging to characters nobody was playing. Foundry already holds every scene's flags in memory, so all of that was a second copy of data that was already there: at six players across sixty scenes, 360 maps, 450ms and 17MB, every time the canvas changed. Maps are now indexed rather than read -- who, where, when and how much, which is everything the list shows -- and a map is validated in full the moment it is opened or drawn. The same campaign now indexes in 2ms and holds exactly the one map on screen. Saving still writes back every map on the scene, including the ones this client never read.
- **A map opened for elsewhere draws its own scene**: Looking at the map of the tavern while standing in the dungeon drew the dungeon's walls across it. The architecture was read from whichever scene was in play rather than from the one the map belongs to; each scene's is now kept separately, and a scene that is not on screen is measured from its own recorded grid.
- **The list heading is legible**: Foundry styles headings for its own window chrome, which is dark, so *Recorded Maps* arrived in near-white on the tool's light surface.
- **The map menu opens on a left click**: Panning is a right-drag, and a right-drag ends in a right-click as far as the browser is concerned — so the menu and the pan were the same gesture, separated only by watching how far the pointer had moved and then ignoring the menu for a moment afterwards. That was a race, and it was lost often enough to be worth removing rather than tuning. Left to open, right to pan. Squares that have no element of their own — rock, which is drawn straight through by pointer events, and anything past the hatched band, which is not drawn at all — are found from the grid's own geometry, so every square can be clicked and not only the explored ones.
- **Flooring no longer runs out through a curved wall**: Curves and angled walls do not sit on the boundary lattice, so nothing recorded that they were in the way, and surfacing a room poured straight through them into whatever lay beyond. A wall now records which steps between squares it blocks, whether or not it lies on the grid.
- **Dragging a token maps the same as stepping it**: A drag reports every square the route passed through, and in a curve most of those have their middles inside the masonry. Taking the middle as floor there kept the wrong half, so dragging across a bend spilled floor out of it while walking the same route square by square did not.

## [13.1.0]

### NEW FEATURES
- **Follow mode**: The map window can now track a token without recording anything. The marker and viewport follow live movement like a GPS, and because following never writes to a map it can be pointed at any map in the list — including another character's — so one player can act as the party's cartographer while the others drive. Walking a followed token onto ground the open map does not cover offers to start recording, asked at most once per follow session so a long unmapped corridor cannot become a stream of dialogs.
- **Floor surfaces**: Explored areas can be given a material — brick, cobblestone, dirt, grass, rock, tile, or wood — from the map's context menu. A surface applies to a whole contiguous area in one click, spreading outward from the chosen square and stopping at any recorded wall or doorway, so surfacing a room never bleeds into the corridor it opens onto. Choosing a surface names the *area* rather than the squares that happened to be mapped at the time: as exploration fills in the rest of that room the new squares adopt its surface, while a genuinely new area stays default until it is named. Default doubles as the eraser.
- **Solid rock hatching**: The ground around the mapped area is drawn as pen-and-ink hatching in the old-school convention, packed hard against the walls and thinning over three rings so the band trails off rather than stopping at a hard edge. It is derived from the explored squares at draw time and never persisted, and deliberately says nothing about what is actually out there.
- **Endless map canvas**: The map spans only the drawn bounds plus a three-square margin, wherever those bounds sit, and grows on its own as exploration reaches an edge. The grid was previously always scene-sized, so a handful of rooms rendered inside a large empty sheet.
- **Locked doors**: Foundry records the lock on the wall itself, so a locked door is now drawn with the official bolt marking without any authoring.
- **Recorded map thumbnails**: The Recorded Maps list shows a silhouette of each map, drawn to a small cached canvas keyed on the map's last change. None are generated unless the list is actually on screen.
- **Status bar**: The window footer is now a status bar carrying the tracked character's portrait and name on the left and the mapped distance on the right. Zoom and centring moved up to the top bar, and the Record button carries its label.
- **Mapping indicator**: A spinner beside the recording dot says the map is still being drawn, covering the moment between a move finishing and its linework arriving. An area that has not filled in yet reads as pending rather than as a square the map missed.
- **Recording indicator**: A pulsing dot in the corner of the map shows that movement is being recorded even while the window's bars are hidden, and holds steady in amber when recording is paused.
- **Map creation card**: Opening the window on a scene with no map you could record into now lands on the Recorded Maps list, led by a card offering to create one here.
- **Symbol names**: Placed map symbols carry a tooltip naming them.
- **Menubar quick actions**: Right-clicking Cartographer's menubar button now opens a native quick menu for Party Maps, every drawing mode, and role-appropriate drawing cleanup without opening the full secondary toolbar.
- **Map placeables**: Right-clicking an explored map square now opens Blacksmith's shared context menu with direct symbol categories for stairs and ladders, traps and mechanisms, pits and shafts, water, fire, structures, seating, workspaces, storage, sleeping, decor, and utility. Fifty lightweight inline-SVG map symbols stay crisp at every zoom; Actor owners and GMs can replace or remove the square's single persisted symbol.
- **Discovered secret doors**: Secret doors continue to look like ordinary walls until the tracked token actually crosses their Foundry wall segment, after which the map permanently promotes that edge to the official S-style secret-door symbol.
- **Old-school party mapper**: Added a Mapping tool for square-grid scenes. It opens a separate Glass-themed Blacksmith Tool window where recording permanently maps the 5×5 grid area surrounding one controlled token as it moves.
- **Shared persistent maps**: Maps are stored as party-visible Actor+Scene records and synchronized to connected users. The Recorded Maps view lists maps from every scene, while recording remains limited to the current scene.
- **Map ownership controls**: Everyone can view the party's maps. An Actor owner or GM can add, continue, rename, reset, or delete that Actor's maps.
- **Map window controls**: Added Map/List views, zoom, center-on-token, remembered pan position, mapped-distance status, tracked-token status, and confirmed map-management actions.
- **Mapping configuration**: Added world settings to enable the mapper and allow or deny player mapping.
- **Placeholder map presentation**: Added theme-aware grid tiles and a party marker using Blacksmith's Tool content-surface variables, ready for later hand-drawn asset replacement.

### Fixed
- **Multiplayer mapping accuracy**: A player recording on their own client now produces the same map a GM would. The client used to report only where its token ended up, leaving the GM to reconstruct the route as a straight line from wherever its own copy of the record thought the token had been. A move around a corner is not a straight line, so that reconstruction cut corners and walked through walls, and it needed a growing pile of state — a per-session authoritative position, a fallback to the stored last position, and a teleport reset — to guess from the right place. Foundry already reports the route it took, so the client now sends the squares it actually crossed and the GM walks exactly those. Every square is sampled from the middle of the square it belongs to, so the reading no longer depends on where in a square the token happened to be. All of the origin-guessing state is gone with the guess.
- **Marker position while recording**: The party marker no longer appears on a square the map has not confirmed. It is hidden from the first sign of movement until the map comes back with where the move ended, then fades in there. It previously showed a provisional position throughout, which meant it could be wrong and appeared to jump when the map caught up — and where the party is standing is the one thing on the map that has to be right. Hidden-then-correct cannot be wrong, and there is nothing on screen to jump from. If a confirmation never arrives, the marker gives up waiting after a few seconds and shows itself at whatever the map does know, so a dropped update cannot hide it for a whole session.
- **Movement reports and doubling back**: A move is reported once, from the whole route, rather than once per update. Foundry restates the route so far on every update while a move plays out, so accumulating them recorded the token going forwards, then back, then forwards again. The route for a movement is now replaced on each update and only committed when a new movement begins.
- **Durable map deletion**: Deleting a map now actually persists. Setting a flag performs a recursive merge, so writing a map collection with an Actor key removed reads as "no change to that key" rather than as a deletion — every delete survived in the database and returned on reload, which is why a deleted map kept coming back. The scene flag is now written as an explicit replacement so a removal sticks, and the local suppression that hid the map in the meantime reconciles against the authoritative record instead of hiding it forever.
- **Centred party tracking**: The map holds its position across renders. View state used to live in the DOM as a scroll offset and an inline margin, both destroyed on every reveal because the window re-renders its whole body — and ApplicationV2 has no scroll-preservation step to restore them. The camera is now plain window state re-applied after each render, so the map cannot jump to a corner mid-movement. While following, the marker is pinned to the exact centre of the viewport, so it holds still and the map slides beneath it instead of drifting off-centre and snapping back.
- **Settled movement**: Dragging a token reliably lands the mapped position on the square where it stopped. Nothing is reported until the token has been still briefly, and stopping recording flushes whatever route was still in flight, so the final square is always recorded.
- **Windows**: Windows are detected and drawn again, and now use a proper glyph rather than a blue line — the map is pen and ink, and a colour was the one thing on it that could not have been drawn. Two separate faults were at work: classification required a window to threshold *both* sight and light, which misses the ordinary case of a window that passes light normally; and persistence validated feature-source names against a hardcoded list of two kinds, silently discarding every window observation on its way into the record. Windows are also clustered and marked like doorways now, so one window yields one symbol instead of a mark per sample.
- **Wide doors and windows**: An opening is drawn as wide as it really is. Doorway glyphs were four hardcoded coordinate sets that could only ever be one square across, so a warehouse door rendered as a single small box. Openings now mark every square they cross and the renderer joins those marks back into one symbol, which also means a long opening is still recorded when its midpoint happens to fall out of sight.
- **Path-independent records**: The map no longer depends on the route walked through it. Which of two squares owned a boundary was decided by the observer's distance, so walking a corridor one way and then back recorded the same wall two different ways — fragmenting wide openings and making artifacts irreproducible. Boundaries are stored in one canonical form and the renderer resolves which square draws them.
- **Diagonal and curved walls**: A diagonal wall is drawn as a closed staircase instead of disconnected treads. Boundary classification took its orientation from the whole wall document, so every sample along a 45° wall snapped the same way and left every corner open. Connected walls are also walked as one run, so steps join across the joins between wall documents — which is where a curve's gaps actually fall.
- **Corner artifacts**: Two openings meeting at a corner are no longer fused into one span running diagonally through open space. Fragment clustering checked whether they shared a square before checking whether they shared a heading.
- **Locked door handling**: Locked doors take part in the same doorway reconciliation as ordinary ones and are marked once per door. Both behaviours were keyed on a string prefix that `locked-door` does not match, so a locked door skipped the stale-edge cleanup and was drawn once per sample. The bolt marking is also drawn well clear of the door box, so a wide locked door no longer reads as two ordinary ones.
- **Secret door glyph**: A secret door is drawn as unbroken wall carrying its S marking. It previously left a gap in the stroke, which read as an ordinary opening — the opposite of what a secret door means.
- **Mapping churn during movement**: A reveal is no longer forced on every sub-square nudge. Foundry turns tokens to face their movement, so almost every move reported a rotation change, which defeated the same-square guard and re-walked the whole path each time.
- **Dark and Glass map surfaces**: The map carries its own palette instead of borrowing the window's. It used the shell's scrim as paper while hardcoding black ink, and scrim turns near-black in Dark and Glass — leaving black ink on black paper. Paper and ink are now declared as a pair per theme. In Glass the translucency applies to the undiscovered area only, so explored rooms read as solid paper floating over the canvas.
- **Reachable map symbols**: The Treasure symbol was defined but belonged to no category, leaving it unreachable from the context menu. Symbol categories are consolidated from twelve to five, sorted alphabetically by their translated names, gathered under one Placeables group, with floor surfaces moved below the per-square actions.
- **Teleport-aware mapping**: Foundry Region warps and other teleport movement now reset the mapper directly to the destination and reveal only the destination's visible area. The mapper no longer reconstructs an artificial walked path through every grid square between the teleport origin and destination.
- **Durable map deletion**: Reveal processing and map mutations now share one ordered GM-side queue, so an older in-flight reveal cannot recreate a map after Delete removes it. Deleted map IDs remain tombstoned against late reveal packets; deliberately starting Record explicitly creates a fresh map and clears that tombstone.
- **Source-aware wall reconciliation**: Persisted map geometry now retains the Foundry Wall source behind each abstract edge. Re-observing a wall or doorway replaces that source's earlier opposing placement instead of accumulating a false one-cell box or double door. Distinct opposing sources remain intact, preserving real one-grid hallway walls and doors flanked by structural walls. Existing maps repair progressively as their structure is observed again.
- **Corner-safe floor visibility**: Candidate floor squares now require visibility to their center and at least two nearby cardinal samples. Rays that merely graze a closed wall endpoint no longer reveal thin floor slivers or structure behind the join; the token's occupied square remains guaranteed for narrow passages.
- **Single-glyph door normalization**: Door-wall fragments whose midpoints share one Foundry grid square are collapsed to their first and last endpoints before snapping, even when decorative or curved fragments change angle inside that square. Re-observing the normalized doorway repairs older maps by removing the stale parallel door edge across the same square. Revealed secret doors perform the same targeted repair on their former opposing wall without erasing the corridor walls beside them.
- **Mapper initialization order**: The Mapping window is now imported lazily when opened, after Blacksmith's ready-time API is available, instead of reading `game.modules` during Foundry's early ES module loading phase.
- **Mapping from secondary GM clients**: A GM now applies and persists discoveries from their own controlled token locally instead of being blocked when another connected GM is Foundry's designated `activeGM`. Player-originated discoveries still require active-GM validation.
- **Foundry v13 grid coordinates**: Mapping now calls `getOffset({x, y})` and reads its `{i, j}` row/column result. The former legacy-shaped call produced `NaN,NaN` cell keys, which were discarded by state validation and left the map visually empty.
- **Single-grid map presentation**: Removed the second floating map grid and its white border. The Glass window's grid is now the map itself: each square represents one scene grid cell, unexplored squares remain dark, and explored squares fill in directly for future floor, wall, and doorway tile layers.
- **Simplified map tiles**: Explored floor tiles are now borderless solid fills with no decorative texture or inset outline.
- **Centered party tracking**: The party marker stays fixed in the middle of the Tool window while the map recenters beneath it after movement and zoom changes.
- **Wall element classification**: The mapper now reads placed Wall document fields directly and limits rendering to physical walls, windows, and regular doors. Terrain, invisible, and ethereal boundaries are ignored; secret doors deliberately render as ordinary walls to avoid revealing them to players. Strokes use simple solid colors: black walls, blue windows, and orange doors.
- **Token-relative map tracking**: The map pin is attached to the tracked token's actual grid cell again. The viewport now pans immediately after each move to keep that cell centered, with dynamic scroll margins so tokens near any scene edge can still reach the center.
- **Larger mapping footprint**: Each token step now reveals a 5×5 area centered on the tracked token, providing a more readable old-school map than the original 3×3 footprint.
- **Old-school wall linework**: Replaced whole-cell wall fills with a graph-paper tile vocabulary. Foundry walls are simplified into horizontal and vertical strokes, corners, junctions, and deliberate stair-steps instead of reproducing exact wall coordinates. Windows render above walls, and doors render last so short doorway segments are not erased by neighboring walls.
- **Stable token following**: Token movement now relocates and recenters the party marker directly, even while crossing previously mapped cells. Mapping window renders are serialized and duplicate state broadcasts are ignored, preventing competing renders from restoring stale scroll positions and making the map jump.
- **Hand-drawn map strokes**: Increased wall, window, and door line weight and added subtly bent paths with a faint second ink pass. Shared endpoints remain exact so the sketch treatment keeps corners and junctions connected.
- **Reliable discovery accumulation**: Ordinary mapping updates now merge explored cells instead of replacing them with queued scene snapshots. Rapid movement can no longer let an older persistence update erase the newly mapped cells in front of the tracked token; explicit map resets still replace the state normally.
- **Floor grid**: Added a very light graph-paper grid to explored floor cells, preserving spatial scale without competing with the heavier hand-drawn wall, window, and door strokes.
- **Map interaction cleanup**: The Cartographer Mapping tool now opens the map for viewing instead of toggling recording. Record/Stop lives inside the map window, right-drag pans like the Foundry canvas, native scrollbars are hidden, and Street View identifies the launcher and tracked party position.
- **Rebased default zoom**: Increased the base map-cell size so the former 160% presentation is now the clearer 100% default scale, while retaining the same zoom controls and range.
- **Selected-token map context**: Opening Mapping with one selected token loads its existing scene map without forcing the viewport onto the live token. Record adds its movement, Stop retains the selected-token view, and changing selection while viewing updates the map context.
- **Predictable map navigation**: Removed mouse-wheel zoom in favor of the footer's explicit zoom buttons. Manual pan and zoom preserve the inspected map location; starting Record and every subsequent recorded token move resume smooth token following, while the Center button remains the explicit way to refocus when viewing.
- **Tile reveal animation**: Newly discovered floor and linework tiles fade and settle into place without replaying the animation on existing tiles during zoom, pan, wall updates, or ordinary rerenders. Reduced-motion preferences disable the effect.
- **Smooth movement recentering**: After manual map panning, token movement now scrolls the map smoothly back beneath the centered party marker instead of snapping there instantly.
- **Stable Record/Stop viewport**: The mapper now preserves its dynamic centering margin along with scroll coordinates, so stopping recording no longer shifts the map into the upper-left corner.
- **Distance mapped**: The map footer now reports feet mapped at five feet per discovered grid square instead of displaying the raw cell count.
- **Exploration-aware features**: Maps now persist only the abstract wall, window, and door strokes the recorded token could experience from each 5×5 reveal. Sight-blocking geometry prevents walls behind walls from leaking onto the party map, terrain walls remain ignored, and viewing an old map never rescans its live scene.
- **Reliable experienced-wall detection**: Structural discovery now uses Foundry's authoritative sight-collision backend instead of depending on a rendered token vision polygon on the GM client. Nearby corridor walls, windows, and doors are retained while intervening walls still hide geometry behind them.
- **Map window chrome**: Removed the floating control palette from the map surface. Map/List, Record/Stop, Add, and Reset now use the existing top toolbar; zoom out, center, zoom in, and the zoom readout use the footer beside mapped distance.
- **Queued path mapping**: Long and rapid token moves are now reconstructed as an ordered path through every crossed grid square. The mapper reveals and samples structure as if the token paused at each step, periodically yields for UI responsiveness, and keeps the party marker on the last completed map step until the drawing catches up.
- **Old-school door glyph**: Regular doors now use the guide's black wall-and-centered-box symbol, rotated to match horizontal or vertical placement, instead of an orange wall stroke. The glyph keeps the mapper's slightly hand-drawn line treatment.
- **Hover window chrome**: The complete Cartographer toolbar and footer now disappear when the pointer leaves the Tool window and return as theme-aware, slightly translucent overlays on hover or keyboard focus. The hidden bars reserve no empty space and their return does not resize or shift the map. List-item management controls appear only on their row.
- **Persistent map-row actions**: Rename and Delete remain visible on every manageable map entry in Recorded Maps instead of appearing only while that row is hovered. The window toolbar retains its hover-only overlay behavior.
- **Line-of-sight floor mapping**: The mapper now visibility-checks every candidate floor square before adding it to the recorded map. The 5×5 sampling neighborhood no longer reveals rooms or corridors hidden behind walls, and structural symbols remain limited to the same visible area.
- **True-position visibility sampling**: Replayed movement now casts visibility from the token's real pixel path instead of snapping each sample to its grid center. Curved or narrow passages whose walls share a token grid square no longer move the synthetic observer across the wall; the occupied square is always recorded even when its center lies beyond that wall.
- **Grid-boundary wall snapping**: Visible Foundry wall segments now snap to the nearest mapped grid boundary. Curved walls become continuous old-school stair-step boundaries instead of disconnected centerline hooks, and doors/windows use the same boundary vocabulary.
- **Selection-aware recording pause**: Recording now pauses instead of stopping when the tracked token loses control. Reselecting that token resumes from its current position without drawing across the paused interval; Stop remains available while paused.
- **Stable structure observations**: Doors now produce one midpoint symbol instead of one glyph per wall sample. Walls, windows, and doors snap to observer-independent grid boundaries, and re-observing an edge refreshes its classification instead of retaining stale alternatives.
- **Settled-movement catch-up**: Token destinations are now read directly from Foundry's update payload, followed by a short catch-up pass after movement settles. The queued map always finishes at the token's real grid cell instead of remaining one move behind.
- **Recording-only party marker**: The token marker is now shown only during an active recording session. Viewing a completed map presents the map by itself and centers on its explored drawing rather than a live token position.
- **Map-view control cleanup**: Removed the destructive clear/reset button from the map view. Destructive map management remains in the Recorded Maps list, where the target map is explicit.
- **Actor-and-scene map identity**: Replaced the single shared scene map with one map per Actor per Scene, including migration of the legacy scene map into the first Actor map continued on that scene.



## [13.0.7]

### Added
- **Settings introduction**: Added a concise introduction explaining Cartographer's temporary canvas drawing tools.
- **Feature planning**: Restored the project TODO with planned clipboard export, persistent Drawings, and an old-school mapping tool.
- **Mapping tool plan**: Added a phased implementation plan for a persistent party map. A player opens a Glass-themed Tool window from Cartographer and uses its Record button to begin revealing the 5×5 grid area around their controlled token; Stop ends recording without closing the map. The plan covers synchronization, permissions, rendering, placeholder and hand-drawn tiles, testing, and future wall-aware mapping.

### Changed
- **Simplified settings hierarchy**: Reorganized module settings under one H1 and two description-free H2 sections: **Configuration** for player-drawing enablement and erase timing, and **Drawing** for personal hotkey controls. Removed the unnecessary H3, H4, and divider headings.
- **Player-visible setting context**: Made headings that contain user-scoped settings user-scoped as well, so players see the same section context as the GM. Actual setting scopes and behavior are unchanged.
- **Settings workflow groups**: Assigned visible settings to their Configuration or Drawing group so each control remains associated with the correct heading.


## [13.0.6]

### Added
- **Toast notifications**: New `scripts/utils-toast.js` wraps Blacksmith's Toast API with a `notify(title, options)` helper — severity presets (info/warn/error) supply the accent color and default icon, and toasts are tagged with `moduleId` so Blacksmith can clear them as a group. Falls back to `ui.notifications` when Blacksmith is absent or predates the API.

### Changed
- **User feedback now uses toasts**: All six `ui.notifications` calls (clear, clear all, undo, timed erase) replaced with Blacksmith toasts. Messages gained a subtitle carrying the detail — clears report how many drawings were removed, undo says whether another one remains — and repeat actions use `stackKey` so rapid clicks replace the toast in place instead of stacking. Clearing with nothing to clear now reports "Nothing to clear" as a warning rather than claiming a clear happened.
- **Menubar button color**: Removed the explicit `iconColor` / `buttonNormalTint` / `buttonSelectedTint` keys from the menubar tool registration; the button takes Blacksmith's default coloring. They were already `null`, which Blacksmith coalesces to the default, so this is a code cleanup with no visual change. Group banner color and the destructive-button tints are unchanged.
- **Toolbar sizing**: The secondary bar now registers with Blacksmith's `size: 'default'` preset (30px) instead of a pixel `height`. Blacksmith ignores `height` and warns on it. Group banners are now additive rather than subtractive, so toolbar buttons render at full size under their banners — the old 38px was only buying banner room.

### Removed
- **`toolbar.height` setting**: Removed along with its localization strings. Under Blacksmith's scale-factor model, bar height drives every font, icon and gap in the bar, so a free-number slider was a typography control mislabelled as a height — and being client-scoped, two people at the same table saw different-sized text.

## [13.0.5]

### Fixed
- **Blacksmith bootstrap order**: Initialization could throw `Cannot read properties of null (reading 'postConsoleAndNotification')` when Cartographer’s `ready` ran before Blacksmith wired window globals like `BlacksmithUtils`.
  - Settings registration now prefers `game.modules.get('coffee-pub-blacksmith').api.utils.postConsoleAndNotification`, with safe fallbacks so registration never fails on that path.
  - When Blacksmith is active, `ready` awaits `BlacksmithAPI.waitForReady()` before registering settings and registering the module with Blacksmith.
  - Module registration uses `module.api.registerModule` first, with a fallback to `BlacksmithModuleManager` for older setups.

## [13.0.4]

### Added
- **Sketch**: Freehand drawing mode (renamed from the former “Line Tool”). First button in Drawing Mode.
- **Line Tool**: New straight-line mode. Draws a single segment from start point to end point (same interaction as Box/Ellipse: start on first move, finish on key release). Uses `fa-solid fa-slash-forward` icon.
- **Ellipse Tool**: New shape mode. Draws ellipses in a bounding box (start → end), with solid/dotted/dashed styles and sync. Uses `fa-regular fa-circle` icon.
- **Stamp Style group**: Toolbar group for “which stamp shape” when Stamp is selected
  - **Drawing Mode** (Sketch, Line, Box, Ellipse, Stamp): Chooses tool
  - **Stamp Style** (Plus, X, Dot, Arrow Right/Up/Down/Left, Rounded Square): Chooses stamp shape; behaves like Color / Line Style / Line Weight (option only, does not change mode)
  - **Stamp** button: When selected, uses the current Stamp Style for stamping on click
- **toolbar.stampStyle** setting (user scope, hidden): Persists selected stamp shape; legacy symbol modes are migrated to `drawingMode: stamp` + `stampStyle: <shape>`

### Changed
- **Drawing Mode** order and tools: **Sketch** (1), **Line Tool** (2), **Box** (3), **Ellipse** (4), **Stamp** (5)
  - Legacy freehand “Line” is now **Sketch**; saved `'line'` is migrated to `'sketch'`
  - **Box** icon: `fa-regular fa-square`
  - **Ellipse** icon: `fa-regular fa-circle`
- **Tooltips**: Removed hotkey text from tooltips so they stay correct when the hotkey is reconfigured in Foundry
- **Early-Exit When No Drawings**: Cartographer skips work when there is nothing to clear or broadcast
  - **updateScene hook**: Clears and broadcasts only when the canvas has Cartographer drawings; no-op when empty
  - **clearAllDrawings()**, **clearUserDrawings()**, **cleanupExpiredDrawings()**, **cleanupPlayerDrawings()**: Early return when there are no drawings (no broadcast, no log where applicable)
- Reduces console and socket traffic when another module fires scene-update hooks often and the canvas has no Cartographer drawings
- **toolbar.drawingMode** default set to `'sketch'`

### Technical
- Drawing mode: `drawingMode` is `'sketch' | 'line' | 'box' | 'ellipse' | 'stamp'`; `stampStyle` is used when mode is `'stamp'`
- Added `setStampStyle()`, `updateStampStyleButtons()`, Stamp Style group (order 6)
- Line tool: `startLineDrawing`, `updateLinePreview`, `finishLineDrawing`, `lineStartPoint`; reuses line broadcast/`createRemoteLine`
- Ellipse: `startEllipseDrawing`, `updateEllipsePreview`, `finishEllipseDrawing`, `_drawEllipseWithStyle`, `createRemoteEllipse`
- `_pixiDrawings.length === 0` / `?.length` guards to avoid log spam when updateScene is fired repeatedly

## [13.0.3]

### Added
- **Group Banners**: Added visual banners above toolbar button groups
  - Enabled group banners in secondary bar configuration
  - Custom banner background color (green theme: `rgba(33, 77, 16, 0.9)`)
  - Banners automatically display group names for better organization

### Changed
- **Settings Scope Migration**: Migrated 9 settings from `client` scope to `user` scope for Foundry v13 compatibility
  - Personal preferences now persist across devices per user
  - Migrated settings: `drawing.hotkeyEnabled`, `drawing.hotkeyMode`, `drawing.blockWhenTyping`
  - Migrated toolbar state settings: `toolbar.drawingMode`, `toolbar.symbolSize`, `toolbar.lineWidth`, `toolbar.lineStyle`, `toolbar.color`, `toolbar.timedEraseEnabled`
  - `toolbar.height` remains `client` scope (screen-resolution dependent)
- **Group Names**: Updated all toolbar group names to user-friendly labels
  - `mode` → `Drawing Mode`
  - `symbols` → `Stamp Size`
  - `line-width` → `Line Weight`
  - `lineStyle` → `Line Style`
  - `color` → `Color`
  - `erase` → `Utilities`
  - Group names now support spaces and proper capitalization for better readability

### Technical
- Updated group definitions to use descriptive names with spaces
- All group references updated throughout codebase (24 tool registrations)
- Settings now use Foundry v13's new `user` scope for cross-device persistence
- Group banners leverage Blacksmith API's `groupBannerEnabled` feature


## [13.0.2]

### Changed
- **Menubar API Integration**: Updated to support Blacksmith's updated Menubar API
  - Migrated from nested `Menubar` object pattern to direct API methods
  - Changed from `blacksmith.Menubar.registerTool()` to `api.registerMenubarTool()`
  - Updated API access pattern to use `game.modules.get('coffee-pub-blacksmith')?.api` directly
  - Improved error handling and API availability checks
  - Enhanced compatibility with latest Blacksmith module version

## [13.0.1]

### Added
- **Box Drawing Tool**: New drawing mode for creating rectangular boxes
  - Key-based activation (no mouse clicks required)
  - Real-time preview as mouse moves
  - Works with both hold and toggle hotkey modes
  - Supports all line styles (solid, dotted, dashed)
  - Full multi-player synchronization
- **Configurable Hotkey System**: Enhanced keybinding configuration
  - Hotkey enable/disable setting
  - Hold vs. toggle mode selection
  - Option to ignore hotkey while typing in chat/forms
  - Hotkey appears in Foundry's Configure Controls for easy rebinding
- **Toolbar Height Setting**: Configurable toolbar height slider
  - Client-scope setting (per-user preference)
  - Range: 15-100 pixels
  - Default: 38 pixels
  - Adjustable in Module Settings → Common Settings

### Changed
- **Keybinding System**: Migrated to Foundry's native keybinding API
  - Replaced manual `document.addEventListener` with `game.keybindings.register`
  - Better integration with Foundry's keyboard routing (v13+ compatible)
  - Users can now rebind the hotkey in Settings → Configure Controls
  - Improved focus handling (respects `game.keyboard.hasFocus`)
- **Box Tool Position**: Moved box button to order 2 in toolbar (after line tool)

### Fixed
- **Shadow Rendering**: Fixed "second set of dots" issue for filled symbols
  - Circle/dot shadows now render correctly (cleared lineStyle before fill)
  - Arrow shadows now render correctly (cleared lineStyle before fill)
  - Rounded square shadows now render correctly (cleared lineStyle before fill)
  - Box shadows always use solid style (not affected by line style setting)
- **Event Handler Leaks**: Fixed `detachCanvasHandlers()` to match capture flag
  - Prevents accumulation of event handlers across activations
  - Eliminates potential double-drawing and janky behavior
- **Box Drawing Completion**: Fixed box finishing at correct mouse position
  - Now uses stored last mouse position instead of synthetic event
  - Prevents boxes from finishing at (0,0) or incorrect coordinates

### Technical
- Added `lastMousePosition` state tracking for box drawing
- Improved mouse position retrieval for key-based drawing completion
- Enhanced `finishBoxDrawing()` with multiple fallback methods for coordinate retrieval
- Added `createRemoteBox()` method for remote box synchronization

## [13.0.0]

### Added
- **Drawing Tool**: Full-featured canvas drawing system with PIXI graphics
  - Real-time drawing with backslash (`\`) key activation
  - Line drawing with configurable width (thin, medium, thick)
  - Multiple line styles: solid, dotted, dashed
  - Symbol stamping: plus, x, dot, arrow (4 directions), rounded square
  - Symbol size options: small, medium, large
  - Color picker with preset colors and player color support
  - Contact shadow effects for lines and symbols
  - Undo functionality for last drawing
  - Timed erase with configurable timeout (5-120 seconds)
  - Fade-out animations when drawings are deleted (300ms smooth fade)
  - Player permissions: players can draw and erase their own drawings
- **Toolbar Integration**: Secondary toolbar via Blacksmith Menubar API
  - Mode selection: line tool and symbol tools
  - Line width selection (switch group)
  - Line style selection (switch group)
  - Color selection (switch group)
  - Erase group: clear all, undo, timed erase toggle
  - Toolbar state persistence (client-scope settings)
- **Socket Manager**: Centralized socket communication system
  - `manager-sockets.js` for all socket operations
  - Tool-agnostic socket registration and routing
  - Broadcast system for cross-client synchronization
  - Multiple API access pattern support
  - Graceful handling when socket API unavailable
- **Settings System**: Comprehensive module settings
  - Drawing tool enable/disable
  - Player drawing permissions
  - Timed erase configuration
  - Toolbar state persistence (hidden, client-scope)
- **Canvas Layer Integration**: Direct PIXI graphics on BlacksmithLayer
  - Bypasses Foundry Drawing API validation issues
  - Real-time preview during drawing
  - Proper coordinate conversion for canvas interactions

### Changed
- **Architecture**: Refactored socket code into centralized `manager-sockets.js`
  - Removed socket code from `manager-drawing.js` (~150 lines)
  - Prevents "god mode" files as module scales
  - Easier to add socket support for future tools
- **Drawing Activation**: Changed from "D" key to backslash (`\`) key
  - Prevents conflicts with Foundry movement controls
  - Key must be held while drawing (like mouse button)
- **Symbol Rendering**: Improved arrow symbol design
  - Notched triangle shape with proper proportions
  - Four directional arrows (up, down, left, right)
  - Consistent sizing with other symbols
- **Line Styles**: Enhanced dotted and dashed line rendering
  - Proportional spacing based on line width
  - Consistent intervals regardless of mouse speed
  - Improved visual quality

### Fixed
- Canvas coordinate conversion for FoundryVTT v13
- Drawing preview showing stray lines
- Foundry bounding box appearing during drawing
- Real-time preview not showing until mouse-up
- Symbol stamping not respecting activation key
- Player color extraction from Foundry Color objects
- Default line width button not matching default width setting
- Circle and square symbols missing drop shadows
- Arrow shadow color matching arrow color (now uses shadow color)

### Technical
- Event handling with capture mode to prevent Foundry conflicts
- Proper cleanup of event listeners and PIXI graphics
- Client-scope settings for toolbar state persistence
- Debug logging with `BlacksmithUtils.postConsoleAndNotification`
- Multiple socket API access patterns for compatibility
- Smooth fade-out animations using `requestAnimationFrame` with ease-out curves

## [1.0.0] - Initial Release

### Added
- Initial module structure
- Integration with Coffee Pub Blacksmith

