// ============================================================
//  charades-game.js — بدون كلام — Game Logic
// ============================================================

const CharadesState = {
  team1: { name: "فريق 1", score: 0 },
  team2: { name: "فريق 2", score: 0 },
  currentTurn: 1, // 1 or 2
  currentWord: null,
  usedWords: new Set(),
  timerInt: null,
  timeLeft: 60,
  scoreLimit: 7   // default win limit
};

// Utils
const C$ = id => document.getElementById(id);
function showCharadesScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  const el = C$(id);
  if (el) el.classList.add('active');
  window.scrollTo(0, 0);
}

// ——— Score limit buttons ———
document.querySelectorAll('.charades-limit-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    CharadesState.scoreLimit = parseInt(btn.dataset.limit);
    // Highlight selected
    document.querySelectorAll('.charades-limit-btn').forEach(b => {
      b.style.borderColor = 'rgba(255,255,255,0.15)';
      b.style.background  = 'rgba(255,255,255,0.05)';
    });
    btn.style.borderColor = 'var(--gold-lt)';
    btn.style.background  = 'rgba(245,158,11,0.25)';
  });
});

// Play button from home
C$('btn-play-charades').addEventListener('click', () => {
  CharadesState.team1.score = 0;
  CharadesState.team2.score = 0;
  CharadesState.currentTurn = 1;
  CharadesState.usedWords.clear();
  CharadesState.scoreLimit = 7;
  // Reset limit buttons to default (7)
  document.querySelectorAll('.charades-limit-btn').forEach(b => {
    b.style.borderColor = 'rgba(255,255,255,0.15)';
    b.style.background  = 'rgba(255,255,255,0.05)';
  });
  const def = C$('charades-limit-default');
  if (def) { def.style.borderColor = 'var(--gold-lt)'; def.style.background = 'rgba(245,158,11,0.25)'; }
  showCharadesScreen('screen-charades-setup');
});

// Start game from setup
C$('btn-charades-start').addEventListener('click', () => {
  CharadesState.team1.name = C$('team1-name-input').value.trim() || "فريق 1";
  CharadesState.team2.name = C$('team2-name-input').value.trim() || "فريق 2";
  startCharadesTurn();
});

function pickCharadesWord() {
  const pool = CHARADES_WORDS.filter((_, i) => !CharadesState.usedWords.has(i));
  if (!pool.length) CharadesState.usedWords.clear();
  const available = CHARADES_WORDS.filter((_, i) => !CharadesState.usedWords.has(i));
  const word = available[Math.floor(Math.random() * available.length)];
  CharadesState.usedWords.add(CHARADES_WORDS.indexOf(word));
  return word;
}

function startCharadesTurn() {
  CharadesState.currentWord = pickCharadesWord();
  const teamName = CharadesState.currentTurn === 1 ? CharadesState.team1.name : CharadesState.team2.name;
  C$('charades-turn-team').textContent = teamName;
  const formattedWord = CharadesState.currentWord.replace(/\s+/g, '+');
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${formattedWord}`;
  C$('charades-qr-img').src = qrUrl;
  showCharadesScreen('screen-charades-qr');
}

// ——— Check for winner ———
function checkWinner() {
  const limit = CharadesState.scoreLimit;
  if (CharadesState.team1.score >= limit) { showCharadesWinner(CharadesState.team1); return true; }
  if (CharadesState.team2.score >= limit) { showCharadesWinner(CharadesState.team2); return true; }
  return false;
}

function showCharadesWinner(winner) {
  C$('charades-winner-name').textContent = winner.name + ' 🏆';
  C$('charades-final-scores').innerHTML = `
    <div style="background:rgba(255,255,255,0.06); border:1px solid var(--teal-lt); border-radius:20px; padding:20px 30px; text-align:center;">
      <div style="font-size:1.2rem; color:var(--text-muted); margin-bottom:6px;">${CharadesState.team1.name}</div>
      <div style="font-size:2.5rem; font-weight:900; color:var(--teal-lt);">${CharadesState.team1.score}</div>
    </div>
    <div style="background:rgba(255,255,255,0.06); border:1px solid var(--rose-lt); border-radius:20px; padding:20px 30px; text-align:center;">
      <div style="font-size:1.2rem; color:var(--text-muted); margin-bottom:6px;">${CharadesState.team2.name}</div>
      <div style="font-size:2.5rem; font-weight:900; color:var(--rose-lt);">${CharadesState.team2.score}</div>
    </div>`;
  showCharadesScreen('screen-charades-winner');
}

// Start Timer
C$('btn-charades-start-timer').addEventListener('click', () => {
  const teamName = CharadesState.currentTurn === 1 ? CharadesState.team1.name : CharadesState.team2.name;
  const wordCount = CharadesState.currentWord.trim().split(/\s+/).length;
  let timeToGive = 60;
  if (wordCount === 1) timeToGive = 30;
  else if (wordCount <= 3) timeToGive = 45;
  else if (wordCount <= 5) timeToGive = 60;
  else timeToGive = 90;

  C$('charades-timer-team').textContent = `${teamName}، معاكم ${timeToGive} ثانية!`;
  CharadesState.timeLeft = timeToGive;
  C$('charades-clock').textContent = CharadesState.timeLeft;
  C$('btn-charades-guess-yes').textContent = "جاوبوها الصح! ✅";
  C$('btn-charades-guess-no').textContent = "ما عرفوها ❌";
  C$('btn-charades-guess-yes').style.display = 'block';
  C$('btn-charades-late-yes').classList.add('hidden');

  showCharadesScreen('screen-charades-timer');

  if (CharadesState.timerInt) clearInterval(CharadesState.timerInt);
  CharadesState.timerInt = setInterval(() => {
    CharadesState.timeLeft--;
    C$('charades-clock').textContent = CharadesState.timeLeft;
    if (CharadesState.timeLeft <= 0) {
      clearInterval(CharadesState.timerInt);
      C$('charades-timer-team').textContent = "انتهى الوقت! ⏰ فرصة الخصم للسرقة!";
      C$('btn-charades-guess-yes').textContent = "سرقوها! ✅";
      C$('btn-charades-guess-no').textContent = "محدش عرفها ❌";
      C$('btn-charades-late-yes').classList.remove('hidden');
    }
  }, 1000);
});

// Correct Guess (within time OR steal)
C$('btn-charades-guess-yes').addEventListener('click', () => {
  clearInterval(CharadesState.timerInt);
  let winnerText = "";
  if (CharadesState.timeLeft > 0) {
    if (CharadesState.currentTurn === 1) CharadesState.team1.score++;
    else CharadesState.team2.score++;
    const teamName = CharadesState.currentTurn === 1 ? CharadesState.team1.name : CharadesState.team2.name;
    winnerText = `أبطال! نقطة لـ ${teamName} 🏆`;
    C$('charades-result-icon').textContent = "🎉";
  } else {
    if (CharadesState.currentTurn === 1) CharadesState.team2.score++;
    else CharadesState.team1.score++;
    const teamName = CharadesState.currentTurn === 1 ? CharadesState.team2.name : CharadesState.team1.name;
    winnerText = `نقطة مسروقة! راحت لـ ${teamName} 🥷`;
    C$('charades-result-icon').textContent = "😱";
  }
  if (!checkWinner()) showCharadesResult(winnerText);
});

// Nobody Guessed
C$('btn-charades-guess-no').addEventListener('click', () => {
  if (CharadesState.timeLeft > 0) {
    clearInterval(CharadesState.timerInt);
    CharadesState.timeLeft = 0;
    C$('charades-timer-team').textContent = "استسلموا! فرصة الخصم للسرقة!";
    C$('charades-clock').textContent = "0";
    C$('btn-charades-guess-yes').textContent = "سرقوها! ✅";
    C$('btn-charades-guess-no').textContent = "محدش عرفها ❌";
  } else {
    C$('charades-result-icon').textContent = "💀";
    showCharadesResult("ولا حدا عرفها! ضاعت النقطة.");
  }
});

function showCharadesResult(title) {
  C$('charades-result-title').textContent = title;
  C$('charades-result-word').textContent = CharadesState.currentWord;
  showCharadesScreen('screen-charades-result');
}

// Next to scoreboard
C$('btn-charades-to-scoreboard').addEventListener('click', () => {
  C$('score-team1-name').textContent = CharadesState.team1.name;
  C$('score-team1-pts').textContent = CharadesState.team1.score;
  C$('score-team2-name').textContent = CharadesState.team2.name;
  C$('score-team2-pts').textContent = CharadesState.team2.score;
  showCharadesScreen('screen-charades-scoreboard');
});

// Next turn
C$('btn-charades-next-turn').addEventListener('click', () => {
  CharadesState.currentTurn = CharadesState.currentTurn === 1 ? 2 : 1;
  startCharadesTurn();
});

// Late correct guess (after time) — point goes to acting team
C$('btn-charades-late-yes').addEventListener('click', () => {
  clearInterval(CharadesState.timerInt);
  if (CharadesState.currentTurn === 1) CharadesState.team1.score++;
  else CharadesState.team2.score++;
  const teamName = CharadesState.currentTurn === 1 ? CharadesState.team1.name : CharadesState.team2.name;
  C$('charades-result-icon').textContent = "🎁";
  if (!checkWinner()) showCharadesResult(`عرفوها بعد الوقت! نقطة مكرمة لـ ${teamName} 🎉`);
});

// New game from winner screen
C$('btn-charades-new-game').addEventListener('click', () => {
  CharadesState.team1.score = 0;
  CharadesState.team2.score = 0;
  CharadesState.currentTurn = 1;
  CharadesState.usedWords.clear();
  showCharadesScreen('screen-charades-setup');
});
