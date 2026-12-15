'use strict';
const Stage = (() => {
    const TAU=Math.PI*2;
    const sun='#ffce67',moon='#77f7ff', gems=['#67ebff','#ffac49','#70ffae'];
    const noise=i=>Math.abs(Math.sin(i*868.15+11.7)*9557)%1;
    const rgba=(hex,v)=>hex+Math.min(255,Math.max(0,Math.round(v*255))).toString(16).padStart(2,'0');
    function oval(c,x,y,rx,ry,col){
        c.beginPath();c.ellipse(x,y,rx,ry,0,0,TAU);c.fillStyle=col;c.fill();
    }
    function aura(c,x,y,r,color,k=.5){
        const gradient=c.createRadialGradient(x,y,0,x,y,r);
        gradient.addColorStop(0,rgba(color,k));gradient.addColorStop(1,rgba(color,0));
        c.fillStyle=gradient;c.fillRect(x-r,y-r,2*r,2*r);
    }
    function line(c,x,y,toX,toY,col,w=2){
        c.beginPath();c.lineWidth=w;c.strokeStyle=col;c.moveTo(x,y);c.lineTo(toX,toY);c.stroke();
    }
    function star(c,x,y,r,col){
        c.beginPath();
        for(let i=0;i<8;i++){
            const a=i*TAU/8,rad=i%2?r*.28:r;
            c.lineTo(x+Math.cos(a)*rad,y+Math.sin(a)*rad*1.28);
        }
        c.closePath();c.fillStyle=col;c.fill();
    }
    function gear(c,x,y,r,t){
        c.save();c.translate(x,y);c.rotate(t);
        const tooth=r*.2;
        for(let i=0;i<14;i++){
            c.rotate(TAU/14);
            c.fillStyle='#23101d';c.fillRect(-tooth*.6,-r-tooth*.5,tooth*1.2,tooth*1.2);
            c.fillStyle='#ba7040';c.fillRect(-tooth*.4,-r-tooth*.43,tooth*.8,tooth);
            c.fillStyle='#f8cc82';c.fillRect(-tooth*.4,-r-tooth*.43,tooth*.8,2);
        }
        oval(c,0,0,r,r,'#231724');oval(c,0,0,r-3,r-3,'#cd8958');oval(c,0,0,r-6,r-6,'#724334');oval(c,0,0,r-10,r-10,'#271829');
        for(let i=0;i<7;i++){
            c.rotate(TAU/7);line(c,0,0,r-7,0,'#a25b32',7);line(c,0,-3,r-7,-3,'#f9c383',2);
        }
        oval(c,0,0,10,10,'#492233');oval(c,0,0,7,7,'#ffc177');oval(c,0,0,4,4,'#885234');
        c.restore();
    }
    function bridge(c,g,a,t){
        const {x,y,w,phase}=a, mill=g.s.room==='mill';
        const color=phase===1?moon:phase===0?sun:'#fff6d8';
        c.save();c.translate(Math.floor(x),y);
        if(!g.active(a)){
            c.shadowColor=color;c.shadowBlur=6;c.lineWidth=3;c.strokeStyle=color;
            c.setLineDash([6,8]);c.lineDashOffset=-t*15;
            c.strokeRect(0,1,w,21);c.setLineDash([]);
            c.fillStyle=rgba(color,.14);c.fillRect(0,0,w,22);
            star(c,w/2,11,7,color);c.restore();return;
        }
        const solid=phase===-1;
        if(solid&&mill){
            for(const end of [40,w-40])gear(c,end,44,41,end===40?t:-t);
            if(a.i>0&&a.i<g.last.i){
                for(const end of [13,w-13]){
                    line(c,end,-y,end,0,'#160d1b',6);
                    for(let k=0;k<y;k+=14){
                        c.strokeStyle='#c48c4e';c.lineWidth=2;c.strokeRect(end-3,-k,6,9);
                    }
                }
            }
        }
        const palette=mill?['#221824','#543036','#85452e','#b56434','#e0994c','#ffe19d']:['#0b172a','#192a45','#293e57','#496077','#819caa','#d9efe0'];
        function rect(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
        const depth=solid?(mill?2:4):1;
        for(let row=depth-1;row>=0;row--){
            const edge=solid&&a.i&&a.i!==g.last.i?row*row*6:0;
            const size=w-edge*2, cols=Math.max(1,Math.round(size/52));
            for(let col=0;col<cols;col++){
                const v=noise(col+row*7+a.i*37);
                const left=edge+Math.floor(col*size/cols),bw=Math.ceil(size/cols),by=row*24+11;
                const bh=row===depth-1?Math.floor(23+v*13):27;
                rect(left,by,bw,bh,palette[0]);rect(left+2,by+2,bw-4,bh-5,palette[row?1:2]);
                rect(left+3,by+3,bw-6,Math.floor(bh*.58),palette[row?2:v>.5?4:3]);
                rect(left+3,by+3,bw-7,3,palette[row?3:4]);
                rect(left+5+Math.floor(v*12),by+9,9,3,palette[row?1:2]);
                if(mill){
                    rect(left+6,by+7,6,6,palette[0]);rect(left+7,by+7,4,4,palette[5]);
                }else if(v>.56){
                    for(let l=0;l<3;l++)rect(left+8+l*5,by+14+l*3,5,4,palette[1]);
                }
            }
        }
        rect(-3,0,w+6,14,palette[0]);rect(-1,1,w+2,9,palette[4]);
        for(let i=0;i<w;i+=24){
            rect(i,2,2,8,palette[2]);rect(i+2,2,15,2,palette[5]);
            if(!mill&&solid){
                const m=Math.ceil(noise(i+a.i)*18);
                rect(i,6,m,5,'#48827b');rect(i+2,10,m/2,m,'#215f60');rect(i,3,m,2,'#90d99e');
            }
        }
        if(!solid){
            c.shadowColor=color;c.shadowBlur=8;rect(0,0,w,4,color);star(c,w*.5,24,8,color);
            aura(c,w*.5,24,55,color,.24);
        }
        c.restore();
    }
    class Stage {
        constructor(canvas,base,images) {
            this.c=canvas.getContext('2d');
            this.bg=new Landscape(base,images);
            this.t=0;this.particles=[];this.wave=null;this.fade=0;this.hurt=0;
            this.simple=matchMedia('(prefers-reduced-motion: reduce)').matches;
        }
        pulse(d){if(!this.simple)this.wave={...d,radius:1,age:0}}
        burst({x,y,color,n}){
            for(let i=0;i<n;i++){
                const a=Math.random()*TAU,r=35+Math.random()*168;
                this.particles.push({x,y,color,vx:Math.cos(a)*r,vy:Math.sin(a)*r-55,life:.27+Math.random()*.38});
            }
        }
        room(){this.particles=[];this.wave=null;this.fade=.28}
        render(g,dt){
            this.t+=dt;
            const c=this.c,t=this.t,s=g.s,p=g.p;
            if(this.wave){
                this.wave.age+=dt;
                this.wave.radius=1690*Math.pow(this.wave.age/.48,1.3);
                if(this.wave.age>=.48)this.wave=null;
            }
            c.clearRect(0,0,1280,720);
            this.bg.draw(c,g,this.simple?0:t,this.wave);
            if(g.side){c.fillStyle='#05082542';c.fillRect(0,0,1280,720)}
            c.save();c.translate(-Math.round(g.camera),0);
            if(s.room==='village')this.village(c,t,s.echo);
            if(g.side){
                for(const a of g.plats)if(a.x+a.w>g.camera-24&&a.x<g.camera+1304)bridge(c,g,a,t);
            }
            if(s.room==='forest'&&!s.rings[2]){
                const i=Number(s.echo),b=g.seal(i);
                const col=s.seals[i]?'#94ffca':i?moon:sun;
                aura(c,b.x,b.y,70,col,.41);
                for(const scale of [1,.75]){
                    c.beginPath();c.ellipse(b.x,b.y,47*scale,24*scale,0,0,TAU);
                    c.lineWidth=4;c.strokeStyle='#241e44';c.stroke();c.lineWidth=2;c.strokeStyle=col;c.stroke();
                }
                star(c,b.x,b.y,15,'#152633');star(c,b.x,b.y,12,col);
                if(!s.seals[i])star(c,b.x,b.y-40-5*Math.sin(t*3),10,col);
            }
            if(g.side||(s.room==='forest'&&s.seals.every(Boolean))){
                const a=g.chest(),opened=s.rings[g.target];
                oval(c,a.x,a.y,47,10,'#0e0e267a');
                if(!opened)aura(c,a.x,a.y-40,83,gems[g.target],.55);
                relic(c,opened?'open':'chest',a.x,a.y-37,85);
            }
            if(s.room==='village'&&s.pearl===0&&s.echo){
                aura(c,137,414,40,'#ffb9cf');relic(c,'pearl',137,410+4*Math.sin(t*2),38);
            }
            const near=g.near();
            for(const a of g.points()){
                if(!a.flag||near?.id===a.id)continue;
                let x=a.x,y=a.y-35;
                if(a.id==='reward')y-=62;
                if(a.id==='market'){x=216;y=255}
                if(a.id==='mill'){x=986;y=246}
                if(a.id==='well'){x=617;y=128}
                if(a.id==='seal'||a.id==='pearl')continue;
                if(['exit','retreat','forest'].includes(a.id))y=a.y-12;
                if(a.id==='vault'&&g.progress<3)continue;
                const col=s.echo?moon:'#ffe995';
                y+=4*Math.sin(t*2.7+x*.03);
                if(a.id==='well'){
                    aura(c,x,y,38,col,.5);star(c,x,y,10,'#fffeef');continue;
                }
                c.save();c.translate(x,y);
                if(g.side)c.rotate(Math.PI/2);
                else if(a.id==='vault')c.rotate(Math.PI);
                c.lineJoin='round';
                c.beginPath();c.moveTo(-10,-5);c.lineTo(0,2);c.lineTo(10,-5);
                c.strokeStyle='#170e24';c.lineWidth=8;c.stroke();c.strokeStyle=col;c.lineWidth=4;c.stroke();c.restore();
            }
            const order=g.foes.filter(f=>g.active(f));order.push(p);order.sort((a,b)=>a.y-b.y);
            for(const actor of order){
                const hero=actor===p,h=hero?g.stepHeight:World.foeHeight(actor);
                const {x,y}=actor,air=hero&&g.side&&p.ground<0;
                if(x<g.camera-150||x>g.camera+1430)continue;
                if(!air)oval(c,x,y-1,h*.31,h*.061,'#130e28a1');
                if(!hero&&actor.kind==='boss'&&actor.layer!==Number(s.echo)){
                    aura(c,x,y-h/2,129,actor.layer?moon:sun,.56);
                    c.strokeStyle=actor.layer?moon:sun;c.lineWidth=3;
                    c.beginPath();c.arc(x,y-h*.5,108,0,TAU);c.stroke();
                }
                c.save();
                if(hero&&p.inv>0&&this.hurt>0)c.globalAlpha=.5+.4*Math.sin(t*44);
                if(hero&&s.echo){c.shadowColor='#36daff';c.shadowBlur=7}
                const swing=hero?(p.attack>0?Math.max(.001,1-p.attack/.27):0):(actor.cool<.4?.6:0);
                Actors.draw(c,hero?'jules':actor.kind,Math.round(x),Math.round(y),h,actor.dir,t,
                    hero?p.moving:!g.side,swing,air,!hero&&actor.flash>.035);
                c.restore();
                if(!hero&&actor.hp<actor.max&&actor.kind!=='boss'){
                    c.fillStyle='#130f26';c.fillRect(x-24,y-h-15,48,7);
                    c.fillStyle='#ff8272';c.fillRect(x-22,y-h-13,44*actor.hp/actor.max,3);
                }
            }
            for(const b of g.shots){
                const col=b.own?'#a7ffff':'#ef59ff';
                aura(c,b.x,b.y,32,col,.78);
                if(b.own){
                    line(c,b.x,b.y,b.x-b.vx*.052,b.y-b.vy*.052,col,4);
                    star(c,b.x,b.y,8,'#fffada');
                }else{
                    oval(c,b.x,b.y,11,11,col);oval(c,b.x,b.y,8,8,'#160328');star(c,b.x,b.y,5,'#ff93cb');
                }
            }
            for(const f of this.particles){
                f.x+=f.vx*dt;f.y+=f.vy*dt;f.vy+=265*dt;f.life-=dt;
                if(f.life>0)star(c,f.x,f.y,Math.min(5,f.life*13),f.color);
            }
            this.particles=this.particles.filter(f=>f.life>0);
            c.restore();
            if(!this.simple)for(let i=1;i<=53;i++){
                const x=(noise(i)*1280+Math.sin(t*.6+i)*16+t*(i%7+2))%1280;
                const y=(noise(i+319)*720+720-(t*(8+i%6)%720))%720;
                const a=(Math.sin(t*(i%2+1)+i)+1)/2;
                const col=s.echo?'#a2fbff':'#ffe99b';
                if(a>.68)aura(c,x,y,10,col,(a-.68)*.85);
                star(c,x,y,a*(i%3+1),rgba(col,a*.95));
            }
            if(this.wave){
                const w=this.wave;
                c.strokeStyle=rgba(s.echo?moon:sun,1-w.age/.48);c.lineWidth=5;
                c.beginPath();c.arc(w.x,w.y,w.radius,0,TAU);c.stroke();
            }
            if(this.hurt>0){
                const gr=c.createRadialGradient(640,360,195,640,360,730);
                gr.addColorStop(0,'#bb1b2500');gr.addColorStop(1,rgba('#f12145',this.hurt));
                c.fillStyle=gr;c.fillRect(0,0,1280,720);this.hurt-=dt;
            }
            if(this.fade>0){c.fillStyle=rgba('#070a1d',this.fade/.28);c.fillRect(0,0,1280,720);this.fade-=dt}
            this.hud(c,g);
        }
        hud(c,g){
            const s=g.s;
            for(let i=0;i<g.life;i++)relic(c,'heart',40+i*40,35,39,i>=s.hp);
            for(let i=0;i<3;i++)relic(c,'ring'+i,37+i*35,78,33,!s.rings[i]);
            if(g.boss){
                const f=g.boss;
                c.fillStyle='#0c0f23ee';c.fillRect(407,58,466,16);
                c.fillStyle=f.layer?moon:sun;c.fillRect(410,61,460*f.hp/f.max,10);
            }
        }
        village(c,t,echo){
            if(this.simple)return;
            for(let i=1;i<=36;i++){
                const phase=(t*.63+noise(i))%1,x=i%2?153+Math.sin(i*6.1)*124:917+Math.sin(i*8)*67;
                const y=i%2?675+Math.cos(i*13)*36:575+Math.cos(i*13)*91;
                if(phase<.26)star(c,x,y,Math.sin(phase*12)*3,echo?'#aaffff':'#fffed9');
            }
            if(echo){
                aura(c,620,253,75,'#68ffef',.22+.1*Math.sin(t*3));
                return;
            }
            for(let i=0;i<50;i++){
                const side=i%2?1:-1,k=(t*1.4+noise(i))%1;
                const x=616+side*(17+Math.sqrt(k)*39+Math.cos(i*4)*6),y=178+44*k*k;
                c.fillStyle=rgba('#d2feff',noise(i*3)*.95);c.fillRect(Math.floor(x),Math.floor(y),2,3);
            }
        }
    }
    return Stage;
})();
