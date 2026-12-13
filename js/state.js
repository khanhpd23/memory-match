export const trangthaiTrochoi = {
  IDLE: 'IDLE',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  GAME_OVER: 'GAME_OVER',
};

export const danhsachCard = ['🐟', '🪷', '🐸', '🐢', '🦋', '🌸', '🍃', '⛩️'];

export const cauhinhmacdinh = {
  soluotMax: 20,
  thoigianMax: 60,
};

function shuffleArray(danhsach) {
  const danhsachRandom = [...danhsach];
  for (let i = danhsachRandom.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [danhsachRandom[i], danhsachRandom[j]] = [danhsachRandom[j], danhsachRandom[i]];
  }
  return danhsachRandom;
}

export function createDeck(noidungCard) {
  const danhsachCardx2 = [...noidungCard, ...noidungCard];
  return shuffleArray(danhsachCardx2).map((value, index) => ({
    id: index,
    value,
    isFlipped: false,
    isMatched: false,
  }));
}

export function createGameState(noidungCard = danhsachCard, cauhinh = cauhinhmacdinh) {
  return {
    status: trangthaiTrochoi.IDLE,
    ketqua: null,
    lydothuacuoc: null,
    isNewRecord: false,
    cards: createDeck(noidungCard),
    flippedIds: [],
    isLocked: false,
    moves: 0,
    soluotMax: cauhinh.soluotMax,
    timeLeft: cauhinh.thoigianMax,
    focusedIndex: 0,
  };
}

export function getMatchedPairs(trangthaiVanchoi) {
  return trangthaiVanchoi.cards.filter((card) => card.isMatched).length / 2;
}

export function canFlipCard(card, trangthaiVanchoi) {
  const dieukienchoi =
    trangthaiVanchoi.status === trangthaiTrochoi.IDLE ||
    trangthaiVanchoi.status === trangthaiTrochoi.PLAYING;
  return (
    Boolean(card) &&
    dieukienchoi &&
    !trangthaiVanchoi.isLocked &&
    !card.isFlipped &&
    !card.isMatched
  );
}

function endGame(trangthaiVanchoi, ketqua, lydothuacuoc) {
  trangthaiVanchoi.status = trangthaiTrochoi.GAME_OVER;
  trangthaiVanchoi.ketqua = ketqua;
  trangthaiVanchoi.lydothuacuoc = lydothuacuoc;
}

export function checkGameOver(trangthaiVanchoi) {
  if (trangthaiVanchoi.status === trangthaiTrochoi.GAME_OVER) return;

  if (trangthaiVanchoi.cards.every((card) => card.isMatched)) {
    endGame(trangthaiVanchoi, 'WIN', null);
  } else if (trangthaiVanchoi.timeLeft <= 0) {
    endGame(trangthaiVanchoi, 'LOSE', 'TIME');
  } else if (trangthaiVanchoi.moves >= trangthaiVanchoi.soluotMax) {
    endGame(trangthaiVanchoi, 'LOSE', 'MOVES');
  }
}
