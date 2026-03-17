(function() {
  var M3 = window.M3 = window.M3 || {};

  var ctx = null;
  var masterGain = null;
  var masterVolume = 1;
  var isMuted = false;

  function ensureContext() {
    if (ctx) return;
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    masterGain = ctx.createGain();
    masterGain.gain.value = masterVolume;
    masterGain.connect(ctx.destination);
  }

  function osc(type, freq, startTime, duration, gainEnv, detune) {
    var o = ctx.createOscillator();
    var g = ctx.createGain();
    o.type = type;
    o.frequency.value = freq;
    if (detune) o.detune.value = detune;
    o.connect(g);
    g.connect(masterGain);

    var t = startTime;
    g.gain.setValueAtTime(0, t);

    if (gainEnv) {
      for (var i = 0; i < gainEnv.length; i++) {
        var step = gainEnv[i];
        if (step.type === 'linear') {
          g.gain.linearRampToValueAtTime(step.value, t + step.time);
        } else if (step.type === 'exp') {
          g.gain.exponentialRampToValueAtTime(Math.max(step.value, 0.001), t + step.time);
        } else {
          g.gain.setValueAtTime(step.value, t + step.time);
        }
      }
    } else {
      g.gain.setValueAtTime(0.3, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + duration);
    }

    o.start(t);
    o.stop(t + duration);
    return o;
  }

  function noise(startTime, duration, gainEnv) {
    var bufferSize = ctx.sampleRate * duration;
    var buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    var data = buffer.getChannelData(0);
    for (var i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    var src = ctx.createBufferSource();
    src.buffer = buffer;

    var g = ctx.createGain();
    src.connect(g);
    g.connect(masterGain);

    var t = startTime;
    g.gain.setValueAtTime(0, t);

    if (gainEnv) {
      for (var i = 0; i < gainEnv.length; i++) {
        var step = gainEnv[i];
        if (step.type === 'linear') {
          g.gain.linearRampToValueAtTime(step.value, t + step.time);
        } else if (step.type === 'exp') {
          g.gain.exponentialRampToValueAtTime(Math.max(step.value, 0.001), t + step.time);
        } else {
          g.gain.setValueAtTime(step.value, t + step.time);
        }
      }
    } else {
      g.gain.setValueAtTime(0.3, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + duration);
    }

    src.start(t);
    src.stop(t + duration);
    return src;
  }

  function freqSlide(type, startFreq, endFreq, startTime, duration, volume) {
    var vol = volume || 0.3;
    var o = ctx.createOscillator();
    var g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(startFreq, startTime);
    o.frequency.linearRampToValueAtTime(endFreq, startTime + duration);
    o.connect(g);
    g.connect(masterGain);

    g.gain.setValueAtTime(vol, startTime);
    g.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

    o.start(startTime);
    o.stop(startTime + duration);
    return o;
  }

  var sounds = {};

  sounds.swap = function() {
    var t = ctx.currentTime;
    freqSlide('square', 600, 900, t, 0.06, 0.2);
    freqSlide('square', 900, 600, t + 0.06, 0.06, 0.15);
  };

  sounds.match = function() {
    var t = ctx.currentTime;
    osc('square', 880, t, 0.08, [
      { type: 'set', value: 0.3, time: 0 },
      { type: 'linear', value: 0.35, time: 0.01 },
      { type: 'exp', value: 0.001, time: 0.08 }
    ]);
    osc('square', 1320, t + 0.04, 0.1, [
      { type: 'set', value: 0.25, time: 0 },
      { type: 'linear', value: 0.3, time: 0.01 },
      { type: 'exp', value: 0.001, time: 0.1 }
    ]);
    osc('triangle', 1760, t + 0.07, 0.08, [
      { type: 'set', value: 0.15, time: 0 },
      { type: 'exp', value: 0.001, time: 0.08 }
    ]);
  };

  sounds.combo = function(opts) {
    var comboCount = (opts && opts.combo) ? opts.combo : 1;
    var baseFreq = 440 + (comboCount * 80);
    var t = ctx.currentTime;
    var noteCount = Math.min(comboCount + 1, 6);

    for (var i = 0; i < noteCount; i++) {
      var freq = baseFreq + (i * 100);
      osc('square', freq, t + i * 0.05, 0.1, [
        { type: 'set', value: 0.25, time: 0 },
        { type: 'linear', value: 0.3, time: 0.01 },
        { type: 'exp', value: 0.001, time: 0.1 }
      ]);
    }

    osc('triangle', baseFreq + noteCount * 120, t + noteCount * 0.05, 0.15, [
      { type: 'set', value: 0.2, time: 0 },
      { type: 'exp', value: 0.001, time: 0.15 }
    ]);
  };

  sounds.invalid = function() {
    var t = ctx.currentTime;
    osc('square', 120, t, 0.08, [
      { type: 'set', value: 0.3, time: 0 },
      { type: 'exp', value: 0.001, time: 0.08 }
    ]);
    osc('square', 100, t + 0.08, 0.08, [
      { type: 'set', value: 0.25, time: 0 },
      { type: 'exp', value: 0.001, time: 0.08 }
    ]);
    osc('sawtooth', 80, t, 0.15, [
      { type: 'set', value: 0.1, time: 0 },
      { type: 'exp', value: 0.001, time: 0.15 }
    ]);
  };

  sounds.fall = function() {
    var t = ctx.currentTime;
    freqSlide('triangle', 800, 200, t, 0.12, 0.2);
    freqSlide('square', 600, 150, t + 0.01, 0.1, 0.1);
  };

  sounds.special = function() {
    var t = ctx.currentTime;
    var notes = [1047, 1319, 1568, 2093, 1568, 2093, 2637];
    var noteLen = 0.05;

    for (var i = 0; i < notes.length; i++) {
      osc('square', notes[i], t + i * noteLen, noteLen + 0.02, [
        { type: 'set', value: 0.2, time: 0 },
        { type: 'linear', value: 0.25, time: 0.005 },
        { type: 'exp', value: 0.001, time: noteLen + 0.02 }
      ]);
      osc('triangle', notes[i] * 2, t + i * noteLen, noteLen, [
        { type: 'set', value: 0.08, time: 0 },
        { type: 'exp', value: 0.001, time: noteLen }
      ]);
    }
  };

  sounds.explosion = function() {
    var t = ctx.currentTime;
    noise(t, 0.4, [
      { type: 'set', value: 0.4, time: 0 },
      { type: 'linear', value: 0.45, time: 0.02 },
      { type: 'exp', value: 0.001, time: 0.4 }
    ]);
    freqSlide('sawtooth', 200, 30, t, 0.35, 0.3);
    freqSlide('square', 150, 20, t + 0.02, 0.3, 0.2);

    osc('square', 60, t, 0.2, [
      { type: 'set', value: 0.3, time: 0 },
      { type: 'exp', value: 0.001, time: 0.2 }
    ]);
  };

  sounds.enemy_hit = function() {
    var t = ctx.currentTime;
    noise(t, 0.12, [
      { type: 'set', value: 0.3, time: 0 },
      { type: 'exp', value: 0.001, time: 0.12 }
    ]);
    freqSlide('square', 400, 100, t, 0.1, 0.25);
    osc('sawtooth', 200, t, 0.06, [
      { type: 'set', value: 0.2, time: 0 },
      { type: 'exp', value: 0.001, time: 0.06 }
    ]);
  };

  sounds.player_hit = function() {
    var t = ctx.currentTime;
    noise(t, 0.15, [
      { type: 'set', value: 0.25, time: 0 },
      { type: 'exp', value: 0.001, time: 0.15 }
    ]);
    freqSlide('sawtooth', 300, 80, t, 0.15, 0.2);
    osc('square', 110, t + 0.05, 0.12, [
      { type: 'set', value: 0.2, time: 0 },
      { type: 'exp', value: 0.001, time: 0.12 }
    ]);
    osc('square', 90, t + 0.1, 0.1, [
      { type: 'set', value: 0.15, time: 0 },
      { type: 'exp', value: 0.001, time: 0.1 }
    ]);
  };

  sounds.skill = function() {
    var t = ctx.currentTime;
    freqSlide('sawtooth', 200, 1200, t, 0.2, 0.2);
    freqSlide('square', 300, 1600, t + 0.02, 0.22, 0.12);
    noise(t + 0.05, 0.25, [
      { type: 'set', value: 0.08, time: 0 },
      { type: 'linear', value: 0.15, time: 0.05 },
      { type: 'exp', value: 0.001, time: 0.25 }
    ]);

    var sparkleNotes = [1047, 1319, 1568, 2093];
    for (var i = 0; i < sparkleNotes.length; i++) {
      osc('triangle', sparkleNotes[i], t + 0.08 + i * 0.04, 0.06, [
        { type: 'set', value: 0.1, time: 0 },
        { type: 'exp', value: 0.001, time: 0.06 }
      ]);
    }
  };

  sounds.win = function() {
    var t = ctx.currentTime;
    // Victory fanfare: C E G C(high) - hold - G C(high) E(high)
    var melody = [
      { freq: 523, time: 0,    dur: 0.12 },
      { freq: 659, time: 0.12, dur: 0.12 },
      { freq: 784, time: 0.24, dur: 0.12 },
      { freq: 1047, time: 0.36, dur: 0.2 },
      { freq: 784, time: 0.6,  dur: 0.1 },
      { freq: 1047, time: 0.7, dur: 0.1 },
      { freq: 1319, time: 0.8, dur: 0.3 }
    ];

    for (var i = 0; i < melody.length; i++) {
      var n = melody[i];
      osc('square', n.freq, t + n.time, n.dur, [
        { type: 'set', value: 0.25, time: 0 },
        { type: 'linear', value: 0.3, time: 0.01 },
        { type: 'linear', value: 0.25, time: n.dur * 0.7 },
        { type: 'exp', value: 0.001, time: n.dur }
      ]);
      osc('triangle', n.freq * 0.5, t + n.time, n.dur, [
        { type: 'set', value: 0.1, time: 0 },
        { type: 'exp', value: 0.001, time: n.dur }
      ]);
    }

    // Final chord shimmer
    osc('triangle', 1319, t + 0.85, 0.3, [
      { type: 'set', value: 0.12, time: 0 },
      { type: 'exp', value: 0.001, time: 0.3 }
    ]);
    osc('triangle', 1568, t + 0.87, 0.28, [
      { type: 'set', value: 0.08, time: 0 },
      { type: 'exp', value: 0.001, time: 0.28 }
    ]);
  };

  sounds.lose = function() {
    var t = ctx.currentTime;
    // Sad descending: E D C B(low) ... A(low)
    var melody = [
      { freq: 330, time: 0,    dur: 0.2 },
      { freq: 294, time: 0.2,  dur: 0.2 },
      { freq: 262, time: 0.4,  dur: 0.2 },
      { freq: 247, time: 0.6,  dur: 0.25 },
      { freq: 220, time: 0.9,  dur: 0.4 }
    ];

    for (var i = 0; i < melody.length; i++) {
      var n = melody[i];
      osc('square', n.freq, t + n.time, n.dur, [
        { type: 'set', value: 0.25, time: 0 },
        { type: 'linear', value: 0.2, time: n.dur * 0.5 },
        { type: 'exp', value: 0.001, time: n.dur }
      ]);
      osc('triangle', n.freq, t + n.time, n.dur * 0.8, [
        { type: 'set', value: 0.08, time: 0 },
        { type: 'exp', value: 0.001, time: n.dur * 0.8 }
      ]);
    }

    // Low rumble on the final note
    osc('sawtooth', 110, t + 0.9, 0.4, [
      { type: 'set', value: 0.1, time: 0 },
      { type: 'exp', value: 0.001, time: 0.4 }
    ]);
  };

  sounds.click = function() {
    var t = ctx.currentTime;
    osc('square', 1000, t, 0.03, [
      { type: 'set', value: 0.2, time: 0 },
      { type: 'exp', value: 0.001, time: 0.03 }
    ]);
    osc('square', 1500, t + 0.015, 0.02, [
      { type: 'set', value: 0.1, time: 0 },
      { type: 'exp', value: 0.001, time: 0.02 }
    ]);
  };

  M3.Sound = {
    play: function(name, opts) {
      ensureContext();
      if (isMuted) return;
      if (ctx.state === 'suspended') {
        ctx.resume();
      }
      if (sounds[name]) {
        sounds[name](opts);
      }
    },

    setVolume: function(v) {
      masterVolume = Math.max(0, Math.min(1, v));
      if (masterGain) {
        masterGain.gain.setValueAtTime(masterVolume, ctx.currentTime);
      }
    },

    mute: function() {
      isMuted = true;
      if (masterGain) {
        masterGain.gain.setValueAtTime(0, ctx.currentTime);
      }
    },

    unmute: function() {
      isMuted = false;
      if (masterGain) {
        masterGain.gain.setValueAtTime(masterVolume, ctx.currentTime);
      }
    }
  };

})();
