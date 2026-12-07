import { trangthaiTrochoi, getMatchedPairs } from './state.js';

const khuvucchoigame = document.querySelector('.board');
const soCapdaghep = document.querySelector('#pairs');
const soLuotdadi = document.querySelector('#moves');
const thoigianconlai = document.querySelector('#timer');
const kyluc = document.querySelector('#best-score');
const streak = document.querySelector('#streak');
const goiy = document.querySelector('#hint');
const nutbatdau = document.querySelector('#start-btn');
const nuttamdung = document.querySelector('#pause-btn');
const nutAmthanh = document.querySelector('#mute-btn');
const labelnutAmthanh = document.querySelector('#mute-label');
const bieutuongBatTieng = nutAmthanh.querySelector('.sound-wave');
const bieutuongTatTieng = nutAmthanh.querySelector('.sound-slash');
const vungThongbao = document.querySelector('#live-region');
const hopthoai = document.querySelector('#modal');
const tieudeHopthoai = document.querySelector('#modal-title');
const noidungHopthoai = document.querySelector('#modal-message');
const thongtinHopthoai = document.querySelector('#modal-meta');
const nutchoilai = document.querySelector('#play-again-btn');

const cacgoiy = {
  [trangthaiTrochoi.IDLE]: 'Chọn thẻ bất kỳ để bắt đầu · 8 cặp trong 20 lượt & 60s',
  [trangthaiTrochoi.PLAYING]: 'Tìm 8 cặp giống nhau · Mũi tên + Enter để chơi bằng phím',
  [trangthaiTrochoi.PAUSED]: 'Đang tạm dừng · Nhấn Tiếp tục để chơi tiếp',
  [trangthaiTrochoi.GAME_OVER]: 'Ván đã kết thúc · Nhấn Chơi lại để bắt đầu ván mới',
};

let danhsachCardhienthi = [];

function getCardLabel(card, index, dangXemdapan) {
  if (card.isMatched) return `Thẻ ${index + 1}: Đã ghép ${card.value}`;
  if (card.isFlipped || dangXemdapan) return `Thẻ ${index + 1}: ${card.value}`;
  return `Thẻ ${index + 1}: Úp`;
}

function updateCards(trangthaiVanchoi, dangTamdung) {
  trangthaiVanchoi.cards.forEach((card, index) => {
    const Cardhienthi = danhsachCardhienthi[index];
    if (!Cardhienthi) return;

    const dangXemdapan = trangthaiVanchoi.ketqua === 'LOSE' && !card.isMatched;
    Cardhienthi.classList.toggle('flipped', card.isFlipped);
    Cardhienthi.classList.toggle('matched', card.isMatched);
    Cardhienthi.classList.toggle('revealed', dangXemdapan);
    Cardhienthi.disabled = dangTamdung;
    Cardhienthi.tabIndex = index === trangthaiVanchoi.focusedIndex ? 0 : -1;
    Cardhienthi.setAttribute('aria-label', getCardLabel(card, index, dangXemdapan));
  });
}

function updateModal(trangthaiVanchoi, stats, tongsoCardx2daghep, tongsoCardx2, moHopthoai) {
  if (trangthaiVanchoi.status !== trangthaiTrochoi.GAME_OVER) {
    closeModal();
    return;
  }
  if (!moHopthoai) return;

  if (trangthaiVanchoi.ketqua === 'WIN') {
    tieudeHopthoai.textContent = '🎉 Bạn đã thắng!';
    noidungHopthoai.textContent = `Hoàn thành trong ${trangthaiVanchoi.moves} lượt (còn ${trangthaiVanchoi.timeLeft}s).`;
  } else {
    tieudeHopthoai.textContent = '😢 Bạn đã thua!';
    const lydo =
      trangthaiVanchoi.lydothuacuoc === 'TIME'
        ? 'Hết thời gian!'
        : `Hết ${trangthaiVanchoi.soluotMax} lượt!`;
    noidungHopthoai.textContent = `${lydo} Bạn ghép được ${tongsoCardx2daghep}/${tongsoCardx2} cặp.`;
  }

  const KyLucMoi = trangthaiVanchoi.isNewRecord ? 'Kỷ lục mới! · ' : '';
  thongtinHopthoai.textContent = `${KyLucMoi}Thắng ${stats.gamesWon}/${stats.gamesPlayed} ván`;

  if (!hopthoai.open) hopthoai.showModal();
  nutchoilai.focus();
}

export function initBoard(cards) {
  khuvucchoigame.innerHTML = '';
  danhsachCardhienthi = cards.map((card) => {
    const nutThe = document.createElement('button');
    nutThe.type = 'button';
    nutThe.className = 'card';
    nutThe.dataset.id = card.id;
    nutThe.innerHTML =
      '<span class="card-inner">' +
      '<span class="card-face card-back" aria-hidden="true">✦</span>' +
      `<span class="card-face card-front" aria-hidden="true">${card.value}</span>` +
      '</span>';
    khuvucchoigame.appendChild(nutThe);
    return nutThe;
  });
}

export function updateTimer(trangthaiVanchoi) {
  thoigianconlai.textContent = `Thời gian: ${trangthaiVanchoi.timeLeft}s`;
  thoigianconlai.classList.toggle(
    'urgent',
    trangthaiVanchoi.status === trangthaiTrochoi.PLAYING && trangthaiVanchoi.timeLeft <= 10
  );
}

export function renderGame(trangthaiVanchoi, stats, moHopthoai = false) {
  const tongsoCardx2 = trangthaiVanchoi.cards.length / 2;
  const tongsoCardx2daghep = getMatchedPairs(trangthaiVanchoi);
  const dangTamdung = trangthaiVanchoi.status === trangthaiTrochoi.PAUSED;

  soCapdaghep.textContent = `Cặp: ${tongsoCardx2daghep} / ${tongsoCardx2}`;
  soLuotdadi.textContent = `Lượt: ${trangthaiVanchoi.moves} / ${trangthaiVanchoi.soluotMax}`;
  soLuotdadi.classList.toggle(
    'urgent',
    trangthaiVanchoi.status === trangthaiTrochoi.PLAYING &&
      trangthaiVanchoi.soluotMax - trangthaiVanchoi.moves <= 3
  );
  updateTimer(trangthaiVanchoi);

  kyluc.textContent =
    stats.bestMoves === null ? 'Kỷ lục: Chưa có' : `Kỷ lục: ${stats.bestMoves} lượt`;
  streak.textContent = `Chuỗi thắng: ${stats.currentStreak}`;
  goiy.textContent = cacgoiy[trangthaiVanchoi.status];

  nutbatdau.textContent = trangthaiVanchoi.status === trangthaiTrochoi.IDLE ? 'Bắt đầu' : 'Chơi lại';
  nuttamdung.hidden =
    trangthaiVanchoi.status !== trangthaiTrochoi.PLAYING &&
    trangthaiVanchoi.status !== trangthaiTrochoi.PAUSED;
  nuttamdung.textContent = dangTamdung ? 'Tiếp tục' : 'Tạm dừng';
  nuttamdung.classList.toggle('is-active', dangTamdung);

  khuvucchoigame.classList.toggle('is-paused', dangTamdung);
  updateCards(trangthaiVanchoi, dangTamdung);
  updateModal(trangthaiVanchoi, stats, tongsoCardx2daghep, tongsoCardx2, moHopthoai);
}

export function closeModal() {
  if (hopthoai.open) hopthoai.close();
}

export function renderMute(tattieng) {
  nutAmthanh.setAttribute('aria-pressed', String(tattieng));
  nutAmthanh.classList.toggle('is-active', tattieng);
  labelnutAmthanh.textContent = tattieng ? 'Âm thanh: Tắt' : 'Âm thanh: Bật';
  bieutuongBatTieng.toggleAttribute('hidden', tattieng);
  bieutuongTatTieng.toggleAttribute('hidden', !tattieng);
}

export function announce(noidung) {
  vungThongbao.textContent = '';
  requestAnimationFrame(() => {
    vungThongbao.textContent = noidung;
  });
}

export function triggerShake(danhsachCardIDs) {
  danhsachCardIDs.forEach((id) => {
    const Cardhienthi = danhsachCardhienthi[id];
    if (!Cardhienthi) return;
    Cardhienthi.classList.remove('shake');
    Cardhienthi.getBoundingClientRect();
    Cardhienthi.classList.add('shake');
    Cardhienthi.addEventListener('animationend', () => Cardhienthi.classList.remove('shake'), {
      once: true,
    });
  });
}

export function focusCard(index) {
  danhsachCardhienthi.forEach((Cardhienthi, i) => {
    Cardhienthi.tabIndex = i === index ? 0 : -1;
  });
  danhsachCardhienthi[index]?.focus();
}
