// Beyond the Map • character cels. Coordinates on the drawing grid start at the
// crown, with x=0 on the centre line. The animation anchor is always the floor.
(() => {
    'use strict';
    const round = Math.round, sin = Math.sin, cos = Math.cos, pi = Math.PI;
    const ink = 0x1d101c, brown = 0x562827, saddle = 0x93492b, hide = 0xcf7733;
    const gold = 0xffc550, gleam = 0xfff3ab, ivory = 0xfffce3;
    const skin = 0xffc18c, sun = 0xffdeac, shade = 0xdc7959, blush = 0xf9956d;
    const umber = 0x713028, ochre = 0xb6531c, amber = 0xec8c19, honey = 0xffc32e;
    const black = 0x221e2c, coal = 0x34303d, wool = 0x49444a, fold = 0x696068;
    const wine = 0x720f34, red = 0xd61538, cherry = 0xff3c35;
    const violet = 0x563583, purple = 0x8c4ac9, orchid = 0xe589ff;
    const abyss = 0x180f30, night = 0x281945, dusk = 0x38225d;
    const deep = 0x175573, sea = 0x199ea4, mint = 0x52fce6, frost = 0xdefff6;

    // Integer rasterizer. Even during a swing each pixel is fully covered or
    // clear. Mirroring and local offsets let hands, boots etc. share the art.
    function brush(pixels, stride, ox, oy, side = 1) {
        function at(x, y, facing = 1) {
            return brush(pixels, stride, ox + side * round(x), oy + round(y), side * facing);
        }
        function dot(c, x, y) {
            pixels[ox + side * round(x) + (oy + round(y)) * stride] = c;
        }
        function box(c, x, y, w, h) {
            const start = ox + (side === 1 ? x : -x - w + 1) + (oy + y) * stride;
            for (let row = start; row < start + stride * h; row += stride)
                pixels.fill(c, row, row + w);
        }
        function line(c, ...a) {
            let x = a[0], y = a[1];
            for (let i = 2; i < a.length; i += 2) {
                const dx = a[i] - x, dy = a[i + 1] - y, count = Math.max(Math.abs(dx), Math.abs(dy));
                for (let j = 0; j <= count; j++)
                    dot(c, x + dx * j / (count || 1), y + dy * j / (count || 1));
                x += dx;
                y += dy;
            }
        }
        function oval(c, x, y, w, h = w) {
            for (let j = -h; j <= h; j++) {
                const dx = Math.floor(w * Math.sqrt(1 - (j * j) / (h * h)));
                box(c, x - dx, y + j, 2 * dx + 1, 1);
            }
        }
        function fill(c, ...a) {
            let top = a[1], bottom = top;
            for (let i = 3; i < a.length; i += 2) {
                top = Math.min(top, a[i]);
                bottom = Math.max(bottom, a[i]);
            }
            const cuts = [];
            for (let y = top; y < bottom; y++) {
                cuts.length = 0;
                for (let i = 0, j = a.length - 2; i < a.length; j = i, i += 2) {
                    if ((a[i + 1] > y) === (a[j + 1] > y)) continue;
                    cuts.push(round(a[i] + (a[j] - a[i]) * (y - a[i + 1]) / (a[j + 1] - a[i + 1])));
                }
                cuts.sort((a, b) => a - b);
                for (let i = 0; i < cuts.length; i += 2)
                    box(c, cuts[i], y, cuts[i + 1] - cuts[i] + 1, 1);
            }
        }
        function part(c, ...a) {
            fill(c, ...a);
            line(ink, ...a, a[0], a[1]);
        }
        return { at, dot, box, line, oval, fill, part };
    }

    function hair(p, back, profile, blink, breeze) {
        const { part, fill, line, box, dot, at } = p;
        // Ragged tips behind the neck and the tufts above each ear.
        part(ochre, -12,8, -16,12, -18,10, -17,15, -15,17, -17,19, -14,20,
            -15,23, -11,22, -9,26, -5,25, 1,28, 8,25, 13,26, 12,24, 16,24,
            15,21, 18,21, 16,18, 19,15, 16,16, 14,10);
        fill(umber, -14,15, -12,20, -8,23, -5,21, 4,25, 14,19, 12,24,
            10,23, 9,25, 2,26, -5,24, -9,25, -12,21, -15,22);
        line(honey, -16,14, -14,16, -12,16);
        line(amber, 12,18, 14,20, 16,20);
        line(amber, -13,19, -14,20);
        if (!back) {
            // The profile is drawn looking right. Keep the fringe out of the eyes.
            if (profile) {
                part(skin, -6,9, 12,9, 14,14, 14,19, 16,20, 14,21, 13,25,
                    10,27, 4,27, -2,25, -5,21);
                fill(sun, 5,14, 12,13, 13,19, 12,22, 8,23, 4,20);
                line(shade, 0,22, 3,25, 9,26, 11,25);
                line(brown, 11,23, 13,23);
            } else {
                part(skin, -12,11, -7,7, 7,8, 11,16, 9,21, 6,25, 1,28,
                    -5,28, -10,25, -12,22);
                fill(sun, -11,14, 4,12, 6,18, 4,22, -5,24, -10,22);
                line(shade, 8,18, 7,22, 4,25, 1,26, -5,27, -8,25);
                line(brown, -5,24, -3,24);
                dot(ivory, -4,21);
                dot(shade, -5,22);
            }
            for (const x of profile ? [10] : [-9, 0]) {
                const e = at(x, 0);
                e.line(brown, -1,15, 0,14, 2,14);
                if (blink) e.line(ink, -1,19, 2,19);
                else {
                    e.box(ivory, -1,17, 4,4);
                    e.box(ink, 0,16, 2,5);
                    e.box(ink, -1,16, 4,1);
                    e.dot(sea, 1,20);
                    e.dot(frost, 0,17);
                }
                e.box(blush, 0,22, 3,1);
                e.dot(shade, 2,21);
                e.dot(saddle, 0,22);
            }
            const ear = at(profile ? -2 : 9, 18, profile ? -1 : 1);
            ear.part(skin, -1,0, 2,-2, 4,-1, 4,2, 1,5, -1,4);
            ear.line(shade, 1,1, 2,0, 2,2, 0,3);
            ear.line(skin, -1,0, -1,3);
        }
        const crown = profile ? at(0,0,-1) : p;
        crown.part(amber, -15,15, -16,10, -14,7, -15,5, -13,3, -13,5, -10,5,
            -7,3, -8,1, -5,0, -3,0, -5,2, 0,3, 5,3, 10,5, 14,9, 15,12,
            17,14 + breeze, 18,12 + breeze, 18,15 + breeze, 16,17 + breeze,
            12,16, 13,19, 9,16, 7,21, 5,16, 1,11, -1,16, -4,13,
            -5,10, -8,14, -8,12, -11,16, -11,13, -13,17, -13,14);
        crown.fill(honey, -14,10, -12,7, -6,4, -7,1, -4,1, -5,3, 2,4, 9,6,
            12,9, 13,13, 10,11, 12,15, 7,12, 7,17, 4,12, 1,10, -1,12,
            -4,9, -6,9, -10,12, -8,9, -13,13);
        crown.fill(gleam, -13,9, -10,7, -4,5, 5,5, 9,7, 11,9, 7,8, 9,10,
            5,9, 7,12, 2,8, -1,9, -4,7, -7,9, -6,7, -10,10, -9,8);
        crown.line(ivory, -6,6, -2,6);
        crown.line(ivory, 2,6, 4,7);
        crown.line(ochre, -9,5, -6,5, -5,4);
        crown.line(ochre, -3,3, 0,4);
        crown.line(ochre, 7,14, 7,17);
        crown.line(ochre, 13,13, 15,15, 17,15);
        if (back || profile) {
            const locks = profile ? at(0,0,-1) : p;
            locks.fill(amber, -1,10, 4,10, 11,12, 13,17, 10,16, 13,22,
                7,19, 9,23, 3,21, 1,24, -1,21);
            locks.line(honey, 2,12, 4,16, 7,18);
            locks.line(ochre, 8,14, 9,18, 11,20);
            locks.line(ochre, 4,18, 5,21, 7,22);
            locks.line(umber, 1,20, 2,23);
            if (profile) {
                locks.line(ink, 0,20, -1,20, -2,17, -2,13);
                locks.line(honey, 0,13, 0,16);
            } else {
                fill(amber, -13,11, -3,9, 1,11, 2,21, 0,25, -5,21, -9,23,
                    -8,20, -13,21, -11,16, -13,17);
                line(honey, -8,12, -10,16, -12,18);
                line(honey, -4,11, -4,16, -6,19);
                line(ochre, -2,15, -2,20, 0,23);
                line(ochre, -8,16, -9,19, -11,20);
                line(ochre, -6,17, -7,21);
                box(honey, -1,11, 2,4);
            }
        }
    }

    function scarf(p, phase, running) {
        const end = running ? 40 : 35;
        let last = 0;
        for (let x = 5; x <= end; x++) {
            const ratio = (x - 5) / (end - 5);
            const y = round(ratio * (running ? -6 : 1) +
                (1 + 3 * ratio) * sin(phase - x * 0.26) + (x > end - 4 ? x - end + 4 : 0));
            const h = x > end - 5 ? end - x + 2 : 6;
            p.box(ink, x, y - 1, 1, h + 2);
            if (x < end) {
                p.box(wine, x, y, 1, h);
                p.box(red, x, y, 1, h - 2);
                if (y <= last) p.dot(cherry, x, y);
                if (y < last && h > 4) p.dot(wine, x, y + 3);
            }
            last = y;
        }
    }

    function leg(p, step, lift, profile, back, rear) {
        const x = step, y = 11 - lift;
        p.part(rear ? shade : skin, -4,-1, 3,0, x + 3,y, x - 3,y);
        p.line(shade, -3,4, x - 2,y - 2);
        if (!rear) p.line(sun, 2,4, x + 2,y - 3);
        p.part(black, -5,-3, 4,-3, 4,4, -4,5);
        p.line(wool, -3,4, 2,3);
        const b = p.at(x, y);
        const toe = back ? 4 : profile ? 8 : 6;
        b.part(brown, -5,-1, -3,0, 4,-1, 4,2, 3,3, 3,6, toe,8, toe,11,
            toe - 1,12, -4,12, -4,8, -3,6, -4,3);
        b.fill(rear ? brown : saddle, -4,0, 3,0, 3,2, 0,3, -4,2);
        b.line(hide, -3,1, 0,1);
        b.line(ink, -3,3, 0,4, 3,3);
        b.line(ink, -3,10, toe - 1,10);
        b.line(saddle, -2,11, toe - 2,11);
        b.fill(rear ? brown : saddle, -2,7, 1,6, toe - 1,8, toe - 1,10, 0,9);
        b.line(hide, 1,7, 3,7);
        if (back) b.line(ink, -3,7, 3,7);
    }

    function satchel(p) {
        p.part(brown, -6,-4, 4,-5, 6,-3, 6,4, 4,6, -4,6, -6,4);
        p.fill(saddle, -5,-3, 3,-4, 4,4, -4,5);
        p.part(hide, -6,-4, 4,-5, 5,-1, 3,1, -4,2, -6,1);
        p.line(gold, -5,-3, 1,-4);
        p.box(brown, -2,0, 4,4);
        p.box(gold, -1,1, 2,2);
        p.dot(gleam, -1,1);
    }

    function arm(p, dx, dy, raised, rear) {
        const x = dx, y = dy;
        p.part(rear ? shade : skin, -3,1, 2,0, x + 2,y, x - 2,y + 1);
        p.line(shade, -2,3, x - 1,y);
        p.part(black, -3,-2, 2,-4, 5,-1, 5,5, -3,6, -4,2);
        p.fill(rear ? coal : wool, 0,-3, 3,0, 4,4, -2,5, -2,0);
        p.line(fold, -2,4, 3,3);
        if (!raised) {
            p.oval(ink, x,y, 3,4);
            p.oval(rear ? shade : skin, x,y, 2,3);
            p.line(shade, x - 1,y + 2, x + 1,y + 1);
            p.dot(brown, x - 1,y + 1);
        }
    }

    function blade(p, angle, progress) {
        const c = cos(angle), s = sin(angle);
        function point(r, v = 0, a = angle) {
            return [round(cos(a) * r - sin(a) * v), round(sin(a) * r + cos(a) * v)];
        }
        // Three diminishing bands along the path already swept by the tip.
        for (let i = 0; i < Math.min(progress * 112, 62); i++) {
            const a = angle - i * .023;
            const thick = round(6 * (1 - i / 62));
            for (let j = 0; j < thick; j++)
                p.dot(j === 0 ? frost : j < 3 ? mint : sea, ...point(49 - j, 0, a));
            if (i % 12 < 7) p.dot(ivory, ...point(53,0,a));
        }
        p.part(0x7797be, ...point(19,-3), ...point(43,-3), ...point(51),
            ...point(43,3), ...point(19,3));
        p.fill(frost, ...point(21,-2), ...point(43,-2), ...point(49), ...point(21));
        p.line(sea, ...point(22), ...point(39));
        p.line(ivory, ...point(26,2), ...point(42,2), ...point(49));
        p.part(gold, ...point(22,-7), ...point(21,-2), ...point(24), ...point(21,2),
            ...point(22,7), ...point(18,5), ...point(17,-5));
        p.oval(deep, ...point(20), 2);
        p.oval(mint, ...point(20), 1);
        p.part(saddle, ...point(8,-2), ...point(17,-2), ...point(17,2), ...point(8,2));
        p.oval(ink, ...point(8), 3);
        p.oval(gold, ...point(8), 2);
        const x = round(c * 14), y = round(s * 14);
        p.oval(ink, x,y, 4);
        p.oval(skin, x,y, 3);
        p.line(shade, x - 2,y + 1, x + 1,y + 2);
        p.line(sun, x - 1,y - 2, x + 1,y - 2);
    }

    function jules(p, dir, frame, moving, attack, air, blink) {
        const profile = dir === 'right', back = dir === 'up';
        const phase = frame * pi / 4;
        const gait = moving ? sin(phase) : 0;
        const reach = sin(attack * pi);
        const bob = air ? -1 : attack ? round(2 * reach) : moving ? -round(2 * gait * gait) : frame >= 4 ? 1 : 0;
        const torso = p.at(profile ? (air ? 3 : attack ? 3 : moving ? 2 : 0) : 0, bob);
        const angle = (profile ? 0 : back ? -pi / 2 : pi / 2) + (attack - .5) * 2.65;
        const pivot = torso.at(profile ? 4 : -4, 38);
        // Keep a foot planted when walking. In the air one knee folds upwards.
        for (const sign of [-1, 1]) {
            const stride = sign * gait;
            const lift = air ? (sign > 0 ? 8 : 3) : moving ? round(Math.max(0, -stride) * 5) : 0;
            const step = profile ? round(air ? sign * 7 : stride * 9 + reach * sign * 5) : attack ? 2 : 0;
            leg(p.at((profile ? 3 : 7) * sign, 54, profile ? 1 : sign),
                step, lift, profile, back, profile && sign < 0);
        }
        if (attack && back) blade(pivot, angle, attack);
        if (!back) scarf(torso.at(0,27, profile ? -1 : 1), phase, moving || air);
        if (profile) arm(torso.at(4,36), round(gait * 9) + 2, air ? 5 : 14, false, true);

        const t = torso.at(0,30, back ? -1 : 1);
        const w = profile ? 8 : 11;
        t.part(coal, -w,-1, -6,-3, 5,-3, w,0, w + 2,6, w - 2,13,
            w,25, 4,27, 0,25, -2,27, -w,26, -w + 1,14, -w - 2,5);
        t.fill(black, -w,6, -w + 3,8, -4,16, -3,20, -w + 1,24);
        t.fill(black, w - 2,5, w - 5,12, w - 4,16, w - 2,17);
        t.fill(wool, -6,2, 1,4, 4,3, 3,11, 5,15, 2,14, -1,8, -3,11);
        t.line(wool, 0,21, -1,24);
        t.line(black, 0,24, 2,21);
        t.line(black, -7,24, -6,21);
        t.part(brown, -w,16, -2,17, w,16, w,20, -1,21, -w,20);
        t.line(saddle, -w + 1,17, -3,18, w - 1,17);
        if (!back) {
            const bx = profile ? 4 : -5;
            t.box(ink, bx,17, 6,5);
            t.box(gold, bx + 1,17, 4,4);
            t.box(brown, bx + 2,18, 2,2);
            t.line(gleam, bx + 1,17, bx + 3,17);
        }
        const strap = profile ? t.at(0,0,-1) : t;
        strap.part(saddle, -8,0, -5,-1, w,16, w,20, w - 2,19);
        strap.line(hide, -6,1, w - 1,17);
        strap.line(gold, -5,4, w - 4,14);
        strap.line(gleam, -2,6, 0,8);
        for (let i = 4; i <= 12; i += 4) strap.dot(brown, round(-6 + i * (w + 6) / 17),i + 1);
        satchel(t.at(profile ? -9 : 12, 22 + round(gait)));
        if (!profile) {
            if (!attack) arm(torso.at(-11,36,-1), 2, air ? 6 : 13 + round(gait * 4), false, false);
            arm(torso.at(11,36), air ? 6 : 2, air ? 6 : 13 - round(gait * 4), false, false);
        } else if (!attack) {
            arm(torso.at(-1,36), air ? -9 : -round(gait * 9), air ? 5 : 13 - round(Math.abs(gait) * 4), false, false);
        }
        if (attack) {
            const a = torso.at(profile ? 0 : -10, 36);
            const x = (profile ? 4 : 6) + round(14 * cos(angle)), y = 2 + round(14 * sin(angle));
            a.part(shade, -3,-2, 2,-2, x + 3,y, x,y + 3, x - 3,y + 1, -3,3);
            a.line(skin, 0,0, x,y);
            a.oval(ink, 0,0, 5);
            a.oval(wool, 0,0, 4);
            a.line(fold, -3,0, 0,-2, 2,-2);
        }
        if (back) scarf(torso.at(1,27), phase, moving || air);
        const collar = torso.at(profile ? 2 : 0, 25);
        collar.part(wine, -10,0, 7,-1, 10,2, 7,5, 0,9, -5,8, -10,5);
        collar.fill(red, -9,1, 8,0, 8,3, 2,6, -3,7, -9,4);
        collar.line(cherry, -7,4, -4,5, 0,5, 6,3);
        collar.line(cherry, -3,8, 0,8, 4,6);
        hair(torso.at(profile ? 1 : 0, back ? 1 : 0), back, profile, blink, frame % 4 < 2 ? 0 : -1);
        if (attack && !back) blade(pivot, angle, attack);
    }

    function star(p, x, y, radius, c) {
        p.box(c, x - radius,y, 2 * radius + 1,1);
        p.box(c, x,y - radius, 1,2 * radius + 1);
        p.dot(ivory,x,y);
    }

    function compass(p, r, angle, needle) {
        p.oval(ink,0,0,r + 1);
        p.oval(gold,0,0,r);
        p.oval(brown,0,0,r - 1);
        p.oval(abyss,0,0,r - 2);
        for (let i = 0; i < 8; i++) {
            const a = angle + i * pi / 4, d = (i % 2 ? .54 : .97) * r;
            const x = round(cos(a) * d), y = round(sin(a) * d);
            const sx = round(-sin(a) * r * .19), sy = round(cos(a) * r * .19);
            p.fill(i === 0 ? needle : gleam, x,y, sx,sy, 0,0);
            p.fill(i === 0 ? sea : hide, x,y, -sx,-sy, 0,0);
        }
        p.oval(gold,0,0,2);
        p.dot(ivory,0,0);
    }

    function spirit(p, dir, phase, attack) {
        const flare = sin(pi * attack), turn = dir === 'right' ? 3 : 0;
        const g = p.at(0, 2 + round(sin(phase) * 2 + flare * 4));
        for (let i = -2; i <= 2; i++) {
            const t = g.at(i * 6, 21), swing = phase - i * .8;
            const length = 20 - 3 * Math.abs(i) + round(2 * cos(swing));
            const wave = j => round(3 * sin(swing + j * .28) + i * j * (.1 + flare * .22));
            for (let j = 0; j < length; j++) t.oval(abyss, wave(j), j, j < 6 ? 5 : j < 14 ? 3 : 2);
            for (let j = 0; j < length; j++) {
                const x = wave(j), h = j < 6 ? 3 : j < 14 ? 2 : 1;
                t.oval(j < length - 3 ? dusk : purple, x, j, h);
                t.dot(j < 9 ? violet : orchid, x + h - 1, j);
            }
            t.dot(mint, wave(length - 1), length - 1);
        }
        g.part(night, -17,19, -15,11, -9,6, -4,4, -7,0, 1,1, 5,4, 12,7, 16,13,
            17,21, 14,25, 9,27, 4,28, 0,31, -5,28, -12,27, -16,23);
        g.fill(violet, -16,18, -14,12, -9,8, -3,5, -5,1, 1,2, 6,6, 12,9,
            14,14, 14,18, 8,14, -4,14, -11,17, -14,22);
        g.fill(purple, -14,15, -12,11, -6,7, 2,6, 9,8, 11,11, 6,9, -4,10, -9,12);
        g.line(orchid,-11,11,-7,8,-2,7);
        g.dot(ivory,-8,9);
        g.line(sea, -15,18, -14,21, -11,24);
        g.line(sea, 15,19, 13,23, 10,25);
        if (dir !== 'up') {
            const f = g.at(turn, 20);
            f.oval(abyss,0,0,12,7);
            for (const sign of [-1,1]) {
                const e = f.at(sign * 5,0,sign);
                e.oval(flare > .4 ? wine : deep,0,0,4,4);
                e.fill(flare > .4 ? cherry : mint, -3,-1, 3,-4, 3,1, 1,3, -2,2);
                e.box(frost,-1,-1, 3,3);
            }
            f.line(purple, -2,4, 0,5, 2,4);
        } else {
            g.line(violet, -10,22, -4,24, 4,24, 10,21);
            g.line(orchid, -3,17, 0,14, 3,17, 0,20, -3,17);
        }
        const drip = round((phase / (2 * pi)) * 14);
        g.oval(purple,-20,18 + drip,1,2);
        g.dot(mint,19,22 + (drip + 8) % 14);
    }

    function guard(p, dir, phase, attack) {
        const open = round(sin(pi * attack) * 7);
        const g = p.at(0, round(2 * Math.abs(sin(phase))) - open / 2);
        for (const sign of [-1,1]) {
            const s = g.at(0,0,sign);
            for (let i = 0; i < 3; i++) {
                const j = s.at(10 - 2 * i, 19 + 6 * i);
                const lift = round(Math.max(0,4 * sign * sin(phase + i * pi)));
                const foot = 21 - i * 2 + sign * round(3 * cos(phase + i * pi)), y = 16 - i - lift;
                j.part(deep, 0,0, 13,-5, 18,-3, foot + 2,y, foot - 2,y - 2, 12,3, 0,7);
                j.fill(sea, 4,-1, 13,-4, 17,-2, 13,0, 5,3);
                j.line(0x9fe0bb, 8,-2, 13,-4, 16,-3);
                j.oval(ink,14,0,4);
                j.oval(hide,14,0,3);
                j.line(gold,12,-1,14,-2,16,-1);
                j.dot(ivory,13,-1);
                j.line(0x85e2d7,17,2,foot,y - 3);
            }
        }
        g.part(night, -21,25,-18,12,-10,5,0,2,10,5,18,12,21,25,18,34,
            10,42,0,44,-10,42,-18,34);
        g.fill(0x215058, -20,24,-17,13,-10,6,0,3,10,6,17,13,20,24,14,30,0,33,-15,29);
        for (const sign of [-1,1]) {
            const s = g.at(0,0,sign);
            s.part(0x397d75, 1,4,10,6,16,12,19,21,13,24,2,27);
            s.fill(0x68a38a, 3,6,9,7,15,12,16,17,13,15,10,18,4,16);
            s.line(0xbdeab3, 3,6,9,7,14,12);
            s.line(deep, 17,19,13,21,10,20,9,23);
            s.line(gold, 1,27,13,24,18,21);
            s.line(hide, 2,28,14,25,18,22);
            const claw = s.at(12 + open, 32 - open);
            claw.part(hide, 0,0, 6,-2, 10,1, 11,8, 8,13, 3,16, 5,10, 4,7, 1,10, -2,7);
            claw.fill(gold, 0,1,6,-1,9,2,9,7,7,4,3,3,0,6);
            claw.line(gleam,1,1,6,-1,8,1);
            claw.line(brown,7,3,8,8,6,12);
        }
        compass(g.at(0,16), 10, phase / 8 - pi / 2, mint);
        const eye = g.at(dir === 'right' ? 4 : 0, 33);
        eye.oval(ink,0,0,10,6);
        eye.oval(open ? wine : deep,0,0,8,4);
        if (dir !== 'up') {
            eye.oval(open ? cherry : mint,0,0,5,3);
            eye.box(ivory,-1,-2,3,5);
            eye.line(ink, -10,-4,-3,-3,0,-2,4,-3,10,-4);
            eye.line(gold, -9,-5,0,-3,9,-5);
        } else eye.line(gold,-6,0,6,0);
    }

    function cartographer(p, dir, phase, attack) {
        const flare = sin(pi * attack), swing = round(3 * sin(phase));
        const g = p.at(0, 3 + swing);
        // Long robes split into points which trail the hovering figure.
        for (let i = -3; i <= 3; i++) {
            const t = g.at(i * 9, 48);
            const y = 52 - 4 * Math.abs(i) + round(3 * sin(phase + i));
            const x = i * 5 + round(5 * cos(phase + i));
            t.part(night, -7,0, 7,0, x + 7,y - 14, x,y, x - 5,y - 11);
            t.fill(dusk, -2,5, 5,0, x + 6,y - 14, x,y - 3);
            t.line(violet, 4,12, x + 5,y - 14, x,y - 3);
            t.line(hide, x - 4,y - 13, x,y - 5, x + 6,y - 16);
            t.line(gold, x - 2,y - 13, x,y - 9, x + 3,y - 14);
            t.line(purple, 0,10, x,y - 21);
            t.dot(mint,x,y - 12);
        }
        g.part(abyss,-15,28, 15,28, 27,39, 19,68, 0,90, -19,68,-27,39);
        for (const sign of [-1,1]) {
            const s = g.at(0,0,sign);
            const hand = round(11 * flare);
            s.part(dusk, 12,24, 26,31, 33,33, 36,47, 42,58 - hand, 35,71 - hand,
                22,66 - hand, 18,49, 3,39);
            s.fill(violet, 18,29, 29,33, 35,48, 30,46, 26,39, 19,39);
            s.fill(night, 29,43, 35,52 - hand, 29,59 - hand, 23,55 - hand);
            s.part(hide, 14,26, 34,31, 39,38, 32,36, 20,42, 13,38);
            s.line(gleam, 17,28, 32,32, 36,35);
            s.line(brown, 17,34, 24,36, 31,34);
            s.oval(ink, 22,35, 4);
            s.oval(gold, 22,35, 3);
            s.oval(mint, 22,35, 2);
            s.dot(ivory, 21,34);
            s.line(gold, 19,39, 11,44, 1,47);
            s.line(hide, 26,52 - hand, 37,47 - hand, 40,54 - hand);
            s.line(gold, 27,54 - hand, 37,49 - hand);
            s.line(orchid, 28,37, 31,40);
            star(s, 43 + round(3 * sin(phase * 2)), 39 - sign * swing, 2, mint);
            star(s, 36, 18 + sign * swing, 1, orchid);
            s.oval(violet, 46, 65 - sign * swing, 2);
        }
        // Hood, dark face, illuminated edge and compass pin.
        g.part(dusk, -23,34,-20,18,-13,7,-4,2,7,0,17,5,13,6,20,16,
            23,34,18,40,9,38,0,43,-9,38,-17,40);
        g.fill(violet, -21,32,-18,18,-12,8,-3,3,7,1,13,4,5,4,-3,8,-13,17);
        g.fill(0x432771, 4,5,12,6,18,17,21,30,17,26,12,14);
        g.line(purple,-20,24,-17,16,-11,8,-4,4,3,2);
        g.line(orchid,-12,10,-7,6,-3,5);
        if (dir !== 'up') {
            const f = g.at(dir === 'right' ? 3 : 0, 0);
            f.part(0x100b23, -18,34,-14,20,-7,13,0,10,7,13,14,20,18,34,11,33,0,41,-11,33);
            f.line(hide, -19,35,-15,20,-8,12,0,9,8,12,15,20,19,35);
            f.line(gleam,-17,23,-14,17,-8,11,0,8,8,11,14,17);
            for (const sign of [-1,1]) {
                const e = f.at(0,0,sign);
                e.fill(deep,1,23,12,18,10,27,5,29);
                e.fill(flare > .6 ? orchid : mint,2,24,11,20,9,25,5,27);
                e.line(ivory,4,24,9,22);
                e.line(violet,8,30,10,29);
            }
            f.line(0x44236a,-6,32,0,35,6,32);
        }
        compass(g.at(0,10),6,-pi / 2,mint);
        compass(g.at(0,46),10,-pi / 2 + phase,orchid);
        // The unfurled chart, with brass rollers, route and red cross.
        const m = g.at(0, round(63 - 11 * flare - swing / 2));
        m.part(0xdc9853, -26,-6, -6,-3, 5,-3, 26,-6, 26,15, 5,18, -6,18, -26,15);
        m.fill(0xffda88,-25,-5,-5,-2,6,-2,25,-5,25,13,7,16,-6,16,-25,13);
        m.line(gleam,-23,-4,-5,-1,6,-1,23,-4);
        m.line(ochre,-21,-1,-21,11,-6,14,8,14,21,11,21,-1);
        m.fill(0xcf8b43, -18,3,-11,2,-7,4,-10,8,-5,11,-14,11,-18,8);
        m.fill(0xb17a41, 12,1,18,2,18,8,13,10,11,6,8,3);
        compass(m.at(-12,6),5,-pi / 4,mint);
        for (let x = -5; x < 11; x += 3) m.box(brown,x,round(7 + 2 * sin(x / 2)),2,1);
        m.line(red,11,2,16,7);
        m.line(red,11,7,16,2);
        for (const sign of [-1,1]) {
            const s = m.at(25 * sign,0,sign);
            s.part(hide,-2,-7,2,-8,3,16,-2,17);
            s.line(gleam,0,-6,0,15);
            s.oval(ink,0,-7,3);
            s.oval(gold,0,-7,2);
            s.dot(gleam,-1,-8);
            s.part(night,-3,0,1,-2,6,-1,8,3,6,9,1,10,-3,8);
            for (let y = 1; y < 9; y += 3) {
                s.line(violet,-2,y,2,y - 1,5,y);
                s.line(orchid,-2,y,1,y - 1);
            }
        }
    }

    const metrics = {
        jules: {h:78, w: 45, margin: 6},
        guard: {h:50, w: 44, margin: 9},
        ink:   {h:48, w: 40, margin: 9},
        boss:  {h:104,w: 56, margin: 12}
    };
    const cache = new Map();

    function sprite(kind, dir, frame, moving, attack, air, blink, flash) {
        const key = [kind,dir,frame,+moving,attack,+air,+blink,+flash].join('|');
        const cached = cache.get(key);
        if (cached) return cached;
        const { h, w, margin } = metrics[kind];
        const striking = kind === 'jules' && attack > 0;
        const ox = striking ? 64 : w, top = striking ? 24 : margin;
        const width = ox * 2, height = h + top * 2;
        const data = new Uint32Array(width * height);
        const p = brush(data, width, ox, top, dir === 'left' ? -1 : 1);
        const facing = dir === 'left' ? 'right' : dir;
        const phase = frame * pi / 4;
        if (kind === 'jules') jules(p, facing, frame, moving, attack, air, blink);
        if (kind === 'ink') spirit(p, facing, phase, attack);
        if (kind === 'guard') guard(p, facing, phase, attack);
        if (kind === 'boss') cartographer(p, facing, phase, attack);
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        const image = ctx.createImageData(width, height);
        for (let i = 0; i < data.length; i++) {
            if (!data[i]) continue;
            const rgb = flash ? 0xffffff : data[i], idx = i * 4;
            image.data[idx] = rgb >>> 16;
            image.data[idx + 1] = (rgb >>> 8) & 255;
            image.data[idx + 2] = rgb & 255;
            image.data[idx + 3] = 255;
        }
        ctx.putImageData(image,0,0);
        const cel = { canvas, ox, oy: h + top };
        if (cache.size >= 256) cache.delete(cache.keys().next().value);
        cache.set(key, cel);
        return cel;
    }

    // x/y is the floor contact point. The caller controls vertical displacement
    // and ground shadows. 'air' selects the tucked-leg pose during a jump.
    function draw(ctx, kind, x, y, height, dir = 'down', time = 0, moving = false, attack = 0, air = false, flash = false) {
        if (!metrics[kind] || height <= 0) return;
        const hero = kind === 'jules';
        const swing = attack > 0 ? Math.min(12, Math.ceil(12 * attack)) / 12 : 0;
        const walking = !!(hero && moving && !swing && !air);
        const blink = hero && !walking && !air && !swing && time % 4.7 > 4.55;
        const hz = walking || (kind === 'guard' && moving) ? 13 : kind === 'ink' ? 9 : 6;
        const frame = swing ? Math.floor(swing * 8) % 8 : Math.floor(time * hz) & 7;
        const cel = sprite(kind, dir, frame, walking, swing, hero && !!air, blink, !!flash);
        const scale = height / metrics[kind].h;
        const smooth = ctx.imageSmoothingEnabled;
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(cel.canvas, x - cel.ox * scale, y - cel.oy * scale,
            cel.canvas.width * scale, cel.canvas.height * scale);
        ctx.imageSmoothingEnabled = smooth;
    }
    window.Actors = Object.freeze({ draw });
})();
