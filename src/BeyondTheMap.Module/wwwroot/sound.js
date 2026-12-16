// Beyond the Map · A small sample-based score, generated entirely on the device.
(function () {
  "use strict";

  const major = [0, 2, 4, 5, 7, 9, 11];
  const minor = [0, 2, 3, 5, 7, 8, 10];
  const dorian = [0, 2, 3, 5, 7, 9, 10];
  const phrygian = [0, 1, 3, 5, 7, 8, 10];

  // One character per sixteenth. Digits are scale degrees, '-' holds, '.' rests.
  // A row of 12 is in 6/8, a row of 16 in 4/4. The bass follows the chords.
  const scores = {
    village: {
      root: 60, mode: major, bpm: 92, chords: "0453013452301534",
      melody: [
        "0-2-4---5-4-2---", "1---..4-6-5-4---", "5---7-6-5---2---", "3-------..2-1---",
        "0-2-4---7---6-7-", "8-----5-3-2-1---", "3-5-7---5---3---", "4-----..1-2-4---",
        "5---7---9---8-7-", "6---4---2-----4-", "5---7-8-7---5---", "4-------..2-0---",
        "1-3-5---8---7-5-", "2---5---7---5-4-", "3---5---7---8-7-", "6---4---1---...."
      ]
    },
    well: {
      root: 62, mode: minor, bpm: 62, chords: "0526305465203514",
      melody: [
        "7-----4--2--", "3-------....", "..6-7-4---2-", "1-----......",
        "3--5--7-----", "..4---2-----", "0--2--5--3--", "4-------....",
        "6-----8--6--", "7-----5-----", "..4-6-9--7--", "4-------....",
        "5--3--0--1--", "2-----3--5--", "..3---1-----", "4-----......"
      ]
    },
    forest: {
      root: 62, mode: dorian, bpm: 85, chords: "0630263456032634",
      melody: [
        "2-4-7---4-2-", "1---4-6-----", "5--7--3-5-7-", "4-----2---0-",
        "2-4-6---4-2-", "1--4--6---8-", "7-----5--3--", "4-------..1-",
        "5--7--9--7--", "8---6-4---1-", "2-4-7-----4-", "5--3--0-----",
        "2---4-6--7--", "8---6-4---6-", "7--5--3-2-3-", "4-----......"
      ]
    },
    mill: {
      root: 57, mode: minor, bpm: 115, chords: "0056360402563534",
      melody: [
        "4---..2-4-7---4-", "2---0---..2-4---", "5---..3-5-7---5-", "6---4---1---....",
        "3-3---5-7---5---", "6---..4-8---6---", "7-4---2-0---2---", "1-----4-----....",
        "7---..7-9---7---", "6---4---2-4---6-", "7-----5-3---5---", "6-4-1---..4-6---",
        "5---..3-0---3---", "2---5---7---5---", "3-5---7-5-3---1-", "4-------....2-1-"
      ]
    },
    boss: {
      root: 59, mode: phrygian, bpm: 136, chords: "0105356106213501",
      melody: [
        "7---4-7---4-2---", "8---5-8---5-3---", "7---4-7---4-2-0-", "5-----3-2-------",
        "3---0-3---5-7---", "9---7-5---3-2---", "6-6---4-1---4---", "1-------....3-1-",
        "0-2-4---7---9---", "8---6-4---1-4---", "2-4-6---9---6---", "8---5---3---1---",
        "3---5-7---5-3---", "2---5-7---9-7---", "7-4---2-0---4---", "1---3---8---...."
      ]
    },
    ending: {
      root: 62, mode: major, bpm: 88, chords: "0340523404531430",
      melody: [
        "0-2-4---5-4-2---", "3---5---7-------", "6-4-1---4---6---", "7-----------....",
        "9-----7-5---2---", "4---6---9---8-6-", "7---5---3---5---", "4-------..1-2-4-",
        "7-------4---2---", "1---4---6---4---", "5---7---9---8-7-", "5-------3---2---",
        "1-3-5---8---7-5-", "6-----4-1---4---", "3---5---7---5---", "7-----------...."
      ]
    }
  };

  // The familiar opening returns in fragments on the other side of the fountain.
  const reflection = [
    "7-------4---2---", "1-----..4-------", "5---7---------..", "....3---2---0---",
    "4-----2-0-------", "....3---5---8---", "7-------5-------", "6-----4-1---....",
    "2---5---7-------", "....6-4-2-------", "3-------0-------", "....2---4---7---",
    "8---------7-5---", "2-------..0-2---", "3---5---7-----..", "....6---4---1---"
  ];
  const interlude = {
    chords: "52143014",
    melody: [
      "2---0---..2-5---", "4-----2-6-------", "5---3---1-----..", "....1-4-6---4---",
      "3---5-----7-5---", "4---..2-0-------", "1---3---5-----8-", "6-------4---...."
    ]
  };
  const picking = [
    [0,4,9,null,7,4,2,null], [0,null,4,7,9,null,7,4],
    [2,4,7,null,4,2,null,4], [0,4,null,9,7,null,4,null]
  ];

  let context, output, mix, music, effects, outdoors, room, reflectionLevel;
  let beatTime, tick = 0, revoice = false, foot = 1;
  let nextGust, nextWave, nextCall, nextDrop;
  let x = 622, y = 444;
  let playing = "", location = "village", echo = false;
  let armed = false, enabled = true, failed = false, timer = null, pauseTimer = null;
  const samples = new Map(), lastEffect = new Map();
  const rate = 24000, tau = Math.PI * 2;
  const sin = Math.sin, exp = Math.exp;
  const between = (lo, hi) => lo + Math.random() * (hi - lo);
  const clamp = (v, limit) => Math.max(-limit, Math.min(v, limit));

  // Sample root in Hz, attack, decay to sustain, sustain level, release in seconds.
  const voices = {
    flute:  [384, .048, .17, .78, .19],
    harp:   [288, .006, .56, .09, .32],
    lute:   [212, .009, .76, .12, .23],
    keys:   [384, .014, .87, .14, .44],
    strings:[256, .32,  .85, .82, .56],
    bass:   [96,  .008, .22, .62, .07],
    guitar: [192, .007, .17, .44, .09]
  };
  const clips = {
    kick: .32, snare: .26, hat: .12, wash: .65, wood: .12,
    foot: .19, bird: .185, drop: .23, water: 3.8, wind: 5.2
  };

  // Sustained instruments have a one-second seamless loop after their attack.
  // Only transient overtones and percussion use nonperiodic frequencies.
  function sample(name) {
    if (samples.has(name)) return samples.get(name);
    const root = voices[name]?.[0];
    const buffer = context.createBuffer(1, Math.round((root ? 1.5 : clips[name]) * rate), rate);
    const data = buffer.getChannelData(0);
    let seed = 8917, low = 0, slow = 0, deep = 0, prev = 0;
    for (let i = 0; i < data.length; i++) {
      const t = i / rate, phase = tau * t, x = phase * (root || 0);
      seed = (1664525 * seed + 1013904223) >>> 0;
      const noise = seed / 2147483648 - 1;
      low += .24 * (noise - low);
      let a;
      if (root) {
        const onset = exp(-t * 16);
        const y = x + (.10 * sin(phase * 5) + .038 * sin(phase * 4)) * (1-onset) - .55 * onset;
        switch (name) {
          case "flute":
            a = (.68 + .027*sin(phase*5)) * sin(y) + .17 * sin(2*y) +
                (.06 + .08*onset) * sin(3*y) + .05 * sin(y+phase) + low * .22 * onset;
            break;
          case "harp":
            a = .62 * sin(x) + .25 * sin(2*x) + .12 * sin(3*x) + onset * (.19 * sin(5*x) + .09 * sin(7*x));
            break;
          case "lute":
            a = .57 * sin(x) + .14 * sin(x+phase) + .23 * sin(2*x) + .1 * sin(3*x+phase)
              + onset * (.13 * sin(4*x) + .13 * sin(6*x) + low * .14);
            break;
          case "keys":
            a = .72 * sin(x + (.09 + .43 * onset) * sin(2*x)) + .16 * sin(x-phase) + .06 * sin(3*x+phase);
            break;
          case "strings":
            a = .43 * sin(y) + .17 * sin(x-phase) + .16 * sin(x+phase) +
                .13 * sin(2*y) + .08 * sin(3*x+phase) + .055 * sin(4*x-phase);
            break;
          case "bass":
            a = .7 * sin(y) + .25 * sin(2*x) + (.11 + .16 * onset) * sin(3*x) + .085 * sin(4*x);
            break;
          case "guitar":
            a = .72 * Math.tanh(1.65 * sin(x) + .6 * sin(2*x + .4) + .39 * sin(3*x)) + .14 * sin(x+phase);
        }
      } else {
        slow += .068 * (noise - slow);
        deep += .012 * (noise - deep);
        const u = i / data.length;
        switch (name) {
          case "kick":  a = sin(phase*58 + 11*(1-exp(-58*t))) * exp(-15*t); break;
          case "snare": a = (.9 * low + .22 * noise) * exp(-17*t) + .46 * sin(phase*175) * exp(-28*t); break;
          case "hat":   a = .5 * (noise - prev) * exp(-42*t); break;
          case "wash":  a = low * Math.pow(sin(Math.PI * i / data.length), 1.6); break;
          case "wood":  a = (.48 * sin(phase*292) + .25 * sin(phase*647) + low) * exp(-48*t); break;
          case "foot":
            a = (.37*sin(phase*108 + 2.2*(1-exp(-62*t))) + slow) * exp(-31*t)
              + (low - slow) * (.66*exp(-52*t) + .39*exp(-43*Math.abs(t-.052)));
            break;
          case "wind":
            a = (slow - deep) * sin(Math.PI*u) * (.82 + .18*sin(phase*.59));
            break;
          case "water":
            a = (low - slow) * sin(Math.PI*u) * (.87 + .13*sin(phase*1.6));
            break;
          case "bird": {
            const call = phase * (1360 + 2020*t - 11200*t*t) + .56*sin(phase*25);
            a = (.69*sin(call) + .055*sin(2*call)) * sin(Math.PI*u)**2;
            break;
          }
          case "drop":
            a = sin(phase*920 - 15*(1-exp(-110*t))) * exp(-29*t) * (1-exp(-560*t));
            break;
        }
        prev = noise;
      }
      data[i] = a;
    }
    samples.set(name, buffer);
    return buffer;
  }

  function gain(dest, level) {
    const node = context.createGain();
    node.gain.value = level;
    node.connect(dest);
    return node;
  }

  function panTo(node, dest, pan) {
    if (!pan || !context.createStereoPanner) return node.connect(dest);
    const stereo = context.createStereoPanner();
    stereo.pan.value = clamp(pan,1);
    node.connect(stereo);
    stereo.connect(dest);
  }

  function connect() {
    output = gain(context.destination, 0);
    mix = gain(output, 1);
    effects = gain(output, .82);

    // One shared acoustic space. Two dark reflections and a diffuse stereo tail
    // stay connected when the village changes, so notes can trail across worlds.
    const send = context.createBiquadFilter();
    send.type = "highpass";
    send.frequency.value = 245;
    mix.connect(send);
    effects.connect(gain(send, .71));
    room = gain(output, 0);
    reflectionLevel = gain(output, 0);
    for (const [seconds, pan] of [[.217, -.64], [.397, .65]]) {
      const delay = context.createDelay(.5), tone = context.createBiquadFilter();
      delay.delayTime.value = seconds;
      tone.type = "lowpass";
      tone.frequency.value = 2050;
      send.connect(delay);
      delay.connect(tone);
      panTo(tone, reflectionLevel, pan);
    }
    if (context.createConvolver) {
      const hz = context.sampleRate;
      const ir = context.createBuffer(2, Math.floor(hz * 1.45), hz);
      for (let ch = 0; ch < 2; ch++) {
        const pcm = ir.getChannelData(ch);
        let dark = 0;
        const loss = exp(-4.75 / hz);
        let amplitude = 5.2 / Math.sqrt(hz);
        for (let i = Math.floor((.023 + ch*.008) * hz); i < pcm.length; i++) {
          dark += .46 * (between(-1,1) - dark);
          pcm[i] = dark * amplitude;
          amplitude *= loss;
        }
      }
      const space = context.createConvolver();
      space.normalize = false;
      space.buffer = ir;
      send.connect(space);
      space.connect(room);
    }
  }

  function sound(bus, voice, time, pitch, volume, length, pan = 0, bend = 0) {
    const src = context.createBufferSource(), env = context.createGain();
    src.buffer = sample(voice);
    const params = voices[voice];
    const speed = params ? (440 / params[0]) * 2 ** ((pitch - 69) / 12) : pitch;
    src.playbackRate.setValueAtTime(speed, time);
    if (bend) src.playbackRate.exponentialRampToValueAtTime(speed * 2 ** (bend/12), time + length);
    if (params) {
      const [, attack, decay, hold, release] = params;
      const peak = time + Math.min(attack, length * .5);
      const sustainAt = Math.min(time + length, peak + decay);
      const tail = (sustainAt - peak) / decay;
      src.loop = true;
      src.loopStart = .5;
      src.loopEnd = 1.5;
      env.gain.setValueAtTime(0, time);
      env.gain.linearRampToValueAtTime(volume, peak);
      env.gain.exponentialRampToValueAtTime(volume * hold ** tail, sustainAt);
      env.gain.setTargetAtTime(0, time + length, release / 5);
    } else {
      env.gain.value = volume;
    }
    src.connect(env);
    panTo(env,bus,pan);
    src.start(time);
    if (params) src.stop(time + length + params[4]);
  }

  // The air, river and calls each have their own clock. Each swell naturally
  // reaches zero at both ends, with the next one arriving from a different angle.
  function landscape(now) {
    const village = location === "village" || location === "ending";
    const forest = location === "forest", cave = location === "well", mill = location === "mill";
    if (location === "boss") return;
    const stream = (name, time, speed, level, pan) =>
      sound(outdoors,name,time,speed,level,0,pan);
    if (now >= nextGust) {
      const speed = between(.67,1.1) * (echo ? .78 : 1);
      stream("wind",now+.025,speed,forest ? .119 : cave || mill ? .05 : .085,between(-.76,.76));
      nextGust = now + between(2.2,3.8) / speed;
    }
    if (now >= nextWave && (village || cave || mill)) {
      const speed = between(.76,1.19);
      const distance = Math.min(Math.hypot(x-620,y-250),Math.abs(x-856),Math.abs(651-y));
      const nearWater = village ? Math.max(0,1-distance/285) : .6;
      const side = village ? clamp((840-x)/545,.72) : between(-.6,.6);
      stream("water",now+.03,speed,(.038 + .066*nearWater)*(echo ? .65 : 1),side);
      nextWave = now + between(1.7,2.4) / speed;
    }
    if (now >= nextCall && !echo && (village || forest)) {
      const distance = between(.015,.033), pan = between(-.85,.85), scale = between(.86,1.24);
      const calls = Math.random() < .5 ? [1,1.21,.97] : [1,.82];
      calls.forEach((v,i) => stream("bird",now+.025+i*.205,scale*v,distance*(1-i*.17),pan));
      nextCall = now + (forest ? between(7,15) : between(13,25));
    }
    if (now >= nextDrop && (echo || cave || village)) {
      const pan = village ? clamp((620-x)/550,.7) : between(-.7,.7);
      const speed = between(.62,1.14), level = cave ? .068 : echo ? .044 : .023;
      stream("drop",now+.03,speed,level,pan);
      if (cave || echo) stream("drop",now+.37,speed,.27*level,-pan);
      nextDrop = now + (cave ? between(1.8,5) : between(4,11));
    }
  }

  function sequence() {
    const s = scores[location], n = s.melody[0].length;
    const step = tick % n, bar = Math.floor(tick / n) % s.melody.length;
    const cycle = Math.floor(tick / (n*s.melody.length)) % 4;
    const heavy = location === "boss", machine = location === "mill";
    const cave = location === "well", compound = n === 12, village = location === "village";
    const gentle = !heavy && !machine;
    const part = village && cycle % 2 && bar < 8 ? interlude : s;
    const chord = Number(part.chords[bar]);
    const phrase = echo && village && part === s ? reflection[bar] : part.melody[bar];
    const rest = gentle && ((cycle === 1 && bar >= 12) || (cycle === 3 && bar < 4));
    const scale = echo ? (heavy ? phrygian : minor) : s.mode;
    const breathe = gentle ? 1 - .014*sin(tau*tick/(n*8)) + (bar%8 === 7 && step>=n-4 ? .057 : 0) : 1;
    const duration = (compound ? 10 : 15) * breathe / (s.bpm * (echo && !heavy ? .86 : 1));
    const pitch = d => s.root + scale[(d % 7 + 7) % 7] + 12 * Math.floor(d / 7);
    const play = (voice, degree, ticks, level, pan = 0, offset = 0) =>
      sound(music, voice, beatTime + offset + between(0,.009),
        pitch(degree) + between(-.025,.025), level*between(.95,1.05), duration * ticks, pan);
    const drum = (id, speed, level) => sound(music, id, beatTime, speed, level, 0);

    if (!rest && phrase[step] >= "0" && phrase[step] <= "9") {
      const d = Number(phrase[step]);
      let count = 1;
      while (phrase[step + count] === "-") count++;
      const lead = echo || cave ? "keys" : heavy ? "guitar" :
        (bar < 4 || part === interlude) && gentle ? "harp" : "flute";
      const level = heavy ? .18 : lead === "flute" ? .148 : .166;
      play(lead,d,count*(lead === "flute" ? .89 : .98),level*(count<=2 ? .82 : 1),-.12);
      if (count >= 4 && (cycle === 2 || echo || location === "ending")) {
        play("strings",d-7,count,.062,.36,.027);
      }
      if (echo && count >= 6) {
        play("harp",d-7,3,.064,.61,duration*2.35);
      }
    }

    // Bring chord tones into a compact register so inner voices move by small intervals.
    if (step === 0 || revoice) {
      for (let i = 0; i < 3; i++) {
        const degree = (chord + i*2) % 7;
        const volume = rest ? .045 : echo ? .076 : .059;
        play("strings", degree >= 3 ? degree - 7 : degree, n-step-.35, volume, (i-1)*.53,i*.022);
      }
      if (gentle && !rest && bar%4===2 && n-step>2) {
        play("strings",chord+1,n-step-1,.029,.18,.061);
      }
    }
    const beat = compound ? 6 : 8;
    if (revoice || step % beat === 0 || (!gentle && step % 4 === 0)) {
      const fifth = step === beat && bar % 2 === 1;
      if (!rest || !step) play("bass",chord-14+(fifth ? 4 : 0),
        Math.min(gentle ? beat-.7 : 3,n-step),gentle ? (step ? .101 : .132) : .159);
    }
    revoice = false;
    if (!gentle && !echo && [0,3,6,8,11,14].includes(step)) {
      play("guitar", chord - 7, heavy ? 1.5 : .85, heavy ? .085 : .054, -.38);
      if (heavy) play("guitar", chord - 3, 1.5, .069, .33, .009);
    } else if (step % 2 === 0) {
      const pattern = picking[(bar + cycle + (echo ? 1 : 0)) % picking.length];
      const degree = pattern[step/2];
      if (degree !== null && (!(cave || rest || echo) || step % 4 === 0 || step===n-2)) {
        const hand = (step % 4 ? .36 : -.34);
        play(echo ? "harp" : "lute",chord-7+degree,echo ? 4.5 : 3.2,
          step % beat ? .084 : .061,hand,step % 4 ? .023 : .008);
      }
    }
    if (!gentle && !echo) {
      if (step === 0 || step === beat || (heavy && [3, 6, 10, 14].includes(step))) {
        drum("kick", heavy ? 1 : .93, heavy ? .22 : .145);
      }
      if (step % beat === beat / 2) drum(machine ? "wood" : "snare", machine ? .73 : 1, heavy ? .17 : .11);
      if (step % 2 === 0) drum("hat", step % 4 ? .87 : 1.05, step % 4 ? .058 : .031);
      if ((machine || heavy) && bar % 4 === 3 && step >= 13) drum("snare", .83 + (step-13)*.12, .095);
    } else if (heavy || machine) {
      if (step%4 === 0) drum("kick",.83,step%8 ? .096 : .146);
    } else if (!cave && !echo && !rest && bar>=4 && bar<14) {
      if (step === 0 || (step === beat && bar%2 === 1)) drum("kick",.82,.094);
      if (step % beat === beat/2) drum("wash",between(3.2,3.8),.048);
    }
    beatTime += duration;
    tick++;
  }

  function pump() {
    if (!context || context.state !== "running" || !enabled || document.hidden) return;
    const now = context.currentTime;
    if (playing !== location + echo) {
      // Changing dimensions keeps the current musical phrase and changes its arrangement.
      if (!playing.startsWith(location)) {
        tick = 0;
        beatTime = now + .04;
        x = 622; y = 444;
      }
      if (music) {
        const old = music, scenery = outdoors;
        old.gain.setTargetAtTime(0, now, .15);
        scenery.gain.setTargetAtTime(0, now, .23);
        setTimeout(() => {old.disconnect();scenery.disconnect();}, 1550);
      }
      playing = location + echo;
      revoice = true;
      music = gain(mix, 0);
      outdoors = gain(output, 0);
      music.gain.setTargetAtTime(echo ? .47 : .53, now, .22);
      outdoors.gain.setTargetAtTime(1,now,.45);
      const cavern = location === "well" || location === "mill";
      room.gain.setTargetAtTime(echo ? .36 : cavern ? .3 : .19,now,.28);
      reflectionLevel.gain.setTargetAtTime(cavern ? .16 : echo ? .126 : .042,now,.3);
      nextWave = now; nextGust = now+.36;
      nextDrop = now + between(1.3,3.8);
      nextCall = now + between(3,8);
    }
    if (beatTime < now) beatTime = now + .02;
    while (beatTime < now + .18) sequence();
    landscape(now);
  }

  function run() {
    if (!context) return;
    clearTimeout(pauseTimer);
    const now = context.currentTime;
    if (!enabled || document.hidden) {
      clearInterval(timer);
      timer = null;
      output.gain.setTargetAtTime(0, now, .009);
      pauseTimer = setTimeout(() => {
        if (!enabled || document.hidden) context.suspend().catch(() => {});
      }, 55);
      return;
    }
    if (timer === null || context.state !== "running") context.resume().catch(() => {});
    if (timer !== null) return;
    output.gain.setTargetAtTime(.76, now, .015);
    timer = setInterval(pump, 55);
    pump();
  }

  function start() {
    armed = true;
    if (!enabled || failed || document.hidden) return;
    try {
      if (!context) {
        const Audio = window.AudioContext || window.webkitAudioContext;
        if (!Audio) return;
        context = new Audio();
        connect();
        document.addEventListener("visibilitychange", run);
      }
      run();
    } catch {
      failed = true;
      clearInterval(timer);
      context?.close?.().catch(() => {});
      context = null;
    }
  }

  function scene(id, isEcho) {
    if (!Object.prototype.hasOwnProperty.call(scores, id)) return;
    const changed = id !== location || !!isEcho !== echo;
    location = id;
    echo = !!isEcho;
    if (changed) pump();
  }

  function toggle(value) {
    if (typeof value !== "boolean" || enabled === value) return enabled;
    enabled = value;
    if (enabled && armed) start();
    else run();
    return enabled;
  }

  // Screen coordinates are optional. The default listener stands in the square.
  function position(sx, sy) {
    if (Number.isFinite(sx) && Number.isFinite(sy)) { x = sx; y = sy; }
  }

  function duck(now, level, seconds) {
    const control = mix.gain;
    control.cancelScheduledValues(now);
    control.setTargetAtTime(level,now,.032);
    control.setTargetAtTime(1,now+seconds,.27);
  }

  function fx(id) {
    if (!enabled || !context || document.hidden || context.state === "closed") return;
    const now = context.currentTime + .005;
    const last = lastEffect.get(id);
    if (last !== undefined && now - last < (id === "step" ? .16 : .055)) return;
    lastEffect.set(id, now);
    const pan = clamp((x-640)/920,.56);
    const hit = (name, speed, volume, delay = 0, side = pan) =>
      sound(effects,name,now+delay,speed,volume,0,side);
    const note = (voice, midi, duration, level, delay = 0, bend = 0, side = pan) =>
      sound(effects,voice,now+delay,midi,level,duration,side,bend);
    const chime = (notes, gap, level = .15, duration = .29) =>
      notes.forEach((midi,i) => note("keys",midi,duration,level*(1-.05*i),gap*i,0,
          pan*.5 + (i-(notes.length-1)*.5)*.123));
    switch (id) {
      case "switch": {
        // The game emits this before scene() commits the new dimension.
        const toEcho = !echo, sign = toEcho ? 1 : -1;
        const root = scores[location].root;
        duck(now,.53,.42);
        hit("wash",1.3,.175,0,-.55*sign);
        hit("wash",.83,.106,.064,.6*sign);
        note("strings",root-12,.64,.12,0,toEcho ? -5 : 5,0);
        const turn = toEcho ? [19,14,7,3,0] : [0,7,12,16,19];
        turn.forEach((d,i)=>note(i%2 ? "harp" : "keys",root+d,.47,.128-i*.009,
          .033+i*.068,0,sign*(i-2)*.28));
        note("keys",root+7,.52,.064,.47,0,-.45*sign);
        break;
      }
      case "attack": hit("wash",between(3.6,4.2),.225,0,pan-.17); hit("wood",.52,.11,.047,pan+.15); break;
      case "shoot": note("harp",68,.087,.13,0,-13); hit("wash",3.4,.11,.052,pan+.21); break;
      case "hit": hit("snare",between(.89,1.14),.26); hit("kick",1.3,.21); break;
      case "hurt": duck(now,.7,.22); hit("kick",.84,.24); note("guitar",52,.21,.17,0,-10); break;
      case "heal": chime([64,67,72,76],.077,.123); break;
      case "ring": duck(now,.54,.73); chime([60,67,72,76,79],.105,.17,.49); note("strings",60,.85,.12); break;
      case "chest": duck(now,.7,.36); hit("wood",.67,.22); hit("wood",1.1,.15,.076); chime([55,62,67,71],.09); break;
      case "door": hit("wood", .51, .28); hit("wash", 1.85, .12); hit("kick", .91, .16, .19); break;
      case "jump": note("lute",54,.12,.081,0,7); hit("wash",4.6,.068); break;
      case "step": {
        foot *= -1;
        const wood = location === "mill" || (location === "village" &&
          ((x > 755 && x < 989 && y > 372 && y < 465) || (x>574 && x<665 && y>560)));
        const rate = between(.91,1.09) + foot*.041;
        const side = pan + foot*.083;
        hit("foot",rate,between(.083,.103),0,side);
        if (wood) hit("wood",rate*.57,.069,.009,side);
        if (location === "forest") hit("wash",rate*3.4,.059,.015,side);
        if (echo || location === "well") hit("foot",rate*.82,.027,.154,-side*.72);
        break;
      }
      case "save": chime([60, 64, 67], .055, .105); break;
      case "menu": hit("wash", 4, .078); note("harp", 60, .1, .095); break;
      case "select": note("harp", 67, .065, .097); break;
      case "boss": hit("kick", .69, .25); note("guitar", 43, .6, .19, 0, -4); note("strings", 50, .72, .12); break;
      case "blocked": hit("wood", .58, .2); hit("wood", .49, .15, .07); break;
      case "win":
        duck(now,.4,1.13);
        chime([62, 66, 69, 74, 78, 81], .102, .16, .42);
        [50, 57, 66].forEach(midi => note("strings", midi, 1.3, .098, .29));
        break;
      case "fail": duck(now,.45,.95); chime([64,60,57,52,45],.18,.14,.49); break;
    }
  }

  window.Sound = Object.freeze({ start, scene, enabled: toggle, fx, position });
})();
