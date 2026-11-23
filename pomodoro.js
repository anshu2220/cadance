const dateEl = document.getElementById("current-date");
const today = new Date();
if (dateEl) {
  dateEl.textContent = today.toDateString();
}

const FOCUS_KEY = "cadance_focus_mins";
let focusMins = Number(localStorage.getItem(FOCUS_KEY)) || 0;

let totalSeconds = 25 * 60;
let timeLeft = totalSeconds;
let isFocusMode = true;
let timerId = null;

const clockEl = document.getElementById("clock-text");
const startPauseBtn = document.getElementById("start-pause-btn");
const resetBtn = document.getElementById("reset-btn");

function drawClock() {
  const m = String(Math.floor(timeLeft / 60)).padStart(2, "0");
  const s = String(timeLeft % 60).padStart(2, "0");
  clockEl.textContent = `${m}:${s}`;
  document.title = `${m}:${s} — CADANCE`;
}

document.querySelectorAll("#mode-row .mode-btn").forEach((btn) => {
  btn.addEventListener("click", function () {
    clearInterval(timerId);
    timerId = null;
    startPauseBtn.textContent = "start";

    const mode = btn.getAttribute("data-mode");
    const mins = Number(btn.getAttribute("data-mins")) || 25;
    isFocusMode = mode === "focus";
    totalSeconds = mins * 60;
    timeLeft = totalSeconds;

    document.querySelectorAll("#mode-row .mode-btn").forEach((b) => {
      b.classList.toggle("active", b === btn);
    });

    drawClock();
  });
});

startPauseBtn.addEventListener("click", function () {
  if (timerId) {
    clearInterval(timerId);
    timerId = null;
    startPauseBtn.textContent = "start";
    return;
  }

  startPauseBtn.textContent = "pause";
  timerId = setInterval(function () {
    timeLeft--;
    drawClock();

    if (timeLeft <= 0) {
      clearInterval(timerId);
      timerId = null;
      startPauseBtn.textContent = "start";

      if (isFocusMode) {
        focusMins += Math.round(totalSeconds / 60);
        localStorage.setItem(FOCUS_KEY, String(focusMins));
      }

      timeLeft = totalSeconds;
      drawClock();
    }
  }, 1000);
});

resetBtn.addEventListener("click", function () {
  clearInterval(timerId);
  timerId = null;
  startPauseBtn.textContent = "start";
  timeLeft = totalSeconds;
  drawClock();
});

drawClock();

// Sound Player with Dropdown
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
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    audioCtx = new AudioContextClass();
    gainNode = audioCtx.createGain();
    gainNode.gain.value = Number(spVol.value) / 100;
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

  let last = 0;
  let b0 = 0, b1 = 0, b2 = 0;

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

function playNote(freq, dur, vol) {
  if (!audioCtx || !gainNode) return;
  const now = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const env = audioCtx.createGain();
  const lp = audioCtx.createBiquadFilter();

  osc.type = "sine";
  osc.frequency.setValueAtTime(freq, now);

  lp.type = "lowpass";
  lp.frequency.setValueAtTime(860, now);

  env.gain.setValueAtTime(0.0001, now);
  env.gain.linearRampToValueAtTime(vol, now + 0.2);
  env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

  osc.connect(lp);
  lp.connect(env);
  env.connect(gainNode);

  osc.start(now);
  osc.stop(now + dur + 0.05);
}

function playSelected() {
  setupAudio();
  stopSound();

  const track = spDropdown.value;

  if (track === "rain") {
    const src = audioCtx.createBufferSource();
    src.buffer = makeNoiseBuffer("pink");
    src.loop = true;
    const filter = audioCtx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 1150;
    filter.Q.value = 0.6;
    src.connect(filter);
    filter.connect(gainNode);
    src.start();
    sourceNode = src;
  } else if (track === "waves") {
    const src = audioCtx.createBufferSource();
    src.buffer = makeNoiseBuffer("brown");
    src.loop = true;
    const filter = audioCtx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 410;
    src.connect(filter);
    filter.connect(gainNode);
    src.start();
    sourceNode = src;
  } else if (track === "fireplace") {
    const src = audioCtx.createBufferSource();
    src.buffer = makeNoiseBuffer("crackle");
    src.loop = true;
    const filter = audioCtx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 920;
    src.connect(filter);
    filter.connect(gainNode);
    src.start();
    sourceNode = src;
  } else if (track === "cafe") {
    const src = audioCtx.createBufferSource();
    src.buffer = makeNoiseBuffer("pink");
    src.loop = true;
    const filter = audioCtx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 600;
    filter.Q.value = 0.85;
    src.connect(filter);
    filter.connect(gainNode);
    src.start();
    sourceNode = src;
  } else {
    const scales = {
      "piano-einaudi": [261.63, 329.63, 392.00, 493.88, 392.00, 329.63],
      "piano-richter": [220.00, 261.63, 329.63, 440.00, 329.63, 261.63],
      "piano-debussy": [246.94, 369.99, 440.00, 554.37, 440.00, 369.99]
    };
    const notes = scales[track] || scales["piano-einaudi"];
    let i = 0;
    const step = () => {
      playNote(notes[i % notes.length], 2.2, 0.22);
      i++;
    };
    step();
    pianoTimer = setInterval(step, 1300);
  }

  isPlaying = true;
  spPlay.textContent = "❚❚";
}

function pauseSelected() {
  stopSound();
  isPlaying = false;
  spPlay.textContent = "▶";
}

spPlay.addEventListener("click", function () {
  if (isPlaying) {
    pauseSelected();
  } else {
    playSelected();
  }
});

spDropdown.addEventListener("change", function () {
  if (isPlaying) {
    playSelected();
  }
});

spVol.addEventListener("input", function () {
  if (gainNode && audioCtx) {
    gainNode.gain.setTargetAtTime(Number(spVol.value) / 100, audioCtx.currentTime, 0.03);
  }
});