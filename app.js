// ─────────────────────────────────────────
//  APP — القرآن الكريم
//  depends on: js/data.js
// ─────────────────────────────────────────

const AUDIO_FOLDER = 'صوتيات';

// ── State ──────────────────────────────
let surahs    = [];
let curIdx    = -1;
let isPlaying = false;
let repeat    = false;
let filter    = 'all';
let view      = 'grid';

// ── DOM refs ───────────────────────────
const audio        = document.getElementById('audio');
const playerBar    = document.getElementById('playerBar');
const playerName   = document.getElementById('playerName');
const playerSub    = document.getElementById('playerSub');
const btnPlay      = document.getElementById('btnPlay');
const btnPrev      = document.getElementById('btnPrev');
const btnNext      = document.getElementById('btnNext');
const btnRepeat    = document.getElementById('btnRepeat');
const progressFill = document.getElementById('progressFill');
const timeElapsed  = document.getElementById('timeElapsed');
const timeDuration = document.getElementById('timeDuration');
const volSlider    = document.getElementById('volSlider');
const progressTrack= document.getElementById('progressTrack');
const gridEl       = document.getElementById('surahsGrid');
const listEl       = document.getElementById('surahsList');
const emptyEl      = document.getElementById('emptyState');
const searchInput  = document.getElementById('searchInput');
const countBadge   = document.getElementById('countBadge');

// ── Helpers ────────────────────────────
function fmtTime(s) {
  if (!s || isNaN(s)) return '0:00';
  const m = Math.floor(s / 60);
  const sec = String(Math.floor(s % 60)).padStart(2, '0');
  return `${m}:${sec}`;
}

function loadData() {
  const saved = localStorage.getItem('quran_surahs');
  return saved ? JSON.parse(saved) : [...DEFAULT_SURAHS];
}

function getFiltered() {
  let list = surahs;
  if (filter !== 'all') list = list.filter(s => s.type === filter);
  const q = searchInput.value.trim();
  if (q) list = list.filter(s => s.name.includes(q));
  return list;
}

// ── Render ─────────────────────────────
function render() {
  surahs = loadData();
  const list = getFiltered();

  emptyEl.classList.toggle('visible', list.length === 0);
  countBadge.textContent = list.length + ' سورة';

  if (view === 'grid') renderGrid(list);
  else renderList(list);
}

function renderGrid(list) {
  gridEl.innerHTML = list.map(s => {
    const idx = surahs.indexOf(s);
    const active = idx === curIdx ? 'is-playing' : '';
    return `
      <div class="surah-card ${active}" data-idx="${idx}">
        <div class="card-num">${s.num}</div>
        <div class="card-body">
          <span class="card-name">سورة ${s.name}</span>
          <div class="card-meta">
            <span class="card-ayat">${s.ayat} آية</span>
            <span class="tag ${s.type}">${s.type === 'makki' ? 'مكية' : 'مدنية'}</span>
          </div>
        </div>
        <span class="card-arrow">${idx === curIdx && isPlaying ? '⏸' : '▶'}</span>
      </div>
    `;
  }).join('');

  gridEl.querySelectorAll('.surah-card').forEach(card => {
    card.addEventListener('click', () => {
      const idx = parseInt(card.dataset.idx);
      if (idx === curIdx) togglePlay();
      else playSurah(idx);
    });
  });
}

function renderList(list) {
  listEl.innerHTML = list.map(s => {
    const idx = surahs.indexOf(s);
    const active = idx === curIdx ? 'is-playing' : '';
    return `
      <div class="list-row ${active}" data-idx="${idx}">
        <span class="list-num">${s.num}</span>
        <span class="list-name">سورة ${s.name}</span>
        <span class="list-ayat">${s.ayat} آية</span>
        <span class="tag ${s.type}">${s.type === 'makki' ? 'مكية' : 'مدنية'}</span>
        <span class="list-play">${idx === curIdx && isPlaying ? '⏸' : '▶'}</span>
      </div>
    `;
  }).join('');

  listEl.querySelectorAll('.list-row').forEach(row => {
    row.addEventListener('click', () => {
      const idx = parseInt(row.dataset.idx);
      if (idx === curIdx) togglePlay();
      else playSurah(idx);
    });
  });
}

// ── Playback ───────────────────────────
function playSurah(idx) {
  if (idx < 0 || idx >= surahs.length) return;
  curIdx = idx;
  const s = surahs[idx];
  audio.src = `${AUDIO_FOLDER}/${String(s.num).padStart(3, '0')}.mp3`;
  audio.load();
  audio.play();
  isPlaying = true;

  playerBar.classList.add('visible');
  playerName.textContent = 'سورة ' + s.name;
  playerSub.textContent  = `السورة ${s.num}  •  ${s.ayat} آية  •  ${s.type === 'makki' ? 'مكية' : 'مدنية'}`;
  btnPlay.textContent = '⏸';

  render();
}

function togglePlay() {
  if (!audio.src) return;
  if (isPlaying) {
    audio.pause();
    isPlaying = false;
    btnPlay.textContent = '▶';
  } else {
    audio.play();
    isPlaying = true;
    btnPlay.textContent = '⏸';
  }
  render();
}

// ── Player events ──────────────────────
btnPlay.addEventListener('click', togglePlay);

btnPrev.addEventListener('click', () => {
  if (curIdx > 0) playSurah(curIdx - 1);
});

btnNext.addEventListener('click', () => {
  if (curIdx < surahs.length - 1) playSurah(curIdx + 1);
});

btnRepeat.addEventListener('click', () => {
  repeat = !repeat;
  audio.loop = repeat;
  btnRepeat.classList.toggle('active', repeat);
});

audio.addEventListener('timeupdate', () => {
  const pct = audio.duration ? (audio.currentTime / audio.duration) * 100 : 0;
  progressFill.style.width = pct + '%';
  timeElapsed.textContent  = fmtTime(audio.currentTime);
  timeDuration.textContent = fmtTime(audio.duration);
});

audio.addEventListener('ended', () => {
  if (!repeat) {
    if (curIdx < surahs.length - 1) {
      playSurah(curIdx + 1);
    } else {
      isPlaying = false;
      btnPlay.textContent = '▶';
      render();
    }
  }
});

progressTrack.addEventListener('click', e => {
  if (!audio.duration) return;
  const rect = progressTrack.getBoundingClientRect();
  audio.currentTime = ((e.clientX - rect.left) / rect.width) * audio.duration;
});

volSlider.addEventListener('input', e => {
  audio.volume = e.target.value / 100;
});

audio.volume = 0.8;

// ── Filters & view ─────────────────────
document.querySelectorAll('.filter-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    filter = btn.dataset.filter;
    document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    render();
  });
});

document.querySelectorAll('.view-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    view = btn.dataset.view;
    document.querySelectorAll('.view-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    gridEl.classList.toggle('hidden',  view !== 'grid');
    listEl.classList.toggle('visible', view === 'list');
    render();
  });
});

searchInput.addEventListener('input', render);

// ── Cross-tab sync (admin changes) ─────
window.addEventListener('storage', e => {
  if (e.key === 'quran_surahs') render();
});

// ── Init ───────────────────────────────
render();