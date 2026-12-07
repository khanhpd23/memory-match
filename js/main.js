import {
  trangthaiTrochoi,
  danhsachCard,
  createGameState,
  canFlipCard,
  checkGameOver,
} from './state.js';
import { loadStats, recordGameResult } from './storage.js';
import { getMuted, toggleMute, playSound } from './sound.js';
import {
  initBoard,
  updateTimer,
  renderGame,
  closeModal,
  renderMute,
  announce,
  triggerShake,
  focusCard,
} from './ui.js';

const khuvucchoigame = document.querySelector('.board');
const nutbatdau = document.querySelector('#start-btn');
const nuttamdung = document.querySelector('#pause-btn');
const nutchoilai = document.querySelector('#play-again-btn');
const nutxemkhuvucchoi = document.querySelector('#inspect-btn');
const nutAmthanh = document.querySelector('#mute-btn');

const ARROW_OFFSETS = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 4, ArrowUp: -4 };

let trangthaiVanchoi = createGameState(danhsachCard);
let stats = loadStats();
let timerId = null;
let mismatchTimeoutId = null;

function clearTimers() {
  clearInterval(timerId);
  clearTimeout(mismatchTimeoutId);
  timerId = null;
  mismatchTimeoutId = null;
}

function resetMismatchedCards() {
  clearTimeout(mismatchTimeoutId);
  mismatchTimeoutId = null;
  trangthaiVanchoi.flippedIds.forEach((id) => {
    trangthaiVanchoi.cards[id].isFlipped = false;
  });
  trangthaiVanchoi.flippedIds = [];
  trangthaiVanchoi.isLocked = false;
}

function handleGameOverCheck() {
  if (trangthaiVanchoi.status === trangthaiTrochoi.GAME_OVER) return;
  checkGameOver(trangthaiVanchoi);
  if (trangthaiVanchoi.status !== trangthaiTrochoi.GAME_OVER) return;

  clearTimers();
  const result = recordGameResult(trangthaiVanchoi.ketqua, trangthaiVanchoi.moves);
  stats = result.stats;
  trangthaiVanchoi.isNewRecord = result.isNewRecord;

  if (trangthaiVanchoi.ketqua === 'WIN') {
    playSound(880, 0.28);
    announce(`Bạn đã thắng trong ${trangthaiVanchoi.moves} lượt.`);
  } else {
    playSound(150, 0.32);
    announce('Ván chơi đã kết thúc.');
  }
}

function finishTurn() {
  handleGameOverCheck();
  renderGame(trangthaiVanchoi, stats, trangthaiVanchoi.status === trangthaiTrochoi.GAME_OVER);
}

function startTimer() {
  clearInterval(timerId);
  timerId = setInterval(() => {
    if (trangthaiVanchoi.status !== trangthaiTrochoi.PLAYING) {
      clearInterval(timerId);
      timerId = null;
      return;
    }

    trangthaiVanchoi.timeLeft -= 1;
    handleGameOverCheck();
    if (trangthaiVanchoi.status === trangthaiTrochoi.GAME_OVER) {
      renderGame(trangthaiVanchoi, stats, true);
    } else {
      updateTimer(trangthaiVanchoi);
    }
  }, 1000);
}

function handleFlipCard(cardId) {
  const card = trangthaiVanchoi.cards[cardId];
  if (!canFlipCard(card, trangthaiVanchoi)) return;

  if (trangthaiVanchoi.status === trangthaiTrochoi.IDLE) {
    trangthaiVanchoi.status = trangthaiTrochoi.PLAYING;
    startTimer();
  }

  card.isFlipped = true;
  trangthaiVanchoi.flippedIds.push(cardId);
  playSound(400, 0.08);
  announce(`Đã lật ${card.value}`);

  if (trangthaiVanchoi.flippedIds.length < 2) {
    renderGame(trangthaiVanchoi, stats);
    return;
  }

  trangthaiVanchoi.moves += 1;
  trangthaiVanchoi.isLocked = true;
  renderGame(trangthaiVanchoi, stats);

  const [firstId, secondId] = trangthaiVanchoi.flippedIds;
  const firstCard = trangthaiVanchoi.cards[firstId];
  const secondCard = trangthaiVanchoi.cards[secondId];

  if (firstCard.value === secondCard.value) {
    firstCard.isMatched = true;
    secondCard.isMatched = true;
    trangthaiVanchoi.flippedIds = [];
    trangthaiVanchoi.isLocked = false;

    playSound(700, 0.15);
    announce(`Khớp cặp ${firstCard.value}`);
    finishTurn();
    return;
  }

  playSound(200, 0.18);
  triggerShake([firstId, secondId]);
  announce('Không khớp');

  mismatchTimeoutId = setTimeout(() => {
    resetMismatchedCards();
    finishTurn();
  }, 700);
}

function startNewGame() {
  clearTimers();
  trangthaiVanchoi = createGameState(danhsachCard);
  trangthaiVanchoi.status = trangthaiTrochoi.PLAYING;
  initBoard(trangthaiVanchoi.cards);
  startTimer();
  renderGame(trangthaiVanchoi, stats);
}

function togglePause() {
  if (trangthaiVanchoi.status === trangthaiTrochoi.PLAYING) {
    if (mismatchTimeoutId) resetMismatchedCards();
    clearInterval(timerId);
    timerId = null;
    trangthaiVanchoi.status = trangthaiTrochoi.PAUSED;
    renderGame(trangthaiVanchoi, stats);
    return;
  }

  if (trangthaiVanchoi.status === trangthaiTrochoi.PAUSED) {
    trangthaiVanchoi.status = trangthaiTrochoi.PLAYING;
    startTimer();
    renderGame(trangthaiVanchoi, stats);
  }
}

khuvucchoigame.addEventListener('click', (event) => {
  const Cardhienthi = event.target.closest('.card');
  if (
    !Cardhienthi ||
    trangthaiVanchoi.isLocked ||
    trangthaiVanchoi.status === trangthaiTrochoi.PAUSED
  ) {
    return;
  }

  const cardId = Number(Cardhienthi.dataset.id);
  trangthaiVanchoi.focusedIndex = cardId;
  handleFlipCard(cardId);
});

khuvucchoigame.addEventListener('keydown', (event) => {
  const buocnhay = ARROW_OFFSETS[event.key];
  if (buocnhay === undefined) return;

  const nextIndex = trangthaiVanchoi.focusedIndex + buocnhay;
  if (nextIndex < 0 || nextIndex >= trangthaiVanchoi.cards.length) return;

  event.preventDefault();
  trangthaiVanchoi.focusedIndex = nextIndex;
  focusCard(nextIndex);
});

nutbatdau.addEventListener('click', () => {
  const isMidGame =
    trangthaiVanchoi.status === trangthaiTrochoi.PLAYING && trangthaiVanchoi.moves > 0;
  if (isMidGame && !window.confirm('Bắt đầu lại ván mới? Tiến trình hiện tại sẽ mất.')) return;
  startNewGame();
});

nuttamdung.addEventListener('click', togglePause);
nutchoilai.addEventListener('click', startNewGame);
nutxemkhuvucchoi.addEventListener('click', closeModal);
nutAmthanh.addEventListener('click', () => renderMute(toggleMute()));

document.addEventListener('visibilitychange', () => {
  if (document.hidden && trangthaiVanchoi.status === trangthaiTrochoi.PLAYING) {
    togglePause();
  }
});

initBoard(trangthaiVanchoi.cards);
renderMute(getMuted());
renderGame(trangthaiVanchoi, stats);
