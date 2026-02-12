let firstCard = null;
let secondCard = null;
let lockBoard = false;
let cards = [];

let moves = 0;
let timer = 0;
let interval = null;
let matchedPairs = 0;
let totalPairs = 8;
let currentDifficulty = "easy";


const allSymbols = [
  '🍎','🥑','🍇','🍒','🍓','🥝','🍍','🍉',
  '🍋','🍌','🥕','🌽','🍑','🥥','🍔','🥔',
  '🥦','🫐','🍈','🍏','🥭','🍅','🧄','🧅',
  '🥨','🧀','🍪','🍩','🍰','🧁','🍿','🍫'
];

//dark mode
let darkMode = localStorage.getItem("darkMode");

if (darkMode === null) {
  darkMode = false; // default light
  localStorage.setItem("darkMode", "false");
} else {
  darkMode = darkMode === "true";
}


// sound
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

function playTone(frequency, duration, type = "sine", volume = 0.2) {
  const oscillator = audioCtx.createOscillator();
  const gainNode = audioCtx.createGain();

  oscillator.type = type;
  oscillator.frequency.value = frequency;

  gainNode.gain.value = volume;

  oscillator.connect(gainNode);
  gainNode.connect(audioCtx.destination);

  oscillator.start();
  oscillator.stop(audioCtx.currentTime + duration);
}

// lip sound
function playFlipSound() {
  playTone(400, 0.08, "square", 0.1);
}

//Match sound
function playMatchSound() {
  playTone(600, 0.15, "sine", 0.2);
  setTimeout(() => playTone(800, 0.15, "sine", 0.2), 120);
}

//Win sound
function playWinSound() {
  const notes = [500, 650, 800, 1000];
  notes.forEach((note, i) => {
    setTimeout(() => playTone(note, 0.2, "triangle", 0.25), i * 200);
  });
}


//to move between
function goToGame() { window.location.href = "game.html"; }
function goToSettings() { window.location.href = "settings.html"; }
function goToDifficulty() { window.location.href = "difficulty.html"; }
function goToStatistics() { window.location.href = "statistics.html"; }
function goHome() { window.location.href = "mem.html"; }

//selecting difficulty
function setDifficulty(level) {
  currentDifficulty = level;

  if (level === "easy") totalPairs = 8;
  if (level === "medium") totalPairs = 15;
  if (level === "hard") totalPairs = 32;

  localStorage.setItem("pairs", totalPairs);
  localStorage.setItem("difficulty", level);
  goToGame();
}

//stop watch
function startTimer() {
  if (interval) return;

  interval = setInterval(() => {
    timer++;
    const timerDisplay = document.getElementById("timer");
    if (timerDisplay) {
      timerDisplay.textContent = formatTime(timer);
    }
  }, 1000);
}

function stopTimer() {
  clearInterval(interval);
  interval = null;
}

function formatTime(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs < 10 ? "0" : ""}${secs}`;
}

//game
function shuffle(array) {
  return array.sort(() => Math.random() - 0.5);
}

function createBoard() {
  const gameBoard = document.getElementById("gameBoard");
  if (!gameBoard) return;

  gameBoard.innerHTML = "";

  totalPairs = parseInt(localStorage.getItem("pairs")) || 8;
  currentDifficulty = localStorage.getItem("difficulty") || "easy";

  const selectedSymbols = allSymbols.slice(0, totalPairs);
  cards = shuffle([...selectedSymbols, ...selectedSymbols]);

  let columns = Math.ceil(Math.sqrt(cards.length));
  gameBoard.style.gridTemplateColumns = `repeat(${columns}, 100px)`;

  cards.forEach(symbol => {
    const card = document.createElement("div");
    card.className = "card";
    card.dataset.symbol = symbol;

    card.innerHTML = `
      <div class="card-inner">
        <div class="card-front"></div>
        <div class="card-back">${symbol}</div>
      </div>
    `;

    card.addEventListener("click", flipCard);
    gameBoard.appendChild(card);
  });

  moves = 0;
  timer = 0;
  matchedPairs = 0;

  document.getElementById("moves").textContent = moves;
  document.getElementById("timer").textContent = "0:00";

  stopTimer();
}

function flipCard() {
  if (lockBoard || this === firstCard || this.classList.contains("matched")) return;

  startTimer();
  playFlipSound();

  this.classList.add("flipped");

  if (!firstCard) {
    firstCard = this;
    return;
  }

  secondCard = this;
  moves++;
  document.getElementById("moves").textContent = moves;

  checkMatch();
}

function checkMatch() {
  if (firstCard.dataset.symbol === secondCard.dataset.symbol) {
    firstCard.classList.add("matched");
    secondCard.classList.add("matched");
    playMatchSound();

    matchedPairs++;
    resetTurn();

    if (matchedPairs === totalPairs) {
      winGame();
    }

  } else {
    lockBoard = true;
    setTimeout(() => {
      firstCard.classList.remove("flipped");
      secondCard.classList.remove("flipped");
      resetTurn();
    }, 800);
  }
}

function resetTurn() {
  firstCard = null;
  secondCard = null;
  lockBoard = false;
}

function resetGame() {
  stopTimer();
  createBoard();
}

// stats
function winGame() {
  stopTimer();
  playWinSound();
  updateStatistics();

  setTimeout(() => {
    alert(`Congrats you won!\nTime: ${formatTime(timer)}\nMoves: ${moves}`);
  }, 300);
}

function updateStatistics() {
  let stats = JSON.parse(localStorage.getItem("stats")) || {};

  if (!stats[currentDifficulty]) {
    stats[currentDifficulty] = {
      gamesPlayed: 0,
      bestTime: null,
      bestMoves: null
    };
  }

  let diffStats = stats[currentDifficulty];
  diffStats.gamesPlayed++;

  if (!diffStats.bestTime || timer < diffStats.bestTime) {
    diffStats.bestTime = timer;
  }

  if (!diffStats.bestMoves || moves < diffStats.bestMoves) {
    diffStats.bestMoves = moves;
  }

  localStorage.setItem("stats", JSON.stringify(stats));
}

function loadStatistics() {
  const statsDiv = document.getElementById("statsDisplay");
  if (!statsDiv) return;

  let stats = JSON.parse(localStorage.getItem("stats")) || {};

  let html = "";

  ["easy","medium","hard"].forEach(level => {
    const s = stats[level];

    html += `
      <h2>${level.toUpperCase()}</h2>
      <p>Games Played: ${s?.gamesPlayed || 0}</p>
      <p>Best Time: ${s?.bestTime ? formatTime(s.bestTime) : "N/A"}</p>
      <p>Best Moves: ${s?.bestMoves || "N/A"}</p>
      <hr>
    `;
  });

  statsDiv.innerHTML = html;
}

document.addEventListener("DOMContentLoaded", () => {
  createBoard();
  loadStatistics();
});

//dark mode
function toggleDarkMode() {
  darkMode = !darkMode;
  localStorage.setItem("darkMode", darkMode);
  applyDarkMode();
  updateDarkModeButton();
}

function applyDarkMode() {
  if (darkMode) {
    document.body.classList.add("dark");
  } else {
    document.body.classList.remove("dark");
  }
}

function updateDarkModeButton() {
  const btn = document.getElementById("darkModeToggle");
  if (!btn) return;

  btn.textContent = darkMode ? "☀️": "🌙";
}

document.addEventListener("DOMContentLoaded", () => {
  applyDarkMode();      
  updateDarkModeButton();
  createBoard();
  loadStatistics();
});
