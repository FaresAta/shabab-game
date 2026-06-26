// ============================================================
//  imposter-game.js — مين الإمبوستر؟ — Game Logic
//
//  NEW FLOW:
//  1. Setup  → pick players + number of rounds
//  2. Pass   → each player reads their private question
//  3. Discussion → everyone says their answer aloud (list shown)
//  4. Crew Q reveal → real crew question shown to all
//  5. Vote pass → each player privately casts vote (one by one)
//  6. Result → who voted correctly gets 1 pt; imposter reveals
//  7. Scoreboard → next round or end after totalRounds
// ============================================================

const ImpState = {
  players: [],        // { name, score }
  round: 0,
  totalRounds: 5,     // chosen at setup
  imposterIdx: null,
  currentQPair: null,
  usedQs: new Set(),
  currentPlayerIdx: 0,
  votes: [],          // votes[i] = index voted by player i (-1 = not yet)
  votePlayerIdx: 0    // which player is currently voting
};

const I$ = id => document.getElementById(id);

function showImpScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  const el = I$(id);
  if (el) el.classList.add('active');
  window.scrollTo(0, 0);
}

// ── Round selector buttons ──
document.querySelectorAll('.imp-round-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    ImpState.totalRounds = parseInt(btn.dataset.rounds);
    document.querySelectorAll('.imp-round-btn').forEach(b => {
      b.style.borderColor = 'rgba(255,255,255,0.15)';
      b.style.background  = 'rgba(255,255,255,0.05)';
    });
    btn.style.borderColor = 'var(--gold-lt)';
    btn.style.background  = 'rgba(245,158,11,0.25)';
  });
});

// ── 1. HOME → SETUP ──
I$('btn-play-imposter').addEventListener('click', () => {
  ImpState.players = [];
  ImpState.round = 0;
  ImpState.totalRounds = 5;
  ImpState.usedQs.clear();
  // Reset round buttons to default (5)
  document.querySelectorAll('.imp-round-btn').forEach(b => {
    b.style.borderColor = 'rgba(255,255,255,0.15)';
    b.style.background  = 'rgba(255,255,255,0.05)';
  });
  const def = I$('imp-round-default');
  if (def) { def.style.borderColor = 'var(--gold-lt)'; def.style.background = 'rgba(245,158,11,0.25)'; }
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

I$('imp-btn-add-player').addEventListener('click', addImpPlayer);
I$('imp-player-name-input').addEventListener('keydown', e => { if (e.key === 'Enter') addImpPlayer(); });

function addImpPlayer() {
  const input = I$('imp-player-name-input');
  const name = input.value.trim();
  if (!name || ImpState.players.find(p => p.name === name)) { input.value = ''; return; }
  ImpState.players.push({ name, score: 0 });
  input.value = '';
  renderImpPlayerList();
  I$('imp-setup-error').classList.add('hidden');
}

I$('imp-btn-confirm-players').addEventListener('click', () => {
  if (ImpState.players.length < 3) {
    I$('imp-setup-error').classList.remove('hidden');
    return;
  }
  startImpRound();
});

// ── 2. ROUND START → each player reads private question ──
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
  ImpState.votes = new Array(ImpState.players.length).fill(-1);
  showImpPassScreen();
}

function showImpPassScreen() {
  if (ImpState.currentPlayerIdx >= ImpState.players.length) {
    // All players read → go to discussion
    showImpDiscussion();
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
  I$('imp-q-badge').classList.add('hidden');
  showImpScreen('screen-imp-question');
});

I$('btn-imp-q-done').addEventListener('click', () => {
  ImpState.currentPlayerIdx++;
  showImpPassScreen();
});

// ── 3. DISCUSSION — everyone says answer aloud ──
function showImpDiscussion() {
  I$('imp-showdown-round').textContent = ImpState.round;
  // List all player names as a checklist-style reminder
  I$('imp-say-answers-list').innerHTML = ImpState.players.map((p, i) => `
    <div style="display:flex; align-items:center; gap:16px; background:rgba(124,58,237,0.08);
      border:1px solid rgba(124,58,237,0.25); border-radius:12px; padding:14px 18px;">
      <span style="background:linear-gradient(135deg,var(--purple),var(--teal)); color:#fff;
        font-size:1rem; font-weight:900; width:34px; height:34px; border-radius:50%;
        display:flex; align-items:center; justify-content:center; flex-shrink:0;">${i + 1}</span>
      <span style="font-size:1.2rem; font-weight:700; color:var(--text);">${p.name}</span>
    </div>`).join('');
  showImpScreen('screen-imp-showdown');
}

// ── 4. CREW QUESTION REVEAL ──
I$('btn-imp-show-crew-q').addEventListener('click', () => {
  I$('imp-crew-q-text').textContent = ImpState.currentQPair.q_crew;
  showImpScreen('screen-imp-crew-q');
});

// ── 5. VOTING — per-player private votes ──
I$('btn-imp-start-vote').addEventListener('click', () => {
  ImpState.votePlayerIdx = 0;
  showImpVotePass();
});

function showImpVotePass() {
  if (ImpState.votePlayerIdx >= ImpState.players.length) {
    // All voted → tally results
    tallyImpVotes();
    return;
  }
  const p = ImpState.players[ImpState.votePlayerIdx];
  I$('imp-vote-pass-name').textContent = p.name;
  showImpScreen('screen-imp-vote-pass');
}

I$('btn-imp-vote-ready').addEventListener('click', () => {
  const caster = ImpState.players[ImpState.votePlayerIdx];
  I$('imp-vote-caster-name').textContent = caster.name;

  // Build vote buttons — can't vote for yourself
  I$('imp-vote-cast-buttons').innerHTML = ImpState.players.map((p, i) =>
    i === ImpState.votePlayerIdx ? '' :
    `<button class="btn-decision" onclick="castImpVote(${ImpState.votePlayerIdx}, ${i})">
      🕵️ ${p.name}
    </button>`
  ).join('');

  showImpScreen('screen-imp-vote-cast');
});

window.castImpVote = (voterIdx, votedIdx) => {
  ImpState.votes[voterIdx] = votedIdx;
  ImpState.votePlayerIdx++;
  showImpVotePass();
};

// ── 6. TALLY VOTES & SHOW RESULT ──
function tallyImpVotes() {
  const impIdx = ImpState.imposterIdx;
  const impName = ImpState.players[impIdx].name;

  // Count votes per target
  const voteCounts = new Array(ImpState.players.length).fill(0);
  ImpState.votes.forEach((v, i) => { if (v >= 0 && i !== impIdx) voteCounts[v]++; });
  // (imposter can also vote — include their vote)
  ImpState.votes.forEach((v, i) => { if (v >= 0 && i === impIdx) voteCounts[v]++; });

  // Who voted correctly (voted for imposter)?
  const correctVoters = ImpState.players.filter((_, i) => ImpState.votes[i] === impIdx);
  const correctNames = correctVoters.map(p => p.name);

  // Award 1 point per correct voter
  correctVoters.forEach(p => p.score++);

  // Build result HTML
  const voteRows = ImpState.players.map((p, i) => {
    const votedFor = ImpState.votes[i] >= 0 ? ImpState.players[ImpState.votes[i]].name : '—';
    const correct = ImpState.votes[i] === impIdx;
    return `<div style="display:flex; justify-content:space-between; align-items:center;
      padding:10px 16px; border-radius:10px; margin-bottom:6px;
      background:${correct ? 'rgba(16,185,129,0.12)' : 'rgba(225,29,72,0.08)'};
      border:1px solid ${correct ? 'rgba(16,185,129,0.3)' : 'rgba(225,29,72,0.2)'};">
      <span style="font-weight:700;">${p.name}</span>
      <span style="font-size:0.95rem; color:var(--text-muted);">صوّت لـ <b>${votedFor}</b> ${correct ? '✅' : '❌'}</span>
    </div>`;
  }).join('');

  if (correctVoters.length > 0) {
    I$('imp-result-icon').textContent = "🎉";
    I$('imp-result-title').textContent = "كشفوه!";
    I$('imp-result-title').style.color = "var(--green-lt)";
    I$('imp-result-desc').textContent =
      `الإمبوستر كان ${impName}! — ${correctNames.join('، ')} صوّتوا صح وأخذوا نقطة 🏆`;
  } else {
    I$('imp-result-icon').textContent = "😈";
    I$('imp-result-title').textContent = "خدعكم الإمبوستر!";
    I$('imp-result-title').style.color = "var(--rose-lt)";
    I$('imp-result-desc').textContent = `الإمبوستر الحقيقي كان ${impName} وما اتكشف!`;
  }

  I$('imp-result-reveal').innerHTML = `
    <p style="color:var(--text-muted); font-size:0.9rem; margin-bottom:10px;">🗳️ نتائج التصويت:</p>
    ${voteRows}
    <p style="margin-top:14px; font-size:0.9rem; color:var(--purple-lt);">
      سؤال الكريو: <b>${ImpState.currentQPair.q_crew}</b><br/>
      سؤال الإمبوستر: <b>${ImpState.currentQPair.q_imp}</b>
    </p>`;

  showImpScreen('screen-imp-result');
}

// ── 7. SCOREBOARD ──
I$('btn-imp-to-scoreboard').addEventListener('click', () => {
  if (ImpState.round >= ImpState.totalRounds) {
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
  I$('imp-round-label').textContent = `النتائج (جولة ${ImpState.round} / ${ImpState.totalRounds})`;
  showImpScreen('screen-imp-scoreboard');
});

I$('btn-imp-next-round').addEventListener('click', () => { startImpRound(); });

// ── 8. WINNER ──
function showImpWinner() {
  const sorted = [...ImpState.players].sort((a, b) => b.score - a.score);
  const maxScore = sorted[0].score;
  const winners = sorted.filter(p => p.score === maxScore);
  I$('imp-winner-names').innerHTML = winners.map(w =>
    `<div class="victim-name-big">${w.name}</div>`).join('');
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

I$('btn-imp-home').addEventListener('click', () => { showImpScreen('screen-home'); });
