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
    // Trace the ground at Jules' feet. Each closed contour toggles the floor, so
    // the well can cut a hole in the square and the mill can become an island.
    function floor(...contours){
        return contours.flatMap(points=>points.map(([x,y],i)=>{
            const [bx,by]=points[(i+1)%points.length],dx=bx-x,dy=by-y;
            return {x,y,bx,by,dx,dy,length2:dx*dx+dy*dy};
        }));
    }
    const north=[
        [604,46],[665,46],[704,87],[751,115],[746,128],[728,146],[726,175],
        [748,202],[775,218],[810,226],[806,258],[790,286],[755,329],
        [742,361],[748,383],[777,396]
    ];
    const mill=[
        [950,396],[963,381],[955,360],[970,351],[989,361],[1006,351],
        [1007,329],[1021,329],[1022,354],[1041,370],[1036,390],[1048,414],[1047,430]
    ];
    const quay=[
        [783,430],[750,444],[709,457],[683,489],[691,513],[676,544],
        [650,581],[648,622],[662,669],[683,706],[588,706],[576,651],
        [562,606],[535,580],[487,568],[449,578],[420,563],[398,585],
        [389,653],[352,653],[369,580],[337,550],[311,528],[331,506],
        [315,478],[285,458],[249,455],[228,468],[179,447],[138,441],
        [120,423],[81,419],[62,391],[28,368],[19,330],[19,184],[43,199]
    ];
    const market=[
        [40,253],[46,307],[70,348],[113,386],[159,405],[211,407],
        [248,397],[277,397],[301,378],[337,362],[334,328],[321,304],
        [330,289],[358,289],[380,311],[418,312],[448,307],[476,283],
        [478,255],[464,230],[473,207],[515,182],[539,152],[533,129],
        [512,109],[548,86],[586,66]
    ];
    const ruins=[
        [44,260],[48,327],[84,367],[112,388],[171,401],[212,394],
        [247,377],[299,372],[324,352],[372,345],[400,332],[398,320],
        [363,304],[332,295],[337,281],[355,282],[401,299],[439,315],
        [463,299],[462,259],[448,233],[451,202],[490,184],[538,159],
        [537,131],[512,110],[548,86],[586,66]
    ];
    const rim=[
        [617,166],[666,172],[694,185],[720,205],[737,233],
        [739,263],[714,290],[679,304]
    ];
    const flowers=[[562,304],[520,285],[500,252],[499,220],[529,191],[567,172]];
    const grounds={
        village:floor([...north,...mill,...quay,...market],
            [...rim,[646,312],[595,312],...flowers]),
        'village-e':floor(
            [...north,[831,396],[843,406],[841,423],[814,430],...quay,...ruins],
            [...mill,[970,430],[953,410]],
            [...rim,[654,304],[647,273],[617,267],[589,271],[582,304],...flowers]),
        forest:floor([
            [600,177],[682,177],[713,213],[772,229],[889,222],[982,206],
            [1068,224],[1113,250],[1129,313],[1165,373],[1160,415],[1135,472],
            [1139,537],[1106,608],[1034,627],[928,648],[785,650],[709,640],
            [691,702],[578,702],[543,650],[445,647],[315,634],[211,623],
            [181,562],[148,538],[112,483],[123,442],[102,385],[119,344],
            [155,306],[141,269],[198,226],[294,215],[410,228],[554,216]
        ]),
        boss:floor([
            [584,165],[695,165],[713,194],[825,183],[1003,193],[1149,219],
            [1137,270],[1183,341],[1176,373],[1146,409],[1190,502],[1177,534],
            [1139,580],[1056,611],[966,639],[797,639],[740,607],[695,633],
            [690,702],[591,702],[585,631],[547,607],[471,638],[263,637],
            [174,606],[107,546],[95,505],[126,405],[94,354],[138,272],
            [131,228],[249,195],[465,186],[565,194]
        ])
    };
    const ground=(room,echo)=>grounds[room==='village'?key(room,echo):room];
    function onFloor(edges,x,y){
        let inside=false;
        for(const e of edges){
            // Count a vertex once at most. Keep contact with an edge walkable
            // even after projecting a floating-point position onto that edge.
            if((e.y>y)!==(e.by>y) && x<e.x+(y-e.y)*e.dx/e.dy)inside=!inside;
            if((x-e.x)*(x-e.bx)<=1e-6 && (y-e.y)*(y-e.by)<=1e-6 &&
                Math.abs((x-e.x)*e.dy-(y-e.y)*e.dx)<1e-6)return true;
        }
        return inside;
    }
    function walk(room,echo,x,y){
        const edges=ground(room,echo);
        return !!edges && onFloor(edges,x,y);
    }
    function nearestEdge(edges,x,y,limit,from){
        let best=null, best2=limit*limit;
        for(const e of edges){
            let lo=0,hi=1;
            if(from){
                // Restrict the projection to the segment within one stride.
                // At a bend, the closest point on the *next* edge can be just
                // beyond that radius; clipping keeps the player sliding.
                const dx=from.x-e.x,dy=from.y-e.y;
                const span2=limit*limit*e.length2-(dx*e.dy-dy*e.dx)**2;
                if(span2<0)continue;
                const span=Math.sqrt(span2),center=dx*e.dx+dy*e.dy;
                lo=Math.max(0,(center-span)/e.length2);
                hi=Math.min(1,(center+span)/e.length2);
                if(lo>hi)continue;
            }
            const t=clamp(((x-e.x)*e.dx+(y-e.y)*e.dy)/e.length2,lo,hi);
            const px=e.x+t*e.dx,py=e.y+t*e.dy,d2=(px-x)**2+(py-y)**2;
            if(d2<best2){best2=d2;best={x:px,y:py}}
        }
        return best;
    }
    function move(edges,p,dx,dy){
        const distance=Math.hypot(dx,dy);
        if(!distance)return;
        // Slide along the contour instead of dropping an entire axis of input.
        // Small steps also prevent cutting through a corner in a slow frame.
        const steps=Math.ceil(distance/4),stride=distance/steps;
        for(let i=0;i<steps;i++){
            const x=p.x+dx/steps,y=p.y+dy/steps;
            if(onFloor(edges,x,y)){p.x=x;p.y=y;continue}
            const hit=nearestEdge(edges,x,y,stride+1e-6,p);
            if(!hit)break;
            p.x=hit.x;p.y=hit.y;
        }
    }
    // Ease a hit backwards over a few frames. Use the same walls as normal
    // movement and leave the controls active throughout the recoil.
    function push(actor,dx,dy,distance){
        const scale=distance/Math.max(1,Math.hypot(dx,dy));
        actor.recoil={x:dx*scale,y:dy*scale,left:1};
    }
    function recoil(edges,actor,dt){
        const r=actor.recoil;
        if(!r)return;
        const remaining=Math.max(0,r.left-dt/.14);
        const step=r.left**2-remaining**2;
        move(edges,actor,r.x*step,r.y*step);
        r.left=remaining;
        if(!remaining)actor.recoil=null;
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
        }else if(Number.isFinite(raw.x)&&Number.isFinite(raw.y)){
            // Older saves can be a few steps outside today's path or on a prop.
            if(walk(s.room,s.echo,raw.x,raw.y)){s.x=raw.x;s.y=raw.y}
            else Object.assign(s,nearestEdge(ground(s.room,s.echo),raw.x,raw.y,64));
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
            Object.assign(p,{x,y,dir:this.side?'right':'down',moving:false,ground:-1,vy:0,grace:0,jumps:0,buffer:0,inv:1.35,attack:0,cool:0,hurt:0,recoil:null});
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
                if(!s.won)this.spawn('boss',640,288,36,-1);
            }
            if(!initial){
                this.emit('room',room);this.sound('door');
                this.save();
            }
        }
        spawn(kind,x,y,hp,phase){
            this.foes.push({kind,x,y,hp,max:hp,phase,ox:x,oy:y,age:0,flash:0,
                cool:kind==='boss'?.52:1,layer:0,stage:1,dir:'down',attack:0,stun:0,dash:0,
                pattern:kind==='guard'?'slash':'ink',windup:0,windupMax:0,angles:[]});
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
                    if(!s.echo)return this.say('Jules',['Eine Treppe? Gestern konnte ich hier noch den Grund sehen.','Der Kompass wird warm. Ob ich die Stufen in der Echowelt betreten kann?'],'compass');
                    if(!s.visited.includes('well-e')){
                        this.enter('well',true);
                        this.say('Die Stimme im Brunnen',['Jules! Schau auf deine Karte. Wo unser Dorf war, ist schon ein Loch im Papier.','Der Kartograf radiert uns aus. Die drei Ringe können ihn aufhalten. Den ersten bewache ich hier unten.'],'compass');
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
            f.hp-=f.kind==='boss'?Math.min(dmg,2):dmg;f.flash=.14;
            if(f.kind!=='boss' && !this.side){
                // A well-timed hit interrupts ordinary foes, never the boss.
                f.stun=.22;f.windup=0;f.cool=Math.max(f.cool,.25);
                push(f,f.x-this.p.x,f.y-this.p.y,23);
            }
            this.burst(f.x,f.y-43,'#ffecb3',9);this.sound('hit');
            if(f.kind==='boss' && f.hp>0 && f.hp<=f.max*(3-f.stage)/3){
                f.stage++;f.layer=1-f.layer;
                f.age=f.x<640?Math.PI/2:-Math.PI/2;
                f.x=640+Math.sin(f.age)*300;f.y=f.oy;
                f.windup=f.dash=f.attack=0;f.cool=.65;this.shots=[];this.sound('boss');
                this.burst(f.x,f.y-67,f.layer?'#86fffc':'#ffce69',24);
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
        hurt(fall=false,source=null){
            const s=this.s,p=this.p;
            if(!fall&&p.inv>0)return;
            s.hp--;p.inv=1.35;p.hurt=.18;this.sound('hurt');this.emit('hurt');
            if(source&&!this.side){
                push(p,source.vx??p.x-source.x,source.vy??p.y-source.y,18);
                this.burst(p.x,p.y-this.stepHeight*.42,'#ff9887',9);
            }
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
        prepare(f){
            // Lock in targets here, not at release. The renderer uses the same
            // directions as the projectiles, so a last-second dodge is reliable.
            const p=this.p,boss=f.kind==='boss';
            const aim=Math.atan2(p.y-this.stepHeight*.42-(f.y-foeHeight(f)*.42),p.x-f.x);
            f.windup=f.windupMax=boss?[0,.8,.72,.65][f.stage]:f.kind==='guard'?.48:.6;
            if(f.pattern==='slash')return;
            if(!boss)f.angles=[aim];
            else if(f.stage===1)f.angles=[aim-.53,aim,aim+.53];
            else {
                const spokes=f.stage===2?5:8;
                f.angles=Array.from({length:spokes},(_,i)=>aim+i*Math.PI*2/spokes);
            }
        }
        release(f){
            f.attack=.26;
            if(f.pattern==='slash'){
                f.cool=.92;
                if(dist(f,this.p)<=92)this.hurt(false,f);
            }else{
                const boss=f.kind==='boss';
                for(const a of f.angles)this.ink(f,a,boss?190+f.stage*11:195);
                f.cool=boss?1.7-f.stage*.15:1.98;
                if(boss){f.dash=.63;this.sound('boss')}
            }
        }
        ai(dt){
            const p=this.p,s=this.s,room=s.room;
            for(const f of this.foes){
                if(s.room!==room)return;
                if(!this.active(f))continue;
                f.flash=Math.max(0,f.flash-dt);f.attack=Math.max(0,f.attack-dt);
                f.stun-=dt;f.cool-=dt;
                if(this.side){
                    f.age+=dt;
                    f.x=f.ox+Math.sin(f.age*1.9)*55;f.y=f.oy+Math.sin(f.age*2.7)*25;
                    if(dist(f,p)<54)this.hurt();
                    continue;
                }
                const edges=ground(s.room,s.echo);
                recoil(edges,f,dt);
                if(f.stun>0||f.attack>0)continue;
                if(f.windup>0){
                    f.windup=Math.max(0,f.windup-dt);
                    if(!f.windup)this.release(f);
                    continue;
                }
                f.dir=f.x>p.x?'left':'right';
                if(f.kind==='boss'){
                    // Briefly sweep across the arena after each volley, leaving
                    // Jules a still target during both the warning and recovery.
                    f.age+=dt*(f.dash>0?3.5:.66+.08*f.stage);
                    f.dash=Math.max(0,f.dash-dt);
                    f.x=640+Math.sin(f.age)*300;
                    f.y=f.oy+Math.sin(f.age*2)*74;
                    if(f.cool<=0)this.prepare(f);
                }else{
                    const d=dist(f,p),ranged=f.kind==='ink',reach=ranged?230:68;
                    if(d>reach){
                        const step=Math.min(d-reach,(ranged?88:112)*dt)/d;
                        move(edges,f,(p.x-f.x)*step,(p.y-f.y)*step);
                    }
                    if(f.cool<=0&&(ranged||dist(f,p)<=reach+1))this.prepare(f);
                }
            }
            for(const b of this.shots){
                b.x+=b.vx*dt;b.y+=b.vy*dt;b.life-=dt;
                if(b.own){
                    for(const f of this.foes)if(this.active(f)&&Math.hypot(f.x-b.x,f.y-foeHeight(f)*.40-b.y)<(f.kind==='boss'?70:40)){
                        b.life=0;this.damage(f,1+Number(s.rings[1]));break;
                    }
                }else if(Math.hypot(p.x-b.x,p.y-this.stepHeight*.42-b.y)<33){b.life=0;this.hurt(false,b)}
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
            p.hurt=Math.max(0,p.hurt-dt);
            if(this.side)dy=0;
            const len=Math.max(1,Math.hypot(dx,dy));
            dx/=len;dy/=len;
            const x=p.x,y=p.y;
            if((dx||dy)&&!p.attack)p.dir=Math.abs(dx)>Math.abs(dy)?(dx<0?'left':'right'):(dy<0?'up':'down');
            if(this.side)this.moveSide(dt,dx);
            else{
                const speed=(s.room==='village'?253:304)*dt;
                const edges=ground(s.room,s.echo);
                move(edges,p,dx*speed,dy*speed);
                recoil(edges,p,dt);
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
