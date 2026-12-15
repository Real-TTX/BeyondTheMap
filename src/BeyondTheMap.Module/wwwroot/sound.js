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
      root: 60, mode: major, bpm: 100, chords: "0453013452301534",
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

  let context, output, music, effects, beatTime, tick = 0;
  let playing = "", location = "village", echo = false;
  let armed = false, enabled = true, failed = false, timer = null, pauseTimer = null;
  const samples = new Map(), lastEffect = new Map();
  const rate = 24000, tau = Math.PI * 2;
  const sin = Math.sin, exp = Math.exp;

  // Sample root in Hz, attack, decay to sustain, sustain level, release in seconds.
  const voices = {
    flute:  [384, .025, .09, .82, .11],
    harp:   [288, .005, .44, .09, .17],
    keys:   [384, .008, .62, .18, .28],
    strings:[256, .19,  .4,  .78, .35],
    bass:   [96,  .008, .22, .62, .07],
    guitar: [192, .007, .17, .44, .09]
  };
  const drums = { kick: .32, snare: .26, hat: .12, wash: .65, wood: .12 };

  // Sustained instruments have a one-second seamless loop after their attack.
  // Only transient overtones and percussion use nonperiodic frequencies.
  function sample(name) {
    if (samples.has(name)) return samples.get(name);
    const root = voices[name]?.[0];
    const buffer = context.createBuffer(1, Math.round((root ? 1.5 : drums[name]) * rate), rate);
    const data = buffer.getChannelData(0);
    let seed = 8917, low = 0, prev = 0;
    for (let i = 0; i < data.length; i++) {
      const t = i / rate, phase = tau * t, x = phase * (root || 0);
      let a;
      if (root) {
        const onset = exp(-t * 16);
        const y = x + .082 * sin(phase * 5) - .55 * onset;
        switch (name) {
          case "flute":
            a = .71 * sin(y) + .18 * sin(2*y) + (.08 + .08*onset) * sin(3*y) + .04 * sin(y+phase);
            break;
          case "harp":
            a = .62 * sin(x) + .25 * sin(2*x) + .12 * sin(3*x) + onset * (.19 * sin(5*x) + .09 * sin(7*x));
            break;
          case "keys":
            a = .72 * sin(x + (.13 + .75 * onset) * sin(2*x)) + .18 * sin(x-phase) + .08 * sin(3*x+phase);
            break;
          case "strings":
            a = .32 * sin(y) + .24 * sin(x-phase) + .21 * sin(x+phase) + .13 * sin(2*y) + .08 * sin(3*x+phase);
            break;
          case "bass":
            a = .7 * sin(y) + .25 * sin(2*x) + (.11 + .16 * onset) * sin(3*x) + .085 * sin(4*x);
            break;
          case "guitar":
            a = .72 * Math.tanh(1.65 * sin(x) + .6 * sin(2*x + .4) + .39 * sin(3*x)) + .14 * sin(x+phase);
        }
      } else {
        seed = (1664525 * seed + 1013904223) >>> 0;
        const noise = seed / 2147483648 - 1;
        low += .24 * (noise - low);
        switch (name) {
          case "kick":  a = sin(phase*58 + 11*(1-exp(-58*t))) * exp(-15*t); break;
          case "snare": a = (.9 * low + .22 * noise) * exp(-17*t) + .46 * sin(phase*175) * exp(-28*t); break;
          case "hat":   a = .5 * (noise - prev) * exp(-42*t); break;
          case "wash":  a = low * Math.pow(sin(Math.PI * i / data.length), 1.6); break;
          case "wood":  a = (.48 * sin(phase*292) + .25 * sin(phase*647) + low) * exp(-48*t);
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

  function connect() {
    output = gain(context.destination, .76);
    const mix = gain(output, 1);
    effects = gain(output, .84);
    // A dark, short stereo tail leaves room for the direct sound and the effects.
    const delay = context.createDelay(1);
    delay.delayTime.value = .278;
    const tone = context.createBiquadFilter();
    tone.type = "lowpass";
    tone.frequency.value = 2300;
    delay.connect(tone);
    tone.connect(gain(delay, .23));
    tone.connect(gain(output, .22));
    mix.connect(delay);
    effects.connect(gain(delay, .42));
    return mix;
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
    if (pan && context.createStereoPanner) {
      const stereo = context.createStereoPanner();
      stereo.pan.value = pan;
      env.connect(stereo);
      stereo.connect(bus);
    } else env.connect(bus);
    src.start(time);
    if (params) src.stop(time + length + params[4]);
  }

  function sequence() {
    const s = scores[location], n = s.melody[0].length;
    const step = tick % n, bar = Math.floor(tick / n) % s.melody.length;
    const second = Math.floor(tick / (n * s.melody.length)) % 2;
    const chord = Number(s.chords[bar]), phrase = s.melody[bar];
    const heavy = location === "boss", machine = location === "mill";
    const cave = location === "well", waltz = n === 12;
    const scale = echo ? (heavy ? phrygian : minor) : s.mode;
    const duration = (waltz ? 10 : 15) / (s.bpm * (echo && !heavy ? .86 : 1));
    const pitch = d => s.root + scale[(d % 7 + 7) % 7] + 12 * Math.floor(d / 7);
    const play = (voice, degree, ticks, level, pan = 0, offset = 0) =>
      sound(music, voice, beatTime + offset, pitch(degree), level, duration * ticks, pan);
    const drum = (id, speed, level) => sound(music, id, beatTime, speed, level, 0);

    if (phrase[step] >= "0" && phrase[step] <= "9") {
      const d = Number(phrase[step]);
      let count = 1;
      while (phrase[step + count] === "-") count++;
      const lead = echo || cave ? "keys" : heavy ? "guitar" : second && bar < 8 ? "harp" : "flute";
      play(lead, d, count * .91, heavy ? .173 : .19, -.08);
      if ((second || location === "ending") && count >= 4 && bar >= 8) {
        play("strings", d - 7, count, .074, .32);
      }
    }

    // Bring chord tones into a compact register so inner voices move by small intervals.
    if (step === 0) {
      for (let i = 0; i < 3; i++) {
        const degree = (chord + i*2) % 7;
        play("strings", degree >= 3 ? degree - 7 : degree, n - .5, echo ? .079 : .064, (i-1)*.52);
      }
    }
    const beat = waltz ? 6 : 8;
    if (step % beat === 0 || ((machine || heavy) && step % 4 === 0)) {
      const fifth = step === beat && bar % 2 === 1;
      play("bass", chord - 14 + (fifth ? 4 : 0), heavy || machine ? 3 : beat - .8, .165);
    }
    if ((machine || heavy) && !echo && [0, 3, 6, 8, 11, 14].includes(step)) {
      play("guitar", chord - 7, heavy ? 1.5 : .85, heavy ? .085 : .054, -.38);
      if (heavy) play("guitar", chord - 3, 1.5, .069, .33, .009);
    } else if (step % 2 === 0 && (!cave || step % 6 !== 0)) {
      const pattern = echo ? [7, 4, 2, 4, 7, 9, 7, 4] : [0, 4, 2, 4, 7, 4, 2, 4];
      const degree = chord - 7 + pattern[step / 2];
      play(echo ? "harp" : "keys", degree, 2.5, step % beat ? .077 : .052, step % 4 ? .35 : -.33, .012);
    }
    if (!cave && !echo) {
      if (step === 0 || step === beat || (heavy && [3, 6, 10, 14].includes(step))) {
        drum("kick", heavy ? 1 : .93, heavy ? .22 : .145);
      }
      if (step % beat === beat / 2) drum(machine ? "wood" : "snare", machine ? .73 : 1, heavy ? .17 : .11);
      if (step % 2 === 0) drum("hat", step % 4 ? .87 : 1.05, step % 4 ? .058 : .031);
      if ((machine || heavy) && bar % 4 === 3 && step >= 13) drum("snare", .83 + (step-13)*.12, .095);
    } else if (step === 0) {
      drum("kick", .78, .087);
      if (bar % 4 === 0) drum("wash", .48, .047);
    }
    beatTime += duration;
    tick++;
  }

  let mix;
  function pump() {
    if (!context || context.state !== "running" || !enabled || document.hidden) return;
    const now = context.currentTime;
    if (playing !== location + echo) {
      // Changing dimensions keeps the current musical phrase and changes its arrangement.
      if (!playing.startsWith(location)) {
        tick = 0;
        beatTime = now + .04;
      }
      if (music) {
        const old = music;
        old.gain.setTargetAtTime(0, now, .11);
        setTimeout(() => old.disconnect(), 850);
      }
      playing = location + echo;
      music = gain(mix, 0);
      music.gain.setTargetAtTime(echo ? .48 : .55, now, .12);
    }
    if (beatTime < now) beatTime = now + .02;
    while (beatTime < now + .18) sequence();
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
        mix = connect();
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

  function fx(id) {
    if (!enabled || !context || document.hidden || context.state === "closed") return;
    const now = context.currentTime + .005;
    const last = lastEffect.get(id);
    if (last !== undefined && now - last < (id === "step" ? .16 : .055)) return;
    lastEffect.set(id, now);
    const hit = (name, speed, volume, delay = 0) => sound(effects, name, now + delay, speed, volume, 0);
    const note = (voice, midi, duration, level, delay = 0, bend = 0) =>
      sound(effects, voice, now + delay, midi, level, duration, 0, bend);
    const chime = (notes, gap, level = .15, duration = .29) =>
      notes.forEach((midi, i) => note("keys", midi, duration, level, gap * i));
    switch (id) {
      case "switch":
        hit("wash", 1.08, .21);
        chime(echo ? [79, 74, 67, 63, 55] : [55, 62, 67, 71, 79], .068, .14, .43);
        break;
      case "attack": hit("wash", 4.1, .24); hit("wood", .52, .11, .047); break;
      case "shoot": note("harp", 68, .087, .13, 0, -13); hit("wash", 3.4, .11); break;
      case "hit": hit("snare", 1.12, .29); hit("kick", 1.3, .25); break;
      case "hurt": hit("kick", .84, .24); note("guitar", 52, .21, .19, 0, -10); break;
      case "heal": chime([64, 67, 72, 76], .064, .12); break;
      case "ring": chime([60, 67, 72, 76, 79], .105, .17, .49); note("strings", 60, .85, .12); break;
      case "chest": hit("wood", .67, .22); hit("wood", 1.1, .15, .076); chime([55, 62, 67, 71], .09); break;
      case "door": hit("wood", .51, .28); hit("wash", 1.85, .12); hit("kick", .91, .16, .19); break;
      case "jump": note("harp", 54, .12, .095, 0, 9); hit("wash", 4.6, .048); break;
      case "step": hit("snare", .64 + .14*sin(23*now), .05); hit("wood", .48, .035); break;
      case "save": chime([60, 64, 67], .055, .105); break;
      case "menu": hit("wash", 4, .078); note("harp", 60, .1, .095); break;
      case "select": note("harp", 67, .065, .097); break;
      case "boss": hit("kick", .69, .25); note("guitar", 43, .6, .19, 0, -4); note("strings", 50, .72, .12); break;
      case "blocked": hit("wood", .58, .2); hit("wood", .49, .15, .07); break;
      case "win":
        chime([62, 66, 69, 74, 78, 81], .102, .16, .42);
        [50, 57, 66].forEach(midi => note("strings", midi, 1.3, .098, .29));
        break;
      case "fail": chime([64, 60, 57, 52, 45], .18, .14, .49); break;
    }
  }

  window.Sound = Object.freeze({ start, scene, enabled: toggle, fx });
})();
