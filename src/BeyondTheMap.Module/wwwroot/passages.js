'use strict';
// Traversable edges are always the exact interval [a.x, a.x + a.w] at a.y.
// The carved faces, fittings and moving parts hang entirely below that line.
const Passages = (() => {
    const { sin, cos, floor, round, abs, PI } = Math;
    const cache = new Map(), wheels = [];
    const dark = '#100f21', brass = '#eca650';
    const sun = ['#351a23','#833226','#c95d27','#ff9f35','#ffdb66','#fff9bd'];
    const moon = ['#0e1331','#243775','#126e9b','#25c5df','#6cf7ff','#ecffff'];
    const stone = ['#0b1329','#15223a','#243753','#354e6a','#5a7686','#94acac','#d3ddd0'];
    const wood = ['#200f1c','#381e24','#562c25','#844128','#af5e2a','#d98a40','#ffc675'];

    function canvas(w,h) {
        const c = document.createElement('canvas');
        c.width = w; c.height = h;
        return c;
    }
    function box(c,x,y,w,h,color) {
        c.fillStyle = color;
        c.fillRect(x,y,w,h);
    }
    function glow(c,x,y,r,color) {
        const g = c.createRadialGradient(x,y,0,x,y,r);
        g.addColorStop(0,color);
        g.addColorStop(1,color.slice(0,7)+'00');
        box(c,x-r,y-r,2*r,2*r,g);
    }
    function seed(index) {
        let n = 891 + index * 2027;
        return bound => {
            n = Math.imul(n,1664525) + 1013904223 >>> 0;
            return floor(n/4294967296*bound);
        };
    }

    // One eighth-turn of an eight-spoke brass wheel. Generate the 40 distinct
    // poses on demand. Lighting stays on the upper left as the teeth advance.
    function gear(c,x,y,r,t) {
        const frame = floor(t*160/PI) % 40;
        const id = (frame+40)%40;
        if (!wheels[id]) {
            const tile = canvas(48,48), pen = tile.getContext('2d');
            const bronze = ['#170f1b','#43202a','#75362a','#a55426','#d98132','#f3ab49','#ffdb76','#fff2c4'];
            for (let y=-24;y<24;y++) for (let x=-24;x<24;x++) {
                const px = x+.5, py = y+.5, d = Math.hypot(px,py);
                const a = Math.atan2(py,px) - id*PI/160;
                const across = sin(a*8), tooth = cos(a*16);
                const spoke = abs(sin(a*4)) * d/4;
                const sunlit = (-px-py)/d;
                let b;
                if (d>23.9 || d>20.2 && tooth<-.3) continue;
                if (d>20.2) b = d>22.8 || tooth<-.04 ? 0 : d>21.8 ? 5 : 4;
                else if (d>19) b = 0;
                else if (d>18) b = 6;
                else if (d>15.9) b = tooth>.97 ? 2 : 4;
                else if (d>14.7) b = 2;
                else if (d>13.7) b = 0;
                else if (d>7.5) {
                    if (spoke>2.65) continue;
                    b = spoke>1.8 ? 0 : spoke>1.13 ? 2 : across>0 ? 5 : 4;
                } else if (d>6.3) b = 0;
                else if (d>5.1) b = 6;
                else if (d>3.6) b = 3;
                else if (d>2.7) b = 0;
                else b = 5;
                const light = b ? Math.max(2,Math.min(7,b + round(sunlit*.92))) : 0;
                box(pen,x+24,y+24,1,1,bronze[light]);
            }
            const relief=canvas(48,50), face=relief.getContext('2d');
            face.drawImage(tile,0,2);
            face.globalCompositeOperation='source-in';
            box(face,0,0,48,50,bronze[0]);
            face.globalCompositeOperation='source-over';
            face.drawImage(tile,0,0);
            wheels[id]=relief;
        }
        c.drawImage(wheels[id],x-r,y-r,r*2,r*2+4);
    }

    function bolt(c,x,y) {
        box(c,x-2,y-1,5,3,dark);
        box(c,x-1,y-2,3,5,dark);
        box(c,x-1,y-1,3,3,'#9b4822');
        box(c,x-1,y-1,3,2,brass);
        box(c,x-1,y-1,2,1,'#ffec9a');
    }
    function timber(c,w,rng) {
        // Cross-braces, long-grain boards, end battens, inset copper nails.
        for (const sign of [-1,1]) {
            for (let j=0;j<20;j++) {
                const x = sign===1 ? 7+j : w-14-j;
                box(c,x,28-j,8,7,dark);
                box(c,x+1,28-j,5,5,wood[2]);
                box(c,x+1,28-j,4,2,wood[4]);
            }
        }
        box(c,1,3,w-2,22,wood[0]);
        for (let row=0;row<2;row++) {
            const y = 6+row*9;
            box(c,2,y,w-4,8,wood[3-row]);
            box(c,2,y,w-4,1,wood[5-row]);
            for (let j=0;j<w/2;j++) {
                const x = 2+rng(w-5);
                box(c,x,y+1+rng(7),Math.min(w-2-x,1+rng(10)),1,wood[2+rng(4)]);
            }
            for (let x=16+rng(12);x<w-12;x+=37) {
                box(c,x,y+3,6,3,wood[2]); box(c,x+1,y+4,4,1,wood[1]);
                box(c,x-1,y+6,7,1,wood[4]);
            }
        }
        box(c,0,0,w,7,wood[0]);
        for (let x=1;x<w-1;x+=8) {
            const l = Math.min(7,w-1-x);
            box(c,x,1,l,4,wood[3]);
            box(c,x,1,l,2,wood[6]);
            box(c,x,3,l-1,1,wood[4+rng(2)]);
            box(c,x,1,1,4,wood[4]);
        }
        box(c,1,0,w-2,1,'#fff1c4');
        for (const x of [7,w-8, floor(w/2)]) {
            box(c,x-4,5,9,21,wood[0]);
            box(c,x-3,6,7,19,'#773c29');
            box(c,x-3,6,2,18,'#c77d35');
            box(c,x-3,6,7,1,'#f1ae51');
            box(c,x-2,23,5,1,'#af5b26');
            bolt(c,x,10);
            bolt(c,x,20);
        }
    }
    function chains(c,w,h) {
        for (const x of [7,w-8]) {
            for(let y=h-5;y>-8;y-=9) {
                c.globalAlpha=.6+.4*Math.max(0,y/h);
                box(c,x-2,y,5,7,dark);
                box(c,x-1,y-1,3,9,dark);
                box(c,x-1,y,3,7,'#97512d');
                box(c,x,y+1,1,5,dark);
                box(c,x-1,y,1,4,'#e8a958');
                box(c,x,y-3,2,5,dark);
                box(c,x,y-2,1,3,'#cc7a3d');
            }
        }
        c.globalAlpha=1;
    }

    // Broken masonry with an irregular course of stones and warm, chipped edges.
    function rock(c,x,y,w,h,shade,rng) {
        box(c,x,y+1,w,h-2,stone[0]);
        box(c,x+1,y,w-2,h,stone[0]);
        box(c,x+1,y+1,w-2,h-3,stone[shade]);
        box(c,x+2,y+1,w-4,1,stone[shade+1]);
        box(c,x+1,y+2,1,h-5,stone[shade+1]);
        box(c,x+w-3,y+3,2,h-5,stone[shade-1]);
        for(let i=0;i<5;i++) {
            const ax=x+2+rng(w-6), ay=y+2+rng(h-5);
            box(c,ax,ay,1+rng(3),1,stone[shade-1+rng(3)]);
        }
        if (rng(4)===0) {
            const start=x+3+rng(w-7);
            for (let i=0;i<6;i++) box(c,start+floor(sin(i)*1.25),y+i,1,1,stone[1]);
        }
    }
    function crystal(c,x,y,r,p) {
        for(let j=0;j<r;j++) {
            const h = floor((1-(j/r)**2)*r*.31);
            box(c,x-h-1,y+j,h*2+3,1,p[0]);
            box(c,x-h,y+j,h*2+1,1,p[2]);
            box(c,x-h,y+j,h+1,1,p[j>r*.64?4:3]);
            box(c,x-h,y+j,1,1,p[5]);
            if (j<r*.62) box(c,x+1,y+j,h,1,p[1]);
        }
        box(c,x,y+r-1,1,1,p[5]);
    }
    function ivy(c,x,y,h,rng) {
        const shades=['#183331','#265343','#52802d','#95b33e','#c1dc66'];
        for(let j=0;j<h;j++) {
            const xx=x+round(1.3*sin(j*.46));
            box(c,xx,y+j,1,1,shades[1]);
            if(j%3!==0) continue;
            const left=xx+(j%2?-2:0);
            const tone = rng(2)+(j<4?2:1);
            box(c,left,y+j,3,3,shades[0]);
            box(c,left,y+j,2,2,shades[tone]);
            box(c,left,y+j,1,1,shades[tone+1]);
        }
    }
    function masonry(c,w,h,rng,edge) {
        const mid=floor(w/2);
        const size=edge?w-16:floor(w*.48);
        for(let j=0;j<h-30;j+=13) {
            const left=mid-floor(size/2)+rng(2);
            const y=j+30;
            const split=left+floor(size*(j%2 ? .58 : .38));
            rock(c,left,y,split-left,14,2+rng(2),rng);
            rock(c,split,y,left+size-split,14,2+rng(2),rng);
            box(c,left+3,y+1,3,11,stone[2]);
            box(c,left+6,y+1,1,11,stone[4]);
            box(c,left+size-8,y+1,4,11,stone[1]);
            box(c,left+size-8,y+1,1,11,stone[3]);
        }
        // Water-stained fluting, and weathered joints between column drums.
        if (h>86 && !edge) {
            const left=mid-floor(size/2);
            for(let j=67;j<h-11;j+=52){
                box(c,left-2,j,size+4,5,stone[0]);
                box(c,left-1,j+1,size+2,3,stone[3]);
                box(c,left-1,j+1,size+2,1,stone[4]);
            }
            for(const sign of [-1,1]) {
                const x=mid+sign*(floor(size/2)-1);
                ivy(c,x,40,18+rng(20),rng);
                ivy(c,x+3,40,12+rng(9),rng);
            }
        }
        const fade=c.createLinearGradient(0,42,0,h);
        fade.addColorStop(0,'#051b3600');fade.addColorStop(1,'#04132edb');
        c.fillStyle=fade;c.globalCompositeOperation='source-atop';
        c.fillRect(0,42,w,h);c.globalCompositeOperation='source-over';
        for(let row=2;row>=0;row--) {
            const left=edge ? 2+row*2 : 2+floor(row*row*w*.052);
            const width=w-2*left;
            const count=Math.max(2, round(width/(row===1?20:25)));
            for(let i=0;i<count;i++){
                const x=floor(i*width/count), r=floor((i+1)*width/count);
                rock(c,left+x,7+row*10,r-x,12,Math.max(2,4-row+rng(2)),rng);
            }
            if(row===2) {
                box(c,left,37,width,4,stone[0]);
                box(c,left+1,38,width-2,2,stone[3]);
                box(c,left+1,38,width-2,1,stone[5]);
            }
        }
        box(c,0,0,w,8,stone[0]);
        const cols=round(w/14);
        for(let i=0;i<cols;i++) {
            const x=floor(w*i/cols),bw=floor(w*(i+1)/cols)-x;
            box(c,x,1,bw-1,5,stone[3+rng(2)]);
            box(c,x,1,bw-1,2,stone[5]);
            box(c,x+2,3,bw-4,1,stone[4]);
            box(c,x+2,1+rng(2),1+rng(3),1,stone[6]);
        }
        box(c,0,0,w,1,'#f9ffe7');
        for(let x=3;x<w-3;x+=7+rng(10)) {
            const width = Math.min(4+rng(8),w-1-x);
            for(let j=0;j<width;j++) {
                box(c,x+j,4,1,3+rng(4),'#305632');
                box(c,x+j,3+rng(2),1,2+rng(2),'#799a31');
                box(c,x+j,3,1,1,'#bfce52');
            }
            if(rng(4)) ivy(c,x,7,7+rng(17),rng);
        }
        for(const x of [8,w-9]) {
            crystal(c,x,18,8+rng(5),moon);
            crystal(c,x+4,18,5,moon);
            ivy(c,x-3,8,18+rng(14),rng);
        }
        // The last stones dissolve into the surface, even on higher islands.
        const mist=c.createLinearGradient(0,h-18,0,h-2);
        mist.addColorStop(0,'#ffffff00');mist.addColorStop(1,'#ffffffff');
        c.globalCompositeOperation='destination-out';box(c,0,h-18,w,18,mist);
        c.globalCompositeOperation='source-over';
    }

    const glyphs=[
        ['....X....','.o..o..o.','...ooo...','..oXXXo..','X.oXXXo.X','..oXXXo..','...ooo...','.o..o..o.','....X....'],
        ['...ooo...','..oXX....','.oXX...o.','.oXX..oXo','.oXX...o.','.oXXX....','..oXXXXo.','...oooo..','.........']
    ];
    function glyph(c,x,y,phase,size) {
        const p=phase?moon:sun, art=glyphs[phase];
        for(let j=0;j<art.length;j++)for(let i=0;i<art[j].length;i++) {
            const pixel=art[j][i];
            if(pixel!=='.')box(c,x+(i-4)*size,y+(j-4)*size,size,size,p[pixel==='X'?5:4]);
        }
    }
    function enchanted(c,w,mill,phase,rng) {
        const p=phase?moon:sun, mid=floor(w/2);
        // Floating sections keep the material of the room, bound by metal bands.
        for(let y=10;y<=17;y++){
            const l=(y-10)*2;
            box(c,l,y,w-l*2,1,p[0]);
            box(c,l+2,y,w-l*2-4,1,p[y===16?3:1]);
        }
        box(c,0,0,w,12,p[0]);
        const cols=round(w/(mill?9:15));
        for(let i=0;i<cols;i++) {
            const x=floor(i*w/cols),bw=floor((i+1)*w/cols)-x;
            if(mill){
                box(c,x+1,3,bw-1,8,wood[3]);
                box(c,x+2,4,1,6,wood[5]);
                box(c,x+4+rng(2),5,1,4,wood[2]);
                box(c,x+2,4,bw-3,1,wood[4]);
            } else rock(c,x,2,bw,11,3+rng(2),rng);
        }
        box(c,0,0,w,3,p[3]);
        box(c,1,0,w-2,1,p[5]);
        box(c,0,2,w,1,p[2]);
        box(c,3,11,w-6,1,p[3]);
        for(const sign of [-1,1]) {
            const x=sign===1?w-7:6;
            box(c,x-3,3,7,9,p[0]);
            box(c,x-2,3,5,8,p[2]);
            box(c,x-2,3,1,7,p[4]);
            box(c,x-1,5,3,3,p[3]);
            box(c,x-1,5,2,2,p[5]);
            const u=mid+sign*floor(w*.28);
            for(let i=0;i<3;i++) {
                const px=mid+sign*(12+i*4);
                box(c,px,13,2,1,p[4]);box(c,px-sign,14,2,1,p[2]);
            }
            crystal(c,u,15,7,p);
            crystal(c,u-sign*5,16,5,p);
        }
        for(let j=-9;j<=9;j++){
            const dx=9-abs(j);
            box(c,mid-dx-1,13+j,dx*2+3,1,p[0]);
            box(c,mid-dx,13+j,dx*2+1,1,p[j<0?4:2]);
            if(dx>1)box(c,mid-dx+2,13+j,dx*2-3,1,p[0]);
        }
        glyph(c,mid,13,phase,1);
        crystal(c,mid,23,6,p);
    }

    function texture(a,mill,edge) {
        const key=(mill?'m':'w')+a.i+'/'+a.phase+'/'+a.w+'/'+a.y;
        let item=cache.get(key);
        if(item) return item;
        const w=Math.ceil(a.w/2), rng=seed(a.i+(mill?31:0));
        const top=mill && !edge && a.phase===-1?Math.ceil(a.y/2):0;
        const h=a.phase!==-1?31:mill?37:Math.ceil((657-a.y)/2);
        const pic=canvas(w,top+h), c=pic.getContext('2d');
        if(top)chains(c,w,top);
        c.translate(0,top);
        if(a.phase!==-1)enchanted(c,w,mill,a.phase,rng);
        else if(mill)timber(c,w,rng);
        else masonry(c,w,h,rng,edge);
        item={pic,top};
        cache.set(key,item);
        return item;
    }
    function absent(c,w,phase,t) {
        const p=phase?moon:sun, mid=round(w*.5);
        // The entire span is transparent. The dashes keep the input cue readable.
        c.fillStyle=p[0]+'69';c.fillRect(0,0,w,23);
        c.lineCap='butt';
        c.setLineDash([9,7]);
        c.lineDashOffset=-floor(t*14);
        c.strokeStyle=p[0];c.lineWidth=5;c.strokeRect(1,2,w-2,20);
        c.strokeStyle=p[4];c.lineWidth=2;c.strokeRect(1,2,w-2,20);
        c.setLineDash([]);
        box(c,mid-13,1,27,23,p[0]);
        glyph(c,mid,12,phase,2);
        for(const x of [0,w-4]){
            box(c,x,0,4,7,p[5]);
            box(c,x,18,4,5,p[3]);
        }
    }
    function magic(c,w,phase,t) {
        const p=phase?moon:sun;
        glow(c,w/2,27,40,p[3]+'4f');
        const n=floor(w*.22);
        for(const x of [n,w-n])glow(c,x,37,18,p[3]+'44');
        const wave=sin(t*1.9)*.5+.5;
        box(c,2,0,w-4,2,p[5]);
        box(c,round(4+wave*(w-26)),2,16,2,p[5]);
        for(let i=0;i<7;i++){
            const a=(t*.48+i*.618)%1, s=sin(a*PI);
            const x=round(4+(w-8)*((i*.4721+.15)%1)+sin(t*1.7+i)*4);
            const y=round((i%3?39:0)+(phase?-1:1)*a*27);
            c.globalAlpha=s*.93;
            box(c,x,y,2,2,p[5]);
            if(i%3===0 && s>.82) {
                box(c,x-2,y,6,2,p[4]);
                box(c,x,y-3,2,8,p[5]);
            }
        }
        c.globalAlpha=1;
    }

    function bridge(c,g,a,t) {
        const {x,y,w,phase}=a, mill=g.s.room==='mill', edge=!a.i || a.i===g.last.i;
        c.save();
        c.translate(round(x),y);
        c.imageSmoothingEnabled=false;
        if(!g.active(a)) {
            absent(c,w,phase,t);
            c.restore();
            return;
        }
        const solid=phase===-1;
        if(solid&&mill) {
            for(const sign of [-1,1]) {
                const gx=sign===1? w-43 : 43;
                const angle=t*.61*sign+a.i;
                gear(c,gx,60,42,angle);
                glow(c,gx,60,17,'#ff994347');
                for(let i=0;i<3;i++){
                    const k=(t*.42+i*.31+.1*sign)%1;
                    const sx=round(gx+sign*24+11*sin(4*k+i));
                    const sy=round(92-39*k);
                    c.globalAlpha=sin(PI*k);
                    box(c,sx,sy,2,i%2?4:2,g.s.echo?moon[4]:sun[4]);
                }
                c.globalAlpha=1;
            }
        }
        const {pic,top}=texture(a,mill,edge);
        c.drawImage(pic,0,-top*2,w,pic.height*2);
        if(!solid)magic(c,w,phase,t+.48*a.i);
        else if(!mill) {
            const half=w*(edge ? .44 : .235);
            for(let i=0;i<9;i++){
                const a=t*1.9+i*3.1+w;
                const x=round(w*.5 + half*((i-4)/4) + 7*cos(a));
                const dy=643-y+round(3*sin(a));
                c.globalAlpha=(1+sin(a))*.29;
                box(c,x-9,dy,19,1,'#58d4e4');
                box(c,x-4,dy+2,8,1,'#b3ffff');
            }
            c.globalAlpha=1;
            for(const sign of [-1,1]){
                const x=sign<0?16:w-18;
                glow(c,x,45,24,'#57fcff4b');
                const q=(t*.35+a.i*.23+.25*sign+1)%1;
                if(q<.33) {
                    const d=q*3;
                    const y=58+round(61*d*d);
                    c.globalAlpha=1-d*d;
                    box(c,x,y,3,5,'#64d6ea');
                    box(c,x+1,y+2,2,2,'#ecffff');
                    c.globalAlpha=1;
                }
            }
        }
        c.restore();
    }
    return Object.freeze({bridge});
})();
