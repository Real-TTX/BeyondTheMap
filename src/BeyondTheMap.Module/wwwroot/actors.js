// Beyond the Map • character cels. Coordinates on the drawing grid start at the
// crown, with x=0 on the centre line. The animation anchor is always the floor.
(() => {
    'use strict';
    const round = Math.round, sin = Math.sin, cos = Math.cos, pi = Math.PI;
    const ink = 0x1d101c, brown = 0x562827, hide = 0xcf7733;
    const gold = 0xffc550, gleam = 0xfff3ab, ivory = 0xfffce3;
    const ochre = 0xb6531c;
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
        guard: {h:50, w: 44, margin: 9},
        ink:   {h:48, w: 40, margin: 9},
        boss:  {h:104,w: 56, margin: 12}
    };
    const cache = new Map();

    function sprite(kind, dir, frame, attack, flash) {
        const key = [kind,dir,frame,attack,+flash].join('|');
        const cached = cache.get(key);
        if (cached) return cached;
        const { h, w, margin } = metrics[kind];
        const ox = w, top = margin;
        const width = ox * 2, height = h + top * 2;
        const data = new Uint32Array(width * height);
        const p = brush(data, width, ox, top, dir === 'left' ? -1 : 1);
        const facing = dir === 'left' ? 'right' : dir;
        const phase = frame * pi / 4;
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
    // and ground shadows.
    function draw(ctx, kind, x, y, height, dir = 'down', time = 0, moving = false, attack = 0, flash = false) {
        if (!metrics[kind] || height <= 0) return;
        const swing = attack > 0 ? Math.min(12, Math.ceil(12 * attack)) / 12 : 0;
        const hz = (kind === 'guard' && moving) ? 13 : kind === 'ink' ? 9 : 6;
        const frame = swing ? Math.floor(swing * 8) % 8 : Math.floor(time * hz) & 7;
        const cel = sprite(kind, dir, frame, swing, !!flash);
        const scale = height / metrics[kind].h;
        const smooth = ctx.imageSmoothingEnabled;
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(cel.canvas, x - cel.ox * scale, y - cel.oy * scale,
            cel.canvas.width * scale, cel.canvas.height * scale);
        ctx.imageSmoothingEnabled = smooth;
    }
    window.Actors = Object.freeze({ draw });
})();
