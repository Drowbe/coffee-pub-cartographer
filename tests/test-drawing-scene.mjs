// What the drawing tool writes to a scene, and takes back, run from the real methods in
// manager-drawing.js against a stand-in scene: a wall stroke is walls and a line, a kept stamp is
// Drawings, a temporary stamp is a canvas graphic that is broadcast with the seed it was made
// with, undo takes back whatever came last, a player cannot make walls, and a stamp that arrives
// from another client is drawn the same.
//
// It does not run Foundry: that Foundry accepts the data is for the map to show.
import fs from 'node:fs';
import {
    stampSquares, stampById, isStamp, isProceduralStamp, buildStamp, stampPalette, drawStamp, stampDrawingData, parseColor,
    isScatterStamp, isScaledStamp, stampTurn, stampLayer, stampFootprint, stampBlocks, stampUnder
} from '../scripts/utils-stamps.js';
import { layerDocs, layerById, drawingLayer, LAYERS } from '../scripts/utils-layers.js';
import { wallStrokeSegments, segmentsPath, strokeDrawingData, distanceToPolyline, drawingHit, keptGroup, wallKindById, wallKindData, discDrawingData, isOpeningKind, fitOpeningToWall, openingMarks, wallMaterialById, wallLineDrawings, wallThickness, wallLayer, ringWalls, OPENING_LIFT, DOOR_LEAF, WINDOW_GLASS } from '../scripts/utils-drawing.js';
import { SKIP_JOIN, wallsOnLevel, otherLevels } from '../scripts/utils-autowall.js';
import { terrainById, terrainPalette, smoothPath, buildTerrain, MAX_TEXTURE } from '../scripts/utils-terrain.js';

const src = fs.readFileSync('scripts/manager-drawing.js', 'utf8');
const slice = (from, to) => {
    const a = src.indexOf(from);
    const b = src.indexOf(to, a);
    if (a < 0 || b < 0) throw new Error(`could not locate ${from.trim().slice(0, 40)}`);
    return src.slice(a, b);
};
const methods = slice('    // ===== STAMPS ====', '    // ===== THE TOOLS WINDOW');
const toolButton = slice('    addDrawingTool(controls) {', '    /** Open the drawing tools window, or bring');
const undo = slice('    undoLastDrawing() {', '    /**\n     * Clean up drawings from a specific player');
const MAX_SCATTER = Number(src.match(/const MAX_SCATTER = (\d+)/)[1]);
const KEPT_SPECKS = Number(src.match(/const KEPT_SPECKS = (\d+)/)[1]);
const WALL_CASING = src.match(/const WALL_CASING = '([^']+)'/)[1];
const pointer = slice('    /** The button went down on the map', '    /** Stop drawing from the window. */');
const wallOptions = slice('    setEraseLayer(layer) {', '    setLineStyle(style) {');
const strokeMode = slice('    _strokeMode() {', '    /**\n     * Set the stamp style');

const MODULE = { ID: 'coffee-pub-cartographer', NAME: 'Cartographer' };
const notices = [];
const notify = (title, options) => notices.push({ title, ...options });
const CONST = {
    DRAWING_FILL_TYPES: { NONE: 0, SOLID: 1 },
    GRID_SNAPPING_MODES: { VERTEX: 1, CENTER: 2 },
    EDGE_SENSE_TYPES: { NONE: 0, LIMITED: 10, NORMAL: 20, PROXIMITY: 30, DISTANCE: 40 },
    WALL_DOOR_TYPES: { NONE: 0, DOOR: 1, SECRET: 2 },
    WALL_DOOR_STATES: { CLOSED: 0, OPEN: 1, LOCKED: 2 }
};
const foundry = { utils: { randomID: (() => { let n = 0; return () => `id${++n}`; })() }, get applications() { return foundryApplications; } };
let isGM = true;
let canCreate = true;
let savedMode = 'box';
let aboveTokens = false;
let confirmAnswer = true;
const game = {
    get user() { return { id: 'u1', name: 'Una', isGM, can: () => canCreate }; },
    settings: { get: (_module, key) => (key === 'drawing.aboveTokens' ? aboveTokens : savedMode), set() {} }
};
const foundryApplications = { api: { DialogV2: { confirm: async () => confirmAnswer } } };

class Collection {
    constructor() { this.map = new Map(); }
    has(id) { return this.map.has(id); }
    get size() { return this.map.size; }
    get contents() { return [...this.map.values()]; }
    [Symbol.iterator]() { return this.contents[Symbol.iterator](); }
}
const makeScene = () => {
    let counter = 0;
    const scene = {
        walls: new Collection(),
        drawings: new Collection(),
        levels: { size: 1 },
        creates: [],
        failNext: null,
        async createEmbeddedDocuments(type, data, options = {}) {
            if (scene.failNext === type) { scene.failNext = null; throw new Error('refused'); }
            scene.creates.push([type, data, options]);
            const collection = type === 'Wall' ? scene.walls : scene.drawings;
            return data.map(d => {
                const id = options.keepId && d._id ? d._id : `${type}${++counter}`;
                const doc = { ...d, id, isOwner: true, toObject() { const { id: own, isOwner, toObject, ...rest } = doc; return { ...rest, _id: own }; } };
                collection.map.set(id, doc);
                return doc;
            });
        },
        wallUpdates: [],
        async updateEmbeddedDocuments(type, updates, options = {}) {
            const collection = type === 'Wall' ? scene.walls : scene.drawings;
            for (const update of updates) {
                Object.assign(collection.map.get(update._id), update);
                scene.wallUpdates.push([type, update, options]);
            }
            return [];
        },
        updates: [],
        async update(changes) { scene.updates.push(changes); },
        async deleteEmbeddedDocuments(type, ids) {
            const collection = type === 'Wall' ? scene.walls : scene.drawings;
            for (const id of ids) collection.map.delete(id);
        }
    };
    return scene;
};
let scene = makeScene();
const canvas = {
    get scene() { return scene; },
    grid: {
        size: 100, isSquare: true,
        // The middle of the square, or the nearest corner.
        getSnappedPoint: ({ x, y }, { mode } = {}) => mode === CONST.GRID_SNAPPING_MODES.CENTER
            ? { x: Math.floor(x / 100) * 100 + 50, y: Math.floor(y / 100) * 100 + 50 }
            : mode === CONST.GRID_SNAPPING_MODES.VERTEX
                ? { x: Math.round(x / 100) * 100, y: Math.round(y / 100) * 100 }
                : { x: Math.round(x / 50) * 50, y: Math.round(y / 50) * 50 }
    },
    walls: null,
    level: null,
    dimensions: { distance: 5 }
};
globalThis.PIXI = { Graphics: class { constructor() { this.calls = []; this.destroyed = false; return new Proxy(this, { get: (t, n) => (n === 'parent' ? undefined : n === 'destroy' ? () => { t.destroyed = true; } : n in t ? t[n] : (...a) => t.calls.push([n, ...a])) }); } } };

class DrawingTool {
    static strSmallSymbolSize = 40;
    static strMediumSymbolSize = 80;
    static strLargeSymbolSize = 140;
}
const Harness = eval(`(() => {
return class Harness {
${strokeMode}
${methods}
${wallOptions}
${pointer}
${toolButton}
${undo}
};
})()`);

const added = [];
const make = () => {
    const tool = new Harness();
    Object.assign(tool, {
        state: {
            drawingMode: 'wall', stampStyle: 'tree', symbolSize: 'medium', timedEraseEnabled: false,
            brushSettings: { size: 6, color: 'rgba(186, 60, 49, 0.7)', type: 'pen' },
            stamp: { natural: true, keep: false, rotate: true, jitter: true, turn: 0, snap: true, spacing: 1, terrain: 'dirt', pathWidth: 1 },
            eraseLayer: 'all',
            wallShape: 'line', wallSnap: true, wallKind: 'wall', wallDoor: 'closed', wallMaterial: 'plain'
        },
        services: { canvasLayer: { added: [], addChild(g) { this.added.push(g); } } },
        _pixiDrawings: [], _kept: [], _roll: null, _lastDrawing: null,
        _erased: new Set(), _eraseBatch: { Wall: [], Drawing: [] }, _eraseQueue: Promise.resolve(), _erasing: false,
        notifyChange() { this.changes = (this.changes ?? 0) + 1; },
        extractAlphaFromRgba: color => Number((color.match(/,\s*([\d.]+)\)$/) ?? [])[1] ?? 1),
        getExpirationTime: () => null,
        scheduleCleanup() { this.scheduled = true; },
        broadcastDrawingCreation(data) { added.push(data); },
        removePreviewSymbol() {},
        _fadeOutAndRemove(graphics) { graphics.parent?.removeChild(graphics); },
        broadcastDrawingDeletion(clear, user, id) { (this.broadcastDeleted ??= []).push(id); },
        deleteDrawingById(id) { this.deleted = [...(this.deleted ?? []), id]; this._pixiDrawings = this._pixiDrawings.filter(d => d.id !== id); },
        getWorldCoordinates: event => ({ x: event.x, y: event.y })
    });
    return tool;
};

let failures = 0;
const check = (label, ok, detail = '') => {
    if (ok) { console.log(`  ok    ${label}`); return; }
    failures++;
    console.log(`  FAIL  ${label}${detail ? `\n        ${detail}` : ''}`);
};

console.log('the mode a stroke is');
{
    const tool = make();
    check('wall in line shape strokes as a line', tool._strokeMode() === 'line');
    tool.state.wallShape = 'sketch';
    check('wall in sketch shape strokes as a sketch', tool._strokeMode() === 'sketch');
    tool.state.drawingMode = 'box';
    check('any other mode is itself', tool._strokeMode() === 'box');
}

console.log('\na wall stroke');
{
    scene = makeScene();
    const tool = make();
    await tool.createWallStroke([[12, 8], [388, 14]]);
    const walls = scene.creates.filter(([type]) => type === 'Wall');
    const lines = scene.creates.filter(([type]) => type === 'Drawing');
    check('one wall is written, with its line, the dark line under it, and a disc at each end of both', walls.length === 1 && walls[0][1].length === 1 && lines.length === 1 && lines[0][1].length === 6);
    check('the wall is where the snap put it', walls[0][1][0].c.join() === '0,0,400,0');
    check('the wall and the line carry the same group flag', walls[0][1][0].flags[MODULE.ID].drawnWall.id === lines[0][1][3].flags[MODULE.ID].drawnWall.id);
    check('the line is the colour of the kind, at the brush\'s width', lines[0][1][3].strokeColor === wallKindById('wall').color && lines[0][1][3].strokeWidth === wallThickness('medium', 100) && lines[0][1][3].strokeAlpha === 1);
    check('a plain wall is written as Foundry\'s defaults: no sense fields at all', !('door' in walls[0][1][0]) && !('light' in walls[0][1][0]) && !('threshold' in walls[0][1][0]));
    check('the line is open: no fill', [lines[0][1][0], lines[0][1][3]].every(d => d.fillType === 0));
    check('the line runs along the wall', [lines[0][1][0], lines[0][1][3]].every(d => d.shape.points.join() === '0,0,400,0' && d.x === 0 && d.y === 0));
    check('under the line is a darker, wider one, so the wall shows on any map', lines[0][1][0].strokeColor === WALL_CASING && lines[0][1][0].strokeWidth === wallThickness('medium', 100) + 4 && lines[0][1][0].sort < lines[0][1][3].sort);
    const discs = lines[0][1].filter(d => d.fillType === 1);
    check('the ends are round: a dark disc and a coloured one at each end', discs.length === 4 && discs.filter(d => d.fillColor === WALL_CASING).length === 2 && discs.filter(d => d.fillColor === wallKindById('wall').color).length === 2);
    check('the discs are as wide as the lines they cap', discs.filter(d => d.fillColor === WALL_CASING).every(d => d.shape.width >= 24 && d.shape.width <= 25) && discs.filter(d => d.fillColor !== WALL_CASING).every(d => d.shape.width >= 20 && d.shape.width <= 21));
    check('the discs sit on the ends of the wall', [0, 400].every(x => discs.some(d => Math.abs(d.x + d.shape.width / 2 - x) <= 1)));
    const first = Math.min(...lines[0][1].map(d => d.sort));
    check('dark below, colour above: every dark thing sorts under every coloured one', Math.max(...lines[0][1].filter(d => d.sort === first).map(d => d.sort)) < Math.min(...lines[0][1].filter(d => d.sort === first + 1).map(d => d.sort)) && lines[0][1].filter(d => d.sort === first).length === 3);
    check('both carry the same group flag, so the eraser takes both', lines[0][1].every(d => d.flags[MODULE.ID].drawnWall.id === lines[0][1][0].flags[MODULE.ID].drawnWall.id));
    check('it is one thing to take back, with both kinds in it', tool._kept.length === 1 && tool._kept[0].wallIds.length === 1 && tool._kept[0].drawingIds.length === 6);
    check('the window is told', tool.changes >= 1);
}
{
    scene = makeScene();
    const tool = make();
    tool.state.wallSnap = false;
    await tool.createWallStroke([[12, 8], [388, 14]]);
    check('with snap off the wall is where it was drawn', scene.creates[0][1][0].c.join() === '12,8,388,14');
}
{
    scene = makeScene();
    const tool = make();
    tool.state.wallShape = 'sketch';
    const points = [];
    for (let i = 0; i <= 40; i++) points.push([i * 10, 2 * Math.sin(i)]);
    for (let i = 1; i <= 40; i++) points.push([400, i * 10 + 2 * Math.sin(i)]);
    await tool.createWallStroke(points);
    const walls = scene.creates.find(([type]) => type === 'Wall')[1];
    check('a freehand stroke along two sides makes a few walls', walls.length >= 2 && walls.length <= 4, `got ${walls.length}`);
    check('every wall is four numbers', walls.every(w => w.c.length === 4 && w.c.every(Number.isFinite)));
    check('one line is drawn over all of them', scene.creates.filter(([type]) => type === 'Drawing').length === 1);
    const drawn = scene.creates.find(([type]) => type === 'Drawing')[1];
    const corners = walls.length + 1;
    check('a corner where two walls meet has a disc, so it is a joint and not two slabs', drawn.filter(d => d.fillType === 1).length === corners * 2);
    check('and a run of walls is still one line over one dark line', drawn.filter(d => d.fillType === 0).length === 2);
    check('the walls are one group', new Set(walls.map(w => w.flags[MODULE.ID].drawnWall.id)).size === 1);
}
{
    scene = makeScene();
    const tool = make();
    await tool.createWallStroke([[10, 10], [20, 20]]);
    check('a stroke too short to be a wall writes nothing', scene.creates.length === 0 && tool._kept.length === 0);
}
{
    scene = makeScene();
    scene.levels = { size: 2 };
    canvas.level = { id: 'L2' };
    const tool = make();
    await tool.createWallStroke([[0, 0], [300, 0]]);
    check('on a scene with levels a wall belongs to the level looked at', scene.creates[0][1][0].levels.join() === 'L2');
    canvas.level = null;
}
{
    scene = makeScene();
    isGM = false;
    notices.length = 0;
    const tool = make();
    await tool.createWallStroke([[0, 0], [300, 0]]);
    check('a player makes no wall, and is told why', scene.creates.length === 0 && notices.some(n => /Only the GM/.test(n.title)));
    isGM = true;
}
{
    scene = makeScene();
    scene.failNext = 'Drawing';
    notices.length = 0;
    const tool = make();
    await tool.createWallStroke([[0, 0], [300, 0]]);
    check('if the line is refused the user is told, and nothing is recorded to undo', notices.some(n => /Could not draw/.test(n.title)) && tool._kept.length === 0);
}

console.log('\ndoors and windows are two points');
{
    const sketch = [];
    for (let i = 0; i <= 30; i++) sketch.push([i * 10, 40 * Math.sin(i / 3)]);
    const toolFor = kind => { const t = make(); t.state.wallKind = kind; t.state.wallShape = 'sketch'; return t; };
    check('a door drawn freehand strokes as a line', toolFor('door')._strokeMode() === 'line' && toolFor('secret')._strokeMode() === 'line' && toolFor('window')._strokeMode() === 'line');
    check('a wall drawn freehand still strokes as a sketch', toolFor('wall')._strokeMode() === 'sketch' && toolFor('terrain')._strokeMode() === 'sketch');
    for (const kind of ['door', 'secret', 'window']) {
        scene = makeScene();
        const tool = toolFor(kind);
        await tool.createWallStroke(sketch);
        const walls = scene.creates.find(([type]) => type === 'Wall')[1];
        check(`${kind}: a freehand stroke is one wall, from the first point to the last`, walls.length === 1 && walls[0].c.join() === '0,0,300,0', walls.map(w => w.c.join()).join(' | '));
    }
    scene = makeScene();
    const wall = toolFor('wall');
    await wall.createWallStroke(sketch);
    check('where a freehand wall is still several', scene.creates.find(([type]) => type === 'Wall')[1].length > 1);
    check('isOpeningKind says which', isOpeningKind('door') && isOpeningKind('secret') && isOpeningKind('window') && !isOpeningKind('wall') && !isOpeningKind('invisible'));
}

console.log('\nwalls as a box and as an ellipse');
{
    const strokeShape = async (shape, kind = 'wall', points = [[3, 4], [304, 203]]) => {
        scene = makeScene();
        const tool = make();
        tool.state.wallShape = shape;
        tool.state.wallKind = kind;
        await tool.createWallStroke(points);
        return { tool, walls: scene.creates.find(([type]) => type === 'Wall')?.[1] ?? [], drawn: scene.creates.find(([type]) => type === 'Drawing')?.[1] ?? [] };
    };
    {
        const { walls, drawn, tool } = await strokeShape('box');
        check('a box is a room of four walls', walls.length === 4 && walls.map(w => w.c.join()).join('|') === '0,0,300,0|300,0,300,200|300,200,0,200|0,200,0,0');
        check('with its line, drawn round the room', drawn.length > 6 && drawn.filter(d => d.fillType === 1).length === 2 * 5);
        check('the walls are one group, with the line', new Set(walls.map(w => w.flags[MODULE.ID].drawnWall.id)).size === 1 && drawn.every(d => d.flags[MODULE.ID].drawnWall.id === walls[0].flags[MODULE.ID].drawnWall.id));
        await tool._undoKept();
        check('and undo takes the whole room', scene.walls.size === 0 && scene.drawings.size === 0);
    }
    {
        const { walls } = await strokeShape('ellipse', 'wall', [[0, 0], [800, 600]]);
        check('an ellipse is a ring of walls', walls.length >= 12 && walls.every(w => w.c.length === 4 && (w.c[0] !== w.c[2] || w.c[1] !== w.c[3])));
        check('closed: each wall begins where the last ended', walls.every((w, i) => w.c[0] === walls[(i + walls.length - 1) % walls.length].c[2] && w.c[1] === walls[(i + walls.length - 1) % walls.length].c[3]));
    }
    {
        const { walls } = await strokeShape('box', 'door');
        check('a door is two points whatever the shape: a box is not a room of doors', walls.length === 1);
        const window_ = await strokeShape('ellipse', 'window');
        check('nor a window', window_.walls.length === 1);
    }
    {
        const { walls } = await strokeShape('box', 'invisible');
        check('a box of invisible walls is four invisible walls', walls.length === 4 && walls.every(w => w.sight === CONST.EDGE_SENSE_TYPES.NONE));
        const brick = make();
        scene = makeScene();
        brick.state.wallShape = 'box';
        brick.state.wallMaterial = 'brick';
        await brick.createWallStroke([[0, 0], [300, 200]]);
        check('and a box of brick is brick all round', scene.creates.find(([type]) => type === 'Drawing')[1].every(d => d.flags[MODULE.ID].drawnWall.material === 'brick') && scene.walls.size === 4);
    }
    {
        const tiny = await strokeShape('box', 'wall', [[10, 10], [30, 20]]);
        check('a box too small to be a room is not written', tiny.walls.length === 0 && scene.creates.length === 0);
    }
    for (const [shape, mode] of [['sketch', 'sketch'], ['line', 'line'], ['box', 'box'], ['ellipse', 'ellipse']]) {
        const t = make();
        t.state.wallShape = shape;
        check(`wall, ${shape}, strokes as ${mode}`, t._strokeMode() === mode);
        t.state.wallKind = 'door';
        check(`but a door never does: it is a line`, t._strokeMode() === 'line');
    }
    {
        const t = make();
        const saved = [];
        game.settings.set = (...args) => saved.push(args);
        t.setWallOption('shape', 'box');
        const afterBox = t.state.wallShape;
        t.setWallOption('shape', 'ellipse');
        const afterEllipse = t.state.wallShape;
        t.setWallOption('shape', 'nonsense');
        game.settings.set = () => {};
        check('the shape is chosen from the four, and is remembered; nonsense is a line', afterBox === 'box' && afterEllipse === 'ellipse' && t.state.wallShape === 'line' && saved[0][2].shape === 'box');
    }
}

console.log('\nmaterials');
{
    const strokeWith = async (material, kind = 'wall') => {
        scene = makeScene();
        const tool = make();
        tool.state.wallKind = kind;
        tool.state.wallMaterial = material;
        await tool.createWallStroke([[0, 0], [500, 0]]);
        return { tool, drawn: scene.creates.find(([type]) => type === 'Drawing')[1], wall: scene.creates.find(([type]) => type === 'Wall')[1][0] };
    };
    const plain = await strokeWith('plain');
    check('a plain wall is as it was: six Drawings', plain.drawn.length === 6);
    for (const material of ['stone', 'brick', 'wood', 'fence', 'iron', 'hedge']) {
        const { drawn, wall } = await strokeWith(material);
        check(`${material}: drawn as that, with more than a plain line`, drawn.length > 6 && !drawn.some(d => d.strokeColor === wallKindById('wall').color || d.fillColor === wallKindById('wall').color));
        check(`${material}: the Drawings and the wall remember the material`, drawn.every(d => d.flags[MODULE.ID].drawnWall.material === material) && wall.flags[MODULE.ID].drawnWall.material === material);
    }
    {
        const { drawn, wall } = await strokeWith('brick', 'door');
        check('a door is drawn as a door, whatever the material', drawn.length === 8 && wall.flags[MODULE.ID].drawnWall.material === 'plain' && drawn.every(d => d.strokeColor !== wallMaterialById('brick').color));
        const window_ = await strokeWith('stone', 'window');
        check('and a window', window_.drawn.length === 8);
    }
    {
        const { drawn, wall } = await strokeWith('stone', 'invisible');
        check('a wall of another kind is drawn in the material, and keeps what its kind does', drawn.length > 6 && wall.sight === CONST.EDGE_SENSE_TYPES.NONE && wall.move === CONST.EDGE_SENSE_TYPES.NORMAL);
    }
    {
        const { tool } = await strokeWith('stone');
        await tool._undoKept();
        check('undo takes a stone wall and every piece of it', scene.walls.size === 0 && scene.drawings.size === 0);
    }
    {
        scene = makeScene();
        const tool = make();
        tool.setDrawingMode = mode => { tool.mode = mode; };
        tool.updateModeButtons = () => {};
        tool.startFromWindow = () => { tool.started = true; };
        tool.chooseMaterial('fence');
        check('choosing a fence from a plain wall chooses a wall that stops movement only, and starts', tool.state.wallMaterial === 'fence' && tool.state.wallKind === 'invisible' && tool.mode === 'wall' && tool.started === true);
        const hedge = make();
        hedge.setDrawingMode = () => {};
        hedge.updateModeButtons = () => {};
        hedge.startFromWindow = () => {};
        hedge.chooseMaterial('hedge');
        check('a hedge, a terrain wall', hedge.state.wallKind === 'terrain');
        const door = make();
        door.state.wallKind = 'door';
        door.setDrawingMode = () => {};
        door.updateModeButtons = () => {};
        door.startFromWindow = () => {};
        door.chooseMaterial('fence');
        check('a kind already chosen is kept: a door stays a door', door.state.wallKind === 'door' && door.state.wallMaterial === 'fence');
        const stone = make();
        stone.setDrawingMode = () => {};
        stone.updateModeButtons = () => {};
        stone.startFromWindow = () => {};
        stone.chooseMaterial('stone');
        check('a material with no suggestion leaves the kind alone', stone.state.wallKind === 'wall' && stone.state.wallMaterial === 'stone');
        const later = make();
        later.state.wallKind = 'terrain';
        later.setDrawingMode = () => {};
        later.updateModeButtons = () => {};
        later.startFromWindow = () => {};
        later.chooseMaterial('fence');
        check('and so does a kind chosen by hand: terrain stays terrain', later.state.wallKind === 'terrain');
        isGM = false;
        const player = make();
        player.chooseMaterial('stone');
        check('a player cannot choose one', player.state.wallMaterial === 'plain');
        isGM = true;
        const saved = [];
        game.settings.set = (...args) => saved.push(args);
        const remember = make();
        remember.setWallOption('material', 'brick');
        remember.setWallOption('material', 'nonsense');
        game.settings.set = () => {};
        check('the material is remembered, and nonsense is refused', remember.state.wallMaterial === 'brick' && saved.at(-1)[2].material === 'brick');
    }
}

console.log('\nthe marks on a door and a window');
{
    const draw = async kind => {
        scene = makeScene();
        const tool = make();
        tool.state.wallKind = kind;
        await tool.createWallStroke([[0, 0], [100, 0]]);
        return scene.creates.find(([type]) => type === 'Drawing')[1];
    };
    const plain = await draw('wall');
    const door = await draw('door');
    const secret = await draw('secret');
    const window_ = await draw('window');
    const thick = wallThickness('medium', 100);
    check('a wall has no mark: just its lines and discs', plain.length === 6);
    check('a door has a pale leaf and a handle over its line', door.length === 8 && door.at(-2).fillColor === DOOR_LEAF && door.at(-2).fillType === 1 && door.at(-2).strokeColor === WALL_CASING && door.at(-1).fillColor === WALL_CASING);
    check('the leaf is across the middle, a little wider than the wall, and not the whole door', (() => { const leaf = door.at(-2); return leaf.shape.width < 100 && leaf.shape.width > 40 && leaf.shape.height > thick && leaf.shape.height < thick * 2.2 && Math.abs(leaf.x + leaf.shape.width / 2 - 50) < 2; })());
    check('it is not a black block: the only big filled shape is the pale leaf', door.filter(d => d.fillType === 1 && d.shape.width > 30).every(d => d.fillColor === DOOR_LEAF));
    check('a secret door has the leaf, a handle and a dot in its own colour', secret.length === 9 && secret.at(-3).fillColor === DOOR_LEAF && secret.at(-1).fillColor === wallKindById('secret').color && secret.at(-1).shape.width < 20);
    check('a window has a pane of glass, as thick as the wall, with a bright line down it', window_.length === 8 && window_.at(-2).fillColor === WINDOW_GLASS && window_.at(-2).shape.height < thick && window_.at(-1).strokeColor === '#ffffff' && window_.at(-1).fillType === 0);
    const later = await draw('wall');
    check('a door and a window are drawn above every wall, also a wall drawn after them', [door, secret, window_].every(list => Math.min(...list.map(d => d.sort)) > Math.max(...plain.map(d => d.sort)) && Math.min(...list.map(d => d.sort)) > Math.max(...later.map(d => d.sort))));
    check('and their marks above their own lines', Math.min(...door.slice(6).map(d => d.sort)) > Math.max(...door.slice(0, 6).map(d => d.sort)));
    check('the marks carry the group flag, so the eraser takes them too', [door, secret, window_].every(list => list.every(d => d.flags[MODULE.ID].drawnWall.id === list[0].flags[MODULE.ID].drawnWall.id)));
    check('an opening too short to hold a mark has none', openingMarks('door', [[0, 0], [10, 0]], { weight: 6, color: '#0f0', casing: '#000' }).length === 0);
    check('and a kind that has none, none', openingMarks('wall', [[0, 0], [100, 0]], { weight: 6, color: '#fff', casing: '#000' }).length === 0);
    const turned = openingMarks('door', [[0, 0], [0, 100]], { weight: 20, color: '#0f0', casing: '#000' })[0];
    check('on a door that runs down the map the leaf runs down it', turned.shape.height > turned.shape.width);
}

console.log('\nan opening drawn on a wall shared by two levels');
{
    scene = makeScene();
    await scene.createEmbeddedDocuments('Wall', [{ c: [0, 0, 1000, 0], flags: {} }]);
    scene.creates.length = 0;
    scene.levels = new Set([{ id: 'ground' }, { id: 'first' }]);
    canvas.level = { id: 'first' };
    const tool = make();
    tool.state.wallKind = 'door';
    await tool.createWallStroke([[300, 10], [400, -8]]);
    const created = scene.creates.find(([type]) => type === 'Wall')[1];
    const filler = created.find(w => !w.door && w.c.join() === '300,0,400,0');
    check('the other level keeps a wall where the door goes', filler?.levels.join() === 'ground', JSON.stringify(created.map(w => [w.c, w.levels])));
    await tool._undoKept();
    check('and undo takes that wall away again', scene.walls.size === 1, `${scene.walls.size}`);
    canvas.level = null;
}

console.log('\nan opening drawn on a wall');
{
    const setup = async (wallC = [0, 0, 1000, 0], extra = {}) => {
        scene = makeScene();
        await scene.createEmbeddedDocuments('Wall', [{ c: wallC, flags: {}, ...extra }]);
        scene.creates.length = 0;
        const tool = make();
        return tool;
    };
    {
        const tool = await setup();
        tool.state.wallKind = 'door';
        await tool.createWallStroke([[300, 10], [400, -8]]);
        const created = scene.creates.find(([type]) => type === 'Wall');
        check('a door on a wall is fitted onto it, on the wall\'s line', created[1][0].c.join() === '300,0,400,0');
        check('and the rest of the wall after it is a wall of its own', created[1].length === 2 && created[1][1].c.join() === '400,0,1000,0');
        check('the wall is cut short to what is before the door', scene.wallUpdates.some(([type, u]) => type === 'Wall' && u.c.join() === '0,0,300,0'));
        check('so the wall is a wall, a door and a wall', scene.walls.size === 3);
        check('it is cut without the join hook moving its ends', created[2][SKIP_JOIN] === true && scene.wallUpdates.every(([, , o]) => o[SKIP_JOIN] === true));
        check('the door remembers what it was cut from', created[1][0].flags[MODULE.ID].drawnWall.cutFrom.c.join() === '0,0,1000,0');
        check('the tail is a plain wall, not a door', !created[1][1].door && !('cutFrom' in (created[1][1].flags?.[MODULE.ID]?.drawnWall ?? {})));
        await tool._undoKept();
        const left = [...scene.walls.map.values()];
        check('undo takes the door and puts the wall back whole', scene.walls.size === 1 && left[0].c.join() === '0,0,1000,0');
        check('and takes the line and its marks', scene.drawings.size === 0);
    }
    {
        const tool = await setup();
        tool.state.wallKind = 'window';
        await tool.createWallStroke([[0, 6], [100, 4]]);
        check('a window at the start of a wall leaves one wall, after it', scene.walls.size === 2 && scene.wallUpdates.some(([, u]) => u.c.join() === '100,0,1000,0'));
        check('and the window is on the wall', [...scene.walls.map.values()].some(w => w.c.join() === '0,0,100,0' && w.threshold));
    }
    {
        const tool = await setup([0, 0, 100, 0]);
        tool.state.wallKind = 'door';
        await tool.createWallStroke([[3, 5], [96, -4]]);
        const survivors = [...scene.walls.map.values()];
        check('a door that fills a wall replaces it', survivors.length === 1 && survivors[0].door === 1 && survivors[0].c.join() === '0,0,100,0');
        await tool._undoKept();
        const back = [...scene.walls.map.values()];
        check('and taking it back puts the wall back, with its own id', back.length === 1 && !back[0].door && scene.walls.has(tool._kept.length ? 'x' : back[0].id));
    }
    {
        const tool = await setup();
        tool.state.wallKind = 'door';
        await tool.createWallStroke([[300, 400], [400, 400]]);
        check('a door away from any wall is drawn where it is, and cuts nothing', scene.walls.size === 2 && scene.wallUpdates.length === 0);
        check('and joins as any wall does', scene.creates.find(([type]) => type === 'Wall')[2][SKIP_JOIN] === undefined);
    }
    {
        const tool = await setup();
        tool.state.wallKind = 'door';
        await tool.createWallStroke([[500, -50], [500, 50]]);
        check('a door drawn across a wall, not along it, is not fitted to it', scene.wallUpdates.length === 0);
    }
    {
        const tool = await setup([0, 0, 1000, 0], { door: 1 });
        tool.state.wallKind = 'window';
        await tool.createWallStroke([[300, 0], [400, 0]]);
        check('a door is not a wall to cut another opening into', scene.wallUpdates.length === 0);
    }
    {
        const tool = await setup();
        tool.state.wallKind = 'wall';
        await tool.createWallStroke([[300, 0], [400, 0]]);
        check('a plain wall drawn on a wall cuts nothing', scene.wallUpdates.length === 0 && scene.walls.size === 2);
    }
    {
        const tool = await setup();
        tool.state.wallKind = 'door';
        tool.state.wallSnap = false;
        await tool.createWallStroke([[300, 10], [400, -8]]);
        check('with snap off the door is still fitted onto the wall', scene.creates.find(([type]) => type === 'Wall')[1][0].c.join() === '300,0,400,0');
    }
}

console.log('\nkinds of wall');
{
    const written = async (kind, setup = () => {}) => {
        scene = makeScene();
        const tool = make();
        tool.state.wallKind = kind;
        setup(tool);
        await tool.createWallStroke([[0, 0], [400, 0]]);
        return { tool, wall: scene.creates.find(([type]) => type === 'Wall')[1][0], line: scene.creates.find(([type]) => type === 'Drawing')[1][3], casing: scene.creates.find(([type]) => type === 'Drawing')[1][0] };
    };
    const sense = CONST.EDGE_SENSE_TYPES;
    {
        const { wall } = await written('invisible');
        check('an invisible wall stops movement and nothing else', wall.move === sense.NORMAL && wall.sight === sense.NONE && wall.light === sense.NONE && wall.sound === sense.NONE);
    }
    {
        const { wall } = await written('terrain');
        check('a terrain wall cuts sight, light and sound short, and stops movement', wall.sight === sense.LIMITED && wall.light === sense.LIMITED && wall.sound === sense.LIMITED && wall.move === sense.NORMAL);
    }
    {
        const { wall } = await written('ethereal');
        check('an ethereal wall stops sight, light and sound, and not movement', wall.move === sense.NONE && wall.sight === sense.NORMAL && wall.light === sense.NORMAL);
    }
    {
        const { wall } = await written('door');
        check('a door is a door, closed', wall.door === CONST.WALL_DOOR_TYPES.DOOR && wall.ds === CONST.WALL_DOOR_STATES.CLOSED && wall.move === sense.NORMAL);
    }
    {
        const { wall } = await written('door', t => { t.state.wallDoor = 'open'; });
        check('an open door is drawn open', wall.ds === CONST.WALL_DOOR_STATES.OPEN);
    }
    {
        const { wall } = await written('door', t => { t.state.wallDoor = 'locked'; });
        check('a locked door is drawn locked', wall.ds === CONST.WALL_DOOR_STATES.LOCKED);
    }
    {
        const { wall } = await written('secret', t => { t.state.wallDoor = 'locked'; });
        check('a secret door is a secret door, in the state chosen', wall.door === CONST.WALL_DOOR_TYPES.SECRET && wall.ds === CONST.WALL_DOOR_STATES.LOCKED);
    }
    {
        const { wall } = await written('window');
        check('a window lets light and sight through close up, fading over two squares', wall.light === sense.PROXIMITY && wall.sight === sense.PROXIMITY && wall.threshold.light === 10 && wall.threshold.sight === 10 && wall.threshold.attenuation === true);
        check('and still stops movement and sound', wall.move === sense.NORMAL && wall.sound === sense.NORMAL);
    }
    for (const kind of ['wall', 'invisible', 'terrain', 'ethereal', 'door', 'secret', 'window']) {
        const { wall, line } = await written(kind);
        check(`${kind}: the wall and its line carry the kind, and the line is its colour`, wall.flags[MODULE.ID].drawnWall.kind === kind && line.strokeColor === wallKindById(kind).color);
    }
    {
        const { wall } = await written('nonsense');
        check('an unknown kind is a plain wall', !('door' in wall) && !('light' in wall) && wall.flags[MODULE.ID].drawnWall.kind === 'wall');
    }
    {
        const { tool } = await written('door');
        const entry = tool._kept.at(-1);
        await tool._undoKept();
        check('undoing a door takes the door and its line', scene.walls.size === 0 && scene.drawings.size === 0 && entry.kind === 'wall');
    }
    {
        scene = makeScene();
        const tool = make();
        const saved = [];
        game.settings.set = (...args) => saved.push(args);
        tool.state.drawingMode = 'sketch';
        tool.setWallOption('kind', 'door');
        tool.setWallOption('door', 'locked');
        tool.setWallOption('kind', 'nonsense');
        tool.setWallOption('door', 'ajar');
        check('the kind and the door state are chosen, and nonsense is refused', tool.state.wallKind === 'door' && tool.state.wallDoor === 'locked');
        check('and remembered with the shape and snap', JSON.stringify(saved.at(-1)[2]) === JSON.stringify({ shape: 'line', snap: true, kind: 'door', door: 'locked', material: 'plain' }));
        game.settings.set = () => {};
        tool.state.drawingMode = 'sketch';
        isGM = false;
        tool.setDrawingMode = mode => { tool.mode = mode; };
        tool.chooseWall('door');
        check('a player cannot pick a kind of wall', tool.mode === undefined);
        isGM = true;
    }
}

console.log('\nundo');
{
    scene = makeScene();
    const tool = make();
    await tool.createWallStroke([[0, 0], [300, 0]]);
    await tool.createWallStroke([[0, 100], [300, 100]]);
    check('two strokes, two things to take back', tool._kept.length === 2 && scene.walls.size === 2 && scene.drawings.size === 12);
    await tool._undoKept();
    check('undo takes back the last wall and its line, and no more', scene.walls.size === 1 && scene.drawings.size === 6 && tool._kept.length === 1);
    const remaining = [...scene.walls.map.values()][0];
    check('and it is the first that is left', remaining.c.join() === '0,0,300,0');
    await tool._undoKept();
    check('undo again leaves the scene as it was', scene.walls.size === 0 && scene.drawings.size === 0);
    await tool._undoKept();
    check('undo with nothing to take back does nothing', scene.walls.size === 0 && !tool.canUndo());
}
{
    scene = makeScene();
    const tool = make();
    await tool.createWallStroke([[0, 0], [300, 0]]);
    scene.walls.map.clear();
    await tool._undoKept();
    check('if the wall was already deleted by hand, its line still goes and nothing throws', scene.drawings.size === 0);
}
{
    scene = makeScene();
    const tool = make();
    tool._lastDrawing = { id: 'tmp', createdAt: Date.now() - 5000 };
    await tool.createWallStroke([[0, 0], [300, 0]]);
    check('a wall drawn after a temporary drawing is undone first', tool._keptIsNewest());
    tool._kept = [];
    check('with nothing kept, the temporary drawing is', !tool._keptIsNewest());
    tool._lastDrawing = null;
    check('and with neither there is nothing to undo', !tool._keptIsNewest() && !tool.canUndo());
    tool._lastDrawing = { id: 'tmp', createdAt: Date.now() };
    await tool.createWallStroke([[0, 0], [300, 0]]);
    tool._lastDrawing = { id: 'later', createdAt: Date.now() + 10000 };
    check('a temporary drawing made after the wall is undone first', !tool._keptIsNewest());
}

console.log('\na stamp, temporary');
{
    scene = makeScene();
    added.length = 0;
    const tool = make();
    tool.state.drawingMode = 'stamp';
    tool._placeStamp('tree', 640, 480);
    const record = tool._pixiDrawings[0];
    check('it is a graphic on the canvas layer and a record', tool.services.canvasLayer.added.length === 1 && tool._pixiDrawings.length === 1 && record.stampKind === 'tree');
    check('it is the one to undo, and cleanup is scheduled', tool._lastDrawing === record && tool.scheduled === true);
    check('it is broadcast with everything needed to draw it elsewhere', added.length === 1 && ['stampKind', 'seed', 'rotation', 'mirror', 'size', 'x', 'y', 'drawingId', 'userId'].every(k => added[0][k] !== undefined));
    check('the size is a tree at medium: 3 grid squares, give or take the variation', added[0].size > 300 * 0.84 && added[0].size < 300 * 1.16);
    check('natural colours: no tint is sent', added[0].tint === null);
    check('nothing is written to the scene', scene.creates.length === 0);
    check('a legacy marker is not placed this way', (() => { const t = make(); t._placeStamp('plus', 0, 0); return t._pixiDrawings.length === 0; })());
    check('an unknown stamp is not placed', (() => { const t = make(); t._placeStamp('nonsense', 0, 0); return t._pixiDrawings.length === 0; })());
    const remote = make();
    remote.createRemoteStamp(added[0]);
    check('another client draws the same stamp from what was sent', remote._pixiDrawings.length === 1 && remote._pixiDrawings[0].id === added[0].drawingId && remote._pixiDrawings[0].userId === 'u1');
    const mine = tool.services.canvasLayer.added[0].calls;
    const theirs = remote.services.canvasLayer.added[0].calls;
    check('and it is drawn identically, shape for shape', JSON.stringify(mine) === JSON.stringify(theirs));
    const tinted = make();
    tinted.state.stamp.natural = false;
    added.length = 0;
    tinted._placeStamp('tree', 0, 0);
    check('with natural colours off the brush colour is the tint', added[0].tint === 'rgba(186, 60, 49, 0.7)');
    const small = make();
    small.state.symbolSize = 'small';
    small.state.stamp.jitter = false;
    added.length = 0;
    small._placeStamp('rock', 0, 0);
    check('without variation the size is exact: a small rock, in grid squares', added[0].size === 100 * stampSquares('rock', 'small'));
    const flat = make();
    flat.state.stamp.rotate = false;
    added.length = 0;
    flat._placeStamp('tree', 0, 0);
    check('with turning off a stamp is not turned or flipped', added[0].rotation === 0 && added[0].mirror === false);
}
{
    const tool = make();
    const first = tool._peekRoll();
    check('the roll is kept until it is used, so the preview is what is placed', tool._peekRoll() === first);
    check('and using it rolls the next', tool._takeRoll() === first && tool._peekRoll() !== first);
}

console.log('\na stamp, kept on the scene');
{
    scene = makeScene();
    const tool = make();
    tool.state.stamp.keep = true;
    tool._placeStamp('shrub', 640, 480);
    await new Promise(resolve => setTimeout(resolve, 10));
    const drawings = scene.creates.filter(([type]) => type === 'Drawing');
    check('it is written as Drawings, in one batch', drawings.length === 1 && drawings[0][1].length > 3);
    check('and not as a temporary graphic', tool._pixiDrawings.length === 0 && tool.services.canvasLayer.added.length === 0);
    check('every Drawing carries the stamp flag with one group', new Set(drawings[0][1].map(d => d.flags[MODULE.ID].stamp.id)).size === 1 && drawings[0][1][0].flags[MODULE.ID].stamp.kind === 'shrub');
    check('it is one thing to take back', tool._kept.length === 1 && tool._kept[0].kind === 'stamp' && tool._kept[0].drawingIds.length === drawings[0][1].length);
    await tool._undoKept();
    check('and undo removes every piece of it', scene.drawings.size === 0);
}
{
    scene = makeScene();
    canCreate = false;
    isGM = false;
    const tool = make();
    tool.state.stamp.keep = true;
    tool._placeStamp('shrub', 0, 0);
    await new Promise(resolve => setTimeout(resolve, 10));
    check('a user who may not create drawings gets a temporary stamp instead', scene.creates.length === 0 && tool._pixiDrawings.length === 1);
    canCreate = true;
    isGM = true;
}
{
    scene = makeScene();
    scene.failNext = 'Drawing';
    notices.length = 0;
    const tool = make();
    tool.state.stamp.keep = true;
    tool._placeStamp('shrub', 0, 0);
    await new Promise(resolve => setTimeout(resolve, 10));
    check('if the scene refuses, the user is told and nothing is left to undo', notices.some(n => /Could not keep/.test(n.title)) && tool._kept.length === 0);
}

console.log('\na path');
{
    scene = makeScene();
    added.length = 0;
    const tool = make();
    tool.state.drawingMode = 'terrain';
    const stroke = [];
    for (let i = 0; i <= 30; i++) stroke.push([100 + i * 20, 300 + 40 * Math.sin(i / 4)]);
    tool.createTerrainPath(stroke);
    check('a path is a graphic on the canvas layer and a record', tool.services.canvasLayer.added.length === 1 && tool._pixiDrawings.length === 1 && tool._pixiDrawings[0].terrainKind === 'dirt');
    check('it is the one to undo', tool._lastDrawing === tool._pixiDrawings[0]);
    check('it is broadcast with its line and seed, not the hand-drawn points', added.length === 1 && Array.isArray(added[0].path) && added[0].seed > 0 && added[0].width === 100 && added[0].terrainKind === 'dirt');
    check('the line sent is whole and even', added[0].path.length % 2 === 0 && added[0].path.every(Number.isFinite));
    check('nothing is written to the scene', scene.creates.length === 0);
    const remote = make();
    remote.createRemoteTerrain(added[0]);
    check('another client draws the same path from it', remote._pixiDrawings.length === 1 && JSON.stringify(remote.services.canvasLayer.added[0].calls) === JSON.stringify(tool.services.canvasLayer.added[0].calls));
    check('a width of two squares is two grid sizes', (() => { const t = make(); t.state.stamp.pathWidth = 2; return t._pathWidthPixels() === 200; })());
    check('a hairline width has a floor', (() => { const t = make(); t.state.stamp.pathWidth = 0.01; return t._pathWidthPixels() >= 12; })());
    check('an unknown kind falls back to dirt', (() => { const t = make(); t.state.stamp.terrain = 'lava'; return t._terrainKind() === 'dirt'; })());
    const tiny = make();
    tiny.createTerrainPath([[5, 5], [5, 5]]);
    check('a click with no drag lays nothing', tiny._pixiDrawings.length === 0);
    const kept = make();
    kept.state.stamp.keep = true;
    kept.state.stamp.terrain = 'gravel';
    kept.createTerrainPath(stroke);
    await new Promise(resolve => setTimeout(resolve, 10));
    const drawings = scene.creates.filter(([type]) => type === 'Drawing');
    check('kept, it is written as Drawings in one batch, and not as a graphic', drawings.length === 1 && kept._pixiDrawings.length === 0 && drawings[0][1].length > 3);
    check('kept, it is flagged as terrain with one group', new Set(drawings[0][1].map(d => d.flags[MODULE.ID].terrain.id)).size === 1 && drawings[0][1][0].flags[MODULE.ID].terrain.kind === 'gravel');
    check('kept, the texture is held to what a scene should carry', drawings[0][1].length <= 3 + 6 + MAX_TEXTURE.scene);
    check('kept, the ribbon is stroked at the width of the path', drawings[0][1].some(d => d.fillType === 0 && d.strokeWidth === 100));
    check('kept, it is one thing to take back', kept._kept.length === 1 && kept._kept[0].kind === 'path');
    await kept._undoKept();
    check('and undo removes every piece of it', scene.drawings.size === 0);
}

console.log('\nscattering');
{
    added.length = 0;
    const tool = make();
    tool.state.drawingMode = 'stamp';
    tool.state.stamp.jitter = false;
    tool._beginScatter({ x: 100, y: 100 });
    check('dragging after a nature stamp scatters more', tool._scatter && tool._scatter.x === 100);
    tool._scatterTo({ x: 105, y: 100 });
    check('a short move places nothing', tool._pixiDrawings.length === 0);
    const step = 300 * 0.6;
    tool._scatterTo({ x: 100 + step * 1.5, y: 100 });
    check('a move of enough places another', tool._pixiDrawings.length === 1);
    tool._scatterTo({ x: 100 + step * 3.5, y: 100 });
    check('and again further on, one for each step along the way', tool._pixiDrawings.length === 3);
    const wide = make();
    wide.state.stamp.spacing = 3;
    wide._beginScatter({ x: 0, y: 0 });
    wide._scatterTo({ x: step * 1.5, y: 0 });
    check('wider spacing means fewer', wide._pixiDrawings.length === 0);
    const marker = make();
    marker.state.stampStyle = 'plus';
    marker._beginScatter({ x: 0, y: 0 });
    check('a marker does not scatter', marker._scatter === null);
}

console.log('\ndrawing from the window: press, drag, release');
{
    const calls = [];
    const recorder = () => {
        const tool = make();
        tool.state.active = true;
        tool.state.isDrawing = false;
        for (const name of ['startDrawing', 'startLineDrawing', 'startBoxDrawing', 'startEllipseDrawing', 'updateDrawing', 'updateLinePreview', 'updateBoxPreview', 'updateEllipsePreview', 'finishDrawing', 'finishLineDrawing', 'finishBoxDrawing', 'finishEllipseDrawing', 'cancelDrawing', 'stampSymbol', '_eraseAtEvent', '_previewEraser', '_commitErase', 'stopFromWindow']) {
            tool[name] = () => { calls.push(name); if (name.startsWith('start') && name !== 'stampSymbol') tool.state.isDrawing = true; if (name.startsWith('finish') || name === 'cancelDrawing') tool.state.isDrawing = false; };
        }
        tool.canUserDraw = () => true;
        tool.updatePreviewSymbol = () => calls.push('preview');
        return tool;
    };
    const event = (extra = {}) => ({ button: 0, buttons: 1, clientX: 100, clientY: 100, x: 100, y: 100, pointerId: 1, ctrlKey: false, altKey: false, metaKey: false, prevented: 0, preventDefault() { this.prevented++; }, stopPropagation() {}, stopImmediatePropagation() {}, ...extra });
    canvas.app = { view: { setPointerCapture() {}, releasePointerCapture() {} } };

    const modes = [['sketch', 'startDrawing', 'updateDrawing', 'finishDrawing'], ['line', 'startLineDrawing', 'updateLinePreview', 'finishLineDrawing'], ['box', 'startBoxDrawing', 'updateBoxPreview', 'finishBoxDrawing'], ['ellipse', 'startEllipseDrawing', 'updateEllipsePreview', 'finishEllipseDrawing']];
    for (const [mode, start, update, finish] of modes) {
        calls.length = 0;
        const tool = recorder();
        tool.state.drawingMode = mode;
        tool._windowPointerMove(event({ buttons: 0 }));
        check(`${mode}: moving the pointer with no button down starts nothing`, calls.length === 0 && !tool.state.isDrawing);
        tool._windowPointerDown(event());
        check(`${mode}: pressing starts the stroke`, calls.join() === start && tool.state.isDrawing);
        tool._windowPointerMove(event({ clientX: 160 }));
        check(`${mode}: dragging updates it`, calls.includes(update));
        tool._windowPointerUp(event({ clientX: 220 }));
        check(`${mode}: letting go finishes it`, calls.at(-1) === finish && !tool.state.isDrawing);
    }
    {
        calls.length = 0;
        const tool = recorder();
        tool.state.drawingMode = 'box';
        tool._windowPointerDown(event());
        tool._windowPointerUp(event({ clientX: 101 }));
        check('a click with no drag draws nothing', calls.join() === 'startBoxDrawing,cancelDrawing');
    }
    {
        calls.length = 0;
        const tool = recorder();
        tool.state.drawingMode = 'wall';
        tool.state.wallShape = 'line';
        tool._windowPointerDown(event());
        tool._windowPointerUp(event({ clientX: 300 }));
        check('wall, straight, strokes as a line', calls.join() === 'startLineDrawing,finishLineDrawing');
        calls.length = 0;
        tool.state.wallShape = 'sketch';
        tool._windowPointerDown(event());
        tool._windowPointerUp(event({ clientX: 300 }));
        check('wall, freehand, strokes as a sketch', calls.join() === 'startDrawing,finishDrawing');
        calls.length = 0;
        tool.state.drawingMode = 'terrain';
        tool._windowPointerDown(event());
        tool._windowPointerUp(event({ clientX: 300 }));
        check('terrain strokes as a sketch', calls.join() === 'startDrawing,finishDrawing');
    }
    {
        calls.length = 0;
        const tool = recorder();
        tool.state.drawingMode = 'sketch';
        const right = event({ button: 2 });
        tool._windowPointerDown(right);
        const ctrl = event({ ctrlKey: true });
        tool._windowPointerDown(ctrl);
        tool._windowPointerDown(event({ altKey: true }));
        check('right-drag, Ctrl and Alt are left to Foundry: nothing starts and nothing is swallowed', calls.length === 0 && right.prevented === 0 && ctrl.prevented === 0);
        const left = event();
        tool._windowPointerDown(left);
        check('the left button is swallowed so Foundry does not also act on it', left.prevented === 1);
        tool.state.active = false;
        calls.length = 0;
        tool._windowPointerDown(event());
        check('when drawing is stopped the pointer is Foundry\'s again', calls.length === 0);
        tool.canUserDraw = () => false;
        tool.state.active = true;
        tool._windowPointerDown(event());
        check('a user who may not draw cannot start', calls.length === 0);
    }
    {
        const rightClick = (tool, x = 100, y = 100, upX = x, upY = y) => {
            const down = event({ button: 2, clientX: x, clientY: y });
            tool._windowPointerDown(down);
            tool._windowPointerUp(event({ button: 2, clientX: upX, clientY: upY }));
            return down;
        };
        calls.length = 0;
        let tool = recorder();
        tool.state.drawingMode = 'sketch';
        const down = rightClick(tool);
        check('a right-click stops drawing', calls.join() === 'stopFromWindow');
        check('and the press is left to Foundry, so a right-drag can still pan', down.prevented === 0);
        calls.length = 0;
        tool = recorder();
        rightClick(tool, 100, 100, 160, 140);
        check('a right-drag, which pans, does not stop it', calls.length === 0);
        calls.length = 0;
        tool = recorder();
        rightClick(tool, 100, 100, 103, 102);
        check('a right-click that wobbles a pixel or two still stops it', calls.join() === 'stopFromWindow');
        calls.length = 0;
        tool = recorder();
        tool.state.drawingMode = 'sketch';
        tool._windowPointerDown(event());
        calls.length = 0;
        rightClick(tool);
        check('a right-click in the middle of a stroke does not stop it', calls.length === 0 && tool.state.isDrawing);
        calls.length = 0;
        tool = recorder();
        tool.state.drawingMode = 'erase';
        tool._windowPointerDown(event());
        calls.length = 0;
        rightClick(tool);
        check('nor in the middle of erasing', calls.length === 0);
        calls.length = 0;
        tool = recorder();
        tool.state.active = false;
        rightClick(tool);
        check('with drawing already stopped it does nothing', calls.length === 0);
        calls.length = 0;
        tool = recorder();
        tool._windowPointerUp(event({ button: 2 }));
        check('a right button that came up with no press of its own, as after a menu, stops nothing', calls.length === 0);
        calls.length = 0;
        tool = recorder();
        tool.state.drawingMode = 'stamp';
        rightClick(tool);
        check('it stops a stamp, too', calls.join() === 'stopFromWindow');
    }
    {
        calls.length = 0;
        const tool = recorder();
        tool.state.drawingMode = 'erase';
        tool._windowPointerMove(event({ buttons: 0 }));
        check('the eraser shows its circle before it is pressed, and erases nothing', calls.join() === '_previewEraser');
        calls.length = 0;
        tool._windowPointerDown(event());
        check('pressing erases there at once', calls.join() === '_eraseAtEvent' && tool._erasing === true);
        calls.length = 0;
        tool._windowPointerMove(event({ clientX: 140 }));
        check('dragging erases along the way', calls.join() === '_eraseAtEvent,_previewEraser');
        calls.length = 0;
        tool._windowPointerUp(event());
        check('letting go closes the stroke, as one thing to undo', calls.join() === '_commitErase' && tool._erasing === false);
        calls.length = 0;
        tool._windowPointerMove(event({ buttons: 0, clientX: 300 }));
        check('moving about afterwards erases nothing', calls.join() === '_previewEraser');
    }
    {
        calls.length = 0;
        const tool = recorder();
        tool.state.drawingMode = 'stamp';
        tool.state.stampStyle = 'tree';
        tool._windowPointerMove(event({ buttons: 0 }));
        check('in stamp mode the preview follows the pointer', calls.join() === 'preview');
        calls.length = 0;
        tool._windowPointerDown(event());
        check('pressing puts a stamp down and begins a scatter', calls.join() === 'stampSymbol' && tool._scatter !== null);
        tool._windowPointerUp(event());
        check('letting go ends the scatter', tool._scatter === null);
    }
}

console.log('\nthe press is taken before the canvas sees it');
{
    check('the press is listened for on the window, in the capture phase', src.includes("window.addEventListener('pointerdown', this._handleWindowDown, true)"));
    check('and the listener is taken off again', src.includes("window.removeEventListener('pointerdown', this._handleWindowDown, true)"));
    check('only a press on the canvas itself is taken', /_handleWindowDown = \(event\) => \{\s*if \(!self\._fromWindow \|\| event\.target !== canvas\.app\?\.view\) return;/.test(src));
    check('the canvas\'s own press handler leaves the window\'s way alone, so a press is not handled twice', /_handlePointerDown = \(event\) => \{[^}]*if \(self\._fromWindow\) return false;/s.test(src));
}

console.log('\nthe eraser');
{
    const strokeAndErase = async (setup, at) => {
        scene = makeScene();
        const tool = make();
        await setup(tool);
        tool._eraseAt(at[0], at[1]);
        await tool._commitErase();
        return tool;
    };
    {
        const tool = await strokeAndErase(t => t.createWallStroke([[0, 0], [400, 0]]), [200, 8]);
        check('erasing on a wall stroke takes the wall and its line', scene.walls.size === 0 && scene.drawings.size === 0);
        const entry = tool._kept.at(-1);
        check('and is one thing to undo, holding both', entry.kind === 'erase' && entry.restore.Wall.length === 1 && entry.restore.Drawing.length === 6);
        await tool._undoKept();
        check('undo puts back the wall and the line, with their own ids', scene.walls.size === 1 && scene.drawings.size === 6 && scene.walls.has(entry.restore.Wall[0]._id));
        check('what comes back is what went: the same wall', [...scene.walls.map.values()][0].c.join() === '0,0,400,0');
    }
    {
        await strokeAndErase(t => t.createWallStroke([[0, 0], [400, 0]]), [200, 300]);
        check('erasing away from it takes nothing', scene.walls.size === 1 && scene.drawings.size === 6);
    }
    {
        const tool = await strokeAndErase(async t => { t.state.stamp.keep = true; t._placeStamp('shrub', 640, 480); await new Promise(r => setTimeout(r, 10)); }, [640, 480]);
        check('erasing on a kept stamp takes every piece of it', scene.drawings.size === 0 && tool._kept.at(-1).kind === 'erase');
    }
    {
        scene = makeScene();
        const tool = make();
        tool.state.stamp.keep = true;
        tool._placeStamp('shrub', 640, 480);
        await new Promise(r => setTimeout(r, 10));
        tool._placeStamp('tree', 1500, 480);
        await new Promise(r => setTimeout(r, 10));
        const before = scene.drawings.size;
        tool._eraseAt(640, 480);
        await tool._commitErase();
        check('only the stamp under it goes; the other stays', scene.drawings.size > 0 && scene.drawings.size < before);
    }
    {
        scene = makeScene();
        const tool = make();
        await scene.createEmbeddedDocuments('Drawing', [{ x: 0, y: 0, shape: { type: 'p', width: 100, height: 100, points: [0, 0, 100, 0, 100, 100, 0, 100] }, fillType: 1, fillAlpha: 1, strokeWidth: 0, strokeAlpha: 0, flags: {} }]);
        tool._eraseAt(50, 50);
        await tool._commitErase();
        check('a Drawing the tools did not make is left alone', scene.drawings.size === 1 && tool._kept.length === 0);
    }
    {
        scene = makeScene();
        const tool = make();
        tool.state.stamp.terrain = 'dirt';
        tool.state.stamp.keep = true;
        const stroke = [];
        for (let i = 0; i <= 20; i++) stroke.push([100 + i * 20, 300]);
        tool.createTerrainPath(stroke);
        await new Promise(r => setTimeout(r, 10));
        tool._eraseAt(300, 310);
        await tool._commitErase();
        check('a kept path goes from anywhere along it', scene.drawings.size === 0);
    }
    {
        scene = makeScene();
        const tool = make();
        await tool.createWallStroke([[0, 0], [400, 0]]);
        for (const doc of scene.drawings) doc.isOwner = false;
        isGM = false;
        tool._eraseAt(200, 0);
        await tool._commitErase();
        check('a player cannot erase what is not theirs', scene.drawings.size === 6 && scene.walls.size === 1);
        isGM = true;
    }
    {
        scene = makeScene();
        const tool = make();
        tool._pixiDrawings = [
            { id: 'a', userId: 'u1', startX: 0, startY: 0, points: [[0, 0], [200, 0]], strokeWidth: 6 },
            { id: 'b', userId: 'u1', startX: 0, startY: 200, points: [[0, 0], [200, 0]], strokeWidth: 6 },
            { id: 'c', userId: 'u2', startX: 0, startY: 0, points: [[0, 0], [200, 0]], strokeWidth: 6 },
            { id: 'd', userId: 'u1', type: 'box', graphics: { getLocalBounds: () => ({ x: 400, y: 400, width: 100, height: 100 }) } },
            { id: 'e', userId: 'u1', terrainKind: 'dirt', path: [0, 600, 300, 600], width: 80 }
        ];
        tool._eraseAt(100, 10);
        check('the eraser takes a sketch it is near, and not one further off', tool.deleted.includes('a') && !tool.deleted.includes('b'));
        isGM = false;
        tool._eraseAt(450, 450);
        check('and a box by its bounds', tool.deleted.includes('d'));
        tool._eraseAt(150, 590);
        check('and a path by its line and width', tool.deleted.includes('e'));
        tool._pixiDrawings.push({ id: 'f', userId: 'u2', startX: 0, startY: 800, points: [[0, 0], [200, 0]], strokeWidth: 6 });
        tool._eraseAt(100, 800);
        check('a player cannot take another player\'s sketch', !tool.deleted.includes('f'));
        isGM = true;
        tool._eraseAt(100, 800);
        check('the GM can', tool.deleted.includes('f'));
    }
    {
        const tool = make();
        check('the eraser reaches about a third of a grid square', tool._eraserRadius() === 30);
    }
    {
        scene = makeScene();
        const tool = make();
        await tool.createWallStroke([[0, 0], [400, 0]]);
        await tool.createWallStroke([[0, 300], [400, 300]]);
        confirmAnswer = false;
        await tool.eraseAllKept();
        check('erase all asks first, and does nothing if refused', scene.walls.size === 2 && scene.drawings.size === 12);
        confirmAnswer = true;
        await tool.eraseAllKept();
        check('erase all takes every stroke, walls and lines', scene.walls.size === 0 && scene.drawings.size === 0);
        const entry = tool._kept.at(-1);
        check('as one thing to undo', entry.kind === 'erase' && entry.restore.Wall.length === 2 && entry.restore.Drawing.length === 12);
        await tool._undoKept();
        check('which puts them all back', scene.walls.size === 2 && scene.drawings.size === 12);
        isGM = false;
        scene.creates.length = 0;
        await tool.eraseAllKept();
        check('a player cannot erase all', scene.walls.size === 2);
        isGM = true;
        scene = makeScene();
        notices.length = 0;
        await make().eraseAllKept();
        check('with nothing drawn it says so', notices.some(n => /Nothing to erase/.test(n.title)));
    }
    {
        const tool = make();
        tool.state.drawingMode = 'erase';
        savedMode = 'box';
        tool._leaveErase();
        check('putting the eraser down goes back to the tool that was remembered', tool.state.drawingMode === 'box');
        tool._leaveErase();
        check('and does nothing when it was not the eraser', tool.state.drawingMode === 'box');
        savedMode = 'nonsense';
        tool.state.drawingMode = 'erase';
        tool._leaveErase();
        check('a remembered tool that is not a tool becomes a sketch', tool.state.drawingMode === 'sketch');
        check('the eraser is never remembered', /if \(mode !== 'erase'\) game\.settings\.set\(MODULE\.ID, 'toolbar\.drawingMode', mode\)/.test(src));
    }
}

console.log('\nthe scene');
{
    scene = makeScene();
    scene.tokenVision = true;
    scene.environment = { globalLight: { enabled: false }, darknessLevel: 0.3 };
    const tool = make();
    check('the scene is read as it is', JSON.stringify(tool.sceneState()) === JSON.stringify({ tokenVision: true, globalLight: false, darkness: 0.3 }));
    await tool.setSceneOption('tokenVision', false);
    await tool.setSceneOption('globalLight', true);
    await tool.setSceneOption('darkness', '0.6');
    check('each change is one update of the right field', JSON.stringify(scene.updates) === JSON.stringify([{ tokenVision: false }, { 'environment.globalLight.enabled': true }, { 'environment.darknessLevel': 0.6 }]));
    await tool.setSceneOption('darkness', 7);
    check('darkness is held between none and full', scene.updates.at(-1)['environment.darknessLevel'] === 1);
    scene.updates.length = 0;
    await tool.setSceneOption('nonsense', 1);
    check('an unknown option changes nothing', scene.updates.length === 0);
    isGM = false;
    await tool.setSceneOption('tokenVision', false);
    check('a player cannot change the scene', scene.updates.length === 0 && !tool.canSetScene());
    isGM = true;
    check('a GM can', tool.canSetScene());
}

console.log('\npainting ground: a drag that does not stop');
{
    scene = makeScene();
    added.length = 0;
    const tool = make();
    tool.state.drawingMode = 'stamp';
    tool.state.stampStyle = 'patch-dirt';
    tool.state.stamp.jitter = false;
    const treeStep = make()._scatterStep('tree');
    const patchStep = tool._scatterStep('patch-dirt');
    check('ground is painted at a fraction of its size, so dabs run together', patchStep === 300 * 0.2 && patchStep < 300 * 0.5);
    check('where a tree is put down further apart', treeStep === 300 * 0.6);
    check('wider spacing spreads it, and it never falls below a few pixels', (() => { const t = make(); t.state.stamp.spacing = 3; return t._scatterStep('patch-dirt') === patchStep * 3 && (() => { t.state.symbolSize = 'small'; t.state.stamp.spacing = 0.01; return t._scatterStep('patch-dirt') >= 6; })(); })());
    tool._beginScatter({ x: 0, y: 0 });
    tool.stampSymbol = () => tool._placeStamp('patch-dirt', 0, 0);
    tool.stampSymbol();
    tool._scatterTo({ x: patchStep * 10.5, y: 0 });
    check('one fast drag across ten steps leaves a dab at each, with no gaps', tool._pixiDrawings.length === 11);
    const xs = tool._pixiDrawings.map(d => d.x).sort((a, b) => a - b);
    check('they are evenly along the drag', xs.slice(1).every((x, i) => x - xs[i] < patchStep * 1.2 && x - xs[i] > patchStep * 0.8));
    check('they are one stroke', new Set(tool._pixiDrawings.map(d => d.group)).size === 1 && !!tool._pixiDrawings[0].group);
    tool._scatterTo({ x: patchStep * 10.9, y: 0 });
    check('a little further than the last dab places nothing until a step is made', tool._pixiDrawings.length === 11);
    const before = tool._pixiDrawings.length;
    tool._scatterTo({ x: 1e6, y: 0 });
    check('one stroke is held to a cap, so it cannot bury the scene', tool._pixiDrawings.length <= MAX_SCATTER + 1 && tool._pixiDrawings.length > before);
    tool._endScatter();
    check('letting go ends the stroke', tool._scatter === null);
    tool._lastDrawing = tool._pixiDrawings.at(-1);
    tool.undoLastDrawing();
    check('undo takes back the whole stroke, not a dab', tool._pixiDrawings.length === 0);
    check('and tells everyone, dab by dab', tool.broadcastDeleted.length > 300);
}
{
    scene = makeScene();
    const tool = make();
    tool.state.stampStyle = 'patch-dirt';
    tool.state.stamp.keep = true;
    tool.state.stamp.jitter = false;
    const step = tool._scatterStep('patch-dirt');
    tool._beginScatter({ x: 0, y: 0 });
    tool._placeStamp('patch-dirt', 0, 0);
    tool._scatterTo({ x: step * 4.2, y: 0 });
    await new Promise(resolve => setTimeout(resolve, 10));
    check('kept ground is not written while the button is down', scene.creates.length === 0 && tool._kept.length === 0);
    check('it is drawn faintly meanwhile, a dab at a time', tool.services.canvasLayer.added.length === 5 && tool._scatter.live.length === 5);
    const firstDocs = tool._scatter.docs.length;
    const stroke = tool._scatter;
    tool._endScatter();
    await new Promise(resolve => setTimeout(resolve, 10));
    const written = scene.creates.filter(([type]) => type === 'Drawing');
    check('when it comes up the whole stroke is written in one batch', written.length === 1 && written[0][1].length === tool._kept[0].drawingIds.length);
    check('and is one thing to undo', tool._kept.length === 1 && tool._kept[0].kind === 'stamp');
    check('the faint stand-ins are taken away', tool.services.canvasLayer.added.length === 5 && tool.services.canvasLayer.added.every(g => g.destroyed));
    const patches = written[0][1];
    const perFirst = stampDrawingData(buildStamp('patch-dirt', {}), stampPalette('patch-dirt'), { x: 0, y: 0, size: 160 }).length;
    check('later dabs keep only a few specks, so a long stroke stays light', patches.length < perFirst * 5 && patches.length > perFirst);
    const byGroup = new Map();
    for (const d of patches) byGroup.set(d.flags[MODULE.ID].stamp.id, (byGroup.get(d.flags[MODULE.ID].stamp.id) ?? 0) + 1);
    const counts = [...byGroup.values()];
    check('the first dab has all its texture, and each later one a few specks of it', counts[0] === perFirst && counts.slice(1).every(n => n > 6 && n < perFirst));
    check('what was shown while the button was down is what was written, dab for dab', stroke.live.map(g => g.calls.filter(c => c[0] === 'drawPolygon').length).join() === counts.join());
    check('every dab is its own group, so the eraser can carve the ground', new Set(patches.map(d => d.flags[MODULE.ID].stamp.id)).size === 5);
    await tool._undoKept();
    check('undo takes the whole stroke off the scene', scene.drawings.size === 0);
}
{
    scene = makeScene();
    const tool = make();
    tool.state.stampStyle = 'tree';
    tool.state.stamp.keep = true;
    tool._placeStamp('tree', 100, 100);
    await new Promise(resolve => setTimeout(resolve, 10));
    check('a single stamp, no stroke, is still written at once', scene.creates.filter(([type]) => type === 'Drawing').length === 1);
}

console.log('\nlaying a field: crops on a lattice');
{
    scene = makeScene();
    added.length = 0;
    const tool = make();
    tool.state.drawingMode = 'stamp';
    tool.state.stampStyle = 'crop-corn';
    const cell = tool._stampPixels('crop-corn');
    check('a plant is three quarters of a square at medium, so rows are that far apart', cell === 75);
    check('a crop is never turned, flipped or sized at random, whatever the options say', (() => { const t = make(); t.state.stampStyle = 'crop-corn'; const roll = t._peekRoll(); return roll.rotation === 0 && roll.mirror === false && roll.jitter === 1; })());
    check('a tree still is', (() => { const t = make(); t.state.stampStyle = 'tree'; const roll = t._peekRoll(); return roll.jitter !== 1 || roll.rotation !== 0 || roll.mirror !== undefined; })());
    tool._beginScatter({ x: 80, y: 74 });
    tool._placeStamp('crop-corn', 80, 74);
    const first = tool._pixiDrawings[0];
    check('a plant goes on the nearest point of the lattice', first.x === 75 && first.y === 75);
    tool._placeStamp('crop-corn', 82, 70);
    check('another that falls on the same point is dropped: one plant to a point', tool._pixiDrawings.length === 1);
    tool._scatterTo({ x: 80 + cell * 4, y: 74 });
    const xs = tool._pixiDrawings.map(d => d.x).sort((a, b) => a - b);
    check('a drag lays a row: a plant at every point along it, none doubled, none missing', xs.join() === [75, 150, 225, 300, 375].join(), xs.join());
    check('every one is on the lattice', tool._pixiDrawings.every(d => d.x % cell === 0 && d.y % cell === 0));
    tool._scatterTo({ x: 80 + cell * 4, y: 74 + cell * 2 });
    check('a drag down a column lays a column', tool._pixiDrawings.length === 7 && tool._pixiDrawings.every(d => d.x % cell === 0 && d.y % cell === 0));
    tool._endScatter();
    check('a new stroke may put a plant on a point an earlier one used', (() => { tool._beginScatter({ x: 80, y: 74 }); tool._placeStamp('crop-corn', 80, 74); const n = tool._pixiDrawings.length; tool._endScatter(); return n === 8; })());
    check('a crop is the same size at every size: the lattice does not move with the Size control', (() => { const t = make(); const sizes = ['small', 'medium', 'large'].map(size => { t.state.symbolSize = size; return t._stampPixels('crop-corn'); }); return sizes.every(px => px === 75); })());
    check('and spacing does not change it, so rows stay rows', (() => { const t = make(); t.state.stamp.spacing = 3; return t._scatterStep('crop-corn') === make()._scatterStep('crop-corn'); })());
    check('a drag samples more often than a cell, so no point is skipped on a diagonal', tool._scatterStep('crop-corn') === cell * 0.5);
}
{
    scene = makeScene();
    const tool = make();
    tool.state.stampStyle = 'crop-wheat';
    tool.state.stamp.keep = true;
    tool._beginScatter({ x: 0, y: 0 });
    tool._placeStamp('crop-wheat', 0, 0);
    tool._scatterTo({ x: 75 * 3, y: 0 });
    tool._endScatter();
    await new Promise(resolve => setTimeout(resolve, 10));
    const written = scene.creates.filter(([type]) => type === 'Drawing');
    check('a kept field is written as one batch, a plant at each point', written.length === 1 && new Set(written[0][1].map(d => d.flags[MODULE.ID].stamp.id)).size === 4);
    check('and is one thing to undo', tool._kept.length === 1);
}

console.log('\nstamps follow their own rules');
{
    const drag = kind => { const t = make(); t.state.stampStyle = kind; t._beginScatter({ x: 0, y: 0 }); return t; };
    check('a crate is one to a click: dragging does not start a scatter', drag('crate')._scatter === null);
    check('nor a bed, a chest or a table', ['bed', 'chest', 'table', 'barrel', 'stove'].every(kind => drag(kind)._scatter === null));
    check('a tree, shrub, grass and a pond are painted', ['tree', 'shrub', 'grass', 'pond', 'rock'].every(kind => drag(kind)._scatter !== null));
    const crate = drag('crate');
    crate._scatterTo({ x: 900, y: 0 });
    check('and dragging a crate across the map puts down none', crate._pixiDrawings.length === 0);

    const sizes = kind => ['small', 'medium', 'large'].map(size => { const t = make(); t.state.symbolSize = size; return t._stampPixels(kind); });
    check('a tree scales with the size: 1, 3 and 6 squares', sizes('tree').join() === '100,300,600');
    check('a crate is the same at every size', new Set(sizes('crate')).size === 1 && sizes('crate')[0] === 90);
    check('furniture is the same at every size, a bed two squares', new Set(sizes('bed')).size === 1 && sizes('bed')[0] === 200);

    const roll = (kind, options = {}, turn = 0) => { const t = make(); Object.assign(t.state.stamp, options, { turn }); t.state.stampStyle = kind; return t._peekRoll(); };
    check('a bed is not turned or flipped unless asked, however many times it is placed', Array.from({ length: 30 }, () => roll('bed')).every(r => r.rotation === 0 && r.mirror === false));
    check('the Turn control turns it a quarter at a time', [0, 1, 2, 3].map(turn => roll('bed', {}, turn).rotation).join() === [0, Math.PI / 2, Math.PI, Math.PI * 1.5].join());
    check('and a crate and a chest likewise', roll('crate', {}, 1).rotation === Math.PI / 2 && roll('chest', {}, 3).rotation === Math.PI * 1.5);
    check('the random turn leaves furniture alone: it is for trees, plants and rocks', Array.from({ length: 30 }, () => roll('table', { rotate: true }, 2)).every(r => r.rotation === Math.PI && r.mirror === false));
    check('a tree is turned any way when the option is on', Array.from({ length: 40 }, () => roll('tree', { rotate: true }).rotation).some(r => r > 0.1) && Array.from({ length: 40 }, () => roll('tree', { rotate: true }).mirror).some(Boolean));
    check('and not at all when it is off, whatever Turn says', Array.from({ length: 20 }, () => roll('tree', { rotate: false }, 2)).every(r => r.rotation === 0 && r.mirror === false));
    check('a crop is never turned', Array.from({ length: 20 }, () => roll('crop-corn', { rotate: true }, 1)).every(r => r.rotation === 0 && r.mirror === false));
    check('a tree varies a little in size, a crate never does', Array.from({ length: 40 }, () => roll('tree', { jitter: true }).jitter).some(j => j !== 1) && Array.from({ length: 40 }, () => roll('crate', { jitter: true }).jitter).every(j => j === 1));

    // Put on the grid.
    const snapped = (kind, x, y, turn = 0) => { const t = make(); t.state.stamp.turn = turn; return t._snapStamp(kind, x, y, { rotation: turn * Math.PI / 2 }); };
    check('a crate, one square, is in the middle of a square', JSON.stringify(snapped('crate', 123, 456)) === JSON.stringify({ x: 150, y: 450 }));
    check('a bed, one by two, has its middle on a line down its length: the middle of a column, a corner across', JSON.stringify(snapped('bed', 123, 456)) === JSON.stringify({ x: 150, y: 500 }));
    check('turned a quarter it is the other way round', JSON.stringify(snapped('bed', 123, 456, 1)) === JSON.stringify({ x: 100, y: 450 }));
    check('a table, two by one, likewise', JSON.stringify(snapped('table', 123, 456)) === JSON.stringify({ x: 100, y: 450 }));
    check('a tree is not snapped: it scales and is put where it is wanted', JSON.stringify(snapped('tree', 123, 456)) === JSON.stringify({ x: 123, y: 456 }));
    check('nor a crop, which has its own lattice', JSON.stringify(snapped('crop-corn', 123, 456)) === JSON.stringify({ x: 123, y: 456 }));
    check('with snapping off nothing is moved', (() => { const t = make(); t.state.stamp.snap = false; const at = t._snapStamp('crate', 123, 456, { rotation: 0 }); return at.x === 123 && at.y === 456; })());
    check('on a grid that is not square, nothing is moved', (() => { const keep = canvas.grid.isSquare; canvas.grid.isSquare = false; const at = make()._snapStamp('crate', 123, 456, { rotation: 0 }); canvas.grid.isSquare = keep; return at.x === 123 && at.y === 456; })());
    check('a placed crate is on the grid, and the preview is where it will be put', await (async () => {
        const t = make(); added.length = 0; t._placeStamp('crate', 123, 456);
        return added[0].x === 150 && added[0].y === 450;
    })());
}

console.log('\nlayers: what is kept is put on its layer');
{
    const keepAll = async steps => {
        scene = makeScene();
        const tool = make();
        tool.state.stamp.keep = true;
        for (const step of steps) step(tool);
        await new Promise(resolve => setTimeout(resolve, 20));
        return scene.creates.filter(([type]) => type === 'Drawing').map(([, docs]) => docs);
    };
    const [crop, dirt, table, tree] = await (async () => {
        // Drawn in the wrong order on purpose: the order they are drawn in is not what decides.
        const batches = await keepAll([
            t => t._placeStamp('crop-cabbage', 300, 300),
            t => t._placeStamp('patch-dirt', 300, 300),
            t => t._placeStamp('table', 300, 300),
            t => t._placeStamp('tree', 300, 300)
        ]);
        return batches;
    })();
    check('each batch is told its layer in its flags', crop[0].flags[MODULE.ID].layer === 'ankle' && dirt[0].flags[MODULE.ID].layer === 'ground' && table[0].flags[MODULE.ID].layer === 'waist' && tree[0].flags[MODULE.ID].layer === 'above');
    check('every piece of the dirt is under every piece of the cabbage, though the cabbage was put down first', Math.max(...dirt.map(d => d.sort)) < Math.min(...crop.map(d => d.sort)));
    check('the cabbage is under the table, the table under the tree', Math.max(...crop.map(d => d.sort)) < Math.min(...table.map(d => d.sort)) && Math.max(...table.map(d => d.sort)) < Math.min(...tree.map(d => d.sort)));
    check('under the tokens: no elevation is written when the setting is off', [crop, dirt, table, tree].every(docs => docs.every(d => !('elevation' in d))));
    check('the pieces of one stamp keep their order', tree.every((d, i) => i === 0 || d.flags[MODULE.ID].stamp.id !== tree[i - 1].flags[MODULE.ID].stamp.id || d.sort > tree[i - 1].sort));

    aboveTokens = true;
    const [raisedTree, raisedTable] = await keepAll([t => t._placeStamp('tree', 300, 300), t => t._placeStamp('table', 300, 300)]);
    aboveTokens = false;
    check('with the setting on, the canopy is raised over the tokens and the table is not', raisedTree.every(d => d.elevation === layerById('above').elevation) && raisedTable.every(d => !('elevation' in d)));

    const [two1, two2] = await keepAll([t => t._placeStamp('crate', 300, 300), t => t._placeStamp('crate', 400, 300)]);
    check('a crate put down later is over the one before: no piece of it is under a piece of the first', Math.min(...two2.map(d => d.sort)) > Math.max(...two1.map(d => d.sort)));

    scene = makeScene();
    const walls = make();
    walls.state.wallMaterial = 'stone';
    await walls.createWallStroke([[0, 0], [400, 0]]);
    const wallDocs = scene.creates.filter(([type]) => type === 'Drawing').at(-1)[1];
    check('a wall is on the eye layer', wallDocs.every(d => d.flags[MODULE.ID].layer === 'eye'));
    walls.state.wallMaterial = 'fence';
    await walls.createWallStroke([[0, 200], [400, 200]]);
    check('a fence on the waist layer', scene.creates.filter(([type]) => type === 'Drawing').at(-1)[1].every(d => d.flags[MODULE.ID].layer === 'waist'));

    scene = makeScene();
    const path = make();
    path.state.stamp.keep = true;
    path.createTerrainPath([[0, 0], [300, 0], [600, 40]]);
    await new Promise(resolve => setTimeout(resolve, 20));
    check('a path is on the path layer, over the ground', scene.creates.filter(([type]) => type === 'Drawing').at(-1)[1].every(d => d.flags[MODULE.ID].layer === 'path'));
}

console.log('\nterrain walls round what is in the way');
{
    const placed = async (kind, { walls = true, gm = true, keep = true } = {}) => {
        scene = makeScene();
        const tool = make();
        tool.state.stamp.keep = keep;
        tool.state.stamp.walls = walls;
        isGM = gm;
        tool._placeStamp(kind, 500, 500);
        await new Promise(resolve => setTimeout(resolve, 20));
        isGM = true;
        return { drawn: scene.creates.filter(([type]) => type === 'Drawing'), walled: scene.creates.filter(([type]) => type === 'Wall'), tool };
    };
    check('a tree, a boulder and a stump are in the way, a crate is not', ['tree', 'pine', 'shrub', 'boulders', 'stump'].every(k => stampBlocks(k) > 0) && ['crate', 'bed', 'grass', 'rock', 'campfire'].every(k => stampBlocks(k) === 0));
    const ring = ringWalls(500, 500, 40);
    check('a ring is six walls going round, each ending where the next begins', ring.length === 6 && ring.every((w, i) => w[2] === ring[(i + 1) % 6][0] && w[3] === ring[(i + 1) % 6][1]) && ring.flat().every(Number.isInteger));
    check('and it is nothing for no radius', ringWalls(0, 0, 0).length === 0);
    const tree = await placed('tree');
    const walls = tree.walled[0]?.[1] ?? [];
    check('with the switch on, a kept tree gets a ring of terrain walls', walls.length === 6);
    check('they are terrain walls: movement stopped, sight, light and sound cut short', walls.every(w => w.move === CONST.EDGE_SENSE_TYPES.NORMAL && [w.sight, w.light, w.sound].every(v => v === CONST.EDGE_SENSE_TYPES.LIMITED)));
    check('they are round the tree, in its group, so erasing it erases them', walls.every(w => Math.hypot(w.c[0] - 500, w.c[1] - 500) < 60) && walls[0].flags[MODULE.ID].stamp.id === tree.drawn[0][1][0].flags[MODULE.ID].stamp.id);
    check('undo takes the walls back with the tree', await (async () => { await tree.tool._undoKept(); return scene.walls.size === 0 && scene.drawings.size === 0; })());
    check('with the switch off, there are none', (await placed('tree', { walls: false })).walled.length === 0);
    check('a player does not get them: walls are the GM\'s', (await placed('tree', { gm: false })).walled.length === 0);
    check('a tree that is not kept is only a drawing, with no walls', (await placed('tree', { keep: false })).walled.length === 0);
    check('a crate gets none, whatever is switched on', (await placed('crate')).walled.length === 0);
    const painted = await (async () => {
        scene = makeScene();
        const tool = make();
        tool.state.stamp.keep = true; tool.state.stamp.walls = true; tool.state.stampStyle = 'tree';
        tool._beginScatter({ x: 0, y: 0 });
        tool._placeStamp('tree', 100, 100); tool._placeStamp('tree', 400, 100);
        tool._endScatter();
        await new Promise(resolve => setTimeout(resolve, 20));
        return scene.creates.filter(([type]) => type === 'Wall').flatMap(([, w]) => w);
    })();
    check('a painted stroke of trees is walled together, a ring each', painted.length === 12 && new Set(painted.map(w => w.flags[MODULE.ID].stamp.id)).size === 2);
}

console.log('\nlayers: terrain is under stamps, and a painted pond is one pond');
{
    const keepAll = async steps => {
        scene = makeScene();
        const tool = make();
        tool.state.stamp.keep = true;
        for (const step of steps) step(tool);
        await new Promise(resolve => setTimeout(resolve, 20));
        return scene.creates.filter(([type]) => type === 'Drawing').map(([, docs]) => docs);
    };
    // The pond first, the dirt after: the dirt must still be under it.
    const [pond, dirt] = await keepAll([t => t._placeStamp('pond', 300, 300), t => t._placeStamp('patch-dirt', 300, 300)]);
    check('dirt drawn after a pond is still under it', Math.max(...dirt.map(d => d.sort)) < Math.min(...pond.map(d => d.sort)));
    const [road, patch] = await (async () => {
        scene = makeScene();
        const tool = make();
        tool.state.stamp.keep = true;
        tool._placeStamp('patch-dirt', 300, 300);
        tool.createTerrainPath([[0, 0], [300, 0], [600, 40]]);
        await new Promise(resolve => setTimeout(resolve, 20));
        const batches = scene.creates.filter(([type]) => type === 'Drawing').map(([, docs]) => docs);
        return [batches[1], batches[0]];
    })();
    check('a road is over the ground patch it crosses, drawn after it or before', Math.min(...road.map(d => d.sort)) > Math.max(...patch.map(d => d.sort)));
    const painted = await (async () => {
        scene = makeScene();
        const tool = make();
        tool.state.stamp.keep = true;
        tool.state.stampStyle = 'pond';
        tool._beginScatter({ x: 0, y: 0 });
        tool._placeStamp('pond', 300, 300);
        tool._placeStamp('pond', 400, 300);
        tool._endScatter();
        await new Promise(resolve => setTimeout(resolve, 20));
        return scene.creates.filter(([type]) => type === 'Drawing').flatMap(([, docs]) => docs);
    })();
    check('painted ponds are written as one block on one layer', new Set(painted.map(d => d.flags[MODULE.ID].layer)).size === 1 && new Set(painted.map(d => d.flags[MODULE.ID].stamp.id)).size === 2);
    const lowest = id => painted.filter(d => d.flags[MODULE.ID].stamp.id === id);
    const ids = [...new Set(painted.map(d => d.flags[MODULE.ID].stamp.id))];
    const [a, b] = ids.map(lowest);
    check('every shore of the stroke is under every water of it, so the ponds run into one', a[0].sort < b[1].sort && b[0].sort < a[1].sort);
    // Ponds clicked one at a time are separate writes, and still run into one.
    const clicked = await keepAll([t => t._placeStamp('pond', 300, 300), t => t._placeStamp('pond', 400, 300)]);
    const [first, second] = clicked;
    check('a pond clicked over a pond has its shore under the first water, and the ponds run into one', second[0].sort < first[1].sort && first[0].sort < second[1].sort);
}

console.log('\nlayers: what is temporary is drawn in the same order');
{
    const tool = make();
    tool._placeStamp('tree', 100, 100);
    tool._placeStamp('patch-dirt', 100, 100);
    const [tree, dirt] = tool.services.canvasLayer.added;
    check('the canvas layer is sorted, so layers are drawn in order', tool.services.canvasLayer.sortableChildren === true);
    check('a canopy is drawn over dirt that was drawn after it', tree.zIndex > dirt.zIndex);
    check('and both are under the marks drawn by hand, which are at zero', tree.zIndex < 0 && dirt.zIndex < 0);
}

console.log('\nlayers: the eraser can take from one');
{
    const setup = async () => {
        scene = makeScene();
        const tool = make();
        tool.state.stamp.keep = true;
        tool._placeStamp('patch-dirt', 300, 300);
        tool._placeStamp('crop-cabbage', 300, 300);
        tool._placeStamp('crate', 300, 300);
        await new Promise(resolve => setTimeout(resolve, 20));
        return tool;
    };
    const left = () => [...new Set(scene.drawings.contents.map(d => d.flags[MODULE.ID].layer))].sort().join();
    let tool = await setup();
    check('with all layers chosen the eraser takes everything under it', await (async () => { tool._eraseAt(320, 320); await tool._commitErase(); return scene.drawings.size === 0; })());
    tool = await setup();
    tool.setEraseLayer('ground');
    tool._eraseAt(320, 320);
    await tool._commitErase();
    check('with the ground chosen it takes the dirt and leaves the cabbage and the crate', left() === 'ankle,waist');
    tool.setEraseLayer('waist');
    tool._eraseAt(320, 320);
    await tool._commitErase();
    check('and with waist it takes the crate', left() === 'ankle');
    check('and an unknown layer is not a choice', (() => { tool.setEraseLayer('cellar'); return tool.state.eraseLayer === 'waist'; })());
    tool.setEraseLayer('all');
    check('all is a choice again', tool.state.eraseLayer === 'all');
}

console.log('\nwhat the user may do');
{
    isGM = true;
    check('a GM may make walls and keep stamps', make().canMakeWalls() && make().canKeepOnScene());
    isGM = false;
    canCreate = true;
    check('a player may not make walls, but may keep stamps if the world lets them', !make().canMakeWalls() && make().canKeepOnScene());
    canCreate = false;
    check('a player the world will not let create drawings may not keep stamps', !make().canKeepOnScene());
    isGM = true;
    canCreate = true;
}

console.log(failures ? `\n${failures} failed` : '\nall passed');
process.exit(failures ? 1 : 0);
