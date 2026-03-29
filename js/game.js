// ── State ──────────────────────────────────────────────────────
const state = {
  diff: 'facil', levelIdx: 0, level: null,
  connected: 0, errors: 0, active: false,
};

// ── Canvas ─────────────────────────────────────────────────────
const canvas  = document.getElementById('gameCanvas');
const ctx     = canvas.getContext('2d');
const CW = 800, CH = 580;
const DOT_R = 22, SNAP = 65;
let   pulsePhase = 0, rafId = null;

// ── Screens ────────────────────────────────────────────────────
function show(name) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById('screen-' + name).classList.add('active');
}

// ── Setup ──────────────────────────────────────────────────────
function resizeCanvas() {
  const cont = document.querySelector('.canvas-container');
  const pad  = 32;
  const s    = Math.min((cont.clientWidth - pad) / CW, (cont.clientHeight - pad) / CH);
  canvas.width  = CW;
  canvas.height = CH;
  canvas.style.width  = Math.round(CW * s) + 'px';
  canvas.style.height = Math.round(CH * s) + 'px';
}

function startLevel() {
  const pool = LEVELS[state.diff];
  state.levelIdx = state.levelIdx % pool.length;
  state.level     = JSON.parse(JSON.stringify(pool[state.levelIdx]));
  state.connected = 0;
  state.errors    = 0;
  state.active    = true;
  resizeCanvas();
  updateUI();
  show('game');
  loop();
}

function updateUI() {
  const names = {facil:'Fácil', medio:'Medio', dificil:'Difícil'};
  const lv = state.level;
  document.getElementById('level-name').textContent =
    `${names[state.diff]} — ${lv.emoji} ${lv.name}`;
  document.querySelectorAll('.sidebar-btn').forEach(b =>
    b.classList.toggle('active', b.dataset.diff === state.diff));
  updateProgress();
  updateStars();
}

function updateProgress() {
  const total = state.level.points.length - 1;
  const pct   = (state.connected / total) * 100;
  document.getElementById('progress-fill').style.width = pct + '%';
  document.getElementById('progress-text').textContent =
    `Progreso: ${state.connected} de ${total} puntos`;
}

function updateStars() {
  const total    = state.level.points.length - 1;
  const threshold = Math.ceil(total * 0.25);
  const earned   = state.errors === 0 ? 3 : state.errors <= threshold ? 2 : 1;
  document.querySelectorAll('#stars-display .star').forEach((s, i) =>
    s.classList.toggle('filled', i < earned));
}

// ── Render ─────────────────────────────────────────────────────
function render() {
  if (!state.level) return;
  ctx.clearRect(0, 0, CW, CH);
  const pts  = state.level.points;
  const conn = state.connected;

  // Connected lines
  if (conn > 0) {
    ctx.beginPath();
    ctx.strokeStyle = '#3B82F6';
    ctx.lineWidth   = 5;
    ctx.lineCap = ctx.lineJoin = 'round';
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i <= conn; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.stroke();
  }

  // Dots
  pts.forEach((pt, i) => {
    if (i === pts.length - 1 && conn < pts.length - 1) {
      const dx = Math.abs(pt.x - pts[0].x), dy = Math.abs(pt.y - pts[0].y);
      if (dx < 5 && dy < 5) return; // closing point hidden until near complete
    }
    drawDot(pt, i < conn, i === conn);
  });
}

function drawDot(pt, done, next) {
  const r = next ? DOT_R + 5 : DOT_R;
  const pulse = next ? Math.sin(pulsePhase) * 6 : 0;

  // Glow ring for next dot
  if (next) {
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, r + 10 + pulse, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(139,80,0,${0.12 + 0.08 * Math.sin(pulsePhase)})`;
    ctx.fill();
  }

  // Fill
  ctx.beginPath();
  ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
  ctx.fillStyle = done ? '#006E1C' : next ? '#8B5000' : '#E7E2D9';
  ctx.fill();

  // Border
  ctx.beginPath();
  ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
  ctx.strokeStyle = done ? '#004D10' : next ? '#5C3300' : '#DBC3A1';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Number
  ctx.fillStyle = (done || next) ? '#FFFFFF' : '#55442A';
  ctx.font      = `bold ${next ? 16 : 14}px 'Plus Jakarta Sans', sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(pt.n, pt.x, pt.y);
}

// ── Game Loop ──────────────────────────────────────────────────
function loop() {
  if (!state.active) return;
  pulsePhase += 0.06;
  render();
  rafId = requestAnimationFrame(loop);
}

function stopLoop() {
  state.active = false;
  if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
}

// ── Input ──────────────────────────────────────────────────────
canvas.addEventListener('pointerdown', e => {
  if (!state.active) return;
  e.preventDefault();
  sounds.init();
  const rect = canvas.getBoundingClientRect();
  const sx = CW / rect.width, sy = CH / rect.height;
  const x = (e.clientX - rect.left) * sx;
  const y = (e.clientY - rect.top)  * sy;
  handleTap(x, y);
}, {passive: false});

function handleTap(x, y) {
  const pts  = state.level.points;
  const next = pts[state.connected];
  if (!next) return;

  const dist = Math.hypot(x - next.x, y - next.y);

  if (dist <= SNAP) {
    // ✅ Correct
    state.connected++;
    sounds.correct();
    updateProgress();
    updateStars();
    flashDot(next, '#DCFCE7', 6);
    if (state.connected >= pts.length - 1) {
      stopLoop();
      render();
      setTimeout(showCelebration, 500);
    }
  } else {
    // Check if tapped a wrong dot
    const tappedWrong = pts.some((p, i) => i !== state.connected && Math.hypot(x - p.x, y - p.y) <= DOT_R + 12);
    if (tappedWrong) {
      state.errors++;
      sounds.wrong();
      updateStars();
      flashDot(next, '#FEE2E2', 8);
      canvas.classList.add('shake');
      setTimeout(() => canvas.classList.remove('shake'), 400);
    }
  }
}

function flashDot(pt, color, frames) {
  let f = 0;
  function draw() {
    render();
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, DOT_R + 10, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    if (++f < frames) requestAnimationFrame(draw);
  }
  draw();
}

// ── Erase / Hint ───────────────────────────────────────────────
document.getElementById('btn-erase').addEventListener('click', () => {
  if (state.connected > 0) { state.connected--; updateProgress(); }
});

document.getElementById('btn-hint').addEventListener('click', () => {
  if (!state.active) return;
  sounds.hint();
  const pt = state.level.points[state.connected];
  if (!pt) return;
  render();
  ctx.beginPath();
  ctx.arc(pt.x, pt.y, DOT_R + 18, 0, Math.PI * 2);
  ctx.strokeStyle = '#FFB300';
  ctx.lineWidth = 5;
  ctx.setLineDash([10, 5]);
  ctx.stroke();
  ctx.setLineDash([]);
});

// ── Sidebar difficulty ─────────────────────────────────────────
document.querySelectorAll('.sidebar-btn').forEach(b => {
  b.addEventListener('click', () => {
    stopLoop();
    state.diff     = b.dataset.diff;
    state.levelIdx = 0;
    state.active   = true;
    startLevel();
  });
});

// ── Level select screen ────────────────────────────────────────
document.querySelectorAll('.diff-card').forEach(c => {
  c.addEventListener('click', () => {
    sounds.init();
    stopLoop();
    state.diff     = c.dataset.diff;
    state.levelIdx = 0;
    state.active   = true;
    startLevel();
  });
});

// ── Celebration ─────────────────────────────────────────────────
function showCelebration() {
  sounds.complete();

  const total  = state.level.points.length - 1;
  const thr    = Math.ceil(total * 0.25);
  const earned = state.errors === 0 ? 3 : state.errors <= thr ? 2 : 1;

  document.getElementById('celebration-score').textContent =
    `¡Conectaste ${total}/${total} puntos!`;

  const stars = document.querySelectorAll('.star-big');
  stars.forEach(s => { s.classList.remove('earned'); s.style.animationDelay = ''; });
  for (let i = 0; i < earned; i++) {
    setTimeout(() => stars[i].classList.add('earned'), i * 220 + 200);
  }

  drawMiniPreview();
  startConfetti();
  show('celebration');
}

function drawMiniPreview() {
  const cont = document.getElementById('completion-preview');
  cont.innerHTML = '';
  const mc = document.createElement('canvas');
  mc.width = 180; mc.height = 135;
  cont.appendChild(mc);
  const mctx = mc.getContext('2d');
  const pts   = state.level.points;
  const s     = Math.min(160 / CW, 115 / CH);
  const ox = (180 - CW * s) / 2, oy = (135 - CH * s) / 2;
  mctx.strokeStyle = '#3B82F6'; mctx.lineWidth = 2;
  mctx.lineCap = mctx.lineJoin = 'round';
  mctx.beginPath();
  mctx.moveTo(pts[0].x * s + ox, pts[0].y * s + oy);
  pts.forEach(p => mctx.lineTo(p.x * s + ox, p.y * s + oy));
  mctx.stroke();
}

// ── Confetti ───────────────────────────────────────────────────
let confettiParts = [], confettiRaf = null;
function startConfetti() {
  const cc = document.getElementById('confettiCanvas');
  cc.width  = window.innerWidth;
  cc.height = window.innerHeight;
  const cctx = cc.getContext('2d');
  const colors = ['#FFD700','#FF4B6E','#4A90D9','#9B5DE5','#00B4D8','#4CAF50','#FF8C42'];
  confettiParts = Array.from({length:130}, () => ({
    x: Math.random() * cc.width, y: -20,
    w: 7 + Math.random() * 10, h: 5 + Math.random() * 8,
    color: colors[~~(Math.random() * colors.length)],
    vx: (Math.random() - 0.5) * 4, vy: 2 + Math.random() * 4,
    rot: Math.random() * 360, rv: (Math.random() - 0.5) * 8,
    circle: Math.random() > 0.6,
  }));
  if (confettiRaf) cancelAnimationFrame(confettiRaf);
  function draw() {
    cctx.clearRect(0, 0, cc.width, cc.height);
    confettiParts.forEach(p => {
      p.x += p.vx; p.y += p.vy; p.rot += p.rv;
      cctx.save();
      cctx.translate(p.x, p.y);
      cctx.rotate(p.rot * Math.PI / 180);
      cctx.fillStyle = p.color;
      if (p.circle) { cctx.beginPath(); cctx.arc(0, 0, p.w/2, 0, Math.PI*2); cctx.fill(); }
      else cctx.fillRect(-p.w/2, -p.h/2, p.w, p.h);
      cctx.restore();
    });
    confettiParts = confettiParts.filter(p => p.y < cc.height + 40);
    if (confettiParts.length) confettiRaf = requestAnimationFrame(draw);
    else cctx.clearRect(0, 0, cc.width, cc.height);
  }
  confettiRaf = requestAnimationFrame(draw);
}

// ── Next / Replay ──────────────────────────────────────────────
document.getElementById('btn-next').addEventListener('click', () => {
  if (confettiRaf) { cancelAnimationFrame(confettiRaf); confettiRaf = null; }
  state.levelIdx++;
  state.active = true;
  startLevel();
});

document.getElementById('btn-replay').addEventListener('click', () => {
  if (confettiRaf) { cancelAnimationFrame(confettiRaf); confettiRaf = null; }
  state.active = true;
  startLevel();
});

document.getElementById('btn-menu').addEventListener('click', () => {
  stopLoop();
  if (confettiRaf) { cancelAnimationFrame(confettiRaf); confettiRaf = null; }
  show('select');
});

// ── Resize ─────────────────────────────────────────────────────
window.addEventListener('resize', () => { resizeCanvas(); });

// ── Boot ───────────────────────────────────────────────────────
show('select');
