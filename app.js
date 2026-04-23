const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('score');
const livesEl = document.getElementById('lives');
const resetBtn = document.getElementById('resetBtn');
const launchBtn = document.getElementById('launchBtn');
const dirButtons = document.querySelectorAll('[data-dir]');

const W = canvas.width;
const H = canvas.height;

const state = {
  score: 0,
  lives: 3,
  running: false,
  dragActive: false,
  lastPointerX: W / 2,
};

const paddle = {
  w: 96,
  h: 16,
  x: (W - 96) / 2,
  y: H - 44,
  targetX: (W - 96) / 2,
  speed: 10,
};

const ball = {
  x: W / 2,
  y: H - 60,
  r: 8,
  vx: 0,
  vy: 0,
};

const bricks = [];
const cols = 8;
const rows = 7;
const gap = 8;
const topOffset = 80;
const sidePad = 18;
const brickH = 24;
const brickW = Math.floor((W - sidePad * 2 - gap * (cols - 1)) / cols);

const colors = ['#ff6b6b', '#ff9f43', '#ffd93d', '#6bff95', '#5cc8ff', '#8b7cff'];

function buildBricks() {
  bricks.length = 0;
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      bricks.push({
        x: sidePad + col * (brickW + gap),
        y: topOffset + row * (brickH + gap),
        w: brickW,
        h: brickH,
        alive: true,
        color: colors[row % colors.length],
      });
    }
  }
}

function resetRound() {
  paddle.x = (W - paddle.w) / 2;
  paddle.targetX = paddle.x;
  ball.x = W / 2;
  ball.y = paddle.y - ball.r - 1;
  ball.vx = 0;
  ball.vy = 0;
  state.running = false;
}

function resetGame() {
  state.score = 0;
  state.lives = 3;
  buildBricks();
  updateHud();
  resetRound();
}

function updateHud() {
  scoreEl.textContent = state.score;
  livesEl.textContent = state.lives;
}

function launchBall() {
  if (state.running) return;
  state.running = true;
  const angle = (-Math.PI / 2) + (Math.random() * 0.7 - 0.35);
  const speed = 6.0;
  ball.vx = Math.cos(angle) * speed;
  ball.vy = Math.sin(angle) * speed;
  if (Math.abs(ball.vx) < 1.5) ball.vx = ball.vx < 0 ? -1.5 : 1.5;
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function drawBackground() {
  ctx.fillStyle = '#04101c';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(255,255,255,0.04)';
  for (let y = 0; y < H; y += 28) ctx.fillRect(0, y, W, 1);
}

function drawBricks() {
  bricks.forEach((b) => {
    if (!b.alive) return;
    ctx.fillStyle = b.color;
    ctx.fillRect(b.x, b.y, b.w, b.h);
    ctx.strokeStyle = 'rgba(255,255,255,.18)';
    ctx.strokeRect(b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1);
  });
}

function drawPaddle() {
  const grad = ctx.createLinearGradient(paddle.x, 0, paddle.x + paddle.w, 0);
  grad.addColorStop(0, '#6fe7ff');
  grad.addColorStop(1, '#5f7cff');
  ctx.fillStyle = grad;
  ctx.fillRect(paddle.x, paddle.y, paddle.w, paddle.h);
  ctx.strokeStyle = 'rgba(255,255,255,.35)';
  ctx.strokeRect(paddle.x + 0.5, paddle.y + 0.5, paddle.w - 1, paddle.h - 1);
}

function drawBall() {
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
  ctx.fillStyle = '#f8ff92';
  ctx.fill();
}

function hitBrick(brick) {
  brick.alive = false;
  state.score += 10;
  updateHud();
  ball.vy = -ball.vy;
}

function update() {
  paddle.targetX = clamp(paddle.targetX, 0, W - paddle.w);
  const delta = paddle.targetX - paddle.x;
  paddle.x += Math.abs(delta) < paddle.speed ? delta : Math.sign(delta) * paddle.speed;

  if (!state.running) {
    ball.x = paddle.x + paddle.w / 2;
    ball.y = paddle.y - ball.r - 1;
    return;
  }

  ball.x += ball.vx;
  ball.y += ball.vy;

  if (ball.x - ball.r <= 0) {
    ball.x = ball.r;
    ball.vx = -ball.vx;
  }
  if (ball.x + ball.r >= W) {
    ball.x = W - ball.r;
    ball.vx = -ball.vx;
  }
  if (ball.y - ball.r <= 0) {
    ball.y = ball.r;
    ball.vy = -ball.vy;
  }

  if (ball.y - ball.r > H) {
    state.lives -= 1;
    updateHud();
    if (state.lives <= 0) {
      resetGame();
      return;
    }
    resetRound();
    return;
  }

  if (
    ball.y + ball.r >= paddle.y &&
    ball.y - ball.r <= paddle.y + paddle.h &&
    ball.x >= paddle.x &&
    ball.x <= paddle.x + paddle.w &&
    ball.vy > 0
  ) {
    const offset = (ball.x - (paddle.x + paddle.w / 2)) / (paddle.w / 2);
    ball.vx = offset * 6.2;
    ball.vy = -Math.abs(ball.vy);
    ball.y = paddle.y - ball.r - 1;
  }

  for (const brick of bricks) {
    if (!brick.alive) continue;
    if (
      ball.x + ball.r >= brick.x &&
      ball.x - ball.r <= brick.x + brick.w &&
      ball.y + ball.r >= brick.y &&
      ball.y - ball.r <= brick.y + brick.h
    ) {
      hitBrick(brick);
      break;
    }
  }

  if (bricks.every((b) => !b.alive)) {
    resetGame();
  }
}

function render() {
  drawBackground();
  drawBricks();
  drawPaddle();
  drawBall();
}

function loop() {
  update();
  render();
  requestAnimationFrame(loop);
}

function pointerToPaddle(event) {
  const rect = canvas.getBoundingClientRect();
  const x = (event.clientX - rect.left) * (canvas.width / rect.width);
  paddle.targetX = x - paddle.w / 2;
  state.lastPointerX = x;
}

canvas.addEventListener('pointerdown', (event) => {
  state.dragActive = true;
  canvas.setPointerCapture(event.pointerId);
  pointerToPaddle(event);
  if (!state.running) launchBall();
});
canvas.addEventListener('pointermove', (event) => {
  if (!state.dragActive) return;
  pointerToPaddle(event);
});
canvas.addEventListener('pointerup', (event) => {
  state.dragActive = false;
  canvas.releasePointerCapture(event.pointerId);
});
canvas.addEventListener('pointercancel', () => {
  state.dragActive = false;
});

dirButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    const dir = Number(btn.dataset.dir);
    paddle.targetX += dir * 60;
  });
});

resetBtn.addEventListener('click', resetGame);
launchBtn.addEventListener('click', launchBall);
canvas.addEventListener('click', () => {
  if (!state.running) launchBall();
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'ArrowLeft') paddle.targetX -= 34;
  if (event.key === 'ArrowRight') paddle.targetX += 34;
  if (event.key === ' ' || event.key === 'Enter') launchBall();
});

resetGame();
loop();
