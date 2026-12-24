// Dựng hình: đọc dữ liệu trong m/*.json, gộp mỗi (lớp, tầng) thành một lưới để máy nhẹ.
// Mỗi cấu kiện là một "item": {t tên, r [[nhãn, giá trị]], L lớp, f tầng, k khóa cùng loại, c mạch, len m, area m², seg đoạn tim (ống, dây)}
// chế độ nhẹ cho điện thoại: chỉ tải bộ môn đang xem, hình ít cạnh hơn, không bóng đổ. Mặc định bật khi màn hình nhỏ và dùng ngón tay
const NHE = (() => { let v = /^nhe=(\d)$/.exec(window.name)?.[1]; try { v ??= JSON.parse(localStorage.getItem('villa3d.nhe')); } catch {} return v != null ? !!+v : matchMedia('((max-width:860px) or (max-height:500px)) and (pointer:coarse)').matches || navigator.deviceMemory < 4; })();
const LOP = {
  tuong:['Kiến trúc','Tường xây','#e9e4da'], cua:['Kiến trúc','Cửa, kính','#6f8c99'], vuon:['Kiến trúc','Sân vườn (minh họa)','#8fa872'],
  san:['Kết cấu','Sàn','#b9c0c7'], dam:['Kết cấu','Dầm','#8d99a6'], cot:['Kết cấu','Cột, vách','#6a7683'], thang:['Kết cấu','Thang bộ','#b5651d'],
  latsan:['Hoàn thiện','Lát sàn','#c9ab7e'], optuong:['Hoàn thiện','Ốp tường','#5e93a8'], da:['Hoàn thiện','Đá bếp, bậc, thang','#a8916f'],
  tran:['Trần','Tấm trần','#e3dccd'], trung:['Trần','Giật cấp, mặt dựng, hộp rèm','#cfc6b4'], xuong:['Trần','Khung xương (đề xuất)','#8895a3'], ty:['Trần','Ty treo (đề xuất)','#5c6670'], trden:['Trần','Đèn gắn trần','#ffb300'],
  CW:['Cấp nước','Nước lạnh','#1c7ed6'], HW:['Cấp nước','Nước nóng','#e03131'], HWR:['Cấp nước','Hồi nước nóng','#f08c00'], CB:['Cấp nước','Cấp bồn mái','#0c8599'], TC:['Cấp nước','Tưới cây, vòi rửa','#2f9e44'], HT:['Cấp nước','Hạ tầng, hồ bơi','#7048e8'], VEN:['Cấp nước','uPVC chờ bơm','#868e96'], tb:['Cấp nước','Thiết bị vệ sinh, bếp','#d5d8dc'], dao:['Cấp nước','Thân tủ đảo bếp (minh họa)','#b08968'], mong:['Cấp nước','Máng ống, giá đỡ trên mái','#adb5bd'],
  SP:['Thoát nước','Thoát xí SP','#8d5524'], WP:['Thoát nước','Thoát rửa, sàn WP','#2b8a3e'], VP:['Thoát nước','Thông hơi VP','#c2255c'], RP:['Thoát nước','Thoát mưa RP','#1c7ed6'], ho:['Thoát nước','Hố ga, hầm','#8d6e63'],
  den:['Điện','Đèn','#ffb300'], ct:['Điện','Công tắc','#d6372b'], oc:['Điện','Ổ cắm','#1f6fd6'], dn:['Điện','Điện nhẹ','#8e24aa'], tu:['Điện','Tủ điện','#e8772e'], capc:['Điện','Cáp chính giữa các tủ','#c2410c'], daydl:['Điện','Dây chiếu sáng','#ff9800'], dayoc:['Điện','Dây ổ cắm','#2f8be0'], daynp:['Điện','Dây nguồn chờ','#00897b'], dnday:['Điện','Dây điện nhẹ (Cat6)','#8e24aa'], hop:['Điện','Hộp nối dây','#495057'], tdat:['Điện','Tiếp địa hệ điện, điện nhẹ','#5c940d'], pin:['Điện','Pin mặt trời trên mái','#1c3d6e'],
  svden:['Điện sân vườn','Đèn sân vườn, ngoài nhà','#ffb300'], svct:['Điện sân vườn','Cụm công tắc','#d6372b'], svoc:['Điện sân vườn','Ổ cắm, nguồn chờ','#1f6fd6'], svday:['Điện sân vườn','Dây và ống luồn','#2b8a3e'],
  cskim:['Chống sét','Kim thu sét, cột','#e8590c'], cscap:['Chống sét','Cáp thoát sét','#d9480f'], cscoc:['Chống sét','Bãi cọc tiếp địa chống sét','#b87333'], csspd:['Chống sét','SPD chống sét lan truyền','#c92a2a'], pinlt:['Điện','Pin lưu trữ','#868e96'], csden:['Chống sét','Dây nối đất vỏ tủ, thiết bị','#2f9e44'], csvung:['Chống sét','Vùng bảo vệ','#fab005'],
  cam:['Camera','Camera','#212529'], camday:['Camera','Cáp mạng, hộp nối','#0ca678'], camv:['Camera','Vùng quan sát','#15aabf'],
  dhmay:['Điều hòa (sơ bộ)','Dàn lạnh','#ae3ec9'], dhcap:['Điều hòa (sơ bộ)','Ống gió cấp','#339af0'], dhhoi:['Điều hòa (sơ bộ)','Ống gió hồi','#f08c4a'], dhmg:['Điều hòa (sơ bộ)','Miệng gió, nắp thăm','#0b7285'],
};
const TANG = {N:'Ngoài nhà, ngầm', T1:'Tầng 1', T2:'Tầng 2', T3:'Tầng 3', M:'Mái', TR:'Trục đứng'};
const FFL = {T1:800, T2:5300, T3:9100};
const items = [], lo = {};       // lo['lớp|tầng'] = {mesh, edge, rg}
const V3 = (x, y, z) => new THREE.Vector3(x/1000, z/1000, -y/1000);
const caoDo = z => (z >= 0 ? '+' : '−') + (Math.abs(z)/1000).toFixed(3) + ' m';
const so = (v, d = 1) => v.toLocaleString('vi-VN', {minimumFractionDigits:d, maximumFractionDigits:d});
{
const UP = new THREE.Vector3(0, 1, 0), raw = {};
const lin = {}; const col = c => lin[c] || (lin[c] = new THREE.Color(c).convertSRGBToLinear());
const goc = (L, f) => raw[L+'|'+f] || (raw[L+'|'+f] = {p:[], n:[], c:[], o:[], e:[], rg:[]});
window.themItem = o => { o.i = items.length; items.push(o); return o; };
// thêm một hình khối vào lớp; canh = góc để vẽ nét viền; ong = [bán kính, trục a, trục b] để vẽ dày khi nhìn xa
function them(it, geo, mau, {canh, ong, mx} = {}){
  const R = goc(it.L, it.f); if(mx) geo.applyMatrix4(mx);
  if(canh){ const e = new THREE.EdgesGeometry(geo, canh).attributes.position.array; for(let i = 0; i < e.length; i++) R.e.push(e[i]); }
  const g = geo.index ? geo.toNonIndexed() : geo, P = g.attributes.position, N = g.attributes.normal, c = col(mau), s = R.p.length/3;
  for(let i = 0; i < P.count; i++){
    R.p.push(P.getX(i), P.getY(i), P.getZ(i)); R.n.push(N.getX(i), N.getY(i), N.getZ(i)); R.c.push(c.r, c.g, c.b);
    R.o.push(ong || 9);
  }
  R.rg.push([s, P.count, it.i]);
  if(g !== geo) g.dispose(); geo.dispose();
}
const hinh = P => { const s = new THREE.Shape(); P.forEach((p, i) => i ? s.lineTo(p[0]/1000, p[1]/1000) : s.moveTo(p[0]/1000, p[1]/1000)); return s; };
function khoi(P, holes, z0, h){ const s = hinh(P); (holes || []).forEach(q => s.holes.push(hinh(q))); const g = new THREE.ExtrudeGeometry(s, {depth:h/1000, bevelEnabled:false}); g.rotateX(-Math.PI/2); g.translate(0, z0/1000, 0); return g; }
function hop(cx, cy, cz, l, h, d, a){ const g = new THREE.BoxGeometry(l/1000, h/1000, d/1000); g.rotateY(a); const p = V3(cx, cy, cz); g.translate(p.x, p.y, p.z); return g; }
function ong(a, b, r, n = 9, r2){ const d = b.clone().sub(a), L = Math.max(d.length(), 1e-4), g = new THREE.CylinderGeometry(r2 ?? r, r, L, NHE ? (r < .02 ? 4 : r > .05 ? 8 : 6) : n, 1, NHE && r < .02); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.multiplyScalar(1/L))); g.translate((a.x+b.x)/2, (a.y+b.y)/2, (a.z+b.z)/2); return g; }
const it_ = (v, m) => Math.min(v, m), T3 = !NHE ? THREE : {...THREE, // thiết bị vệ sinh ít cạnh hơn
  CylinderGeometry:function(a, b, h, n, ...r){ return new THREE.CylinderGeometry(a, b, h, it_(n || 8, 10), ...r); }, SphereGeometry:function(r, a, b, ...c){ return new THREE.SphereGeometry(r, it_(a || 8, 10), it_(b || 6, 7), ...c); },
  LatheGeometry:function(p, n, ...c){ return new THREE.LatheGeometry(p, it_(n || 12, 16), ...c); }, TorusGeometry:function(r, t, a, b, ...c){ return new THREE.TorusGeometry(r, t, it_(a || 8, 5), it_(b || 6, 14), ...c); },
  TubeGeometry:function(p, n, r, a, ...c){ return new THREE.TubeGeometry(p, it_(n || 12, 12), r, it_(a || 8, 6), ...c); }, ExtrudeGeometry:function(s, o){ return new THREE.ExtrudeGeometry(s, {...o, curveSegments:it_(o.curveSegments || 12, 6)}); }};
const cau = (p, r) => { const g = NHE ? new THREE.SphereGeometry(r, 6, 4) : new THREE.SphereGeometry(r, 8, 6); g.translate(p.x, p.y, p.z); return g; };
const dt = P => { let a = 0; P.forEach((p, i) => { const q = P[(i+1) % P.length]; a += p[0]*q[1] - q[0]*p[1]; }); return Math.abs(a)/2e6; };
const tamP = P => { const n = P.length; return [P.reduce((s, p) => s + p[0], 0)/n, P.reduce((s, p) => s + p[1], 0)/n]; };
const J = async f => { const r = await fetch('m/' + f + '.json'); if(!r.ok) throw new Error('không đọc được ' + f); return r.json(); };
const DL = {}; window.DL = DL;

// chuyển dữ liệu gộp thành lưới three.js
function xong(){
  for(const k in raw){ const R = raw[k]; delete raw[k]; if(!R.p.length) continue;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(R.p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(Int8Array.from(R.n, v => Math.round(v*127)), 3, true)); g.setAttribute('color', new THREE.BufferAttribute(Uint16Array.from(R.c, v => Math.round(v*65535)), 3, true)); g.setAttribute('aR', new THREE.Float32BufferAttribute(R.o, 1));
    let e = null; if(R.e.length){ e = new THREE.BufferGeometry(); e.setAttribute('position', new THREE.Float32BufferAttribute(R.e, 3)); }
    window.napLop(k, g, e, R.rg);
  }
}
const TF = f => ({TUM:'M', GIUA:'T1', CT:'T1'}[f] || f);

async function kienTruc(){
  const [M, A, KT] = await Promise.all([J('model'), J('arch'), J('kiemtra').catch(() => null)]); DL.M = M; DL.A = A; DL.KT = KT;
  M.slabs.forEach(s => { const a = dt(s.outer) - (s.holes || []).reduce((x, h) => x + dt(h), 0);
    const it = themItem({t:'Sàn dày ' + s.t, r:[['Mặt trên', caoDo(s.top)], ['Diện tích', so(a, 2) + ' m²']], L:'san', f:TF(s.floor), k:'san|'+s.t, area:a}); them(it, khoi(s.outer, s.holes, s.top - s.t, s.t), LOP.san[2], {canh:25}); });
  M.beams.forEach(b => { const dx = b.q[0]-b.p[0], dy = b.q[1]-b.p[1], l = Math.hypot(dx, dy);
    const it = themItem({t:'Dầm ' + b.name + ' ' + b.b + 'x' + b.h, r:[['Đỉnh dầm', caoDo(b.top)], ['Đáy dầm', caoDo(b.top - b.h)], ['Chiều dài tim', so(l/1000, 2) + ' m']], L:'dam', f:TF(b.floor), k:'dam|'+b.b+'x'+b.h, len:l/1000});
    them(it, hop((b.p[0]+b.q[0])/2, (b.p[1]+b.q[1])/2, b.top - b.h/2, l, b.h, b.b, Math.atan2(dy, dx)), LOP.dam[2], {canh:25}); });
  M.columns.forEach(c => { const f = c.z1 <= 5300 ? 'T1' : c.z1 <= 9100 ? 'T2' : c.z1 <= 12900 ? 'T3' : 'M', h = (c.z1 - c.z0)/1000;
    const it = themItem({t:(c.size === '250x1700' ? 'Vách ' : 'Cột ') + c.name + ' ' + c.size, r:[['Chân', caoDo(c.z0)], ['Đỉnh', caoDo(c.z1)], ['Chiều cao', so(h, 2) + ' m']], L:'cot', f, k:'cot|'+c.size, len:h}); them(it, khoi(c.pts, [], c.z0, c.z1 - c.z0), LOP.cot[2], {canh:25}); });
  M.stairs.forEach(s => { const it = themItem({t:'Thang bộ ' + s.st.replace('T1-T2', 'tầng 1 lên 2').replace('T2-T3', 'tầng 2 lên 3'), r:[['Mặt bậc', caoDo(s.top)]], L:'thang', f:s.st.slice(0, 2), k:'thang|'+s.st}); them(it, khoi(s.poly, [], s.bot, s.top - s.bot), LOP.thang[2], {canh:25}); });
  const AW = DL.AW = archWalls(M, A), go = new Set(['1A', '1A.1', '1A.2', '1B']);
  AW.pieces.forEach(p => { if(p.zb == null || p.zt - p.zb < 1) return;
    const it = themItem({t:(p.name || 'Tường').replace(/^[\w.]+?\.(?=[A-ZĐa-z])/, '').replace(/^Tuong/i, 'Tường').replace(/duoi/g, 'dưới').replace(/\bsan\b/g, 'sàn').replace(/\bdam\b/g, 'dầm').replace(/\bcua\b/g, 'cửa').replace(/\bb(\d+)/, 'dày $1').replace(/\btren\b/g, 'trên').replace(/\bngan\b/g, 'ngăn'), r:[['Mã tường', p.code], ['Dày', (p.th || p.t) + ' mm'], ['Chân', caoDo(p.zb)], ['Đỉnh', caoDo(p.zt)]], L:'tuong', f:p.f, k:'tuong|'+p.code}); them(it, khoi(p.poly, [], p.zb, p.zt - p.zb), go.has(p.code) ? '#b07c4f' : LOP.tuong[2], {canh:30}); });
  (A.openings || []).forEach(o => { const dx = o.p1[0]-o.p0[0], dy = o.p1[1]-o.p0[1], l = Math.hypot(dx, dy); if(l < 200) return; const a = Math.atan2(dy, dx), cx = (o.p0[0]+o.p1[0])/2, cy = (o.p0[1]+o.p1[1])/2, H = o.z1 - o.z0, ux = dx/l, uy = dy/l;
    const it = themItem({t:'Khung kính ' + (o.tag || ''), r:[['Rộng x cao', Math.round(l) + ' x ' + Math.round(H) + ' mm'], ['Chân', caoDo(o.z0)], ['Đỉnh', caoDo(o.z1)]], L:'cua', f:o.f, k:'cua|'+(o.tag || Math.round(l)+'x'+Math.round(H)), area:l*H/1e6});
    them(it, hop(cx, cy, o.z0 + H/2, l - 20, H - 20, 24, a), '#7d98a4'); const F = '#2b2d30', x = (t, z, w, h, d) => them(it, hop(cx + ux*t, cy + uy*t, z, w, h, d, a), F);
    x(0, o.z1 - 30, l, 60, 120); x(0, o.z0 + 30, l, 60, 120); x(30 - l/2, o.z0 + H/2, 60, H, 120); x(l/2 - 30, o.z0 + H/2, 60, H, 120);
    const n = Math.max(0, Math.round(l/1300) - 1); for(let i = 1; i <= n; i++) x((i/(n+1) - .5)*l, o.z0 + H/2, 45, H, 110); if(H > 1800) x(0, o.z0 + Math.min(2400, H - 500), l, 45, 110); });
  // sân vườn: ý tưởng minh họa, không phải số liệu thiết kế
  const vuon = themItem({t:'Sân vườn minh họa', r:[['Ghi chú', 'Hình gợi ý, không phải thiết kế']], L:'vuon', f:'N', k:'vuon', bo:1});
  const tam = (x0, y0, x1, y1, z, c) => them(vuon, hop((x0+x1)/2, (y0+y1)/2, z - 20, x1-x0, 40, y1-y0, 0), c);
  tam(-27000, -21000, 27000, 38000, -40, '#a9bd8b'); tam(-17000, -15000, 17000, -3200, -10, '#ddd8cd'); tam(-1700, -15000, 1700, -2300, 6, '#c6a27c'); tam(-4200, -21000, 4200, -15000, -10, '#ddd8cd');
  const cay = (x, y, s) => { const b = V3(x, y, 0), t = new THREE.CylinderGeometry(.09*s, .14*s, 2.4*s, 7); t.translate(b.x, 1.2*s, b.z); them(vuon, t, '#7a6350'); [[0,3.6,0,1.7],[.9,3.1,.3,1.2],[-.8,3.2,-.4,1.25],[.2,4.5,-.5,1.1]].forEach(([dx, dy, dz, r], i) => { const g = new THREE.IcosahedronGeometry(r*s, 1); g.translate(b.x+dx*s, dy*s, b.z+dz*s); them(vuon, g, i % 2 ? '#6f8d58' : '#86a36a'); }); };
  [[-17500,-10000,1.2],[17800,-11000,1.1],[-21500,6000,1.1],[21500,13000,1.2],[-22000,27000,1.15],[21800,33000,1]].forEach(a => cay(...a));
  xong();
}
async function hoanThien(){
  const T = DL.T = await J('tiling');
  const ten = c => T.mat[c][0], r0 = c => [['Mã vật liệu', c], ['Dày', T.mat[c][1] + ' mm']];
  T.floors.forEach(f => { const it = themItem({t:ten(f.c), r:[...r0(f.c), ['Phòng', f.room || 'chưa ghi tên'], ['Mặt hoàn thiện', caoDo(f.top)], ['Diện tích', so(f.A, 2) + ' m²']], L:'latsan', f:f.f, k:'latsan|'+f.c, area:f.A, ph:f.room}); f.loops.forEach(o => them(it, khoi(o.o, o.h, f.top - T.mat[f.c][1], T.mat[f.c][1] + 2), T.mat[f.c][2], {canh:30})); });
  T.walls.forEach(w => { const it = themItem({t:'Ốp tường ' + ten(w.code), r:[...r0(w.code), ['Dài x cao', w.len + ' mm x đến ' + caoDo(w.zc)], ['Diện tích', so(w.A, 2) + ' m²']], L:'optuong', f:w.f, k:'optuong|'+w.code, area:w.A}); w.quads.forEach(q => them(it, khoi(q.q, [], q.z0, q.z1 - q.z0), T.mat[w.code][2], {canh:30})); });
  T.extras.forEach(x => { const it = themItem({t:x.n, r:[...r0(x.c), ['Tên vật liệu', ten(x.c)], ['Mặt trên', caoDo(x.z1)], ['Diện tích', so(x.A, 2) + ' m²'], ['Ghi chú', x.note]], L:'da', f:x.f, k:'da|'+x.c, area:x.A}); them(it, khoi(x.p, [], x.z0, x.z1 - x.z0 + 1), T.mat[x.c][2], {canh:30}); });
  xong();
}
// đóng trần: tấm, giật cấp, hộp rèm theo bản vẽ trần; khung xương và ty treo do app tự bố trí
const trongDa = (x, y, P) => { let c = false; for(let i = 0, j = P.length - 1; i < P.length; j = i++){ const a = P[i], b = P[j]; if((a[1] > y) !== (b[1] > y) && x < (b[0]-a[0])*(y-a[1])/(b[1]-a[1]) + a[0]) c = !c; } return c; };
const chiaDeu = (a, b, dau, max) => { const L = b - a; if(L <= dau*2) return [(a + b)/2]; const n = Math.ceil((L - dau*2)/max); return Array.from({length:n + 1}, (_, i) => a + dau + i*(L - dau*2)/n); };
function quet(D, a, dau, max){ // kẻ các đường song song góc a, chỉ giữ phần nằm trong đa giác đầu và ngoài các lỗ
  const c = Math.cos(a), s = Math.sin(a), Q = D.map(P => P.map(([x, y]) => [x*c + y*s, y*c - x*s])), V = Q[0].map(p => p[1]), kq = [];
  chiaDeu(Math.min(...V), Math.max(...V), dau, max).forEach(v0 => { const v = v0 + .37, U = []; Q.forEach(P => P.forEach((p, i) => { const q = P[(i+1) % P.length]; if((p[1] > v) !== (q[1] > v)) U.push(p[0] + (q[0]-p[0])*(v-p[1])/(q[1]-p[1])); })); U.sort((x, y) => x - y);
    for(let i = 0; i + 1 < U.length; i += 2) if(U[i+1] - U[i] > 160) kq.push([[(U[i]+10)*c - v*s, (U[i]+10)*s + v*c], [(U[i+1]-10)*c - v*s, (U[i+1]-10)*s + v*c]]); }); return kq; }
function thanh(a, b, r, h){ const d = b.clone().sub(a), g = new THREE.BoxGeometry(d.length(), h/1000, r/1000); g.applyQuaternion(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.atan2(-d.z, d.x), Math.asin(Math.max(-1, Math.min(1, d.y/(d.length() || 1)))), 'YZX'))); g.translate((a.x+b.x)/2, (a.y+b.y)/2, (a.z+b.z)/2); return g; }
async function dongTran(){
  const [C, T, E, mo] = await Promise.all([J('ceil'), J('tiling'), J('elec'), J('tranmo')]), CE = archCeil(DL.M, C, DL.AW), TEN = {CL1:'Trần thạch cao', CL2:'Trần thạch cao chống ẩm', CL3:'Trần bê tông sơn', CL4:'Trần gỗ', CL5:'Trần thạch cao dán giấy', CL6:'Trần xuyên sáng'}, KIEU = {dome:'tròn', barrel:'vòm', gable:'dốc hai mái'};
  const mau = {CL1:'#f1efe9', CL2:'#cfe3ec', CL3:'#bfc2c4', CL4:'#b98a5c', CL5:'#eadcc4', CL6:'#f6e7b0'}, doi = r => r.gridF ? r.gridF.frame : r.poly;
  // tên phòng của từng ô trần, dò theo mặt bằng lát sàn
  CE.surfaces.forEach(r => { const P = doi(r), X = P.map(p => p[0]), Y = P.map(p => p[1]), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y), st = Math.max(150, Math.sqrt((x1-x0)*(y1-y0)/220)), d = {}; let n = 0;
    for(let x = x0 + st/2; x < x1; x += st) for(let y = y0 + st/2; y < y1; y += st){ if(!trongDa(x, y, P) || r.kids.some(k => trongDa(x, y, k.poly))) continue; const f = T.floors.find(f => f.f === r.f && f.room && f.loops.some(o => trongDa(x, y, o.o) && !(o.h || []).some(h => trongDa(x, y, h)))); if(f){ const t = f.room.replace(/\(KÍCH.*$/, '').replace(/\s+[\d.]+ M\s*$/, '').trim(); d[t] = (d[t] || 0) + 1; n++; } }
    r.phong = Object.entries(d).filter(a => a[1] > n*.06).sort((a, b) => b[1] - a[1]).slice(0, 4).map(a => a[0]); r.I = []; });
  const theo = {}; CE.surfaces.forEach(r => theo[r.f + r.id] = r);
  renderCeil(CE, {extrude:(P, h, z0, d, m) => { const o = new THREE.Mesh(khoi(P, h, z0, d), m); o.A = dt(P) - (h || []).reduce((s, q) => s + dt(q), 0); return o; }, mat:c => ({mau:typeof c === 'number' ? '#' + c.toString(16).padStart(6, '0') : c}), addEdges(){}, mm:v => v/1000, label:() => new THREE.Object3D(), ceilMeshes:[], CCOL:mau, CNAME:TEN,
    grp:(f, k) => ({add:m => { if(k !== 'ceil' || !m.geometry) return; const u = m.userData || {}, r = theo[u.cid], a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(); let A = m.A;
      if(A == null){ A = 0; const g = m.geometry, P = g.attributes.position, n = g.index ? g.index.count : P.count, X = i => g.index ? g.index.getX(i) : i; for(let i = 0; i < n; i += 3){ a.fromBufferAttribute(P, X(i)); b.fromBufferAttribute(P, X(i+1)).sub(a); c.fromBufferAttribute(P, X(i+2)).sub(a); A += b.cross(c).length()/2; } }
      const go = r && r.gridF, dam = go && m.material.mau === '#8a5f36', t = r ? (go ? (dam ? 'Dầm gỗ chia ô trần' : 'Trần gỗ chia ô') : TEN[r.cl] + (r.prof ? ' ' + KIEU[r.prof.type] : r.cove ? ' hắt sáng' : r.terrace ? ' giật 3 bậc' : '')) : u.title || 'Giật cấp trần', loai = /^Hộp rèm \(/.test(t) ? 'Hộp rèm, mặt trên' : /^Hộp rèm/.test(t) ? 'Hộp rèm, thành đứng' : t.replace(/ \(.*\)$/, '');
      if(go) m.material.mau = dam ? '#8a5f36' : mau.CL4;
      const it = themItem({t:r && !go && r.cl ? t + ' (' + r.cl + ')' : t, r:[...(r && r.phong.length ? [['Phòng', r.phong.join(', ')]] : []), ...(u.rows || []).filter(q => !/^Diện tích/.test(q[0])), ['Diện tích', so(A, 2) + ' m²']], L:r ? 'tran' : 'trung', f, k:(r ? 'tran|' : 'trung|') + loai, area:A});
      if(r) r.I.push(it); m.updateMatrix(); them(it, m.geometry, m.material.mau || '#e8e2d6', {mx:m.matrix, canh:r && !r.prof && !r.cove ? 30 : 0}); }})});
  // khung xương chìm: thanh chính 38x12 cách tối đa 1 m, thanh phụ 35x14 cách tối đa 406, ty treo cách tối đa 1 m
  const nguon = ['Căn cứ', 'App tự bố trí theo cách làm thông dụng, bản vẽ trần chưa có khung xương'];
  CE.surfaces.forEach(r => { if(r.cl === 'CL3') return; const P = doi(r), D = [P, ...(r.gridF || r.prof ? [] : r.kids.filter(k => k.absorbed == null || k.absorbed === r.id).map(doi))], pr = r.prof && {...r, prof:{...r.prof, box:null}}, H = (x, y) => (pr ? CE.hProf(pr, x, y) : r.gridF ? r.gridF.wood : r.zc) + 15;
    let a = 0, m = 0; if(r.prof && r.prof.type !== 'dome') a = Math.atan2(r.prof.u[1], r.prof.u[0]) + Math.PI/2; else P.forEach((p, i) => { const q = P[(i+1) % P.length], l = Math.hypot(q[0]-p[0], q[1]-p[1]); if(l > m + 1){ m = l; a = Math.atan2(q[1]-p[1], q[0]-p[0]); } });
    const cho = [['Phòng', r.phong.join(', ') || 'chưa ghi tên'], ['Cho ô trần', TEN[r.cl] + ', ' + caoDo(r.zc)]];
    const lam = (ten, qc, S, cao, rong, day, mu, k) => { if(!S.length) return; let L = 0; const it = themItem({t:ten, r:[...cho, ['Quy cách', qc], nguon], L:'xuong', f:r.f, k:'xuong|' + k}); S.forEach(([p, q]) => { const l = Math.hypot(q[0]-p[0], q[1]-p[1]), n = pr ? 2*Math.ceil(l/(NHE ? 800 : 400)) : 1; for(let i = 0; i < n; i++){ const g = t => { const x = p[0] + (q[0]-p[0])*t, y = p[1] + (q[1]-p[1])*t; return V3(x, y, H(x, y) + cao); }, u = g(i/n), v = g((i+1)/n); L += u.distanceTo(v); them(it, thanh(u, v, rong, day), mu); } }); it.len = L; it.r.splice(3, 0, ['Tổng dài', so(L, 1) + ' m, ' + S.length + ' thanh']); };
    const chinh = quet(D, a, 300, 1000), phu = quet(D, a + Math.PI/2, 200, 406);
    lam('Thanh chính 38x12', 'Cách nhau tối đa 1.000 mm, cách tường khoảng 300 mm', chinh, 33, 12, 38, '#7d8894', 'Thanh chính 38x12'); lam('Thanh phụ 35x14', 'Cách nhau tối đa 406 mm, bắt vuông góc thanh chính', phu, 7, 35, 14, '#b3bcc6', 'Thanh phụ 35x14');
    if(!pr) lam('Thanh viền 20x22', 'Chạy quanh mép ô trần', P.map((p, i) => [p, P[(i+1) % P.length]]).filter(([p, q]) => Math.hypot(q[0]-p[0], q[1]-p[1]) > 30), 10, 20, 20, '#c9ced6', 'Thanh viền 20x22');
    let n = 0, dai = 0; const ty = themItem({t:'Ty treo Ø6', r:[...cho, ['Quy cách', 'Cách nhau tối đa 1.000 mm dọc thanh chính'], nguon], L:'ty', f:r.f, k:'ty|Ty treo Ø6'});
    chinh.forEach(([p, q]) => { const l = Math.hypot(q[0]-p[0], q[1]-p[1]); chiaDeu(0, l, 250, 1000).forEach(s => { const x = p[0] + (q[0]-p[0])*s/l, y = p[1] + (q[1]-p[1])*s/l, z = H(x, y) + 40, t = DL.AW.above(r.f, x, y); if(!t || t.z - z < 20) return; n++; dai += (t.z - z)/1000; them(ty, hop(x, y, (z + t.z)/2, 7, t.z - z, 7, 0), LOP.ty[2]); }); });
    ty.sl = n; ty.r.splice(3, 0, ['Số lượng', n + ' ty, dài trung bình ' + Math.round(dai/(n || 1)*1000) + ' mm']); if(!n) items.pop(); });
  // đèn gắn trần, để thấy vị trí khoét lỗ. Đánh dấu bo để không đếm trùng với bộ môn điện
  E.dev.filter(d => d.cat === 'den' && d.mount === 'Trần').forEach(d => { const p = V3(d.x, d.y, d.z), chum = d.type.startsWith('Đèn chùm'); them(themItem({t:d.type, r:[['Cao độ', caoDo(d.z)], ['Tim đèn', 'x ' + Math.round(d.x) + ', y ' + Math.round(d.y)]], L:'trden', f:d.f, k:'trden|' + d.type, bo:1, seg:[p, p]}), chum ? new THREE.SphereGeometry(.22, 10, 8).translate(p.x, p.y - .55, p.z) : new THREE.CylinderGeometry(.06, .06, .03, NHE ? 8 : 14).translate(p.x, p.y - .017, p.z), chum ? '#ff3d7f' : '#ffb300'); });
  E.led.forEach(l => { const n = l.pts.length, S = []; for(let j = 0; j < n - (l.closed ? 0 : 1); j++) S.push([V3(...l.pts[j], l.z), V3(...l.pts[(j+1) % n], l.z)]); if(!S.length) return; const len = S.reduce((s, [a, b]) => s + a.distanceTo(b), 0), it = themItem({t:'LED dây hắt trần', r:[['Cao độ', caoDo(l.z)], ['Chiều dài', so(len, 2) + ' m']], L:'trden', f:l.f, k:'trden|LED dây', bo:1, seg:S[0], segs:S}); S.forEach(([a, b]) => them(it, ong(a, b, .012, 6), '#ff2a2a', {ong:.012})); });
  DL.C = {o:CE.surfaces.filter(r => r.I.length).map(r => ({f:r.f, r, I:r.I, A:r.I.filter(i => i.t !== 'Dầm gỗ chia ô trần').reduce((s, i) => s + i.area, 0)})).sort((a, b) => b.A - a.A), mc:CE.marks.filter(m => m.z != null).map(m => { const r = theo[m.f + m.hit]; return {...m, z0:(r && (r.prof || r.cove || r.terrace || r.gridF) || {}).base ?? m.z}; }).sort((a, b) => a.c < b.c ? -1 : a.c > b.c ? 1 : a.f < b.f ? -1 : 1), mo};
  xong();
}
async function capNuoc(){
  const [D, F, B] = await Promise.all([J('cap3d'), J('tbvs'), J('dabep')]); DL.D = D; DL.F = F;
  D.pipes.forEach(p => { const a = V3(p[4], p[5], p[6]), b = V3(p[7], p[8], p[9]), v = p[1] === 'VEN' ? 'uPVC' : 'PPR';
    const it = themItem({t:LOP[p[1]][1] + ' ' + v + ' Ø' + p[2], r:[['Loại', p[3] === 'V' ? 'Ống đứng' : 'Ống ngang'], ['Tim ống', p[6] === p[9] ? caoDo(p[6]) : caoDo(p[6]) + ' đến ' + caoDo(p[9])], ...(p[11] ? [['Được che bởi', p[11]]] : []), ['Chiều dài', so(p[10]/1000, 2) + ' m']], L:p[1], f:p[0], k:'ong|'+p[1]+'|'+p[2], len:p[10]/1000, seg:[a, b]}); them(it, ong(a, b, p[2]/2000), LOP[p[1]][2], {ong:p[2]/2000}); });
  const dam = c => '#' + new THREE.Color(c).multiplyScalar(.75).getHexString();
  D.fits.forEach(f => { const p = V3(f[5], f[6], f[7]), r = f[3]/2000*(f[2] === 'OUT' ? 1.7 : 1.36), m = dam(LOP[f[1]][2]);
    const it = themItem({t:f[9] + ' Ø' + f[3] + (f[4] && f[4] !== f[3] ? '/' + f[4] : ''), r:[['Hệ', LOP[f[1]][1]], ['Tim', caoDo(f[7])]], L:f[1], f:f[0], k:'pk|'+f[1]+'|'+f[9]+'|'+f[3]+'/'+f[4], seg:[p, p]});
    them(it, cau(p, r), f[2] === 'OUT' ? '#d4a017' : m); f[8].forEach((d, i) => { const s = (f[10] || [])[i] || f[3]; them(it, ong(p, p.clone().addScaledVector(new THREE.Vector3(d[0], d[2], -d[1]), (f[3]*.55 + s*.75)/1000), s/2000*1.36, 8), m); }); });
  D.vals.forEach(v => { const p = V3(v[3], v[4], v[5]), d = new THREE.Vector3(v[6][0], v[6][2], -v[6][1]).normalize(), h = v[2]*1.3/1000, s = Math.abs(v[6][2]) > .5 ? new THREE.Vector3(1, 0, 0) : UP;
    const it = themItem({t:v[7] + ' Ø' + v[2], r:[['Hệ', LOP[v[1]][1]], ['Tim', caoDo(v[5])]], L:v[1], f:v[0], k:'van|'+v[1]+'|'+v[7]+'|'+v[2], seg:[p, p]});
    them(it, ong(p.clone().addScaledVector(d, -h), p.clone().addScaledVector(d, h), v[2]/2000*1.65), '#c9ced6'); const q = p.clone().addScaledVector(s, v[2]*1.9/1000); them(it, ong(p, q, v[2]/2000*.6), '#c9ced6'); them(it, ong(q, q.clone().addScaledVector(s, .009), v[2]/2000*1.7), '#c92a2a'); });
  const nap = (it, g) => { g.updateMatrixWorld(true); g.traverse(o => { if(o.isMesh) them(it, o.geometry.clone(), '#' + o.material.color.getHexString(), {mx:o.matrixWorld}); }); };
  F.forEach(f => { const g = FX.build(T3, f); g.position.copy(V3(...f.p)); g.rotation.y = Math.atan2(f.n[0], -f.n[1]);
    const it = themItem({t:f.name, r:[['Mã hàng', f.code || 'chưa có'], ['Vị trí', f.room], ...(f.nospec ? [['Lưu ý', 'Chưa có trong đơn hàng']] : [])], L:'tb', f:f.fl, k:'tb|'+f.name+'|'+f.code, ph:f.room, tb:[f.t, g.position.clone()], seg:[g.position.clone(), g.position.clone()]}); nap(it, g); });
  D.out.filter(o => o[3] === 'tap').forEach(o => { const g = FX.build(T3, {t:'tap'}), rao = o[9] === 'rao', tru = !rao && o[5] !== 27575;
    if(rao){ g.position.copy(V3(o[4], o[5], o[6])); g.rotation.y = Math.atan2(o[7], -o[8]); const h = 2850, dg = o[10] || 800, le = o[11] || 0, x = o[4] - o[7]*100 + o[8]*le, y = o[5] - o[8]*100 - o[7]*le, it = themItem({t:'Tường rào (đoạn che ống)', r:[['Dày', '200 mm, theo ranh đất'], ['Cao', '2 m so với sàn tầng 1, theo bản kiến trúc'], ['Ghi chú', 'Chỉ vẽ một đoạn ở vị trí vòi']], L:'tb', f:o[0], k:'tb|rao'}); them(it, hop(x, y, h/2 - 50, dg, h, 200, Math.atan2(o[7], -o[8])), '#c9c1b4', {canh:25}); }
    else { g.position.copy(V3(o[4], o[5] + (tru ? 100 : 25), o[6])); g.rotation.y = Math.PI; }
    if(tru){ const h = o[6] + 110, it = themItem({t:'Trụ che ống vòi rửa sân 200x200', r:[['Đỉnh trụ', caoDo(h - 50)], ['Ghi chú', 'Đề xuất để che ống đứng, chưa có trong bản vẽ']], L:'tb', f:o[0], k:'tb|tru'}); them(it, hop(o[4], o[5], h/2 - 50, 200, h, 200, 0), '#c9c1b4', {canh:25}); }
    nap(themItem({t:'Vòi rửa sân', r:[['Cao độ', caoDo(o[6])]], L:'tb', f:o[0], k:'tb|voi', vt:g.position.clone()}), g); });
  // thân tủ đảo bếp, vẽ trong suốt để soi ống: mặt bằng theo bản kiến trúc, chân tủ 150 là đề xuất
  { const O = [7108, 3768], a = [.985, -.1725], b = [.1725, .985], P = (u, v) => [O[0] + a[0]*u + b[0]*v, O[1] + a[1]*u + b[1]*v], q = (u0, v0, u1, v1) => [P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1)], m = LOP.dao[2], gc = ['Ghi chú', 'Bản kiến trúc không vẽ tủ. Chân tủ 150 là đề xuất'];
    const it = themItem({t:'Thân tủ đảo bếp', r:[['Mặt đảo', '1200 x 3200 mm, theo bản kiến trúc'], ['Mặt đá', '+900 so với sàn'], ['Chỗ để chân', 'sâu 300 mm phía đối diện chậu (tạm lấy)'], gc], L:'dao', f:'T1', k:'dao|tủ'}); them(it, khoi(q(300, 18, 1182, 3182), [], 950, 732), m, {canh:25});
    const c = themItem({t:'Chân tủ đảo bếp', r:[['Cao', '150 mm'], gc], L:'dao', f:'T1', k:'dao|chân'}); them(c, khoi(q(350, 18, 1132, 3182), [], 800, 150), '#6b4f3a', {canh:25}); }
  // máng cho ống đồng, ống nước và giá đỡ trên mái
  (D.mang || []).forEach(m => { const [n, x0, y0, x1, y1, w, h, z] = m, l = Math.hypot(x1-x0, y1-y0), it = themItem({t:'Máng ' + n + ' x H200', r:[['Vật liệu', 'Thép mạ kẽm nhúng nóng'], ['Dùng cho', 'Ống đồng, ống nước'], ['Bản vẽ', 'PD-206, chi tiết PD-305'], ['Chiều dài', so(l/1000, 2) + ' m']], L:'mong', f:'M', k:'mong|' + n, len:l/1000, seg:[V3(x0, y0, z + h/2), V3(x1, y1, z + h/2)]}); them(it, hop((x0+x1)/2, (y0+y1)/2, z + h/2, l, h, w, Math.atan2(y1-y0, x1-x0)), LOP.mong[2], {canh:25}); });
  (D.gia || []).forEach(m => { const [n, x0, y0, x1, y1, z] = m, l = Math.hypot(x1-x0, y1-y0), it = themItem({t:n, r:[['Đỉnh giá', caoDo(z)], ['Bản vẽ', 'PD-206, chi tiết PD-305']], L:'mong', f:'M', k:'mong|' + n, seg:[V3(x0, y0, z), V3(x1, y1, z)]}); them(it, hop((x0+x1)/2, (y0+y1)/2, z - 12, l + 50, 24, 40, Math.atan2(y1-y0, x1-x0)), '#868e96', {canh:25});
    [[x0, y0], [x1, y1]].forEach(([x, y]) => them(it, hop(x, y, (12850 + z)/2, 40, z - 12850, 40, 0), '#868e96')); });
  xong();
}
async function thoatNuoc(){
  const D = DL.X = await J('ctn3d'), FT = {L45:'Lơi 45°', C90:'Co 90°', Y:'Chếch Y', T:'Tê', CT:'Côn thu', BTT:'Bịt thông tắc', NB:'Nút bịt', FD:'Phễu thu sàn', TRAP:'Con thỏ ngăn mùi', RRD:'Phễu thu mưa', VC:'Chụp thông hơi', XPC:'Xi phông chai lavabo', XPR:'Xi phông chai chậu rửa', LCT:'Miệng ống hở có lưới chống côn trùng', OBN:'Ống bọc ngoài và mặt bích qua mái', VAN:'Van'}, KN = {H:'Ống ngang', V:'Ống đứng nối thiết bị, phễu', S:'Ống đứng trục'};
  D.pipes.forEach(p => { const a = V3(p[4], p[5], p[6]), b = V3(p[7], p[8], p[9]), n = Math.hypot(p[4]-p[7], p[5]-p[8]), dz = Math.abs(p[6]-p[9]);
    const it = themItem({t:LOP[p[1]][1] + ' Ø' + p[2], r:[['Loại', KN[p[3]] || ''], ['Tim ống', p[6] === p[9] ? caoDo(p[6]) : caoDo(p[6]) + ' đến ' + caoDo(p[9])], ...(p[3] === 'H' && n > 300 ? [['Độ dốc', so(dz/n*100, 1) + ' %']] : []), ...(p[11] ? [['Đã sửa', p[11]]] : []), ['Chiều dài', so(p[10]/1000, 2) + ' m']], L:p[1], f:p[0], k:'ong|'+p[1]+'|'+p[2], len:p[10]/1000, seg:[a, b]}); them(it, ong(a, b, p[2]/2000, 12), LOP[p[1]][2], {ong:p[2]/2000});
    if(p[1] !== 'VP' && n > 700 && dz > .5){ const [u, w] = a.y > b.y ? [a, b] : [b, a], L = u.distanceTo(w), h = w.clone().sub(u).normalize(), k = Math.max(1, Math.round(L/2.5)), r = p[2]/2000; // mũi tên theo chiều nước chảy
      for(let j = 0; j < k; j++){ const m = u.clone().lerp(w, (j + .5)/k); them(it, ong(m.clone().addScaledVector(h, -r*2.6), m.clone().addScaledVector(h, r*2.6), r*2.3, 12, .003), '#ffd43b', {ong:r*1.5}); } } });
  const P = p => V3(...p), U = u => new THREE.Vector3(u[0], u[2], -u[1]).normalize();
  const nhom = {};
  D.geo.forEach(s => { const [t, f, L] = s, m = '#' + new THREE.Color(LOP[L][2]).multiplyScalar(.8).getHexString();
    if(t === 'seg'){ const [,,, ty, d, pts, c0, c1] = s, Q = pts.map(P), r = d/2000*1.1, n = Q.length - 1, ten = s[9], cu = ten && nhom[s[10]], sl = ty === 'L45' ? Math.max(1, Q.filter((q, i) => i && i < n && q.clone().sub(Q[i-1]).angleTo(Q[i+1].clone().sub(q)) > .17).length) : s[8] ?? 1, it = cu || themItem({sl, t:ten || (sl > 1 ? sl + ' lơi 45°' : FT[ty] || ty) + (ten ? '' : ' Ø' + d), r:[['Hệ', LOP[L][1]], ['Tim', caoDo(pts[0][2])], ...(ten ? [['Ống chính', 'Ø' + s[11]], ['Ống nhánh', 'Ø' + s[12]]] : [])], L, f, k:'pk|'+L+'|'+(ten || ty+'|'+d), seg:[Q[0], Q[n]]}); if(ten) nhom[s[10]] = it;
      (it.nut = it.nut || []).push(...Q); for(let i = 0; i < n; i++){ them(it, ong(Q[i], Q[i+1], r, 12), m); if(i) them(it, cau(Q[i], r), m); }
      const co = (a, b) => them(it, ong(a, a.clone().addScaledVector(a.clone().sub(b).normalize(), d/1000*.55), r*1.2, 12), m); if(c0) co(Q[0], Q[1]); if(c1) co(Q[n], Q[n-1]); }
    else if(t === 'R'){ const a = P(s[5]), b = P(s[6]); const it = themItem({t:'Côn thu Ø' + s[3] + '/' + s[4], r:[['Hệ', LOP[L][1]]], L, f, k:'pk|'+L+'|CT|'+s[3]+'/'+s[4], seg:[a, b]}), v = b.clone().sub(a), l = v.length(); v.normalize(); const g = Math.min(s[3]*.00055, l*.6), e = a.clone().addScaledVector(v, g), R1 = s[3]/2000*1.3, R2 = s[4]/2000*1.3; them(it, ong(a, e, R1, 14), m); them(it, ong(e, b, R1, 14, R2), m); them(it, ong(b, b.clone().addScaledVector(v, s[4]*.0004), R2, 14), m); }
    else { const [,,, ty, d, p0, u] = s, p = P(p0), w = U(u), r = d/2000*1.1, it = themItem({t:(ty === 'VAN' ? s[7] : FT[ty] || ty) + ' Ø' + d, r:[['Hệ', LOP[L][1]], ['Cao độ', caoDo(p0[2])]], L, f, k:'pk|'+L+'|'+ty+'|'+d, seg:[p, p]});
      if(ty === 'FD'){ const g = new THREE.BoxGeometry(.15, .014, .15); g.translate(p.x, p.y, p.z); them(it, g, '#c9ced6'); them(it, ong(p.clone().add(new THREE.Vector3(0, -.11, 0)), p, .06, 12), m); }
      else if(ty === 'RRD'){ them(it, ong(p.clone().add(new THREE.Vector3(0, -.12, 0)), p, .1, 14), m); them(it, cau(p, .1), '#8a929a'); }
      else if(ty === 'XPC' || ty === 'XPR'){ const [l, h] = s[7], j = ty === 'XPR' ? 1.35 : 1, q = y => p.clone().add(new THREE.Vector3(0, y, 0)), k = '#c9ced6', e = p.clone().addScaledVector(w, l), z = (a, b, r, r2) => them(it, ong(a, b, r*j, 16, r2 && r2*j), k); it.nut = [p, e]; // xi phông chai, ống ngang ra co
        z(q(.02), q(h), .016); z(q(h - .03), q(h), .03); z(q(-.06), q(.04), .034); z(q(-.075), q(-.06), .038); z(q(-.115), q(-.075), .02, .034); z(p, e, .016); z(e.clone().addScaledVector(w, -.012), e, .036); }
      else if(ty === 'LCT'){ const y = p.y - .035; them(it, new THREE.CylinderGeometry(.031, .031, .001, 18).translate(p.x, y, p.z), '#15181c'); them(it, new THREE.CylinderGeometry(.036, .036, .008, 18, 1, true).translate(p.x, y - .004, p.z), '#c9ced6'); // miệng hở, căng lưới
        for(let i = -4; i <= 4; i++){ const o = i*.0075, l = 2*Math.sqrt(.034*.034 - o*o); them(it, new THREE.BoxGeometry(l, .0012, .0012).translate(p.x, y - .005, p.z + o), '#e6e9ed'); them(it, new THREE.BoxGeometry(.0012, .0012, l).translate(p.x + o, y - .005, p.z), '#e6e9ed'); } }
      else if(ty === 'OBN'){ const q = y => p.clone().add(new THREE.Vector3(0, y, 0)); them(it, ong(q(-.18), q(.225), .045, 18), '#8a929a'); them(it, ong(q(.225), q(.255), .044, 18, .032), '#f1f3f5'); const v = s[7]; if(v) them(it, new THREE.BoxGeometry(v[4]/1000, .006, v[5]/1000).rotateY(Math.atan2(v[3], v[2])).translate(v[0]/1000, p.y - .115, -v[1]/1000), '#5c636b'); }
      else if(ty === 'VAN'){ const q = k => p.clone().addScaledVector(w, k); them(it, ong(q(-.06), q(.06), r*1.5, 14), '#c92a2a'); if(s[7] === 'Van khóa') them(it, ong(p, p.clone().add(new THREE.Vector3(0, .09, 0)), .008, 8), '#c92a2a'); else them(it, ong(q(-.02), q(.06), r*1.9, 14, r*1.5), '#c92a2a'); }
      else { them(it, ong(p, p.clone().addScaledVector(w, d/1000*(ty === 'VC' ? 1.1 : .3)), r*1.25, 12), ty === 'BTT' ? '#f1f3f5' : m); if(ty === 'VC'){ const q = p.clone().addScaledVector(w, d/1000*1.1); them(it, ong(q, q.clone().addScaledVector(w, d/1000*.6), r*2.4, 14, .002), '#c9ced6'); } } } });
  (D.hg || []).forEach(h => { const H = h.top - h.bot; them(themItem({t:h.n === 'HT-01' ? 'Hố thu nước, đặt bơm chìm' : (h.n.startsWith('HAM') ? 'Hầm ' : 'Hố ga ') + h.n, r:[['Kích thước', h.w + ' x ' + h.h + ' mm'], ['Nắp', caoDo(h.top)], ['Đáy', caoDo(h.bot)]], L:'ho', f:'N', hg:h, k:'ho|'+(h.n === 'HT-01' ? 'hố thu' : h.n.startsWith('HAM') ? 'hầm' : 'hố ga')}), hop(h.x, h.y, (h.top + h.bot)/2, h.w, H, h.h, (h.x < -3000 ? 1 : h.x > 3000 ? -1 : 0)*.1733), LOP.ho[2], {canh:25}); });
  xong();
}
async function dien(){
  const [E, W, SV, DH] = await Promise.all([J('elec'), J('wiring'), J('sanvuon'), J('mep')]); DL.W = W; const bo = {}; for(const k in SV.bo) bo[k] = new Set(SV.bo[k]); // bản Ver3 đã thay các cấu kiện này
  const mach = {}; W.circ.forEach(c => mach[c.id] = c);
  const ME = {'Downlight LED':'#ffb300', 'Downlight chỉnh góc':'#ff7a00', 'Downlight khu ướt':'#b43cff', 'Đèn chùm trang trí':'#ff3d7f', 'Đèn tường H=1600':'#ffd54a', 'Đèn tường H=2000':'#ffc400', 'Đèn hắt xuống H=400':'#00a3a3', 'Đèn cầu thang H=400':'#2fbf71'};
  E.dev.forEach(d => { if(bo.dev.has(d.id)) return; const w = W.devc[d.id], c = w && mach[w[0]], tuong = /^Tường/.test(d.mount) && (d.dw <= 160 || d.snap), x = tuong ? d.wx : d.x, y = tuong ? d.wy : d.y, p = V3(x, y, d.z), a = (d.wa || 0)*Math.PI/180;
    const it = themItem({t:(w && w[2] ? w[2] + ' ' : '') + d.type, r:[...(w && w[1] ? [['Phòng', w[1]]] : []), ['Gắn', d.mount.toLowerCase()], ['Cao độ', caoDo(d.z) + (d.h != null ? ' (cao ' + d.h + ' mm so với sàn)' : '')], ...(c ? [['Mạch', c.id + (c.sched ? ', ' + c.sched.mcb : '')]] : [])], L:d.cat, f:d.f, k:'tbd|'+d.type, c:c && c.id, ph:w && w[1], seg:[p, p]}); if(d.cat === 'dn') it.dn = 'e' + d.id;
    let g, m; if(d.cat === 'den'){ m = ME[d.type] || '#ffb300'; if(d.type.startsWith('Downlight')) g = new THREE.CylinderGeometry(.06, .06, .035, 16).translate(0, -.018, 0); else if(d.type.startsWith('Đèn chùm')) g = new THREE.SphereGeometry(.22, 14, 10).translate(0, -.55, 0); else g = new THREE.BoxGeometry(.14, /hắt|cầu thang/.test(d.type) ? .07 : .14, .07); }
    else if(d.cat === 'ct'){ m = /2 chiều/.test(d.type) ? '#8b1a12' : '#d6372b'; g = new THREE.BoxGeometry(/bốn|ba|nhiều/.test(d.type) ? .15 : .09, .09, .03); }
    else if(d.cat === 'dn'){ m = '#8e24aa'; if(/WiFi/.test(d.type)){ m = '#00b8d4'; g = new THREE.CylinderGeometry(.11, .11, .04, 18).translate(0, -.02, 0); } else if(/^Ống đứng/.test(d.type)){ const h = ({T1:5.3, T2:9.1, T3:12.5}[d.f]) - p.y; g = new THREE.CylinderGeometry(.03, .03, h, 8).translate(0, h/2, 0); } else if(/rack/.test(d.type)){ m = '#37474f'; g = new THREE.BoxGeometry(.6, .35, .45); } else g = new THREE.BoxGeometry(.086, .086, .03); }
    else { m = d.type.startsWith('Điểm') ? '#00897b' : '#1f6fd6'; g = d.mount === 'Sàn' ? new THREE.BoxGeometry(.14, .02, .14) : new THREE.BoxGeometry(.15, .09, .03); }
    g.rotateY(a); g.translate(p.x, p.y, p.z); them(it, g, m); });
  E.led.forEach((l, i) => { const w = W.ledc[i], c = w && mach[w[0]], n = l.pts.length, S = []; for(let j = 0; j < n - (l.closed ? 0 : 1); j++) S.push([V3(...l.pts[j], l.z), V3(...l.pts[(j+1) % n], l.z)]); if(!S.length) return; const len = S.reduce((s, [a, b]) => s + a.distanceTo(b), 0);
    const it = themItem({t:'LED dây', r:[...(w && w[1] ? [['Phòng', w[1]]] : []), ['Cao độ', caoDo(l.z)], ['Chiều dài', so(len, 2) + ' m'], ...(c ? [['Mạch', c.id]] : [])], L:'den', f:l.f, k:'tbd|LED dây', c:c && c.id, len, seg:S[0], segs:S}); S.forEach(([a, b]) => them(it, ong(a, b, .012, 6), '#ff2a2a', {ong:.012})); });
  const lop = {HRL:'daydl', BRL:'daydl', TRV:'daydl', HRS:'dayoc', BRS:'dayoc', PW6:'daynp', PW25:'daynp'}, mau = {HRL:'#d6372b', BRL:'#ff9800', TRV:'#b03cd6', HRS:'#0b3d91', BRS:'#2f8be0', PW6:'#00897b', PW25:'#4db6ac'}, ten = {HRL:'Dây tủ đến công tắc', BRL:'Dây công tắc đến đèn', TRV:'Dây đảo chiều', HRS:'Dây tủ đến ổ cắm đầu', BRS:'Dây ổ cắm đến ổ cắm', PW6:'Dây cấp nguồn chờ', PW25:'Dây cấp nguồn chờ'}, di = {hr:'trên trần', br:'trên trần', tr:'trên trần', drop:'âm tường, đứng', wall:'âm tường, ngang', floor:'âm sàn', stub:'chờ xuống thiết bị', shaft:'trong hộp gen'};
  W.segs.forEach((s, i) => { if(bo.seg.has(i)) return; const c = mach[s.c], S = []; for(let i = 1; i < s.p.length; i++) S.push([V3(...s.p[i-1]), V3(...s.p[i])]); const z = s.p[0][2], f = c.floors.length === 1 ? c.floors[0] : z < 5250 ? 'T1' : z < 9050 ? 'T2' : z < 12850 ? 'T3' : 'M', sp = c.spec[s.cab];
    const it = themItem({t:ten[s.cab], r:[['Mạch', c.id + ' ' + c.name.toLowerCase().replace(/_/g, ' ')], ['Dây', sp], ['Đi', di[s.k] || s.k], ['Chiều dài', so(s.L/1000, 2) + ' m'], ...(c.sched ? [['Bảo vệ', c.sched.mcb]] : [])], L:lop[s.cab], f, k:'day|'+sp, c:c.id, len:s.L/1000, seg:S[0], segs:S}); S.forEach(([a, b]) => them(it, ong(a, b, .01, 6), mau[s.cab], {ong:.01})); });
  W.jbox.forEach((j, i) => { if(bo.hop.has(i)) return; const p = V3(j.x, j.y, j.z); them(themItem({t:'Hộp nối dây', r:[['Mạch', j.c], ['Vị trí', j.where]], L:'hop', f:j.f, k:'hop', c:j.c, seg:[p, p]}), hop(j.x, j.y, j.z, 90, 45, 90, 0), LOP.hop[2]); });
  W.panels.forEach(q => { const n = q.n, cx = q.x + n[0]*q.D/2, cy = q.y + n[1]*q.D/2, z = q.zb + q.H/2, a = Math.atan2(q.t[1], q.t[0]), p = V3(cx, cy, z);
    const it = themItem({t:q.id + ' ' + q.name, r:[['Mô tả', q.desc], ...(q.rows || [])], L:'tu', f:q.fl, k:'tu', tu:q.id, seg:[p, p]}); them(it, hop(cx, cy, z, q.W, q.H, q.D, a), '#d9d6cf', {canh:25}); them(it, hop(cx + n[0]*(q.D/2 + 6), cy + n[1]*(q.D/2 + 6), z, q.W - 50, q.H - 50, 12, a), LOP.tu[2]); });
  W.feeders.forEach(q => { const S = []; for(let i = 1; i < q.pts.length; i++) S.push([V3(...q.pts[i-1]), V3(...q.pts[i])]); const c = '#' + (q.col || 0xc2410c).toString(16).padStart(6, '0'), r = (q.d || 25)/2000;
    const it = themItem({t:q.name, r:[['Cáp', q.cable], ['Ống', q.pipe || 'không ghi'], ['Chiều dài', so(q.L || 0, 1) + ' m'], ...(q.note ? [['Ghi chú', q.note]] : [])], L:'capc', f:'TR', k:'cap|'+q.id, len:q.L || 0, seg:S[0], segs:S}); S.forEach(([a, b]) => them(it, ong(a, b, r, 9), c, {ong:r})); });
  DH.cat.forEach((c, j) => { const S = []; for(let i = 1; i < c.p.length; i++) S.push([V3(...c.p[i-1]), V3(...c.p[i])]); const it = themItem({t:c.t, r:[...c.r.slice(0, -1), ['Chiều dài', so(c.len, 2) + ' m'], ...c.r.slice(-1)], L:'dnday', f:c.f, k:'day|4P-CAT6 UTP chống nhiễu, trong nhà', len:c.len, seg:S[S.length - 1], segs:S}); it.dn = 'c' + j; S.forEach(([a, b]) => them(it, ong(a, b, .009, 6), '#8e24aa', {ong:.009})); });
  xong();
}
// điện sân vườn, camera: bản EL SYSTEM Ver3
async function sanVuon(){
  const D = DL.SV = await J('sanvuon'), x0 = new THREE.Vector3(0, 1, 0), T = (g, p, a = 0) => g.rotateY(a).translate(p.x, p.y, p.z), hb = (w, h, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z), tr = (a, b, h, n = 14, y = 0) => new THREE.CylinderGeometry(a, b, h, NHE ? 8 : n).translate(0, y, 0);
  D.d.forEach((d, j) => { const p = V3(d.x, d.y, d.z), a = d.a*Math.PI/180, it = themItem({t:d.t, r:[...(d.c ? [] : []), ...d.r], L:d.L, f:d.f, k:'tbd|' + (d.L === 'cam' ? 'Camera ' + (d.g === 'dome' ? 'bán cầu' : 'thân trụ') : d.t), c:d.c || undefined, seg:[p, p]}), G = (g, m) => them(it, T(g, p, a), m), V = '#ffd43b', S = '#3b4046'; it.dn = 'd' + j; // trục x của hình là hướng nhìn ra
    if(d.tru || d.g === 'rao') them(it, T(tr(.022, .022, p.y, 6, -p.y/2), p), '#b8bdc2');
    ({rao(){ G(hb(.09, .2, .11, .045), S); G(hb(.02, .15, .08, .1), V); }, co(){ G(tr(.012, .012, .34, 6, .1), S); G(new THREE.CylinderGeometry(.045, .035, .13, 10).rotateZ(-.9).translate(.03, .32, 0), V); }, nam(){ G(tr(.035, .045, .52, 10, .26), S); G(tr(.05, .13, .07, 14, .57), V); },
      cay(){ G(hb(.2, .04, .2, 0, .02), S); G(new THREE.CylinderGeometry(.09, .07, .17, 12).rotateZ(-.7).translate(.03, .17, 0), V); }, hopd(){ G(hb(.3, .5, .3, 0, .25), V); G(hb(.32, .04, .32, 0, .51), S); G(hb(.32, .04, .32, 0, .02), S); }, dl(){ G(tr(.06, .06, .035, 16, -.018), V); }, hat(){ G(hb(.1, .1, .12, .05), S); G(hb(.08, .015, .1, .05, .058), V); },
      bac(){ G(hb(.03, .08, .14, .015), V); }, tt(){ G(hb(.1, .3, .14, .05), V); G(hb(.12, .03, .16, .06, .16), S); }, ud(){ G(tr(.045, .045, .22, 12).translate(.07, 0, 0), S); G(tr(.047, .047, .012, 12, .112).translate(.07, 0, 0), V); G(tr(.047, .047, .012, 12, -.112).translate(.07, 0, 0), V); }, nc(){ G(hb(.09, .09, .05), '#00897b'); },
      oc(){ G(hb(.05, .1, .15, .025), '#1f6fd6'); }, ev(){ G(hb(.1, .16, .14, .05), '#c92a2a'); }, ct(){ G(hb(.03, .09, .24, .015), '#d6372b'); }, hop(){ G(hb(.12, .08, .12), '#0ca678'); }, hopm(){ G(hb(.2, .2, .08), '#495057'); }, coc(){ const l = d.l/1000; G(tr(.035, .035, l - .1, 10, -l/2), '#b87333'); G(tr(.035, .004, .1, 10, -l), '#b87333'); G(tr(.06, .06, .3, 12, -l/2), '#8a929a'); G(hb(.16, .1, .16), '#e8590c'); }, batt(){ them(it, T(hb(.435, .84, .38, 0, .48), p, a), '#d9d6cf', {canh:25}); for(let i = 1; i < 6; i++) G(hb(.439, .012, .384, 0, .06 + i*.14), '#495057'); [-.16, .16].forEach(x => G(hb(.05, .06, .3, x, .03), '#212529')); }, kim(){ G(tr(.03, .03, 5, 12, 2.5), '#c9ced6'); G(tr(.13, .13, .012, 14, .006), '#8a929a'); G(tr(.042, .042, .16, 12, 5), '#8a929a'); G(tr(.024, .024, 2, 10, 6), '#212529'); G(tr(.07, .07, .16, 14, 7.08), '#e8590c'); G(tr(.004, .014, .35, 8, 7.33), '#c9ced6'); [0, 1].forEach(i => G(hb(.09, .03, .09, .01, 1.2 + i*2.2), '#8a929a')); for(let i = 0; i < 3; i++){ const t = i*Math.PI*2/3 + .5; G(ong(new THREE.Vector3(0, 2.2, 0), new THREE.Vector3(Math.cos(t)*1.1, 0, Math.sin(t)*1.1), .006, 5), '#8a929a'); } },
      kep(){ d.q.forEach(q => them(it, T(hb(.055, .055, .055), V3(...q)), '#495057')); }, spd(){ G(hb(.1, .14, .06), d.m); G(hb(.07, .035, .068, 0, .025), '#fff'); }, spdc(){ G(hb(.2, .3, .12), '#dee2e6'); [-.06, 0, .06].forEach(x => { G(hb(.045, .12, .04, x, 0, .07), '#c92a2a'); G(hb(.03, .03, .046, x, .02, .07), '#fff'); }); }, vbv(){ const R = d.R/1000, H = d.h/1000, P = []; for(let i = 0; i <= 16; i++) P.push(new THREE.Vector2(R*i/16, H*(1 - (i/16)**2))); P.push(new THREE.Vector2(R, -p.y)); G(new THREE.LatheGeometry(P, 64), '#fab005'); [0, -p.y].forEach(y => G(new THREE.TorusGeometry(R, .05, 5, 96).rotateX(Math.PI/2).translate(0, y, 0), '#e67700')); },
      dome(){ G(tr(.07, .07, .04, 16, -.02), '#f1f3f5'); G(new THREE.SphereGeometry(.055, 12, 8).translate(0, -.05, 0), '#212529'); }, bul(){ G(tr(.045, .045, .04, 12), '#dee2e6'); G(new THREE.CylinderGeometry(.045, .045, .2, 14).rotateZ(Math.PI/2 - .22).translate(.13, -.07, 0), '#f1f3f5'); G(new THREE.CylinderGeometry(.038, .038, .02, 14).rotateZ(Math.PI/2 - .22).translate(.23, -.093, 0), '#111417'); }})[d.g]();
    if(d.goc){ const z = d.g === 'dome' ? FFL[d.f] + 60 : 60, n = 28, h = d.goc*Math.PI/180, w = themItem({t:'Vùng quan sát ' + d.t.split(',')[0], r:[['Góc mở', d.goc + '°'], ['Bán kính tối đa', so(d.bk/1000, 0) + ' m'], ['Bản vẽ', d.g === 'dome' ? d.r[d.r.length - 2]?.[1] : 'EL-211'], ['Ghi chú', 'Vẽ theo bản vẽ, chưa trừ phần bị nhà che.']], L:'camv', f:d.f, k:'camv', seg:[p, p]}), P = [], q = i => V3(d.x + Math.cos(a - h/2 + h*i/n)*d.bk, d.y + Math.sin(a - h/2 + h*i/n)*d.bk, z), o = V3(d.x, d.y, z);
      for(let i = 0; i < n; i++) for(const v of [o, q(i), q(i+1)]) P.push(v.x, v.y, v.z); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); const m = ['#15aabf', '#f59f00', '#7048e8', '#e64980', '#2f9e44', '#1971c2'][d.cam % 6]; them(w, g, m); for(const e of [q(0), q(n)]) them(w, ong(o, e, .012, 6), m, {ong:.012}); them(w, ong(p, o, .008, 6), m, {ong:.008}); } });
  D.c.forEach((c, j) => { const S = []; for(let i = 1; i < c.p.length; i++) S.push([V3(...c.p[i-1]), V3(...c.p[i])]); const it = themItem({t:c.t, r:[...c.r.slice(0, -1), ['Chiều dài', so(c.len, 2) + ' m'], ...c.r.slice(-1)], L:c.L, f:c.f, k:'day|' + c.r.find(r => r[0] === 'Dây')[1] + (c.L === 'svday' ? ', sân vườn' : ''), c:c.c || undefined, len:c.len, seg:S[0], segs:S}); it.dn = 's' + j; S.forEach(([a, b]) => { them(it, ong(a, b, c.d/2000, 6), c.m, {ong:c.d/2000}); }); });
  if(D.pin){ const q = D.pin, zt = q.z + q.h, bv = [['Cao độ mặt tấm', caoDo(zt + 60)], ['Bản vẽ', 'EL Ver3, móng pin NLMT'], ['Ghi chú', 'Vị trí theo bản vẽ. Cao khung tạm lấy 500 mm, đặt phẳng, chờ nhà thầu pin.']]; // tấm pin, khung, trụ
    q.t.forEach(([x, y, a, w, l], i) => { const p = V3(x, y, zt + 42), it = themItem({t:'Tấm pin mặt trời ' + (i + 1), r:[['Kích thước', l + ' x ' + w + ' mm'], ...bv], L:'pin', f:'M', k:'tbd|Tấm pin mặt trời', seg:[p, p]}), r = a*Math.PI/180; them(it, hop(x, y, zt + 42, w, 32, l, r), '#1c3d6e', {canh:25}); });
    const k = themItem({t:'Khung đỡ pin', r:[['Thanh', q.ray.length + ' thanh'], ...bv], L:'pin', f:'M', k:'tbd|Khung đỡ pin'}), m = themItem({t:'Trụ đỡ khung pin', r:[['Số trụ', q.tru.length + ' trụ, 200 x 200 mm'], ...bv], L:'pin', f:'M', k:'tbd|Trụ đỡ khung pin'}); q.ray.forEach(([a, b]) => them(k, ong(V3(a[0], a[1], zt), V3(b[0], b[1], zt), .02, 6), '#adb5bd')); q.tru.forEach(([x, y, a]) => them(m, hop(x, y, q.z + (q.h - 20)/2, 200, q.h - 20, 200, a*Math.PI/180), '#b9c0c7', {canh:25})); }
  xong();
}
// điều hòa: vẽ sơ bộ theo bản MEP 17/12/2026, phần này do nhà thầu khác làm
async function dieuHoa(){
  const D = await J('mep'), gc = [['Bản vẽ', 'MEP 17/12/2026, điều hòa'], ['Ghi chú', 'Vẽ sơ bộ để giữ chỗ. Vị trí theo bản vẽ, cao độ và cỡ máy tạm lấy theo khoảng trần.']];
  D.may.forEach(m => { const p = V3(m.x, m.y, m.z), it = themItem({t:m.t, r:[['Cỡ tạm', m.w + ' x ' + m.d + ' x ' + m.h], ['Đáy máy', caoDo(m.z)], ...gc], L:'dhmay', f:m.f, k:'tbd|' + m.t, seg:[p, p]}); them(it, hop(m.x, m.y, m.z + m.h/2, m.w, m.h, m.d, m.a*Math.PI/180), LOP.dhmay[2], {canh:25}); });
  D.ong.forEach(o => { const L = o.c ? 'dhcap' : 'dhhoi', a = dt(o.p) - o.h.reduce((s, q) => s + dt(q), 0), it = themItem({t:o.c ? 'Ống gió cấp' : 'Ống gió hồi', r:[['Đáy ống', caoDo(o.z)], ['Diện tích mặt bằng', so(a, 2) + ' m²'], ...gc], L, f:o.f, k:L + '|mặt bằng ống gió, sơ bộ', area:a}); them(it, khoi(o.p, o.h, o.z, 200), LOP[L][2], {canh:30}); });
  D.mg.forEach(g => { const p = V3(g.x, g.y, g.z), it = themItem({t:g.t, r:[['Cao độ', caoDo(g.z)], ...gc], L:'dhmg', f:g.f, k:'tbd|' + g.t, seg:[p, p]}), m = g.c === 2 ? '#adb5bd' : g.c ? '#1864ab' : '#d9480f'; if(!g.w) them(it, new THREE.CylinderGeometry(.13, .13, .05, 18).translate(p.x, p.y - .015, p.z), m); else them(it, hop(g.x, g.y, g.z - (g.c === 2 ? 2 : 12), g.w, g.c === 2 ? 12 : 50, g.b, g.a*Math.PI/180), m); });
  xong();
}
window.BUOC = [['Đang dựng kết cấu và tường', kienTruc], ['Đang dựng ốp lát', hoanThien], ['Đang dựng cấp nước', capNuoc], ['Đang dựng thoát nước', thoatNuoc], ['Đang dựng điện', dien], ['Đang dựng trần', dongTran], ['Đang dựng điện sân vườn, camera', sanVuon], ['Đang dựng điều hòa', dieuHoa]];
}
