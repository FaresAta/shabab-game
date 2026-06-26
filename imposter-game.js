// ============================================================
//  imposter-game.js — مين الإمبوستر؟ — Game Logic
// ============================================================

const ImpState = {
  players: [],
  round: 0,
  imposterIdx: null,
  currentQPair: null,
  usedQs: new Set(),
  currentPlayerIdx: 0
};

// Utilities
const I$ = id => document.getElementById(id);

function showImpScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  const el = I$(id);
  if (el) el.classList.add('active');
  window.scrollTo(0, 0);
}

// ---------------------------
// 1. HOME TO SETUP
// ---------------------------
I$('btn-play-imposter').addEventListener('click', () => {
  ImpState.players = [];
  ImpState.round = 0;
  ImpState.usedQs.clear();
  renderImpPlayerList();
  showImpScreen('screen-imp-setup');
});

function renderImpPlayerList() {
  I$('imp-players-list').innerHTML = ImpState.players.map((p, i) => `
    <div class="player-tag">
      <span class="tag-name">👤 ${p.name}</span>
      <button class="tag-remove" onclick="removeImpPlayer(${i})">✕</button>
    </div>`).join('');
}

window.removeImpPlayer = i => {
  ImpState.players.splice(i, 1);
  renderImpPlayerList();
};

I$('imp-btn-add-player').addEventListener('click', () => {
  const input = I$('imp-player-name-input');
  const name = input.value.trim();
  if (!name || ImpState.players.find(p => p.name === name)) { input.value = ''; return; }
  ImpState.players.push({ name, score: 0 });
  input.value = '';
  renderImpPlayerList();
  I$('imp-setup-error').classList.add('hidden');
});

I$('imp-btn-confirm-players').addEventListener('click', () => {
  if (ImpState.players.length < 3) {
    I$('imp-setup-error').classList.remove('hidden');
    return;
  }
  startImpRound();
});

// ---------------------------
// 2. ROUND START
// ---------------------------
function startImpRound() {
  ImpState.round++;
  ImpState.imposterIdx = Math.floor(Math.random() * ImpState.players.length);
  
  // Pick question
  const pool = IMPOSTER_QUESTIONS.filter((_, i) => !ImpState.usedQs.has(i));
  if (!pool.length) ImpState.usedQs.clear();
  const available = IMPOSTER_QUESTIONS.filter((_, i) => !ImpState.usedQs.has(i));
  ImpState.currentQPair = available[Math.floor(Math.random() * available.length)];
  ImpState.usedQs.add(IMPOSTER_QUESTIONS.indexOf(ImpState.currentQPair));

  ImpState.currentPlayerIdx = 0;
  showImpPassScreen();
}

function showImpPassScreen() {
  if (ImpState.currentPlayerIdx >= ImpState.players.length) {
    showImpShowdown();
    return;
  }
  const p = ImpState.players[ImpState.currentPlayerIdx];
  I$('imp-pass-name').textContent = p.name;
  I$('imp-pass-round').textContent = ImpState.round;
  showImpScreen('screen-imp-pass');
}

I$('btn-imp-pass-ready').addEventListener('click', () => {
  const p = ImpState.players[ImpState.currentPlayerIdx];
  const isImp = (ImpState.currentPlayerIdx === ImpState.imposterIdx);
  
  I$('imp-q-player-name').textContent = p.name;
  I$('imp-q-text').textContent = isImp ? ImpState.currentQPair.q_imp : ImpState.currentQPair.q_crew;
  I$('imp-q-hint').textContent = ImpState.currentQPair.hint;

  // Badge is hidden as requested
  I$('imp-q-badge').classList.add('hidden');

  showImpScreen('screen-imp-question');
});

I$('btn-imp-q-done').addEventListener('click', () => {
  ImpState.currentPlayerIdx++;
  showImpPassScreen();
});

// ---------------------------
// 3. SHOWDOWN & VOTING
// ---------------------------
function showImpShowdown() {
  I$('imp-showdown-round').textContent = ImpState.round;
  showImpScreen('screen-imp-showdown');
}

I$('btn-imp-start-vote').addEventListener('click', () => {
  I$('imp-vote-buttons').innerHTML = ImpState.players.map((p, i) => `
    <button class="btn-decision" onclick="handleImpVote(${i})">
      🗣️ ${p.name}
    </button>
  `).join('');
  showImpScreen('screen-imp-vote');
});

window.handleImpVote = (votedIdx) => {
  const isCorrect = (votedIdx === ImpState.imposterIdx);
  const impName = ImpState.players[ImpState.imposterIdx].name;

  if (isCorrect) {
    I$('imp-result-icon').textContent = "🎉";
    I$('imp-result-title').textContent = "كشفتوه!";
    I$('imp-result-title').style.color = "var(--green-lt)";
    I$('imp-result-desc').textContent = `بالفعل، ${impName} كان الإمبوستر!`;
    
    // Give points to crew
    ImpState.players.forEach((p, i) => {
      if (i !== ImpState.imposterIdx) p.score += 10;
    });
  } else {
    I$('imp-result-icon').textContent = "😈";
    I$('imp-result-title').textContent = "خدعكم!";
    I$('imp-result-title').style.color = "var(--rose-lt)";
    I$('imp-result-desc').textContent = `الإمبوستر الحقيقي كان ${impName} وفاز بالنقاط!`;
    
    // Give points to imposter
    ImpState.players[ImpState.imposterIdx].score += 30;
  }

  I$('imp-result-reveal').innerHTML = `
    <p style="color:var(--text-muted); font-size:0.9rem; margin-bottom:6px;">أسئلة الجولة:</p>
    <p style="color:var(--green-lt); font-size:1rem; margin-bottom:4px;">سؤال العاديين: <b>${ImpState.currentQPair.q_crew}</b></p>
    <p style="color:var(--rose-lt); font-size:1rem;">سؤال الإمبوستر: <b>${ImpState.currentQPair.q_imp}</b></p>
  `;

  showImpScreen('screen-imp-result');
};

// ---------------------------
// 4. SCOREBOARD
// ---------------------------
I$('btn-imp-to-scoreboard').addEventListener('click', () => {
  if (ImpState.round >= 5) { // 5 rounds to win
    showImpWinner();
    return;
  }
  
  const sorted = [...ImpState.players].sort((a, b) => b.score - a.score);
  I$('imp-scoreboard-list').innerHTML = sorted.map((p, i) => {
    const cls = ['top1', 'top2', 'top3'][i] ?? '';
    const emoji = ['🥇', '🥈', '🥉'][i] ?? `${i + 1}.`;
    return `<div class="score-row ${cls}" style="animation-delay:${i * 0.06}s">
      <span class="score-rank">${emoji}</span>
      <span class="score-name">${p.name}</span>
      <span class="score-pts">${p.score} نقطة</span>
    </div>`;
  }).join('');
  
  I$('imp-round-label').textContent = `النتائج (جولة ${ImpState.round})`;
  showImpScreen('screen-imp-scoreboard');
});

I$('btn-imp-next-round').addEventListener('click', () => {
  startImpRound();
});

// ---------------------------
// 5. WINNER
// ---------------------------
function showImpWinner() {
  const sorted = [...ImpState.players].sort((a, b) => b.score - a.score);
  const maxScore = sorted[0].score;
  const winners = sorted.filter(p => p.score === maxScore);
  
  I$('imp-winner-names').innerHTML = winners.map(w => `<div class="victim-name-big">${w.name}</div>`).join('');
  
  I$('imp-final-scoreboard').innerHTML = sorted.map((p, i) => {
    const emoji = ['🥇', '🥈', '🥉'][i] ?? `${i + 1}.`;
    return `<div class="score-row" style="animation-delay:${i * 0.06}s">
      <span class="score-rank">${emoji}</span>
      <span class="score-name">${p.name}</span>
      <span class="score-pts">${p.score} نقطة</span>
    </div>`;
  }).join('');
  
  showImpScreen('screen-imp-winner');
}

I$('btn-imp-new-game').addEventListener('click', () => {
  ImpState.players = [];
  ImpState.round = 0;
  ImpState.usedQs.clear();
  renderImpPlayerList();
  showImpScreen('screen-imp-setup');
});

I$('btn-imp-home').addEventListener('click', () => {
  showImpScreen('screen-home');
});
