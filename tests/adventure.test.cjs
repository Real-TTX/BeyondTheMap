'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = path.join(__dirname, '../src/BeyondTheMap.Module/wwwroot/world.js');
const World = vm.runInNewContext(fs.readFileSync(source, 'utf8') + '\nWorld', { structuredClone }, { filename: source });
const dt = 1 / 60;

function play(saved) {
    const events = [];
    const game = new World.Adventure((name, data) => events.push({ name, data }), saved);
    const latest = name => events.findLast(e => e.name === name)?.data;
    return { game, events, latest };
}

// Use only actions available to the player. A bounded walk exposes blocked paths and soft locks.
function walk(game, x, y) {
    assert.equal(game.side, false);
    for (const [axis, target] of [['x', x], ['y', y]]) {
        for (let frame = 0; Math.abs(target - game.p[axis]) > 3; frame++) {
            const dir = Math.sign(target - game.p[axis]);
            assert.ok(frame < 350, `Blocked in ${game.scene} at ${game.p.x},${game.p.y} going to ${x},${y}`);
            game.tick(dt, axis === 'x' ? dir : 0, axis === 'y' ? dir : 0);
        }
    }
}

// Unlike the axis-by-axis keyboard helper, follow a route using analog inputs.
function follow(g, ...points) {
    for (const [x, y] of points) {
        for (let frame = 0; Math.hypot(x - g.p.x, y - g.p.y) > 3; frame++) {
            assert.ok(frame < 200, `Stuck in ${g.scene} approaching ${x},${y}`);
            g.tick(dt, x - g.p.x, y - g.p.y);
            assert.ok(World.walk(g.s.room, g.s.echo, g.p.x, g.p.y));
        }
    }
}

function interact(game, id) {
    assert.equal(game.near()?.id, id, `${game.scene} near (${game.p.x},${game.p.y}): ${game.goal()}`);
    game.act();
}

function enterWell(game) {
    walk(game, 620, 370);
    interact(game, 'well');
    assert.equal(game.scene, 'village');
    game.shift();
    walk(game, 620, 304);
    interact(game, 'well');
    assert.equal(game.scene, 'well-e');
}

// Approach each ledge and make a normal jump. The phase changes and moving platforms
// must be reachable without modifying position, gravity, invincibility or checkpoints.
function cross(game, end = game.last.i) {
    const room = game.s.room;
    for (let from = game.p.ground; from < end; from++) {
        if (!game.active(game.plats[from + 1])) game.shift();
        assert.ok(game.active(game.plats[from + 1]));
        for (let frame = 0; game.p.x < game.plats[from].x + game.plats[from].w - 30; frame++) {
            assert.ok(frame < 150, `${room}: cannot approach edge ${from}`);
            game.tick(dt, 1);
        }
        game.jump();
        for (let frame = 0; frame < 100; frame++) {
            const next = game.plats[from + 1];
            game.tick(dt, game.p.x < next.x + 55 ? 1 : 0);
            assert.equal(game.s.room, room);
            if (game.p.ground !== -1) break;
        }
        assert.equal(game.p.ground, from + 1, `${room}: jump ${from} → ${from + 1}`);
    }
}

function openChest(game) {
    for (let frame = 0; game.p.x < game.chest().x; frame++) {
        assert.ok(frame < 80);
        game.tick(dt, 1);
    }
    interact(game, 'reward');
    assert.equal(game.s.room, 'village');
}

function defend(game) {
    for (let frame = 0; game.foes.some(foe => game.active(foe)); frame++) {
        assert.ok(frame < 60 * 15, 'Could not defeat forest guardians');
        if (game.p.cool <= 0) game.strike();
        game.tick(dt);
        assert.equal(game.s.room, 'forest');
    }
}

test('Jules can finish the adventure through both platform levels and all three boss phases', () => {
    const { game: g, events, latest } = play();
    enterWell(g);
    cross(g);
    openChest(g);
    assert.equal(g.progress, 1);
    assert.equal(g.bow, true);
    assert.equal(g.scene, 'village-e');

    g.shift();
    walk(g, 620, 415);
    walk(g, 1008, 415);
    interact(g, 'mill');
    cross(g);
    openChest(g);
    assert.equal(g.progress, 2);

    walk(g, 620, 663);
    interact(g, 'forest');
    walk(g, 335, 374);
    interact(g, 'seal');
    assert.equal(g.s.seals[0], false);
    g.equip('bow');
    defend(g);
    interact(g, 'seal');
    assert.ok(g.s.seals[0]);
    g.shift();
    defend(g);
    walk(g, 945, 374);
    interact(g, 'seal');
    assert.ok(g.s.seals[1]);
    walk(g, 640, 378);
    interact(g, 'reward');
    assert.equal(g.progress, 3);
    assert.equal(g.life, 6);
    walk(g, 640, 210);
    interact(g, 'vault');
    assert.equal(g.scene, 'boss');
    g.equip('sword');
    const phases = [];
    const volleys = new Map(), started = g.t;
    for (let frame = 0; g.boss; frame++) {
        assert.ok(frame < 60 * 45, 'Final encounter did not end');
        const boss = g.boss;
        if (boss.layer !== Number(g.s.echo)) {
            if (phases.length === 1) {
                // Wrong dimension: the shield actually blocks an otherwise valid melee hit.
                const health = boss.hp;
                for (let i = 0; g.p.cool > 0 || Math.hypot(boss.x-g.p.x, boss.y-g.p.y) > 140; i++) {
                    assert.ok(i < 240);
                    g.tick(dt, boss.x - g.p.x, boss.y + 85 - g.p.y);
                }
                g.strike();
                assert.equal(boss.hp, health);
                assert.equal(latest('fx'), 'blocked');
            }
            g.shift();
        }
        if (phases.at(-1) !== Number(g.s.echo)) phases.push(Number(g.s.echo));
        if (g.s.hp <= 2 && g.s.potion) g.heal();
        const dx = boss.x - g.p.x, dy = boss.y - g.p.y;
        if (Math.hypot(dx, dy) < 140 && g.p.cool <= 0) g.strike();
        if (g.boss) {
            const windingUp = boss.windup > 0;
            g.tick(dt, dx, dy + 85);
            if (windingUp && boss.attack > 0) {
                volleys.set(boss.stage, boss.angles.length);
                assert.ok(boss.windupMax >= .6);
            }
        }
    }
    assert.deepEqual(phases, [0, 1, 0]);
    assert.deepEqual([...volleys], [[1, 3], [2, 5], [3, 8]]);
    assert.ok(g.t - started >= 8, 'Holding attack should leave time for all three phases');
    assert.equal(g.s.won, true);
    assert.equal(g.scene, 'village');
    assert.equal(events.filter(e => e.name === 'won').length, 1);
    assert.equal(latest('save').won, true);
    const resumed = play(latest('save')).game;
    assert.equal(resumed.s.won, true);
    assert.equal(resumed.progress, 3);
    assert.equal(resumed.s.weapon, 'sword');
    assert.equal(resumed.s.hp, resumed.life);
    assert.equal(new Set(resumed.s.visited).size, resumed.s.visited.length);
    for (const room of ['village', 'well', 'mill', 'forest', 'boss']) {
        assert.ok(resumed.s.visited.includes(room));
        assert.ok(resumed.s.visited.includes(room + '-e'));
    }
});

test('World switches cannot strand Jules on a destroyed bridge or inside the fountain', () => {
    const { game: g, events } = play();
    walk(g, 620, 410);
    walk(g, 909, 410);
    g.shift();
    assert.equal(g.s.echo, false);
    walk(g, 620, 410);
    g.shift();
    walk(g, 620, 300);
    for (let frame = 0; frame < 10; frame++) g.tick(dt);
    g.shift();
    assert.equal(g.s.echo, true);
    assert.equal(events.filter(e => e.name === 'fx' && e.data === 'blocked').length, 2);
    walk(g, 620, 410);
    for (let frame = 0; frame < 110; frame++) g.tick(dt, 1);
    assert.ok(g.p.x < 850, 'The broken bridge cannot be crossed on foot');
    g.shift();
    walk(g, 1006, 410);
    interact(g, 'mill');
    assert.equal(g.scene, 'mill');
});

test('Both villages have continuous paths around the well, to the quay stairs and west alley', () => {
    for (const echo of [false, true]) {
        const { game: g } = play();
        if (echo) g.shift();
        follow(g, [522, 326], [491, 290], [488, 226], [517, 180], [554, 150],
            [621, 96], [688, 155], [718, 190], [755, 222], [756, 266], [704, 318], [620, 416]);
        follow(g, [406, 416], [379, 532], [386, 579], [375, 641],
            [380, 568], [367, 470], [367, 414], [108, 414], [52, 358], [31, 315], [31, 214]);
        for (const [x, y] of [[615, 226], [242, 325], [430, 599], [278, 491], [859, 326], [1135, 365]]) {
            assert.equal(World.walk('village', echo, x, y), false, `Obstacle at ${x},${y}`);
        }
    }
});

test('Diagonal input is normalized and the sloped bridge entrance guides Jules across at different frame rates', () => {
    for (const fps of [30, 60, 120]) {
        const { game: g } = play(), { game: diagonal } = play();
        for (let frame = 0; frame < 3 * fps; frame++) {
            g.tick(1 / fps, 1, 0);
            if (frame < fps / 5) diagonal.tick(1 / fps, 1, -1);
        }
        assert.ok(Math.abs(Math.hypot(diagonal.p.x - 622, diagonal.p.y - 444) - 253 / 5) < .01);
        assert.equal(g.near()?.id, 'mill');
        g.shift();
        interact(g, 'ruin');
        for (let frame = 0; frame < fps; frame++) g.tick(1 / fps, -1, 0);
        assert.ok(g.p.x >= 950);
        g.shift();
        walk(g, 620, 415);
        assert.equal(g.scene, 'village');
    }
});

test('An old save on the former mill path returns to the nearest shore with its progress intact', () => {
    const saved = { ...play().game.snapshot(), x: 1060, y: 446, echo: true, pearl: 1 };
    const { game: g } = play(saved);
    assert.ok(World.walk('village', true, g.p.x, g.p.y));
    assert.ok(Math.hypot(g.p.x - saved.x, g.p.y - saved.y) < 30);
    assert.equal(g.s.pearl, 1);
    g.shift();
    walk(g, 1008, 411);
    interact(g, 'mill');
});

test('Forest attacks lock their aim before firing and the sword interrupts a guard', () => {
    const { game: g } = play();
    walk(g, 620, 663);
    interact(g, 'forest');
    const ink = g.foes.find(f => g.active(f) && f.kind === 'ink');
    const guard = g.foes.find(f => g.active(f) && f.kind === 'guard');
    for (let frame = 0; !ink.windup; frame++) {
        assert.ok(frame < 120);
        g.tick(dt);
    }
    const aim = ink.angles[0], x = ink.x, y = ink.y;
    assert.ok(ink.windup >= .5);
    for (let frame = 0; ink.windup; frame++) {
        assert.ok(frame < 60);
        assert.equal(g.shots.length, 0);
        g.tick(dt, 1, 0);
        assert.equal(ink.x, x);
        assert.equal(ink.y, y);
    }
    assert.equal(g.shots.length, 1);
    assert.ok(Math.abs(Math.atan2(g.shots[0].vy, g.shots[0].vx) - aim) < 1e-6);
    for (let frame = 0; !guard.windup; frame++) {
        assert.ok(frame < 240);
        g.tick(dt);
    }
    assert.equal(g.s.hp, g.life, 'The telegraphed shot can be dodged');
    assert.equal(guard.pattern, 'slash');
    assert.ok(guard.windup >= .4);
    const before = Math.hypot(guard.x - g.p.x, guard.y - g.p.y);
    g.strike();
    assert.equal(guard.windup, 0);
    assert.ok(guard.flash > 0 && guard.stun > 0);
    for (let frame = 0; frame < 10; frame++) g.tick(dt);
    assert.ok(Math.hypot(guard.x - g.p.x, guard.y - g.p.y) > before + 15);
});

test('The pearl quest grants a permanent extra heart only once, including after reload', () => {
    const { game: g, latest } = play();
    g.equip('bow');
    assert.equal(g.s.weapon, 'sword');
    walk(g, 620, 417);
    g.shift();
    walk(g, 137, 417);
    interact(g, 'pearl');
    assert.equal(g.s.pearl, 1);
    const resumed = play(latest('save')).game;
    assert.ok(resumed.s.echo);
    assert.equal(resumed.p.x, g.p.x);
    resumed.shift();
    walk(resumed, 246, 417);
    interact(resumed, 'market');
    assert.equal(resumed.life, 6);
    assert.equal(resumed.s.hp, 6);
    interact(resumed, 'market');
    assert.equal(resumed.life, 6);
    resumed.shift();
    assert.ok(!resumed.points().some(point => point.id === 'pearl'));
});

test('Saving in the air restores a solid checkpoint, falling costs one heart and healing consumes a potion', () => {
    const { game: g } = play();
    enterWell(g);
    cross(g, 3);
    g.jump();
    for (let i = 0; i < 12; i++) g.tick(dt, 1);
    assert.equal(g.p.ground, -1);
    const resumed = play(g.snapshot()).game;
    assert.equal(resumed.s.checkpoint, 2);
    assert.equal(resumed.p.ground, 2);
    assert.equal(resumed.p.y, resumed.plats[2].y);
    const health = resumed.s.hp;
    for (let i = 0; i < 100 && resumed.s.hp === health; i++) resumed.tick(dt, 1);
    assert.equal(resumed.p.ground, 2);
    assert.equal(resumed.s.hp, health - 1);
    resumed.heal();
    assert.equal(resumed.s.hp, resumed.life);
    assert.equal(resumed.s.potion, 0);
});

test('A ring enables two jumps. Losing all hearts retains rings and opened seals', () => {
    const { game: g, events, latest } = play();
    enterWell(g);
    cross(g);
    openChest(g);
    g.shift();
    walk(g, 620, 415);
    walk(g, 1008, 415);
    interact(g, 'mill');
    const before = events.length;
    for (let press = 0; press < 3; press++) {
        g.jump();
        for (let i = 0; i < 15; i++) g.tick(dt);
    }
    assert.equal(events.slice(before).filter(e => e.name === 'fx' && e.data === 'jump').length, 2);
    for (let i = 0; i < 80; i++) g.tick(dt);
    interact(g, 'exit');
    walk(g, 620, 663);
    interact(g, 'forest');
    g.equip('bow');
    defend(g);
    walk(g, 335, 374);
    interact(g, 'seal');
    g.shift();
    for (let i = 0; i < 60 * 25 && g.s.room === 'forest'; i++) g.tick(dt);
    assert.equal(g.scene, 'village');
    assert.equal(latest('fx'), 'fail');
    const restored = play(latest('save')).game;
    assert.equal(restored.scene, 'village');
    assert.equal(restored.s.hp, restored.life);
    assert.equal(restored.s.potion, 1);
    assert.equal(restored.s.rings[0], true);
    assert.equal(restored.s.seals[0], true);
    walk(restored, 620, 663);
    interact(restored, 'forest');
    assert.equal(restored.foes.some(foe => restored.active(foe)), false);
    restored.shift();
    assert.equal(restored.foes.some(foe => restored.active(foe)), true);
});

test('The gate needs the rings, and untrusted or corrupt saves cannot bypass it', () => {
    const { game: g } = play();
    walk(g, 620, 663);
    interact(g, 'forest');
    walk(g, 640, 210);
    g.shift();
    interact(g, 'vault');
    assert.equal(g.scene, 'forest-e');
    assert.equal(World.readSave({ v: 1 }), null);
    assert.equal(World.readSave({ ...g.snapshot(), room: '__proto__' }), null);
    const corrupt = { ...g.snapshot(), room: 'boss', won: true, x: -999, y: 1e5, hp: 100, weapon: 'bow' };
    const resumed = play(corrupt).game;
    assert.equal(resumed.s.won, false);
    assert.equal(resumed.s.room, 'forest');
    assert.equal(resumed.s.weapon, 'sword');
    assert.equal(resumed.s.hp, 5);
    assert.ok(World.walk('forest', resumed.s.echo, resumed.p.x, resumed.p.y));
});
