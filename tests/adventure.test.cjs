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
        if (g.boss) g.tick(dt, dx, dy + 85);
    }
    assert.deepEqual(phases, [0, 1, 0]);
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
