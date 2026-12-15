// Beyond the Map · inventory sprites. Each original is painted once at native resolution.
(() => {
    'use strict';
    const ink = 0x21121c, umber = 0x492024, snow = 0xfffef3;
    const gold = [ink, 0x682d15, 0xa1511d, 0xda8425, 0xffc448, 0xffe994, 0xffffdc];
    const silver = [ink, 0x29304d, 0x47567d, 0x728aad, 0xb1cfe0, 0xe7fbff, 0xffffff];
    const sea = [0x122239, 0x104060, 0x116c89, 0x08b5bd, 0x45e6d9, 0xaaffed, 0xf6ffff];
    const fire = [0x49142a, 0x8c2120, 0xc13e11, 0xf37c0c, 0xffc037, 0xffe76c, 0xfffbe0];
    const leaf = [0x062838, 0x094542, 0x0b7552, 0x16b363, 0x5de474, 0xbcff99, 0xf6ffed];
    const wood = [ink, 0x58232a, 0x823628, 0xaa4c27, 0xd87933, 0xf4a451, 0xffcf79];
    const glass = [ink, 0x34304f, 0x5a6786, 0x8097ad, 0xb5deea, 0xe4faf5, snow];
    const ruby = [0x400e27, 0x720c29, 0xab0c31, 0xdf1633, 0xff3d42, 0xff8786, 0xffeded];
    const cache = new Map();

    function brush(n) {
        const pixels = new Uint32Array(n * n);
        const dot = (c, x, y) => { pixels[y * n + x] = c; };
        function rect(c, x, y, w, h = 1) {
            for (let j = y; j < y + h; j++) pixels.fill(c, j * n + x, j * n + x + w);
        }
        function line(c, x, y, ...points) {
            for (let i = 0; i < points.length; i += 2) {
                const dx = points[i] - x, dy = points[i+1] - y, count = Math.max(1, Math.abs(dx), Math.abs(dy));
                for (let t = 0; t <= count; t++)
                    dot(c, x + Math.round(t * dx / count), y + Math.round(t * dy / count));
                x += dx;
                y += dy;
            }
        }
        // Convex facets. Including both edges keeps diagonal highlights crisp.
        function face(c, ...points) {
            for (let y = 0; y < n; y++) {
                let left = n, right = -1;
                for (let a = 0, b = points.length - 2; a < points.length; b = a, a += 2) {
                    const y0 = points[a+1], y1 = points[b+1];
                    if (y0 === y1 || y < Math.min(y0, y1) || y > Math.max(y0, y1)) continue;
                    const x = points[a] + Math.round((points[b] - points[a]) * (y - y0) / (y1 - y0));
                    left = Math.min(left, x);
                    right = Math.max(right, x);
                }
                if (right >= left) rect(c, left, y, right - left + 1);
            }
        }
        function oval(c, x, y, rx, ry = rx) {
            for (let j = Math.ceil(y - ry); j <= y + ry; j++) {
                const d = rx * Math.sqrt(1 - ((j - y) / ry) ** 2);
                const from = Math.ceil(x - d);
                rect(c, from, j, Math.floor(x + d) - from + 1);
            }
        }
        function glint(x, y, light = snow, edge = gold[5]) {
            rect(edge, x - 1, y, 3);
            rect(edge, x, y - 2, 1, 5);
            dot(light, x, y);
            dot(light, x, y - 1);
        }
        return { pixels, dot, rect, line, face, oval, glint };
    }

    function heart({ dot, rect, line }) {
        const lobe = [[4,8],[2,9],[1,10],[1,11],[0,11],[0,11],[0,11],[0,11],
                      [1,11],[1,11],[2,11],[3,11],[4,11],[5,11],[6,11],[7,11],
                      [8,11],[9,11],[10,11],[11,11]];
        function inside(x,y) {
            const row = lobe[y-2], edge = Math.min(x, 23-x);
            return row && edge >= row[0] && edge <= row[1];
        }
        for (let y = 2; y <= 21; y++) for (let x = 0; x < 24; x++) {
            if (!inside(x,y)) continue;
            const rim = !inside(x-1,y) || !inside(x+1,y) || !inside(x,y-1) || !inside(x,y+1);
            let c = y < 9 ? 0xff1332 : 0xe9052b;
            if (!inside(x-2,y) || !inside(x,y-2)) c = 0x97132c;
            if (!inside(x+3,y) || !inside(x,y+4)) c = 0xb50628;
            if (!inside(x+2,y) || !inside(x,y+2)) c = 0x650921;
            dot(rim ? 0x160c17 : c, x, y);
        }
        line(0xff6566, 2,8,2,6,4,4,7,4);
        line(0xff6566, 14,6,16,4,19,4);
        line(snow, 3,8,3,7,5,5,6,5);
        rect(snow, 4,6,2);
        dot(0xffb3a5, 17,5);
        dot(0xffb3a5, 8,6);
    }

    function ring({ dot, line, rect, face, oval, glint }, index) {
        const m = index ? gold : silver, j = [sea,fire,leaf][index];
        // The inside and the polished outside of the band reflect opposite sides.
        for (let y = 6; y < 32; y++) for (let x = 2; x < 30; x++) {
            const dx = x - 15.5, dy = y - 18, d = Math.hypot(dx, dy * 1.04);
            if (d < 6.7 || d > 13) continue;
            let tone = dx + dy < 0 ? 5 : 3;
            if (dy > 5) tone = dx < -3 ? 5 : dx > 4 ? 2 : 4;
            if (dx > 8 && dy < 1) tone = 4;
            if (d > 11.1) tone -= 1;
            if (d < 9.5) tone = dy > 2 ? (d > 8.6 ? 5 : 2) : 1;
            if (d < 7.6 || d > 12.1) tone = 0;
            dot(m[tone],x,y);
        }
        for (let side = 0; side < 2; side++) {
            const x = t => side ? 31-t : t;
            face(ink, x(4),13, x(8),6, x(14),11, x(12),14, x(7),17);
            face(m[3], x(5),13, x(8),8, x(12),12, x(7),15);
            line(m[5], x(5),13, x(8),10, x(9),10);
            line(m[1], x(7),14, x(10),12);
            dot(m[6], x(8),12);
        }
        line(m[6], 6,23,8,25,10,26);
        line(m[5], 22,26,25,23);
        rect(m[2], 14,29,4);
        oval(ink,15.5,8,9,7.8);
        oval(m[2],15.5,8,8,6.8);
        oval(m[5],15.5,7,7.8,5.9);
        if (index === 0) {
            face(j[0],15,0,16,0,23,7,16,15,15,15,8,7);
            face(j[3],15,1,16,1,22,7,16,14,9,7);
            face(j[5],15,1,15,5,12,7,9,7);
            face(j[2],16,1,22,7,18,8);
            face(j[1],22,7,18,12,16,14,18,8);
            face(j[2],9,7,13,8,16,14);
            face(j[4],13,8,18,8,16,12);
            line(j[5],16,12,18,10,19,10);
        } else if (index === 1) {
            oval(j[0],15.5,7.5,7.4,7);
            oval(j[1],15.5,7.5,6.4,6);
            oval(j[2],15,7,6,5.3);
            oval(j[3],15,6.5,5.5,4.7);
            oval(j[4],14.5,5.5,4.5,3.5);
            oval(j[5],13.5,5,2.4,2);
            line(j[4],15,11,18,10,19,9);
            dot(j[5],18,10);
        } else {
            face(j[0],11,1,20,1,23,4,23,10,20,13,11,13,8,10,8,4);
            face(j[2],12,2,19,2,22,5,22,9,19,12,12,12,9,9,9,5);
            face(j[5],12,2,19,2,17,5,13,5);
            face(j[4],9,5,12,2,13,5,12,9,9,9);
            face(j[1],18,5,21,4,22,9,19,12,18,9);
            rect(j[3],13,5,5,5);
            face(j[4],13,9,17,9,19,12,12,12);
            rect(j[5],14,11,3);
            rect(j[1],12,10,7);
            line(j[3],10,10,12,8);
        }
        line(j[6], 11,6,13,4,14,4);
        dot(j[6], 18,5);
        dot(m[6], 8,9);
        dot(m[5], 23,9);
        glint(5,17,m[6],m[5]);
    }

    function compass({ dot, rect, oval, face, line }) {
        oval(ink,15.5,3.5,4.6,3.5);
        oval(gold[4],15.5,3.5,3.5,2.5);
        oval(ink,15.5,3.5,2.5,1.8);
        rect(0,15,3,2);
        rect(gold[6],13,1,3);
        const cx = 15.5, cy = 17.5;
        for (let y=4; y<32; y++) for (let x=1; x<31; x++) {
            const dx=x-cx, dy=y-cy, r=Math.hypot(dx,dy);
            if (r>14.3) continue;
            let c = ink;
            const edge = dx + dy;
            if (r<13) c = edge < -5 ? gold[5] : edge < 3 ? gold[3] : gold[2];
            if (r<12.15) c = edge < -7 ? gold[6] : edge < 9 ? gold[4] : gold[3];
            if (r<11) c = 0x572a19;
            if (r<10) c = r>8.9 ? 0xd39650 : edge < -5 ? 0xfff0bd : 0xf6d88e;
            dot(c,x,y);
        }
        for (let k=0; k<8; k++) {
            const a = k*Math.PI/4, u = Math.cos(a), v = Math.sin(a);
            const point = (r,d=0) => [Math.round(cx+u*r-v*d), Math.round(cy+v*r+u*d)];
            const tip = point(k%2 ? 6 : 8);
            face(0x975122, ...tip, ...point(1,-2), ...point(1,1));
            line(0xfff3bb, ...point(5), ...point(1));
            dot(umber,...point(9.4));
        }
        face(ink,8,25,13,15,23,9,18,20);
        face(sea[3],10,23,14,16,21,11,17,19);
        face(sea[2],10,23,16,17,17,19);
        face(sea[4],14,16,21,11,16,17);
        line(sea[5],14,16,18,13);
        oval(umber,15.5,17.5,2.15);
        rect(gold[4],15,17,2,2);
        dot(snow,15,17);
        line(gold[6],5,11,8,8,10,7);
        dot(gold[5],25,25);
        dot(gold[5],26,24);
    }

    function pearl({ oval, line, dot, glint }) {
        oval(ink,15.5,16,12.4,12.5);
        oval(0x784c7c,15.5,16,11.3,11.5);
        oval(0xc493c4,15,16,10.6);
        oval(0xffbed2,15,15,10.1);
        oval(0xffdece,14,14,9);
        oval(0xfff0e2,13,13,7.2);
        oval(0xfde5f5,13,13,5.2);
        oval(snow,12,11,3.4,2.4);
        line(0xfff9d5,6,15,7,12,10,9,13,8);
        line(0xf3b5da,9,22,11,24,17,25,22,22,24,18);
        line(0xa6dfeb,11,25,14,26,18,26,22,24);
        line(snow,19,23,21,22);
        dot(snow,20,12);
        glint(24,6,snow,0xffdb8e);
        glint(5,22,snow,0xffdae2);
        dot(0xffedc2,27,10);
    }

    function potion({ oval, rect, line, dot }) {
        oval(ink,15.5,19.5,11.5);
        rect(ink,10,5,12,9);
        oval(glass[2],15.5,19.5,10.1);
        oval(glass[4],15,19,9.5);
        rect(glass[3],11,7,10,7);
        rect(glass[5],12,8,2,5);
        rect(glass[2],18,8,2,5);
        oval(ruby[1],15.5,21,9.1,7.8);
        oval(ruby[3],15,20,8.5,6.6);
        oval(ruby[4],15,17.5,7.9,2.2);
        line(ruby[5],8,17,11,16,15,17,19,16,22,16);
        line(ruby[2],11,25,15,26,19,25,21,23);
        line(glass[5],8,15,7,18,7,21,9,24);
        line(snow,9,16,8,18,8,20);
        line(glass[3],23,23,21,26,18,27);
        line(ruby[5],21,21,22,19);
        rect(ruby[5],12,21,2,2);
        dot(snow,12,21);
        dot(ruby[5],16,19);
        rect(ink,11,1,10,6);
        rect(wood[3],12,2,8,4);
        rect(wood[5],12,2,7);
        rect(wood[4],13,3,2,3);
        dot(wood[1],17,4);
        rect(ink,9,6,14,4);
        rect(gold[3],10,7,12,2);
        rect(gold[5],11,7,8);
        rect(snow,12,7,2);
        rect(gold[1],18,8,3);
    }

    function sword({ face, line, rect, oval, dot, glint }) {
        face(ink, 6,17,22,2,30,1,29,9,14,25);
        face(silver[2], 8,17,23,3,29,2,28,8,14,23);
        face(silver[4], 9,16,23,3,29,2,13,19);
        face(silver[5], 10,16,23,3,28,3,12,17);
        line(snow,10,16,23,3,28,3);
        line(silver[3],14,21,27,8,28,5);
        line(silver[5],15,20,27,8);
        line(sea[2],13,18,18,13);
        line(sea[4],12,18,17,13);
        face(ink,1,26,9,18,13,22,5,30);
        face(0x53334c,3,26,9,20,11,22,5,28);
        line(0xb77269,4,25,8,21);
        for (let i=0; i<3; i++) line(0x201e36,5+i*2,24-i*2,7+i*2,26-i*2);
        face(ink,3,11,8,12,20,24,21,29,16,27,5,16);
        face(gold[2],5,13,8,13,19,24,19,27,16,26,6,16);
        line(gold[5],5,13,7,13,18,24,19,26);
        line(gold[4],7,15,17,25);
        for (const [x,y,r] of [[11,20,4.5],[3.5,27.5,3.4]]) {
            oval(ink,x,y,r);
            oval(gold[3],x,y,r-1);
            oval(gold[5],x-.5,y-.5,r-1.6);
        }
        oval(sea[1],11,20,2.5);
        rect(sea[3],10,19,3,2);
        dot(snow,10,19);
        dot(sea[4],11,20);
        rect(snow,2,26,2);
        glint(22,5,snow,silver[5]);
    }

    function bow({ line, face, dot, rect }) {
        line(ink,3,3,4,27,28,28);
        line(0xffe0a4,4,4,5,26,27,27);
        line(ink,5,5,6,25,26,26);
        // Two recurved limbs mirrored across the diagonal.
        for (const mirror of [false,true]) {
            const points = a => a.map((v,i) => mirror ? 31-a[i^1] : v);
            const facet = (c,...a) => face(c,...points(a));
            const stroke = (c,...a) => line(c,...points(a));
            facet(ink,1,1,3,1,7,3,14,3,22,7,23,12,12,9,4,7,1,3);
            facet(wood[2],3,3,7,4,14,4,21,8,21,11,12,8,5,6);
            stroke(wood[5],4,4,8,5,14,5,20,8);
            stroke(wood[4],9,6,13,6,20,9);
            stroke(gold[1],14,4,12,8);
            stroke(gold[5],15,5,13,8);
            stroke(gold[3],16,5,14,8);
            stroke(gold[4],2,2,5,6);
            stroke(gold[6],4,4,5,5);
        }
        face(ink,16,9,20,6,25,11,22,15);
        line(gold[3],18,9,22,13);
        line(0x9e5460,19,8,23,12);
        line(gold[5],17,9,20,7);
        line(gold[4],22,14,24,11);
        face(ink,3,27,25,5,27,7,5,29);
        line(wood[2],4,27,26,5);
        line(gold[5],4,28,26,6);
        face(ink,20,5,30,1,27,11,24,8);
        face(silver[3],22,5,28,3,26,9,25,7);
        line(snow,22,5,28,3);
        line(silver[5],24,6,28,3);
        face(ink,1,25,9,20,7,26,2,30);
        face(ink,3,30,7,24,12,23,7,30);
        line(sea[4],2,26,7,22,6,25);
        line(sea[2],5,29,9,25,7,29);
        line(gold[4],2,29,9,22);
        rect(gold[5],9,20,2);
        dot(snow,11,21);
    }

    function chest({ rect, line, dot }, open) {
        // The front occupies the same cells with the lid up or down.
        rect(ink,2,13,28,16);
        rect(wood[1],3,14,26,14);
        rect(wood[2],4,18,24,9);
        for (const y of [19,23]) {
            rect(wood[4],4,y,23);
            rect(wood[3],4,y+1,23,2);
            rect(wood[1],4,y+3,23);
            rect(wood[2],10,y+2,4);
            rect(wood[2],18,y+1,3);
        }
        rect(ink,2,27,7,3);
        rect(ink,23,27,7,3);
        rect(wood[2],3,27,4,2);
        rect(wood[2],24,27,4,2);
        const top = open ? 1 : 6;
        rect(ink,1,top+3,30,15-top);
        rect(ink,2,top+1,28,3);
        rect(ink,4,top,24,2);
        rect(wood[1],2,top+3,28,14-top);
        rect(wood[4],3,top+2,26,4);
        rect(wood[5],4,top+1,24);
        if (open) {
            rect(ink,4,4,24,9);
            rect(wood[1],5,5,22,6);
            rect(wood[2],6,6,20,4);
            rect(wood[1],6,8,20);
            rect(wood[4],3,12,26);
            rect(ink,3,13,26,4);
            rect(0x361b29,5,14,22,2);
            rect(0x1b1120,7,14,18);
            rect(wood[3],3,16,26);
        } else {
            rect(wood[6],5,8,17);
            rect(wood[3],3,11,26,3);
            rect(wood[2],3,13,26);
            rect(wood[4],3,14,26);
            rect(wood[5],10,9,8);
            rect(wood[2],16,12,5);
            rect(wood[1],10,11,4);
            rect(wood[3],3,15,26);
        }
        for (const x of [4,23]) {
            const rail = (y,h) => {
                rect(ink,x-1,y,6,h);
                rect(gold[2],x,y,4,h-1);
                rect(gold[4],x,y,3,h-2);
                rect(gold[5],x,y,1,h-2);
                rect(gold[6],x,y+1,3);
                dot(gold[1],x+1,y+3);
                dot(gold[5],x+1,y+4);
            };
            rail(19,9);
            if (open) rail(2,10);
            else rail(7,10);
            rect(gold[3],x,25,4);
            dot(gold[1],x+1,24);
        }
        rect(ink,2,17,28,2);
        rect(gold[3],3,17,26);
        rect(gold[5],4,17,9);
        rect(ink,12,15,8,8);
        rect(gold[2],13,16,6,6);
        rect(gold[4],13,16,5,5);
        rect(gold[5],13,16,6);
        rect(gold[6],13,17,1,3);
        if (open) rect(gold[1],15,18,2,2);
        else {
            rect(ink,15,17,2,4);
            rect(ink,14,18,4);
        }
        line(gold[5],17,20,18,19);
    }

    const icons = {
        heart, sword, bow, compass, pearl, potion,
        ring0: b => ring(b,0), ring1: b => ring(b,1), ring2: b => ring(b,2),
        chest: b => chest(b,false), open: b => chest(b,true)
    };
    function sprite(id, muted) {
        const key = muted ? '-' + id : id;
        if (cache.has(key)) return cache.get(key);
        const n = id === 'heart' ? 24 : 32;
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = n;
        const ctx = canvas.getContext('2d'), frame = ctx.createImageData(n,n);
        const b = brush(n), data = frame.data;
        icons[id](b);
        b.pixels.forEach((c,i) => {
            if (!c) return;
            const r = c >> 16, g = (c >> 8) & 255, blue = c & 255;
            if (muted) {
                const luma = 9 + (r * .26 + g * .63 + blue * .11) * .28;
                data.set([luma, luma+5, luma+12, 255], i*4);
            } else data.set([r,g,blue,255], i*4);
        });
        ctx.putImageData(frame,0,0);
        cache.set(key,canvas);
        return canvas;
    }

    window.relic = function (ctx, id, x, y, size, muted = false) {
        if (!(size > 0) || !Object.prototype.hasOwnProperty.call(icons,id)) return;
        const picture = sprite(id,muted);
        const smooth = ctx.imageSmoothingEnabled;
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(picture, x - size/2, y - size/2, size, size);
        ctx.imageSmoothingEnabled = smooth;
    };
})();
