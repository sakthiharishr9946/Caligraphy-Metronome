'use strict';

const assert = require('assert');
const fs = require('fs');
const vm = require('vm');

const html = fs.readFileSync('index.html', 'utf8');
const css = fs.readFileSync('style.css', 'utf8');
const js = fs.readFileSync('script.js', 'utf8');

// Basic HTML / CSS structure assertions
assert(html.includes('width="960"') && html.includes('height="540"'), 'Canvas must be 960x540');
assert(html.includes('slide the weight. Match the Cadence. Write the Lantern Scroll.'), 'Subtitle missing');
assert(html.includes('Yuji+Boku') && html.includes('Zen+Maru+Gothic'), 'Google fonts missing');
assert(html.includes('data-touch-action="bpm-down"'), 'Touch controls missing');
assert(css.includes('prefers-reduced-motion'), 'Reduced motion CSS missing');
assert(css.includes('@media (max-width: 600px)'), 'Phone responsive CSS missing');

// Fake DOM + Canvas environment
const elements = {};
const listeners = [];
const storage = {};
const touchBar = {
  addEventListener(type, fn) {
    listeners.push({ target: 'touchBar', type, fn });
  },
};

for (const m of html.matchAll(/id="([^"]+)"/g)) {
  elements[m[1]] = {
    id: m[1],
    hidden: false,
    innerHTML: '',
    textContent: '',
    classList: { toggle() {} },
    addEventListener(type, fn) {
      listeners.push({ target: m[1], type, fn });
    },
  };
}

let ellipseCalls = 0;
let countEllipses = false;
const gradStub = { addColorStop() {} };
const makeCtx = () =>
  new Proxy(
    {},
    {
      get(_, prop) {
        if (prop === 'createLinearGradient' || prop === 'createRadialGradient') {
          return () => gradStub;
        }
        if (prop === 'ellipse') {
          return () => {
            if (countEllipses) ellipseCalls += 1;
          };
        }
        if (
          [
            'clearRect',
            'fillRect',
            'strokeRect',
            'beginPath',
            'moveTo',
            'lineTo',
            'quadraticCurveTo',
            'closePath',
            'fill',
            'stroke',
            'arc',
            'save',
            'restore',
            'translate',
            'scale',
            'rotate',
            'setLineDash',
            'fillText',
            'strokeText',
            'drawImage',
          ].includes(prop)
        ) {
          return () => {};
        }
        return undefined;
      },
      set() {
        return true;
      },
    }
  );

class HTMLCanvasElement {}
const canvasEl = elements.gameCanvas;
canvasEl.width = 0;
canvasEl.height = 0;
canvasEl.getContext = (t) => (t === '2d' ? makeCtx() : null);
canvasEl.getBoundingClientRect = () => ({ left: 0, top: 0, width: 960, height: 540 });
Object.setPrototypeOf(canvasEl, HTMLCanvasElement.prototype);

let rafCb = null;
const win = {
  HTMLCanvasElement,
  localStorage: {
    getItem: (k) => (k in storage ? storage[k] : null),
    setItem: (k, v) => {
      storage[k] = String(v);
    },
  },
  requestAnimationFrame(cb) {
    rafCb = cb;
    return 1;
  },
  addEventListener(type, fn) {
    listeners.push({ target: 'window', type, fn });
  },
  document: {
    readyState: 'complete',
    getElementById: (id) => elements[id] || null,
    querySelector: (sel) => (sel === '.touch-controls' ? touchBar : null),
    addEventListener() {},
    createElement: () => ({ width: 0, height: 0, getContext: () => makeCtx() }),
  },
};
win.window = win;

vm.runInNewContext(js, win, { filename: 'script.js' });
const api = win.CaligraphyMetronome;

let t = 0;
const tick = (ms = 20) => {
  t += ms;
  rafCb(t);
};
const keyDown = listeners.find((l) => l.target === 'window' && l.type === 'keydown').fn;
const wheel = listeners.find((l) => l.target === 'gameCanvas' && l.type === 'wheel').fn;
const overlayClick = listeners.find((l) => l.target === 'overlayRoot' && l.type === 'click').fn;
const touchClick = listeners.find((l) => l.target === 'touchBar' && l.type === 'click').fn;
const clickAction = (action, idx) =>
  overlayClick({
    target: {
      closest: () => ({
        getAttribute: (a) => (a === 'data-action' ? action : a === 'data-race-index' ? String(idx) : null),
      }),
    },
  });

// 1. Initial menu & single listener set
assert.strictEqual(api.getState(), 'menu');
assert.strictEqual(api.races.length, 5);
assert.strictEqual(canvasEl.width, 960);
assert.strictEqual(canvasEl.height, 540);
assert.strictEqual(listeners.filter((l) => l.target === 'window' && l.type === 'keydown').length, 1);

// 2. Verify all 5 seeded level specs & theme keys
const expected = [
  { lanes: 2, length: 9000, timeLimit: 65, speed: 280, tol: 14, pUp: 6, pDown: 10, dmg: 22, seed: 11, mode: 'shared', theme: 'parchment' },
  { lanes: 2, length: 11000, timeLimit: 65, speed: 320, tol: 10, pUp: 9, pDown: 10, dmg: 22, seed: 23, mode: 'separate', theme: 'teal' },
  { lanes: 3, length: 14000, timeLimit: 72, speed: 360, tol: 10, pUp: 11, pDown: 10, dmg: 22, seed: 37, mode: 'separate', theme: 'red' },
  { lanes: 3, length: 16000, timeLimit: 68, speed: 410, tol: 8, pUp: 16, pDown: 8, dmg: 26, seed: 53, mode: 'shared', theme: 'indigo' },
  { lanes: 4, length: 18000, timeLimit: 66, speed: 450, tol: 7, pUp: 19, pDown: 7, dmg: 30, seed: 71, mode: 'shared', theme: 'gold' },
];
expected.forEach((exp, i) => {
  const r = api.races[i];
  assert.strictEqual(r.lanes, exp.lanes);
  assert.strictEqual(r.length, exp.length);
  assert.strictEqual(r.timeLimit, exp.timeLimit);
  assert.strictEqual(r.syncSpeed, exp.speed);
  assert.strictEqual(r.tolerance, exp.tol);
  assert.strictEqual(r.pressureUp, exp.pUp);
  assert.strictEqual(r.pressureDown, exp.pDown);
  assert.strictEqual(r.blotDamage, exp.dmg);
  assert.strictEqual(r.seed, exp.seed);
  assert.strictEqual(r.tempoMode, exp.mode);
  assert.strictEqual(r.paperTheme, exp.theme);
  assert.strictEqual(r.startBpm, 70);
});

// 3. Direct entry, countdown, pause/resume
clickAction('select-race', 0);
assert.strictEqual(api.getState(), 'playing');
assert.strictEqual(api.getRun().countdown, 3);
tick(20); // prime timestamp
for (let i = 0; i < 65; i += 1) tick(50); // past 3s countdown
assert.strictEqual(api.getRun().countdown, 0);

const distBeforePause = api.getRun().distance;
keyDown({ code: 'KeyP', repeat: false, preventDefault() {} });
assert.strictEqual(api.getState(), 'paused');
for (let i = 0; i < 10; i += 1) tick(50);
assert.strictEqual(api.getRun().distance, distBeforePause, 'Distance must freeze while paused');
keyDown({ code: 'Escape', repeat: false, preventDefault() {} });
assert.strictEqual(api.getState(), 'playing');

// 4. Wheel BPM (4 or Shift 1) & touch controls
api.getRun().bpm = 100;
wheel({ deltaY: -100, shiftKey: false, preventDefault() {} });
assert.strictEqual(api.getRun().bpm, 104);
wheel({ deltaY: -100, shiftKey: true, preventDefault() {} });
assert.strictEqual(api.getRun().bpm, 105);
touchClick({ target: { closest: () => ({ getAttribute: () => 'bpm-down' }) } });
assert.strictEqual(api.getRun().bpm, 101);

// 5. Ordered unlock, score carry/retry, all 5 levels -> Victory with falling petals
api.openMenu();
clickAction('select-race', 1);
assert.strictEqual(api.getState(), 'menu', 'Level 2 must be locked before clearing Level 1');

for (let i = 0; i < 5; i += 1) {
  if (i === 0) clickAction('select-race', 0);
  const run = api.getRun();
  assert.strictEqual(run.race.id, i + 1);
  run.countdown = 0;
  run.blotsHit = 0;
  run.timeLeft = 20;
  const startScore = run.score;
  run.score += 500;
  if (i === 1) {
    // Verify Retry restores exact level-start score
    clickAction('retry');
    assert.strictEqual(api.getRun().score, startScore, 'Retry must restore level-start score');
    api.getRun().countdown = 0;
    api.getRun().blotsHit = 0;
    api.getRun().timeLeft = 20;
  }
  api.getRun().distance = api.getRun().race.length + 1;
  if (i === 4) {
    countEllipses = true;
    ellipseCalls = 0;
  }
  tick(16);
  countEllipses = false;
  assert.strictEqual(api.getLastResult().noHitBonus, 300);
  assert.strictEqual(api.getLastResult().timeBonus, 400);
  assert.strictEqual(api.getLastResult().stars, 3);
  if (i < 4) {
    assert.strictEqual(api.getState(), 'level_complete');
    clickAction('next');
  } else {
    assert.strictEqual(api.getState(), 'victory');
    assert(ellipseCalls >= 38, 'Victory petals must render');
  }
}

// 6. Two-click reset within 3s
api.openMenu();
clickAction('reset-progress');
assert.strictEqual(api.getProgress()[1].stars, 3, 'First click must only arm reset');
clickAction('reset-progress');
assert.strictEqual(api.getProgress()[1], undefined, 'Second click within 3s must clear progress');

console.log('ALL TESTS PASSED (5/5 levels, DOM/canvas, countdown, pause/resume, wheel/touch, unlocks, retry restore, victory petals, 2-click reset)');
