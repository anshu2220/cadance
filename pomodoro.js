// 1. Show Today's Date
const dateEl = document.getElementById("current-date");
if (dateEl) {
  dateEl.textContent = new Date().toDateString();
}

// 2. Pomodoro Timer Setup
const FOCUS_KEY = "cadance_focus_mins";
let focusMins = Number(localStorage.getItem(FOCUS_KEY)) || 0;

let totalSeconds = 25 * 60;
let timeLeft = totalSeconds;
let isFocusMode = true;
let timerId = null;

const clockEl = document.getElementById("clock-text");
const startPauseBtn = document.getElementById("start-pause-btn");
const resetBtn = document.getElementById("reset-btn");
const modeBtns = document.querySelectorAll("#mode-row .mode-btn");

function formatTime(num) {
  return String(num).padStart(2, "0");
}

function drawClock() {
  if (!clockEl) return;
  const mins = formatTime(Math.floor(timeLeft / 60));
  const secs = formatTime(timeLeft % 60);
  clockEl.textContent = `${mins}:${secs}`;
  document.title = `${mins}:${secs} — CADANCE`;
}

function stopTimer() {
  clearInterval(timerId);
  timerId = null;
  if (startPauseBtn) {
    startPauseBtn.textContent = "start";
  }
}

modeBtns.forEach((btn) => {
  btn.addEventListener("click", function () {
    stopTimer();
    const mode = btn.getAttribute("data-mode");
    const mins = Number(btn.getAttribute("data-mins")) || 25;

    isFocusMode = mode === "focus";
    totalSeconds = mins * 60;
    timeLeft = totalSeconds;

    modeBtns.forEach((b) => b.classList.toggle("active", b === btn));
    drawClock();
  });
});

if (startPauseBtn) {
  startPauseBtn.addEventListener("click", function () {
    if (timerId) {
      stopTimer();
      return;
    }

    startPauseBtn.textContent = "pause";
    timerId = setInterval(function () {
      timeLeft--;
      drawClock();

      if (timeLeft <= 0) {
        stopTimer();
        if (isFocusMode) {
          focusMins += Math.round(totalSeconds / 60);
          localStorage.setItem(FOCUS_KEY, String(focusMins));
        }
        timeLeft = totalSeconds;
        drawClock();
      }
    }, 1000);
  });
}

if (resetBtn) {
  resetBtn.addEventListener("click", function () {
    stopTimer();
    timeLeft = totalSeconds;
    drawClock();
  });
}

drawClock();

// 3. Ambient Sound & Piano Player (Web Audio API)
const NOISE_SETTINGS = {
  rain: { type: "pink", filter: "bandpass", freq: 1150, q: 0.6 },
  waves: { type: "brown", filter: "lowpass", freq: 410 },
  fireplace: { type: "crackle", filter: "lowpass", freq: 920 },
  cafe: { type: "pink", filter: "bandpass", freq: 600, q: 0.85 }
};

const PIANO_SCALES = {
  "piano-einaudi": [261.63, 329.63, 392.00, 493.88, 392.00, 329.63],
  "piano-richter": [220.00, 261.63, 329.63, 440.00, 329.63, 261.63],
  "piano-debussy": [246.94, 369.99, 440.00, 554.37, 440.00, 369.99]
};

let audioCtx = null;
let gainNode = null;
let sourceNode = null;
let pianoTimer = null;
let isPlaying = false;

const spPlay = document.getElementById("sp-play");
const spDropdown = document.getElementById("sp-dropdown");
const spVol = document.getElementById("sp-vol");

function setupAudio() {
  if (!audioCtx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    audioCtx = new AudioCtx();
    gainNode = audioCtx.createGain();
    gainNode.gain.value = spVol ? Number(spVol.value) / 100 : 0.5;
    gainNode.connect(audioCtx.destination);
  }
  if (audioCtx.state === "suspended") {
    audioCtx.resume();
  }
}

function stopSound() {
  if (sourceNode) {
    try {
      sourceNode.stop();
      sourceNode.disconnect();
    } catch (_) {}
    sourceNode = null;
  }
  if (pianoTimer) {
    clearInterval(pianoTimer);
    pianoTimer = null;
  }
}

function makeNoiseBuffer(type) {
  const length = audioCtx.sampleRate * 3;
  const buffer = audioCtx.createBuffer(1, length, audioCtx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0, b0 = 0, b1 = 0, b2 = 0;

  for (let i = 0; i < length; i++) {
    const w = Math.random() * 2 - 1;
    if (type === "brown") {
      data[i] = ((last + 0.02 * w) / 1.02) * 2.3;
      last = data[i] / 2.3;
    } else if (type === "pink") {
      b0 = 0.99765 * b0 + w * 0.099046;
      b1 = 0.96300 * b1 + w * 0.2965164;
      b2 = 0.57000 * b2 + w * 1.0526913;
      data[i] = (b0 + b1 + b2 + w * 0.1848) * 0.14;
    } else {
      const pop = Math.random() > 0.9986 ? (Math.random() * 2 - 1) * 1.3 : 0;
      data[i] = w * 0.16 + pop;
    }
  }
  return buffer;
}

function playNote(freq, duration, volume) {
  if (!audioCtx || !gainNode) return;
  const now = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const env = audioCtx.createGain();
  const filter = audioCtx.createBiquadFilter();

  osc.type = "sine";
  osc.frequency.setValueAtTime(freq, now);

  filter.type = "lowpass";
  filter.frequency.setValueAtTime(860, now);

  env.gain.setValueAtTime(0.0001, now);
  env.gain.linearRampToValueAtTime(volume, now + 0.2);
  env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(filter);
  filter.connect(env);
  env.connect(gainNode);

  osc.start(now);
  osc.stop(now + duration + 0.05);
}

function startNoise(cfg) {
  const src = audioCtx.createBufferSource();
  src.buffer = makeNoiseBuffer(cfg.type);
  src.loop = true;

  const filter = audioCtx.createBiquadFilter();
  filter.type = cfg.filter;
  filter.frequency.value = cfg.freq;
  if (cfg.filter === "bandpass" && cfg.q) {
    filter.Q.value = cfg.q;
  }

  src.connect(filter);
  filter.connect(gainNode);
  src.start();
  sourceNode = src;
}

function startPiano(track) {
  const notes = PIANO_SCALES[track] || PIANO_SCALES["piano-einaudi"];
  let index = 0;

  const playNext = () => {
    playNote(notes[index % notes.length], 2.2, 0.22);
    index++;
  };

  playNext();
  pianoTimer = setInterval(playNext, 1300);
}

function playSelected() {
  setupAudio();
  stopSound();

  const track = spDropdown ? spDropdown.value : "rain";
  if (NOISE_SETTINGS[track]) {
    startNoise(NOISE_SETTINGS[track]);
  } else {
    startPiano(track);
  }

  isPlaying = true;
  if (spPlay) {
    spPlay.textContent = "❚❚";
  }
}

function pauseSelected() {
  stopSound();
  isPlaying = false;
  if (spPlay) {
    spPlay.textContent = "▶";
  }
}

if (spPlay) {
  spPlay.addEventListener("click", function () {
    if (isPlaying) {
      pauseSelected();
    } else {
      playSelected();
    }
  });
}

if (spDropdown) {
  spDropdown.addEventListener("change", function () {
    if (isPlaying) {
      playSelected();
    }
  });
}

if (spVol) {
  spVol.addEventListener("input", function () {
    if (gainNode && audioCtx) {
      gainNode.gain.setTargetAtTime(Number(spVol.value) / 100, audioCtx.currentTime, 0.03);
    }
  });
}