'use strict';

(() => {
  const CANVAS_WIDTH = 960;
  const CANVAS_HEIGHT = 540;
  const STORAGE_KEY = 'caligraphy_metronome_progress_v1';

  const BPM_MIN = 40;
  const BPM_MAX = 200;
  const BPM_START_HANDLE = 70;
  const BPM_KEY_RATE = 110; // BPM per second while holding A/D or Left/Right
  const BPM_FINE_DIVISOR = 3; // Shift or Space makes adjustment 3x finer

  const STATES = Object.freeze({
    MENU: 'menu',
    PLAYING: 'playing',
    PAUSED: 'paused',
    LEVEL_COMPLETE: 'level_complete',
    GAMEOVER: 'gameover',
    VICTORY: 'victory',
  });

  const FONTS = Object.freeze({
    display: '"Yuji Boku", "Palatino Linotype", "Book Antiqua", Georgia, serif',
    ui: '"Zen Maru Gothic", "Trebuchet MS", "Segoe UI", sans-serif',
  });

  const PALETTE = Object.freeze({
    creamTop: '#fdf8ee',
    creamMid: '#f4ead4',
    creamBottom: '#e5d4b3',
    duskTop: '#e7dac2',
    duskMid: '#cbb89c',
    duskBottom: '#a68d70',
    paperFiber: 'rgba(122, 88, 63, 0.065)',
    paperSpeck: 'rgba(61, 40, 27, 0.08)',
    brownDark: '#261810',
    brownInk: '#3d281b',
    brownSoft: '#624430',
    mistFar: 'rgba(122, 88, 63, 0.16)',
    mistMid: 'rgba(85, 57, 39, 0.25)',
    mistNear: 'rgba(44, 29, 20, 0.36)',
    red: '#a82d23',
    redBright: '#c84132',
    redDark: '#7d1e17',
    gold: '#be8f30',
    goldLight: '#e2bc63',
    goldPale: '#f2dda4',
    jade: '#2e6f4f',
  });

  // Track and HUD layout inside the 960x540 canvas.
  const LAYOUT = Object.freeze({
    hudHeight: 58,
    trackTop: 152,
    trackBottom: 428,
    trackHeight: 276,
    sledX: 210,
    laneBadgeX: 16,
    laneBadgeW: 96,
    railX: 112,
    railY: 484,
    railW: 736,
    railH: 20,
    railHitTop: 452,
    railHitBottom: 534,
    audioBtn: { x: 818, y: 12, w: 34, h: 34 },
    pauseBtn: { x: 858, y: 12, w: 36, h: 34 },
    menuBtn: { x: 900, y: 12, w: 46, h: 34 },
  });

  // Five pre-rendered handmade paper themes: parchment, teal, red, indigo, gold.
  const PAPER_THEMES = Object.freeze({
    parchment: Object.freeze({
      label: 'Parchment',
      seed: 10111,
      gradTop: '#fdf8ee',
      gradMid: '#f2e5c9',
      gradBottom: '#e1cda4',
      cloudColor: 'rgba(196, 166, 118, 0.14)',
      laidLine: 'rgba(110, 82, 48, 0.032)',
      fiberDark: 'rgba(116, 86, 56, 0.11)',
      fiberLight: 'rgba(255, 250, 238, 0.34)',
      speckColor: 'rgba(72, 50, 30, 0.12)',
      goldFleck: false,
      vignetteInner: 'rgba(255, 252, 244, 0.24)',
      vignetteOuter: 'rgba(98, 70, 40, 0.34)',
      sunCore: 'rgba(232, 134, 68, 0.42)',
      sunHaloMid: 'rgba(218, 174, 88, 0.18)',
      sunRing: 'rgba(182, 72, 50, 0.34)',
      sunDisc: 'rgba(214, 102, 58, 0.34)',
      mountains: [
        'rgba(148, 116, 82, 0.20)',
        'rgba(104, 74, 48, 0.29)',
        'rgba(62, 40, 24, 0.42)',
      ],
      trackTint: 'rgba(253, 248, 238, 0.66)',
      mistEdge: 'rgba(242, 229, 201, 0.26)',
    }),
    teal: Object.freeze({
      label: 'Teal',
      seed: 20227,
      gradTop: '#ebf4ef',
      gradMid: '#cce1da',
      gradBottom: '#9abeb5',
      cloudColor: 'rgba(74, 128, 118, 0.14)',
      laidLine: 'rgba(38, 78, 72, 0.035)',
      fiberDark: 'rgba(42, 86, 80, 0.12)',
      fiberLight: 'rgba(244, 252, 249, 0.36)',
      speckColor: 'rgba(28, 60, 58, 0.12)',
      goldFleck: false,
      vignetteInner: 'rgba(246, 255, 252, 0.20)',
      vignetteOuter: 'rgba(32, 72, 68, 0.36)',
      sunCore: 'rgba(242, 208, 134, 0.50)',
      sunHaloMid: 'rgba(212, 188, 126, 0.20)',
      sunRing: 'rgba(190, 143, 48, 0.34)',
      sunDisc: 'rgba(232, 178, 96, 0.42)',
      mountains: [
        'rgba(88, 134, 128, 0.22)',
        'rgba(48, 94, 92, 0.33)',
        'rgba(24, 58, 58, 0.46)',
      ],
      trackTint: 'rgba(246, 252, 249, 0.72)',
      mistEdge: 'rgba(204, 225, 218, 0.30)',
    }),
    red: Object.freeze({
      label: 'Red',
      seed: 30341,
      gradTop: '#fbeae1',
      gradMid: '#efc7b4',
      gradBottom: '#d89a82',
      cloudColor: 'rgba(176, 68, 50, 0.14)',
      laidLine: 'rgba(128, 42, 30, 0.034)',
      fiberDark: 'rgba(132, 42, 32, 0.12)',
      fiberLight: 'rgba(255, 242, 232, 0.32)',
      speckColor: 'rgba(98, 28, 22, 0.12)',
      goldFleck: false,
      vignetteInner: 'rgba(255, 246, 238, 0.20)',
      vignetteOuter: 'rgba(116, 32, 24, 0.38)',
      sunCore: 'rgba(252, 222, 148, 0.58)',
      sunHaloMid: 'rgba(234, 168, 98, 0.22)',
      sunRing: 'rgba(196, 72, 46, 0.32)',
      sunDisc: 'rgba(246, 198, 118, 0.48)',
      mountains: [
        'rgba(156, 74, 62, 0.22)',
        'rgba(116, 44, 34, 0.34)',
        'rgba(72, 24, 18, 0.48)',
      ],
      trackTint: 'rgba(253, 246, 238, 0.74)',
      mistEdge: 'rgba(239, 199, 180, 0.30)',
    }),
    indigo: Object.freeze({
      label: 'Indigo',
      seed: 40459,
      gradTop: '#31405e',
      gradMid: '#212d47',
      gradBottom: '#141c2e',
      cloudColor: 'rgba(104, 128, 178, 0.14)',
      laidLine: 'rgba(205, 218, 245, 0.035)',
      fiberDark: 'rgba(16, 22, 38, 0.26)',
      fiberLight: 'rgba(218, 228, 248, 0.15)',
      speckColor: 'rgba(226, 232, 248, 0.12)',
      goldFleck: false,
      vignetteInner: 'rgba(92, 116, 168, 0.12)',
      vignetteOuter: 'rgba(8, 12, 24, 0.54)',
      sunCore: 'rgba(253, 244, 214, 0.72)',
      sunHaloMid: 'rgba(226, 188, 114, 0.24)',
      sunRing: 'rgba(242, 221, 164, 0.42)',
      sunDisc: 'rgba(252, 246, 226, 0.80)',
      mountains: [
        'rgba(96, 118, 158, 0.32)',
        'rgba(52, 68, 102, 0.48)',
        'rgba(20, 28, 48, 0.68)',
      ],
      trackTint: 'rgba(244, 236, 220, 0.84)',
      mistEdge: 'rgba(176, 194, 224, 0.20)',
    }),
    gold: Object.freeze({
      label: 'Gold',
      seed: 50581,
      gradTop: '#fdf5d9',
      gradMid: '#eed896',
      gradBottom: '#d4b25c',
      cloudColor: 'rgba(196, 148, 44, 0.16)',
      laidLine: 'rgba(128, 92, 24, 0.036)',
      fiberDark: 'rgba(126, 86, 26, 0.12)',
      fiberLight: 'rgba(255, 250, 224, 0.42)',
      speckColor: 'rgba(104, 68, 18, 0.12)',
      goldFleck: true,
      vignetteInner: 'rgba(255, 250, 226, 0.22)',
      vignetteOuter: 'rgba(110, 76, 22, 0.38)',
      sunCore: 'rgba(255, 242, 184, 0.68)',
      sunHaloMid: 'rgba(218, 148, 56, 0.24)',
      sunRing: 'rgba(168, 45, 35, 0.32)',
      sunDisc: 'rgba(232, 120, 56, 0.36)',
      mountains: [
        'rgba(168, 124, 48, 0.22)',
        'rgba(122, 82, 28, 0.34)',
        'rgba(68, 44, 16, 0.48)',
      ],
      trackTint: 'rgba(253, 248, 232, 0.72)',
      mistEdge: 'rgba(238, 216, 150, 0.30)',
    }),
  });

  const PAPER_THEME_KEYS = Object.freeze(Object.keys(PAPER_THEMES));

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function createSeededRandom(seed) {
    let state = seed >>> 0;
    return () => {
      state = (state * 1664525 + 1013904223) >>> 0;
      return state / 4294967296;
    };
  }

  /**
   * Deterministically generate tempo segments starting at 105 BPM with
   * increasing variation across levels. Levels 2-3 use separate lane tempos;
   * levels 1, 4, and 5 share one tempo across all lanes.
   */
  function generateTempoSegments(seed, lanes, tempoMode, segmentCount, variation) {
    const START_BPM = 105;
    const SAFE_MIN = BPM_MIN + 5;
    const SAFE_MAX = BPM_MAX - 5;
    const rand = createSeededRandom(seed * 4099 + lanes * 131 + segmentCount * 17);
    const segments = [];
    const startLane = Math.floor(lanes / 2);
    let prevBase = START_BPM;

    for (let s = 0; s < segmentCount; s += 1) {
      const at = s === 0 ? 0 : Number((s / segmentCount).toFixed(2));
      let baseBpm = START_BPM;

      if (s > 0) {
        const progressWeight = 0.78 + 0.22 * (s / Math.max(1, segmentCount - 1));
        const maxDelta = Math.round(variation * progressWeight);
        const minDelta = Math.max(8, Math.round(variation * 0.62));
        const direction = prevBase > START_BPM ? -1 : prevBase < START_BPM ? 1 : (rand() < 0.5 ? 1 : -1);
        const magnitude = minDelta + Math.floor(rand() * Math.max(1, maxDelta - minDelta + 1));
        baseBpm = clamp(START_BPM + direction * magnitude, SAFE_MIN, SAFE_MAX);
      }
      prevBase = baseBpm;

      let tempos;
      if (tempoMode === 'separate') {
        const laneStep = Math.max(18, Math.round(16 + variation * 0.32));
        const jitter = Math.round(rand() * 6 - 3);
        const centerOffset = s === 0 ? 0 : jitter;
        const raw = [];
        for (let l = 0; l < lanes; l += 1) {
          const offsetFromStart = (l - startLane) * laneStep;
          const bpm = s === 0 && l === startLane
            ? START_BPM
            : clamp(baseBpm + centerOffset + offsetFromStart, SAFE_MIN, SAFE_MAX);
          raw.push(Math.round(bpm));
        }
        // Keep adjacent lanes cleanly separated even after clamping.
        for (let l = 1; l < raw.length; l += 1) {
          if (Math.abs(raw[l] - raw[l - 1]) < 14) {
            raw[l] = clamp(raw[l - 1] + 16, SAFE_MIN, SAFE_MAX);
          }
        }
        tempos = raw;
      } else {
        const sharedBpm = s === 0 ? START_BPM : Math.round(baseBpm);
        tempos = Array(lanes).fill(sharedBpm);
      }

      segments.push(Object.freeze({ at, tempos: Object.freeze(tempos) }));
    }

    return Object.freeze(segments);
  }

  // Five seeded level configurations.
  // Note: Level 5 length uses 18000 (consistent with 9000/11000/14000/16000, 66s timer, and 450 speed).
  const LEVEL_SPECS = Object.freeze([
    {
      id: 1,
      name: 'First Stroke',
      shortMeta: '2 Lanes \u2022 Shared BPM',
      paperTheme: 'parchment',
      lanes: 2,
      length: 9000,
      timeLimit: 65,
      speed: 280,
      tolerance: 14,
      pressureUp: 6,
      pressureDown: 10,
      blotDamage: 22,
      obstacleSpacing: 460,
      moveChance: 0,
      hopFreq: 0,
      greatChance: 0,
      blotSpeedBonus: 0,
      seed: 11,
      tempoMode: 'shared',
      segmentCount: 3,
      variation: 14,
      star2Score: 1900,
      star3Score: 2900,
      star2Sync: 50,
      star3Sync: 72,
    },
    {
      id: 2,
      name: 'Two Hands Two Tempos',
      shortMeta: '2 Lanes \u2022 Split \u2022 Moving',
      paperTheme: 'teal',
      lanes: 2,
      length: 11000,
      timeLimit: 65,
      speed: 320,
      tolerance: 10,
      pressureUp: 9,
      pressureDown: 10,
      blotDamage: 22,
      obstacleSpacing: 380,
      moveChance: 0.42,
      hopFreq: 0.52,
      greatChance: 0.12,
      blotSpeedBonus: 18,
      seed: 23,
      tempoMode: 'separate',
      segmentCount: 4,
      variation: 20,
      star2Score: 2300,
      star3Score: 3450,
      star2Sync: 52,
      star3Sync: 72,
    },
    {
      id: 3,
      name: 'The Great Blot',
      shortMeta: '3 Lanes \u2022 Split \u2022 Dense',
      paperTheme: 'red',
      lanes: 3,
      length: 14000,
      timeLimit: 72,
      speed: 360,
      tolerance: 10,
      pressureUp: 11,
      pressureDown: 10,
      blotDamage: 22,
      obstacleSpacing: 315,
      moveChance: 0.48,
      hopFreq: 0.72,
      greatChance: 0.34,
      blotSpeedBonus: 28,
      seed: 37,
      tempoMode: 'separate',
      segmentCount: 4,
      variation: 28,
      star2Score: 2900,
      star3Score: 4200,
      star2Sync: 52,
      star3Sync: 74,
    },
    {
      id: 4,
      name: 'Midnight Cadence',
      shortMeta: '3 Lanes \u2022 Fast \u2022 High Pressure',
      paperTheme: 'indigo',
      lanes: 3,
      length: 16000,
      timeLimit: 68,
      speed: 410,
      tolerance: 8,
      pressureUp: 16,
      pressureDown: 8,
      blotDamage: 26,
      obstacleSpacing: 265,
      moveChance: 0.56,
      hopFreq: 0.94,
      greatChance: 0.25,
      blotSpeedBonus: 92,
      seed: 53,
      tempoMode: 'shared',
      segmentCount: 5,
      variation: 38,
      star2Score: 3400,
      star3Score: 4900,
      star2Sync: 55,
      star3Sync: 75,
    },
    {
      id: 5,
      name: "The Master's Scroll",
      shortMeta: '4 Lanes \u2022 Shared \u2022 Tight',
      paperTheme: 'gold',
      lanes: 4,
      length: 18000,
      timeLimit: 66,
      speed: 450,
      tolerance: 7,
      pressureUp: 19,
      pressureDown: 7,
      blotDamage: 30,
      obstacleSpacing: 225,
      moveChance: 0.65,
      hopFreq: 1.18,
      greatChance: 0.32,
      blotSpeedBonus: 105,
      seed: 71,
      tempoMode: 'shared',
      segmentCount: 6,
      variation: 48,
      star2Score: 4000,
      star3Score: 5700,
      star2Sync: 56,
      star3Sync: 76,
    },
  ]);

  const RACES = Object.freeze(
    LEVEL_SPECS.map((spec) =>
      Object.freeze({
        ...spec,
        baseSpeed: Math.round(spec.speed * 0.8),
        syncSpeed: spec.speed,
        slowSpeed: Math.round(spec.speed * 0.4),
        startBpm: BPM_START_HANDLE,
        segments: generateTempoSegments(
          spec.seed,
          spec.lanes,
          spec.tempoMode,
          spec.segmentCount,
          spec.variation
        ),
      })
    )
  );

  // DOM references
  let canvas = null;
  let ctx = null;
  let overlayRoot = null;
  let overlayPanels = {};
  let dom = {};

  // Pre-rendered offscreen paper theme canvases (960x540 each)
  let paperThemeCache = {};

  // Single animation loop handle & timing
  let rafId = null;
  let lastTimestamp = 0;
  let ambientTime = 0;
  let ambientScroll = 0;

  // Persistent progress
  let progress = {};

  // Core game state
  let gameState = STATES.MENU;
  let currentRaceIndex = 0;
  let run = null;
  let lastResult = null;
  let listenersBound = false;

  // Input state (managed by a single set of listeners)
  const keys = {
    left: false,
    right: false,
    shift: false,
    space: false,
  };
  let isDraggingRail = false;
  let activePointerId = null;

  // Lightweight optional Web Audio metronome synthesizer (no external files)
  const sound = {
    enabled: true,
    ctx: null,
    unlock() {
      if (!this.enabled) return;
      if (this.ctx) {
        if (this.ctx.state === 'suspended' && typeof this.ctx.resume === 'function') {
          this.ctx.resume().catch(() => {});
        }
        return;
      }
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      try {
        this.ctx = new AudioCtx();
      } catch {
        this.ctx = null;
      }
    },
    tick(inSync, isDownbeat) {
      if (!this.enabled || !this.ctx || this.ctx.state !== 'running') return;
      try {
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        const freq = isDownbeat ? (inSync ? 740 : 520) : (inSync ? 560 : 410);
        osc.frequency.setValueAtTime(freq, now);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.48, now + 0.045);
        gain.gain.setValueAtTime(inSync ? 0.055 : 0.032, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.055);
      } catch {
        // Ignore transient audio scheduling issues.
      }
    },
    collect(isGold) {
      if (!this.enabled || !this.ctx || this.ctx.state !== 'running') return;
      try {
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(isGold ? 660 : 480, now);
        osc.frequency.exponentialRampToValueAtTime(isGold ? 1046 : 720, now + (isGold ? 0.14 : 0.08));
        gain.gain.setValueAtTime(isGold ? 0.08 : 0.045, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + (isGold ? 0.18 : 0.1));
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + (isGold ? 0.2 : 0.12));
      } catch {
        // Ignore audio issues.
      }
    },
    blotHit() {
      if (!this.enabled || !this.ctx || this.ctx.state !== 'running') return;
      try {
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(160, now);
        osc.frequency.exponentialRampToValueAtTime(52, now + 0.16);
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.2);
      } catch {
        // Ignore audio issues.
      }
    },
    tempoShift() {
      if (!this.enabled || !this.ctx || this.ctx.state !== 'running') return;
      const tones = [520, 680];
      tones.forEach((freq, i) => {
        try {
          const now = this.ctx.currentTime + i * 0.06;
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, now);
          gain.gain.setValueAtTime(0.06, now);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
          osc.connect(gain);
          gain.connect(this.ctx.destination);
          osc.start(now);
          osc.stop(now + 0.16);
        } catch {
          // Ignore audio issues.
        }
      });
    },
    defeat() {
      if (!this.enabled || !this.ctx || this.ctx.state !== 'running') return;
      const tones = [330, 262, 196];
      tones.forEach((freq, i) => {
        try {
          const now = this.ctx.currentTime + i * 0.12;
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, now);
          gain.gain.setValueAtTime(0.075, now);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
          osc.connect(gain);
          gain.connect(this.ctx.destination);
          osc.start(now);
          osc.stop(now + 0.26);
        } catch {
          // Ignore audio issues.
        }
      });
    },
    countdownBeep(isGo) {
      if (!this.enabled || !this.ctx || this.ctx.state !== 'running') return;
      try {
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = isGo ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(isGo ? 880 : 440, now);
        gain.gain.setValueAtTime(0.075, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + (isGo ? 0.26 : 0.14));
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + (isGo ? 0.28 : 0.16));
      } catch {
        // Ignore audio issues.
      }
    },
    fanfare() {
      if (!this.enabled || !this.ctx || this.ctx.state !== 'running') return;
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, i) => {
        try {
          const now = this.ctx.currentTime + i * 0.085;
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, now);
          gain.gain.setValueAtTime(0.07, now);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
          osc.connect(gain);
          gain.connect(this.ctx.destination);
          osc.start(now);
          osc.stop(now + 0.3);
        } catch {
          // Ignore audio issues.
        }
      });
    },
  };

  function loadProgress() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  }

  function saveProgress() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // Ignore storage quota or sandbox restrictions.
    }
  }

  function getRaceProgress(raceId) {
    const entry = progress[raceId];
    return {
      bestScore: entry && Number.isFinite(entry.bestScore) ? entry.bestScore : 0,
      stars: entry && Number.isFinite(entry.stars) ? entry.stars : 0,
      bestSync: entry && Number.isFinite(entry.bestSync) ? entry.bestSync : 0,
    };
  }

  function getTotalStars() {
    return RACES.reduce((sum, race) => sum + getRaceProgress(race.id).stars, 0);
  }

  function getTotalBestScore() {
    return RACES.reduce((sum, race) => sum + getRaceProgress(race.id).bestScore, 0);
  }

  function starsHtml(stars) {
    let out = '';
    for (let i = 1; i <= 3; i += 1) {
      out += i <= stars ? '<span>\u2605</span>' : '<span class="star-empty">\u2605</span>';
    }
    return out;
  }

  function escapeHtml(text) {
    return String(text)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function getLaneMetrics(lanes) {
    const laneHeight = LAYOUT.trackHeight / lanes;
    const centers = [];
    for (let i = 0; i < lanes; i += 1) {
      centers.push(LAYOUT.trackTop + laneHeight * (i + 0.5));
    }
    return { laneHeight, centers };
  }

  function getSegmentIndex(race, ratio) {
    let idx = 0;
    for (let i = 0; i < race.segments.length; i += 1) {
      if (ratio >= race.segments[i].at) idx = i;
    }
    return idx;
  }

  function getLaneTargetBpm(race, ratio, laneIndex) {
    const seg = race.segments[getSegmentIndex(race, ratio)];
    return seg.tempos[clamp(laneIndex, 0, seg.tempos.length - 1)];
  }

  /**
   * Build deterministic, always-passable ink blots, ink drops, and gold seals for a race.
   */
  function generateRaceEntities(race) {
    const rand = createSeededRandom(race.seed * 7919 + race.id * 101);
    const entities = [];
    const { laneHeight } = getLaneMetrics(race.lanes);

    let cursor = 680;
    let wave = 0;
    let prevSafeLane = Math.floor(race.lanes / 2);

    while (cursor < race.length - 360) {
      wave += 1;
      // Pick a guaranteed safe lane adjacent or equal to previous safe lane for fairness.
      const step = rand() < 0.34 ? 0 : rand() < 0.5 ? -1 : 1;
      const safeLane = clamp(prevSafeLane + step, 0, race.lanes - 1);
      prevSafeLane = safeLane;

      // Determine how many blots to place in this row (ALWAYS <= lanes - 1 so >= 1 lane is free).
      const maxBlots = race.lanes - 1;
      let blotCount = 1;
      if (race.lanes === 3) {
        const twoChance = race.id === 3 ? 0.65 : 0.82;
        blotCount = rand() < twoChance ? 2 : 1;
      } else if (race.lanes >= 4) {
        const r = rand();
        blotCount = r < 0.55 ? 3 : r < 0.92 ? 2 : 1;
      }
      blotCount = clamp(blotCount, 1, maxBlots);

      const candidateLanes = [];
      for (let l = 0; l < race.lanes; l += 1) {
        if (l !== safeLane) candidateLanes.push(l);
      }
      // Shuffle candidates deterministically.
      for (let i = candidateLanes.length - 1; i > 0; i -= 1) {
        const j = Math.floor(rand() * (i + 1));
        const tmp = candidateLanes[i];
        candidateLanes[i] = candidateLanes[j];
        candidateLanes[j] = tmp;
      }

      for (let b = 0; b < blotCount; b += 1) {
        const lane = candidateLanes[b];
        const isGreat = rand() < race.greatChance;
        // Moving blots appear strictly from level 2 onward.
        const isMoving = race.id >= 2 && rand() < race.moveChance;
        const baseRadius = isGreat
          ? clamp(laneHeight * 0.34, 20, 32)
          : clamp(laneHeight * 0.24, 15, 24);
        const speedOffset = race.blotSpeedBonus > 0 ? rand() * race.blotSpeedBonus : 0;
        const hopInterval = isMoving ? 1 / Math.max(0.25, race.hopFreq * (0.9 + rand() * 0.22)) : 0;
        const initialDir = lane === 0 ? 1 : lane === race.lanes - 1 ? -1 : rand() < 0.5 ? -1 : 1;

        entities.push({
          id: `blot_${wave}_${b}`,
          row: wave,
          type: 'blot',
          x: cursor + (rand() - 0.5) * 18,
          lane,
          fromLane: lane,
          targetLane: lane,
          hopDir: initialDir,
          hopInterval,
          hopTimer: isMoving ? hopInterval * (0.35 + rand() * 0.55) : 0,
          hopAnim: 0,
          yOffset: 0,
          baseRadius,
          isGreat,
          isMoving,
          speedOffset,
          seed: Math.floor(rand() * 100000),
          hit: false,
          collected: false,
        });
      }

      // Place a rare gold seal or an ink-drop row (3 drops) along the safe lane.
      const isGoldSeal = wave % 6 === 0 || (wave > 2 && rand() < 0.08);
      if (isGoldSeal) {
        entities.push({
          id: `seal_${wave}`,
          type: 'seal',
          x: cursor + (rand() - 0.5) * 24,
          lane: safeLane,
          yOffset: 0,
          baseRadius: 17,
          seed: Math.floor(rand() * 100000),
          phase: rand() * Math.PI * 2,
          collected: false,
          hit: false,
        });
      } else {
        const dropCount = 3;
        const dropStep = 44;
        const startX = cursor - ((dropCount - 1) * dropStep) / 2;
        for (let d = 0; d < dropCount; d += 1) {
          entities.push({
            id: `drop_${wave}_${d}`,
            row: wave,
            type: 'drop',
            x: startX + d * dropStep,
            lane: safeLane,
            yOffset: 0,
            baseRadius: 12,
            seed: Math.floor(rand() * 100000),
            phase: rand() * Math.PI * 2 + d * 0.45,
            collected: false,
            hit: false,
          });
        }
      }

      // Occasional mid-gap ink-drop row for rhythmic flow and cooling recovery.
      if (wave % 2 === 1 && cursor + race.obstacleSpacing * 0.55 < race.length - 420) {
        const bonusLane = clamp(safeLane + (rand() < 0.5 ? 0 : rand() < 0.5 ? -1 : 1), 0, race.lanes - 1);
        const midX = cursor + race.obstacleSpacing * 0.48;
        for (let d = 0; d < 2; d += 1) {
          entities.push({
            id: `drop_mid_${wave}_${d}`,
            row: wave,
            type: 'drop',
            x: midX + (d - 0.5) * 44,
            lane: bonusLane,
            yOffset: 0,
            baseRadius: 11.5,
            seed: Math.floor(rand() * 100000),
            phase: rand() * Math.PI * 2 + d * 0.5,
            collected: false,
            hit: false,
          });
        }
      }

      const jitter = (rand() - 0.45) * 65;
      cursor += Math.max(195, race.obstacleSpacing + jitter);
    }

    return entities;
  }

  function createRunState(raceIndex) {
    const race = RACES[clamp(raceIndex, 0, RACES.length - 1)];
    const startLane = Math.floor(race.lanes / 2);
    return {
      race,
      raceIndex: clamp(raceIndex, 0, RACES.length - 1),
      distance: 0,
      timeLeft: race.timeLimit,
      elapsed: 0,
      countdown: 3.0, // In-level 3-2-1 countdown
      lastCountdownInt: 4,
      goBannerTimer: 0,
      pressure: 10,
      score: 0,
      bpm: race.startBpm,
      lane: startLane,
      lanePos: startLane,
      speed: race.baseSpeed * 0.65,
      inSync: false,
      syncGrade: 'off_beat',
      syncTime: 0,
      perfectTime: 0,
      syncStreak: 0,
      offSyncGrace: 0,
      multiplier: 1,
      dropsCollected: 0,
      sealsCollected: 0,
      blotsHit: 0,
      invulnTimer: 0,
      hitSlowTimer: 0,
      hitFlash: 0,
      shakeTimer: 0,
      shakeMag: 0,
      lastSegmentIdx: 0,
      segmentFlash: 0,
      segmentBannerText: '',
      pendulumPhase: 0,
      pendulumAngle: 0,
      weightBpmPos: race.startBpm,
      centerPulse: 0,
      centerTicks: 0,
      trailTimer: 0,
      entities: generateRaceEntities(race),
      particles: [],
      popups: [],
      splashes: [],
      trail: [],
      failReason: '',
    };
  }

  function addPopup(x, y, text, color, scale = 1) {
    if (!run) return;
    run.popups.push({
      x,
      y,
      text,
      color,
      scale,
      life: 0.78,
      maxLife: 0.78,
    });
  }

  function spawnParticles(x, y, color, count, speedMin, speedMax, sizeMin, sizeMax) {
    if (!run) return;
    for (let i = 0; i < count; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const spd = speedMin + Math.random() * (speedMax - speedMin);
      run.particles.push({
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - 20,
        size: sizeMin + Math.random() * (sizeMax - sizeMin),
        color,
        life: 0.36 + Math.random() * 0.36,
        maxLife: 0.72,
      });
    }
  }

  // ---- Overlay / UI Sync ----

  function setState(nextState) {
    gameState = nextState;
    Object.entries(overlayPanels).forEach(([key, panel]) => {
      if (!panel) return;
      panel.hidden = key !== nextState;
    });
    if (nextState !== STATES.PLAYING) {
      isDraggingRail = false;
      activePointerId = null;
      keys.left = false;
      keys.right = false;
      keys.shift = false;
      keys.space = false;
    }
  }

  const RACE_KANJI = Object.freeze(['\u4E00', '\u4E8C', '\u58A8', '\u591C', '\u6975']);
  const RACE_TIPS = Object.freeze([
    'Slide to 105 BPM first',
    'Watch lane-hop arrows',
    'Use ink-drop rows to cool',
    'Hold Shift/Space on shifts',
    'Keep steady rhythm & dodge',
  ]);
  const RACE_BLOT_INFO = Object.freeze([
    'Shared \u2022 Static',
    'Split \u2022 Moving',
    'Split \u2022 Dense',
    'Shared \u2022 Fast',
    'Shared \u2022 Tight',
  ]);
  let resetArmedUntil = 0;

  function isRaceUnlocked(raceIndex) {
    if (raceIndex <= 0) return true;
    const prevRace = RACES[raceIndex - 1];
    return prevRace ? getRaceProgress(prevRace.id).stars >= 1 : false;
  }

  function updateResetButtonUi() {
    if (!dom.resetProgressBtn) return;
    const armed = Date.now() < resetArmedUntil;
    dom.resetProgressBtn.textContent = armed ? 'Click again to reset (3s)' : 'Reset Progress';
    if (dom.resetProgressBtn.classList) {
      dom.resetProgressBtn.classList.toggle('is-armed', armed);
    }
  }

  function renderMenuOverlay() {
    if (!dom.levelGrid) return;
    const html = RACES.map((race, idx) => {
      const saved = getRaceProgress(race.id);
      const unlocked = isRaceUnlocked(idx);
      const kanji = RACE_KANJI[idx] || String(race.id);
      const blotInfo = RACE_BLOT_INFO[idx] || race.shortMeta;
      const tip = RACE_TIPS[idx] || '';
      return `
        <button
          type="button"
          class="level-card${unlocked ? '' : ' level-card--locked'}"
          data-action="select-race"
          data-race-index="${idx}"
          ${unlocked ? '' : 'disabled aria-disabled="true"'}
          aria-label="Race ${race.id}: ${escapeHtml(race.name)}${unlocked ? '' : ' (Locked)'}"
        >
          <div class="level-card__top">
            <span class="level-card__num">${race.id}</span>
            <span class="level-card__stars">${unlocked ? starsHtml(saved.stars) : '\uD83D\uDD12'}</span>
          </div>
          <div class="level-card__kanji" aria-hidden="true">${kanji}</div>
          <div class="level-card__name">${escapeHtml(race.name)}</div>
          <div class="level-card__details">
            <span>${race.lanes}L \u2022 ${race.timeLimit}s \u2022 \u00B1${race.tolerance}</span>
            <span>${escapeHtml(blotInfo)} \u2022 +${race.blotDamage}P</span>
          </div>
          <div class="level-card__tip">${escapeHtml(tip)}</div>
          <div class="level-card__best">${
            !unlocked
              ? `Finish Race ${race.id - 1}`
              : saved.bestScore > 0
                ? `Best: ${saved.bestScore.toLocaleString()}`
                : 'Ready to race'
          }</div>
        </button>
      `;
    }).join('');
    dom.levelGrid.innerHTML = html;

    if (dom.menuTotalStars) {
      dom.menuTotalStars.textContent = `${getTotalStars()} / ${RACES.length * 3} \u2605`;
    }
    updateResetButtonUi();
  }

  function buildStatsHtml(items) {
    return items
      .map(
        (item) =>
          `<div class="stat-box"><dt>${escapeHtml(item.label)}</dt><dd>${escapeHtml(item.value)}</dd></div>`
      )
      .join('');
  }

  function openMenu() {
    renderMenuOverlay();
    setState(STATES.MENU);
  }

  let lastLevelStartScore = 0;

  function startRace(raceIndex, carryScore) {
    sound.unlock();
    currentRaceIndex = clamp(raceIndex, 0, RACES.length - 1);
    if (typeof carryScore === 'number' && Number.isFinite(carryScore)) {
      lastLevelStartScore = Math.max(0, Math.round(carryScore));
    }
    run = createRunState(currentRaceIndex);
    run.levelStartScore = lastLevelStartScore;
    run.score = lastLevelStartScore;
    lastResult = null;
    setState(STATES.PLAYING);
  }

  function togglePause() {
    if (gameState === STATES.PLAYING) {
      if (dom.pausedRaceLabel && run) {
        dom.pausedRaceLabel.textContent = `Race ${run.race.id} \u2022 ${run.race.name}`;
      }
      setState(STATES.PAUSED);
    } else if (gameState === STATES.PAUSED) {
      setState(STATES.PLAYING);
    }
  }

  const STAR_MAX_HITS = Object.freeze([2, 2, 1, 1, 1]);
  const STAR_MIN_TIME = Object.freeze([18, 14, 12, 8, 6]);

  function finishRace() {
    if (!run) return;
    const race = run.race;
    const timeBonus = Math.round(run.timeLeft * 20);
    const noHitBonus = run.blotsHit === 0 ? 300 : 0;
    const finalScore = Math.round(run.score) + timeBonus + noHitBonus;
    const syncPct = Math.round(
      clamp((run.syncTime / Math.max(0.1, run.elapsed)) * 100, 0, 100)
    );

    const maxHits = STAR_MAX_HITS[run.raceIndex];
    const minTime = STAR_MIN_TIME[run.raceIndex];
    let stars = 1;
    if (run.blotsHit <= maxHits) stars = 2;
    if (run.blotsHit <= maxHits && run.timeLeft >= minTime) stars = 3;

    const prev = getRaceProgress(race.id);
    const isNewBest = finalScore > prev.bestScore;
    progress[race.id] = {
      bestScore: Math.max(prev.bestScore, finalScore),
      stars: Math.max(prev.stars, stars),
      bestSync: Math.max(prev.bestSync, syncPct),
    };
    saveProgress();

    lastResult = {
      race,
      score: finalScore,
      baseScore: Math.round(run.score),
      timeBonus,
      noHitBonus,
      bestScore: progress[race.id].bestScore,
      isNewBest,
      stars,
      maxHits,
      minTime,
      syncPct,
      timeLeft: run.timeLeft,
      drops: run.dropsCollected,
      seals: run.sealsCollected,
      blotsHit: run.blotsHit,
    };

    sound.fanfare();

    if (run.raceIndex === RACES.length - 1) {
      if (dom.victoryStars) dom.victoryStars.innerHTML = starsHtml(stars);
      if (dom.victoryStats) {
        dom.victoryStats.innerHTML = buildStatsHtml([
          { label: 'Final Score', value: finalScore.toLocaleString() },
          { label: 'Best Score', value: progress[race.id].bestScore.toLocaleString() },
          { label: 'Time + No-Hit', value: `+${timeBonus} / +${noHitBonus}` },
          { label: 'Total Stars', value: `${getTotalStars()} / ${RACES.length * 3}` },
        ]);
      }
      if (dom.victorySummary) {
        dom.victorySummary.innerHTML = RACES.map((r) => {
          const entry = getRaceProgress(r.id);
          return `
            <div class="victory-race-chip">
              <strong>${r.id}. ${escapeHtml(r.name)}</strong>
              <span class="victory-race-chip__stars">${starsHtml(entry.stars)}</span>
              <span>${entry.bestScore.toLocaleString()}</span>
            </div>
          `;
        }).join('');
      }
      setState(STATES.VICTORY);
    } else {
      if (dom.completeTitle) dom.completeTitle.textContent = `${race.id}. ${race.name}`;
      if (dom.completeStars) dom.completeStars.innerHTML = starsHtml(stars);
      if (dom.completeStats) {
        dom.completeStats.innerHTML = buildStatsHtml([
          { label: 'Score', value: finalScore.toLocaleString() + (isNewBest ? ' \u2605' : '') },
          { label: 'Best', value: progress[race.id].bestScore.toLocaleString() },
          { label: 'Time + No-Hit', value: `+${timeBonus} / +${noHitBonus}` },
          { label: `Hits\u2264${maxHits} / \u2265${minTime}s`, value: `${run.blotsHit} / ${run.timeLeft.toFixed(1)}s` },
        ]);
      }
      setState(STATES.LEVEL_COMPLETE);
    }
  }

  function triggerGameOver(reason) {
    if (!run) return;
    run.failReason = reason;
    const pct = Math.round(clamp((run.distance / run.race.length) * 100, 0, 100));
    const saved = getRaceProgress(run.race.id);

    const isTime = reason === 'time';
    if (dom.gameoverReasonBadge) {
      dom.gameoverReasonBadge.textContent = isTime ? 'Time Expired' : 'Ink Overflow';
    }
    if (dom.gameoverTitle) {
      dom.gameoverTitle.textContent = run.race.name;
    }
    if (dom.gameoverMeta) {
      dom.gameoverMeta.textContent = isTime
        ? 'Time ran out before reaching the finish gate.'
        : 'Pressure reached 100% from off-tempo riding or ink blot hits.';
    }
    if (dom.gameoverStats) {
      dom.gameoverStats.innerHTML = buildStatsHtml([
        { label: 'Progress', value: `${pct}%` },
        { label: 'Run Score', value: Math.round(run.score).toLocaleString() },
        { label: 'Saved Best', value: saved.bestScore.toLocaleString() },
      ]);
    }
    sound.defeat();
    setState(STATES.GAMEOVER);
  }

  // ---- Input Mapping (ONE set of listeners) ----

  function getCanvasCoords(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = CANVAS_WIDTH / Math.max(1, rect.width);
    const scaleY = CANVAS_HEIGHT / Math.max(1, rect.height);
    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY,
    };
  }

  function isPointInRect(x, y, rect) {
    return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
  }

  function setBpmFromCanvasX(x) {
    if (!run) return;
    const ratio = clamp((x - LAYOUT.railX) / LAYOUT.railW, 0, 1);
    run.bpm = Math.round(BPM_MIN + ratio * (BPM_MAX - BPM_MIN));
  }

  function switchLane(delta) {
    if (!run || gameState !== STATES.PLAYING) return;
    const next = clamp(run.lane + delta, 0, run.race.lanes - 1);
    if (next !== run.lane) {
      run.lane = next;
    }
  }

  function onKeyDown(e) {
    const code = e.code;
    const isGameKey =
      code === 'ArrowLeft' ||
      code === 'ArrowRight' ||
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'Space';
    if (isGameKey) e.preventDefault();

    sound.unlock();

    if (code === 'KeyM' && !e.repeat) {
      sound.enabled = !sound.enabled;
      return;
    }

    if (gameState === STATES.PLAYING || gameState === STATES.PAUSED) {
      if ((code === 'Escape' || code === 'KeyP') && !e.repeat) {
        togglePause();
        return;
      }
    }

    if (gameState === STATES.PLAYING) {
      if (code === 'KeyA' || code === 'ArrowLeft') keys.left = true;
      if (code === 'KeyD' || code === 'ArrowRight') keys.right = true;
      if (code === 'ShiftLeft' || code === 'ShiftRight' || e.shiftKey) keys.shift = true;
      if (code === 'Space') keys.space = true;
      if ((code === 'KeyW' || code === 'ArrowUp') && !e.repeat) switchLane(-1);
      if ((code === 'KeyS' || code === 'ArrowDown') && !e.repeat) switchLane(1);
      if (code === 'KeyR' && !e.repeat) startRace(currentRaceIndex);
      return;
    }

    if (gameState === STATES.PAUSED && code === 'KeyR' && !e.repeat) {
      startRace(currentRaceIndex);
      return;
    }

    if (gameState === STATES.LEVEL_COMPLETE && !e.repeat) {
      if (code === 'Enter' || code === 'Space') startRace(currentRaceIndex + 1);
      if (code === 'KeyR') startRace(currentRaceIndex);
      return;
    }

    if (gameState === STATES.GAMEOVER && !e.repeat) {
      if (code === 'Enter' || code === 'Space' || code === 'KeyR') startRace(currentRaceIndex);
      return;
    }

    if (gameState === STATES.VICTORY && !e.repeat) {
      if (code === 'Enter' || code === 'Space') startRace(0);
      if (code === 'KeyR') startRace(RACES.length - 1);
      return;
    }

    if (gameState === STATES.MENU && !e.repeat && (code === 'Enter' || code === 'Space')) {
      startRace(currentRaceIndex);
    }
  }

  function onKeyUp(e) {
    const code = e.code;
    if (code === 'KeyA' || code === 'ArrowLeft') keys.left = false;
    if (code === 'KeyD' || code === 'ArrowRight') keys.right = false;
    if (code === 'ShiftLeft' || code === 'ShiftRight') keys.shift = false;
    if (e.shiftKey === false) keys.shift = false;
    if (code === 'Space') keys.space = false;
  }

  function onWindowBlur() {
    keys.left = false;
    keys.right = false;
    keys.shift = false;
    keys.space = false;
    isDraggingRail = false;
    activePointerId = null;
  }

  function onCanvasPointerDown(e) {
    if (gameState !== STATES.PLAYING || !run) return;
    sound.unlock();
    const pt = getCanvasCoords(e.clientX, e.clientY);

    if (isPointInRect(pt.x, pt.y, LAYOUT.audioBtn)) {
      sound.enabled = !sound.enabled;
      return;
    }
    if (isPointInRect(pt.x, pt.y, LAYOUT.pauseBtn)) {
      togglePause();
      return;
    }
    if (isPointInRect(pt.x, pt.y, LAYOUT.menuBtn)) {
      openMenu();
      return;
    }

    if (
      pt.x >= LAYOUT.railX - 24 &&
      pt.x <= LAYOUT.railX + LAYOUT.railW + 24 &&
      pt.y >= LAYOUT.railHitTop &&
      pt.y <= LAYOUT.railHitBottom
    ) {
      isDraggingRail = true;
      activePointerId = e.pointerId;
      setBpmFromCanvasX(pt.x);
      return;
    }

    // Direct lane tap inside the paper track area for responsive touch/mouse switching.
    if (pt.y >= LAYOUT.trackTop && pt.y <= LAYOUT.trackBottom) {
      const { laneHeight } = getLaneMetrics(run.race.lanes);
      const tappedLane = clamp(Math.floor((pt.y - LAYOUT.trackTop) / laneHeight), 0, run.race.lanes - 1);
      run.lane = tappedLane;
    }
  }

  function onCanvasPointerMove(e) {
    if (!isDraggingRail || gameState !== STATES.PLAYING || !run) return;
    if (activePointerId !== null && e.pointerId !== activePointerId) return;
    const pt = getCanvasCoords(e.clientX, e.clientY);
    setBpmFromCanvasX(pt.x);
  }

  function onCanvasPointerUp(e) {
    if (activePointerId !== null && e.pointerId !== activePointerId) return;
    isDraggingRail = false;
    activePointerId = null;
  }

  function onOverlayClick(e) {
    const target = e.target.closest('[data-action]');
    if (!target) return;
    sound.unlock();
    const action = target.getAttribute('data-action');
    if (action === 'select-race') {
      const idx = Number(target.getAttribute('data-race-index'));
      if (Number.isFinite(idx) && isRaceUnlocked(idx)) startRace(idx, 0);
    } else if (action === 'reset-progress') {
      const now = Date.now();
      if (now < resetArmedUntil) {
        resetArmedUntil = 0;
        progress = {};
        saveProgress();
        renderMenuOverlay();
      } else {
        resetArmedUntil = now + 3000;
        updateResetButtonUi();
      }
    } else if (action === 'start-default') {
      startRace(0, 0);
    } else if (action === 'resume') {
      if (gameState === STATES.PAUSED) setState(STATES.PLAYING);
    } else if (action === 'retry') {
      // Restore the score saved when this level began.
      startRace(currentRaceIndex, lastLevelStartScore);
    } else if (action === 'next') {
      if (currentRaceIndex + 1 < RACES.length) {
        const carry = lastResult ? lastResult.score : 0;
        startRace(currentRaceIndex + 1, carry);
      } else openMenu();
    } else if (action === 'restart-tour') {
      startRace(0, 0);
    } else if (action === 'menu') {
      openMenu();
    }
  }

  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function onCanvasWheel(e) {
    if (gameState !== STATES.PLAYING || !run) return;
    e.preventDefault();
    sound.unlock();
    const step = e.shiftKey || keys.shift ? 1 : 4;
    const dir = e.deltaY < 0 ? 1 : -1;
    run.bpm = clamp(Math.round(run.bpm + dir * step), BPM_MIN, BPM_MAX);
  }

  function onTouchControlsClick(e) {
    const btn = e.target.closest('[data-touch-action]');
    if (!btn || gameState !== STATES.PLAYING || !run) return;
    sound.unlock();
    const action = btn.getAttribute('data-touch-action');
    const step = keys.shift ? 1 : 4;
    if (action === 'bpm-down') run.bpm = clamp(Math.round(run.bpm - step), BPM_MIN, BPM_MAX);
    else if (action === 'bpm-up') run.bpm = clamp(Math.round(run.bpm + step), BPM_MIN, BPM_MAX);
    else if (action === 'lane-up') switchLane(-1);
    else if (action === 'lane-down') switchLane(1);
  }

  function bindListeners() {
    if (listenersBound) return;
    listenersBound = true;
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onWindowBlur);
    canvas.addEventListener('pointerdown', onCanvasPointerDown);
    canvas.addEventListener('pointermove', onCanvasPointerMove);
    canvas.addEventListener('wheel', onCanvasWheel, { passive: false });
    window.addEventListener('pointerup', onCanvasPointerUp);
    window.addEventListener('pointercancel', onCanvasPointerUp);
    overlayRoot.addEventListener('click', onOverlayClick);
    const touchBar = document.querySelector && document.querySelector('.touch-controls');
    if (touchBar) touchBar.addEventListener('click', onTouchControlsClick);
  }

  // ---- Simulation Step ----

  function updatePlaying(dt) {
    if (!run) return;
    const race = run.race;

    // Allow player to slide BPM weight even during the 3-2-1 countdown.
    const bpmDir = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
    if (bpmDir !== 0 && !isDraggingRail) {
      const fineActive = keys.shift || keys.space;
      const rate = fineActive ? BPM_KEY_RATE / BPM_FINE_DIVISOR : BPM_KEY_RATE;
      run.bpm = clamp(run.bpm + bpmDir * rate * dt, BPM_MIN, BPM_MAX);
    }

    // Smooth frame-rate-independent lane glide (W/S or Up/Down).
    run.lanePos = lerp(run.lanePos, run.lane, 1 - Math.exp(-16 * dt));

    // Smoothly slide the metronome rod weight and swing pendulum at current BPM.
    run.weightBpmPos = lerp(run.weightBpmPos, run.bpm, clamp(dt * 12, 0, 1));
    run.centerPulse = Math.max(0, run.centerPulse - dt * 3.6);

    const prevSin = Math.sin(run.pendulumPhase);
    run.pendulumPhase += dt * (run.bpm / 60) * Math.PI;
    const currSin = Math.sin(run.pendulumPhase);
    run.pendulumAngle = currSin * 0.62;
    const crossedCenter = (prevSin < 0 && currSin >= 0) || (prevSin > 0 && currSin <= 0);

    const ratio = clamp(run.distance / race.length, 0, 1);
    const targetBpm = getLaneTargetBpm(race, ratio, run.lane);
    const bpmDiff = Math.abs(run.bpm - targetBpm);
    const syncGrade =
      bpmDiff <= race.tolerance * 0.4
        ? 'perfect'
        : bpmDiff <= race.tolerance
          ? 'in_sync'
          : bpmDiff <= race.tolerance * 2
            ? 'close'
            : 'off_beat';
    const inSync = syncGrade === 'perfect' || syncGrade === 'in_sync';
    run.syncGrade = syncGrade;
    run.inSync = inSync;

    // In-level countdown (3 -> 2 -> 1 -> GO!) before timers & hazards engage.
    if (run.countdown > 0) {
      run.countdown -= dt;
      const ceilNum = Math.ceil(Math.max(0, run.countdown));
      if (ceilNum < run.lastCountdownInt && ceilNum >= 1) {
        run.lastCountdownInt = ceilNum;
        sound.countdownBeep(false);
      }
      if (run.countdown <= 0) {
        run.countdown = 0;
        run.goBannerTimer = 0.58;
        sound.countdownBeep(true);
      }
      updateParticlesAndPopups(dt);
      return;
    }

    if (run.goBannerTimer > 0) run.goBannerTimer = Math.max(0, run.goBannerTimer - dt);

    // Tick and pulse the target band precisely when the pendulum crosses center.
    if (crossedCenter) {
      run.centerTicks += 1;
      run.centerPulse = 1.0;
      sound.tick(inSync, run.centerTicks % 4 === 0);
    }

    // Detect tempo segment shift for clear visual callout.
    const segIdx = getSegmentIndex(race, ratio);
    if (segIdx !== run.lastSegmentIdx) {
      run.lastSegmentIdx = segIdx;
      run.segmentFlash = 1.15;
      sound.tempoShift();
      run.segmentBannerText =
        race.tempoMode === 'shared'
          ? `Tempo Shift: ${getLaneTargetBpm(race, ratio, 0)} BPM`
          : 'Cadence Shift!';
    }
    if (run.segmentFlash > 0) run.segmentFlash = Math.max(0, run.segmentFlash - dt);

    // Core timers.
    run.elapsed += dt;
    run.timeLeft = Math.max(0, run.timeLeft - dt);
    if (run.invulnTimer > 0) run.invulnTimer = Math.max(0, run.invulnTimer - dt);
    if (run.hitSlowTimer > 0) run.hitSlowTimer = Math.max(0, run.hitSlowTimer - dt);
    if (run.hitFlash > 0) run.hitFlash = Math.max(0, run.hitFlash - dt);
    if (run.shakeTimer > 0) run.shakeTimer = Math.max(0, run.shakeTimer - dt);

    // Synchronized scoring & multiplier:
    // +40 * level * multiplier points/sec while synchronized (in_sync or perfect).
    // Multiplier increases by 0.5 every 4s up to 2.5; resets to 1 on hit or off-beat.
    const slowCap = run.hitSlowTimer > 0 ? race.syncSpeed * 0.45 : Infinity;
    if (syncGrade === 'perfect') {
      run.offSyncGrace = 0;
      run.perfectTime += dt;
      run.syncTime += dt;
      run.syncStreak += dt;
      run.multiplier = Math.min(2.5, 1 + Math.floor(run.syncStreak / 4) * 0.5);
      run.speed = lerp(run.speed, Math.min(race.syncSpeed, slowCap), clamp(dt * 5.0, 0, 1));
      run.pressure = Math.max(0, run.pressure - race.pressureDown * 1.25 * dt);
      run.score += 40 * race.id * run.multiplier * dt;
    } else if (syncGrade === 'in_sync') {
      run.offSyncGrace = 0;
      run.syncTime += dt;
      run.syncStreak += dt;
      run.multiplier = Math.min(2.5, 1 + Math.floor(run.syncStreak / 4) * 0.5);
      run.speed = lerp(run.speed, Math.min(race.syncSpeed * 0.94, slowCap), clamp(dt * 4.5, 0, 1));
      run.pressure = Math.max(0, run.pressure - race.pressureDown * dt);
      run.score += 40 * race.id * run.multiplier * dt;
    } else if (syncGrade === 'close') {
      // Close keeps pressure stable and holds current streak/multiplier without advancing it.
      run.offSyncGrace = 0;
      run.speed = lerp(run.speed, Math.min(race.syncSpeed * 0.72, slowCap), clamp(dt * 4.0, 0, 1));
    } else {
      // Off-beat immediately resets streak & multiplier back to 1.
      run.syncStreak = 0;
      run.multiplier = 1;
      run.offSyncGrace += dt;
      const offBeatSpeed = race.syncSpeed * 0.4;
      const missRatio = clamp((bpmDiff - race.tolerance * 2) / 36, 0, 1);
      run.speed = lerp(run.speed, Math.min(offBeatSpeed, slowCap), clamp(dt * 3.8, 0, 1));
      run.pressure = Math.min(100, run.pressure + race.pressureUp * (0.75 + missRatio * 0.75) * dt);
    }

    // Advance scroll distance.
    run.distance += run.speed * dt;

    // Brush-ink trail behind sled (gold when perfect, jade green when in sync, sumi ink otherwise).
    const { centers, laneHeight } = getLaneMetrics(race.lanes);
    const sledY = LAYOUT.trackTop + (run.lanePos + 0.5) * laneHeight;
    run.trailTimer -= dt;
    if (run.trailTimer <= 0) {
      run.trailTimer = 0.022;
      const trailColor =
        syncGrade === 'perfect'
          ? PALETTE.goldLight
          : syncGrade === 'in_sync'
            ? '#2e9e62'
            : 'rgba(61, 40, 27, 0.55)';
      run.trail.push({
        x: LAYOUT.sledX - 24,
        y: sledY + laneHeight * 0.14,
        life: syncGrade === 'off_beat' ? 0.3 : 0.56,
        maxLife: syncGrade === 'off_beat' ? 0.3 : 0.56,
        color: trailColor,
        accent: syncGrade === 'perfect' ? '#fff2b6' : syncGrade === 'in_sync' ? PALETTE.goldLight : null,
        size: syncGrade === 'perfect' ? 7 : syncGrade === 'in_sync' ? 5.8 : 3.6,
      });
    }
    for (let i = run.trail.length - 1; i >= 0; i -= 1) {
      run.trail[i].x -= run.speed * dt;
      run.trail[i].life -= dt;
      if (run.trail[i].life <= 0) run.trail.splice(i, 1);
    }

    // Update entities & check collisions.
    const sledHitW = 24;
    const sledHitH = Math.min(22, laneHeight * 0.28);

    for (let i = 0; i < run.entities.length; i += 1) {
      const ent = run.entities[i];
      if (ent.collected) continue;

      if (ent.type === 'blot') {
        if (ent.speedOffset > 0) ent.x -= ent.speedOffset * dt;
        if (ent.isMoving && race.lanes >= 2) {
          // Smooth visual settle after each lane hop.
          if (ent.hopAnim > 0) {
            ent.hopAnim = Math.max(0, ent.hopAnim - dt * 4.2);
            const hopEase = 1 - ent.hopAnim;
            const visualLane = lerp(ent.fromLane, ent.lane, hopEase * hopEase * (3 - 2 * hopEase));
            ent.yOffset = (visualLane - ent.lane) * laneHeight;
          } else {
            ent.yOffset = 0;
          }

          // Count down to next lane hop (telegraph warning arrow shows during final 0.5s).
          ent.hopTimer -= dt;
          if (ent.hopTimer <= 0) {
            let nextDir = ent.hopDir;
            let nextLane = ent.lane + nextDir;
            if (nextLane < 0 || nextLane >= race.lanes) {
              nextDir = -nextDir;
              nextLane = clamp(ent.lane + nextDir, 0, race.lanes - 1);
            }
            ent.fromLane = ent.lane;
            ent.lane = nextLane;
            ent.hopAnim = 1.0;
            // Pick upcoming hop direction so the next warning arrow always points in-bounds.
            if (ent.lane === 0) ent.hopDir = 1;
            else if (ent.lane === race.lanes - 1) ent.hopDir = -1;
            else ent.hopDir = nextDir;
            ent.hopTimer = ent.hopInterval;
          }
        }
      }

      const screenX = LAYOUT.sledX + (ent.x - run.distance);
      if (screenX < -80 || screenX > CANVAS_WIDTH + 90) continue;

      const entityY = centers[ent.lane] + ent.yOffset;
      const dx = Math.abs(screenX - LAYOUT.sledX);
      const dy = Math.abs(entityY - sledY);

      if (ent.type === 'blot') {
        if (!ent.hit && run.invulnTimer <= 0) {
          const hitR = ent.baseRadius * 0.78;
          if (dx < sledHitW + hitR * 0.7 && dy < sledHitH + hitR * 0.65) {
            ent.hit = true;
            run.blotsHit += 1;
            run.pressure = Math.min(100, run.pressure + race.blotDamage);
            run.hitSlowTimer = 0.8;
            run.speed = Math.max(race.slowSpeed * 0.75, run.speed * 0.45);
            run.syncStreak = 0;
            run.multiplier = 1;
            run.invulnTimer = 1.4;
            run.hitFlash = 0.38;
            run.shakeTimer = 0.36;
            run.shakeMag = 8.5;
            run.splashes.push({
              x: screenX,
              y: entityY,
              radius: ent.baseRadius * 1.85,
              seed: Math.floor(Math.random() * 100000),
              life: 0.68,
              maxLife: 0.68,
            });
            sound.blotHit();
            spawnParticles(screenX, entityY, PALETTE.brownDark, 22, 65, 230, 3, 8.5);
            addPopup(LAYOUT.sledX + 10, sledY - 26, `BLOT +${race.blotDamage}!`, PALETTE.redBright, 1.18);
          }
        }
      } else {
        const grabR = ent.baseRadius + 14;
        if (dx < sledHitW + grabR * 0.72 && dy < sledHitH + grabR * 0.85) {
          ent.collected = true;
          if (ent.type === 'seal') {
            run.sealsCollected += 1;
            const pts = 250;
            run.score += pts;
            run.pressure = Math.max(0, run.pressure - 15);
            sound.collect(true);
            spawnParticles(screenX, entityY, PALETTE.goldLight, 16, 48, 175, 2.5, 6);
            addPopup(screenX, entityY - 18, 'SEAL +250 (-15P)', PALETTE.gold, 1.12);
          } else {
            run.dropsCollected += 1;
            const pts = 100;
            run.score += pts;
            run.pressure = Math.max(0, run.pressure - 3);
            sound.collect(false);
            spawnParticles(screenX, entityY, PALETTE.brownInk, 8, 35, 120, 2, 4.5);
            addPopup(screenX, entityY - 14, '+100 (-3P)', PALETTE.brownDark, 0.96);
          }
        }
      }
    }

    updateParticlesAndPopups(dt);

    // Check win / lose conditions.
    if (run.pressure >= 100) {
      triggerGameOver('pressure');
      return;
    }
    if (run.timeLeft <= 0) {
      triggerGameOver('time');
      return;
    }
    if (run.distance >= race.length) {
      finishRace();
    }
  }

  function updateParticlesAndPopups(dt) {
    if (!run) return;
    for (let i = run.particles.length - 1; i >= 0; i -= 1) {
      const p = run.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 180 * dt;
      p.life -= dt;
      if (p.life <= 0) run.particles.splice(i, 1);
    }
    for (let i = run.splashes.length - 1; i >= 0; i -= 1) {
      const sp = run.splashes[i];
      sp.x -= (run.speed * 0.35) * dt;
      sp.life -= dt;
      if (sp.life <= 0) run.splashes.splice(i, 1);
    }
    for (let i = run.popups.length - 1; i >= 0; i -= 1) {
      const pop = run.popups[i];
      pop.y -= 42 * dt;
      pop.life -= dt;
      if (pop.life <= 0) run.popups.splice(i, 1);
    }
  }

  // ---- Pre-Rendered Paper Themes (Fibers + Vignette) ----

  function paintPaperThemeToContext(targetCtx, theme) {
    const w = CANVAS_WIDTH;
    const h = CANVAS_HEIGHT;
    const rand = createSeededRandom(theme.seed);

    // Base paper gradient.
    const grad = targetCtx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, theme.gradTop);
    grad.addColorStop(0.55, theme.gradMid);
    grad.addColorStop(1, theme.gradBottom);
    targetCtx.fillStyle = grad;
    targetCtx.fillRect(0, 0, w, h);

    // Soft organic mottling clouds for authentic handmade washi depth.
    for (let i = 0; i < 14; i += 1) {
      const cx = rand() * w;
      const cy = rand() * h;
      const r = 90 + rand() * 190;
      const cloud = targetCtx.createRadialGradient(cx, cy, r * 0.1, cx, cy, r);
      cloud.addColorStop(0, theme.cloudColor);
      cloud.addColorStop(1, 'rgba(0, 0, 0, 0)');
      targetCtx.fillStyle = cloud;
      targetCtx.fillRect(cx - r, cy - r, r * 2, r * 2);
    }

    // Subtle laid-paper bamboo screen lines.
    targetCtx.strokeStyle = theme.laidLine;
    targetCtx.lineWidth = 1;
    for (let y = 6; y < h; y += 8) {
      targetCtx.beginPath();
      targetCtx.moveTo(0, y);
      targetCtx.lineTo(w, y);
      targetCtx.stroke();
    }

    // Deterministic curved mulberry fibers (dark & light tones).
    targetCtx.lineCap = 'round';
    for (let i = 0; i < 220; i += 1) {
      const x = rand() * w;
      const y = rand() * h;
      const len = 10 + rand() * 38;
      const angle = (rand() - 0.5) * 0.9;
      const ex = x + Math.cos(angle) * len;
      const ey = y + Math.sin(angle) * len;
      const mx = (x + ex) * 0.5 + (rand() - 0.5) * 10;
      const my = (y + ey) * 0.5 + (rand() - 0.5) * 10;

      targetCtx.strokeStyle = i % 3 === 0 ? theme.fiberLight : theme.fiberDark;
      targetCtx.lineWidth = 0.6 + rand() * 0.9;
      targetCtx.beginPath();
      targetCtx.moveTo(x, y);
      targetCtx.quadraticCurveTo(mx, my, ex, ey);
      targetCtx.stroke();
    }

    // Fine natural paper grain specks.
    targetCtx.fillStyle = theme.speckColor;
    for (let i = 0; i < 260; i += 1) {
      const x = rand() * w;
      const y = rand() * h;
      const r = 0.5 + rand() * 1.3;
      targetCtx.beginPath();
      targetCtx.arc(x, y, r, 0, Math.PI * 2);
      targetCtx.fill();
    }

    // Delicate gold-leaf flecks for the imperial gold paper theme.
    if (theme.goldFleck) {
      for (let i = 0; i < 56; i += 1) {
        const x = rand() * w;
        const y = rand() * h;
        const fw = 2 + rand() * 6;
        const fh = 1.5 + rand() * 4;
        targetCtx.save();
        targetCtx.translate(x, y);
        targetCtx.rotate(rand() * Math.PI);
        targetCtx.fillStyle = `rgba(255, 240, 174, ${(0.28 + rand() * 0.34).toFixed(2)})`;
        targetCtx.fillRect(-fw / 2, -fh / 2, fw, fh);
        targetCtx.restore();
      }
    }

    // Soft radial vignette framing the scroll edges.
    const vignette = targetCtx.createRadialGradient(
      w * 0.5,
      h * 0.48,
      w * 0.22,
      w * 0.5,
      h * 0.5,
      w * 0.62
    );
    vignette.addColorStop(0, theme.vignetteInner);
    vignette.addColorStop(1, theme.vignetteOuter);
    targetCtx.fillStyle = vignette;
    targetCtx.fillRect(0, 0, w, h);
  }

  function preRenderPaperThemes() {
    paperThemeCache = {};
    for (let i = 0; i < PAPER_THEME_KEYS.length; i += 1) {
      const key = PAPER_THEME_KEYS[i];
      const theme = PAPER_THEMES[key];
      let offscreen = null;
      if (typeof document !== 'undefined' && typeof document.createElement === 'function') {
        const el = document.createElement('canvas');
        if (el && typeof el.getContext === 'function') {
          el.width = CANVAS_WIDTH;
          el.height = CANVAS_HEIGHT;
          const offCtx = el.getContext('2d');
          if (offCtx) {
            paintPaperThemeToContext(offCtx, theme);
            offscreen = el;
          }
        }
      }
      paperThemeCache[key] = offscreen;
    }
  }

  function getThemeByKey(themeKey) {
    return PAPER_THEMES[themeKey] || PAPER_THEMES.parchment;
  }

  function drawPaperBackdrop(themeKey) {
    const key = PAPER_THEMES[themeKey] ? themeKey : 'parchment';
    const cached = paperThemeCache[key];
    if (cached && typeof ctx.drawImage === 'function') {
      ctx.drawImage(cached, 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      return;
    }
    paintPaperThemeToContext(ctx, PAPER_THEMES[key]);
  }

  function drawSunAndMountains(themeKey, scrollX) {
    const theme = getThemeByKey(themeKey);

    // Sun (or luminous midnight moon on indigo theme) with radial halo & ring.
    const sunX = 762;
    const sunY = 104;
    const sunGlow = ctx.createRadialGradient(sunX, sunY, 6, sunX, sunY, 112);
    sunGlow.addColorStop(0, theme.sunCore);
    sunGlow.addColorStop(0.45, theme.sunHaloMid);
    sunGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = sunGlow;
    ctx.fillRect(sunX - 120, Math.max(0, sunY - 112), 240, 224);

    ctx.beginPath();
    ctx.arc(sunX, sunY, 31, 0, Math.PI * 2);
    ctx.fillStyle = theme.sunDisc;
    ctx.fill();

    ctx.strokeStyle = theme.sunRing;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 36, 0, Math.PI * 2);
    ctx.stroke();

    // Three tiled parallax brush-wash mountain layers (far -> mid -> near).
    const layers = [
      { speed: 0.08, phase: 40, baseY: 152, amp: 44, freq: 0.0072, color: theme.mountains[0] },
      { speed: 0.19, phase: 225, baseY: 154, amp: 32, freq: 0.0108, color: theme.mountains[1] },
      { speed: 0.36, phase: 510, baseY: 158, amp: 22, freq: 0.0155, color: theme.mountains[2] },
    ];

    for (let i = 0; i < layers.length; i += 1) {
      const layer = layers[i];
      const offset = scrollX * layer.speed + layer.phase;

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(0, LAYOUT.trackTop + 10);
      for (let x = 0; x <= CANVAS_WIDTH; x += 20) {
        const wx = x + offset;
        const h =
          Math.sin(wx * layer.freq) * layer.amp +
          Math.sin(wx * layer.freq * 2.13 + 1.4) * (layer.amp * 0.44) +
          Math.cos(wx * layer.freq * 0.57 + 0.6) * (layer.amp * 0.32);
        ctx.lineTo(x, layer.baseY - Math.abs(h));
      }
      ctx.lineTo(CANVAS_WIDTH, LAYOUT.trackTop + 10);
      ctx.closePath();
      ctx.fillStyle = layer.color;
      ctx.fill();
      ctx.restore();
    }

    // Soft mist band along the foot of the near mountain ridge.
    const mistGrad = ctx.createLinearGradient(0, 126, 0, LAYOUT.trackTop + 2);
    mistGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
    mistGrad.addColorStop(1, theme.mistEdge);
    ctx.fillStyle = mistGrad;
    ctx.fillRect(0, 126, CANVAS_WIDTH, LAYOUT.trackTop - 124);
  }

  function drawLanes(race, distance, ratio) {
    const { laneHeight, centers } = getLaneMetrics(race.lanes);
    const theme = getThemeByKey(race.paperTheme);
    const padY = race.lanes >= 4 ? 4 : 6;
    const activeGrade = run && gameState !== STATES.MENU ? run.syncGrade : 'off_beat';

    // Subtle track valley shadow beneath all lane platforms.
    ctx.fillStyle = 'rgba(31, 20, 14, 0.14)';
    ctx.fillRect(0, LAYOUT.trackTop, CANVAS_WIDTH, LAYOUT.trackHeight);

    for (let i = 0; i < race.lanes; i += 1) {
      const topY = LAYOUT.trackTop + i * laneHeight;
      const platY = topY + padY;
      const platH = laneHeight - padY * 2;
      const isActive = run && gameState !== STATES.MENU && run.lane === i;

      // Drop shadow beneath each raised paper lane platform.
      ctx.fillStyle = 'rgba(31, 20, 14, 0.22)';
      ctx.fillRect(0, platY + platH, CANVAS_WIDTH, 3.5);

      // Lane platform deck surface.
      const deckGrad = ctx.createLinearGradient(0, platY, 0, platY + platH);
      if (isActive && activeGrade === 'perfect') {
        deckGrad.addColorStop(0, 'rgba(255, 248, 224, 0.95)');
        deckGrad.addColorStop(1, 'rgba(242, 222, 162, 0.88)');
      } else if (isActive && activeGrade === 'in_sync') {
        deckGrad.addColorStop(0, 'rgba(246, 250, 242, 0.94)');
        deckGrad.addColorStop(1, 'rgba(222, 236, 218, 0.88)');
      } else if (isActive && activeGrade === 'close') {
        deckGrad.addColorStop(0, 'rgba(253, 246, 226, 0.92)');
        deckGrad.addColorStop(1, 'rgba(238, 220, 178, 0.86)');
      } else if (isActive) {
        deckGrad.addColorStop(0, 'rgba(252, 240, 234, 0.92)');
        deckGrad.addColorStop(1, 'rgba(238, 212, 202, 0.86)');
      } else {
        deckGrad.addColorStop(0, theme.trackTint);
        deckGrad.addColorStop(1, 'rgba(232, 218, 192, 0.82)');
      }
      ctx.fillStyle = deckGrad;
      ctx.fillRect(0, platY, CANVAS_WIDTH, platH);

      // Crisp platform top highlight & dark brush bottom bevel.
      ctx.strokeStyle = isActive
        ? activeGrade === 'perfect'
          ? PALETTE.gold
          : activeGrade === 'in_sync'
            ? PALETTE.jade
            : activeGrade === 'close'
              ? PALETTE.gold
              : PALETTE.red
        : 'rgba(85, 57, 39, 0.34)';
      ctx.lineWidth = isActive ? 2 : 1.2;
      ctx.strokeRect(0, platY, CANVAS_WIDTH, platH);

      // Scrolling beat notches along the top & bottom rims of each platform.
      const beatSpacing = 96;
      const firstBeatIndex = Math.floor(distance / beatSpacing);
      const startX = -((distance % beatSpacing));
      for (let bx = startX, step = 0; bx <= CANVAS_WIDTH + beatSpacing; bx += beatSpacing, step += 1) {
        if (bx < 0) continue;
        const beatIdx = firstBeatIndex + step;
        const isMeasure = beatIdx % 4 === 0;
        const notchH = isMeasure ? 10 : 6;
        const notchColor = isActive && run && run.inSync
          ? (isMeasure ? PALETTE.gold : 'rgba(190, 143, 48, 0.62)')
          : (isMeasure ? 'rgba(61, 40, 27, 0.48)' : 'rgba(85, 57, 39, 0.28)');

        ctx.strokeStyle = notchColor;
        ctx.lineWidth = isMeasure ? 2 : 1.2;
        ctx.beginPath();
        // Top rim notch.
        ctx.moveTo(bx, platY);
        ctx.lineTo(bx, platY + notchH);
        // Bottom rim notch.
        ctx.moveTo(bx, platY + platH - notchH);
        ctx.lineTo(bx, platY + platH);
        ctx.stroke();

        // Soft full-height vertical barline every 4 beats.
        if (isMeasure) {
          ctx.strokeStyle = 'rgba(122, 88, 63, 0.14)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(bx, platY + notchH);
          ctx.lineTo(bx, platY + platH - notchH);
          ctx.stroke();
        }
      }

      // Subtle dashed lane centerline.
      ctx.strokeStyle = 'rgba(122, 88, 63, 0.18)';
      ctx.setLineDash([12, 16]);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(LAYOUT.laneBadgeX + LAYOUT.laneBadgeW, centers[i]);
      ctx.lineTo(CANVAS_WIDTH, centers[i]);
      ctx.stroke();
      ctx.setLineDash([]);

      // Left-side lane tab (L1..L4) + dedicated target BPM badge during active race.
      if (gameState !== STATES.MENU) {
        const target = getLaneTargetBpm(race, ratio, i);
        const bh = Math.min(42, platH - 6);
        const by = centers[i] - bh / 2;
        const tabX = 12;
        const tabW = 32;
        const badgeX = 46;
        const badgeW = 78;

        const accentColor =
          activeGrade === 'perfect'
            ? PALETTE.gold
            : activeGrade === 'in_sync'
              ? PALETTE.jade
              : activeGrade === 'close'
                ? '#b88422'
                : PALETTE.red;

        // Lane tab (index marker protruding cleanly on the left).
        ctx.fillStyle = isActive ? accentColor : 'rgba(61, 40, 27, 0.85)';
        ctx.strokeStyle = isActive ? PALETTE.goldLight : PALETTE.brownSoft;
        ctx.lineWidth = 1.4;
        ctx.fillRect(tabX, by, tabW, bh);
        ctx.strokeRect(tabX, by, tabW, bh);

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = PALETTE.creamTop;
        ctx.font = `400 ${bh < 32 ? 12 : 14}px ${FONTS.display}`;
        ctx.fillText(`L${i + 1}`, tabX + tabW / 2, centers[i] + 0.5);

        // Target BPM badge directly beside the lane tab.
        ctx.fillStyle = isActive ? 'rgba(253, 248, 238, 0.98)' : 'rgba(247, 238, 220, 0.9)';
        ctx.strokeStyle = isActive ? accentColor : PALETTE.brownSoft;
        ctx.lineWidth = isActive ? 2 : 1.2;
        ctx.fillRect(badgeX, by, badgeW, bh);
        ctx.strokeRect(badgeX, by, badgeW, bh);

        ctx.fillStyle = isActive ? accentColor : PALETTE.brownDark;
        ctx.font = `700 ${bh < 32 ? 11 : 12.5}px ${FONTS.ui}`;
        ctx.fillText(`${target} BPM`, badgeX + badgeW / 2, centers[i] - (bh >= 34 ? 5.5 : 0));
        if (bh >= 34) {
          ctx.font = `700 8px ${FONTS.ui}`;
          ctx.fillStyle = isActive ? PALETTE.brownSoft : 'rgba(98, 68, 48, 0.72)';
          ctx.fillText(isActive ? 'ACTIVE TARGET' : 'LANE TARGET', badgeX + badgeW / 2, centers[i] + 9);
        }
      }
    }

    // Outer scroll frame brush rules.
    ctx.strokeStyle = PALETTE.brownInk;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(0, LAYOUT.trackTop);
    ctx.lineTo(CANVAS_WIDTH, LAYOUT.trackTop);
    ctx.moveTo(0, LAYOUT.trackBottom);
    ctx.lineTo(CANVAS_WIDTH, LAYOUT.trackBottom);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(190, 143, 48, 0.55)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, LAYOUT.trackTop - 3);
    ctx.lineTo(CANVAS_WIDTH, LAYOUT.trackTop - 3);
    ctx.moveTo(0, LAYOUT.trackBottom + 3);
    ctx.lineTo(CANVAS_WIDTH, LAYOUT.trackBottom + 3);
    ctx.stroke();
  }

  function drawNextTempoIndicator(race, ratio, distance) {
    const segIdx = getSegmentIndex(race, ratio);
    const hasNext = segIdx + 1 < race.segments.length;
    const x = 16;
    const y = 70;
    const w = 266;
    const h = 32;

    ctx.save();
    ctx.fillStyle = 'rgba(253, 248, 238, 0.92)';
    ctx.strokeStyle = hasNext ? PALETTE.gold : PALETTE.red;
    ctx.lineWidth = 1.6;
    ctx.fillRect(x, y, w, h);
    ctx.strokeRect(x, y, w, h);

    // Small left accent bar.
    ctx.fillStyle = hasNext ? PALETTE.gold : PALETTE.red;
    ctx.fillRect(x, y, 5, h);

    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';

    if (hasNext) {
      const currAt = race.segments[segIdx].at;
      const nextSeg = race.segments[segIdx + 1];
      const nextDist = Math.max(0, Math.round((race.length * nextSeg.at - distance) / 10));
      const segProg = clamp((ratio - currAt) / Math.max(0.01, nextSeg.at - currAt), 0, 1);
      const nextLabel =
        race.tempoMode === 'shared'
          ? `NEXT: ${nextSeg.tempos[0]} BPM`
          : `NEXT: ${nextSeg.tempos.join(' / ')}`;

      ctx.font = `700 10.5px ${FONTS.ui}`;
      ctx.fillStyle = PALETTE.brownDark;
      ctx.fillText(nextLabel, x + 12, y + 12);

      ctx.textAlign = 'right';
      ctx.font = `700 9.5px ${FONTS.ui}`;
      ctx.fillStyle = PALETTE.red;
      ctx.fillText(`${nextDist}m \u2192`, x + w - 10, y + 12);

      // Progress strip toward the upcoming tempo gate.
      ctx.fillStyle = 'rgba(61, 40, 27, 0.14)';
      ctx.fillRect(x + 12, y + 22, w - 22, 4.5);
      ctx.fillStyle = PALETTE.gold;
      ctx.fillRect(x + 12, y + 22, (w - 22) * segProg, 4.5);
    } else {
      const rem = Math.max(0, Math.round((race.length - distance) / 10));
      ctx.font = `700 10.5px ${FONTS.ui}`;
      ctx.fillStyle = PALETTE.redDark;
      ctx.fillText('FINAL SEGMENT \u2022 FINISH GATE', x + 12, y + 16);

      ctx.textAlign = 'right';
      ctx.font = `700 10px ${FONTS.ui}`;
      ctx.fillStyle = PALETTE.brownSoft;
      ctx.fillText(`${rem}m`, x + w - 10, y + 16);
    }

    ctx.restore();
  }

  function drawTempoGates(race, distance) {
    for (let s = 1; s < race.segments.length; s += 1) {
      const seg = race.segments[s];
      const gateX = LAYOUT.sledX + (race.length * seg.at - distance);
      if (gateX < -90 || gateX > CANVAS_WIDTH + 90) continue;

      ctx.save();
      // Soft translucent gold ribbon spanning across all lane platforms.
      const ribbonGrad = ctx.createLinearGradient(gateX - 18, 0, gateX + 18, 0);
      ribbonGrad.addColorStop(0, 'rgba(226, 188, 99, 0)');
      ribbonGrad.addColorStop(0.5, 'rgba(226, 188, 99, 0.34)');
      ribbonGrad.addColorStop(1, 'rgba(226, 188, 99, 0)');
      ctx.fillStyle = ribbonGrad;
      ctx.fillRect(gateX - 18, LAYOUT.trackTop, 36, LAYOUT.trackHeight);

      // Gate timber post line with dashed gold center seam.
      ctx.strokeStyle = PALETTE.gold;
      ctx.lineWidth = 2.5;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.moveTo(gateX, LAYOUT.trackTop - 22);
      ctx.lineTo(gateX, LAYOUT.trackBottom + 8);
      ctx.stroke();
      ctx.setLineDash([]);

      // Top & bottom gate finials.
      ctx.fillStyle = PALETTE.brownDark;
      ctx.fillRect(gateX - 4, LAYOUT.trackTop - 28, 8, 28);
      ctx.fillRect(gateX - 4, LAYOUT.trackBottom, 8, 8);
      ctx.fillStyle = PALETTE.goldLight;
      ctx.beginPath();
      ctx.arc(gateX, LAYOUT.trackTop - 29, 3.5, 0, Math.PI * 2);
      ctx.fill();

      // Gate header plaque showing upcoming target BPM (or SPLIT).
      const label =
        race.tempoMode === 'shared' ? `${seg.tempos[0]} BPM` : 'SPLIT BPM';
      ctx.fillStyle = PALETTE.brownDark;
      ctx.strokeStyle = PALETTE.goldLight;
      ctx.lineWidth = 1.6;
      ctx.fillRect(gateX - 44, LAYOUT.trackTop - 32, 88, 22);
      ctx.strokeRect(gateX - 44, LAYOUT.trackTop - 32, 88, 22);

      ctx.fillStyle = PALETTE.goldPale;
      ctx.font = `700 10.5px ${FONTS.ui}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, gateX, LAYOUT.trackTop - 21);
      ctx.restore();
    }
  }

  function drawFinishGate(screenX) {
    if (screenX < -100 || screenX > CANVAS_WIDTH + 100) return;
    ctx.save();

    // Checkered parchment-gold strip.
    const stripW = 24;
    const rows = 12;
    const rowH = LAYOUT.trackHeight / rows;
    for (let r = 0; r < rows; r += 1) {
      ctx.fillStyle = r % 2 === 0 ? PALETTE.red : PALETTE.goldLight;
      ctx.fillRect(screenX - stripW / 2, LAYOUT.trackTop + r * rowH, stripW / 2, rowH);
      ctx.fillStyle = r % 2 === 0 ? PALETTE.goldLight : PALETTE.red;
      ctx.fillRect(screenX, LAYOUT.trackTop + r * rowH, stripW / 2, rowH);
    }

    // Vermilion finish poles.
    ctx.fillStyle = PALETTE.brownDark;
    ctx.fillRect(screenX - 5, LAYOUT.trackTop - 44, 10, LAYOUT.trackHeight + 60);

    // Top banner sign.
    ctx.fillStyle = PALETTE.red;
    ctx.strokeStyle = PALETTE.goldLight;
    ctx.lineWidth = 2;
    ctx.fillRect(screenX - 48, LAYOUT.trackTop - 42, 96, 26);
    ctx.strokeRect(screenX - 48, LAYOUT.trackTop - 42, 96, 26);

    ctx.fillStyle = PALETTE.creamTop;
    ctx.font = `400 14px ${FONTS.display}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('FINISH', screenX, LAYOUT.trackTop - 29);

    // Hanging glowing lantern above finish gate.
    drawMiniLantern(screenX - 56, LAYOUT.trackTop - 16, 1.0);
    drawMiniLantern(screenX + 56, LAYOUT.trackTop - 16, 1.0);

    ctx.restore();
  }

  function drawMiniLantern(x, y, scale) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 28);
    glow.addColorStop(0, 'rgba(226, 188, 99, 0.5)');
    glow.addColorStop(1, 'rgba(200, 65, 50, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 28, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = PALETTE.redBright;
    ctx.beginPath();
    ctx.ellipse(0, 0, 9, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.brownDark;
    ctx.fillRect(-5, -12, 10, 3);
    ctx.fillRect(-5, 9, 10, 3);
    ctx.restore();
  }

  function drawInkBlot(x, y, radius, seed, isGreat, isMoving, hit, hopDir = 0, hopWarning = 0) {
    const rand = createSeededRandom(seed);
    ctx.save();
    ctx.translate(x, y);
    if (hit) ctx.globalAlpha = 0.42;

    // Motion smear halo + pulsing lane-hop warning arrow for moving blots.
    if (isMoving) {
      ctx.strokeStyle = hopWarning > 0 ? 'rgba(200, 65, 50, 0.85)' : 'rgba(168, 45, 35, 0.4)';
      ctx.lineWidth = hopWarning > 0 ? 2.4 : 1.8;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(0, 0, radius + 6 + hopWarning * 4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      if (hopDir !== 0) {
        const dir = hopDir > 0 ? 1 : -1;
        const ay = dir * (radius + 14 + hopWarning * 3);
        ctx.save();
        ctx.globalAlpha = hit ? 0.25 : 0.45 + hopWarning * 0.55;
        ctx.fillStyle = hopWarning > 0.35 ? PALETTE.redBright : PALETTE.red;
        ctx.strokeStyle = PALETTE.creamTop;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(0, ay + dir * 7);
        ctx.lineTo(-7, ay - dir * 3);
        ctx.lineTo(7, ay - dir * 3);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }

    ctx.fillStyle = isGreat ? '#1d120c' : PALETTE.brownDark;
    ctx.beginPath();
    const lobes = 12;
    for (let i = 0; i <= lobes; i += 1) {
      const a = (i / lobes) * Math.PI * 2;
      const w = 0.78 + rand() * 0.44;
      const px = Math.cos(a) * radius * w;
      const py = Math.sin(a) * radius * w;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();

    // Subtle vermilion inner ring warning on great blots.
    if (isGreat) {
      ctx.strokeStyle = 'rgba(200, 65, 50, 0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.46, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Gloss dot & satellite droplets.
    ctx.fillStyle = 'rgba(253, 248, 238, 0.22)';
    ctx.beginPath();
    ctx.arc(-radius * 0.25, -radius * 0.25, radius * 0.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = PALETTE.brownInk;
    for (let d = 0; d < 4; d += 1) {
      const da = rand() * Math.PI * 2;
      const dd = radius * (1.1 + rand() * 0.4);
      ctx.beginPath();
      ctx.arc(Math.cos(da) * dd, Math.sin(da) * dd, 1.8 + rand() * 2, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  function drawInkDrop(x, y, radius, time, phase) {
    const bob = Math.sin(time * 4.5 + phase) * 3;
    ctx.save();
    ctx.translate(x, y + bob);

    ctx.fillStyle = PALETTE.brownDark;
    ctx.beginPath();
    ctx.moveTo(0, -radius * 1.15);
    ctx.quadraticCurveTo(radius * 0.95, radius * 0.1, 0, radius * 0.95);
    ctx.quadraticCurveTo(-radius * 0.95, radius * 0.1, 0, -radius * 1.15);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = PALETTE.goldLight;
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.fillStyle = 'rgba(253, 248, 238, 0.55)';
    ctx.beginPath();
    ctx.arc(-radius * 0.22, 0, radius * 0.22, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawGoldSeal(x, y, radius, time, phase) {
    const bob = Math.sin(time * 3.8 + phase) * 3.5;
    const pulse = 1 + Math.sin(time * 6 + phase) * 0.08;
    ctx.save();
    ctx.translate(x, y + bob);
    ctx.scale(pulse, pulse);

    // Warm golden aura.
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, radius * 1.65);
    glow.addColorStop(0, 'rgba(226, 188, 99, 0.55)');
    glow.addColorStop(1, 'rgba(226, 188, 99, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 1.65, 0, Math.PI * 2);
    ctx.fill();

    ctx.rotate(Math.sin(time * 2 + phase) * 0.08);
    ctx.fillStyle = PALETTE.goldLight;
    ctx.strokeStyle = PALETTE.brownDark;
    ctx.lineWidth = 1.8;
    ctx.fillRect(-radius * 0.78, -radius * 0.78, radius * 1.56, radius * 1.56);
    ctx.strokeRect(-radius * 0.78, -radius * 0.78, radius * 1.56, radius * 1.56);

    ctx.fillStyle = PALETTE.red;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.44, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = PALETTE.creamTop;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.16, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawMetronomeSled(x, y, laneHeight) {
    if (!run) return;
    const scale = clamp(laneHeight / 98, 0.68, 1.08);
    const invulnBlink = run.invulnTimer > 0 && Math.floor(run.invulnTimer * 18) % 2 === 0;
    const tilt = clamp((run.lane - run.lanePos) * 0.28, -0.22, 0.22);

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tilt);
    ctx.scale(scale, scale);
    if (invulnBlink) ctx.globalAlpha = 0.55;

    // Sync glow ring beneath sled when locked on tempo.
    if (run.inSync) {
      const aura = ctx.createRadialGradient(0, 4, 4, 0, 4, 48);
      aura.addColorStop(0, 'rgba(226, 188, 99, 0.52)');
      aura.addColorStop(1, 'rgba(226, 188, 99, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 4, 48, 0, Math.PI * 2);
      ctx.fill();
    }

    // Lacquered curved sled runner.
    ctx.strokeStyle = PALETTE.brownDark;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-28, 18);
    ctx.lineTo(18, 18);
    ctx.quadraticCurveTo(32, 18, 34, 6);
    ctx.stroke();

    ctx.strokeStyle = PALETTE.goldLight;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-24, 16.5);
    ctx.lineTo(18, 16.5);
    ctx.quadraticCurveTo(28, 16.5, 31, 8);
    ctx.stroke();

    // Metronome pyramid housing.
    ctx.fillStyle = PALETTE.red;
    ctx.strokeStyle = PALETTE.brownDark;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-20, 15);
    ctx.lineTo(-9, -24);
    ctx.lineTo(9, -24);
    ctx.lineTo(20, 15);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Cream face plate inside the sled.
    ctx.fillStyle = PALETTE.creamTop;
    ctx.beginPath();
    ctx.moveTo(-11, 12);
    ctx.lineTo(-5, -18);
    ctx.lineTo(5, -18);
    ctx.lineTo(11, 12);
    ctx.closePath();
    ctx.fill();

    // Subtle vertical center-crossing guide & pulse line on the faceplate.
    const pulse = run.centerPulse || 0;
    ctx.strokeStyle = pulse > 0.08
      ? (run.inSync ? `rgba(46, 111, 79, ${(0.35 + pulse * 0.65).toFixed(2)})` : `rgba(226, 188, 99, ${(0.35 + pulse * 0.65).toFixed(2)})`)
      : 'rgba(122, 88, 63, 0.25)';
    ctx.lineWidth = 1 + pulse * 1.4;
    ctx.beginPath();
    ctx.moveTo(0, -17);
    ctx.lineTo(0, 11);
    ctx.stroke();

    // Small tick scale arcs inside the faceplate for authentic metronome craft.
    ctx.strokeStyle = 'rgba(122, 88, 63, 0.35)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.arc(0, 10, 20, -Math.PI * 0.72, -Math.PI * 0.28);
    ctx.stroke();

    // Center-crossing ring pulse emitted at pivot.
    if (pulse > 0.04) {
      ctx.save();
      ctx.strokeStyle = run.inSync ? PALETTE.jade : PALETTE.goldLight;
      ctx.globalAlpha = pulse * 0.8;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 10, 6 + (1 - pulse) * 20, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Live swinging pendulum arm synced to player's BPM.
    ctx.save();
    ctx.translate(0, 10);
    ctx.rotate(run.pendulumAngle);
    ctx.strokeStyle = PALETTE.brownDark;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -35);
    ctx.stroke();

    // Brass tip cap.
    ctx.fillStyle = PALETTE.goldLight;
    ctx.beginPath();
    ctx.arc(0, -35, 2.2, 0, Math.PI * 2);
    ctx.fill();

    // Moving trapezoidal counterweight positioned along the rod by current BPM.
    const bpmNorm = clamp((run.weightBpmPos - BPM_MIN) / (BPM_MAX - BPM_MIN), 0, 1);
    const weightY = lerp(-30, -9, bpmNorm);
    ctx.fillStyle = run.inSync ? PALETTE.goldLight : PALETTE.redBright;
    ctx.strokeStyle = PALETTE.brownDark;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-6, weightY - 4);
    ctx.lineTo(6, weightY - 4);
    ctx.lineTo(4.5, weightY + 4);
    ctx.lineTo(-4.5, weightY + 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Fine gold collar pin on the weight.
    ctx.fillStyle = PALETTE.creamTop;
    ctx.fillRect(-1.5, weightY - 1.5, 3, 3);
    ctx.restore();

    // Pivot rivet cap.
    ctx.fillStyle = PALETTE.gold;
    ctx.strokeStyle = PALETTE.brownDark;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(0, 10, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  function drawHud() {
    if (!run) return;
    const race = run.race;
    const ratio = clamp(run.distance / race.length, 0, 1);
    const targetBpm = getLaneTargetBpm(race, ratio, run.lane);

    // Parchment top bar.
    ctx.fillStyle = 'rgba(253, 248, 238, 0.94)';
    ctx.fillRect(0, 0, CANVAS_WIDTH, LAYOUT.hudHeight);
    ctx.strokeStyle = PALETTE.brownInk;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, LAYOUT.hudHeight);
    ctx.lineTo(CANVAS_WIDTH, LAYOUT.hudHeight);
    ctx.stroke();
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, LAYOUT.hudHeight - 3);
    ctx.lineTo(CANVAS_WIDTH, LAYOUT.hudHeight - 3);
    ctx.stroke();

    ctx.textBaseline = 'middle';

    // 1. BPM readout, target BPM, sync label & signed error
    const signedErr = Math.round(run.bpm - targetBpm);
    const errText = signedErr === 0 ? '\u0394 0' : signedErr > 0 ? `\u0394 +${signedErr}` : `\u0394 ${signedErr}`;
    const gradeMeta =
      run.syncGrade === 'perfect'
        ? { label: 'PERFECT', color: PALETTE.gold }
        : run.syncGrade === 'in_sync'
          ? { label: 'IN SYNC', color: PALETTE.jade }
          : run.syncGrade === 'close'
            ? { label: 'CLOSE', color: '#b88422' }
            : { label: 'OFF-BEAT', color: PALETTE.red };

    ctx.textAlign = 'left';
    ctx.font = `700 9.5px ${FONTS.ui}`;
    ctx.fillStyle = PALETTE.brownSoft;
    ctx.fillText('BPM / TARGET', 16, 15);
    ctx.textAlign = 'right';
    ctx.font = `700 9.5px ${FONTS.ui}`;
    ctx.fillStyle = gradeMeta.color;
    ctx.fillText(errText, 162, 15);

    ctx.textAlign = 'left';
    ctx.font = `400 21px ${FONTS.display}`;
    ctx.fillStyle = gradeMeta.color;
    ctx.fillText(`${Math.round(run.bpm)}`, 16, 37);
    ctx.font = `700 12px ${FONTS.ui}`;
    ctx.fillStyle = PALETTE.brownSoft;
    ctx.fillText(`/ ${targetBpm}`, 58, 38);

    // Four-tier sync grade pill
    ctx.fillStyle = gradeMeta.color;
    ctx.fillRect(104, 29, 58, 16);
    ctx.textAlign = 'center';
    ctx.font = `700 8.5px ${FONTS.ui}`;
    ctx.fillStyle = PALETTE.creamTop;
    ctx.fillText(gradeMeta.label, 133, 37.5);

    // 2. Pressure Dial (semi-circular analog gauge with green / yellow / red zones)
    const dialX = 212;
    const dialY = 43;
    const dialR = 23;
    const pNorm = clamp(run.pressure / 100, 0, 1);
    const inRedZone = pNorm >= 0.72;
    const zoneColor = pNorm < 0.4 ? PALETTE.jade : pNorm < 0.72 ? '#c98a1c' : PALETTE.redBright;

    ctx.save();
    // Subtle pulsing warning halo in red zone.
    if (inRedZone) {
      const warnPulse = 0.25 + 0.3 * (0.5 + 0.5 * Math.sin(ambientTime * 11));
      ctx.strokeStyle = `rgba(200, 65, 50, ${warnPulse.toFixed(2)})`;
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(dialX, dialY, dialR + 2, Math.PI, Math.PI * 2);
      ctx.stroke();
    }

    // Cream dial backing semi-circle.
    ctx.fillStyle = PALETTE.creamTop;
    ctx.beginPath();
    ctx.arc(dialX, dialY, dialR + 4, Math.PI, Math.PI * 2);
    ctx.closePath();
    ctx.fill();

    // Colored zones along the dial arc: green (0-40%), yellow (40-72%), red (72-100%).
    ctx.lineCap = 'butt';
    ctx.lineWidth = 6.5;

    ctx.strokeStyle = '#2e8b57';
    ctx.beginPath();
    ctx.arc(dialX, dialY, dialR, Math.PI, Math.PI * 1.4);
    ctx.stroke();

    ctx.strokeStyle = '#e0a92b';
    ctx.beginPath();
    ctx.arc(dialX, dialY, dialR, Math.PI * 1.4, Math.PI * 1.72);
    ctx.stroke();

    ctx.strokeStyle = '#c83e30';
    ctx.beginPath();
    ctx.arc(dialX, dialY, dialR, Math.PI * 1.72, Math.PI * 2);
    ctx.stroke();

    // Crisp outer rim & zone divider ticks.
    ctx.strokeStyle = inRedZone ? PALETTE.redDark : PALETTE.brownInk;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(dialX, dialY, dialR + 4, Math.PI, Math.PI * 2);
    ctx.lineTo(dialX - dialR - 4, dialY);
    ctx.stroke();

    for (const frac of [0.4, 0.72]) {
      const ang = Math.PI + frac * Math.PI;
      ctx.strokeStyle = PALETTE.brownDark;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(dialX + Math.cos(ang) * (dialR - 4.5), dialY + Math.sin(ang) * (dialR - 4.5));
      ctx.lineTo(dialX + Math.cos(ang) * (dialR + 3.5), dialY + Math.sin(ang) * (dialR + 3.5));
      ctx.stroke();
    }

    // Live needle pointing to current pressure.
    const needleAngle = Math.PI + pNorm * Math.PI;
    ctx.strokeStyle = PALETTE.brownDark;
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(dialX, dialY);
    ctx.lineTo(
      dialX + Math.cos(needleAngle) * (dialR - 2),
      dialY + Math.sin(needleAngle) * (dialR - 2)
    );
    ctx.stroke();

    // Brass pivot cap.
    ctx.fillStyle = PALETTE.goldLight;
    ctx.strokeStyle = PALETTE.brownDark;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(dialX, dialY, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Label & numeric readout beside the dial.
    ctx.textAlign = 'left';
    ctx.font = `700 9.5px ${FONTS.ui}`;
    ctx.fillStyle = PALETTE.brownSoft;
    ctx.fillText('PRESSURE', 250, 15);
    ctx.font = `400 22px ${FONTS.display}`;
    ctx.fillStyle = zoneColor;
    ctx.fillText(`${Math.round(run.pressure)}%`, 250, 37);

    // 3. Time left
    ctx.textAlign = 'left';
    ctx.font = `700 9.5px ${FONTS.ui}`;
    ctx.fillStyle = PALETTE.brownSoft;
    ctx.fillText('TIME LEFT', 338, 15);
    ctx.font = `400 22px ${FONTS.display}`;
    ctx.fillStyle = run.timeLeft <= 10 ? PALETTE.redBright : PALETTE.brownDark;
    ctx.fillText(`${run.timeLeft.toFixed(1)}s`, 338, 37);

    // 4. Score & Multiplier (1.0x -> 1.5x -> 2.0x -> 2.5x)
    const multLabel = Number.isInteger(run.multiplier)
      ? `${run.multiplier}.0`
      : run.multiplier.toFixed(1);
    ctx.textAlign = 'left';
    ctx.font = `700 9.5px ${FONTS.ui}`;
    ctx.fillStyle = PALETTE.brownSoft;
    ctx.fillText('SCORE', 432, 15);
    ctx.fillStyle = run.multiplier >= 2 ? PALETTE.gold : run.multiplier > 1 ? PALETTE.jade : PALETTE.brownSoft;
    ctx.fillText(`\u00D7${multLabel}`, 474, 15);

    ctx.font = `400 22px ${FONTS.display}`;
    ctx.fillStyle = PALETTE.brownDark;
    ctx.fillText(Math.round(run.score).toLocaleString(), 432, 37);

    // Subtle 4s multiplier fill pip bar directly under the multiplier badge.
    const streakFrac = run.multiplier >= 2.5 ? 1 : (run.syncStreak % 4) / 4;
    ctx.fillStyle = 'rgba(61, 40, 27, 0.14)';
    ctx.fillRect(508, 12, 48, 5);
    ctx.fillStyle = run.multiplier >= 2.5 ? PALETTE.goldLight : PALETTE.jade;
    ctx.fillRect(508, 12, 48 * streakFrac, 5);

    // 5. Scroll Progress bar with gate markers
    const prX = 582;
    const prW = 216;
    ctx.textAlign = 'left';
    ctx.font = `700 9.5px ${FONTS.ui}`;
    ctx.fillStyle = PALETTE.brownSoft;
    ctx.fillText(`PROGRESS  ${Math.round(ratio * 100)}%   (${race.id}. ${race.name})`, prX, 15);

    ctx.fillStyle = 'rgba(61, 40, 27, 0.15)';
    ctx.fillRect(prX, 29, prW, 14);
    const barGrad = ctx.createLinearGradient(prX, 0, prX + prW, 0);
    barGrad.addColorStop(0, PALETTE.red);
    barGrad.addColorStop(1, PALETTE.goldLight);
    ctx.fillStyle = barGrad;
    ctx.fillRect(prX, 29, prW * ratio, 14);
    ctx.strokeStyle = PALETTE.brownInk;
    ctx.lineWidth = 1.4;
    ctx.strokeRect(prX, 29, prW, 14);

    // Gate markers along the progress bar (tempo shift gates + passed highlight).
    for (let s = 1; s < race.segments.length; s += 1) {
      const segAt = race.segments[s].at;
      const gx = prX + prW * segAt;
      const passed = ratio >= segAt;
      ctx.strokeStyle = passed ? PALETTE.goldLight : PALETTE.brownDark;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(gx, 26);
      ctx.lineTo(gx, 46);
      ctx.stroke();

      // Diamond gate marker finial sitting on top of the bar.
      ctx.fillStyle = passed ? '#2e9e62' : PALETTE.goldLight;
      ctx.strokeStyle = PALETTE.brownDark;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(gx, 21);
      ctx.lineTo(gx + 4, 25);
      ctx.lineTo(gx, 29);
      ctx.lineTo(gx - 4, 25);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Sliding sled marker pip along the progress bar.
    const sledMarkerX = prX + prW * ratio;
    ctx.fillStyle = run.inSync ? '#2e9e62' : PALETTE.red;
    ctx.strokeStyle = PALETTE.creamTop;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(sledMarkerX, 36, 5.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Mini lantern at finish end of progress bar.
    drawMiniLantern(prX + prW + 4, 36, 0.62);

    // 6. Audio & Pause buttons
    const drawHudBtn = (rect, label, active) => {
      ctx.fillStyle = active ? PALETTE.goldPale : PALETTE.creamTop;
      ctx.strokeStyle = PALETTE.brownInk;
      ctx.lineWidth = 1.5;
      ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
      ctx.strokeRect(rect.x, rect.y, rect.w, rect.h);
      ctx.textAlign = 'center';
      ctx.font = `700 13px ${FONTS.ui}`;
      ctx.fillStyle = PALETTE.brownDark;
      ctx.fillText(label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 0.5);
    };

    drawHudBtn(LAYOUT.audioBtn, sound.enabled ? '\u266A' : '\u00D7', sound.enabled);
    drawHudBtn(LAYOUT.pauseBtn, gameState === STATES.PAUSED ? '\u25B6' : 'II', false);
    drawHudBtn(LAYOUT.menuBtn, 'MENU', false);
  }

  function drawTempoRail() {
    if (!run) return;
    const race = run.race;
    const ratio = clamp(run.distance / race.length, 0, 1);

    // Backing strip.
    ctx.fillStyle = 'rgba(244, 234, 212, 0.92)';
    ctx.fillRect(0, 444, CANVAS_WIDTH, CANVAS_HEIGHT - 444);
    ctx.strokeStyle = 'rgba(85, 57, 39, 0.25)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, 444);
    ctx.lineTo(CANVAS_WIDTH, 444);
    ctx.stroke();

    const { railX, railY, railW, railH } = LAYOUT;

    // Labels.
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'right';
    ctx.font = `700 12px ${FONTS.ui}`;
    ctx.fillStyle = PALETTE.brownInk;
    ctx.fillText(`${BPM_MIN} BPM`, railX - 14, railY + railH / 2);

    ctx.textAlign = 'left';
    ctx.fillText(`${BPM_MAX} BPM`, railX + railW + 14, railY + railH / 2);

    const fineActive = keys.shift || keys.space;
    const activeTargetPreview = getLaneTargetBpm(race, ratio, run.lane);
    const railErr = Math.round(run.bpm - activeTargetPreview);
    const railErrLabel = railErr === 0 ? '\u0394 0' : railErr > 0 ? `\u0394 +${railErr}` : `\u0394 ${railErr}`;
    const syncLabel =
      run.syncGrade === 'perfect'
        ? 'PERFECT'
        : run.syncGrade === 'in_sync'
          ? 'IN SYNC'
          : run.syncGrade === 'close'
            ? 'CLOSE'
            : 'OFF-BEAT';
    const syncColor =
      run.syncGrade === 'perfect'
        ? PALETTE.gold
        : run.syncGrade === 'in_sync'
          ? PALETTE.jade
          : run.syncGrade === 'close'
            ? '#b88422'
            : PALETTE.red;

    ctx.textAlign = 'center';
    ctx.font = `700 10.5px ${FONTS.ui}`;
    ctx.fillStyle = fineActive ? PALETTE.redDark : PALETTE.brownSoft;
    ctx.fillText(
      fineActive
        ? `TARGET ${activeTargetPreview} BPM  \u2022  ${syncLabel} (${railErrLabel})  \u2022  FINE 1/3\u00D7`
        : `TARGET ${activeTargetPreview} BPM  \u2022  ${syncLabel} (${railErrLabel})  \u2022  A/D or \u2190/\u2192  \u2022  Shift/Space = 3\u00D7 Fine`,
      CANVAS_WIDTH / 2,
      462
    );

    // Rail body.
    ctx.fillStyle = 'rgba(61, 40, 27, 0.14)';
    ctx.fillRect(railX, railY, railW, railH);

    // Draw other lanes' target markers in separate-tempo races so players can plan switches.
    if (race.tempoMode === 'separate') {
      for (let l = 0; l < race.lanes; l += 1) {
        if (l === run.lane) continue;
        const bpm = getLaneTargetBpm(race, ratio, l);
        const norm = clamp((bpm - BPM_MIN) / (BPM_MAX - BPM_MIN), 0, 1);
        const mx = railX + norm * railW;
        ctx.fillStyle = 'rgba(122, 88, 63, 0.28)';
        ctx.fillRect(mx - 2, railY - 4, 4, railH + 8);
        ctx.font = `700 9px ${FONTS.ui}`;
        ctx.fillStyle = PALETTE.brownSoft;
        ctx.fillText(`L${l + 1}`, mx, railY - 10);
      }
    }

    // Active lane golden tolerance band (pulses on every pendulum center crossing).
    const pulse = run.centerPulse || 0;
    const activeTarget = getLaneTargetBpm(race, ratio, run.lane);
    const minNorm = clamp((activeTarget - race.tolerance - BPM_MIN) / (BPM_MAX - BPM_MIN), 0, 1);
    const maxNorm = clamp((activeTarget + race.tolerance - BPM_MIN) / (BPM_MAX - BPM_MIN), 0, 1);
    const zoneX = railX + minNorm * railW;
    const zoneW = (maxNorm - minNorm) * railW;

    if (pulse > 0.03) {
      const expand = pulse * 6;
      ctx.save();
      ctx.globalAlpha = pulse * 0.55;
      ctx.fillStyle = run.inSync ? PALETTE.jade : PALETTE.goldLight;
      ctx.fillRect(zoneX - expand, railY - expand * 0.7, zoneW + expand * 2, railH + expand * 1.4);
      ctx.restore();
    }

    const goldGrad = ctx.createLinearGradient(zoneX, railY, zoneX, railY + railH);
    goldGrad.addColorStop(
      0,
      run.inSync
        ? `rgba(246, 232, 184, ${(0.92 + pulse * 0.08).toFixed(2)})`
        : `rgba(238, 206, 120, ${(0.82 + pulse * 0.16).toFixed(2)})`
    );
    goldGrad.addColorStop(
      1,
      run.inSync
        ? `rgba(198, 154, 48, ${(0.86 + pulse * 0.14).toFixed(2)})`
        : `rgba(190, 143, 48, ${(0.72 + pulse * 0.22).toFixed(2)})`
    );
    ctx.fillStyle = goldGrad;
    ctx.fillRect(zoneX, railY, zoneW, railH);
    ctx.strokeStyle = run.inSync ? PALETTE.jade : pulse > 0.35 ? PALETTE.goldLight : PALETTE.gold;
    ctx.lineWidth = 2 + pulse * 1.6;
    ctx.strokeRect(zoneX, railY, zoneW, railH);

    // Exact target center tick inside gold tolerance band.
    const targetNorm = clamp((activeTarget - BPM_MIN) / (BPM_MAX - BPM_MIN), 0, 1);
    const tx = railX + targetNorm * railW;
    ctx.strokeStyle = pulse > 0.25 && run.inSync ? PALETTE.jade : PALETTE.brownDark;
    ctx.lineWidth = 2 + pulse * 1.2;
    ctx.beginPath();
    ctx.moveTo(tx, railY - 4 - pulse * 3);
    ctx.lineTo(tx, railY + railH + 4 + pulse * 3);
    ctx.stroke();

    // Rail ticks (minor every 5 BPM, medium every 10 BPM, labeled major every 20 BPM).
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    for (let bpm = BPM_MIN; bpm <= BPM_MAX; bpm += 5) {
      const x = railX + ((bpm - BPM_MIN) / (BPM_MAX - BPM_MIN)) * railW;
      const isMajor = bpm % 20 === 0;
      const isMedium = !isMajor && bpm % 10 === 0;

      ctx.strokeStyle = isMajor ? 'rgba(44, 29, 20, 0.7)' : isMedium ? 'rgba(61, 40, 27, 0.45)' : 'rgba(61, 40, 27, 0.25)';
      ctx.lineWidth = isMajor ? 1.5 : 1;
      ctx.beginPath();
      ctx.moveTo(x, railY + railH);
      ctx.lineTo(x, railY + railH + (isMajor ? 9 : isMedium ? 6 : 3.5));
      ctx.stroke();

      if (isMajor) {
        ctx.font = `700 9.5px ${FONTS.ui}`;
        ctx.fillStyle = PALETTE.brownSoft;
        ctx.fillText(String(bpm), x, railY + railH + 11);
      }
    }
    ctx.textBaseline = 'middle';

    // Subtle 70 BPM starting handle notch above the rail.
    const startNorm = (BPM_START_HANDLE - BPM_MIN) / (BPM_MAX - BPM_MIN);
    const startX = railX + startNorm * railW;
    ctx.strokeStyle = 'rgba(168, 45, 35, 0.45)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(startX, railY - 5);
    ctx.lineTo(startX, railY);
    ctx.stroke();

    // Border.
    ctx.strokeStyle = PALETTE.brownInk;
    ctx.lineWidth = 1.6;
    ctx.strokeRect(railX, railY, railW, railH);

    // Sliding metronome weight handle.
    const knobNorm = clamp((run.bpm - BPM_MIN) / (BPM_MAX - BPM_MIN), 0, 1);
    const kx = railX + knobNorm * railW;
    const ky = railY + railH / 2;

    ctx.fillStyle = run.inSync ? PALETTE.jade : PALETTE.red;
    ctx.strokeStyle = fineActive ? PALETTE.goldLight : PALETTE.creamTop;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(kx, ky - 17);
    ctx.lineTo(kx + 11, ky + 3);
    ctx.lineTo(kx, ky + 16);
    ctx.lineTo(kx - 11, ky + 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = PALETTE.brownDark;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Compact live BPM / error tag above the sliding handle.
    const handleTag = `${Math.round(run.bpm)} (${railErrLabel})`;
    ctx.font = `700 9px ${FONTS.ui}`;
    ctx.fillStyle = syncColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(handleTag, kx, ky - 20);
    ctx.textBaseline = 'middle';
  }

  function drawCountdownAndBanners() {
    if (!run) return;

    if (run.countdown > 0) {
      const num = Math.max(1, Math.ceil(run.countdown));
      const frac = run.countdown - Math.floor(run.countdown);
      const pulse = 1 + (1 - frac) * 0.16;

      ctx.save();
      ctx.translate(CANVAS_WIDTH / 2, 286);
      ctx.scale(pulse, pulse);

      ctx.fillStyle = 'rgba(253, 248, 238, 0.92)';
      ctx.strokeStyle = PALETTE.red;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, 62, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = PALETTE.goldLight;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 54, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = PALETTE.brownDark;
      ctx.font = `400 66px ${FONTS.display}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(num), 0, 3);
      ctx.restore();

      ctx.save();
      ctx.textAlign = 'center';
      ctx.font = `700 13px ${FONTS.ui}`;
      ctx.fillStyle = PALETTE.redDark;
      ctx.fillText(`RACE ${run.race.id}: ${run.race.name.toUpperCase()}`, CANVAS_WIDTH / 2, 198);
      ctx.restore();
    } else if (run.goBannerTimer > 0) {
      ctx.save();
      ctx.globalAlpha = clamp(run.goBannerTimer / 0.58, 0, 1);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `400 72px ${FONTS.display}`;
      ctx.fillStyle = PALETTE.red;
      ctx.strokeStyle = PALETTE.creamTop;
      ctx.lineWidth = 6;
      ctx.strokeText('GO!', CANVAS_WIDTH / 2, 286);
      ctx.fillText('GO!', CANVAS_WIDTH / 2, 286);
      ctx.restore();
    } else if (run.segmentFlash > 0 && run.segmentBannerText) {
      ctx.save();
      ctx.globalAlpha = clamp(run.segmentFlash, 0, 1);
      ctx.fillStyle = 'rgba(38, 24, 16, 0.85)';
      ctx.fillRect(CANVAS_WIDTH / 2 - 120, 74, 240, 28);
      ctx.strokeStyle = PALETTE.goldLight;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(CANVAS_WIDTH / 2 - 120, 74, 240, 28);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `700 12.5px ${FONTS.ui}`;
      ctx.fillStyle = PALETTE.goldPale;
      ctx.fillText(run.segmentBannerText, CANVAS_WIDTH / 2, 88);
      ctx.restore();
    }

    // 2.5s Tempo-shift warning banner ahead of each upcoming gate.
    const ratio = clamp(run.distance / run.race.length, 0, 1);
    const segIdx = getSegmentIndex(run.race, ratio);
    if (run.countdown <= 0 && segIdx + 1 < run.race.segments.length) {
      const nextSeg = run.race.segments[segIdx + 1];
      const distToGate = run.race.length * nextSeg.at - run.distance;
      const eta = distToGate / Math.max(80, run.speed);
      if (eta > 0 && eta <= 2.5) {
        const pulse = 0.65 + 0.35 * (0.5 + 0.5 * Math.sin(ambientTime * 14));
        const nextLabel =
          run.race.tempoMode === 'shared'
            ? `${nextSeg.tempos[0]} BPM`
            : `SPLIT (${nextSeg.tempos.join('/')})`;
        ctx.save();
        ctx.globalAlpha = pulse;
        ctx.fillStyle = 'rgba(125, 30, 23, 0.92)';
        ctx.strokeStyle = PALETTE.goldLight;
        ctx.lineWidth = 2;
        ctx.fillRect(CANVAS_WIDTH / 2 - 148, 108, 296, 26);
        ctx.strokeRect(CANVAS_WIDTH / 2 - 148, 108, 296, 26);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = `700 11px ${FONTS.ui}`;
        ctx.fillStyle = PALETTE.goldPale;
        ctx.fillText(`TEMPO SHIFT IN ${eta.toFixed(1)}s  \u2192  ${nextLabel}`, CANVAS_WIDTH / 2, 121);
        ctx.restore();
      }
    }

    // Compact non-blocking tutorial hint on Level 1 opening seconds.
    if (run.race.id === 1 && (run.countdown > 0 || run.elapsed < 7.5)) {
      const alpha = run.countdown > 0 ? 1 : clamp((7.5 - run.elapsed) / 1.5, 0, 1);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = 'rgba(253, 248, 238, 0.93)';
      ctx.strokeStyle = PALETTE.gold;
      ctx.lineWidth = 1.6;
      ctx.fillRect(CANVAS_WIDTH / 2 - 226, 412, 452, 24);
      ctx.strokeRect(CANVAS_WIDTH / 2 - 226, 412, 452, 24);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `700 10px ${FONTS.ui}`;
      ctx.fillStyle = PALETTE.brownDark;
      ctx.fillText(
        'TUTORIAL:  A/D (\u2190/\u2192) Match Gold BPM  \u2022  W/S (\u2191/\u2193) Switch Lanes  \u2022  Shift/Space Fine',
        CANVAS_WIDTH / 2,
        424
      );
      ctx.restore();
    }

    // Pulsing crimson pressure danger glow around the canvas edges when pressure >= 72%.
    if (run.pressure >= 72) {
      const dangerNorm = clamp((run.pressure - 72) / 28, 0, 1);
      const glowPulse = 0.22 + 0.36 * (0.5 + 0.5 * Math.sin(ambientTime * (7 + dangerNorm * 8)));
      const edgeAlpha = (dangerNorm * 0.65 + 0.25) * glowPulse;
      ctx.save();
      const dangerGrad = ctx.createRadialGradient(
        CANVAS_WIDTH / 2,
        CANVAS_HEIGHT / 2,
        CANVAS_WIDTH * 0.22,
        CANVAS_WIDTH / 2,
        CANVAS_HEIGHT / 2,
        CANVAS_WIDTH * 0.58
      );
      dangerGrad.addColorStop(0, 'rgba(200, 48, 36, 0)');
      dangerGrad.addColorStop(1, `rgba(200, 48, 36, ${edgeAlpha.toFixed(3)})`);
      ctx.fillStyle = dangerGrad;
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      ctx.restore();
    }
  }

  function renderFrame() {
    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    if (gameState === STATES.MENU || !run) {
      drawPaperBackdrop('parchment');
      drawSunAndMountains('parchment', ambientScroll);
      drawLanes(RACES[0], ambientScroll * 2.2, 0);
      drawMiniLantern(80, 78, 1.15);
      drawMiniLantern(CANVAS_WIDTH - 80, 78, 1.15);

      // Swinging menu metronome centerpiece behind the hanging scroll cards.
      ctx.save();
      ctx.translate(CANVAS_WIDTH / 2, 118);
      ctx.globalAlpha = 0.28;
      ctx.fillStyle = PALETTE.red;
      ctx.beginPath();
      ctx.moveTo(-34, 42);
      ctx.lineTo(-14, -46);
      ctx.lineTo(14, -46);
      ctx.lineTo(34, 42);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = PALETTE.brownDark;
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.rotate(Math.sin(ambientTime * 2.6) * 0.58);
      ctx.strokeStyle = PALETTE.brownDark;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, 32);
      ctx.lineTo(0, -68);
      ctx.stroke();
      ctx.fillStyle = PALETTE.goldLight;
      ctx.fillRect(-10, -40, 20, 13);
      ctx.restore();

      // Soft atmospheric rail preview along bottom.
      ctx.fillStyle = 'rgba(244, 234, 212, 0.72)';
      ctx.fillRect(0, 444, CANVAS_WIDTH, CANVAS_HEIGHT - 444);
      return;
    }

    const race = run.race;
    const ratio = clamp(run.distance / race.length, 0, 1);
    const { laneHeight, centers } = getLaneMetrics(race.lanes);

    ctx.save();
    if (run.shakeTimer > 0 && !prefersReducedMotion) {
      const mag = run.shakeMag * clamp(run.shakeTimer / 0.36, 0, 1);
      ctx.translate((Math.random() - 0.5) * mag * 2, (Math.random() - 0.5) * mag * 2);
    }

    drawPaperBackdrop(race.paperTheme);
    drawSunAndMountains(race.paperTheme, run.distance);
    drawLanes(race, run.distance, ratio);

    // Draw tapered brush ink trail (jade green in sync, gold on perfect).
    for (let i = 0; i < run.trail.length; i += 1) {
      const t = run.trail[i];
      const maxLife = t.maxLife || 0.42;
      const frac = clamp(t.life / maxLife, 0, 1);

      if (i > 0) {
        const prev = run.trail[i - 1];
        ctx.save();
        ctx.globalAlpha = frac * 0.62;
        ctx.strokeStyle = t.color;
        ctx.lineWidth = Math.max(1.2, t.size * frac * 1.4);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(prev.x, prev.y);
        ctx.lineTo(t.x, t.y);
        ctx.stroke();
        ctx.restore();
      }

      ctx.save();
      ctx.globalAlpha = frac * 0.72;
      ctx.fillStyle = t.color;
      ctx.beginPath();
      ctx.arc(t.x, t.y, t.size * frac, 0, Math.PI * 2);
      ctx.fill();
      if (t.accent) {
        ctx.fillStyle = t.accent;
        ctx.beginPath();
        ctx.arc(t.x, t.y - t.size * 0.18 * frac, Math.max(1, t.size * 0.38 * frac), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Draw tempo shift gates & finish gate.
    drawTempoGates(race, run.distance);
    const finishScreenX = LAYOUT.sledX + (race.length - run.distance);
    drawFinishGate(finishScreenX);

    // Draw entities.
    for (let i = 0; i < run.entities.length; i += 1) {
      const ent = run.entities[i];
      if (ent.collected) continue;
      const sx = LAYOUT.sledX + (ent.x - run.distance);
      if (sx < -70 || sx > CANVAS_WIDTH + 70) continue;
      const sy = centers[ent.lane] + ent.yOffset;
      if (ent.type === 'blot') {
        const hopWarning =
          ent.isMoving && ent.hopTimer <= 0.55
            ? clamp(1 - ent.hopTimer / 0.55, 0, 1)
            : 0;
        drawInkBlot(
          sx,
          sy,
          ent.baseRadius,
          ent.seed,
          ent.isGreat,
          ent.isMoving,
          ent.hit,
          ent.hopDir,
          hopWarning
        );
      } else if (ent.type === 'seal') {
        drawGoldSeal(sx, sy, ent.baseRadius, ambientTime, ent.phase);
      } else {
        drawInkDrop(sx, sy, ent.baseRadius, ambientTime, ent.phase);
      }
    }

    // Draw player metronome sled.
    const sledY = LAYOUT.trackTop + (run.lanePos + 0.5) * laneHeight;
    drawMetronomeSled(LAYOUT.sledX, sledY, laneHeight);

    // Particles.
    for (let i = 0; i < run.particles.length; i += 1) {
      const p = run.particles[i];
      ctx.save();
      ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Popups.
    for (let i = 0; i < run.popups.length; i += 1) {
      const pop = run.popups[i];
      ctx.save();
      ctx.globalAlpha = clamp(pop.life / pop.maxLife, 0, 1);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `700 ${Math.round(14 * pop.scale)}px ${FONTS.ui}`;
      ctx.strokeStyle = PALETTE.creamTop;
      ctx.lineWidth = 3;
      ctx.strokeText(pop.text, pop.x, pop.y);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
      ctx.restore();
    }

    // Ink splash decals left on hit.
    for (let i = 0; i < run.splashes.length; i += 1) {
      const sp = run.splashes[i];
      const spAlpha = clamp(sp.life / sp.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = spAlpha * 0.65;
      drawInkBlot(sp.x, sp.y, sp.radius * (1.1 - spAlpha * 0.2), sp.seed, false, false, false);
      ctx.restore();
    }

    // Red hit vignette flash.
    if (run.hitFlash > 0) {
      ctx.fillStyle = `rgba(168, 45, 35, ${run.hitFlash * 0.6})`;
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    }

    ctx.restore();

    drawHud();
    drawNextTempoIndicator(race, ratio, run.distance);
    drawTempoRail();
    if (gameState === STATES.PLAYING) {
      drawCountdownAndBanners();
    } else if (gameState === STATES.VICTORY) {
      drawVictoryPetals(ambientTime);
    }
  }

  function drawVictoryPetals(time) {
    if (prefersReducedMotion) return;
    const count = 38;
    const colors = ['#f6cdd2', '#e2bc63', '#fdf2dc', '#d85f52'];
    for (let i = 0; i < count; i += 1) {
      const seed = i * 97 + 13;
      const speed = 28 + (seed % 34);
      const drift = Math.sin(time * (1.2 + (i % 5) * 0.22) + seed) * 24;
      const x = ((seed * 37 + drift + time * (10 + (i % 4) * 6)) % (CANVAS_WIDTH + 60) + (CANVAS_WIDTH + 60)) % (CANVAS_WIDTH + 60) - 30;
      const y = ((seed * 19 + time * speed) % (CANVAS_HEIGHT + 40)) - 20;
      const rot = time * (0.9 + (i % 4) * 0.3) + seed;
      const rx = 5 + (i % 4) * 1.6;
      const ry = 3 + (i % 3) * 0.9;

      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.globalAlpha = 0.78;
      ctx.fillStyle = colors[i % colors.length];
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // ---- ONE Animation Loop ----

  function loop(timestamp) {
    if (!lastTimestamp) lastTimestamp = timestamp;
    const dt = clamp((timestamp - lastTimestamp) / 1000, 0, 0.05);
    lastTimestamp = timestamp;

    ambientTime += dt;
    if (gameState === STATES.MENU) {
      ambientScroll += 52 * dt;
    } else if (gameState === STATES.PLAYING) {
      updatePlaying(dt);
    }

    renderFrame();
    rafId = window.requestAnimationFrame(loop);
  }

  function init() {
    canvas = document.getElementById('gameCanvas');
    if (!(canvas instanceof HTMLCanvasElement)) {
      throw new Error('Could not find <canvas id="gameCanvas">.');
    }
    canvas.width = CANVAS_WIDTH;
    canvas.height = CANVAS_HEIGHT;

    ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not initialize 2D canvas context.');
    }

    overlayRoot = document.getElementById('overlayRoot');
    if (!overlayRoot) {
      throw new Error('Could not find #overlayRoot overlay container.');
    }

    overlayPanels = {
      [STATES.MENU]: document.getElementById('overlay-menu'),
      [STATES.PAUSED]: document.getElementById('overlay-paused'),
      [STATES.LEVEL_COMPLETE]: document.getElementById('overlay-level_complete'),
      [STATES.GAMEOVER]: document.getElementById('overlay-gameover'),
      [STATES.VICTORY]: document.getElementById('overlay-victory'),
    };

    dom = {
      levelGrid: document.getElementById('levelGrid'),
      menuTotalStars: document.getElementById('menuTotalStars'),
      resetProgressBtn: document.getElementById('resetProgressBtn'),
      pausedRaceLabel: document.getElementById('pausedRaceLabel'),
      completeTitle: document.getElementById('completeTitle'),
      completeStars: document.getElementById('completeStars'),
      completeStats: document.getElementById('completeStats'),
      gameoverReasonBadge: document.getElementById('gameoverReasonBadge'),
      gameoverTitle: document.getElementById('gameoverTitle'),
      gameoverMeta: document.getElementById('gameoverMeta'),
      gameoverStats: document.getElementById('gameoverStats'),
      victoryStars: document.getElementById('victoryStars'),
      victoryStats: document.getElementById('victoryStats'),
      victorySummary: document.getElementById('victorySummary'),
    };

    progress = loadProgress();
    preRenderPaperThemes();
    bindListeners();
    openMenu();

    // Start the single animation loop exactly once.
    if (rafId === null) {
      lastTimestamp = 0;
      rafId = window.requestAnimationFrame(loop);
    }

    window.CaligraphyMetronome = {
      canvas,
      ctx,
      width: CANVAS_WIDTH,
      height: CANVAS_HEIGHT,
      storageKey: STORAGE_KEY,
      races: RACES,
      states: STATES,
      paperThemes: PAPER_THEME_KEYS,
      getPaperThemeCache: () => ({ ...paperThemeCache }),
      getState: () => gameState,
      getRun: () => run,
      getLastResult: () => lastResult,
      getProgress: () => ({ ...progress }),
      startRace,
      openMenu,
      togglePause,
      setState,
    };
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
