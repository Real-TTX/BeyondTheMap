'use strict';
(() => {
    const $=id=>document.getElementById(id);
    const all=(selector,root=document)=>Array.from(root.querySelectorAll(selector));
    const onTouch=matchMedia('(any-pointer:coarse)').matches;
    const keys=new Set(), heldTouch=new Map(), images={};
    const pad={x:0,y:0,buttons:[]},touch={x:0,y:0,id:null};
    const inactive=()=>document.hidden||mode!=='play';
    const overlay=$('overlay'),body=$('body'),hud=$('hud'),title=$('title');
    let g,stage,saved,mode='title',speech,ready=false,previousMenu='title';
    let prev=performance.now(),accumulator=0,noticeLeft=0,refreshIn=0,lastPrompt='',lastZone='',lastHint='',seenAt=0;
    const step=1/120;
    let vitals='',needleAngle=0,zoneLeft=0;
    const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
    const faces={'Jules':'jules','Mara':'mara','Die Stimme im Brunnen':'spirit','Der Kartograf':'cartographer','Wieder am Brunnen':'jules'};
    function updateLife(){
        const s=g.s;
        const key=[s.hp,g.life,...s.rings].join('/');
        if(vitals===key)return;
        const previous=vitals?vitals.split('/'):null;
        vitals=key;
        $('hearts').innerHTML=Array.from({length:g.life},(_,i)=>item('heart',i>=s.hp)).join('');
        $('hearts').setAttribute('aria-label',s.hp+' von '+g.life+' Herzen');
        $('rings').innerHTML=s.rings.map((found,i)=>item('ring'+i,!found)).join('');
        $('rings').setAttribute('aria-label',g.progress+' von drei Ringen');
        icons($('vitals'));
        all('#rings canvas').forEach((el,i)=>el.classList.toggle('empty',!s.rings[i]));
        if(previous){
            all('#hearts canvas').forEach((el,i)=>{
                if((i<s.hp)!==(i<+previous[0]))el.classList.add(i<s.hp?'gained':'lost');
            });
        }
    }
    function compass(){
        const s=g.s, p=g.p;
        let target;
        if(s.room==='village')target=s.won?null:!s.rings[0]?[619,302]:!s.rings[1]?[1008,350]:[620,663];
        if(g.side)target=s.rings[g.target]?[61,g.plats[0].y]:[g.chest().x,g.chest().y];
        if(s.room==='forest'){
            const index=s.seals[Number(s.echo)]?Number(!s.echo):Number(s.echo);
            const seal=g.seal(index);
            if(s.rings[2])target=g.progress===3?[640,190]:[630,669];
            else target=s.seals.every(Boolean)?[640,378]:[seal.x,seal.y];
        }
        if(g.boss)target=[g.boss.x,g.boss.y];
        const angle=target?Math.atan2(target[0]-p.x,p.y-target[1]):0;
        const diff=angle-needleAngle;
        needleAngle+=Math.atan2(Math.sin(diff),Math.cos(diff))*(reduceMotion?1:.155);
        const turn=Math.round(needleAngle*180/Math.PI);
        if(hud.dataset.direction!==String(turn)){
            hud.dataset.direction=turn;
            $('needle').style.transform='rotate('+turn+'deg)';
        }
    }
    const has=(...codes)=>codes.some(k=>keys.has(k));
    const icon=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>';
    const item=(id,muted=false)=>'<canvas data-item="'+id+'" '+(muted?'data-muted="1"':'')+'></canvas>';
    const button=(act,caption,cls='choice')=>'<button class="'+cls+'" data-do="'+act+'">'+caption+'</button>';
    const other=()=>g.s.weapon==='bow'?'sword':'bow';
    const plane=()=>g.s.echo?'Echowelt':'Vorderwelt';
    function paint(canvas,id,muted=false){
        canvas.width=canvas.height=96;
        relic(canvas.getContext('2d'),id,48,48,96,muted);
    }
    function icons(node){
        all('[data-item]',node).forEach(c=>paint(c,c.dataset.item,!!c.dataset.muted));
    }
    function soundLabel(){
        const enabled=Sound.enabled();
        for(const el of all('[data-do="sound"]')){
            el.title=enabled?'Ton ausschalten':'Ton einschalten';
            el.setAttribute('aria-label',el.title);
            el.innerHTML=icon(enabled?'sound':'silent')+(el.closest('#body')?(enabled?'Ton an':'Ton aus'):'');
        }
    }
    function updateFullscreen(){
        for(const el of all('[data-do="fullscreen"]')){
            el.hidden=!document.fullscreenEnabled;
            el.innerHTML=icon(document.fullscreenElement?'shrink':'expand')+(el.closest('#body')?'Vollbild':'');
        }
    }
    document.addEventListener('fullscreenchange',updateFullscreen);
    function focusOff(){
        if(document.activeElement instanceof HTMLElement)document.activeElement.blur();
    }
    function release(){
        keys.clear();heldTouch.clear();
        touch.x=touch.y=0;touch.id=null;$('stick').firstElementChild.style.transform='';
    }
    function panel(name,caption,html){
        release();mode=name;overlay.hidden=false;overlay.dataset.kind=name;
        $('heading').textContent=caption;body.innerHTML=html;icons(body);
        $('close').hidden=['dialogue','ending'].includes(name);
        $('title').inert=hud.inert=true;
        focusOff();
    }
    function close(){
        overlay.hidden=true;mode=g?'play':'title';$('title').inert=hud.inert=false;
        body.replaceChildren();focusOff();release();
        if(g)Sound.scene(g.s.room,g.s.echo);
    }
    function instructions(message){
        if(pad.buttons.length && !onTouch)return message
            .replace('mit der Leertaste','mit A').replace('Q macht','RB macht')
            .replaceAll('mit Q','mit RB').replace('Drücke H','Drücke LB').replace('Mit K','Mit Y');
        if(!onTouch)return message;
        return message.replace('Springe mit der Leertaste nach rechts.','Halte den Kreis nach rechts und tippe auf ↑.')
            .replace('Q macht','Der Kompass macht').replaceAll('mit Q','mit dem Kompass')
            .replace('dem Kompass [Q]','dem Kompass').replace('Drücke H','Nutze den Trank im Inventar')
            .replace('Mit K verschießt du Lichtpfeile.', 'Tippe auf den Bogen für Lichtpfeile.');
    }
    function note(message,seconds=3.4){
        const notice=$('notice');
        const text=instructions(message);
        notice.replaceChildren();
        for(const word of text.split(/(\b(?:WASD|Leertaste|Q|E|H|J|K)\b)/)){
            if(/^(?:WASD|Leertaste|Q|E|H|J|K)$/.test(word)){
                const key=document.createElement('kbd');key.textContent=word;notice.append(key);
            }else notice.append(word);
        }
        $('notice').hidden=!message;
        noticeLeft=message?seconds:0;
    }
    function events(type,value){
        switch(type){
            case 'fx':Sound.fx(value);if(value==='shoot'&&stage)stage.bowTime=.25;break;
            case 'save':saved=value;Journal.save(value);break;
            case 'note':note(value);break;
            case 'burst':stage.burst(value);break;
            case 'shift':stage.pulse(value);lastZone='';note('');break;
            case 'room':stage.room();lastZone='';note('');release();break;
            case 'hurt':stage.hurt=.55;break;
            case 'dialogue':
                // Let Jules settle into his idle pose while the conversation is open.
                g.p.moving=false;
                // Room changes can send dialogue before the next animation frame.
                if(stage.fade>0){stage.fade=0;stage.render(g,0);syncHud()}
                speech={...value,i:0};dialogue();break;
            case 'won':ending();break;
        }
    }
    function dialogue(){
        const {speaker,lines,i,icon:pic}=speech;
        overlay.classList.toggle('above',g.p.y>460);
        const face=faces[speaker]?'<div class="portrait '+faces[speaker]+'" aria-hidden="true"></div>':item(pic);
        const pages=lines.length>1?lines.map((_,n)=>'<i class="'+(n===i?'lit':'')+'"></i>').join(''):'';
        panel('dialogue',speaker,face+'<p id="words"></p><button id="more" data-do="next">'+pages+'<span>'+(i+1===lines.length?'Schließen':'Weiter')+'</span></button>');
        $('words').textContent=instructions(lines[i]);
    }
    function next(){
        if(++speech.i<speech.lines.length)dialogue();
        else {close();note(g.goal(),4)}
    }
    function begin(resume){
        if(!ready)return;
        Sound.start();Sound.fx('select');
        if(!stage)stage=new Stage($('scene'),$('ground'),images);
        g=new World.Adventure(events,resume?saved:null);
        stage.room();vitals='';title.hidden=true;hud.hidden=false;close();lastZone=lastHint='';lastPrompt='';$('action').hidden=true;
        Sound.scene(g.s.room,g.s.echo);refreshIn=10;
        if(!resume)g.save();
        if(!resume){
            const move=onTouch?'Bewege den Kreis links.':pad.buttons.length?'Laufe mit dem linken Stick.':'Laufe mit WASD zum Brunnen.';
            note('Jemand ruft nach dir! '+move,5);
        }
        else note(g.goal(),4);
        syncHud();
    }
    function menu(){
        if(g)g.save();
        g=null;hud.hidden=true;title.hidden=false;close();Sound.scene('village',false);readyTitle();
    }
    function readyTitle(){
        $('begin').disabled=!ready;
        $('begin').textContent=saved?'Fortsetzen':'Spiel beginnen';
        $('fresh').hidden=!saved;
        $('continueInfo').hidden=!saved;
        if(saved)$('continueInfo').textContent=World.rooms[saved.room]+'  ·  '+(saved.echo?'Echowelt':'Vorderwelt')+'  ·  '+saved.rings.filter(Boolean).length+' / 3 Ringe';
    }
    function pause(){
        g.save();
        panel('pause','Pause','<p id="objective"></p>'+button('back','Weiterspielen','primary')+
            button('help','Steuerung')+button('home','Zum Titelbild')+
            '<div class="inline"><button data-do="sound"></button><button data-do="fullscreen"></button></div>'+
            '<p class="muted" id="status"></p><a href="/" class="link">'+icon('back')+'MatGame</a>');
        $('objective').textContent=instructions(g.goal());$('status').textContent=Journal.status();soundLabel();updateFullscreen();
    }
    function help(){
        previousMenu=mode;
        const rows=[['WASD','Laufen'],['E','Interagieren'],['Q','Welt wechseln'],['Leertaste','Springen · seitlich'],
            ['J','Hauptwaffe'],['K','Zweitwaffe'],['H','Heiltrank'],['I','Inventar'],['M','Weltkarte'],['Esc','Pause']];
        panel('help','Steuerung','<div class="rows">'+rows.map(([k,a])=>'<div><kbd>'+k+'</kbd><span>'+a+'</span></div>').join('')+
            '</div><p class="muted">Gamepad · Linker Stick zum Laufen, A zum Springen oder Bestätigen, B zum Interagieren, X und Y für Waffen, RB für den Weltwechsel.</p>'+
            '<p class="muted">Am Touchscreen bewegst du Jules links. Rechts liegen die Aktionen. Der Kompass wechselt die Welt.</p>'+button('back','Zurück','primary'));
    }
    function inventory(){
        const s=g.s;
        const slot=(id,name,action,locked=false)=>'<button data-do="'+action+'" '+(locked?'disabled':'')+' aria-pressed="'+(s.weapon===id)+'">'+item(id,locked)+name+'</button>';
        panel('inventory','Jules’ Inventar','<div class="items">'+
            slot('sword','Klinge','sword')+slot('bow',g.bow?'Lichtbogen':'Verschlossen','bow',!g.bow)+
            slot('potion',s.potion?'Trank nutzen':'Leer','heal',!s.potion)+
            slot('compass','Weltwechsel','shift')+'</div>'+
            '<p class="muted">'+(onTouch?'Tippe auf eine Waffe, um sie auszurüsten.':'Wähle deine Hauptwaffe für J. Mit K nutzt du die zweite Waffe.')+'</p>'+
            '<div class="gifts">'+World.rings.map((name,i)=>'<div>'+item('ring'+i,!s.rings[i])+'<strong>'+name+'</strong>'+
                (s.rings[i]?['Doppelsprung','Stärkere Angriffe','Ein weiteres Herz'][i]:['Im Brunnen verborgen','Unter der Mühle verborgen','Im Sternenhain verborgen'][i])+'</div>').join('')+'</div>'+
            '<p class="muted">'+['Mara wartet am Markt.','Bring Mara die Muschelperle.','Maras Perle hat dir ein Herz geschenkt.'][s.pearl]+'</p>'+
            button('back','Zurück','primary'));
    }
    let mapEcho=false;
    function atlas(){
        panel('map','Weltkarte · '+(mapEcho?'Echowelt':'Vorderwelt'),
            '<canvas id="chart" width="960" height="500" aria-label="Karte der besuchten Orte"></canvas>'+
            '<div class="inline"><button data-do="flip">'+icon('atlas')+(mapEcho?'Vorderwelt':'Echowelt')+' ansehen</button><button data-do="back">Zurück</button></div>');
        ChartAtlas.draw($('chart').getContext('2d'),{...g.s,room:g.s.echo===mapEcho?g.s.room:'',echo:mapEcho});
    }
    function ending(){
        Sound.scene('ending',false);
        panel('ending','Jenseits des Kartenrands','<p>Der letzte Tintentropfen fällt. Unter Jules’ Händen zeichnet sich das Dorf wieder auf der Karte ab. Aus der Ferne hört er das Mühlrad.</p>'+
            '<p>Auf der Rückseite erscheint ein Satz in seiner eigenen Handschrift.</p><h3>„Hier beginnt mein nächstes Abenteuer.“</h3>'+
            '<p class="muted">Alle drei Ringe gefunden · Für Julian</p>'+button('back','Weiter erkunden','primary')+button('home','Zum Titelbild'));
    }
    function back(){
        if(mode==='dialogue')return next();
        if(mode==='help'&&previousMenu==='pause')return pause();
        if(mode==='play')return pause();
        close();
    }
    function command(act){
        if(act==='sound'){
            Sound.enabled(!Sound.enabled());Sound.start();soundLabel();
            try{localStorage.setItem('beyondthemap:audio',String(Sound.enabled()))}catch{}
            return;
        }
        if(act==='fullscreen'){
            if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});
            else document.documentElement.requestFullscreen?.().catch(()=>{});
            return;
        }
        if(act==='back')return back();
        if(act==='help')return help();
        if(act==='reload')return location.reload();
        if(act==='begin')return begin(!!saved);
        if(act==='home')return menu();
        if(act==='new')return panel('confirm','Neues Spiel','<p>Dein bisheriger Spielstand wird durch ein neues Abenteuer ersetzt.</p>'+button('back','Abbrechen','primary')+button('confirm','Neu beginnen'));
        if(act==='confirm')return begin(false);
        if(!g)return;
        if(act==='next')return next();
        if(act==='flip'){mapEcho=!mapEcho;return atlas()}
        if(mode==='inventory'){
            if(act==='sword'||act==='bow'){g.equip(act);return inventory()}
            if(act==='heal'||act==='shift')close();
        }
        if(act===mode)return close();
        if(mode!=='play')return;
        Sound.start();
        if(['map','inventory','pause'].includes(act))Sound.fx('menu');
        switch(act){
            case 'map':mapEcho=g.s.echo;atlas();break;
            case 'inventory':inventory();break;
            case 'pause':pause();break;
            case 'heal':g.heal();break;
            case 'shift':g.shift();break;
            case 'primary':g.strike();break;
            case 'secondary':g.strike(other());break;
            case 'jump':g.side?g.jump():g.strike();break;
            case 'act':interact();break;
            case 'hint':note(g.goal());break;
        }
    }
    function syncHud(){
        const s=g.s,near=g.near();
        updateLife();compass();Sound.position?.(g.p.x-g.camera,g.p.y);
        if(lastZone!==g.scene){
            lastZone=g.scene;hud.classList.toggle('echo',s.echo);$('zone').hidden=!!g.boss;
            zoneLeft=3.8;$('zone').classList.remove('settled');$('zone').setAttribute('role','status');
            $('place').textContent=s.room==='boss'?'Der Kartograf':World.rooms[s.room];
            $('plane').textContent=s.room==='boss'?'':plane();
            Sound.scene(s.room,s.echo);
            document.querySelector('#touch [data-do=jump]').hidden=!g.side;
            lastHint=g.goal();seenAt=g.t;
            if(!noticeLeft&&mode==='play'&&!near&&!g.boss)note(lastHint,3.8);
        }
        const label=near?.label||'';
        if(label!==lastPrompt){
            lastPrompt=label;$('action').hidden=!label;
            if(near&&s.room==='village'){
                note('');
                if(near.id==='well'&&!s.echo&&!s.rings[0])note(onTouch?'Tippe auf den Kompass für die Echowelt.':'Wechsle mit Q in die Echowelt.',3.4);
            }
            $('action').querySelector('span').textContent=label;
            $('action').querySelector('kbd').textContent=pad.buttons.length?'B':'E';
        }
        if(mode==='play'&&!noticeLeft&&!near&&g.t-seenAt>3){
            const hint=g.goal();
            if(lastHint!==hint){lastHint=hint;seenAt=g.t;note(hint,4.6)}
        }
        const cache=s.weapon+String(s.potion)+String(g.bow);
        if(hud.dataset.gear!==cache){
            hud.dataset.gear=cache;paint($('held'),s.weapon);paint($('tonic'),'potion',!s.potion);
            $('secondary').hidden=!g.bow;
            $('tonic').classList.toggle('empty',!s.potion);
            paint($('reserve'),other());paint($('other'),other());paint($('attack'),s.weapon);
            document.querySelector('#touch [data-do=secondary]').hidden=!g.bow;
        }
    }
    document.addEventListener('click',e=>{
        const target=e.target.closest('button');
        if(target?.dataset.do){
            if(target.closest('#touch')&&e.detail!==0)return;
            command(target.dataset.do);
        }else if(mode==='dialogue'&&e.target.closest('#panel'))next();
    });
    function cycle(dir){
        const buttons=all('button:not(:disabled),a',mode==='title'?title:body).filter(el=>el.offsetWidth>0);
        const i=buttons.indexOf(document.activeElement);
        if(buttons.length)buttons[(i+dir+buttons.length)%buttons.length].focus();
    }
    function accept(){
        if(mode==='dialogue')return next();
        const active=document.activeElement;
        if(active?.matches('button,a')&&active.offsetWidth)return active.click();
        if(mode==='title')return command('begin');
        if(mode==='confirm'||mode==='help'||mode==='ending'||mode==='pause'||mode==='map'||mode==='inventory')return back();
    }
    const bindings={KeyQ:'shift',ShiftLeft:'shift',ShiftRight:'shift',KeyH:'heal',KeyE:'act',Enter:'act',
        Space:'jump',KeyJ:'primary',KeyK:'secondary',KeyI:'inventory',KeyM:'map',KeyP:'pause',KeyF:'fullscreen',KeyT:'sound',KeyB:'hint'};
    window.addEventListener('keydown',e=>{
        const k=e.code;
        if(e.altKey||e.ctrlKey||e.metaKey)return;
        if(!bindings[k]&&!['Escape','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyW','KeyS','KeyA','KeyD'].includes(k))return;
        e.preventDefault();
        if(e.repeat)return;
        if(k==='Escape'){if(mode!=='title')back();return}
        if(mode!=='play'){
            if(k==='Enter'||k==='Space'||(k==='KeyE'&&mode==='dialogue'))accept();
            else if(k.startsWith('Arrow'))cycle(k==='ArrowUp'||k==='ArrowLeft'?-1:1);
            else if(bindings[k]===mode || ['KeyF','KeyT'].includes(k))command(bindings[k]);
            return;
        }
        keys.add(k);
        if(g.side&&(k==='KeyW'||k==='ArrowUp'))g.jump();
        if(bindings[k])command(bindings[k]);
    });
    window.addEventListener('keyup',e=>keys.delete(e.code));
    window.addEventListener('blur',release);
    document.addEventListener('visibilitychange',()=>{
        if(document.hidden&&mode==='play')pause();
        prev=performance.now();
    });
    window.addEventListener('pagehide',()=>{if(g)g.save()});
    // Touch: analog thumbstick, plus independently held attack buttons.
    const stick=$('stick');
    function moveStick(e){
        if(e.pointerId!==touch.id)return;
        const b=stick.getBoundingClientRect(),rx=(e.clientX-b.left-b.width/2)/(b.width*.29),ry=(e.clientY-b.top-b.height/2)/(b.height*.29);
        const l=Math.max(1,Math.hypot(rx,ry));
        touch.x=Math.abs(rx)>.15?rx/l:0;touch.y=Math.abs(ry)>.15?ry/l:0;
        stick.firstElementChild.style.transform='translate('+touch.x*60+'%,'+touch.y*60+'%)';
    }
    stick.onpointerdown=e=>{touch.id=e.pointerId;stick.setPointerCapture(e.pointerId);moveStick(e)};
    stick.onpointermove=moveStick;
    stick.onlostpointercapture=()=>{touch.x=touch.y=0;touch.id=null;stick.firstElementChild.style.transform=''};
    all('#touch button').forEach(el=>{
        el.onpointerdown=e=>{
            e.preventDefault();el.setPointerCapture(e.pointerId);
            heldTouch.set(e.pointerId,el.dataset.do);command(el.dataset.do);
        };
        el.onlostpointercapture=el.onpointercancel=e=>heldTouch.delete(e.pointerId);
    });
    const touchHeld=act=>heldTouch.size>0&&[...heldTouch.values()].includes(act);
    function gamepad(){
        let gp;
        try{gp=Array.from(navigator.getGamepads?.()||[]).find(p=>p?.connected)}
        catch{return}
        if(!gp){pad.x=pad.y=0;pad.buttons=[];return}
        const b=gp.buttons.map(bt=>bt.pressed),down=i=>b[i]&&!pad.buttons[i];
        const axis=i=>Math.abs(gp.axes[i])>.23?gp.axes[i]:0;
        pad.x=axis(0)+Number(!!b[15])-Number(!!b[14]);pad.y=axis(1)+Number(!!b[13])-Number(!!b[12]);
        if(mode==='play'){
            if(down(0))command(g.side?'jump':'act');
            if(down(1))command('act');
            if(down(4))command('heal');
            if(down(5))command('shift');
            if(down(8))command('map');
            if(down(9))command('pause');
            if(down(6))command('inventory');
        }else{
            if(down(0)||down(9))accept();
            if(down(1))back();
            if(down(12)||down(14))cycle(-1);
            if(down(13)||down(15))cycle(1);
        }
        pad.buttons=b;
    }
    function frame(ms){
        let dt=Math.min(.09,Math.max(0,(ms-prev)/1000));prev=ms;
        if(!document.hidden)gamepad();
        if(!inactive()){
            const dx=Number(has('ArrowRight','KeyD'))-Number(has('ArrowLeft','KeyA'))+pad.x+touch.x;
            const dy=Number(has('ArrowDown','KeyS'))-Number(has('ArrowUp','KeyW'))+pad.y+touch.y;
            accumulator+=dt;
            while(accumulator>=step&&mode==='play'){
                if(g.p.cool<=0){
                    if(has('KeyJ')||(!g.side&&has('Space'))||pad.buttons[2]||touchHeld('primary'))g.strike();
                    else if(g.bow&&(has('KeyK')||pad.buttons[3]||touchHeld('secondary')))g.strike(other());
                }
                g.tick(step,dx,dy);accumulator-=step;
            }
            if(noticeLeft>0){noticeLeft=Math.max(0,noticeLeft-dt);if(!noticeLeft)$('notice').hidden=true}
            if(zoneLeft>0){
                zoneLeft-=dt;
                if(zoneLeft<=0){$('zone').classList.add('settled');$('zone').removeAttribute('role')}
            }
            refreshIn-=dt;
            if(refreshIn<=0){g.save();refreshIn=15}
            stage.render(g,dt);syncHud();
        }else{
            accumulator=0;
            // Hair, water and wildlife stay in motion. Game time and enemies pause.
            if(mode==='dialogue'&&!document.hidden)stage.render(g,dt);
            if(mode==='pause'&&$('status')?.textContent!==Journal.status())$('status').textContent=Journal.status();
        }
        requestAnimationFrame(frame);
    }
    // Decode the starting map first. Keep both versions ready for an instant shift.
    const scenery={village:['village','village-e'],well:['well'],mill:['mill'],forest:['forest','forest-e'],boss:['boss']};
    const loading=new Map();
    function loadRoom(room,priority='high'){
        if(!loading.has(room)){
            const job=Promise.all(scenery[room].map(async id=>{
                if(images[id])return;
                const im=new Image();
                im.fetchPriority=priority;
                im.src='img/'+id+'.png';
                await im.decode();
                images[id]=im;
            }));
            loading.set(room,job);
            job.catch(()=>loading.delete(room));
        }
        return loading.get(room);
    }
    async function interact(){
        const id=g.near()?.id;
        const dest=id==='vault'&&g.s.echo&&g.progress===3&&!g.s.won?'boss':
            id==='retreat'?'forest':id==='well'&&!g.s.echo?null:id;
        if(!Object.hasOwn(scenery,dest)||scenery[dest].every(key=>images[key]))return g.act();
        panel('travel',World.rooms[dest],'<p role="status">Die Karte wird gezeichnet …</p>'+button('back','Zurück'));
        const pending=body.firstElementChild;
        try{
            await loadRoom(dest);
        }catch{
            pending.textContent='Der Ort konnte nicht geladen werden. Geh zurück und versuche es noch einmal.';
            return;
        }
        if(pending.isConnected){close();g.act()}
    }
    async function init(){
        for(let i=0;i<32;i++){
            const el=document.createElement('i');
            el.style.cssText='left:'+Math.random()*100+'%;top:'+(20+Math.random()*91)+'%;animation-delay:-'+Math.random()*12+'s;animation-duration:'+(5+Math.random()*7)+'s';
            $('sparks').appendChild(el);
        }
        if(location.protocol==='file:')document.querySelector('.portal')?.remove();
        try{Sound.enabled(localStorage.getItem('beyondthemap:audio')!=='false')}catch{}
        soundLabel();updateFullscreen();icons(hud);
        const portrait=new Image();portrait.src='img/portraits.png';
        let loaded=0;
        const progress=()=>title.style.setProperty('--progress',String(++loaded/3));
        const journal=Journal.load().then(async data=>{
            saved=World.readSave(data);
            if(saved)await loadRoom(saved.room);
        });
        await Promise.all([journal,portrait.decode(),loadRoom('village')].map(p=>p.then(progress)));
        ready=true;readyTitle();requestAnimationFrame(frame);
        for(const room of Object.keys(scenery)){
            // If prefetch fails, the entrance offers another attempt.
            loadRoom(room,'low').catch(()=>{});
        }
    }
    init().catch(error=>{console.error(error);$('error').hidden=false});
})();
