'use strict';

(() => {
  const CANVAS_WIDTH = 960;
  const CANVAS_HEIGHT = 540;
  const STORAGE_KEY = 'caligraphy_metronome_progress_v1';

  const FONTS = Object.freeze({
    display: '"Yuji Boku", "Palatino Linotype", "Book Antiqua", Georgia, serif',
    ui: '"Zen Maru Gothic", "Trebuchet MS", "Segoe UI", sans-serif',
  });

  const GAME_META = Object.freeze({
    title: 'Caligraphy Metronome',
    subtitle: 'slide the weight. Match the Cadence. Write the Lantern Scroll.',
    statusLabel: 'Paper Stage Ready \u2022 16:9 \u2022 960 \u00D7 540',
  });

  // Five-race blueprint kept ready for upcoming gameplay implementation.
  const RACES = Object.freeze([
    {
      id: 1,
      name: 'First Stroke',
      lanes: 2,
      tempoMode: 'shared',
      tolerance: 'standard',
      pressure: 'low',
      obstacles: 'simple ink blots',
    },
    {
      id: 2,
      name: 'Two Hands Two Tempos',
      lanes: 2,
      tempoMode: 'separate',
      tolerance: 'standard',
      pressure: 'medium',
      obstacles: 'moving ink blots',
    },
    {
      id: 3,
      name: 'The Great Blot',
      lanes: 3,
      tempoMode: 'separate',
      tolerance: 'moderate',
      pressure: 'medium',
      obstacles: 'dense ink blots',
    },
    {
      id: 4,
      name: 'Midnight Cadence',
      lanes: 3,
      tempoMode: 'shared',
      tolerance: 'moderate',
      pressure: 'high',
      obstacles: 'faster ink blots',
    },
    {
      id: 5,
      name: "The Master's Scroll",
      lanes: 4,
      tempoMode: 'separate',
      tolerance: 'tight',
      pressure: 'high',
      obstacles: 'hardest ink blots',
    },
  ]);

  // Cohesive brown / cream / red / gold palette matching style.css.
  const PALETTE = Object.freeze({
    creamTop: '#fdf8ee',
    creamMid: '#f4ead4',
    creamBottom: '#e5d4b3',
    paperFiber: 'rgba(122, 88, 63, 0.065)',
    paperSpeck: 'rgba(61, 40, 27, 0.085)',
    brownDark: '#261810',
    brownInk: '#3d281b',
    brownSoft: '#624430',
    mistFar: 'rgba(122, 88, 63, 0.16)',
    mistMid: 'rgba(85, 57, 39, 0.25)',
    mistNear: 'rgba(44, 29, 20, 0.36)',
    red: '#a82d23',
    redSoft: 'rgba(168, 45, 35, 0.88)',
    redGlow: 'rgba(200, 65, 50, 0.20)',
    gold: '#be8f30',
    goldLight: '#e2bc63',
    goldBorder: 'rgba(190, 143, 48, 0.45)',
    laneLine: 'rgba(85, 57, 39, 0.18)',
    railBg: 'rgba(61, 40, 27, 0.12)',
    railTick: 'rgba(61, 40, 27, 0.38)',
  });

  /**
   * Deterministic pseudo-random generator for stable rice-paper texture.
   */
  function createSeededRandom(seed) {
    let state = seed >>> 0;
    return () => {
      state = (state * 1664525 + 1013904223) >>> 0;
      return state / 4294967296;
    };
  }

  function drawPaperBackground(ctx, width, height) {
    const baseGrad = ctx.createLinearGradient(0, 0, 0, height);
    baseGrad.addColorStop(0, PALETTE.creamTop);
    baseGrad.addColorStop(0.55, PALETTE.creamMid);
    baseGrad.addColorStop(1, PALETTE.creamBottom);
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, 0, width, height);

    // Warm cream vignette framing the scroll edges.
    const vignette = ctx.createRadialGradient(
      width * 0.5,
      height * 0.48,
      width * 0.22,
      width * 0.5,
      height * 0.5,
      width * 0.62
    );
    vignette.addColorStop(0, 'rgba(255, 252, 242, 0.26)');
    vignette.addColorStop(1, 'rgba(122, 88, 63, 0.22)');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, width, height);

    // Subtle washi fibers and flecks.
    const rand = createSeededRandom(20261229);
    ctx.strokeStyle = PALETTE.paperFiber;
    ctx.lineWidth = 1;
    for (let i = 0; i < 180; i += 1) {
      const x = rand() * width;
      const y = rand() * height;
      const len = 10 + rand() * 34;
      const angle = (rand() - 0.5) * 0.45;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(angle) * len, y + Math.sin(angle) * len);
      ctx.stroke();
    }

    ctx.fillStyle = PALETTE.paperSpeck;
    for (let i = 0; i < 240; i += 1) {
      const x = rand() * width;
      const y = rand() * height;
      const r = 0.6 + rand() * 1.4;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawMountainRange(ctx, width, height, points, fillColor, mistBottomY) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, height);
    for (let i = 0; i < points.length; i += 1) {
      const [px, py] = points[i];
      if (i === 0) {
        ctx.lineTo(px, py);
      } else {
        const [prevX, prevY] = points[i - 1];
        const midX = (prevX + px) * 0.5;
        const midY = (prevY + py) * 0.5;
        ctx.quadraticCurveTo(prevX, prevY, midX, midY);
      }
    }
    const last = points[points.length - 1];
    ctx.lineTo(last[0], last[1]);
    ctx.lineTo(width, height);
    ctx.closePath();

    const grad = ctx.createLinearGradient(0, Math.min(...points.map((p) => p[1])), 0, mistBottomY);
    grad.addColorStop(0, fillColor);
    grad.addColorStop(1, 'rgba(244, 234, 212, 0)');
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.restore();
  }

  function drawMountains(ctx, width, height) {
    // Soft gold/vermilion sun disc behind the distant ridge.
    const sunGrad = ctx.createRadialGradient(716, 146, 8, 716, 146, 134);
    sunGrad.addColorStop(0, 'rgba(226, 188, 99, 0.34)');
    sunGrad.addColorStop(0.55, 'rgba(200, 65, 50, 0.10)');
    sunGrad.addColorStop(1, 'rgba(200, 65, 50, 0)');
    ctx.fillStyle = sunGrad;
    ctx.fillRect(540, 14, 360, 270);

    ctx.beginPath();
    ctx.arc(716, 146, 42, 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.redGlow;
    ctx.fill();

    // Far brown-wash mountain ridge.
    drawMountainRange(
      ctx,
      width,
      height,
      [
        [0, 330],
        [105, 250],
        [205, 286],
        [330, 205],
        [465, 272],
        [600, 198],
        [720, 248],
        [845, 192],
        [960, 258],
      ],
      PALETTE.mistFar,
      440
    );

    // Mid mountain ridge.
    drawMountainRange(
      ctx,
      width,
      height,
      [
        [0, 378],
        [90, 315],
        [210, 346],
        [345, 276],
        [490, 340],
        [640, 288],
        [785, 326],
        [890, 268],
        [960, 312],
      ],
      PALETTE.mistMid,
      470
    );

    // Near sepia foothills.
    drawMountainRange(
      ctx,
      width,
      height,
      [
        [0, 412],
        [130, 362],
        [270, 404],
        [410, 374],
        [560, 406],
        [705, 366],
        [845, 396],
        [960, 355],
      ],
      PALETTE.mistNear,
      510
    );
  }

  function drawInkSplash(ctx, cx, cy, baseRadius, color, seed) {
    const rand = createSeededRandom(seed);
    ctx.save();
    ctx.fillStyle = color;

    ctx.beginPath();
    const lobes = 14;
    for (let i = 0; i <= lobes; i += 1) {
      const angle = (i / lobes) * Math.PI * 2;
      const wobble = 0.72 + rand() * 0.56;
      const x = cx + Math.cos(angle) * baseRadius * wobble;
      const y = cy + Math.sin(angle) * baseRadius * wobble;
      if (i === 0) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
    }
    ctx.closePath();
    ctx.fill();

    for (let i = 0; i < 6; i += 1) {
      const angle = rand() * Math.PI * 2;
      const dist = baseRadius * (1.2 + rand() * 1.15);
      const r = 1.2 + rand() * 3.1;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(angle) * dist, cy + Math.sin(angle) * dist, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawLantern(ctx, x, y, scale) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    // Warm gold halo.
    const glow = ctx.createRadialGradient(0, 26, 4, 0, 26, 66);
    glow.addColorStop(0, 'rgba(226, 188, 99, 0.36)');
    glow.addColorStop(0.55, 'rgba(200, 65, 50, 0.14)');
    glow.addColorStop(1, 'rgba(200, 65, 50, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 26, 66, 0, Math.PI * 2);
    ctx.fill();

    // Hanging cord.
    ctx.strokeStyle = PALETTE.brownInk;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -y / scale);
    ctx.lineTo(0, 0);
    ctx.stroke();

    // Top cap.
    ctx.fillStyle = PALETTE.brownDark;
    ctx.fillRect(-11, 0, 22, 5);
    ctx.fillStyle = PALETTE.goldLight;
    ctx.fillRect(-9, 1, 18, 1.5);

    // Red-gold lantern body.
    const bodyGrad = ctx.createLinearGradient(-18, 5, 18, 46);
    bodyGrad.addColorStop(0, '#c84132');
    bodyGrad.addColorStop(0.45, '#e29848');
    bodyGrad.addColorStop(1, '#8c2219');
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.ellipse(0, 26, 19, 21, 0, 0, Math.PI * 2);
    ctx.fill();

    // Bamboo ribs.
    ctx.strokeStyle = 'rgba(44, 29, 20, 0.35)';
    ctx.lineWidth = 1.2;
    for (const ry of [14, 22, 30, 38]) {
      ctx.beginPath();
      ctx.moveTo(-16, ry);
      ctx.quadraticCurveTo(0, ry + 3, 16, ry);
      ctx.stroke();
    }

    // Bottom cap & gold-red tassel.
    ctx.fillStyle = PALETTE.brownDark;
    ctx.fillRect(-10, 46, 20, 5);
    ctx.strokeStyle = PALETTE.red;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(0, 51);
    ctx.lineTo(0, 69);
    ctx.stroke();

    ctx.fillStyle = PALETTE.goldLight;
    ctx.beginPath();
    ctx.arc(0, 53, 2.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawScrollBorder(ctx, width, height) {
    ctx.save();
    ctx.strokeStyle = 'rgba(85, 57, 39, 0.38)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(18, 16, width - 36, height - 32);

    ctx.strokeStyle = PALETTE.goldBorder;
    ctx.lineWidth = 1.2;
    ctx.strokeRect(24, 22, width - 48, height - 44);
    ctx.restore();
  }

  function drawLaneAndRailMotif(ctx, width, height) {
    // Faint horizontal paper lanes.
    ctx.save();
    ctx.strokeStyle = PALETTE.laneLine;
    ctx.setLineDash([12, 10]);
    ctx.lineWidth = 1.2;
    for (const ly of [332, 378, 424]) {
      ctx.beginPath();
      ctx.moveTo(64, ly);
      ctx.lineTo(width - 64, ly);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // Stylized tempo rail preview near the bottom.
    const railX = 180;
    const railW = width - 360;
    const railY = height - 66;
    const railH = 12;

    ctx.fillStyle = PALETTE.railBg;
    ctx.fillRect(railX, railY, railW, railH);

    // Gold target band in the center of the rail.
    ctx.fillStyle = 'rgba(190, 143, 48, 0.38)';
    ctx.fillRect(width * 0.5 - 46, railY, 92, railH);

    ctx.strokeStyle = PALETTE.railTick;
    ctx.lineWidth = 1.2;
    ctx.strokeRect(railX, railY, railW, railH);

    const tickCount = 24;
    for (let i = 0; i <= tickCount; i += 1) {
      const tx = railX + (i / tickCount) * railW;
      const major = i % 4 === 0;
      ctx.beginPath();
      ctx.moveTo(tx, major ? railY - 6 : railY - 2);
      ctx.lineTo(tx, major ? railY + railH + 6 : railY + railH + 2);
      ctx.stroke();
    }

    // Centered metronome sliding weight marker.
    const centerX = width * 0.5;
    ctx.fillStyle = PALETTE.redSoft;
    ctx.beginPath();
    ctx.moveTo(centerX, railY - 12);
    ctx.lineTo(centerX - 6.5, railY - 1.5);
    ctx.lineTo(centerX + 6.5, railY - 1.5);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  function drawBrushStrokeRule(ctx, centerX, y, halfWidth) {
    ctx.save();
    ctx.fillStyle = PALETTE.redSoft;
    ctx.beginPath();
    ctx.moveTo(centerX - halfWidth, y + 1);
    ctx.quadraticCurveTo(centerX - halfWidth * 0.35, y - 4.5, centerX, y - 2.5);
    ctx.quadraticCurveTo(centerX + halfWidth * 0.45, y - 1, centerX + halfWidth, y + 0.5);
    ctx.quadraticCurveTo(centerX + halfWidth * 0.4, y + 3.5, centerX, y + 2.5);
    ctx.quadraticCurveTo(centerX - halfWidth * 0.4, y + 5, centerX - halfWidth, y + 1);
    ctx.closePath();
    ctx.fill();

    // Subtle gold glint accent near the center stroke.
    ctx.strokeStyle = 'rgba(226, 188, 99, 0.72)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(centerX - 58, y);
    ctx.lineTo(centerX + 58, y - 0.5);
    ctx.stroke();
    ctx.restore();
  }

  function drawSealStamp(ctx, x, y) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.04);

    ctx.fillStyle = PALETTE.red;
    ctx.fillRect(-19, -19, 38, 38);

    ctx.strokeStyle = PALETTE.goldLight;
    ctx.lineWidth = 2;
    ctx.strokeRect(-14.5, -14.5, 29, 29);

    // Geometric metronome emblem inside the seal.
    ctx.strokeStyle = PALETTE.creamTop;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -9);
    ctx.lineTo(-8, 9);
    ctx.lineTo(8, 9);
    ctx.closePath();
    ctx.stroke();

    ctx.strokeStyle = PALETTE.goldLight;
    ctx.beginPath();
    ctx.moveTo(0, 8);
    ctx.lineTo(5.5, -6);
    ctx.stroke();

    ctx.fillStyle = PALETTE.creamTop;
    ctx.beginPath();
    ctx.arc(3.4, -2, 2.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawTitles(ctx, width, height) {
    const centerX = width * 0.5;

    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Top eyebrow label.
    ctx.font = `700 12.5px ${FONTS.ui}`;
    ctx.fillStyle = PALETTE.red;
    ctx.fillText('FIVE RACES  \u2022  LANTERN SCROLL EDITION', centerX, 152);

    // Soft cream glow behind titles for clean contrast over mountains.
    const titleGlow = ctx.createRadialGradient(centerX, 224, 24, centerX, 224, 340);
    titleGlow.addColorStop(0, 'rgba(253, 248, 238, 0.84)');
    titleGlow.addColorStop(1, 'rgba(253, 248, 238, 0)');
    ctx.fillStyle = titleGlow;
    ctx.fillRect(centerX - 360, 140, 720, 180);

    // Main title in Yuji Boku.
    ctx.font = `400 58px ${FONTS.display}`;
    ctx.fillStyle = PALETTE.brownDark;
    ctx.shadowColor = 'rgba(38, 24, 16, 0.16)';
    ctx.shadowBlur = 6;
    ctx.shadowOffsetY = 2;
    ctx.fillText(GAME_META.title, centerX, 214);

    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;

    // Tapered vermilion-gold brush rule.
    drawBrushStrokeRule(ctx, centerX, 258, 210);

    // Requested subtitle in Zen Maru Gothic.
    ctx.font = `500 20px ${FONTS.ui}`;
    ctx.fillStyle = PALETTE.brownInk;
    ctx.fillText(GAME_META.subtitle, centerX, 294);

    // Quiet overview of the five planned races.
    const raceLine = RACES.map((race) => `${race.id}. ${race.name}`).join('   \u2022   ');
    ctx.font = `500 12px ${FONTS.ui}`;
    ctx.fillStyle = 'rgba(61, 40, 27, 0.78)';
    ctx.fillText(raceLine, centerX, 412);

    // Setup status tag beneath the tempo rail motif.
    ctx.font = `700 11.5px ${FONTS.ui}`;
    ctx.fillStyle = 'rgba(98, 68, 48, 0.84)';
    ctx.fillText(GAME_META.statusLabel, centerX, height - 32);

    ctx.restore();
  }

  function renderTitleCanvas(ctx, width, height) {
    ctx.clearRect(0, 0, width, height);
    drawPaperBackground(ctx, width, height);
    drawMountains(ctx, width, height);
    drawInkSplash(ctx, 134, 408, 17, 'rgba(44, 29, 20, 0.24)', 41);
    drawInkSplash(ctx, 838, 366, 13, 'rgba(44, 29, 20, 0.20)', 97);
    drawLaneAndRailMotif(ctx, width, height);
    drawLantern(ctx, 76, 62, 0.95);
    drawLantern(ctx, width - 76, 62, 0.95);
    drawScrollBorder(ctx, width, height);
    drawTitles(ctx, width, height);
    drawSealStamp(ctx, 868, 456);
  }

  function init() {
    const canvas = document.getElementById('gameCanvas');
    if (!(canvas instanceof HTMLCanvasElement)) {
      throw new Error('Could not find <canvas id="gameCanvas">.');
    }

    canvas.width = CANVAS_WIDTH;
    canvas.height = CANVAS_HEIGHT;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not initialize 2D canvas context.');
    }

    const redraw = () => renderTitleCanvas(ctx, CANVAS_WIDTH, CANVAS_HEIGHT);
    redraw();

    // Re-render once Google Fonts finish loading so Canvas titles use Yuji Boku / Zen Maru Gothic.
    if (document.fonts && document.fonts.ready && typeof document.fonts.ready.then === 'function') {
      document.fonts.ready.then(redraw).catch(() => {});
    }

    window.CaligraphyMetronome = {
      canvas,
      ctx,
      width: CANVAS_WIDTH,
      height: CANVAS_HEIGHT,
      storageKey: STORAGE_KEY,
      races: RACES,
      renderTitleCanvas: redraw,
    };
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
