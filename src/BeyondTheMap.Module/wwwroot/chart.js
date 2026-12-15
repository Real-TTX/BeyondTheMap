// Jules' field atlas. A chart contains only places actually seen on this side.
(() => {
    'use strict';
    const W = 960, H = 500, tau = 2 * Math.PI;
    const { cos, sin, floor } = Math;
    const names = {
        village: 'Mühlendorf', well: 'Brunnentiefe', mill: 'Räderwerk',
        forest: 'Sternenhain', boss: 'Atlas der Leere'
    };
    const sheets = new Map();
    function canvas() {
        const c = document.createElement('canvas');
        c.width = W;
        c.height = H;
        return c;
    }

    // Fixed grain, tide marks and creases, stable when the player moves.
    function parchment() {
        let n = 82;
        const random = () => (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296;
        const paper = canvas(), c = paper.getContext('2d');
        const image = c.createImageData(W, H);
        const grids = [5, 18, 59, 144].map(size => {
            const w = Math.ceil(W / size) + 1;
            const a = Float32Array.from({ length: w * (Math.ceil(H / size) + 1) }, () => random() - .5);
            return (x, y) => {
                const u = x / size, v = y / size, i = floor(u) + w * floor(v);
                const dx = u % 1, dy = v % 1;
                return (1 - dy) * (a[i] * (1 - dx) + dx * a[i+1]) +
                    dy * (a[i+w] * (1 - dx) + dx * a[i+w+1]);
            };
        });
        for (let y = 0, i = 0; y < H; y++) {
            for (let x = 0; x < W; x++, i += 4) {
                const rough = grids[0](x,y) * 13 + grids[1](x,y) * 22;
                const edge = Math.min(x, W - x, y, H - y);
                const wear = 99 * Math.exp(-Math.max(0, edge + rough * .45) / 12);
                const grain = 12 + wear + rough + grids[2](x,y) * 22 + grids[3](x,y) * 24 + 17 * (random() - .5);
                image.data[i] = 255 - grain * .78;
                image.data[i+1] = 255 - grain;
                image.data[i+2] = 252 - grain * 1.17;
                image.data[i+3] = 255;
            }
        }
        c.putImageData(image, 0, 0);
        for (let i = 0; i < 1450; i++) {
            c.fillStyle = 'rgba(95,54,30,' + (.02 + random() * .11) + ')';
            const x = random() * W, y = random() * H;
            c.beginPath();
            c.ellipse(x,y,random() ** 5 * 4 + .25,random() + .2,random() * tau,0,tau);
            c.fill();
        }
        for (const x of [236, 480, 726]) {
            const g = c.createLinearGradient(x-9,0,x+8,0);
            g.addColorStop(0,'#ffffff00');
            g.addColorStop(.46,'#8555372a');
            g.addColorStop(.55,'#ffffff09');
            g.addColorStop(1,'#ffffff00');
            c.fillStyle = g;
            c.fillRect(x-9,0,17,H);
        }
        return paper;
    }

    function positions(echo) {
        return echo ? {
            village:[462,191], well:[191,307], mill:[721,158], forest:[435,366], boss:[676,378]
        } : {
            village:[450,191], well:[200,282], mill:[730,166], forest:[456,365], boss:[675,376]
        };
    }

    let texture;
    function paint(c, echo, seen) {
        const ink = echo ? '#422a47' : '#55331f', sepia = echo ? '#7a5768' : '#80502a';
        const leaf = echo ? '#80779c' : '#788459', leafLight = echo ? '#c1a8bc' : '#b4b077';
        const roof = echo ? '#685074' : '#bd5d37', clay = echo ? '#9980a4' : '#ca8858';
        const sea = echo ? '#647695' : '#4b827c', foam = echo ? '#b7ccd2' : '#b4d7ba';
        const paper = echo ? '#ebd4b8' : '#f2d394', pearl = echo ? '#fff1cf' : '#fff3bd';
        const route = echo ? '#6d325c' : '#9d3e2d';
        const places = positions(echo);

        c.lineCap = c.lineJoin = 'round';
        function group(x, y, scale, callback) {
            c.save();
            c.translate(x,y);
            c.scale(scale,scale);
            callback();
            c.restore();
        }
        function path(d, fill, stroke = ink, width = 1.4) {
            const p = typeof d === 'string' ? new Path2D(d) : d;
            if (fill) { c.fillStyle = fill; c.fill(p); }
            if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.stroke(p); }
        }
        function line(d, col = ink, width = 1) { path(d, null, col, width); }
        function oval(x,y,w,h,fill,stroke = ink,width = 1) {
            const p = new Path2D();
            p.ellipse(x,y,w,h,0,0,tau);
            path(p,fill,stroke,width);
        }
        function text(s, x, y, size, color, halo, font = 'bold') {
            c.font = font + ' ' + size + 'px Georgia, serif';
            c.textAlign = 'center';
            c.textBaseline = 'middle';
            if (halo) {
                c.lineWidth = 5;
                c.strokeStyle = halo;
                c.strokeText(s,x,y);
            }
            c.fillStyle = color;
            c.fillText(s,x,y);
        }
        function star(x,y,r,fill = pearl) {
            group(x,y,r/10,() => path('M0 -12L2 -2 9 0 2 2 0 12 -2 2 -9 0 -2 -2Z',fill,ink,1.3));
        }
        function rose(x,y,r) {
            group(x,y,r/50,() => {
                oval(0,0,42,42,pearl,ink,1.6);
                oval(0,0,39,39,null,sepia);
                oval(0,0,31,31,paper,sepia);
                oval(0,0,29,29,null,sepia,.8);
                for (let i=0; i<48; i++) {
                    line(i%3 ? 'M0 -39V-36' : 'M0 -39V-31',sepia,.85);
                    c.rotate(tau / 48);
                }
                for (let i=0; i<8; i++) {
                    c.rotate(tau/8);
                    const h = i % 2 ? 52 : 34;
                    path('M0 '+(-h)+'L7 0H-7Z',pearl,ink,1.3);
                    path('M0 '+(-h)+'L7 0H0Z',i===7 ? route : i%2 ? ink : sea,null);
                }
                oval(0,0,7,7,clay,ink,1.5);
                oval(0,0,4,4,pearl,sepia);
                text('N',0,-64,17,ink);
                text('W',-63,1,16,ink);
                text('O',63,1,16,ink);
                text('S',0,63,16,ink);
            });
        }
        function frame() {
            for (const [d,width] of [[11,2],[15,.7],[20,1.3]]) {
                c.strokeStyle = sepia;
                c.lineWidth = width;
                c.strokeRect(d,d,W-2*d,H-2*d);
            }
            for (let i=0; i<4; i++) {
                group(i%2 ? W-20 : 20, i>1 ? H-20 : 20, 1, () => {
                    c.scale(i%2 ? -1 : 1, i>1 ? -1 : 1);
                    path('M-8 -8H34L23 0 34 8H8V34L0 23 -8 34Z',paper,sepia,1);
                    path('M0 -7L9 0 0 9 -7 0Z',route,ink,1);
                    line('M8 0H62M0 8V62M14 4Q45 18 48 4 M4 14Q18 45 4 48',sepia);
                    oval(0,0,2,2,pearl,ink);
                });
            }
        }

        // Every lobe belongs to one named area. Unseen rooms contribute no
        // geometry, route, decoration, border or label to the active sheet.
        const coasts = [];
        function coast(room,offsetX,offsetY,rx,ry,seed) {
            if (!seen.has(room)) return;
            const [x,y] = places[room], p = new Path2D();
            const t = seed + (echo ? 3.2 : 0);
            for (let i = 0; i < 192; i++) {
                const a = tau*i/192;
                const k = 1 + .057*sin(5*a+t) + .043*cos(8*a-t) + .026*sin(18*a+t) +
                    .019*cos(33*a+4*t) + .009*sin(73*a-t);
                const X = x + offsetX + rx*k*cos(a), Y = y + offsetY + ry*k*sin(a);
                if (i===0) p.moveTo(X,Y);
                else p.lineTo(X,Y);
            }
            p.closePath();
            coasts.push(p);
        }
        coast('village',0,-1,205,126,1);
        coast('village',-95,-27,95,84,7);
        coast('village',49,24,112,92,5);
        coast('well',12,-3,122,98,8);
        coast('well',92,-30,81,69,4);
        coast('mill',-18,-1,124,96,7);
        coast('mill',-92,21,76,58,8);
        coast('forest',-10,-7,112,89,6);
        coast('forest',-8,-61,86,59,5);
        coast('boss',0,-2,92,72,3);
        const light = c.createRadialGradient(469,220,35,485,247,549);
        light.addColorStop(0,pearl);
        light.addColorStop(.69,paper);
        light.addColorStop(1,echo ? '#d8b398' : '#d8a464');
        c.fillStyle = light;
        c.fillRect(0,0,W,H);
        c.save();
        c.beginPath();
        c.rect(21,21,W-42,H-42);
        c.clip();
        c.globalAlpha = .12;
        for (let i = 0;i < 16;i++) {
            const a = tau*i/16;
            line('M862 391l'+(1200*cos(a))+' '+(1200*sin(a)),sepia,.8);
        }
        for (let x=40;x<W;x+=80) line('M'+x+' 0V500',sepia,.7);
        for (let y=50;y<H;y+=80) line('M0 '+y+'H960',sepia,.7);
        c.globalAlpha = 1;
        for (const [col,width] of [[sea+'0a',125],[sea+'12',74],[sea+'17',44],[sea+'1f',24],
            [sea+'a5',14],[pearl,12],[sea,9],[foam,7],[ink,3.8]]) {
            for (const p of coasts) line(p,col,width);
        }
        // Tidal ripples. Land is painted over these strokes.
        let seed = 775;
        function rand() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
        for (let i = 0; i < 128; i++) {
            const x = 47 + rand()*840, y = 43 + rand()*420;
            if (!coasts.length || (x<258 && y<117) || (x>775 && y>314)) continue;
            group(x,y,.5 + rand()*.78, () => {
                c.globalAlpha = .2 + rand()*.34;
                line('M-10 1 Q-6 2 -3 -1 Q0 2 4 -1 Q7 2 10 1',sea,1.2);
                if (rand()<.4) line('M-4 5 Q0 7 3 4 Q6 7 10 5',sea,1);
            });
        }
        const land = c.createLinearGradient(0,66,0,450);
        land.addColorStop(0,echo ? '#ddc3c4' : '#dad496');
        land.addColorStop(.44,pearl);
        land.addColorStop(1,echo ? '#c7b5b6' : '#e5c27f');
        const mainland = new Path2D();
        for (const p of coasts) {
            path(p,land,null);
            mainland.addPath(p);
        }
        c.clip(mainland);
        // Washes of grass, low ridges, and broken pen hatching in the margins.
        for (let i=0; i<880; i++) {
            const x=rand()*W, y=rand()*H;
            group(x,y,.56 + rand()*.59, () => {
                if (i%7===0) {
                    c.globalAlpha = .075;
                    oval(0,0,20+rand()*30,10+rand()*10,leaf,null);
                }
                c.globalAlpha = .23 + rand()*.22;
                if (i%3===0) line('M-3 -1L-1 1M1 0L1 -3M3 0L5 -2',leaf,1.35);
                else if (i%5===0) line('M-9 0Q-3 -5 3 -2T13 -4',sepia,.9);
                else line('M0 0h3m2 2h2',leaf,.93);
            });
        }
        c.restore();

        function fir(x,y,k=1) {
            group(x,y,k,() => {
                oval(1,1,7,1.4,sepia+'50',null);
                line('M0 0V-8',ink,2.1);
                path('M0 -23L6 -13 3 -14 8 -8 5 -9 9 -3Q0 0 -9 -3L-5 -9 -8 -8 -3 -14 -6 -13Z',
                    leafLight,ink,1.2);
                path('M0 -22L5 -13 2 -15 7 -8 4 -9 8 -3 0 -2 -1 -5 3 -4 0 -10 2 -9Z',leaf,null);
                line('M-6 -4L-3 -5M-4 -9L-1 -11',sepia,.9);
            });
        }
        function wood(x,y,count,k=1) {
            for (let i=0;i<count;i++) fir(x+(i-count/2)*14*k,y + sin(4*i)*4,k*(.8 + .25*cos(3*i)));
            for (let i=0;i<count-1;i++) fir(x+(i-count/2+.5)*14*k,y+10+k*sin(i*3),k*(1+.2*sin(i)));
        }
        function crag(x,y,k) {
            group(x,y,k,() => {
                path('M-31 0L-21 -10 -16 -12 -10 -22 -7 -23 0 -34 9 -18 13 -16 17 -8 28 1',
                    paper,ink,1.4);
                path('M0 -34L9 -18 13 -16 17 -8 28 1 11 -2 6 -6 0 -4 3 -11 -4 -10 1 -19 -3 -21Z',clay,null);
                path('M0 -34L9 -18 5 -20 2 -16 -2 -21 -7 -19Z',pearl,ink,.9);
                line('M-18 -6L-11 -13M-10 -9L-5 -17M4 -9L8 -13M5 -6L10 -12M8 -5L12 -10M13 -3L15 -7M-32 2Q-22 -1 -14 1M9 2L22 4',sepia,.9);
            });
        }
        function house(x,y,k,broken=echo) {
            group(x,y,k,() => {
                path('M-18 0L-18 -17 -7 -30 16 -22 16 -2 -3 2Z',pearl);
                path('M-3 -15L16 -19V-1L-3 2Z',clay);
                if (broken) {
                    path('M-21 -15L-9 -32 0 -31 -3 -25 6 -24 6 -29 14 -28 18 -15 -3 -14 -10 -26 -17 -15Z',roof);
                    line('M-7 -26L-5 -18 -1 -20 -3 -14M10 -12L7 -7 10 -3 7 0');
                } else {
                    path('M5 -24V-34H10V-23Z',paper);
                    path('M-21 -15L-9 -32 12 -30 20 -15 -2 -14 -10 -27 -17 -15Z',roof);
                    line('M-7 -29L11 -27M-4 -24L13 -23M-1 -20L16 -19',pearl,.8);
                }
                line('M-17 -12L-4 -11M0 -10L15 -12M-15 -1V-11M-4 0V-13',sepia,1);
                path('M-13 0V-6Q-10 -10 -8 -6V1Z',ink);
                oval(-10,-16,1.8,2.2,ink);
                line('M2 -8V-5M9 -9V-6',ink,2.4);
                if (broken) line('M11 -16Q17 -7 12 -3T22 0 M2 -18Q-1 -11 4 -4',leaf,2.3);
            });
        }

        function village() {
            crag(-65,-42,.88);
            crag(-103,-34,1.05);
            crag(-136,-27,.73);
            wood(-132,8,5,1.05);
            wood(108,-38,4,1.05);
            wood(142,12,4,.86);
            wood(-122,56,4,.86);
            wood(130,57,3,.75);
            const stream = echo ? 'M34 -94Q74 -68 65 -52T78 -15Q112 27 88 47T86 84' :
                'M56 -88Q34 -72 67 -49T81 3Q64 19 96 39T74 88';
            line(stream,sea,12);
            line(stream,foam,9);
            line(stream,sea,1);
            group(echo ? 34 : 56,echo ? -94 : -88,1, () => {
                crag(-8,0,.59);
                crag(10,3,.39);
                path('M-6 7Q-8 3 -15 4Q-4 -5 15 0Q11 4 2 6',foam,sea,1.4);
            });
            group(echo ? 86 : 74,echo ? 84 : 88,1, () => {
                path('M-21 -4Q-11 -7 -8 -4T5 -6Q21 -7 17 1Q13 7 3 6T-7 9Q-19 10 -21 4L-27 2Z',foam,sea,1.6);
                line('M-19 1H-7M-2 2H7M-13 5H-8',sea,1);
                line('M-3 -2H9M-14 3H-5',pearl,1);
            });
            group(82,6,.86,() => {
                c.rotate(-.08);
                path('M-17 -7H17V6H-17Z',clay);
                for(let x=-13;x<=13;x+=5) line('M'+x+' -6v11',sepia,1.1);
                line('M-17 -11V-4H17V-11M-17 1V9H17V1',ink,2);
            });
            oval(0,7,74,9,sepia+'2d',null);
            house(-31,-5,.93);
            house(34,-5,.92);
            path('M-12 -6V-39H11V-6Z',paper);
            path('M3 -6V-39H11V-6Z',clay);
            path(echo?'M-15 -37L-9 -48 -4 -45 1 -55 3 -50 9 -49 15 -37Z':'M-15 -37L0 -61 15 -37Z',roof,ink,1.8);
            line('M-10 -34H10M-10 -16H10M0 -60V-69',ink,1.7);
            path('M1 -69Q9 -72 16 -67L2 -64Z',route);
            oval(-2,-25,6,6,pearl,ink,1.25);
            line('M-2 -29V-25L1 -23');
            house(-13,10,.88);
            house(16,10,.76);
            house(52,10,.65);
            house(-55,9,.69);
            fir(-74,7,.9);
            fir(69,12,.97);
            if (echo) { star(17,-49,7,foam); star(-25,-52,5,foam); }
        }
        function well() {
            crag(-33,-17,1.02);
            crag(18,-22,.91);
            crag(48,-11,.86);
            wood(-58,2,3,.93);
            wood(67,9,3,.87);
            oval(0,9,39,6,sepia+'44',null);
            path('M-29 -11V4C-27 17 26 17 29 4V-11Z',clay);
            path('M-29 -11V4Q-23 11 -10 11L-12 -9Z',paper,null);
            line('M-29 -2C-16 7 17 7 29 -2M-19 -8V1M-7 -8V4M7 -8V4M19 -8V0M-25 0V7M-14 3V10M0 4V12M15 3V10M24 0V7');
            oval(0,-11,32,10,paper,ink,1.7);
            oval(0,-11,24,6,ink,sepia,1);
            path('M-16 -8Q-4 -12 15 -8Q0 -4 -16 -8Z',sea,null);
            line('M-22 -10V-40L-1 -53 22 -40V-11',ink,4);
            line('M-22 -10V-40L-1 -53 22 -40V-11',clay,1.7);
            if(!echo) path('M-32 -36L-7 -55 10 -55 32 -36 9 -35 -6 -49 -23 -35Z',roof);
            line('M-26 -26H27M28 -27V-19H31',ink,2.5);
            line('M0 -27V-8');
            if(echo) star(1,-19,8,foam);
        }
        function mill() {
            crag(-41,-32,.85);
            wood(-64,4,3);
            wood(63,-21,3,.84);
            line('M-49 14Q-39 9 -24 14T5 14T32 14T61 14M-39 19Q-20 21 -10 18M12 19H46',sea,2);
            house(-10,6,1.58);
            group(18,-9,1,() => {
                oval(0,0,24,24,null,ink,5);
                oval(0,0,24,24,null,clay,2.8);
                for (let i=0;i<12;i++) {
                    if (!echo || i!==4) {
                        line('M0 0V-24',ink,2.1);
                        line('M-2 -27H2',ink,3.8);
                    }
                    c.rotate(tau/12);
                }
                oval(0,0,5,5,paper,ink,2);
                oval(0,0,2,2,ink);
            });
        }
        function forest() {
            wood(-58,-12,4,.96);
            wood(62,-15,4,1.1);
            wood(-31,5,4,1.2);
            wood(43,7,4,1);
            path('M-25 7Q-8 2 -10 -15L-22 -27 -9 -24 -2 -17 -1 -34 6 -32 5 -19 20 -32 22 -27 8 -10Q7 0 25 8L10 6 2 11 -7 6Z',clay);
            for (const [x,y,r] of [[-17,-31,17],[16,-32,19],[-5,-48,20],[-4,-30,17]]) {
                oval(x,y,r,r*.79,leafLight,ink,1.5);
                line('M'+(x-r+4)+' '+(y+3)+'q7 13 22 3',leaf,3.5);
            }
            star(0,-42,15,pearl);
            star(-29,-54,5);
            star(30,-58,7);
            star(39,-38,4);
        }
        function temple() {
            crag(-39,-5,.9);
            crag(36,-9,.92);
            path('M-32 5H32V12H-32Z',clay);
            path('M-26 -26H26V5H-26Z',paper);
            path('M-9 5V-10C-9 -24 9 -24 9 -10V5Z',ink);
            for (const x of [-23,-14,14,23]) {
                line('M'+x+' -24V3',ink,5);
                line('M'+x+' -24V3',pearl,2.5);
            }
            path('M-32 -25L0 -47 32 -25V-22H-32Z',roof);
            line('M-21 -27L0 -42 21 -27Z',pearl,1);
            star(0,-33,6);
            star(0,-7,4,foam);
            line('M-37 14H37M-42 17H42',ink,1.8);
        }

        function road(a,b,bend) {
            if (!seen.has(a) || !seen.has(b)) return;
            const [x,y] = places[a], [u,v] = places[b], p = new Path2D();
            p.moveTo(x,y);
            p.bezierCurveTo(x + bend[0], y + bend[1], u + bend[2], v + bend[3], u,v);
            c.save();
            line(p,pearl,4.7);
            c.setLineDash([5,5]);
            line(p,route,2.1);
            c.restore();
        }
        road('village','mill',[95,40,-81,-27]);
        road('village','well',[-126,-27,126,5]);
        road('village','forest',[-100,95,88,-69]);
        road('forest','boss',[114,-32,-86,36]);

        for (const [id,icon] of Object.entries({village,well,mill,forest,boss:temple})) {
            if (!seen.has(id)) continue;
            const [x,y] = places[id];
            group(x,y,1,icon);
            const small = id === 'boss';
            text(names[id],x,y+(small ? 35 : 39),id === 'village' ? 25 : small ? 18 : 21,ink,pearl);
        }

        // Cartouche and compass remain visible even on an empty sheet.
        group(145,75,1,() => {
            path('M-86 -7L-112 -8 -104 6 -113 20 -79 20 -79 10 79 10 79 20 113 20 104 6 112 -8 86 -7Z',clay,ink,1.3);
            path('M-90 -19Q0 -32 90 -19L87 14Q0 3 -87 14Z',pearl,ink,1.8);
            line('M-85 -15Q0 -26 85 -15M-83 9Q0 -1 83 9',sepia,.9);
            text(echo ? 'Echowelt' : 'Vorderwelt',0,-6,23,ink,null,'bold italic');
            line('M-58 24H-12M12 24H58',sepia,1);
            star(0,24,7,route);
        });
        rose(862,391,54);
        frame();
        c.save();
        c.globalCompositeOperation = 'multiply';
        texture ||= parchment();
        c.drawImage(texture,0,0);
        c.restore();
    }

    function draw(ctx, state) {
        const echo = !!state.echo, suffix = echo ? '-e' : '';
        const known = new Set(state.visited || []);
        const seen = new Set(Object.keys(names).filter(id => known.has(id + suffix)));
        const key = Number(echo) + ':' + [...seen].join(',');
        let sheet = sheets.get(key);
        if (!sheet) {
            sheet = canvas();
            paint(sheet.getContext('2d'), echo, seen);
            if (sheets.size >= 4) sheets.delete(sheets.keys().next().value);
            sheets.set(key, sheet);
        }
        ctx.save();
        ctx.drawImage(sheet,0,0);
        if (seen.has(state.room)) {
            const [x,y] = positions(echo)[state.room];
            ctx.translate(x,y - (state.room === 'village' ? 91 : 80));
            ctx.lineJoin = 'round';
            const pin = new Path2D('M-54 -18H54Q66 -18 66 -6V-1Q66 11 54 11H9L0 23 -9 11H-54Q-66 11 -66 -1V-6Q-66 -18 -54 -18Z');
            ctx.shadowColor = '#3b211987';
            ctx.shadowBlur = 5;
            ctx.shadowOffsetY = 3;
            ctx.fillStyle = '#9b2128';
            ctx.fill(pin);
            ctx.shadowColor = 'transparent';
            ctx.strokeStyle = '#fff6c4';
            ctx.lineWidth = 2.3;
            ctx.stroke(pin);
            ctx.fillStyle = '#fff6c4';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.font = 'bold 17px Georgia, serif';
            ctx.fillText('Hier bin ich',0,-2);
        }
        ctx.restore();
    }

    window.ChartAtlas = Object.freeze({ draw });
})();
