// ============================================================
//  game.js — تحدي المصيدة — Game Logic (Shared Screen Mode)
//
//  FLOW PER ROUND:
//   1. startRound() → screen-briefing
//      - Victim bar shown (victim closes eyes)
//      - Question shown to all
//      - Truth-teller name shown; tap to reveal correct answer
//      - Liars listed; they know they must bluff
//      - "Open eyes" button → screen-showdown
//   2. screen-showdown → players speak aloud → victim picks
//   3. screen-result → screen-scoreboard → next round
// ============================================================

// -------- State --------
const State = {
  players: [],   // { name, score }
  round: 0,
  victimIdx: null,
  truthIdx: null,
  liarsIdx: [],
  currentQ: null,
  usedQs: new Set(),
  victimRotationIdx: 0,   // cycles through players in order
  questionIdx: 0,         // sequential question pointer
  ROUNDS_TO_WIN: 7,
};

// -------- Utilities --------
const rand = arr => arr[Math.floor(Math.random() * arr.length)];
const shuffle = arr => [...arr].sort(() => Math.random() - 0.5);
const $ = id => document.getElementById(id);

function pickQuestion() {
  // Use questions in order — wraps around if all used
  if (State.questionIdx >= QUESTIONS.length) State.questionIdx = 0;
  const q = QUESTIONS[State.questionIdx];
  State.questionIdx++;
  return q;
}

// -------- Screen Manager --------
function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  const el = $(id);
  if (el) el.classList.add('active');
  window.scrollTo(0, 0);
}

// -------- Scoreboard --------
function getRankEmoji(i) { return ['🥇', '🥈', '🥉'][i] ?? `${i + 1}.`; }

function renderScoreboard(containerId) {
  const sorted = [...State.players].sort((a, b) => b.score - a.score);
  $(containerId).innerHTML = sorted.map((p, i) => {
    const cls = ['top1', 'top2', 'top3'][i] ?? '';
    return `<div class="score-row ${cls}" style="animation-delay:${i * 0.06}s">
      <span class="score-rank">${getRankEmoji(i)}</span>
      <span class="score-name">${p.name}</span>
      <span class="score-pts">${p.score} نقطة</span>
    </div>`;
  }).join('');
}

// ======================================================
//  SCREEN: HOME -> TRAP GAME
// ======================================================
$('btn-play-trap').addEventListener('click', () => {
  State.players = [];
  State.round = 0;
  State.victimRotationIdx = 0;
  State.questionIdx = 0;  // restart from first question
  State.usedQs.clear();
  renderPlayerList();
  showScreen('screen-setup');
});

$('rules-toggle').addEventListener('click', () => {
  $('rules-box').classList.toggle('hidden');
});

// ======================================================
//  SCREEN: SETUP — Player Management
// ======================================================
function renderPlayerList() {
  $('players-list').innerHTML = State.players.map((p, i) => `
    <div class="player-tag">
      <span class="tag-name">👤 ${p.name}</span>
      <button class="tag-remove" onclick="removePlayer(${i})">✕</button>
    </div>`).join('');
}

window.removePlayer = i => {
  State.players.splice(i, 1);
  renderPlayerList();
};

function addPlayer() {
  const input = $('player-name-input');
  const name = input.value.trim();
  if (!name || State.players.find(p => p.name === name)) { input.value = ''; return; }
  State.players.push({ name, score: 0 });
  input.value = '';
  renderPlayerList();
  $('setup-error').classList.add('hidden');
}

$('btn-add-player').addEventListener('click', addPlayer);
$('player-name-input').addEventListener('keydown', e => { if (e.key === 'Enter') addPlayer(); });

$('btn-confirm-players').addEventListener('click', () => {
  if (State.players.length < 3) {
    $('setup-error').classList.remove('hidden');
    return;
  }
  startRound();
});

// ======================================================
//  ROUND START → BRIEFING SCREEN
// ======================================================
function startRound() {
  State.round++;

  // Pick question
  State.currentQ = pickQuestion();

  // Victim rotates sequentially through all players
  State.victimIdx = State.victimRotationIdx % State.players.length;
  State.victimRotationIdx++;

  // Truth and liars picked randomly from remaining players
  const remaining = [...Array(State.players.length).keys()].filter(i => i !== State.victimIdx);
  const shuffledRem = shuffle(remaining);
  State.truthIdx = shuffledRem[0];
  State.liarsIdx = shuffledRem.slice(1);

  // Step 1: show victim name → they close eyes → everyone else reads briefing
  const victim = State.players[State.victimIdx];
  $('victim-pass-name').textContent = victim.name;
  $('victim-pass-round').textContent = State.round;
  showScreen('screen-victim-pass');
}

function buildBriefingScreen() {
  const victim = State.players[State.victimIdx];
  const truth = State.players[State.truthIdx];
  const liars = State.liarsIdx.map(i => State.players[i]);

  // Victim bar
  $('briefing-victim-name').textContent = victim.name;
  $('briefing-victim-name2').textContent = victim.name;

  // Round label
  $('briefing-round-num').textContent = State.round;

  // Question
  $('briefing-question-text').textContent = State.currentQ.q;

  // Truth-teller
  $('briefing-truth-name').textContent = truth.name;
  $('reveal-truth-name').textContent = truth.name;

  // Reset answer reveal state — always visible now
  $('answer-hidden').classList.add('hidden');
  $('answer-shown').classList.remove('hidden');
  $('briefing-answer-text').textContent = State.currentQ.a;
}

// Step 2: victim closed eyes → show briefing to everyone else
$('btn-victim-pass-ready').addEventListener('click', () => {
  buildBriefingScreen();
  showScreen('screen-briefing');
});

// Reveal answer button (tap to show, visible to all but only truth-teller should tap)
$('btn-reveal-answer').addEventListener('click', () => {
  $('answer-hidden').classList.add('hidden');
  $('answer-shown').classList.remove('hidden');
});

// "Open your eyes" → Showdown
$('btn-victim-open-eyes').addEventListener('click', () => {
  showShowdown();
});

// ======================================================
//  SHOWDOWN SCREEN
// ======================================================
function showShowdown() {
  const victim = State.players[State.victimIdx];
  $('showdown-victim-name').textContent = victim.name;
  $('showdown-question').textContent = State.currentQ.q;

  // Build one button per non-victim player
  $('decision-buttons').innerHTML = State.players
    .map((p, i) => i === State.victimIdx ? '' :
      `<button class="btn-decision" onclick="handleDecision(${i})">
        ${p.name} هو الصادق! 🎯
      </button>`)
    .join('');

  showScreen('screen-showdown');
}

// ======================================================
//  DECISION & SCORING
// ======================================================
window.handleDecision = function (chosenIdx) {
  const correct = chosenIdx === State.truthIdx;
  const victim = State.players[State.victimIdx];
  const truth = State.players[State.truthIdx];
  const chosen = State.players[chosenIdx];

  if (correct) {
    victim.score += 2;
    $('result-icon').textContent = '🎉';
    $('result-title').textContent = `أحسنت يا ${victim.name}!`;
    $('result-title').style.color = 'var(--green-lt)';
    $('result-desc').textContent = `اخترت الصادق! حصلت على نقطتين 🏆`;
    $('result-reveal').innerHTML = `
      <p style="color:var(--green-lt);margin-bottom:8px;">✅ ${truth.name} كان فعلاً الصادق!</p>
      <p style="color:var(--text-muted);font-size:0.9rem;">📖 الإجابة الصحيحة:</p>
      <p style="margin-top:6px;font-weight:600;line-height:1.6;">${State.currentQ.a}</p>`;
  } else {
    State.players.forEach((p, i) => { if (i !== State.victimIdx) p.score += 1; });
    $('result-icon').textContent = '😈';
    $('result-title').textContent = `وقعت في المصيدة!`;
    $('result-title').style.color = 'var(--rose-lt)';
    $('result-desc').textContent = `ظننت أن ${chosen.name} الصادق، لكنه كان هبّيدة! الباقون أخذوا نقطة لكل واحد 🎭`;
    $('result-reveal').innerHTML = `
      <p style="color:var(--text-muted);margin-bottom:8px;">✅ الصادق الحقيقي كان: <strong style="color:var(--green-lt)">${truth.name}</strong></p>
      <p style="color:var(--text-muted);font-size:0.9rem;">📖 الإجابة الصحيحة:</p>
      <p style="margin-top:6px;font-weight:600;line-height:1.6;">${State.currentQ.a}</p>`;
  }

  showScreen('screen-result');
};

// ======================================================
//  RESULT → SCOREBOARD
// ======================================================
$('btn-to-scoreboard').addEventListener('click', () => {
  const winners = State.players.filter(p => p.score >= State.ROUNDS_TO_WIN);
  if (winners.length > 0) { showWinnerScreen(winners); return; }

  $('round-label').textContent = `نتائج الجولة ${State.round}`;
  renderScoreboard('scoreboard-list');
  showScreen('screen-scoreboard');
});

$('btn-next-round').addEventListener('click', startRound);

// ======================================================
//  WINNER SCREEN
// ======================================================
function showWinnerScreen(winners) {
  $('winner-names').textContent = winners.map(w => w.name).join(' & ');
  renderScoreboard('final-scoreboard');
  launchConfetti();
  showScreen('screen-winner');
}

$('btn-new-game').addEventListener('click', () => {
  State.players = [];
  State.round = 0;
  State.usedQs.clear();
  $('players-list').innerHTML = '';
  showScreen('screen-setup');
});

// ======================================================
//  CONFETTI
// ======================================================
function launchConfetti() {
  const area = $('confetti-area');
  area.innerHTML = '';
  const colors = ['#f59e0b', '#7c3aed', '#0d9488', '#e11d48', '#10b981', '#a78bfa', '#fcd34d'];
  for (let i = 0; i < 130; i++) {
    const el = document.createElement('div');
    const size = 6 + Math.random() * 9;
    el.style.cssText = `
      position:absolute; width:${size}px; height:${size}px;
      background:${colors[Math.floor(Math.random() * colors.length)]};
      border-radius:${Math.random() > .5 ? '50%' : '3px'};
      left:${Math.random() * 100}%; top:-20px;
      animation: confettiFall ${2 + Math.random() * 3}s ease-in ${Math.random() * 2}s forwards;`;
    area.appendChild(el);
  }
}
const _cs = document.createElement('style');
_cs.textContent = `@keyframes confettiFall {
  0%   { transform: translateY(0) rotate(0deg); opacity:1; }
  100% { transform: translateY(110vh) rotate(720deg); opacity:0; }
}`;
document.head.appendChild(_cs);

// ======================================================
//  PARTICLES
// ======================================================
(function () {
  const canvas = $('particleCanvas');
  const ctx = canvas.getContext('2d');
  let W, H, pts = [];

  const resize = () => { W = canvas.width = innerWidth; H = canvas.height = innerHeight; };
  resize();
  window.addEventListener('resize', resize);

  const mkPt = () => ({
    x: Math.random() * W, y: Math.random() * H,
    r: 1 + Math.random() * 2,
    dx: (Math.random() - .5) * .4, dy: -.2 - Math.random() * .4,
    a: .1 + Math.random() * .35,
    c: Math.random() > .5 ? '124,58,237' : '13,148,136',
  });
  for (let i = 0; i < 80; i++) pts.push(mkPt());

  const draw = () => {
    ctx.clearRect(0, 0, W, H);
    pts.forEach(p => {
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${p.c},${p.a})`; ctx.fill();
      p.x += p.dx; p.y += p.dy;
      if (p.y < -10) Object.assign(p, mkPt(), { y: H + 10 });
    });
    requestAnimationFrame(draw);
  };
  draw();
})();

// ======================================================
//  INIT
// ======================================================
showScreen('screen-home');
