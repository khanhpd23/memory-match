import {
  trangthaiTrochoi,
  danhsachCard,
  createGameState,
  canFlipCard,
  checkGameOver,
} from './state.js';
import { loadStats, recordGameResult } from './storage.js';
import {
  getMuted,
  toggleMute,
  playClickSound,
  playFlipSound,
  playMatchSound,
  playMismatchSound,
  playWinSound,
  playLoseSound,
} from './sound.js';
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
const nutMenuHoCa = document.querySelector('#pond-menu-btn');
const khungNenHoCa = document.querySelector('.bg-frame');
const khungChinh = document.querySelector('.container');

const ARROW_OFFSETS = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 4, ArrowUp: -4 };

let trangthaiVanchoi = createGameState(danhsachCard);
let stats = loadStats();
let timerId = null;
let mismatchTimeoutId = null;
let dangTuyChinhHoCa = false;
let diemTuongTacNenCuoi = { x: 0, y: 0, time: 0 };

function tuongTacNen(x, y) {
  khungNenHoCa?.contentWindow?.postMessage({ type: 'pond:ripple', x, y }, '*');
}

function tuongTacNenTaiPhanTu(phanTu) {
  const khung = phanTu.getBoundingClientRect();
  tuongTacNen(khung.left + khung.width / 2, khung.top + khung.height / 2);
}

function capNhatCheDoTuyChinhHoCa(dangMo, guiXuongIframe = true) {
  dangTuyChinhHoCa = dangMo;
  nutMenuHoCa.setAttribute('aria-pressed', String(dangMo));
  nutMenuHoCa.classList.toggle('is-active', dangMo);
  khungNenHoCa.classList.toggle('is-customizing', dangMo);
  khungChinh.classList.toggle('is-pond-editing', dangMo);
  if (guiXuongIframe) {
    khungNenHoCa?.contentWindow?.postMessage({ type: 'pond:toggle-ui', open: dangMo }, '*');
  }
}

function ganSuKienNut(nut, hanhDong) {
  nut.addEventListener('click', () => {
    playClickSound();
    tuongTacNenTaiPhanTu(nut);
    hanhDong();
  });
}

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
    playWinSound();
    announce(`Bạn đã thắng trong ${trangthaiVanchoi.moves} lượt.`);
  } else {
    playLoseSound();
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
  playFlipSound();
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

    playMatchSound();
    announce(`Khớp cặp ${firstCard.value}`);
    finishTurn();
    return;
  }

  playMismatchSound();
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
  tuongTacNenTaiPhanTu(Cardhienthi);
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
  playClickSound();
  tuongTacNenTaiPhanTu(nutbatdau);
  startNewGame();
});

ganSuKienNut(nuttamdung, togglePause);
ganSuKienNut(nutchoilai, startNewGame);
ganSuKienNut(nutxemkhuvucchoi, closeModal);

nutAmthanh.addEventListener('click', () => {
  const muted = toggleMute();
  renderMute(muted);
  tuongTacNenTaiPhanTu(nutAmthanh);
  if (!muted) playClickSound();
});

nutMenuHoCa.addEventListener('click', () => {
  playClickSound();
  const seMo = !dangTuyChinhHoCa;
  if (seMo && trangthaiVanchoi.status === trangthaiTrochoi.PLAYING) {
    togglePause();
  }
  capNhatCheDoTuyChinhHoCa(seMo);
});

window.addEventListener('message', (event) => {
  if (event.source !== khungNenHoCa?.contentWindow) return;
  if (event.data?.type === 'pond:ui-state') {
    capNhatCheDoTuyChinhHoCa(Boolean(event.data.open), false);
  }
});

document.addEventListener('pointermove', (event) => {
  if (dangTuyChinhHoCa || event.target.closest('dialog')) return;
  const now = performance.now();
  const khoangCach = Math.hypot(
    event.clientX - diemTuongTacNenCuoi.x,
    event.clientY - diemTuongTacNenCuoi.y
  );
  if (now - diemTuongTacNenCuoi.time < 350 || khoangCach < 36) return;
  diemTuongTacNenCuoi = { x: event.clientX, y: event.clientY, time: now };
  tuongTacNen(event.clientX, event.clientY);
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden && trangthaiVanchoi.status === trangthaiTrochoi.PLAYING) {
    togglePause();
  }
});

initBoard(trangthaiVanchoi.cards);
renderMute(getMuted());
renderGame(trangthaiVanchoi, stats);
