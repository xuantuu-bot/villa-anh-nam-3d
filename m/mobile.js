// Giao diện điện thoại dùng chung. Nạp trong <head>, trước mã của mô hình.
// Mô hình gọi: MOB.reg(cam, ctl, cv), MOB.fit(làMặtBằng), MOB.tap(e), MOB.slop(e), MOB.floor('T2').
{
const mq = matchMedia('(max-width:760px),(max-height:500px) and (pointer:coarse)');
const $ = i => document.getElementById(i);
// khi mở trong app thư viện: theo giao diện sáng/tối của app
try { const t = parent !== window && parent.document.documentElement.dataset.theme; if(t) document.documentElement.dataset.theme = t; } catch {}
let cam, ctl, cv, cover = 0, fingers = 0, pickFloor = null;
function place(){
  if(!cam) return; const w = cv.clientWidth, h = cv.clientHeight; if(!w || !h) return;
  if(cover) cam.setViewOffset(w, h, 0, cover / 2, w, h); else { if(cam.view) cam.clearViewOffset(); cam.aspect = w / h; cam.updateProjectionMatrix(); }
}
window.MOB = {
  reg(a, b, c){ cam = a; ctl = b; cv = c; },
  // màn hình dọc: lùi camera để thấy trọn nhà
  fit(top){ const k = Math.min(2.5, Math.max(1, (top ? .85 : 1.12) * (cv.clientHeight || 1) / (cv.clientWidth || 1))); if(!mq.matches || k === 1) return; cam.position.sub(ctl.target).multiplyScalar(k).add(ctl.target); ctl.update(); },
  tap(e){ fingers = e.isPrimary ? 1 : fingers + 1; return fingers > 1 ? null : [e.clientX, e.clientY]; },
  slop: e => e.pointerType === 'touch' ? 10 : 4,
  floor(f){ if(mq.matches && pickFloor) pickFloor(f); }
};
document.addEventListener('DOMContentLoaded', () => {
const aside = document.querySelector('aside'), main = document.querySelector('main');
const NAME = {lop:'Tầng và lớp hiển thị', mach:'Mạch theo tủ', tu:'Tủ điện', cap:'Tuyến cáp', tb:'Thiết bị theo phòng', cat:'Mặt cắt', loi:'Cần kiểm tra', so:'Số liệu', info:'Đang chọn'};
const TAB = {lop:'Tầng, lớp', mach:'Mạch', tu:'Tủ điện', cap:'Tuyến cáp', tb:'Thiết bị', cat:'Mặt cắt', loi:'Kiểm tra', so:'Số liệu'};
const ICON = {lop:'M12 3l9 5-9 5-9-5zM3 12.500l9 5 9-5M3 17l9 5 9-5', mach:'M13 2L5 14h6l-1 8 8-12h-6z', tu:'M5 3h14v18H5zM5 9h14M9 6h.1M9 13h6M9 17h6', cap:'M4 6h7a4 4 0 0 1 4 4v4a4 4 0 0 0 4 4h1M4 6v.1M20 18v.1', tb:'M4 11h16v3a6 6 0 0 1-6 6h-4a6 6 0 0 1-6-6zM7 11V5a2 2 0 0 1 4 0', cat:'M4 20V8l8-5 8 5v12zM2 13h20', loi:'M12 3l10 18H2zM12 10v5M12 18v.1', so:'M4 20h16M6 20v-7M12 20V5M18 20v-10'};
const OWNER = {floors:'lop', kinds:'lop', systems:'lop', layers:'lop', mats:'lop', info:'info', circs:'mach', ekinds:'lop', plist:'tu', rlist:'cap', fixtures:'tb', sects:'cat', cutOn:'cat', issues:'loi', aissues:'loi', wissues:'loi', clashes:'loi', cmp:'loi', wchk:'loi'};
// gom các mục của cột trái thành từng bảng, giữ nguyên thứ tự trên máy tính
const blocks = [[]];
[...aside.children].forEach(n => { if(n.tagName === 'H2' || n.tagName === 'DETAILS') blocks.push([]); blocks[blocks.length - 1].push(n); });
const have = new Set();
blocks.filter(b => b.length).forEach(b => {
  const id = Object.keys(OWNER).find(i => b.some(n => n.id === i || n.querySelector('#' + i)));
  const sec = document.createElement('section'); sec.dataset.p = OWNER[id] || 'so'; if(window.APP_MODE && sec.dataset.p === 'loi') sec.className = 'an'; else have.add(sec.dataset.p);
  aside.append(sec); sec.append(...b); if(sec.dataset.p === 'info') b[0].classList.add('dsk');
});
const nav = document.createElement('nav'); nav.className = 'mob'; nav.setAttribute('aria-label', 'Bảng điều khiển');
nav.innerHTML = Object.keys(TAB).filter(p => have.has(p)).map(p => `<button data-p="${p}" aria-expanded="false"><svg viewBox="0 0 24 24"><path d="${ICON[p]}"/></svg>${TAB[p]}</button>`).join('');
document.body.append(nav);
const grab = document.createElement('div'); grab.className = 'mob grab'; grab.innerHTML = '<button hidden>‹ Danh sách</button><span></span><button>Đóng</button>'; aside.prepend(grab);
const [back, title, close] = grab.children;
let open = null, from = null; const pos = {};
function show(p){
  if(open) pos[open] = aside.scrollTop;
  from = p === 'info' && open && open !== 'info' ? open : p === 'info' ? from : null;
  const same = p === open; open = p; aside.classList.toggle('open', !!p); back.hidden = !from;
  if(p){ title.textContent = NAME[p]; aside.querySelectorAll('section').forEach(s => s.classList.toggle('on', s.dataset.p === p)); if(!same || p === 'info') aside.scrollTop = p === 'info' ? 0 : pos[p] || 0; }
  nav.querySelectorAll('button').forEach(b => b.setAttribute('aria-expanded', b.dataset.p === (from || p)));
  cover = p && mq.matches ? aside.offsetHeight : 0; place();
}
nav.addEventListener('click', e => { const b = e.target.closest('button'); if(b) show(open === b.dataset.p ? null : b.dataset.p); });
close.addEventListener('click', () => show(null)); back.addEventListener('click', () => show(from));
let y0 = null;
grab.addEventListener('pointerdown', e => y0 = e.clientY);
addEventListener('pointerup', e => { if(y0 !== null && e.clientY - y0 > 30) show(null); y0 = null; });
addEventListener('pointercancel', () => y0 = null);
new MutationObserver(() => { if(!mq.matches) return; if($('info').querySelector('b')) show('info'); else if(open === 'info') show(null); }).observe($('info'), {childList: true});
new ResizeObserver(() => { if(open && mq.matches){ cover = aside.offsetHeight; place(); } }).observe(aside);
new ResizeObserver(() => { if(!mq.matches) cover = 0; else if(open) cover = aside.offsetHeight; place(); }).observe($('cv'));

// chọn nhanh một tầng: bấm hộ các nút tầng sẵn có của mô hình
const only = document.createElement('div'), chip = document.createElement('button'); only.className = 'mob'; only.id = 'only'; chip.id = 'chip'; chip.className = 'mob'; chip.hidden = true; main.append(chip);
const fb = () => [...$('floors').querySelectorAll('button')], isOn = b => b.getAttribute('aria-pressed') === 'true';
const LAB = {T1:'Tầng 1', T2:'Tầng 2', T3:'Tầng 3', M:'Mái'}; let sel = 'all';
const want = k => fb().map(b => b.dataset.k).filter(x => k === 'all' || x === k || k === 'M' && x === 'TUM');
function mark(){
  const on = fb().filter(isOn).map(b => b.dataset.k).join();
  sel = ['all', ...Object.keys(LAB)].find(k => want(k).join() === on) || null;
  only.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === sel));
  chip.hidden = !sel || sel === 'all'; if(!chip.hidden) chip.textContent = 'Chỉ xem ' + LAB[sel].toLowerCase() + ' · Hiện cả nhà';
}
const pick = k => { const w = want(k); if(!w.length) return; fb().forEach(b => { if(isOn(b) !== w.includes(b.dataset.k)) b.click(); }); mark(); };
pickFloor = f => pick(f === 'TUM' ? 'M' : f);
function build(){
  if(!fb().length) return false;
  only.innerHTML = '<h2>Chỉ xem</h2><div class="row"><button class="t" data-k="all">Cả nhà</button>' + Object.keys(LAB).filter(k => want(k).length).map(k => `<button class="t" data-k="${k}">${LAB[k]}</button>`).join('') + '</div>';
  aside.querySelector('section[data-p=lop]').prepend(only); mark(); return true;
}
if(!build()){ const mo = new MutationObserver(() => { if(build()) mo.disconnect(); }); mo.observe($('floors'), {childList: true}); }
only.addEventListener('click', e => { const b = e.target.closest('button'); if(b) pick(b.dataset.k); });
$('floors').addEventListener('click', () => setTimeout(mark)); chip.addEventListener('click', () => pick('all'));

const hint = document.querySelector('.hint'), desk = hint.textContent;
const setHint = () => { hint.textContent = mq.matches ? '1 ngón: xoay · 2 ngón: phóng to, dời' : desk; }; setHint(); mq.addEventListener('change', setHint);
$('cv').addEventListener('pointerdown', () => mq.matches && hint.classList.add('off'));
});
}
