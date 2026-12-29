'use strict';

(() => {
  const CANVAS_WIDTH = 960;
  const CANVAS_HEIGHT = 540;
  const STORAGE_KEY = 'caligraphy_metronome_progress_v1';

  const GAME_META = Object.freeze({
    title: 'Caligraphy Metronome',
    subtitle: 'Rhythm Scroll Racing',
    statusLabel: 'Canvas Ready \u2022 960 \u00D7 540',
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

  const PALETTE = Object.freeze({
    paperTop: '#f8f0df',
    paperMid: '#efe3ca',
    paperBottom: '#e2d0b0',
    paperFiber: 'rgba(116, 94, 65, 0.06)',
    paperSpeck: 'rgba(72, 56, 38, 0.08)',
    inkDark: '#1c1917',
    inkSoft: '#49423a',
    mistFar: 'rgba(92, 98, 102, 0.16)',
    mistMid: 'rgba(58, 61, 64, 0.25)',
    mistNear: 'rgba(34, 33, 32, 0.36)',
    vermilion: '#a83226',
    vermilionSoft: 'rgba(168, 50, 38, 0.85)',
    gold: '#c89b3c',
    goldGlow: 'rgba(232, 186, 86, 0.24)',
    laneLine: 'rgba(65, 52, 38, 0.15)',
    railBg: 'rgba(36, 30, 24, 0.12)',
    railTick: 'rgba(36, 30, 24, 0.32)',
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
    baseGrad.addColorStop(0, PALETTE.paperTop);
    baseGrad.addColorStop(0.55, PALETTE.paperMid);
    baseGrad.addColorStop(1, PALETTE.paperBottom);
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, 0, width, height);

    // Soft aged vignette around the scroll edges.
    const vignette = ctx.createRadialGradient(
      width * 0.5,
      height * 0.48,
      width * 0.22,
      width * 0.5,
      height * 0.5,
      width * 0.62
    );
    vignette.addColorStop(0, 'rgba(255, 250, 238, 0.22)');
    vignette.addColorStop(1, 'rgba(110, 82, 48, 0.20)');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, width, height);

    // Subtle rice-paper fibers and flecks.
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
    grad.addColorStop(1, 'rgba(239, 227, 202, 0)');
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.restore();
  }

  function drawMountains(ctx, width, height) {
    // Pale rising sun wash behind distant peaks.
    const sunGrad = ctx.createRadialGradient(710, 148, 8, 710, 148, 128);
    sunGrad.addColorStop(0, 'rgba(218, 142, 76, 0.24)');
    sunGrad.addColorStop(0.55, 'rgba(218, 160, 102, 0.10)');
    sunGrad.addColorStop(1, 'rgba(218, 160, 102, 0)');
    ctx.fillStyle = sunGrad;
    ctx.fillRect(540, 20, 340, 260);

    ctx.beginPath();
    ctx.arc(710, 148, 42, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(182, 70, 52, 0.22)';
    ctx.fill();

    // Far sumi-e mountain ridge.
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

    // Near ink-wash foothills.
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

    // Small trailing ink droplets.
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

    // Warm halo.
    const glow = ctx.createRadialGradient(0, 26, 4, 0, 26, 62);
    glow.addColorStop(0, 'rgba(236, 174, 72, 0.32)');
    glow.addColorStop(0.55, 'rgba(204, 108, 48, 0.12)');
    glow.addColorStop(1, 'rgba(204, 108, 48, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 26, 62, 0, Math.PI * 2);
    ctx.fill();

    // Hanging cord.
    ctx.strokeStyle = PALETTE.inkSoft;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -y);
    ctx.lineTo(0, 0);
    ctx.stroke();

    // Top cap.
    ctx.fillStyle = PALETTE.inkDark;
    ctx.fillRect(-11, 0, 22, 5);

    // Lantern paper body.
    const bodyGrad = ctx.createLinearGradient(-18, 5, 18, 46);
    bodyGrad.addColorStop(0, '#c6462e');
    bodyGrad.addColorStop(0.45, '#e07a3d');
    bodyGrad.addColorStop(1, '#9e2e20');
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.ellipse(0, 26, 19, 21, 0, 0, Math.PI * 2);
    ctx.fill();

    // Horizontal bamboo ribs.
    ctx.strokeStyle = 'rgba(42, 20, 14, 0.32)';
    ctx.lineWidth = 1.2;
    for (const ry of [14, 22, 30, 38]) {
      ctx.beginPath();
      ctx.moveTo(-16, ry);
      ctx.quadraticCurveTo(0, ry + 3, 16, ry);
      ctx.stroke();
    }

    // Bottom cap & tassel.
    ctx.fillStyle = PALETTE.inkDark;
    ctx.fillRect(-10, 46, 20, 5);
    ctx.strokeStyle = PALETTE.vermilion;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(0, 51);
    ctx.lineTo(0, 68);
    ctx.stroke();

    ctx.restore();
  }

  function drawScrollBorder(ctx, width, height) {
    ctx.save();
    ctx.strokeStyle = 'rgba(74, 58, 40, 0.32)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(18, 16, width - 36, height - 32);

    ctx.strokeStyle = 'rgba(74, 58, 40, 0.14)';
    ctx.lineWidth = 1;
    ctx.strokeRect(24, 22, width - 48, height - 44);
    ctx.restore();
  }

  function drawLaneAndRailMotif(ctx, width, height) {
    // Faint horizontal paper lanes to preview the racing layout.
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

    // Stylized tempo rail preview near the bottom of the scroll.
    const railX = 180;
    const railW = width - 360;
    const railY = height - 66;
    const railH = 12;

    ctx.fillStyle = PALETTE.railBg;
    ctx.fillRect(railX, railY, railW, railH);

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

    // Centered metronome needle marker.
    const centerX = width * 0.5;
    ctx.fillStyle = PALETTE.vermilionSoft;
    ctx.beginPath();
    ctx.moveTo(centerX, railY - 12);
    ctx.lineTo(centerX - 6, railY - 2);
    ctx.lineTo(centerX + 6, railY - 2);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  function drawBrushStrokeRule(ctx, centerX, y, halfWidth) {
    ctx.save();
    ctx.fillStyle = PALETTE.vermilionSoft;
    ctx.beginPath();
    ctx.moveTo(centerX - halfWidth, y + 1);
    ctx.quadraticCurveTo(centerX - halfWidth * 0.35, y - 4.5, centerX, y - 2.5);
    ctx.quadraticCurveTo(centerX + halfWidth * 0.45, y - 1, centerX + halfWidth, y + 0.5);
    ctx.quadraticCurveTo(centerX + halfWidth * 0.4, y + 3.5, centerX, y + 2.5);
    ctx.quadraticCurveTo(centerX - halfWidth * 0.4, y + 5, centerX - halfWidth, y + 1);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawSealStamp(ctx, x, y) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.04);

    ctx.fillStyle = PALETTE.vermilion;
    ctx.fillRect(-18, -18, 36, 36);

    ctx.strokeStyle = PALETTE.paperTop;
    ctx.lineWidth = 2;
    ctx.strokeRect(-14, -14, 28, 28);

    // Geometric metronome emblem inside the seal.
    ctx.strokeStyle = PALETTE.paperTop;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -9);
    ctx.lineTo(-8, 9);
    ctx.lineTo(8, 9);
    ctx.closePath();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, 8);
    ctx.lineTo(5, -6);
    ctx.stroke();

    ctx.fillStyle = PALETTE.paperTop;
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

    // Decorative top label.
    ctx.font = '600 13px "Palatino Linotype", "Book Antiqua", Georgia, serif';
    ctx.fillStyle = PALETTE.vermilion;
    ctx.fillText('FIVE RACES  \u2022  LANTERN SCROLL EDITION', centerX, 160);

    // Subtle paper glow behind the main title for crisp legibility over mountains.
    const titleGlow = ctx.createRadialGradient(centerX, 224, 24, centerX, 224, 310);
    titleGlow.addColorStop(0, 'rgba(248, 240, 223, 0.78)');
    titleGlow.addColorStop(1, 'rgba(248, 240, 223, 0)');
    ctx.fillStyle = titleGlow;
    ctx.fillRect(centerX - 330, 145, 660, 160);

    // Main title.
    ctx.font = 'bold 58px "Palatino Linotype", "Book Antiqua", Georgia, serif';
    ctx.fillStyle = PALETTE.inkDark;
    ctx.shadowColor = 'rgba(28, 25, 23, 0.14)';
    ctx.shadowBlur = 6;
    ctx.shadowOffsetY = 2;
    ctx.fillText(GAME_META.title, centerX, 218);

    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;

    // Brush-stroke vermilion underline.
    drawBrushStrokeRule(ctx, centerX, 260, 195);

    // Subtitle.
    ctx.font = 'italic 23px "Palatino Linotype", "Book Antiqua", Georgia, serif';
    ctx.fillStyle = PALETTE.inkSoft;
    ctx.fillText(GAME_META.subtitle, centerX, 294);

    // Compact list of the five planned races as quiet scroll metadata.
    const raceLine = RACES.map((race) => `${race.id}. ${race.name}`).join('   \u2022   ');
    ctx.font = '500 12.5px "Palatino Linotype", "Book Antiqua", Georgia, serif';
    ctx.fillStyle = 'rgba(54, 46, 38, 0.72)';
    ctx.fillText(raceLine, centerX, 412);

    // Setup status tag beneath the tempo rail motif.
    ctx.font = '600 12px "Palatino Linotype", "Book Antiqua", Georgia, serif';
    ctx.fillStyle = 'rgba(73, 66, 58, 0.78)';
    ctx.fillText(GAME_META.statusLabel, centerX, height - 32);

    ctx.restore();
  }

  function renderTitleCanvas(ctx, width, height) {
    ctx.clearRect(0, 0, width, height);
    drawPaperBackground(ctx, width, height);
    drawMountains(ctx, width, height);
    drawInkSplash(ctx, 134, 408, 17, 'rgba(28, 25, 23, 0.22)', 41);
    drawInkSplash(ctx, 838, 366, 13, 'rgba(28, 25, 23, 0.18)', 97);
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

    renderTitleCanvas(ctx, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Expose setup references for subsequent development steps.
    window.CaligraphyMetronome = {
      canvas,
      ctx,
      width: CANVAS_WIDTH,
      height: CANVAS_HEIGHT,
      storageKey: STORAGE_KEY,
      races: RACES,
      renderTitleCanvas: () => renderTitleCanvas(ctx, CANVAS_WIDTH, CANVAS_HEIGHT),
    };
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
