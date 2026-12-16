'use strict';
// Mühlendorf · Wildlife and wind. Positions are in 1280 × 720 world coordinates.
const Atmosphere = (() => {
    const { sin, cos, floor, round, PI } = Math;
    const clamp = x => Math.max(0, Math.min(1, x));
    const ease = x => x * x * (3 - 2 * x);
    const pulse = (x, duration) => x < duration ? sin(PI * x / duration) : 0;
    const wind = (x, t) => {
        const u = t - x / 340;
        return (.54 + .46 * sin(u * 1.15)) * (.67 + .33 * sin(u * 3.2)) + .12 * sin(u * 5);
    };
    const sheet = new Map();

    // Small indexed drawings. Store the finished cels, including mirrored ones,
    // so the only work per creature on the stage is one nearest-neighbour blit.
    function cel(c, key, palette, x, y, w, h, size, face, paint) {
        const id = key * 2 + (face > 0 ? 1 : 0);
        let pic = sheet.get(id);
        if (!pic) {
            pic = document.createElement('canvas');
            pic.width = w;
            pic.height = h;
            const pen = pic.getContext('2d');
            if (face < 0) { pen.translate(w,0); pen.scale(-1,1); }
            const stamp = (ox, oy, rows) => {
                for (let j = 0; j < rows.length; j++) {
                    const row = rows[j];
                    for (let i = 0; i < row.length; i++) {
                        if (row[i] === '.') continue;
                        pen.fillStyle = palette[row[i]];
                        pen.fillRect(ox + i, oy + j, 1, 1);
                    }
                }
            };
            paint(stamp);
            sheet.set(id, pic);
        }
        const sw = round(w * size), sh = round(h * size);
        c.drawImage(pic, round(x - sw / 2), round(y - sh), sw, sh);
    }

    function shadow(c, x, y, r, a) {
        if (a <= 0) return;
        c.fillStyle = 'rgba(32,16,40,' + a + ')';
        c.beginPath();
        c.ellipse(x,y,r,r * .3,0,0,PI*2);
        c.fill();
    }

    const gull = {
        k:'#372632', b:'#656278', s:'#9a9aac', f:'#c6d1d1', w:'#fbf7e6',
        h:'#fffdf7', g:'#ed8e37', y:'#ffe37a', i:'#130e1c'
    };
    const finch = {
        k:'#311922', b:'#664034', s:'#a06039', f:'#d89b53', w:'#f8d69c',
        h:'#fff2bf', g:'#d4782d', y:'#ffe495', i:'#150e16'
    };
    const birdHead = [
        '..kkkk..',
        '.khhhwk.',
        'khwwwwk.',
        'kwwiwwkkk',
        'kwwwwwgyyk',
        '.fwwwwkgk',
        '.sfwwk.k'
    ];
    const folded = [
        '....kkkkkk.....',
        '...kfffffskk...',
        'k.kssffwwffwk..',
        'kkbbssffwwwwwk.',
        'kbbkbbsffwwwwk.',
        '.kkfssbbfwwwfk.',
        '..kkkfffffffk..',
        '.....kkssssk...',
        '.......kkkk....'
    ];
    const wings = [
        [
            'kkk..........',
            '.kbkk........',
            '.kbbskk......',
            '..kbsssk.....',
            '..kkssffk....',
            '...kbsfffk...',
            '....ksffwwk..',
            '.....kffwwk..',
            '.....ksswwwk.',
            '......ksfwfwk',
            '.......kkkffk',
            '..........kk.'
        ],
        [
            'kkkkk.........',
            '.kbbskkk......',
            '..kbbssfk.....',
            '..kkssffwkk...',
            '....kkffwwwk..',
            '......ksfwwwk.',
            '.......kkfffwk',
            '.........kkffk'
        ],
        [
            '......kkkkkk...',
            '...kkkffffwwkk.',
            'kkkbbssffwwwwfk',
            '.kkbbssffffsfkk',
            '...kkssbbkkk...',
            '.....kkkk......'
        ],
        [
            '........kkk..',
            '......kkwwkk.',
            '....kkfwwwwk.',
            '...ksfffwwk..',
            '..kbssfffk...',
            '..kbbsssk....',
            '.kbbkkbk.....',
            'kkk...k......'
        ]
    ];
    const wingCycle = [0,1,2,3,3,2,1];
    const wingOffsets = [[2,0],[1,4],[0,9],[3,10]];
    const flight = [
        '...kkkkkkkk......',
        'kkksffffwwwkkkk..',
        'kbbbsffwwwwwwwwk.',
        '.kkkbsfffffwwwffk',
        '...kkkkssssfffkk.',
        '.......kkkkkkk...'
    ];
    function bird(c,b,t) {
        const s = b.small ? 1.19 : 1.48;
        const palette = b.small ? finch : gull;
        const clock = t + b.seed;
        const flightTime = b.q > 0 && b.q < 1;
        const phase = clock % 4.93;
        const face = flightTime ? Math.sign((b.tx - b.x) * (b.leaving ? 1 : -1)) :
            (phase < 1.6 ? b.face : -b.face);
        const mid = b.q * (1 - b.q) * 4;
        const hop = b.q === 0 && !b.perch ? pulse(phase, .29) + (phase >= 1.6 ? pulse(phase - 1.6,.29) : 0) : 0;
        const feet = b.py - mid * b.height - 4 * hop;
        if (flightTime) {
            const n = wingCycle[floor(clock * (b.small ? 46 : 32)) % 7];
            const [dx,dy] = wingOffsets[n];
            cel(c, 10 + n + (b.small ? 4 : 0), palette, b.px,feet,25,19,s,face,stamp => {
                stamp(7, n === 0 ? 1 : n === 1 ? 5 : 10, wings[n]);
                stamp(4,10,flight);
                stamp(15,8,birdHead);
                stamp(dx,dy,wings[n]);
            });
        } else {
            const peck = !b.perch && b.q === 0 &&
                ((phase > 2.45 && phase < 2.66) || (phase > 2.81 && phase < 2.99));
            const pose = peck ? 2 : phase > 3.85 && phase < 4.2 ? 1 : 0;
            cel(c, 20 + pose + (b.small ? 3 : 0),palette,b.px,feet,22,17,s,face,stamp => {
                stamp(7,13,['kg..kg','kg..kg','kgg.kgg','kkk.kkk']);
                stamp(1,5,folded);
                if (b.small) stamp(7,8,['bbss','ksb.','kk..']);
                if (peck) {
                    stamp(11,8,['.kkkk..','kwwwwk.','khwwwwk','kwiiwwk','.kswwgk','..kkgyk','....kgk','.....k.']);
                } else {
                    stamp(10,pose,birdHead);
                    if (b.small) stamp(10,pose+1,['.kfffs','kssbbs','kbkibf','kwwwf.']);
                }
            });
        }
    }

    // Birds retreat to a safe perch. The wider return radius prevents an
    // endless takeoff/landing loop while the player stands close to home.
    function flock() {
        return [
            {x:191,y:434,tx:89,ty:559,face:-1,seed:1.9,height:105,delay:1.35,duration:1.19},
            {x:376,y:388,tx:447,ty:246,face:1,seed:4.15,height:58,delay:1.9,duration:1.04,small:true},
            {x:767,y:348,tx:1036,ty:307,face:1,seed:.3,height:87,delay:1.62,duration:1.46,perch:true}
        ].map(b => ({...b, q:0, away:0, leaving:false, px:b.x, py:b.y}));
    }
    function update(b,p,dt,t) {
        const distance = Math.hypot(p.x-b.x,p.y-b.y);
        if (distance < (b.perch ? 99 : 81) + (p.attack > 0 ? 43 : 0)) {
            b.leaving = true;
            b.away = 0;
        } else if (b.q === 1) {
            b.away = distance > 131 ? b.away + dt : 0;
            if (b.away >= b.delay) b.leaving = false;
        }
        b.q = clamp(b.q + dt / b.duration * (b.leaving ? 1 : -.85));
        const f = b.q * .4 + ease(b.q)*.6;
        b.px = b.x + (b.tx-b.x)*f;
        b.py = b.y + (b.ty-b.y)*f;
        if (!b.perch && b.q === 0) {
            const k = (t + b.seed) % 4.93;
            b.px += b.face * 7 * (k < .29 ? k/.29 : k < 1.6 ? 1 : 1-clamp((k-1.6)/.29));
        }
    }

    // In the Echo World a single fox follows the old road to the missing span.
    // Its paws, mane and brush each have their own timing.
    const frost = {
        k:'#303172', d:'#4c4fa4', b:'#458dd4', v:'#a387ef', a:'#5ee4ff',
        i:'#d2fffb', w:'#fbffff', e:'#151c54', m:'#d5b2ff'
    };
    const foxBody = [
        '............kik.',
        '..........kkiwik',
        '...kkkkkkkiwwiik',
        '..kiiiiiiiaiiiwik',
        '.kiaaaaaaabiaiwik',
        'kiabbbbbbbabiawik',
        'kabbdddbbaaaaiik',
        'kabbbaaaiiwiwwk',
        '.kbaaiiiikiiik.',
        '.kbakkikk.kkk..',
        '..kk...........'
    ];
    const foxFace = [
        'kiik....kiaik..',
        'kivak..kaimk...',
        '.kibiiiiiak....',
        '.kiabaaaaiik...',
        '.kaabaiiiaaik..',
        '.kaaaaiiaeeik..',
        '..kabaibbaaiiikk',
        '.kaiaaaaaiiwiiee',
        '.kawiwiwiwiiikk.',
        'kaaiwiiwiikkk..',
        '.kawiiiikk.....',
        '..kiwkk........',
        '...kk..........'
    ];
    const tail = [
        'wwik.............',
        '.iwwiikk.........',
        '.kiiiiaikk.......',
        '..kwiiiaaik......',
        '..kiwaiiiabik....',
        '...kiwiaaaabik...',
        '....kiabbbbabik..',
        '....kiaabbbbakik.',
        '.....kiabddbbbak.',
        '......kviabdaakk.',
        '........kkviik...',
        '..........kkk....'
    ];
    const strides = [[-3,3],[0,2],[2,-1],[3,-3],[0,-2],[-2,1]];
    function fox(c,t,p) {
        const k = (t + 1.8) % 25;
        if (k >= 17) return;
        const outward = k < 8.5;
        const a = outward ? k : 17-k;
        // Pause at both ends and by the path north of the oak.
        const first = clamp((a-1.42)/2), last = clamp((a-4.9)/2.65);
        const u = .39 * ease(first) + .61 * ease(last);
        const x = 349 + 440*u, y = 384 - 36*sin(u*PI*1.25) + 10*sin(u*PI*3);
        const opacity = Math.min(clamp(a/.8),clamp((8.5-a)/.76),clamp((Math.hypot(p.x-x,p.y-y)-26)/73));
        if (opacity <= 0) return;
        const runs = (first > 0 && first < 1) || (last > 0 && last < 1);
        const frame = runs ? floor(t*17)%6 : 6 + floor(t*2.7)%4;
        const rise = runs ? [0,2,4,0,2,4][frame] : frame===7 ? 1 : 0;
        c.save();
        c.globalAlpha *= opacity;
        shadow(c,x,y,17,.24);
        const glow = c.createRadialGradient(x,y-20,1,x,y-20,46);
        glow.addColorStop(0,'#83faff82');
        glow.addColorStop(1,'#558bff00');
        c.fillStyle = glow;
        c.fillRect(x-46,y-66,92,92);
        c.globalAlpha *= .88;
        cel(c,50+frame,frost,x,y-1-rise,41,26,1.52,outward?1:-1,stamp => {
            const [rear,front] = strides[frame] || [-1,0];
            const paw = (x,step,far) => {
                for (let j=0;j<6;j++) {
                    const d = round(j * step / 5);
                    stamp(x+d,19+j,far?['kdbk']:['kaik']);
                }
                stamp(x+step,24,far?['kbabk','.kkk.']:['kiiik','.kkk.']);
            };
            paw(17,-rear,true);
            paw(24,-front,true);
            stamp(0,(runs ? [7,6,5,7,6,5] : [5,4,3,4])[frame%6],tail);
            paw(14,rear,false);
            paw(27,front,false);
            stamp(12,10,foxBody);
            const head = frame===9 ? 4 : 3;
            stamp(24,head,foxFace);
            if (frame===9) stamp(33,head+5,['.aa..','eee..']);
            stamp(24,head-2,['k.......k....','ki.....ki....']);
        });
        c.restore();
    }

    const butterfly = [
        {k:'#472637',a:'#ef6826',b:'#ffc837',w:'#fff4bb',d:'#8e2924'},
        {k:'#222347',a:'#1485bd',b:'#54ebdf',w:'#e2ffff',d:'#2c4293'},
        {k:'#5248a9',a:'#63f7ff',b:'#c2ffff',w:'#ffffff',d:'#ac92ec'}
    ];
    const moth = [
        [
            '.kk.......kk.',
            'kwwkk...kkwwk',
            'kwabk.k.kbawk',
            'kbaabkkkbaabk',
            '.kabakkkabak.',
            '..kkbkkkbkk..',
            '.kdabkkkbadk.',
            '.kwbkk.kkbwk.',
            '..kk.....kk..'
        ],
        [
            '...k.....k...',
            '..kwk...kwk..',
            '..kabkkkbak..',
            '..kbakkkabk..',
            '...kabkbak...',
            '...kkbkbkk...',
            '..kwak.kawk..',
            '...kk...kk...'
        ],
        [
            '.....k.k.....',
            '....kwkwk....',
            '....kababk...',
            '.....kbak....',
            '.....kdk.....',
            '.....kak.....',
            '.....k.k.....'
        ]
    ];
    // Each flight starts and finishes in the same flower bed.
    const flowers = [
        [148,154,53,52,1,1.5], [704,279,49,35,0,4.7],
        [500,617,48,38,1,3.8], [1092,466,56,35,0,.4]
    ];
    const bells = [[104,284,64,43,2,.75],[753,286,52,48,2,3.1],[518,592,59,46,2,5.4]];
    function wingsAt(c,t,echo) {
        for (const [x0,y0,rx,ry,color,offset] of echo ? bells : flowers) {
            const s = t*(.86+.057*offset) + offset;
            const a = (s % 8.2) / 8.2;
            const h = clamp(sin(a * PI) * 1.5 - .32);
            const x = x0 + h * rx * (.74*sin(s*1.54)+.25*sin(s*3.1+.4));
            const y = y0 - h * ry * (.7-.3*cos(s*3)) + h*4*sin(s*10);
            const frame = h < .05 ? floor(1+cos(s*4)*.68) : [0,1,2,1][floor(s*18)%4];
            cel(c,70+color*3+frame,butterfly[color],x,y,13,9,echo?1.32:1.24,1,stamp => stamp(0,0,moth[frame]));
        }
    }

    // Only the leaf tips over the illustrated canopies move. A gust travels
    // through the trees from west to east and loosens a few leaves and petals.
    const foliage = [
        {d:'#465b21',s:'#809325',m:'#b2c639',h:'#e3eb61'},
        {d:'#313f24',s:'#617529',m:'#98aa2c',h:'#bdd340'},
        {d:'#482d80',s:'#7546a8',m:'#ab64d8',h:'#df8df4'},
        {d:'#2d2864',s:'#57438b',m:'#8451be',h:'#af77db'},
        {d:'#8e293e',s:'#db4278',m:'#fb8ca5',h:'#ffedcd'},
        {d:'#7144bc',s:'#a555e6',m:'#df95fa',h:'#fce7ff'}
    ];
    const canopy = [
        [462,26,1], [511,49,0], [533,34,0], [716,58,1],[745,34,1],
        [798,48,0], [848,28,0],[871,53,0], [908,47,1],
        [373,459,1],[410,433,1],[462,465,0],[497,497,0],[345,503,1],
        [369,516,1],[428,482,1],[474,531,0],[501,541,1],
        [1102,566,1],[1147,519,0],[1194,544,0],[1236,529,0],[1180,582,1],[1249,576,1]
    ];
    const sprig = [
        '...mm....',
        '..mhhm..m',
        '.dshhm.mm',
        '..dsmssm.',
        '.smmdsd..',
        'smmhd.mms',
        '.ssm..smh',
        '..d....sm'
    ];
    const fall = [
        // release x,y · travel x,y · wind phase · hue
        [167,134,170,276,0,4], [113,206,95,183,6,4],
        [506,57,79,131,3.8,0], [765,45,43,173,5,0],
        [442,450,157,120,1.9,1], [480,509,174,144,6.8,0],
        [1140,542,107,131,3,1]
    ];
    const petal = [
        ['.....m','..mmmh','.smhhm','dsmms.','.dd...'],
        ['...m','..mh','.mh.','sm..','d...'],
        ['...s.','.ss..','d....'],
        ['dd...','.dss.','..ssm','...ms'],
        ['.mm..','shhm.','shhms','.smsd','...sd']
    ];
    function trees(c,t,echo) {
        for (const [x,y,tone] of canopy) {
            const gust = wind(x,t+y*.013), dx = round(3 * gust);
            const i = tone + (echo ? 2 : 0);
            cel(c,100+i,foliage[i],x+dx,y+round(gust*2),9,8,1.7,y%2?-1:1,stamp => stamp(0,0,sprig));
        }
    }
    function petals(c,t,echo,front) {
        for (const [sx,sy,dx,dy,offset,tone] of fall) {
            const k = (t + offset) % 8.6;
            if (k >= 4.65) continue;
            const a = clamp(k / 3.92);
            const q = sin(PI*a);
            const x = sx + dx * (a + q*.09) + q * (17*sin(10*k/3) + 10*wind(sx,t));
            const y = sy + dy * a + q*(8*cos(7*k) + 5*sin(k*2));
            const opacity = Math.min(clamp(k*5),clamp((4.65-k)*2));
            if (front) {
                const f = floor((k*1.3 + .05*sin(k*6))*5)%5;
                const ink = echo ? (tone===4 ? 5 : 2+tone) : tone;
                c.save();
                c.globalAlpha *= opacity;
                cel(c,120+ink*5+f,foliage[ink],x,y,6,5,tone===4?1.18:1.55,
                    cos(3*k)>0?1:-1,stamp=>stamp(0,0,petal[f]));
                c.restore();
            } else if (a>.4) {
                shadow(c,x+3*(1-a),sy+dy,4.7,opacity*(a-.4)*.43);
            }
        }
    }

    // Little stacks of stepped wisps, translucent at both ends. The collapsed
    // hearths in the echo realm never smoke.
    function smoke(c,t) {
        for (const x of [119,1071]) {
            const y = x===119 ? 53 : 27;
            for (let i=0;i<6;i++) {
                const a = (t*.32 + i/6 + x*.023) % 1;
                const r = 2+floor(6*a);
                const ox = round(x+26*a*a + 4*sin(8*a + 1.8*t) + 7*a*wind(x,t));
                const oy = round(y-a*68);
                c.fillStyle = 'rgba(255,244,215,' + .21*sin(PI*a)**.65 + ')';
                c.fillRect(ox-r,oy-r+2,r*2,r*2-4);
                c.fillRect(ox-r+2,oy-r,r*2-4,2);
                c.fillRect(ox-r+2,oy+r-2,r*2-4,2);
            }
        }
    }

    let birds, previous, last = -1;
    function draw(c,g,t,dt,foreground) {
        if (g !== previous || t < last) {
            birds = flock();
            previous = g;
        }
        last = t;
        const echo = g.s.echo, p = g.p;
        c.save();
        c.imageSmoothingEnabled = false;
        if (!foreground) {
            if (!echo) smoke(c,t);
            trees(c,t,echo);
            if (echo) fox(c,t,p);
        }
        if (!echo) for (const b of birds) {
            if (!foreground) {
                update(b,p,dt,t);
                if (!b.perch && b.q < .65) shadow(c,b.px,b.py,9, .34*(1-b.q/.65));
            }
            const inFront = b.py > p.y || (b.q>0 && b.q<1);
            if (foreground===inFront) bird(c,b,t);
        }
        if (foreground) wingsAt(c,t,echo);
        petals(c,t,echo,foreground);
        c.restore();
    }
    return Object.freeze({ draw });
})();
