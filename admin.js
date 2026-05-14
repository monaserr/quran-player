// ─────────────────────────────────────────
//  ADMIN JS
//  depends on: js/data.js
// ─────────────────────────────────────────

// ── Auth ──────────────────────────────
let CREDS = JSON.parse(localStorage.getItem('admin_creds') || 'null') || { user: 'admin', pass: 'admin123' };

function doLogin() {
  const u = document.getElementById('loginUser').value.trim();
  const p = document.getElementById('loginPass').value;
  if (u === CREDS.user && p === CREDS.pass) {
    document.getElementById('loginScreen').style.display = 'none';
    document.getElementById('app').classList.add('visible');
    initApp();
  } else {
    document.getElementById('loginError').style.display = 'block';
    document.getElementById('loginPass').value = '';
  }
}

function doLogout() {
  document.getElementById('app').classList.remove('visible');
  document.getElementById('loginScreen').style.display = 'flex';
  document.getElementById('loginPass').value = '';
  document.getElementById('loginError').style.display = 'none';
}

document.getElementById('loginPass').addEventListener('keydown', e => { if (e.key === 'Enter') doLogin(); });
document.getElementById('loginUser').addEventListener('keydown', e => { if (e.key === 'Enter') doLogin(); });

// ── Data ──────────────────────────────
function loadSurahs() {
  const s = localStorage.getItem('quran_surahs');
  return s ? JSON.parse(s) : [...DEFAULT_SURAHS];
}
function saveSurahs(data) {
  localStorage.setItem('quran_surahs', JSON.stringify(data));
}

// ── Pages ─────────────────────────────
const PAGE_TITLES = { dashboard: 'لوحة الرئيسية', surahs: 'إدارة السور', settings: 'الإعدادات' };

function showPage(id, el) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.sb-link').forEach(b => b.classList.remove('active'));
  document.getElementById('pg-' + id).classList.add('active');
  document.getElementById('pageTitle').textContent = PAGE_TITLES[id] || '';
  if (el) el.classList.add('active');
  if (id === 'dashboard') renderDashboard();
  if (id === 'surahs')    { curPage = 1; renderTable(); }
  if (id === 'settings')  renderSettings();
}

// ── Dashboard ─────────────────────────
function renderDashboard() {
  const data = loadSurahs();
  document.getElementById('s-total').textContent  = data.length;
  document.getElementById('s-makki').textContent  = data.filter(s => s.type === 'makki').length;
  document.getElementById('s-madani').textContent = data.filter(s => s.type === 'madani').length;
  document.getElementById('s-ayat').textContent   = data.reduce((a, s) => a + s.ayat, 0).toLocaleString();

  const tbody = document.getElementById('recentBody');
  tbody.innerHTML = data.slice(0, 8).map(s => `
    <tr>
      <td><strong>${s.num}</strong></td>
      <td class="tbl-name">سورة ${s.name}</td>
      <td>${s.ayat}</td>
      <td><span class="tag ${s.type}">${s.type === 'makki' ? 'مكية' : 'مدنية'}</span></td>
      <td style="font-size:11px;color:var(--muted)">سورة ${s.name}.mp3</td>
    </tr>
  `).join('');
}

// ── Table ─────────────────────────────
const PER_PAGE = 15;
let curPage = 1;

function getFiltered() {
  let data = loadSurahs();
  const q = document.getElementById('tblSearch').value.trim();
  const t = document.getElementById('typeFilter').value;
  if (q) data = data.filter(s => s.name.includes(q));
  if (t !== 'all') data = data.filter(s => s.type === t);
  return data;
}

function renderTable() {
  const list  = getFiltered();
  const pages = Math.max(1, Math.ceil(list.length / PER_PAGE));
  if (curPage > pages) curPage = 1;
  const slice = list.slice((curPage - 1) * PER_PAGE, curPage * PER_PAGE);

  document.getElementById('tblCount').textContent = `${list.length} سورة`;

  const allData = loadSurahs();
  document.getElementById('tblBody').innerHTML = slice.map(s => {
    const idx = allData.indexOf(s);
    return `
      <tr>
        <td><strong>${s.num}</strong></td>
        <td class="tbl-name">سورة ${s.name}</td>
        <td>${s.ayat}</td>
        <td><span class="tag ${s.type}">${s.type === 'makki' ? 'مكية' : 'مدنية'}</span></td>
        <td style="font-size:11px;color:var(--muted)">سورة ${s.name}.mp3</td>
        <td>
          <div class="row-actions">
            <button class="act edit" onclick="openEdit(${idx})" title="تعديل">✏️</button>
            <button class="act del"  onclick="openDel(${idx})"  title="حذف">🗑️</button>
          </div>
        </td>
      </tr>
    `;
  }).join('');

  renderPagination(pages);
}

function renderPagination(pages) {
  const bar = document.getElementById('pgBar');
  if (pages <= 1) { bar.innerHTML = ''; return; }
  let html = `<button class="pg" onclick="goPage(${curPage - 1})" ${curPage === 1 ? 'disabled' : ''}>←</button>`;
  const s = Math.max(1, curPage - 2), e = Math.min(pages, curPage + 2);
  if (s > 1) html += `<button class="pg" onclick="goPage(1)">1</button>${s > 2 ? '<span style="padding:0 4px;color:var(--muted)">…</span>' : ''}`;
  for (let i = s; i <= e; i++) html += `<button class="pg ${i === curPage ? 'active' : ''}" onclick="goPage(${i})">${i}</button>`;
  if (e < pages) html += `${e < pages - 1 ? '<span style="padding:0 4px;color:var(--muted)">…</span>' : ''}<button class="pg" onclick="goPage(${pages})">${pages}</button>`;
  html += `<button class="pg" onclick="goPage(${curPage + 1})" ${curPage === pages ? 'disabled' : ''}>→</button>`;
  bar.innerHTML = html;
}

function goPage(p) { curPage = p; renderTable(); }

document.getElementById('tblSearch').addEventListener('input', () => { curPage = 1; renderTable(); });
document.getElementById('typeFilter').addEventListener('change', () => { curPage = 1; renderTable(); });

// ── Add / Edit ────────────────────────
let editingIdx = null;

function openAdd() {
  editingIdx = null;
  document.getElementById('modalTitle').textContent = 'إضافة سورة';
  ['fNum', 'fName', 'fAyat'].forEach(id => document.getElementById(id).value = '');
  document.getElementById('fType').value = 'makki';
  openModal('surahModal');
  setTimeout(() => document.getElementById('fNum').focus(), 120);
}

function openEdit(idx) {
  editingIdx = idx;
  const s = loadSurahs()[idx];
  document.getElementById('modalTitle').textContent = 'تعديل سورة';
  document.getElementById('fNum').value  = s.num;
  document.getElementById('fName').value = s.name;
  document.getElementById('fAyat').value = s.ayat;
  document.getElementById('fType').value = s.type;
  openModal('surahModal');
}

function saveSurah() {
  const num  = parseInt(document.getElementById('fNum').value);
  const name = document.getElementById('fName').value.trim();
  const ayat = parseInt(document.getElementById('fAyat').value);
  const type = document.getElementById('fType').value;

  if (!num || !name || !ayat) { toast('يرجى ملء جميع الحقول المطلوبة', 'err'); return; }

  let data = loadSurahs();

  if (editingIdx === null) {
    if (data.find(s => s.num === num)) { toast('رقم السورة موجود مسبقاً', 'err'); return; }
    data.push({ num, name, ayat, type });
    toast('تمت إضافة سورة ' + name, 'ok');
  } else {
    data[editingIdx] = { num, name, ayat, type };
    toast('تم تعديل سورة ' + name, 'ok');
  }

  data.sort((a, b) => a.num - b.num);
  saveSurahs(data);
  closeModal('surahModal');
  renderTable();
  renderDashboard();
}

// ── Delete ────────────────────────────
let deleteIdx = null;

function openDel(idx) {
  deleteIdx = idx;
  const s = loadSurahs()[idx];
  document.getElementById('delName').textContent = 'سورة ' + s.name;
  openModal('delModal');
}

function confirmDel() {
  if (deleteIdx === null) return;
  let data = loadSurahs();
  const name = data[deleteIdx].name;
  data.splice(deleteIdx, 1);
  saveSurahs(data);
  closeModal('delModal');
  renderTable();
  renderDashboard();
  toast('تم حذف سورة ' + name);
  deleteIdx = null;
}

// ── Reset ─────────────────────────────
function resetDefaults() {
  if (!confirm('سيتم حذف كل التعديلات واستعادة القائمة الأصلية. هل أنت متأكد؟')) return;
  saveSurahs([...DEFAULT_SURAHS]);
  renderTable();
  renderDashboard();
  toast('تمت استعادة البيانات الافتراضية', 'ok');
}

// ── Settings ──────────────────────────
function renderSettings() {
  document.getElementById('sys-count').textContent = loadSurahs().length + ' سورة';
}

function changePass() {
  const old  = document.getElementById('oldPass').value;
  const nw   = document.getElementById('newPass').value;
  const conf = document.getElementById('confPass').value;
  if (old !== CREDS.pass)  { toast('كلمة المرور الحالية غير صحيحة', 'err'); return; }
  if (nw.length < 6)       { toast('كلمة المرور الجديدة قصيرة جداً', 'err'); return; }
  if (nw !== conf)          { toast('كلمتا المرور غير متطابقتين', 'err'); return; }
  CREDS.pass = nw;
  localStorage.setItem('admin_creds', JSON.stringify(CREDS));
  closeModal('passModal');
  ['oldPass', 'newPass', 'confPass'].forEach(id => document.getElementById(id).value = '');
  toast('تم تغيير كلمة المرور', 'ok');
}

// ── Modal helpers ─────────────────────
function openModal(id)  { document.getElementById(id).classList.add('open'); }
function closeModal(id) { document.getElementById(id).classList.remove('open'); }

document.querySelectorAll('.overlay').forEach(o => {
  o.addEventListener('click', e => { if (e.target === o) o.classList.remove('open'); });
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') document.querySelectorAll('.overlay.open').forEach(o => o.classList.remove('open'));
});

// ── Toast ─────────────────────────────
let toastTimer;
function toast(msg, type = '') {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.className = 'toast ' + type + ' show';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 3000);
}

// ── Init ──────────────────────────────
function initApp() {
  renderDashboard();
}