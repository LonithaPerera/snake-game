const canvas = document.getElementById('gameCanvas');
const ctx    = canvas.getContext('2d');

const COLS = 20, ROWS = 20, CELL = canvas.width / COLS;

const PAL = {
  bg: '#0d0d1a', grid: '#111122',
  snakeHead: '#2ed573', snakeBody: '#1db954', snakeDark: '#17a349',
  food: '#ff4757', foodGlow: 'rgba(255,71,87,0.3)',
  bonus: '#ffd700', bonusGlow: 'rgba(255,215,0,0.3)',
};

// Power-up type config
const PU_CFG = {
  slow:       { color: '#74b9ff', glow: 'rgba(116,185,255,0.3)', label: '🔵 Slow',       symbol: '❄️' },
  shield:     { color: '#00cec9', glow: 'rgba(0,206,201,0.3)',   label: '🛡️ Shield',     symbol: '🛡️' },
  multiplier: { color: '#fdcb6e', glow: 'rgba(253,203,110,0.3)', label: '⚡ 2× Points',  symbol: '⚡' },
};

// ── State ─────────────────────────────────────────────────────
let snake, dir, nextDir, food, bonusFood, bonusTimer, score, level;
let gameLoop = null, isPaused = false, foodPulse = 0;
let wrapMode = false;

// Power-ups
let spawnedPU = null;       // { x, y, type, timer }
let activePU  = {};         // { slow: ticks, shield: bool, multiplier: ticks }

// ── Leaderboard ───────────────────────────────────────────────
function getBoard()    { return JSON.parse(localStorage.getItem('snakeBoard5') || '[]'); }
function saveBoard(b)  { localStorage.setItem('snakeBoard5', JSON.stringify(b)); }

function isTopScore(s) {
  const b = getBoard();
  return b.length < 5 || s > (b[b.length - 1]?.score ?? 0);
}

function addScore(initials, s) {
  let b = getBoard();
  b.push({ initials: initials.toUpperCase().slice(0,3).padEnd(3,'·'), score: s });
  b.sort((a,b) => b.score - a.score);
  b = b.slice(0, 5);
  saveBoard(b);
  renderBoard();
}

function renderBoard() {
  const list = document.getElementById('leaderboardList');
  const b    = getBoard();
  list.innerHTML = b.length
    ? b.map((e, i) => `<li class="lb-entry"><span class="lb-rank">${i+1}</span><span class="lb-initials">${e.initials}</span><span class="lb-score">${e.score.toLocaleString()}</span></li>`).join('')
    : '<li class="lb-entry" style="color:#333">No scores yet</li>';
}

// ── Init ──────────────────────────────────────────────────────
function initGame() {
  snake   = [{ x:10,y:10 },{ x:9,y:10 },{ x:8,y:10 }];
  dir     = { x:1,y:0 };
  nextDir = { x:1,y:0 };
  score   = 0; level = 1;
  bonusFood = null; bonusTimer = 0; foodPulse = 0;
  spawnedPU = null; activePU = { slow:0, shield:false, multiplier:0 };
  food = spawnFood();
  updateHUD();
  clearPUHud();
}

function spawnFood(exclude = []) {
  const occ = new Set([...snake, ...exclude].map(p => `${p.x},${p.y}`));
  let pos;
  do { pos = { x: Math.floor(Math.random()*COLS), y: Math.floor(Math.random()*ROWS) }; }
  while (occ.has(`${pos.x},${pos.y}`));
  return pos;
}

function getSpeed() { return Math.max(60, 160 - (level-1)*15) * (activePU.slow > 0 ? 2 : 1); }

// ── Tick ──────────────────────────────────────────────────────
function tick() {
  if (isPaused) return;

  dir = { ...nextDir };
  let head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };

  if (wrapMode) {
    head.x = ((head.x % COLS) + COLS) % COLS;
    head.y = ((head.y % ROWS) + ROWS) % ROWS;
  } else {
    if (head.x < 0 || head.x >= COLS || head.y < 0 || head.y >= ROWS) {
      if (activePU.shield) { activePU.shield = false; updatePUHud(); return; }
      return endGame();
    }
  }

  if (snake.some(s => s.x === head.x && s.y === head.y)) {
    if (activePU.shield) { activePU.shield = false; updatePUHud(); return; }
    return endGame();
  }

  snake.unshift(head);
  let grew = false;
  const pts = level * 10 * (activePU.multiplier > 0 ? 2 : 1);

  // Eat food
  if (head.x === food.x && head.y === food.y) {
    score += pts; grew = true;
    food = spawnFood(bonusFood ? [bonusFood] : []);
    const newLevel = Math.floor(score / 50) + 1;
    if (newLevel > level) { level = newLevel; restartLoop(); }

    // Chance to spawn bonus food
    if (!bonusFood && Math.random() < 0.25) { bonusFood = spawnFood([food]); bonusTimer = 80; }

    // Chance to spawn power-up
    if (!spawnedPU && Math.random() < 0.2) {
      const type = ['slow','shield','multiplier'][Math.floor(Math.random()*3)];
      spawnedPU = { ...spawnFood([food, bonusFood ?? food]), type, timer: 100 };
    }
  }

  // Eat bonus food
  if (bonusFood && head.x === bonusFood.x && head.y === bonusFood.y) {
    score += pts * 3; grew = true; bonusFood = null; bonusTimer = 0;
  }

  // Eat power-up
  if (spawnedPU && head.x === spawnedPU.x && head.y === spawnedPU.y) {
    applyPU(spawnedPU.type); spawnedPU = null; grew = true;
  }

  if (!grew) snake.pop();

  // Tick power-up timers
  if (activePU.slow > 0)       { activePU.slow--;       if (activePU.slow === 0)       { restartLoop(); updatePUHud(); } }
  if (activePU.multiplier > 0) { activePU.multiplier--;  if (activePU.multiplier === 0) updatePUHud(); }
  if (bonusFood && --bonusTimer <= 0) bonusFood = null;
  if (spawnedPU && --spawnedPU.timer <= 0) spawnedPU = null;

  foodPulse = (foodPulse + 0.12) % (Math.PI * 2);
  updateHUD();
  draw();
}

function restartLoop() { clearInterval(gameLoop); gameLoop = setInterval(tick, getSpeed()); }

function applyPU(type) {
  if (type === 'slow')       activePU.slow       = 60;
  if (type === 'shield')     activePU.shield     = true;
  if (type === 'multiplier') activePU.multiplier = 80;
  updatePUHud();
}

function updateHUD() {
  document.getElementById('score').textContent = score;
  document.getElementById('best').textContent  = Math.max(score, getBoard()[0]?.score ?? 0);
  document.getElementById('level').textContent = level;
}

// ── Power-up HUD ──────────────────────────────────────────────
function clearPUHud() { document.getElementById('powerupHud').innerHTML = ''; }

function updatePUHud() {
  const hud = document.getElementById('powerupHud');
  hud.innerHTML = '';
  if (activePU.slow > 0) {
    const d = document.createElement('div');
    d.className = 'pu-indicator';
    d.style.borderColor = PU_CFG.slow.color;
    d.textContent = `❄️ ${Math.ceil(activePU.slow / 10)}s`;
    hud.appendChild(d);
  }
  if (activePU.shield) {
    const d = document.createElement('div');
    d.className = 'pu-indicator';
    d.style.borderColor = PU_CFG.shield.color;
    d.textContent = '🛡️ Shield';
    hud.appendChild(d);
  }
  if (activePU.multiplier > 0) {
    const d = document.createElement('div');
    d.className = 'pu-indicator';
    d.style.borderColor = PU_CFG.multiplier.color;
    d.textContent = `⚡ 2× ${Math.ceil(activePU.multiplier / 8)}s`;
    hud.appendChild(d);
  }
}

// ── Drawing ───────────────────────────────────────────────────
function draw() {
  ctx.fillStyle = PAL.bg;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = PAL.grid;
  for (let x = 0; x < COLS; x++)
    for (let y = 0; y < ROWS; y++)
      ctx.fillRect(x*CELL + CELL/2 - 1, y*CELL + CELL/2 - 1, 2, 2);

  // Snake
  snake.forEach((seg, i) => {
    const isHead = i === 0;
    const t = i / snake.length;
    ctx.fillStyle = isHead ? PAL.snakeHead : lerpColor(PAL.snakeBody, PAL.snakeDark, t);
    const pad = isHead ? 1 : 2;
    roundRect(ctx, seg.x*CELL+pad, seg.y*CELL+pad, CELL-pad*2, CELL-pad*2, isHead ? 6 : 4);
    ctx.fill();

    // Shield glow on head
    if (isHead && activePU.shield) {
      ctx.strokeStyle = PU_CFG.shield.color;
      ctx.lineWidth = 2;
      roundRect(ctx, seg.x*CELL+1, seg.y*CELL+1, CELL-2, CELL-2, 6);
      ctx.stroke();
    }

    if (isHead) {
      ctx.fillStyle = '#0d0d1a';
      const ex = dir.y !== 0 ? [5,13] : (dir.x > 0 ? [13,13] : [5,5]);
      const ey = dir.x !== 0 ? [5,13] : (dir.y > 0 ? [13,13] : [5,5]);
      ctx.beginPath();
      ctx.arc(seg.x*CELL+ex[0], seg.y*CELL+ey[0], 2.5, 0, Math.PI*2);
      ctx.arc(seg.x*CELL+ex[1], seg.y*CELL+ey[1], 2.5, 0, Math.PI*2);
      ctx.fill();
    }
  });

  const pulse = 1 + Math.sin(foodPulse) * 0.12;
  drawFood(food, PAL.food, PAL.foodGlow, pulse);
  if (bonusFood) { const blink = bonusTimer < 20 ? Math.sin(foodPulse*4) > 0 : true; if (blink) drawFood(bonusFood, PAL.bonus, PAL.bonusGlow, pulse); }

  // Power-up on grid
  if (spawnedPU) {
    const cfg = PU_CFG[spawnedPU.type];
    drawFood(spawnedPU, cfg.color, cfg.glow, pulse * (spawnedPU.timer < 20 ? (Math.sin(foodPulse*5)>0?1:0.3) : 1));
    ctx.fillStyle = '#fff';
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(spawnedPU.type === 'slow' ? '❄' : spawnedPU.type === 'shield' ? '◈' : '⚡',
      spawnedPU.x*CELL+CELL/2, spawnedPU.y*CELL+CELL/2+4);
  }
}

function drawFood(pos, color, glow, pulse) {
  const cx = pos.x*CELL+CELL/2, cy = pos.y*CELL+CELL/2, r = (CELL/2-3)*pulse;
  const g = ctx.createRadialGradient(cx,cy,0,cx,cy,r*1.8);
  g.addColorStop(0, glow); g.addColorStop(1,'transparent');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx,cy,r*1.8,0,Math.PI*2); ctx.fill();
  ctx.fillStyle = color; ctx.beginPath(); ctx.arc(cx,cy,r,0,Math.PI*2); ctx.fill();
}

function roundRect(ctx,x,y,w,h,r) {
  ctx.beginPath();
  ctx.moveTo(x+r,y); ctx.lineTo(x+w-r,y); ctx.quadraticCurveTo(x+w,y,x+w,y+r);
  ctx.lineTo(x+w,y+h-r); ctx.quadraticCurveTo(x+w,y+h,x+w-r,y+h);
  ctx.lineTo(x+r,y+h); ctx.quadraticCurveTo(x,y+h,x,y+h-r);
  ctx.lineTo(x,y+r); ctx.quadraticCurveTo(x,y,x+r,y); ctx.closePath();
}

function lerpColor(a, b, t) {
  const ah=parseInt(a.slice(1),16), bh=parseInt(b.slice(1),16);
  const ar=(ah>>16)&0xff,ag=(ah>>8)&0xff,ab=ah&0xff;
  const br=(bh>>16)&0xff,bg=(bh>>8)&0xff,bb=bh&0xff;
  const rr=Math.round(ar+(br-ar)*t), rg=Math.round(ag+(bg-ag)*t), rb=Math.round(ab+(bb-ab)*t);
  return `#${((rr<<16)|(rg<<8)|rb).toString(16).padStart(6,'0')}`;
}

// ── End game ──────────────────────────────────────────────────
function endGame() {
  clearInterval(gameLoop); gameLoop = null;

  document.getElementById('finalScore').textContent = score;
  const initSec = document.getElementById('initialsSection');
  const restartBtn = document.getElementById('restartBtn');

  if (isTopScore(score) && score > 0) {
    initSec.classList.remove('hidden');
    restartBtn.classList.add('hidden');
    document.getElementById('initialsInput').value = '';
    document.getElementById('initialsInput').focus();
  } else {
    initSec.classList.add('hidden');
    restartBtn.classList.remove('hidden');
  }

  document.getElementById('best').textContent = Math.max(score, getBoard()[0]?.score ?? 0);
  document.getElementById('gameOverScreen').classList.remove('hidden');
}

// ── Controls ──────────────────────────────────────────────────
const KEY_MAP = {
  ArrowUp:{x:0,y:-1}, w:{x:0,y:-1}, W:{x:0,y:-1},
  ArrowDown:{x:0,y:1}, s:{x:0,y:1}, S:{x:0,y:1},
  ArrowLeft:{x:-1,y:0}, a:{x:-1,y:0}, A:{x:-1,y:0},
  ArrowRight:{x:1,y:0}, d:{x:1,y:0}, D:{x:1,y:0},
};

document.addEventListener('keydown', e => {
  if (KEY_MAP[e.key]) {
    const nd = KEY_MAP[e.key];
    if (nd.x !== -dir.x || nd.y !== -dir.y) nextDir = nd;
    e.preventDefault();
  }
  if ((e.key==='p'||e.key==='P') && gameLoop !== null) { isPaused = !isPaused; if (!isPaused) draw(); }
});

// D-pad
document.querySelectorAll('.dpad-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const d = btn.dataset.dir;
    if (d === 'pause') { if (gameLoop !== null) { isPaused = !isPaused; if (!isPaused) draw(); } return; }
    const map = { up:{x:0,y:-1}, down:{x:0,y:1}, left:{x:-1,y:0}, right:{x:1,y:0} };
    const nd = map[d];
    if (nd.x !== -dir.x || nd.y !== -dir.y) nextDir = nd;
  });
});

// Touch swipe
let tx = 0, ty = 0;
canvas.addEventListener('touchstart', e => { tx = e.touches[0].clientX; ty = e.touches[0].clientY; e.preventDefault(); }, { passive:false });
canvas.addEventListener('touchend', e => {
  const dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) return;
  let nd;
  if (Math.abs(dx) > Math.abs(dy)) nd = dx > 0 ? {x:1,y:0} : {x:-1,y:0};
  else                              nd = dy > 0 ? {x:0,y:1} : {x:0,y:-1};
  if (nd.x !== -dir.x || nd.y !== -dir.y) nextDir = nd;
  e.preventDefault();
}, { passive:false });

// Wrap toggle
document.getElementById('wrapToggle').addEventListener('change', e => { wrapMode = e.target.checked; });

// Save score
document.getElementById('saveScoreBtn').addEventListener('click', () => {
  const initials = document.getElementById('initialsInput').value.trim() || '???';
  addScore(initials, score);
  document.getElementById('initialsSection').classList.add('hidden');
  document.getElementById('restartBtn').classList.remove('hidden');
});

document.getElementById('initialsInput').addEventListener('keydown', e => {
  if (e.key === 'Enter') document.getElementById('saveScoreBtn').click();
});

function startGame() {
  document.getElementById('startScreen').classList.add('hidden');
  document.getElementById('gameOverScreen').classList.add('hidden');
  initGame(); draw();
  gameLoop = setInterval(tick, getSpeed());
}

document.getElementById('startBtn').addEventListener('click', startGame);
document.getElementById('restartBtn').addEventListener('click', startGame);

// ── Init ──────────────────────────────────────────────────────
renderBoard();
initGame();
draw();
