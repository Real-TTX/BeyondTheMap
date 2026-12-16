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
    function shadow(c,x,y,width,hero,echo){
        c.save();c.translate(x,y);
        c.scale(width,width*.255);
        const grad=c.createRadialGradient(0,0,.06,0,0,1.08);
        grad.addColorStop(0,echo?'#080722d6':'#211427a8');
        grad.addColorStop(.58,echo?'#06092482':'#40253a70');grad.addColorStop(1,'#29132e00');
        c.fillStyle=grad;c.fillRect(-1.1,-1.1,2.2,2.2);c.restore();
        if(hero)oval(c,x,y-.6,width*.51,2.45,'#1d102867');
    }
    function warning(c,f,t){
        if(!f.windup&&!f.attack)return;
        const progress=f.windup?1-f.windup/f.windupMax:1;
        const x=f.x, y=f.y, fade=f.windup?.55+.4*progress:f.attack/.26;
        c.save();
        if(f.pattern==='slash'){
            oval(c,x,y,92,92,rgba('#dc303c',fade*.18));
            c.strokeStyle=rgba('#fc6650',fade);c.lineWidth=2;
            c.beginPath();c.arc(x,y,92,0,TAU);c.stroke();
            c.lineWidth=3;c.strokeStyle=rgba('#ffedac',fade);
            for(let i=0;i<4;i++){
                c.beginPath();c.arc(x,y,92*progress,i*TAU/4+t*2,i*TAU/4+t*2+1.14);c.stroke();
            }
        }else if(f.windup){
            c.translate(x,y-World.foeHeight(f)*.42);
            for(const a of f.angles){
                c.save();c.rotate(a);
                const len=165+progress*41;
                const ink=c.createLinearGradient(0,0,len,0);
                ink.addColorStop(0,rgba('#ffbefd',fade));ink.addColorStop(1,'#ff227a00');
                line(c,20,0,len,0,ink,2.5);
                const offset=30+progress*68;
                line(c,offset,-5,offset+7,0,'#ffb4eb');
                line(c,offset,5,offset+7,0,'#ffb4eb');
                c.restore();
            }
            aura(c,0,0,64,'#ff2b9e',fade*.85);
            star(c,0,0,6+progress*17,'#ffe2f8');
        }
        c.restore();
    }
    // Preserve a faint silhouette where a piece of scenery hides the path.
    const tree=new Path2D('M343 472L364 456L382 457L387 436L404 435L417 418L442 419L451 432L485 430L496 447L515 450L521 465L541 479L546 504L533 522L517 522L514 542L472 547L456 564L456 596L469 613L411 610L421 555L397 549L378 536L351 537L331 522L331 499L321 485Z');
    const monument=new Path2D('M609 180L611 159A41 41 0 1 1 625 159L627 180L650 184L649 212L594 212L594 188Z');
    function occlude(c,p,img){
        let shape;
        if(p.x>286&&p.x<581&&p.y>415&&p.y<583)shape=tree;
        else if(p.x>529&&p.x<698&&p.y>75&&p.y<196)shape=monument;
        if(!shape)return;
        c.save();c.clip(shape);c.globalAlpha=.72;c.drawImage(img,0,0,1280,720);c.restore();
    }
    function wavefront(c,w,col){
        const fade=1-w.age/.57,r=w.radius;
        c.save();c.translate(w.x,w.y);
        for(let i=0;i<3;i++){
            const radius=Math.max(1,r-i*(6+32*w.age));
            c.strokeStyle=rgba(col,fade*(i?.46:.87));c.lineWidth=i?1.4:2.6;
            c.beginPath();c.arc(0,0,radius,0,TAU);c.stroke();
        }
        for(let i=0;i<56;i++){
            c.rotate(TAU/56);
            const size=i%7?3:12;
            const d=r*(.86+.14*noise(i));
            star(c,0,d,size*fade,rgba('#fffefa',fade));
        }
        c.restore();
    }
    class Stage {
        constructor(canvas,base,images) {
            this.c=canvas.getContext('2d');
            this.bg=new Landscape(base,images);
            this.t=0;this.dust=[];this.step=0;this.particles=[];this.wave=null;this.fade=0;this.hurt=0;
            this.simple=matchMedia('(prefers-reduced-motion: reduce)').matches;
        }
        pulse(d){if(!this.simple)this.wave={...d,radius:1,age:0}}
        burst({x,y,color,n}){
            for(let i=0;i<n;i++){
                const a=Math.random()*TAU,r=35+Math.random()*168;
                this.particles.push({x,y,color,vx:Math.cos(a)*r,vy:Math.sin(a)*r-55,life:.27+Math.random()*.38});
            }
        }
        room(){this.particles=[];this.wave=null;this.fade=.32;this.bowTime=0;this.dust=[];this.step=0;this.hurt=0}
        render(g,dt){
            this.t+=dt;
            this.bowTime=Math.max(0,(this.bowTime||0)-dt);
            const c=this.c,t=this.t,s=g.s,p=g.p;
            if(this.wave){
                this.wave.age+=dt;
                this.wave.radius=1690*Math.pow(this.wave.age/.57,1.3);
                if(this.wave.age>=.57)this.wave=null;
            }
            c.clearRect(0,0,1280,720);
            this.bg.draw(c,g,this.simple?0:t,this.wave);
            if(g.side){c.fillStyle='#05082542';c.fillRect(0,0,1280,720)}
            c.save();c.translate(-Math.round(g.camera),0);
            if(s.room==='village'){
                this.village(c,t,s.echo);
                if(!this.simple)Atmosphere.draw(c,g,t,dt,false);
            }
            if(g.side){
                for(const a of g.plats)if(a.x+a.w>g.camera-24&&a.x<g.camera+1304)Passages.bridge(c,g,a,this.simple?0:t);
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
            this.tracks(c,g,dt);
            for(const a of g.points()){
                if(!a.flag||near?.id===a.id)continue;
                let x=a.x,y=a.y-35;
                if(a.id==='reward')y-=62;
                if(a.id==='market'){x=216;y=255}
                if(a.id==='mill'){x=986;y=246}
                if(a.id==='well'){x=617;y=128}
                if(a.id==='seal'||a.id==='pearl')continue;
                if(a.id==='market'&&s.pearl!==1&&Math.hypot(p.x-a.x,p.y-a.y)>226)continue;
                if(a.id==='mill'&&(!s.rings[0]||s.rings[1])&&p.x<800)continue;
                if(a.id==='forest'&&p.y<500&&g.progress<2)continue;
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
            for(const f of order)if(f!==p)warning(c,f,t);
            for(const actor of order){
                const hero=actor===p,h=hero?g.stepHeight:World.foeHeight(actor);
                const {x,y}=actor,air=hero&&g.side&&p.ground<0;
                if(x<g.camera-150||x>g.camera+1430)continue;
                if(!air)shadow(c,x,y,h*.33,hero,s.echo);
                else{
                    const landing=g.plats.find(a=>g.active(a)&&x>=a.x&&x<=a.x+a.w&&y<=a.y);
                    if(landing)shadow(c,x,landing.y,h*.24,false,s.echo);
                }
                if(!hero&&actor.kind==='boss'&&actor.layer!==Number(s.echo)){
                    aura(c,x,y-h/2,129,actor.layer?moon:sun,.56);
                    c.strokeStyle=actor.layer?moon:sun;c.lineWidth=3;
                    c.beginPath();c.arc(x,y-h*.5,108,0,TAU);c.stroke();
                }
                c.save();
                if(hero&&p.hurt>0&&!this.simple)c.globalAlpha=.69+.22*Math.sin(t*38);

                const swing=actor.windup?.44*(1-actor.windup/actor.windupMax):actor.attack?.45+.55*(1-actor.attack/.26):0;
                if(hero)Jules.draw(c,{...p,jumping:air,bowPose:this.bowTime>0},h,t,s.echo);
                else Actors.draw(c,actor.kind,Math.round(x),Math.round(y),h,actor.dir,t,!g.side,swing,actor.flash>.035);
                c.restore();
                if(!hero&&actor.hp<actor.max&&actor.kind!=='boss'){
                    c.fillStyle='#130f26';c.fillRect(x-24,y-h-15,48,7);
                    c.fillStyle='#ff8272';c.fillRect(x-22,y-h-13,44*actor.hp/actor.max,3);
                }
            }
            if(s.room==='village'){
                if(!this.wave)occlude(c,p,this.bg.images[g.scene]);
                if(!this.simple)Atmosphere.draw(c,g,t,dt,true);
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
            if(this.wave)wavefront(c,this.wave,s.echo?moon:sun);
            if(this.hurt>0){
                const gr=c.createRadialGradient(640,360,195,640,360,730);
                gr.addColorStop(0,'#bb1b2500');gr.addColorStop(1,rgba('#f12145',this.hurt));
                c.fillStyle=gr;c.fillRect(0,0,1280,720);this.hurt-=dt;
            }
            if(this.fade>0){c.fillStyle=rgba('#070a1d',this.fade/.32);c.fillRect(0,0,1280,720);this.fade-=dt}
            this.hud(c,g);
        }
        hud(c,g){
            const s=g.s;
            if(g.boss){
                const f=g.boss;
                const x=445,y=59,w=390,col=f.layer?moon:sun;
                c.save();c.textAlign='center';
                c.font='700 18px Cinzel, Georgia';c.fillStyle='#fff0cc';
                c.shadowColor='#080c22';c.shadowBlur=6;
                c.fillText('Der Kartograf',640,46);
                c.fillStyle='#0c0f23ee';c.fillRect(x-4,y-4,w+8,17);
                c.strokeStyle='#e7c486';c.lineWidth=1;c.strokeRect(x-3,y-3,w+6,15);
                c.fillStyle=col;c.fillRect(x,y,w*f.hp/f.max,9);
                for(const frac of [0,1/3,2/3,1])star(c,x+w*frac,y+4,frac===0||frac===1?10:6,'#ffe6a3');
                c.restore();
            }
        }
        tracks(c,g,dt){
            if(this.simple)return;
            const p=g.p;
            this.step-=dt;
            if(p.moving&&(!g.side||p.ground>=0)&&this.step<=0){
                this.step=.135;
                for(let i=0;i<4;i++)this.dust.push({x:p.x+Math.random()*18-9,y:p.y-2,life:.36,dx:Math.random()*44-22});
            }
            for(const mote of this.dust){
                mote.life-=dt;mote.x+=dt*mote.dx;mote.y-=dt*16;
                if(mote.life>0){
                    const a=mote.life/.36;
                    if(g.s.echo)star(c,mote.x,mote.y,2.5*a,rgba('#82faff',a*.8));
                    else oval(c,mote.x,mote.y,6-4*a,4-2*a,rgba('#ffe5a7',a*.6));
                }
            }
            this.dust=this.dust.filter(m=>m.life>0);
        }
        village(c,t,echo){
            if(this.simple)return;
            for(let i=1;i<=36;i++){
                const phase=(t*.63+noise(i))%1,x=i%2?153+Math.sin(i*6.1)*124:917+Math.sin(i*8)*67;
                const y=i%2?675+Math.cos(i*13)*36:575+Math.cos(i*13)*91;
                if(phase<.26)star(c,x,y,Math.sin(phase*12)*3,echo?'#aaffff':'#fffed9');
            }
            // Falling water at the spillway and small impact rings below it.
            for(let i=0;i<33;i++){
                const v=noise(i*9), k=(t*(.86+.45*v)+noise(i))%1;
                const x=1170+28*v+5*Math.sin(i*1.6+k),y=319+84*k*k;
                line(c,x,y,x-.5,y+1+8*k,rgba('#e6ffff',k*.8),1.25);
                if(k>.82)oval(c,x,398+(i%5)*2,12*(k-.8)*4,1,'#d4ffff78');
            }
            for(let i=0;i<4;i++){
                const q=(t*.48+i*.25)%1;
                c.beginPath();c.ellipse(1178,404,q*44,q*13,0,0,TAU);
                c.strokeStyle=rgba('#e1ffff',.5*(1-q));c.lineWidth=1.5;c.stroke();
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
