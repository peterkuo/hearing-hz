'use strict';

const APP_ID = 'hearing-hz';
const STAGE_LABEL = 'Beta';
const STORAGE_LANG = APP_ID + '.language';
const STORAGE_STATE = APP_ID + '.state.v1';

const MIN_HZ = 20;
const MAX_HZ = 20000;
const AUDIO_FREQS = [250, 500, 1000, 2000, 4000, 8000, 12000];
const MAX_SAFE_GAIN = 0.65;

const AGE_TABLE = [
  { min: 17500, label: '≥ 17,500 Hz', key: 'ageUnder20' },
  { min: 16000, label: '16,000 – 17,499 Hz', key: 'age20s' },
  { min: 15000, label: '15,000 – 15,999 Hz', key: 'age25s' },
  { min: 14000, label: '14,000 – 14,999 Hz', key: 'age30s' },
  { min: 12000, label: '12,000 – 13,999 Hz', key: 'age40s' },
  { min: 10000, label: '10,000 – 11,999 Hz', key: 'age50s' },
  { min: 8000, label: '8,000 – 9,999 Hz', key: 'age60s' },
  { min: 0, label: '< 8,000 Hz', key: 'age70p' }
];

const SAMPLE_PROFILE = {
  isSample: true,
  sweepLeftHz: 14800,
  sweepRightHz: 14200,
  leftDb: { 250: 10, 500: 10, 1000: 10, 2000: 15, 4000: 15, 8000: 25, 12000: 35 },
  rightDb: { 250: 10, 500: 15, 1000: 10, 2000: 15, 4000: 20, 8000: 30, 12000: 40 },
  updatedAt: null
};

const el = id => document.getElementById(id);
const SVG_NS = 'http://www.w3.org/2000/svg';

function svgEl(tag, attrs = {}) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  return node;
}

function clamp(n, lo, hi) {
  return Math.max(lo, Math.min(hi, n));
}

function sliderToHz(val) {
  const t = clamp(Number(val) / 1000, 0, 1);
  return Math.round(MIN_HZ * Math.pow(MAX_HZ / MIN_HZ, t));
}

function hzToSlider(hz) {
  const f = clamp(Number(hz) || 1000, MIN_HZ, MAX_HZ);
  return Math.round((Math.log(f / MIN_HZ) / Math.log(MAX_HZ / MIN_HZ)) * 1000);
}

function formatHz(hz) {
  if (!Number.isFinite(hz) || hz <= 0) return '—';
  return Math.round(hz).toLocaleString('en-US');
}

function ageKeyForHz(hz) {
  if (!Number.isFinite(hz) || hz <= 0) return null;
  for (const row of AGE_TABLE) {
    if (hz >= row.min) return row.key;
  }
  return 'age70p';
}

function currentLang() {
  return document.documentElement.lang || 'en';
}

function t(key) {
  const dict = messages[currentLang()] || messages.en;
  return dict[key] || messages.en[key] || key;
}

function sanitizeDbMap(obj) {
  const out = {};
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return out;
  for (const f of AUDIO_FREQS) {
    const raw = obj[f] ?? obj[String(f)];
    if (typeof raw === 'number' && Number.isFinite(raw)) {
      out[f] = clamp(Math.round(raw / 5) * 5, 0, 80);
    }
  }
  return out;
}

function sanitizeRecord(item) {
  if (!item || typeof item !== 'object' || Array.isArray(item)) return null;
  const id = typeof item.id === 'string' && item.id.length <= 64 ? item.id : 'r-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6);
  const date = typeof item.date === 'string' && !Number.isNaN(Date.parse(item.date)) ? item.date : new Date().toISOString();
  const kind = ['sweep', 'audiogram', 'combined'].includes(item.kind) ? item.kind : 'sweep';
  const leftHz = typeof item.sweepLeftHz === 'number' && Number.isFinite(item.sweepLeftHz) ? clamp(Math.round(item.sweepLeftHz), MIN_HZ, MAX_HZ) : null;
  const rightHz = typeof item.sweepRightHz === 'number' && Number.isFinite(item.sweepRightHz) ? clamp(Math.round(item.sweepRightHz), MIN_HZ, MAX_HZ) : null;
  const leftDb = sanitizeDbMap(item.leftDb);
  const rightDb = sanitizeDbMap(item.rightDb);
  return { id, date, kind, sweepLeftHz: leftHz, sweepRightHz: rightHz, leftDb, rightDb };
}

function cloneSample() {
  return {
    isSample: true,
    sweepLeftHz: SAMPLE_PROFILE.sweepLeftHz,
    sweepRightHz: SAMPLE_PROFILE.sweepRightHz,
    leftDb: { ...SAMPLE_PROFILE.leftDb },
    rightDb: { ...SAMPLE_PROFILE.rightDb },
    updatedAt: null
  };
}

function emptyProfile() {
  return {
    isSample: false,
    sweepLeftHz: null,
    sweepRightHz: null,
    leftDb: {},
    rightDb: {},
    updatedAt: null
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_STATE);
    if (!raw) return { profile: cloneSample(), history: [] };
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { profile: cloneSample(), history: [] };
    }
    const history = Array.isArray(parsed.history)
      ? parsed.history.map(sanitizeRecord).filter(Boolean).slice(0, 60)
      : [];
    const p = parsed.profile;
    let profile;
    if (p && typeof p === 'object' && !Array.isArray(p)) {
      const isSample = p.isSample === true;
      const sweepLeftHz = typeof p.sweepLeftHz === 'number' && Number.isFinite(p.sweepLeftHz) ? clamp(Math.round(p.sweepLeftHz), MIN_HZ, MAX_HZ) : null;
      const sweepRightHz = typeof p.sweepRightHz === 'number' && Number.isFinite(p.sweepRightHz) ? clamp(Math.round(p.sweepRightHz), MIN_HZ, MAX_HZ) : null;
      const leftDb = sanitizeDbMap(p.leftDb);
      const rightDb = sanitizeDbMap(p.rightDb);
      const updatedAt = typeof p.updatedAt === 'string' && !Number.isNaN(Date.parse(p.updatedAt)) ? p.updatedAt : null;
      profile = { isSample, sweepLeftHz, sweepRightHz, leftDb, rightDb, updatedAt };
    } else {
      profile = cloneSample();
    }
    return { profile, history };
  } catch {
    return { profile: cloneSample(), history: [] };
  }
}

let state = loadState();

function saveState() {
  try {
    localStorage.setItem(STORAGE_STATE, JSON.stringify({
      version: 1,
      profile: state.profile,
      history: state.history.slice(0, 60)
    }));
  } catch { /* Private mode or full storage must not break playback. */ }
}

// Toast
const toast = el('toast');
let toastTimer = 0;
function showToast(message, durationMs = 1800) {
  if (!toast) return;
  clearTimeout(toastTimer);
  toast.textContent = String(message ?? '');
  if (typeof toast.showPopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    try { toast.showPopover(); } catch {}
  }
  toast.classList.add('show');
  toastTimer = setTimeout(() => {
    toast.classList.remove('show');
    if (typeof toast.hidePopover === 'function') {
      try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    }
  }, durationMs);
}

// Audio Engine (pure Web Audio, click-free ramps, iOS Safari fallback)
let audioCtx = null;
let toneNode = null;
let toneGain = null;
let panNode = null;
let leftGain = null;
let rightGain = null;
let pulseNodes = new Set();

let currentHz = 12000;
let currentChannel = 'both';
let currentVolume = 25;
let sweepMode = 'high-down';
let tonePlaying = false;
let sweepRunning = false;
let sweepRaf = 0;
let sweepStartTime = 0;
let sweepDurationMs = 12000;
let sweepFromHz = 20000;
let sweepToHz = 20;

let testScope = 'both';
let runner = {
  active: false,
  queue: [],
  idx: 0,
  low: 0,
  high: 80,
  level: 30,
  lastHeard: null,
  stepsInFreq: 0,
  workingLeft: {},
  workingRight: {},
  pulseTimer: 0
};
let selectedPoint = null;
let calibPlaying = false;

function isAudioBusy() {
  return tonePlaying || sweepRunning || runner.active || calibPlaying;
}

function gainFromVolume(percent) {
  const v = clamp(Number(percent) / 100, 0.01, 1);
  return Math.pow(v, 1.8) * MAX_SAFE_GAIN;
}

function gainFromDb(db) {
  // Maps relative test level 0 dB (softest) .. 80 dB (loudest) safely inside MAX_SAFE_GAIN.
  const norm = clamp(Number(db), 0, 80);
  const atten = Math.pow(10, (norm - 80) / 26); // smooth dynamic range usable on phone headphones
  return clamp(atten * MAX_SAFE_GAIN, 0.0005, MAX_SAFE_GAIN);
}

function ensureAudioContext() {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) throw Error('Web Audio unavailable');
  if (!audioCtx) audioCtx = new Ctx();
  if (audioCtx.state === 'suspended' || audioCtx.state === 'interrupted') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function routeToChannel(ctx, sourceGain, channel) {
  if (typeof ctx.createStereoPanner === 'function') {
    const pan = ctx.createStereoPanner();
    pan.pan.value = channel === 'left' ? -1 : channel === 'right' ? 1 : 0;
    sourceGain.connect(pan);
    pan.connect(ctx.destination);
    return { pan, lg: null, rg: null, disconnect() { sourceGain.disconnect(); pan.disconnect(); } };
  }
  const merger = ctx.createChannelMerger(2);
  const lg = ctx.createGain();
  const rg = ctx.createGain();
  lg.gain.value = channel === 'right' ? 0 : 1;
  rg.gain.value = channel === 'left' ? 0 : 1;
  sourceGain.connect(lg);
  sourceGain.connect(rg);
  lg.connect(merger, 0, 0);
  rg.connect(merger, 0, 1);
  merger.connect(ctx.destination);
  return { pan: null, lg, rg, disconnect() { sourceGain.disconnect(); lg.disconnect(); rg.disconnect(); merger.disconnect(); } };
}

function updateToneRouting() {
  if (!toneGain || !audioCtx) return;
  const now = audioCtx.currentTime;
  if (panNode) {
    panNode.pan.setTargetAtTime(currentChannel === 'left' ? -1 : currentChannel === 'right' ? 1 : 0, now, 0.02);
  } else if (leftGain && rightGain) {
    leftGain.gain.setTargetAtTime(currentChannel === 'right' ? 0 : 1, now, 0.02);
    rightGain.gain.setTargetAtTime(currentChannel === 'left' ? 0 : 1, now, 0.02);
  }
}

function stopContinuousTone() {
  tonePlaying = false;
  calibPlaying = false;
  const osc = toneNode;
  const g = toneGain;
  const p = panNode;
  const lg = leftGain;
  const rg = rightGain;
  toneNode = null;
  toneGain = null;
  panNode = null;
  leftGain = null;
  rightGain = null;
  if (osc && g && audioCtx) {
    const now = audioCtx.currentTime;
    try {
      g.gain.cancelScheduledValues(now);
      g.gain.setValueAtTime(Math.max(g.gain.value, 0.0001), now);
      g.gain.linearRampToValueAtTime(0.0001, now + 0.035);
      osc.stop(now + 0.05);
      setTimeout(() => {
        try { osc.disconnect(); } catch {}
        try { g.disconnect(); } catch {}
        try { if (p) p.disconnect(); } catch {}
        try { if (lg) lg.disconnect(); } catch {}
        try { if (rg) rg.disconnect(); } catch {}
      }, 90);
    } catch {}
  }
  syncAudioButtons();
}

function startContinuousTone(hz = currentHz, channel = currentChannel, gainVal = gainFromVolume(currentVolume)) {
  try {
    const ctx = ensureAudioContext();
    stopContinuousTone();
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(clamp(hz, MIN_HZ, MAX_HZ), ctx.currentTime);
    g.gain.setValueAtTime(0.0001, ctx.currentTime);
    osc.connect(g);
    const routing = routeToChannel(ctx, g, channel);
    osc.start(ctx.currentTime);
    g.gain.linearRampToValueAtTime(clamp(gainVal, 0.0005, MAX_SAFE_GAIN), ctx.currentTime + 0.045);

    toneNode = osc;
    toneGain = g;
    panNode = routing.pan;
    leftGain = routing.lg;
    rightGain = routing.rg;
    tonePlaying = true;
    syncAudioButtons();
    return true;
  } catch {
    showToast(t('audioError'));
    return false;
  }
}

function setLiveFrequency(hz) {
  currentHz = clamp(Math.round(hz), MIN_HZ, MAX_HZ);
  el('freqValue').textContent = formatHz(currentHz);
  el('freqSlider').value = String(hzToSlider(currentHz));
  const ageKey = ageKeyForHz(currentHz);
  el('liveAgeBand').textContent = ageKey ? t(ageKey) : '—';
  for (const btn of document.querySelectorAll('#freqPresets .chip')) {
    const target = Number(btn.dataset.hz);
    btn.classList.toggle('active', Math.abs(target - currentHz) <= Math.max(20, target * 0.04));
  }
  if (toneNode && audioCtx) {
    toneNode.frequency.setTargetAtTime(currentHz, audioCtx.currentTime, 0.025);
  }
  renderMeterSvg();
}

function playPulseTone(hz, channel, dbLevel, durationSec = 0.42) {
  try {
    const ctx = ensureAudioContext();
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    const now = ctx.currentTime;
    const peak = gainFromDb(dbLevel);
    osc.frequency.setValueAtTime(clamp(hz, MIN_HZ, MAX_HZ), now);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(peak, now + 0.035);
    g.gain.setValueAtTime(peak, now + durationSec - 0.05);
    g.gain.linearRampToValueAtTime(0.0001, now + durationSec);
    osc.connect(g);
    const routing = routeToChannel(ctx, g, channel);
    const entry = { osc, g, routing };
    pulseNodes.add(entry);
    osc.start(now);
    osc.stop(now + durationSec + 0.02);
    osc.onended = () => {
      try { osc.disconnect(); } catch {}
      try { routing.disconnect(); } catch {}
      pulseNodes.delete(entry);
    };
    return true;
  } catch {
    showToast(t('audioError'));
    return false;
  }
}

function stopAllPulses() {
  clearTimeout(runner.pulseTimer);
  for (const entry of pulseNodes) {
    try { entry.osc.stop(); } catch {}
    try { entry.osc.disconnect(); } catch {}
    try { entry.routing.disconnect(); } catch {}
  }
  pulseNodes.clear();
}

function stopSweep() {
  sweepRunning = false;
  cancelAnimationFrame(sweepRaf);
  stopContinuousTone();
  el('sweepActiveBar').hidden = true;
  syncAudioButtons();
}

function startSweep() {
  if (runner.active) stopThresholdTest();
  if (sweepMode === 'high-down') {
    sweepFromHz = 20000; sweepToHz = 20; sweepDurationMs = 15000;
  } else if (sweepMode === 'low-up') {
    sweepFromHz = 20; sweepToHz = 20000; sweepDurationMs = 15000;
  } else {
    sweepFromHz = 8000; sweepToHz = 20000; sweepDurationMs = 11000;
  }
  setLiveFrequency(sweepFromHz);
  if (!startContinuousTone(sweepFromHz, currentChannel, gainFromVolume(currentVolume))) return;
  sweepRunning = true;
  sweepStartTime = performance.now();
  el('sweepActiveBar').hidden = false;
  const isDown = sweepFromHz > sweepToHz;
  el('sweepHint').textContent = isDown ? t('sweepHintDown') : t('sweepHintUp');
  el('sweepMark').textContent = isDown ? t('markHeard') : t('markLost');
  syncAudioButtons();

  function tick(now) {
    if (!sweepRunning) return;
    const progress = clamp((now - sweepStartTime) / sweepDurationMs, 0, 1);
    const hz = sweepFromHz * Math.pow(sweepToHz / sweepFromHz, progress);
    setLiveFrequency(hz);
    if (progress >= 1) {
      stopSweep();
      return;
    }
    sweepRaf = requestAnimationFrame(tick);
  }
  sweepRaf = requestAnimationFrame(tick);
}

function commitSweepResult() {
  const recordedHz = currentHz;
  const ch = currentChannel;
  stopSweep();
  if (state.profile.isSample) state.profile = emptyProfile();
  if (ch === 'left') state.profile.sweepLeftHz = recordedHz;
  else if (ch === 'right') state.profile.sweepRightHz = recordedHz;
  else {
    state.profile.sweepLeftHz = recordedHz;
    state.profile.sweepRightHz = recordedHz;
  }
  state.profile.updatedAt = new Date().toISOString();
  pushHistoryRecord('sweep');
  saveState();
  renderAllSummaries();
  showToast(t('sweepSaved') + ' · ' + formatHz(recordedHz) + ' Hz');
}

function pushHistoryRecord(kind) {
  const p = state.profile;
  const rec = sanitizeRecord({
    id: 'r-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
    date: new Date().toISOString(),
    kind,
    sweepLeftHz: p.sweepLeftHz,
    sweepRightHz: p.sweepRightHz,
    leftDb: { ...p.leftDb },
    rightDb: { ...p.rightDb }
  });
  if (!rec) return;
  state.history.unshift(rec);
  state.history = state.history.slice(0, 60);
}

function syncAudioButtons() {
  const toneBtn = el('toneToggle');
  const toneLbl = el('toneToggleLabel');
  if (toneLbl) toneLbl.textContent = (tonePlaying && !sweepRunning && !calibPlaying) ? t('stopTone') : t('playTone');
  if (toneBtn) toneBtn.setAttribute('aria-pressed', String(tonePlaying && !sweepRunning && !calibPlaying));

  const sweepLbl = el('sweepToggleLabel');
  const sweepBtn = el('sweepToggle');
  if (sweepLbl) sweepLbl.textContent = sweepRunning ? t('stopSweep') : t('startSweep');
  if (sweepBtn) sweepBtn.setAttribute('aria-pressed', String(sweepRunning));

  const calibBtn = el('calibTone');
  if (calibBtn) {
    calibBtn.textContent = calibPlaying ? t('stopTone') : t('playRef1k');
    calibBtn.setAttribute('aria-pressed', String(calibPlaying));
  }
}

// Guided Threshold Check (simplified Hughson-Westlake binary search)
function buildTestQueue(scope) {
  const ears = scope === 'left' ? ['left'] : scope === 'right' ? ['right'] : ['left', 'right'];
  const q = [];
  for (const ear of ears) {
    for (const freq of AUDIO_FREQS) q.push({ ear, freq });
  }
  return q;
}

function startThresholdTest() {
  stopSweep();
  stopContinuousTone();
  stopAllPulses();
  runner.active = true;
  runner.queue = buildTestQueue(testScope);
  runner.idx = 0;
  runner.workingLeft = {};
  runner.workingRight = {};
  initCurrentRunnerFreq();
  el('runnerIdleActions').hidden = true;
  el('runnerLiveActions').hidden = false;
  el('repeatPulse').hidden = false;
  el('stopThreshold').hidden = false;
  renderRunnerStatus();
  scheduleRunnerPulse();
}

function initCurrentRunnerFreq() {
  runner.low = 0;
  runner.high = 80;
  runner.level = 30;
  runner.lastHeard = null;
  runner.stepsInFreq = 0;
}

function scheduleRunnerPulse(delayMs = 260) {
  clearTimeout(runner.pulseTimer);
  if (!runner.active) return;
  const item = runner.queue[runner.idx];
  if (!item) return;
  runner.pulseTimer = setTimeout(() => {
    if (!runner.active) return;
    playPulseTone(item.freq, item.ear, runner.level, 0.44);
  }, delayMs);
}

function renderRunnerStatus() {
  const total = runner.queue.length || (testScope === 'both' ? AUDIO_FREQS.length * 2 : AUDIO_FREQS.length);
  if (!runner.active) {
    el('runnerEarLabel').textContent = t('readyToStart');
    el('runnerStep').textContent = '0 / ' + total;
    el('runnerProgress').style.width = '0%';
    el('runnerFreq').textContent = '—';
    el('runnerLevel').textContent = '—';
    el('runnerPrompt').textContent = t('runnerIdlePrompt');
    return;
  }
  const item = runner.queue[runner.idx];
  const pct = Math.round((runner.idx / runner.queue.length) * 100);
  el('runnerEarLabel').textContent = t('testingEar') + ' · ' + (item.ear === 'left' ? t('leftEar') : t('rightEar'));
  el('runnerStep').textContent = (runner.idx + 1) + ' / ' + runner.queue.length;
  el('runnerProgress').style.width = pct + '%';
  el('runnerFreq').textContent = formatHz(item.freq) + ' Hz';
  el('runnerLevel').textContent = runner.level + ' dB rel.';
  el('runnerPrompt').textContent = t('runnerActivePrompt');
}

function answerRunner(heard) {
  if (!runner.active) return;
  stopAllPulses();
  const item = runner.queue[runner.idx];
  runner.stepsInFreq += 1;
  if (heard) {
    runner.lastHeard = runner.level;
    runner.high = runner.level;
  } else {
    runner.low = runner.level + 5;
  }

  const converged = (runner.high - runner.low) <= 5 || runner.stepsInFreq >= 5;
  if (converged) {
    const threshold = runner.lastHeard !== null ? runner.lastHeard : clamp(runner.high, 0, 80);
    if (item.ear === 'left') runner.workingLeft[item.freq] = threshold;
    else runner.workingRight[item.freq] = threshold;
    runner.idx += 1;
    if (runner.idx >= runner.queue.length) {
      finishThresholdTest();
      return;
    }
    initCurrentRunnerFreq();
    renderRunnerStatus();
    scheduleRunnerPulse(340);
  } else {
    const mid = Math.round(((runner.low + runner.high) / 2) / 5) * 5;
    runner.level = clamp(mid, 0, 80);
    renderRunnerStatus();
    scheduleRunnerPulse(260);
  }
}

function finishThresholdTest() {
  stopAllPulses();
  runner.active = false;
  if (state.profile.isSample) state.profile = emptyProfile();
  if (Object.keys(runner.workingLeft).length) state.profile.leftDb = { ...state.profile.leftDb, ...runner.workingLeft };
  if (Object.keys(runner.workingRight).length) state.profile.rightDb = { ...state.profile.rightDb, ...runner.workingRight };
  state.profile.updatedAt = new Date().toISOString();
  const hasSweep = Boolean(state.profile.sweepLeftHz || state.profile.sweepRightHz);
  pushHistoryRecord(hasSweep ? 'combined' : 'audiogram');
  saveState();
  el('runnerIdleActions').hidden = false;
  el('runnerLiveActions').hidden = true;
  el('repeatPulse').hidden = true;
  el('stopThreshold').hidden = true;
  renderRunnerStatus();
  renderAllSummaries();
  showToast(t('testComplete'));
}

function stopThresholdTest() {
  stopAllPulses();
  runner.active = false;
  el('runnerIdleActions').hidden = false;
  el('runnerLiveActions').hidden = true;
  el('repeatPulse').hidden = true;
  el('stopThreshold').hidden = true;
  renderRunnerStatus();
}

// SVG Meter (20Hz-20kHz logarithmic scale with animated wave indicator)
function renderMeterSvg() {
  const svg = el('meterSvg');
  if (!svg) return;
  const W = 640, H = 128;
  const padL = 24, padR = 24;
  const span = W - padL - padR;
  svg.replaceChildren();

  // Horizontal axis line
  svg.append(svgEl('line', { x1: padL, y1: 92, x2: W - padR, y2: 92, stroke: '#cfcdc2', 'stroke-width': 2 }));

  const ticks = [20, 50, 100, 250, 500, 1000, 2000, 4000, 8000, 12000, 16000, 20000];
  const labels = { 20: '20', 100: '100', 500: '500', 1000: '1k', 4000: '4k', 8000: '8k', 12000: '12k', 20000: '20k' };
  const xOf = hz => padL + (Math.log(hz / MIN_HZ) / Math.log(MAX_HZ / MIN_HZ)) * span;

  // High-frequency ear-age zone subtle tint
  const x8k = xOf(8000);
  svg.append(svgEl('rect', { x: x8k, y: 14, width: W - padR - x8k, height: 78, fill: 'rgba(45,90,71,0.06)', rx: 6 }));

  for (const f of ticks) {
    const x = xOf(f);
    const major = Boolean(labels[f]);
    svg.append(svgEl('line', { x1: x, y1: major ? 76 : 84, x2: x, y2: 96, stroke: major ? '#8e968f' : '#c6c4b9', 'stroke-width': major ? 1.6 : 1 }));
    if (major) {
      const tx = svgEl('text', { x, y: 114, 'text-anchor': 'middle', fill: '#5a665f', 'font-size': 12, 'font-weight': 600 });
      tx.textContent = labels[f];
      svg.append(tx);
    }
  }

  // Sine wave visual proportional to log frequency
  const cycles = 2.5 + (Math.log(currentHz / MIN_HZ) / Math.log(MAX_HZ / MIN_HZ)) * 18;
  let d = '';
  for (let i = 0; i <= 140; i++) {
    const u = i / 140;
    const x = padL + u * span;
    const env = Math.sin(u * Math.PI);
    const y = 52 + Math.sin(u * Math.PI * 2 * cycles) * 26 * env;
    d += (i === 0 ? 'M' : 'L') + x.toFixed(1) + ',' + y.toFixed(1) + ' ';
  }
  svg.append(svgEl('path', {
    d: d.trim(), fill: 'none',
    stroke: tonePlaying ? '#b85a3a' : '#2d5a47',
    'stroke-width': tonePlaying ? 2.6 : 2,
    'stroke-linecap': 'round', opacity: tonePlaying ? 0.95 : 0.72
  }));

  // Active marker line & dot
  const mx = xOf(currentHz);
  svg.append(svgEl('line', { x1: mx, y1: 14, x2: mx, y2: 96, stroke: '#b85a3a', 'stroke-width': 2.2, 'stroke-dasharray': '4 3' }));
  svg.append(svgEl('circle', { cx: mx, cy: 92, r: 6.5, fill: '#b85a3a', stroke: '#fbfaf6', 'stroke-width': 2 }));
}

// SVG Audiogram renderer (used for both compact summary & full interactive view)
function renderAudiogram(svgId, width, height, interactive) {
  const svg = el(svgId);
  if (!svg) return;
  svg.replaceChildren();
  const padL = interactive ? 52 : 38;
  const padR = interactive ? 22 : 16;
  const padT = interactive ? 22 : 14;
  const padB = interactive ? 38 : 28;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const xOf = hz => padL + (AUDIO_FREQS.indexOf(hz) / (AUDIO_FREQS.length - 1)) * plotW;
  const yOf = db => padT + (clamp(db, 0, 80) / 80) * plotH;

  // Sensitivity bands
  svg.append(svgEl('rect', { x: padL, y: yOf(0), width: plotW, height: yOf(20) - yOf(0), fill: 'rgba(45,90,71,0.08)' }));
  svg.append(svgEl('rect', { x: padL, y: yOf(20), width: plotW, height: yOf(40) - yOf(20), fill: 'rgba(186,138,52,0.08)' }));
  svg.append(svgEl('rect', { x: padL, y: yOf(40), width: plotW, height: yOf(80) - yOf(40), fill: 'rgba(184,90,58,0.07)' }));

  // Subtle horizontal grid
  for (const db of [0, 20, 40, 60, 80]) {
    const y = yOf(db);
    svg.append(svgEl('line', { x1: padL, y1: y, x2: width - padR, y2: y, stroke: '#d6d4c8', 'stroke-width': 1 }));
    const lbl = svgEl('text', { x: padL - 8, y: y + 4, 'text-anchor': 'end', fill: '#5a665f', 'font-size': interactive ? 12 : 10, 'font-weight': 600 });
    lbl.textContent = String(db);
    svg.append(lbl);
  }

  // Vertical frequency grid & labels
  for (const f of AUDIO_FREQS) {
    const x = xOf(f);
    svg.append(svgEl('line', { x1: x, y1: padT, x2: x, y2: height - padB, stroke: '#dfddd2', 'stroke-width': 1 }));
    const lbl = svgEl('text', { x, y: height - padB + (interactive ? 22 : 16), 'text-anchor': 'middle', fill: '#5a665f', 'font-size': interactive ? 12 : 10, 'font-weight': 600 });
    lbl.textContent = f >= 1000 ? (f / 1000) + 'k' : String(f);
    svg.append(lbl);
  }

  // Axis frame
  svg.append(svgEl('rect', { x: padL, y: padT, width: plotW, height: plotH, fill: 'none', stroke: '#c5c3b6', 'stroke-width': 1.2 }));

  const plotEar = (data, otherData, color, isRight) => {
    const pts = AUDIO_FREQS.filter(f => typeof data[f] === 'number').map(f => {
      const overlap = typeof otherData[f] === 'number' && otherData[f] === data[f];
      const offset = overlap ? (isRight ? (interactive ? 10 : 4) : (interactive ? -10 : -4)) : 0;
      return { f, db: data[f], x: xOf(f) + offset, y: yOf(data[f]) };
    });
    if (pts.length > 1) {
      svg.append(svgEl('path', {
        d: pts.map((p, i) => (i === 0 ? 'M' : 'L') + p.x.toFixed(1) + ',' + p.y.toFixed(1)).join(' '),
        fill: 'none', stroke: color, 'stroke-width': interactive ? 2.6 : 2,
        'stroke-dasharray': isRight ? '6 4' : 'none', 'stroke-linejoin': 'round'
      }));
    }
    for (const p of pts) {
      if (isRight) {
        const s = interactive ? 6 : 4.5;
        const g = svgEl('g', { class: interactive ? 'pt-hit' : '' });
        g.append(svgEl('line', { x1: p.x - s, y1: p.y - s, x2: p.x + s, y2: p.y + s, stroke: color, 'stroke-width': 2.5, 'stroke-linecap': 'round' }));
        g.append(svgEl('line', { x1: p.x + s, y1: p.y - s, x2: p.x - s, y2: p.y + s, stroke: color, 'stroke-width': 2.5, 'stroke-linecap': 'round' }));
        if (interactive) {
          const hit = svgEl('circle', { cx: p.x, cy: p.y, r: 9, fill: 'transparent', tabindex: 0, role: 'button', 'aria-label': `Right ${p.f} Hz ${p.db} dB` });
          hit.addEventListener('click', () => inspectPoint('right', p.f, p.db));
          hit.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); inspectPoint('right', p.f, p.db); } });
          g.append(hit);
        }
        svg.append(g);
      } else {
        const c = svgEl('circle', { cx: p.x, cy: p.y, r: interactive ? 5.5 : 4.2, fill: '#fbfaf6', stroke: color, 'stroke-width': 2.5 });
        const g = svgEl('g', { class: interactive ? 'pt-hit' : '' });
        g.append(c);
        if (interactive) {
          const hit = svgEl('circle', { cx: p.x, cy: p.y, r: 9, fill: 'transparent', tabindex: 0, role: 'button', 'aria-label': `Left ${p.f} Hz ${p.db} dB` });
          hit.addEventListener('click', () => inspectPoint('left', p.f, p.db));
          hit.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); inspectPoint('left', p.f, p.db); } });
          g.append(hit);
        }
        svg.append(g);
      }
    }
  };

  plotEar(state.profile.leftDb, state.profile.rightDb, '#2d5a47', false);
  plotEar(state.profile.rightDb, state.profile.leftDb, '#b85a3a', true);
}

function inspectPoint(ear, freq, db) {
  selectedPoint = { ear, freq, db };
  const earLabel = ear === 'left' ? t('leftEar') : t('rightEar');
  el('inspectorText').textContent = `${earLabel} · ${formatHz(freq)} Hz · ${db} dB rel.`;
  el('replayPoint').hidden = false;
  playPulseTone(freq, ear, db, 0.45);
}

function overallEarAgeKey(profile) {
  const vals = [profile.sweepLeftHz, profile.sweepRightHz].filter(n => typeof n === 'number' && Number.isFinite(n));
  if (!vals.length) return null;
  return ageKeyForHz(Math.min(...vals));
}

function renderAgeTable() {
  const body = el('ageTableBody');
  if (!body) return;
  body.replaceChildren();
  for (const row of AGE_TABLE) {
    const tr = document.createElement('tr');
    const tdF = document.createElement('td');
    tdF.dir = 'ltr';
    tdF.textContent = row.label;
    const tdA = document.createElement('td');
    tdA.textContent = t(row.key);
    tr.append(tdF, tdA);
    body.append(tr);
  }
}

function renderHistoryList() {
  const list = el('historyList');
  const empty = el('historyEmpty');
  if (!list || !empty) return;
  list.replaceChildren();
  empty.hidden = state.history.length > 0;
  for (const rec of state.history) {
    const li = document.createElement('li');
    li.className = 'history-item';

    const meta = document.createElement('div');
    meta.className = 'history-meta';
    const dt = new Date(rec.date);
    const stamp = Number.isNaN(dt.getTime()) ? rec.date : dt.toLocaleString(currentLang(), { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
    const kindText = rec.kind === 'audiogram' ? t('audioLabel') : rec.kind === 'combined' ? t('bothLabel') : t('sweepLabel');
    const ageKey = overallEarAgeKey(rec);
    const title = document.createElement('strong');
    title.textContent = kindText + ' · ' + (ageKey ? t(ageKey) : t('notTested'));

    const detail = document.createElement('small');
    const lStr = rec.sweepLeftHz ? `L ${formatHz(rec.sweepLeftHz)} Hz` : 'L —';
    const rStr = rec.sweepRightHz ? `R ${formatHz(rec.sweepRightHz)} Hz` : 'R —';
    detail.dir = 'ltr';
    detail.textContent = `${stamp} · ${lStr} / ${rStr}`;
    meta.append(title, detail);

    const btns = document.createElement('div');
    btns.className = 'history-btns';
    const loadBtn = document.createElement('button');
    loadBtn.type = 'button';
    loadBtn.className = 'btn btn-ghost btn-compact';
    loadBtn.textContent = t('loadRecord');
    loadBtn.onclick = () => {
      state.profile = {
        isSample: false,
        sweepLeftHz: rec.sweepLeftHz,
        sweepRightHz: rec.sweepRightHz,
        leftDb: { ...rec.leftDb },
        rightDb: { ...rec.rightDb },
        updatedAt: rec.date
      };
      saveState();
      renderAllSummaries();
      switchTab('tabSweep');
      showToast(t('loadRecord'));
    };

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'btn btn-ghost btn-compact danger-text';
    delBtn.textContent = t('deleteRecord');
    delBtn.onclick = () => {
      state.history = state.history.filter(x => x.id !== rec.id);
      saveState();
      renderHistoryList();
    };
    btns.append(loadBtn, delBtn);
    li.append(meta, btns);
    list.append(li);
  }
}

function renderAllSummaries() {
  const p = state.profile;
  const badgeText = p.isSample ? t('sampleBadge') : t('liveBadge');
  for (const id of ['sampleBadge', 'audioSampleBadge']) {
    const node = el(id);
    if (!node) continue;
    node.textContent = badgeText;
    node.classList.toggle('live', !p.isSample);
  }

  el('summaryLeftHz').textContent = p.sweepLeftHz ? formatHz(p.sweepLeftHz) + ' Hz' : '—';
  el('summaryRightHz').textContent = p.sweepRightHz ? formatHz(p.sweepRightHz) + ' Hz' : '—';
  const lAge = ageKeyForHz(p.sweepLeftHz);
  const rAge = ageKeyForHz(p.sweepRightHz);
  el('summaryLeftAge').textContent = lAge ? t(lAge) : t('notTested');
  el('summaryRightAge').textContent = rAge ? t(rAge) : t('notTested');
  const overall = overallEarAgeKey(p);
  el('summaryOverallAge').textContent = overall ? t(overall) : t('notTested');
  el('summaryNote').textContent = p.isSample ? t('sampleHint') : t('measuredHint');

  renderAudiogram('miniAudiogram', 420, 200, false);
  renderAudiogram('mainAudiogram', 560, 320, true);
  renderHistoryList();
}

// Tabs
const TABS = [
  { btn: 'tabSweep', panel: 'panelSweep' },
  { btn: 'tabAudio', panel: 'panelAudio' },
  { btn: 'tabHistory', panel: 'panelHistory' }
];
function switchTab(activeBtnId) {
  for (const tab of TABS) {
    const on = tab.btn === activeBtnId;
    const b = el(tab.btn);
    const p = el(tab.panel);
    b.classList.toggle('active', on);
    b.setAttribute('aria-selected', String(on));
    p.hidden = !on;
    p.classList.toggle('active', on);
  }
}

// Share text summary & PNG result card
async function shareSummaryText() {
  const p = state.profile;
  const ageKey = overallEarAgeKey(p);
  const lines = [
    `${t('appName')} (${RELEASE} · ${STAGE_LABEL})`,
    `${t('leftEar')}: ${p.sweepLeftHz ? formatHz(p.sweepLeftHz) + ' Hz' : '—'}`,
    `${t('rightEar')}: ${p.sweepRightHz ? formatHz(p.sweepRightHz) + ' Hz' : '—'}`,
    `${t('overallEarAge')}: ${ageKey ? t(ageKey) : t('notTested')}`
  ];
  const text = lines.join('\n');
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
    } else {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.append(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    showToast(t('copied'));
  } catch {
    showToast(t('copyFailed'));
  }
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.setAttribute('href', url);
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function exportPngCard() {
  const W = 900, H = 520;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.fillStyle = '#f4f2ec';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#fbfaf6';
  ctx.strokeStyle = '#dbd9cf';
  ctx.lineWidth = 2;
  ctx.fillRect(36, 36, W - 72, H - 72);
  ctx.strokeRect(36, 36, W - 72, H - 72);

  ctx.fillStyle = '#1e2a24';
  ctx.font = '700 32px system-ui, sans-serif';
  ctx.fillText(t('appName'), 72, 96);
  ctx.fillStyle = '#5a665f';
  ctx.font = '500 18px system-ui, sans-serif';
  ctx.fillText(`${RELEASE} · ${STAGE_LABEL}  |  ${state.profile.isSample ? t('sampleBadge') : t('liveBadge')}`, 72, 128);

  const ageKey = overallEarAgeKey(state.profile);
  ctx.fillStyle = '#2d5a47';
  ctx.font = '700 44px system-ui, sans-serif';
  ctx.fillText(ageKey ? t(ageKey) : t('notTested'), 72, 204);
  ctx.fillStyle = '#5a665f';
  ctx.font = '500 20px system-ui, sans-serif';
  ctx.fillText(`L: ${state.profile.sweepLeftHz ? formatHz(state.profile.sweepLeftHz) + ' Hz' : '—'}    R: ${state.profile.sweepRightHz ? formatHz(state.profile.sweepRightHz) + ' Hz' : '—'}`, 72, 244);

  // Simple mini audiogram bars
  const gx = 72, gy = 290, gw = W - 144, gh = 140;
  ctx.strokeStyle = '#d4d2c6';
  ctx.lineWidth = 1;
  ctx.strokeRect(gx, gy, gw, gh);
  const drawLine = (data, color, dash) => {
    const pts = AUDIO_FREQS.filter(f => typeof data[f] === 'number').map(f => ({
      x: gx + (AUDIO_FREQS.indexOf(f) / (AUDIO_FREQS.length - 1)) * gw,
      y: gy + (data[f] / 80) * gh
    }));
    if (pts.length < 2) return;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.setLineDash(dash);
    ctx.beginPath();
    pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.stroke();
    ctx.restore();
  };
  drawLine(state.profile.leftDb, '#2d5a47', []);
  drawLine(state.profile.rightDb, '#b85a3a', [8, 6]);

  ctx.fillStyle = '#5a665f';
  ctx.font = '400 15px system-ui, sans-serif';
  ctx.fillText('by TaiOne · Self-reference only, not a medical diagnosis.', 72, 464);

  canvas.toBlob(blob => {
    if (!blob) return;
    downloadBlob(blob, 'hearing-hz-card.png');
    showToast(t('pngSaved'));
  }, 'image/png');
}

function exportJsonBackup() {
  const payload = {
    app: APP_ID,
    release: RELEASE,
    exportedAt: new Date().toISOString(),
    profile: state.profile,
    history: state.history
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  downloadBlob(blob, 'hearing-hz-backup.json');
  showToast(t('jsonExported'));
}

async function importJsonBackup(file) {
  try {
    const text = await file.text();
    const parsed = JSON.parse(text);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw Error('bad');
    if (parsed.app && parsed.app !== APP_ID) throw Error('wrong app');
    const history = Array.isArray(parsed.history) ? parsed.history.map(sanitizeRecord).filter(Boolean).slice(0, 60) : [];
    const p = parsed.profile && typeof parsed.profile === 'object' ? sanitizeRecord({ ...parsed.profile, id: 'p', date: parsed.profile.updatedAt || new Date().toISOString(), kind: 'combined' }) : null;
    if (p) {
      state.profile = {
        isSample: parsed.profile.isSample === true,
        sweepLeftHz: p.sweepLeftHz,
        sweepRightHz: p.sweepRightHz,
        leftDb: p.leftDb,
        rightDb: p.rightDb,
        updatedAt: p.date
      };
    }
    state.history = history;
    saveState();
    renderAllSummaries();
    showToast(t('jsonImported'));
  } catch {
    showToast(t('jsonInvalid'));
  }
}

// Language setup (standard kit contract)
const language = el('language');
const dialog = document.querySelector('dialog');
let choice = matchLanguage(new URLSearchParams(location.search).get('lang'));
try { choice ||= matchLanguage(localStorage.getItem(STORAGE_LANG)); } catch {}
el('version').textContent = RELEASE + ' · ' + STAGE_LABEL;
const activeVerEl = el('activeVersion');
if (activeVerEl) activeVerEl.textContent = RELEASE + ' · ' + STAGE_LABEL;

language.add(new Option('', 'auto'));
for (const [code, text] of Object.entries(messages)) language.add(new Option(text.name, code));

function translate() {
  const code = choice || detectLanguage(navigator.languages, navigator.language);
  const dict = messages[code];
  document.documentElement.lang = code;
  document.documentElement.dir = code === 'ar' ? 'rtl' : 'ltr';
  document.title = dict.appName;
  language.options[0].textContent = dict.auto;
  language.value = choice || 'auto';
  for (const id of ['language', 'help', 'close']) el(id).setAttribute('aria-label', dict[id]);
  for (const node of document.querySelectorAll('[data-text]')) {
    const key = node.dataset.text;
    if (dict[key]) node.textContent = dict[key];
  }
  const fb = el('feedback');
  if (fb) {
    const params = new URLSearchParams({ app: APP_ID, v: RELEASE, lang: code });
    fb.setAttribute('href', 'https://peterkuo.github.io/webApps/feedback/?' + params.toString());
  }
  setLiveFrequency(currentHz);
  renderAgeTable();
  renderAllSummaries();
  renderRunnerStatus();
  syncAudioButtons();
}

language.onchange = () => {
  choice = matchLanguage(language.value);
  try {
    if (choice) localStorage.setItem(STORAGE_LANG, choice);
    else localStorage.removeItem(STORAGE_LANG);
  } catch {}
  if (location.protocol !== 'file:') {
    const url = new URL(location.href);
    url.searchParams.delete('lang');
    history.replaceState(null, '', url);
  }
  translate();
};

window.addEventListener('languagechange', () => { if (!choice) translate(); });

// Event bindings
el('help').onclick = () => {
  stopSweep();
  stopContinuousTone();
  dialog.showModal();
};
el('openInstallHelp').onclick = () => {
  stopSweep();
  stopContinuousTone();
  dialog.showModal();
};

for (const tab of TABS) {
  el(tab.btn).onclick = () => switchTab(tab.btn);
}

el('freqSlider').addEventListener('input', e => {
  if (sweepRunning) stopSweep();
  setLiveFrequency(sliderToHz(e.target.value));
});

for (const btn of document.querySelectorAll('#freqPresets .chip')) {
  btn.onclick = () => {
    if (sweepRunning) stopSweep();
    setLiveFrequency(Number(btn.dataset.hz));
  };
}

for (const btn of document.querySelectorAll('[data-ch]')) {
  btn.onclick = () => {
    currentChannel = btn.dataset.ch;
    for (const b of document.querySelectorAll('[data-ch]')) b.classList.toggle('active', b === btn);
    updateToneRouting();
  };
}

el('volumeSlider').addEventListener('input', e => {
  currentVolume = clamp(Number(e.target.value), 1, 100);
  el('volumeReadout').textContent = currentVolume + '%';
  if (toneGain && audioCtx && !calibPlaying) {
    toneGain.gain.setTargetAtTime(gainFromVolume(currentVolume), audioCtx.currentTime, 0.02);
  }
});

for (const btn of document.querySelectorAll('[data-mode]')) {
  btn.onclick = () => {
    if (sweepRunning) stopSweep();
    sweepMode = btn.dataset.mode;
    for (const b of document.querySelectorAll('[data-mode]')) b.classList.toggle('active', b === btn);
  };
}

el('toneToggle').onclick = () => {
  if (runner.active) stopThresholdTest();
  if (sweepRunning) stopSweep();
  if (tonePlaying && !calibPlaying) stopContinuousTone();
  else startContinuousTone(currentHz, currentChannel, gainFromVolume(currentVolume));
};

el('sweepToggle').onclick = () => {
  if (sweepRunning) stopSweep();
  else startSweep();
};

el('sweepMark').onclick = () => {
  if (sweepRunning) commitSweepResult();
};

el('shareSummary').onclick = () => { shareSummaryText(); };
el('exportCard').onclick = () => { exportPngCard(); };

for (const btn of document.querySelectorAll('[data-scope]')) {
  btn.onclick = () => {
    if (runner.active) stopThresholdTest();
    testScope = btn.dataset.scope;
    for (const b of document.querySelectorAll('[data-scope]')) b.classList.toggle('active', b === btn);
    renderRunnerStatus();
  };
}

el('calibTone').onclick = () => {
  if (runner.active) stopThresholdTest();
  if (sweepRunning) stopSweep();
  if (calibPlaying) stopContinuousTone();
  else {
    calibPlaying = true;
    startContinuousTone(1000, 'both', gainFromVolume(currentVolume));
    calibPlaying = tonePlaying;
    syncAudioButtons();
  }
};

el('startThreshold').onclick = () => startThresholdTest();
el('stopThreshold').onclick = () => stopThresholdTest();
el('repeatPulse').onclick = () => scheduleRunnerPulse(60);
el('btnHeard').onclick = () => answerRunner(true);
el('btnNotHeard').onclick = () => answerRunner(false);

el('replayPoint').onclick = () => {
  if (selectedPoint) playPulseTone(selectedPoint.freq, selectedPoint.ear, selectedPoint.db, 0.45);
};

el('loadSampleBtn').onclick = () => {
  state.profile = cloneSample();
  saveState();
  renderAllSummaries();
  showToast(t('sampleLoaded'));
};

el('clearDataBtn').onclick = () => {
  stopThresholdTest();
  state.profile = emptyProfile();
  state.history = [];
  selectedPoint = null;
  el('replayPoint').hidden = true;
  el('inspectorText').textContent = t('tapPointHint');
  saveState();
  renderAllSummaries();
  showToast(t('dataCleared'));
};

el('exportJson').onclick = () => exportJsonBackup();
el('importJsonBtn').onclick = () => el('importJsonInput').click();
el('importJsonInput').addEventListener('change', e => {
  const file = e.target.files?.[0];
  if (file) importJsonBackup(file);
  e.target.value = '';
});

// Keyboard & lifecycle safety
document.addEventListener('keydown', e => {
  if (e.key === ' ' && !e.ctrlKey && !e.metaKey && !e.altKey) {
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA' || tag === 'BUTTON' || dialog.open) return;
    e.preventDefault();
    el('toneToggle').click();
  }
});

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible') {
    stopSweep();
    stopContinuousTone();
    stopAllPulses();
  }
});
window.addEventListener('pagehide', () => {
  stopSweep();
  stopContinuousTone();
  stopAllPulses();
});

// Initial boot
translate();

;(() => {
  const b = typeof document !== 'undefined' && document.getElementById('helpShareApp');
  if (!b || b.dataset.boundShareApp) return;
  b.dataset.boundShareApp = '1';
  b.addEventListener('click', async () => {
    const u = (location.protocol === 'http:' || location.protocol === 'https:') ? (location.origin + location.pathname) : location.href;
    const title = document.title || '';
    try {
      if (navigator.share) { await navigator.share({ title, url: u }); return; }
    } catch (e) { if (e && e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(u); } catch { window.prompt('URL', u); }
  });
})();
