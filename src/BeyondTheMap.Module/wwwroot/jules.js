// Jules is drawn on a 108-unit skeleton. The head and garment layers have
// their own follow-through, while the sole of the planted boot stays at y=108.
const Jules = (() => {
    'use strict';
    const tau=Math.PI*2, {sin,cos,abs}=Math;
    const cels=new Map();
    const ink='#231523',dark='#341c24',stitch='#ffda79',linen='#fff4c4';
    const bark='#713521',chestnut='#a75024',copper='#d97929',wheat='#f6a735',sun='#ffce55',light='#fff191';
    const skin='#ffbd83',peach='#ec8859',cheek='#b9533c';
    const navy='#18203a',slate='#354866',rim='#647794';
    const red='#d51332',fire='#ff5141',wine='#780f30';

    function drawCel(dir,phase,gait,air,strike,blink,bow){
        const back=dir==='up',side=dir==='right';
        const img=document.createElement('canvas');
        const origin=strike?112:76,top=strike?58:14;
        // Supersample the curves once per pose, not on every draw.
        const precision=2;
        img.width=origin*2*precision;img.height=(108+top*2)*precision;
        const c=img.getContext('2d');
        c.scale(precision,precision);c.translate(origin,top);c.lineJoin='round';c.lineCap='round';
        function shape(color,d,edge=ink,width=1.75){
            const path=new Path2D(d);
            if(color){c.fillStyle=color;c.fill(path)}
            if(edge){c.strokeStyle=edge;c.lineWidth=width;c.stroke(path)}
        }
        const paint=(color,d)=>shape(color,d,null);
        const pen=(color,d,w=1.1)=>shape(null,d,color,w);
        function dot(color,x,y,r,h=r){
            c.fillStyle=color;c.beginPath();c.ellipse(x,y,r,h,0,0,tau);c.fill();
        }
        function layer(x,y,angle,mirror,draw){
            c.save();c.translate(x,y);c.rotate(angle);if(mirror)c.scale(-1,1);
            draw();c.restore();
        }
        const moving=gait!==0, step=sin(phase)*gait, lean=sin(strike*Math.PI);
        const bounce=air?-2:moving?-3*abs(step):sin(phase)*.8;
        const rise=bounce+lean*2;
        const breeze=sin(phase-.85)*(moving?4:2.6);
        const wind=side?-(2+(moving?9:0)+(air?12:0)+lean*6):2;
        // Tapered layered locks. The sway increases with distance from the scalp.
        function lock(x,y,length,spread,swing,lit=false,thin=false){
            c.save();c.translate(x,y);c.scale(spread/10,length/32);
            const k=swing*10/spread;
            const tip=k+5;
            shape(lit?wheat:chestnut,`M-5 0 Q-6 7 ${k*.58-5} 14
                C${k*.7-1} 20 ${k-9} 30 ${tip} 32
                C${tip-9} 25 ${k+10} 23 ${k*.57+4} 14 Q5 7 4 0`,thin?bark:dark,1.3);
            paint(lit?sun:copper,`M-4 0 C-6 9 ${k*.58} 13 ${k*.8-2} 19 Q${k-5} 26 ${k} 29 Q${k-2} 24 ${k+1} 21 Q${k+5} 18 ${k*.6+2} 14 Q4 7 2 0`);
            pen(lit?light:wheat,`M-3 1 C-5 9 ${k} 13 ${k-1} 21`,1.6);
            pen(lit?copper:bark,`M3 9 Q${k+5} 19 ${k} 24`);
            c.restore();
        }
        function mane(){
            const trail=wind*1.35+breeze+(side?-4:0);
            const x=side?-2:0;
            layer(x,0,0,false,()=>{
                shape(bark,`M-18 10 Q-22 19 -21 26 Q-18 33 ${trail-25} 45 L${trail-20} 43 L${trail-23} 49
                  Q${trail-12} 57 ${trail-8} 55 L${trail-4} 60 Q${trail+6} 58 ${trail+9} 53
                  L${trail+14} 56 L${trail+14} 51 Q${trail+22} 52 ${trail+25} 43
                  Q19 35 21 24 Q23 10 14 7Z`);
                lock(-15,16,38,10,trail-9,true);
                if(!side)lock(15,17,40,11,trail+6,false);
                if(!side)lock(11,21,35,13,trail-3,true);
                lock(-10,19,37,14,trail-1,true);
                lock(-3,19,45,16,trail+1,false);
                lock(4,16,38,12,trail+4,true);
                lock(-5,12,38,12,trail+1,true,true);
            });
        }
        function head(){
            if(!back){
                layer(side?4:-.7,0,0,!side,()=>{
                    shape(peach,'M-14 16 Q-7 5 7 8 L15 17 L15 25 L17 28 L15 29 Q15 37 7 39 Q0 41 -10 34 L-15 24Z');
                    paint(skin,'M-10 15 L12 15 L14 24 L16 28 L14 29 Q14 39 5 38 Q-8 35 -9 29Z');
                    paint('#ffdaa1','M-6 20 Q0 24 6 19 L13 18 L14 26 L11 29 L4 29 L2 31 L-5 29Z');
                    paint('#e58251','M-8 17 L11 15 L10 23 L7 18 L2 22 L2 18 L-9 24Z');
                    if(!side)pen(cheek,'M6 28 l1 1 -1 1');
                    else pen(cheek,'M15 29 h-2');
                    for(const ex of side?[10]:[-4.5,8]){
                        layer(ex,0,0,ex>5,()=>{
                            pen(bark,'M-3 22 Q-1 20 2 22',1.45);
                            if(blink)pen(dark,'M-3 27 Q-1 28 2 27',1.65);
                            else{
                                dot('#fff8d5',0,26.5,3.2,3.45);
                                dot('#122039',.2,26.3,2.45,3.75);
                                dot('#24829c',.2,28,2,1.5);
                                dot('#91ebef',0,28.7,1,.6);
                                pen(dark,'M-3 24 Q-1 23 2 24',1.7);
                                dot('white',-.65,25.3,.97);
                            }
                            dot('#f79363',-1,31,2.8,1.1);
                            dot(cheek,-2,31,.52);dot(cheek,.2,31.2,.43);
                        });
                    }
                    pen('#8d3932',side?'M11 33 Q12 34 14 33':'M1 34 Q4 35 6 33.6',1.3);
                    pen('#ffe9b6','M5 36 L7 36');
                    if(!side){
                        shape(skin,'M-11 24 C-21 17 -18 33 -11 32',bark,1.35);
                        pen(cheek,'M-15 26 Q-14 24 -13 29');
                    }
                });
            }
            if(back) mane();
            if(side){
                lock(-11,16,41,-14,wind+breeze-6,true);
                lock(-5,16,38,-12,wind*.85+breeze-5,true,true);
                lock(1,14,31,-7,wind*.65-2,false,true);
            }else if(!back){
                lock(-18,17,38,-6,breeze*.45,true);
                lock(17,16,42,10,breeze*.9+2,true);
                lock(12,21,32,6,breeze*.6-1,true,true);
            }
            // Wavy crown, side part and gleaming edges. Flip the fringe for the profile.
            layer(0,0,0,side,()=>{
                shape(wheat,'M-20 23 Q-21 17 -19 13 L-24 16 Q-22 8 -11 6 Q-9 2 -4 3 Q-7 1 -10 1 Q-5 -2 1 2 Q7 -1 13 3 L9 4 Q22 7 22 17 L25 15 Q25 23 19 26 Q21 32 25 32 Q19 37 15 31 L13 37 Q9 34 10 28 L7 30 Q4 26 5 22 Q-1 20 -4 13 Q-5 20 -12 23 L-10 18 Q-15 21 -20 23Z');
                paint(copper,'M-20 22 L-18 15 L-21 15 Q-16 11 -10 11 L-5 9 Q-6 19 -11 21 L-10 16Z M-4 12 Q1 21 9 20 L7 25 L14 20 Q11 29 13 35 L15 27 L19 32 L22 33 L18 26 Q22 24 24 19 L20 21 L19 15 L16 19 L13 13 Q12 18 7 17Z');
                paint(sun,'M-21 13 Q-16 6 -7 7 L-5 4 Q1 3 6 5 Q16 6 20 15 L16 13 L16 17 L10 12 L12 17 Q0 15 -4 9 Q-7 14 -14 15 L-11 12Z');
                paint(light,'M-19 12 Q-16 8 -10 8 L-12 10 L-6 7 L-7 10 L-13 13 L-12 11Z M-4 6 Q7 4 16 11 L11 10 L13 13 L6 11 L8 13 L1 10 L0 8 L-2 10Z');
                pen(linen,'M-17 10 L-14 9 M1 7 L5 8 M8 9 L9 9.5',1.7);
                pen(chestnut,'M-7 4 Q-3 4 -4 9 M-2 12 Q2 18 7 18 M16 9 Q21 15 18 20 M10 23 Q9 27 7 28');
                pen(bark,'M-17 20 Q-12 17 -10 14 M-4 13 Q-1 21 6 22 M16 24 Q14 31 19 33');
                if(back){
                    paint(wheat,'M-19 16 Q-11 17 -4 11 Q4 19 16 17 L18 26 L12 31 L13 26 L9 31 L4 26 L-3 34 L-5 26 L-13 30 L-14 26 L-18 29Z');
                    pen(sun,'M-6 13 Q-14 16 -14 25 M-4 14 Q4 21 -3 30 M7 16 Q13 20 10 24',2.4);
                    pen(copper,'M-8 18 Q-12 22 -12 28 M-6 15 Q-4 20 -8 24 M4 17 Q10 26 3 32 M14 16 Q12 22 16 26',1.6);
                    pen(bark,'M-18 22 Q-19 27 -16 29 M2 23 L-1 29 M12 24 L12 27');
                }
            });
        }
        function tail(){
            const end=moving||air?60:56;
            const y=x=>x/end*((moving||air?-9:7)+sin(phase-x*.13)*6)+sin(x*.15+phase)*1.3;
            function ribbon(col,top,bottom,tip){
                const path=new Path2D();
                for(let i=0;i<end;i++) path.lineTo(i,y(i)+top*(1+.2*sin(i*.27)));
                path.lineTo(end-6,y(end)-tip);path.lineTo(end-2,y(end)+bottom+3);
                for(let i=end-4;i>=0;i--) path.lineTo(i,y(i)+bottom*(1+.15*cos(i*.29)));
                path.closePath();
                c.fillStyle=col;c.fill(path);
                if(col===wine){c.strokeStyle=dark;c.lineWidth=2;c.stroke(path)}
            }
            ribbon(wine,-6,6,0);
            ribbon(red,-5,2,1);
            const glint=new Path2D();
            for(let i=8;i<end-3;i++)glint.lineTo(i,y(i)-4.5);
            c.strokeStyle=fire;c.lineWidth=1.6;c.stroke(glint);
        }
        function leg(sign){
            const reach=step*sign;
            const lift=air?(sign>0?13:7):moving?Math.max(0,-reach)*10:0;
            const front=side?sign>0:!back;
            const bx=side?sign*(4+(air?12:lean*5))+reach*16:sign*(9+lean*3);
            const by=107-lift+(side||!moving?0:Math.min(0,reach*4));
            const hip=sign*(side?4:8),knee=(hip+bx)/2+(side?lift*.85:sign*1.7);
            const ky=(by+65+rise)/2-3-lift*.27;
            pen(ink,`M${hip} ${66+rise} L${knee} ${ky} L${bx} ${by-10}`,14);
            pen('#5a3840',`M${hip} ${66+rise} L${knee} ${ky} L${bx} ${by-10}`,10.8);
            pen(front?'#935036':'#684036',`M${hip-2} ${68+rise} L${knee-2} ${ky}`,5);
            layer(bx,by,(side?-Math.min(0,reach)*.58:0),!side&&sign<0,()=>{
                shape('#41232c','M-6 -15 H5 L5 -8 L10 -5 Q12 -3 11 0 H-6 L-7 -4 L-5 -8Z');
                paint(front?'#975031':bark,'M-4 -14 L4 -13 L2 -9 L-1 -8 L5 -8 L7 -6 L-4 -4Z');
                shape('#894528','M-8 -19 Q-3 -17 7 -19 L7 -13 L-7 -13Z');
                pen('#e59843','M-7 -18 L-2 -17 M-5 -12 L-5 -10 M-4 -6 L2 -7');
                pen('#190f1f','M-6 -2 L10 -2',2);
                pen('#ce7742','M-4 -4 L2 -4');
                if(!back)pen('#ffcc7b','M5 -6 L8 -5');
                dot(stitch,4,-15,1);
            });
        }
        function arm(sign,far){
            const sw=sign*(side?-step*14:step*2);
            const a=(side?0:sign*14);
            const x=a+sw+(side?2:sign*(4+Number(air)*6));
            const y=67-(side?abs(sw)*.5:Math.max(0,step*sign)*8)-(air?10:0);
            const limb=`M${a} 47 L${a+sw*.33} ${y-9} L${x} ${y}`;
            pen(ink,limb,10.5);pen(far?cheek:peach,limb,7.3);
            pen(far?dark:bark,`M${a+sw*.33} ${y-8} L${x} ${y-3}`,9);
            dot(ink,x,y,5,5);dot(far?peach:skin,x,y,3.55,3.55);
            dot(cheek,x+1,y+1,1.3);
            dot(sun,x-2,y-5,1.2);
            layer(a,46,sw*-.037,sign<0,()=>{
                shape(navy,'M-5 -5 Q6 -8 8 6 L-4 9Z');
                paint(far?'#252239':slate,'M-4 -4 Q4 -8 6 3 L2 2 L0 6 L-4 5Z');
                pen(rim,'M-2 -4 Q2 -6 5 -1');
                pen(stitch,'M-3 6 L6 4');
            });
        }
        function coat(){
            shape(navy,'M-13 40 Q-3 36 11 40 L16 46 L12 60 L17 75 L3 78 L0 75 L-4 78 L-17 75 L-13 61 L-16 46Z');
            paint(slate,'M-11 45 L-4 47 L9 42 L5 49 L10 54 L8 59 L2 57 L-3 61 L-11 55Z M-11 65 L-3 67 L-9 74 L-15 73Z M5 66 L11 62 L14 73 L9 74Z');
            pen(rim,'M-11 49 L-8 54 M-8 55 L-3 57 M-9 67 L-11 71 M5 67 L6 72');
            pen('#d99649','M-15 73 L-5 75 L0 72 L4 75 L14 73',1.45);
            shape('#8c4324','M-13 40 L-8 39 L15 61 L11 66Z',dark,2);
            pen('#f0a94b','M-9 42 L12 63');
            shape('#512e28','M-14 59 L12 59 L13 65 L-13 66Z');
            pen(copper,'M-12 60 L10 60');
            if(!back){
                shape(stitch,'M-7 59 H1 V66 H-7Z',dark,1);
                paint('#562d2c','M-5 61 H-1 V64 H-5Z');
                dot(linen,-6,60,1.2);
            }
            layer(side?-14:15,66+bounce*.7,step*.1,false,()=>{
                shape('#6d3427','M-8 -7 L7 -8 Q11 -3 9 7 L-6 9 Q-10 8 -8 -7Z');
                shape('#b9672b','M-8 -7 L8 -7 L8 0 Q1 4 -8 1Z',dark,1.25);
                pen('#ffb655','M-6 -6 L3 -6 M-6 0 L-3 1');
                paint('#52212a','M-2 -3 H3 V7 H-2Z');
                dot(stitch,.5,2,2);
                dot(dark,.5,2,1);
            });
        }
        function attackPose(){
            if(bow){
                layer(side?20:-5,54,(back?-1:side?0:1)*1.57,false,()=>{
                    pen(dark,'M0 -21 Q20 0 0 21',5);
                    pen('#efac4b','M0 -21 Q20 0 0 21',2.4);
                    pen('#9ffaff','M0 -21 L-4 0 L0 21',1.2);
                    dot(skin,8,0,4);
                });
                return;
            }
            if(!strike)return;
            const a=(back?-1:side?0:1)*Math.PI*.5 + (strike-.5)*3.25;
            layer(side?9:-6,52,a,false,()=>{
                c.globalAlpha=Math.min(1,(1-strike)*4);
                if(strike>.12){
                    paint('#91fff868','M73 0 A73 73 0 0 0 -29 -67 Q23 -67 58 -3Z');
                    pen('#bafff7','M74 0 A74 74 0 0 0 -24 -70',2.2);
                    pen('#fffde2','M76 -4 A76 76 0 0 0 34 -68',1.5);
                }
                shape('#72a8c3','M14 -4 L58 -4 L70 0 L59 5 L14 4Z');
                paint('#efffff','M16 -3 L58 -3 L68 0 L16 0Z');
                pen('#1d788e','M19 1 L52 1');
                shape('#ffbc4c','M12 -11 L19 -8 L22 -2 L22 2 L19 8 L12 11 L14 5 L14 -5Z');
                dot(navy,18,0,3.6);dot('#7cffff',18,0,2.4);
                pen(ink,'M-14 3 L7 0',12);
                pen(navy,'M-14 3 L7 0',9);
                pen(dark,'M-3 0 L13 0',6);dot(sun,-3,0,3);
                dot(ink,7,0,6);dot(skin,7,0,4.5);
            });
        }
        leg(-1);leg(1);
        layer(side?4*gait+4*lean:step*1.7,rise,side?gait*.03:step*.024,false,()=>{
            if(back)attackPose();
            layer(0,39,0,side,tail);
            if(!back){
                c.save();
                if(side){c.beginPath();c.rect(-74,0,78,75);c.clip()}
                mane();c.restore();
            }
            if(side)arm(-1,true);
            coat();
            if(!side&&(!strike||back))arm(-1,false);
            if(!side||!strike||back)arm(1,false);
            shape(wine,'M-16 35 Q-9 30 14 33 L16 40 L4 48 L-6 49 L-16 43Z');
            paint(red,'M-15 35 Q-8 42 13 34 L12 41 L-3 44 L7 44 L-6 47 L-14 43Z');
            pen(fire,'M-14 39 Q-9 44 -1 42 M6 42 L12 38',1.85);
            if(!back&&!side){
                dot(dark,-3,47,5);dot(sun,-3,47,3.6);dot('#21677a',-3,47,2.8);
                pen(linen,'M-3 45 L-3 49 M-5 47 L-1 47',1);
            }
            layer(side?1.7:0,-rise*.25,side?-.04:sin(phase)*.021,false,head);
            if(!back)attackPose();
        });
        return {img,origin,foot:top+108,precision};
    }
    function draw(c,p,h,t,echo){
        const air=p.jumping, running=p.moving&&!air, swing=p.attack>0;
        const frame=swing?Math.max(1,Math.min(14,Math.ceil(14*(1-p.attack/.27)))):Math.floor(t*(running?26:air?18:8))%16;
        const dir=p.dir==='left'?'right':p.dir;
        const blink=!swing&&!running&&!air&&t%4.45>4.31;
        const bow=!!p.bowPose;
        const key=[dir,frame,+running,+air,+swing,+blink,+bow].join(':');
        let cel=cels.get(key);
        if(!cel){
            cel=drawCel(dir,frame*tau/16,running?1:0,air,swing?frame/15:0,blink,bow);
            if(cels.size>=92)cels.delete(cels.keys().next().value);
            cels.set(key,cel);
        }
        const scale=h/108;
        c.save();c.translate(Math.round(p.x),Math.round(p.y));
        if(p.dir==='left')c.scale(-1,1);
        if(p.hurt>0)c.rotate(.11*sin(p.hurt*23));
        c.imageSmoothingEnabled=true;
        if(echo){c.shadowColor='#87ecff';c.shadowBlur=5}
        c.drawImage(cel.img,-cel.origin*scale,-cel.foot*scale,cel.img.width*scale/cel.precision,cel.img.height*scale/cel.precision);
        c.restore();
    }
    return {draw};
})();
