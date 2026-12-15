'use strict';
// Logical stage 1280 × 720. All positions are footpoints, including collision tests.
const World = (() => {
    const rooms = {village:'Mühlendorf', well:'Brunnentiefe', mill:'Räderwerk', forest:'Sternenhain', boss:'Atlas der Leere'};
    const rings = ['Ring der Gezeiten','Ring der Glut','Ring des Hains'];
    const gifts = ['Ein zweiter Sprung trägt dich jetzt durch die Luft.','Deine Klinge und deine Lichtpfeile sind jetzt stärker.','Der Hain schenkt dir ein zusätzliches Herz.'];
    const vectors = {left:[-1,0],right:[1,0],up:[0,-1],down:[0,1]};
    const clamp = (v,lo,hi) => Math.min(hi,Math.max(lo,v));
    const dist = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
    const count = s => s.rings.filter(Boolean).length;
    const maxLife = s => 5 + Number(s.rings[2]) + Number(s.pearl === 2);
    const key = (room,echo) => room + (echo ? '-e' : '');
    const layouts = {
        // x, height of surface, width, dimension (-1 = both), horizontal travel
        well:[[0,562,306],[401,496,186,1],[705,440,250],[1065,378,185,0],
            [1350,455,223],[1710,382,162,1,37],[1980,322,205],[2300,415,340]],
        mill:[[0,547,255],[348,459,181,0],[646,388,206],[974,476,146,1,44],
            [1260,390,173],[1544,314,154,0],[1815,430,200],[2130,355,160,1,32],
            [2390,285,175],[2650,375,345]]
    };
    const platforms = (room,t) => (layouts[room]||[]).map(([x,y,w,phase=-1,travel=0],i) =>
        ({x:x+travel*Math.sin(t*1.6+i),y,w,phase,travel,i}));
    function inside(x,y,boxes) {
        return boxes.some(([a,b,c,d]) => x>=a && y>=b && x<=c && y<=d);
    }
    function walk(room,echo,x,y) {
        if(room==='village') {
            if (inside(x,y,[[344,318,770,447],[234,385,525,450],[85,403,330,450],
                [504,390,719,503],[537,460,682,557],[570,492,655,604],[587,570,655,706],
                [425,261,477,330],[459,155,507,285],[478,136,722,184],[545,39,680,145],
                [720,190,782,328],[776,219,800,285],[740,384,839,447],
                [978,383,1061,447],[970,348,1043,392],[1038,365,1070,391]])) return true;
            if (x>=838 && x<=981 && y>=393 && y<=447) return !echo;
            if (echo && x>=576 && x<=663 && y>=275 && y<=325) return true;
            return false;
        }
        if(room==='forest') return inside(x,y,[[146,238,1134,593],[199,212,1086,248],[560,171,725,238],[548,588,711,699],[254,584,1029,627]]);
        if(room==='boss') return inside(x,y,[[148,201,1132,599],[193,593,1080,620],[565,611,712,690],[600,169,710,203]]);
        return false;
    }
    const start = () => ({v:1,room:'village',echo:false,rings:[false,false,false],won:false,
        visited:['village'],hp:5,potion:1,pearl:0,seals:[false,false],x:622,y:444,
        checkpoint:0,weapon:'sword',time:0});
    function readSave(raw) {
        if(!raw || raw.v!==1 || !Object.hasOwn(rooms,raw.room) ||
            !Array.isArray(raw.rings) || raw.rings.length!==3 || !Array.isArray(raw.visited)) return null;
        const s=start();
        s.rings=raw.rings.map(r=>r===true);
        s.won=raw.won===true && count(s)===3;
        s.room=raw.room==='boss' && count(s)!==3 ? 'forest' : raw.room;
        s.echo=!!raw.echo;
        s.visited=[...new Set(raw.visited.filter(v=>typeof v==='string' && Object.hasOwn(rooms,v.replace(/-e$/,''))))];
        s.seals=[0,1].map(i=>!!raw.seals?.[i]);
        s.pearl=[1,2].includes(raw.pearl)?raw.pearl:0;
        s.weapon=raw.weapon==='bow' && count(s)>0 ? 'bow':'sword';
        s.potion=raw.potion===1?1:0;
        s.hp=clamp(Math.round(Number(raw.hp)||5),1,maxLife(s));
        s.time=clamp(Number(raw.time)||0,0,1e8);
        if(layouts[s.room]){
            const p=platforms(s.room,0)[raw.checkpoint];
            if(p?.phase===-1) s.checkpoint=p.i;
        }else if(Number.isFinite(raw.x)&&Number.isFinite(raw.y)&&walk(s.room,s.echo,raw.x,raw.y)){
            s.x=raw.x;s.y=raw.y;
        }
        return s;
    }

    class Adventure {
        constructor(emit=()=>{},saved=null) {
            this.emit=emit;
            this.s=readSave(saved)||start();
            this.t=0;
            this.p={x:this.s.x,y:this.s.y,vy:0,dir:'down',moving:false,ground:-1,grace:0,jumps:0,buffer:0,inv:0,attack:0,cool:0};
            this.enter(this.s.room,this.s.echo,this.s.x,this.s.y,true);
        }
        get side(){return !!layouts[this.s.room]}
        get width(){return this.s.room==='well'?2640:this.s.room==='mill'?2995:1280}
        get target(){return this.s.room==='well'?0:this.s.room==='mill'?1:2}
        get life(){return maxLife(this.s)}
        get bow(){return count(this.s)>0}
        get scene(){return key(this.s.room,this.s.echo)}
        get stepHeight(){return this.side ? 94 : this.s.room==='village'?115:99}
        get camera(){return this.side ? clamp(this.p.x-465,0,this.width-1280):0}
        get last(){return this.plats.at(-1)}
        get boss(){return this.foes.find(f=>f.kind==='boss')}
        get progress(){return count(this.s)}
        sound(id){this.emit('fx',id)}
        note(message){this.emit('note',message)}
        say(speaker,lines,icon){this.emit('dialogue',{speaker,lines,icon})}
        burst(x,y,color='#ffe886',n=16){this.emit('burst',{x,y,color,n})}
        save(){this.emit('save',this.snapshot())}
        snapshot(){
            const s=structuredClone(this.s);
            if(!this.side){s.x=this.p.x;s.y=this.p.y}
            return s;
        }
        visit(){
            if(!this.s.visited.includes(this.scene))this.s.visited.push(this.scene);
        }
        enter(room,echo,x,y,initial=false) {
            const s=this.s,p=this.p;
            if(!initial) s.checkpoint=0;
            s.room=room;s.echo=echo;
            this.plats=platforms(room,this.t);
            this.shots=[];this.foes=[];this.cool=0;this.nextStep=0;
            this.visit();
            Object.assign(p,{x,y,dir:this.side?'right':'down',moving:false,ground:-1,vy:0,grace:0,jumps:0,buffer:0,inv:1.35,attack:0,cool:0});
            if(this.side){
                this.respawn();
                if(!s.rings[this.target]){
                    this.spawn('ink',room==='mill'?820:886,room==='mill'?305:358,2,-1);
                    this.spawn('ink',room==='mill'?1960:2120,room==='mill'?348:239,2,-1);
                }
            }else if(room==='forest'){
                if(!s.rings[2]) {
                    for(let i=0;i<2;i++)if(!s.seals[i]){
                        let x=i?943:338;
                        this.spawn('guard',x,340,3,i);
                        this.spawn('ink',i?740:525,273,2,i);
                    }
                }
            }else if(room==='boss'){
                s.echo=false;this.visit();
                p.x=640;p.y=552;p.dir='up';
                if(!s.won)this.spawn('boss',640,270,18,-1);
            }
            if(!initial){
                this.emit('room',room);this.sound('door');
                this.save();
            }
        }
        spawn(kind,x,y,hp,phase){
            this.foes.push({kind,x,y,hp,max:hp,phase,ox:x,oy:y,age:0,flash:0,cool:1.7,layer:0,dir:'down',attack:0,stun:0});
        }
        active(obj){return obj.phase===-1 || obj.phase===Number(this.s.echo)}
        respawn(){
            const plat=this.plats[this.s.checkpoint]||this.plats[0];
            Object.assign(this.p,{x:plat.x+plat.w/2,y:plat.y,ground:plat.i,vy:0,jumps:0,buffer:0,grace:.1,inv:1.2});
        }
        shift(){
            const p=this.p,s=this.s;
            if(this.cool>0)return;
            if(!this.side && !walk(s.room,!s.echo,p.x,p.y)){
                this.note('Kein Boden in der anderen Welt. Geh ein Stück zurück.');this.sound('blocked');return;
            }
            this.emit('shift',{x:p.x-this.camera,y:p.y-this.stepHeight*.5});
            s.echo=!s.echo;this.visit();this.cool=.55;p.inv=Math.max(p.inv,.24);
            if(this.side && p.ground>=0&&!this.active(this.plats[p.ground])){
                p.ground=-1;p.grace=.14;
            }
            this.shots=[];this.sound('switch');
            this.burst(p.x,p.y-40,s.echo?'#86fffc':'#ffce69',24);
            this.save();
        }
        jump(){
            if(this.side)this.p.buffer=.16;
        }
        heal(){
            if(this.s.hp===this.life){this.note('Alle Herzen sind voll.');return}
            if(!this.s.potion){this.note('Mara füllt am Markt deinen Trank auf.');return}
            this.s.hp=this.life;this.s.potion=0;this.sound('heal');this.burst(this.p.x,this.p.y-35,'#ffa5a1');this.save();
        }
        equip(weapon){
            if(weapon==='bow'&&!this.bow)return this.note('Dein erster Ring weckt den Lichtbogen.');
            this.s.weapon=weapon;this.sound('select');this.save();
        }
        seal(i){return {x:i?945:335,y:374}}
        chest(){return this.side?{x:this.last.x+this.last.w*.54,y:this.last.y}:{x:640,y:378}}
        points(){
            const s=this.s, a=[];
            const add=(id,x,y,label,r=80,flag=true)=>a.push({id,x,y,label,r,flag});
            if(s.room==='village'){
                add('well',619,302,s.echo?'In den Brunnen steigen':'Brunnen untersuchen',91);
                add('forest',620,663,'Zum Sternenhain',83);
                if(!s.echo){
                    add('market',246,371,'Mit Mara sprechen',107);
                    add('mill',1008,350,'Zur Mühle',84);
                }else{
                    if(s.pearl===0)add('pearl',137,431,'Perle aufheben',88);
                    add('ruin',1008,350,'Mühlenruine ansehen',78,false);
                }
            }else if(this.side){
                const c=this.chest();
                add('exit',61,this.plats[0].y,'Zurück ins Dorf',74);
                add('reward',c.x,c.y,s.rings[this.target]?'Zurück ins Dorf':'Truhe öffnen',112,!s.rings[this.target]);
            }else if(s.room==='forest'){
                add('exit',630,669,'Zurück ins Dorf',89);
                add('vault',640,190,s.won?'Sternentor ansehen':'Sternentor betreten',73);
                if(!s.rings[2]){
                    let i=Number(s.echo),b=this.seal(i);
                    if(!s.seals[i]) add('seal',b.x,b.y,'Siegel berühren',87,!this.foes.some(f=>this.active(f)));
                    if(s.seals.every(Boolean))add('reward',640,378,'Truhe öffnen',92);
                }
            }else if(s.room==='boss'){
                add('retreat',640,671,'Zum Sternenhain',72);
            }
            return a;
        }
        near(){
            return this.points().filter(a=>dist(a,this.p)<=a.r && (!this.side||this.p.ground>=0))
                .sort((a,b)=>dist(a,this.p)-dist(b,this.p))[0];
        }
        act(){
            const here=this.near(),s=this.s;
            if(!here){this.note(this.goal());return}
            switch(here.id){
                case 'well':
                    if(!s.echo)return this.say('Jules',['Der Kompass zittert. Im Wasser sehe ich Stufen, die hier gar nicht sein dürften …','Ich wechsle mit dem Kompass [Q] in die Echowelt. Vielleicht finde ich dort einen Weg hinunter.'],'compass');
                    if(!s.visited.includes('well-e')){
                        this.enter('well',true);
                        this.say('Die Stimme im Brunnen',['Jules, der Kartograf löscht unser Dorf aus seinem Atlas. Nur drei Ringe können es retten. Einer liegt hier, einer unter der Mühle und einer im Sternenhain.'],'compass');
                    }else this.enter('well',true);
                    break;
                case 'market':
                    s.hp=this.life;s.potion=1;this.sound('heal');
                    if(s.pearl===1){
                        s.pearl=2;s.hp=this.life;
                        this.say('Mara',['Die Perle meines Vaters! Sein Boot ist vor Jahren verschwunden. Du hast mir ein Stück von ihm zurückgebracht.','Nimm dieses Herz, Jules. Es wird dich in beiden Welten schützen.'],'heart');
                    }else this.say('Mara',s.pearl===2?['Ich habe deinen Trank aufgefüllt. Komm jederzeit wieder, Jules.']:['Der Kartograf streicht unser Dorf aus seinem Atlas. Nur die drei Ringe halten die Welt zusammen. Suche im Brunnen, in der Mühle und im Sternenhain.','In der Echowelt liegt am Kai noch das Wrack meines Vaters. Falls du dort seine Perle findest, bring sie mir bitte.','Hier, dein Heiltrank ist wieder voll. Drücke H, wenn deine Herzen schwinden.'],'potion');
                    this.save();break;
                case 'pearl':
                    s.pearl=1;this.sound('chest');this.say('Die Muschelperle',['Zwischen den Planken des Wracks liegt eine schimmernde Perle. Mara am Markt erkennt sie bestimmt.'],'pearl');this.save();break;
                case 'ruin':
                    this.say('Jules',['Die Mühle ist eingestürzt. Wenn ich hier in die Vorderwelt wechsle, müsste der Eingang wieder frei sein.'],'compass');break;
                case 'mill':this.enter('mill',false);break;
                case 'forest':this.enter('forest',s.echo,635,567);break;
                case 'seal':{
                    if(this.foes.some(f=>this.active(f)))return this.note('Besiege zuerst die Wächter dieses Siegels.');
                    const i=Number(s.echo);s.seals[i]=true;this.sound('chest');this.burst(here.x,here.y,'#84ffe0',29);
                    this.note(s.seals.every(Boolean)?'Die Truhe auf dem Stern ist erschienen.':'Das zweite Siegel liegt in der anderen Welt.');
                    this.save();break;
                }
                case 'vault':
                    if(s.won)return this.say('Jules',['Die Sterne stehen still. Auf der Karte liegt unser Dorf wieder am Meer.'],'compass');
                    if(this.progress<3)return this.note('Das Tor braucht alle drei Ringe. '+this.progress+' von 3 gefunden.');
                    if(!s.echo)return this.note('Wechsle am Tor in die Echowelt.');
                    this.enter('boss',false,640,552);
                    this.say('Der Kartograf',['Ich habe jede Küste vermessen. Was auf meiner Karte fehlt, gehört nicht in diese Welt.','Dein Dorf ist schon fast verschwunden, Jules. Dein Kompass wird dich hier nicht retten.'],'compass');break;
                case 'retreat':this.enter('forest',true,637,278);break;
                case 'reward':
                    if(!s.rings[this.target]){
                        let k=this.target;s.rings[k]=true;s.hp=this.life;s.potion=1;
                        this.sound('ring');this.burst(here.x,here.y-30,'#ffe382',40);
                        const lines=[gifts[k]+' Deine Herzen und der Trank sind aufgefüllt.'];
                        if(this.progress===1)lines.push('Der Lichtbogen erwacht. Mit K verschießt du Lichtpfeile. Im Inventar kannst du ihn als Hauptwaffe wählen.');
                        if(this.progress===3)lines.push('Die drei Ringe leuchten. Im Norden des Sternenhains öffnet sich das Tor zum Kartografen in der Echowelt.');
                        if(this.side)this.home();
                        this.say(rings[k],lines,'ring'+k);this.save();
                    }else this.home();
                    break;
                case 'exit':this.home();break;
            }
        }
        home(){
            const room=this.s.room;
            if(room==='well')this.enter('village',true,620,393);
            else if(room==='mill')this.enter('village',false,1000,414);
            else this.enter('village',this.s.echo,620,563);
        }
        goal(){
            const s=this.s;
            if(s.won)return 'Mühlendorf ist gerettet. Erkunde beide Welten.';
            if(this.side){
                if(s.rings[this.target])return 'Der Ring gehört dir. Am Ausgang geht es zurück.';
                if(this.p.ground>=0){
                    const next=this.plats[this.p.ground+1];
                    if(next&&!this.active(next))return 'Wechsle vor dem Sprung mit Q die Welt.';
                }
                return 'Springe mit der Leertaste nach rechts. Q macht gestrichelte Stege fest.';
            }
            if(s.room==='boss')return this.boss?.layer!==Number(s.echo)?'Der Kartograf weicht aus. Wechsle die Welt!':'Triff den Kartografen und weiche der Tinte aus.';
            if(s.room==='forest'){
                if(!s.rings[2]){
                    if(s.seals.every(Boolean))return 'Öffne die Truhe auf dem Stern.';
                    if(s.seals[Number(s.echo)])return 'Wechsle die Welt für das zweite Siegel.';
                    const where=s.echo?'rechte':'linke';
                    return this.foes.some(f=>this.active(f))?'Besiege die Wächter des Hains.':'Berühre das '+where+' Siegel.';
                }
                return this.progress===3?'Betritt das Sternentor im Norden in der Echowelt.':'Kehre im Süden ins Dorf zurück.';
            }
            if(!s.rings[0])return s.echo?'Steige am Dorfbrunnen in die Tiefe.':'Wechsle am Brunnen mit Q in die Echowelt.';
            if(!s.rings[1])return s.echo?'Wechsle zur Vorderwelt und überquere die Brücke.':'Überquere die Brücke zur Mühle im Osten.';
            return 'Folge dem Weg nach Süden zum Sternenhain.';
        }
        strike(weapon=this.s.weapon){
            const p=this.p;
            if(p.cool>0)return;
            const ranged=weapon==='bow';
            if(ranged&&!this.bow){this.note('Der erste Ring weckt den Lichtbogen.');return}
            const enemies=this.foes.filter(f=>this.active(f)).sort((a,b)=>dist(a,p)-dist(b,p));
            const target=enemies[0], dx=target?target.x-p.x:0,dy=target?target.y-p.y:0;
            if(target&&(ranged||dist(target,p)<146)){
                p.dir=this.side || Math.abs(dx)>Math.abs(dy)?(dx<0?'left':'right'):(dy<0?'up':'down');
            }
            p.cool=ranged?.50:.34;p.attack=ranged?0:.27;
            this.sound(ranged?'shoot':'attack');
            if(ranged){
                const [vx,vy]=vectors[p.dir];
                const angle=target?Math.atan2(dy-foeHeight(target)*.40+this.stepHeight*.48,dx):Math.atan2(vy,vx);
                this.shots.push({x:p.x,y:p.y-this.stepHeight*.48,vx:Math.cos(angle)*800,vy:Math.sin(angle)*800,life:1.5,own:true});
            }else for(const f of enemies){
                if(dist(f,p)<(f.kind==='boss'?151:126))this.damage(f,2+Number(this.s.rings[1]));
            }
        }
        damage(f,dmg){
            if(f.kind==='boss'&&f.layer!==Number(this.s.echo)){
                this.sound('blocked');this.note('Wechsle die Welt, um seinen Schild zu durchbrechen.');return;
            }
            f.hp-=f.kind==='boss'?Math.min(dmg,2):dmg;f.flash=.12;f.stun=.19;
            this.burst(f.x,f.y-43,'#ffecb3',9);this.sound('hit');
            if(f.kind==='boss' && f.hp>0 && f.hp<=18-(f.stage||1)*6){
                f.stage=(f.stage||1)+1;f.layer=1-f.layer;
                f.age+=Math.PI/.95;f.x=1280-f.x;f.cool=.72;this.shots=[];this.sound('boss');
                this.note(f.layer?'Er flieht in die Echowelt!':'Folge ihm in die Vorderwelt!');
            }
            if(f.hp>0)return;
            this.foes=this.foes.filter(e=>e!==f);this.burst(f.x,f.y-42,'#94ecfb',24);
            if(f.kind==='boss'){
                this.s.won=true;this.shots=[];this.s.hp=this.life;
                this.enter('village',false,622,444);
                this.sound('win');this.emit('won');
            }else if(this.s.room==='forest'&&!this.foes.some(e=>this.active(e)))this.note(this.goal());
        }
        hurt(fall=false){
            const s=this.s,p=this.p;
            if(!fall&&p.inv>0)return;
            s.hp--;p.inv=1.35;this.sound('hurt');this.emit('hurt');
            if(s.hp<=0){
                s.hp=this.life;s.potion=1;
                this.enter('village',false,622,444);
                this.sound('fail');
                this.say('Wieder am Brunnen',['Dein Kompass hat dich zurückgebracht. Alle gefundenen Ringe und gelösten Siegel bleiben erhalten.'],'heart');
            }else if(fall){this.respawn();this.note('Zurück am letzten festen Steg.')}
        }
        moveSide(dt,dx){
            const p=this.p,s=this.s,old=this.plats;
            this.plats=platforms(s.room,this.t);
            if(p.ground>=0){
                const a=this.plats[p.ground];
                p.x+=a.x-old[p.ground].x;p.grace=.12;
            }else p.grace-=dt;
            p.x=clamp(p.x+dx*dt*339,30,this.width-30);
            const ground=this.plats[p.ground];
            if(ground&&(p.x<ground.x-10||p.x>ground.x+ground.w+10))p.ground=-1;
            if(p.buffer>0&&(p.grace>0||(s.rings[0]&&p.jumps<2))){
                p.jumps=p.grace>0?1:2;p.vy=-682;p.ground=-1;p.buffer=p.grace=0;
                this.burst(p.x,p.y,'#ccf6ff',7);this.sound('jump');
            }
            p.buffer-=dt;
            if(p.ground>=0)return;
            const prev=p.y;
            p.vy+=1570*dt;p.y+=p.vy*dt;
            if(p.vy>=0)for(const a of this.plats){
                if(this.active(a)&&p.x>=a.x-10&&p.x<=a.x+a.w+10&&prev<=a.y+.01&&p.y>=a.y){
                    p.ground=a.i;p.y=a.y;p.vy=0;p.jumps=0;this.burst(p.x,p.y,'#e3cf9d',5);
                    if(a.phase===-1&&s.checkpoint!==a.i){s.checkpoint=a.i;this.save()}
                    break;
                }
            }
            if(p.y>775)this.hurt(true);
        }
        ai(dt){
            const p=this.p,s=this.s;
            for(const f of this.foes){
                if(!this.active(f))continue;
                f.flash=Math.max(0,f.flash-dt);f.stun-=dt;f.age+=dt;f.cool-=dt;
                const d=dist(f,p)||1;
                f.dir=f.x>p.x?'left':'right';
                if(f.kind==='boss'){
                    f.x=640+Math.sin(f.age*.95)*305;
                    f.y=305+Math.sin(f.age*1.55)*70;
                    if(f.cool<0){
                        const n=f.hp<=6?9:6;
                        for(let i=0;i<n;i++)this.ink(f,i*Math.PI*2/n+f.age*.7,155);
                        this.ink(f,Math.atan2(p.y-48-(f.y-68),p.x-f.x),262);
                        f.cool=f.hp<=6?1.82:2.4;this.sound('boss');
                    }
                } else if(this.side){
                    f.x=f.ox+Math.sin(f.age*1.9)*55;f.y=f.oy+Math.sin(f.age*2.7)*25;
                } else if(f.stun<=0){
                    const ranged=f.kind==='ink';
                    const step=(ranged?88:98)*dt/d;
                    if(d>(ranged?230:12)){f.x+=(p.x-f.x)*step;f.y+=(p.y-f.y)*step}
                    if(ranged&&f.cool<=0){
                        this.ink(f,Math.atan2(p.y-47-(f.y-35),p.x-f.x),195);
                        f.cool=2.6;
                    }
                }
                if(dist(f,p)<(f.kind==='boss'?71:54)&&f.stun<=0)this.hurt();
            }
            for(const b of this.shots){
                b.x+=b.vx*dt;b.y+=b.vy*dt;b.life-=dt;
                if(b.own){
                    for(const f of this.foes)if(this.active(f)&&Math.hypot(f.x-b.x,f.y-foeHeight(f)*.40-b.y)<(f.kind==='boss'?70:40)){
                        b.life=0;this.damage(f,1+Number(s.rings[1]));break;
                    }
                }else if(Math.hypot(p.x-b.x,p.y-this.stepHeight*.42-b.y)<33){b.life=0;this.hurt()}
            }
            this.shots=this.shots.filter(b=>b.life>0);
        }
        ink(f,a,speed){
            this.shots.push({x:f.x,y:f.y-foeHeight(f)*.42,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,own:false,life:5});
        }
        tick(dt,dx=0,dy=0){
            const p=this.p,s=this.s;
            this.t+=dt;s.time+=dt;
            this.cool-=dt;p.inv-=dt;p.attack=Math.max(0,p.attack-dt);p.cool-=dt;
            if(this.side)dy=0;
            const len=Math.max(1,Math.hypot(dx,dy));
            dx/=len;dy/=len;
            const x=p.x,y=p.y;
            if((dx||dy)&&!p.attack)p.dir=Math.abs(dx)>Math.abs(dy)?(dx<0?'left':'right'):(dy<0?'up':'down');
            if(this.side)this.moveSide(dt,dx);
            else{
                const speed=(s.room==='village'?253:304)*dt;
                if(walk(s.room,s.echo,p.x+dx*speed,p.y))p.x+=dx*speed;
                if(walk(s.room,s.echo,p.x,p.y+dy*speed))p.y+=dy*speed;
            }
            p.moving=Math.abs(x-p.x)+Math.abs(y-p.y)>.05;
            this.nextStep-=dt;
            if(p.moving&&(!this.side||p.ground>=0)&&this.nextStep<=0){
                this.sound('step');this.nextStep=.265;
            }
            this.ai(dt);
        }
    }
    function foeHeight(f){return f.kind==='boss'?178:f.kind==='guard'?94:76}
    return {Adventure,walk,readSave,rooms,rings,gifts,foeHeight,platforms,count};
})();
