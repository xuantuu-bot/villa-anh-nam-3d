{
const mm = v => v / 1000;
const cv = document.getElementById('cv');
const renderer = new THREE.WebGLRenderer({canvas: cv, antialias: true, preserveDrawingBuffer: true});
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.outputEncoding = THREE.sRGBEncoding;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(32, 1, 0.2, 800);
const ctl = new THREE.OrbitControls(cam, cv);
ctl.enableDamping = true; ctl.dampingFactor = .08; ctl.maxPolarAngle = Math.PI/2 - .03; ctl.minDistance = 6; ctl.maxDistance = 140;
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new THREE.RoomEnvironment(), 0.04).texture;

// ---------- bầu trời ----------
const skyU = {top: {value: new THREE.Color(0x6fa3d6)}, mid: {value: new THREE.Color(0xcfe0ec)}, bot: {value: new THREE.Color(0xeef0ea)}};
const sky = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({side: THREE.BackSide, depthWrite: false, uniforms: skyU,
  vertexShader: 'varying vec3 vp; void main(){ vp = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: 'uniform vec3 top; uniform vec3 mid; uniform vec3 bot; varying vec3 vp; void main(){ float h = vp.y; vec3 c = h > 0.0 ? mix(mid, top, pow(clamp(h,0.0,1.0), 0.6)) : bot; gl_FragColor = vec4(c, 1.0); }'}));
scene.add(sky);

// ---------- ánh sáng ----------
const hemi = new THREE.HemisphereLight(0xdfeaf5, 0x6b6150, .55); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff3e0, 2.2);
sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096);
const sc = sun.shadow.camera; sc.left = -40; sc.right = 40; sc.top = 40; sc.bottom = -40; sc.near = 1; sc.far = 160;
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
scene.add(sun); scene.add(sun.target); sun.target.position.set(0, 4, -14);

// ---------- vật liệu ----------
function noiseTex(base, amp, size, stripes){
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, size, size);
  const id = g.getImageData(0, 0, size, size), d = id.data;
  for(let i = 0; i < d.length; i += 4){ const n = (Math.random() - .5) * amp; d[i] += n; d[i+1] += n; d[i+2] += n; }
  g.putImageData(id, 0, 0);
  if(stripes){ g.globalAlpha = .35; for(let x = 0; x < size; x += stripes){ g.fillStyle = (x / stripes) % 2 ? '#3a2716' : '#c79a6b'; g.fillRect(x, 0, 2, size); } }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding; return t;
}
const M_ = {
  render: new THREE.MeshStandardMaterial({color: 0xf2efe8, roughness: .88}),
  slab: new THREE.MeshStandardMaterial({color: 0xfaf8f3, roughness: .8}),
  soffit: new THREE.MeshStandardMaterial({color: 0xe9e4da, roughness: .9}),
  wood: new THREE.MeshStandardMaterial({map: noiseTex('#9a6a43', 26, 256, 16), roughness: .7}),
  stone: new THREE.MeshStandardMaterial({map: noiseTex('#45474b', 30, 256, 0), roughness: .92}),
  pave: new THREE.MeshStandardMaterial({map: noiseTex('#d6d0c4', 18, 256, 0), roughness: .95}),
  deck: new THREE.MeshStandardMaterial({map: noiseTex('#b48a62', 22, 256, 12), roughness: .8}),
  frame: new THREE.MeshStandardMaterial({color: 0x2b2d30, roughness: .45, metalness: .5}),
  glass: new THREE.MeshStandardMaterial({color: 0x5f7f8d, roughness: .04, metalness: .92, transparent: true, opacity: .62, envMapIntensity: 1.4}),
  glow: new THREE.MeshBasicMaterial({color: 0xffc98a}),
  lawn: new THREE.MeshStandardMaterial({map: noiseTex('#6f8f4e', 34, 256, 0), roughness: 1}),
  hedge: new THREE.MeshStandardMaterial({color: 0x46653a, roughness: 1}),
  leaf: new THREE.MeshStandardMaterial({color: 0x5d7f45, roughness: .95, flatShading: true}),
  leaf2: new THREE.MeshStandardMaterial({color: 0x3f5f36, roughness: .95, flatShading: true}),
  trunk: new THREE.MeshStandardMaterial({color: 0x5a4636, roughness: 1}),
  lamp: new THREE.MeshBasicMaterial({color: 0xffe0b0})
};
M_.lawn.map.repeat.set(24, 24); M_.pave.map.repeat.set(10, 10); M_.stone.map.repeat.set(4, 1); M_.deck.map.repeat.set(6, 6);

function shapeOf(pts){ const s = new THREE.Shape(); pts.forEach((p, i) => i ? s.lineTo(mm(p[0]), mm(p[1])) : s.moveTo(mm(p[0]), mm(p[1]))); return s; }
function extrude(pts, holes, z0, h, mat, shadow = true){
  const s = shapeOf(pts); (holes || []).forEach(hh => s.holes.push(shapeOf(hh)));
  const g = new THREE.ExtrudeGeometry(s, {depth: mm(h), bevelEnabled: false}); g.rotateX(-Math.PI/2);
  const m = new THREE.Mesh(g, mat); m.position.y = mm(z0); m.castShadow = shadow; m.receiveShadow = true; scene.add(m); return m;
}
function box(cx, cy, z0, L, H, D, ang, mat, shadow = true){
  const m = new THREE.Mesh(new THREE.BoxGeometry(L, H, D), mat);
  m.position.set(mm(cx), mm(z0) + H/2, -mm(cy)); m.rotation.y = ang; m.castShadow = shadow; m.receiveShadow = true; scene.add(m); return m;
}
const glowMeshes = [], lamps = [];

Promise.all(['model.json', 'arch.json'].map(u => fetch(u).then(r => r.json()))).then(([M, A]) => {
  // ---- sàn: tầng 1 là bệ đá, các tầng trên là tấm trắng ----
  M.slabs.forEach(s => {
    if(s.floor === 'T1'){ const top = Math.max(s.top, 0); extrude(s.outer, s.holes, 0, Math.max(top, 60), [M_.pave, M_.stone]); }
    else extrude(s.outer, s.holes, s.top - s.t, s.t, [M_.slab, M_.slab]);
  });
  // ---- cột, dầm ----
  M.columns.forEach(c => extrude(c.pts, [], c.z0, c.z1 - c.z0, M_.render));
  M.beams.filter(b => b.floor !== 'CT').forEach(b => {
    const dx = b.q[0]-b.p[0], dy = b.q[1]-b.p[1], L = Math.hypot(dx, dy);
    box((b.p[0]+b.q[0])/2, (b.p[1]+b.q[1])/2, b.top - b.h, mm(L), mm(b.h), mm(b.b), Math.atan2(dy, dx), M_.render);
  });
  // ---- tường xây (đã khoét theo khung cửa mặt đứng) ----
  const AW = archWalls(M, A);
  const woodCodes = new Set(['1A', '1A.1', '1A.2', '1B']);
  AW.pieces.forEach(p => extrude(p.poly, [], p.zb, p.zt - p.zb, woodCodes.has(p.code) ? [M_.wood, M_.wood] : M_.render));
  // ---- khung cửa + kính ----
  (A.openings || []).forEach(o => {
    const dx = o.p1[0]-o.p0[0], dy = o.p1[1]-o.p0[1], L = Math.hypot(dx, dy); if(L < 200) return;
    const ang = Math.atan2(dy, dx), cx = (o.p0[0]+o.p1[0])/2, cy = (o.p0[1]+o.p1[1])/2, H = o.z1 - o.z0;
    const ux = dx/L, uy = dy/L, f = 0.06, dep = 0.12;
    box(cx, cy, o.z0, mm(L) - .02, mm(H) - .02, .024, ang, M_.glass, false);
    box(cx, cy, o.z1 - 60, mm(L), f, dep, ang, M_.frame);
    box(cx, cy, o.z0, mm(L), f, dep, ang, M_.frame);
    [-1, 1].forEach(sg => box(cx + sg*ux*(L/2 - 30), cy + sg*uy*(L/2 - 30), o.z0, f, mm(H), dep, ang, M_.frame));
    const n = Math.max(0, Math.round(L / 1300) - 1);
    for(let k = 1; k <= n; k++){ const t = k/(n+1) - .5; box(cx + ux*L*t, cy + uy*L*t, o.z0, .045, mm(H), dep, ang, M_.frame); }
    if(H > 1800) box(cx, cy, o.z0 + Math.min(2400, H - 500), mm(L), .045, dep, ang, M_.frame);
    // ánh đèn trong nhà lúc hoàng hôn
    const nx = -(o.n ? o.n[0] : 0), ny = -(o.n ? o.n[1] : 0);
    const g = box(cx + nx*450, cy + ny*450, o.z0 + 40, mm(L) * .96, mm(H) - .1, .01, ang, M_.glow, false); g.receiveShadow = false; g.visible = false; glowMeshes.push(g);
  });
  // ---- sân vườn ----
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), M_.lawn); ground.rotation.x = -Math.PI/2; ground.receiveShadow = true; scene.add(ground);
  const flat = (x0, y0, x1, y1, z, mat) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(mm(x1-x0), mm(y1-y0)), mat); m.rotation.x = -Math.PI/2; m.position.set(mm((x0+x1)/2), mm(z), -mm((y0+y1)/2)); m.receiveShadow = true; scene.add(m); return m; };
  flat(-17000, -15000, 17000, -3200, 8, M_.pave);              // sân trước
  flat(-800, -15000, 2600, -2300, 14, M_.deck);                  // lối vào gỗ
  flat(-4200, -24000, 4200, -15000, 6, M_.pave);                 // đường xe vào
  [[-21000, -16500, -4600, -15700], [4600, -16500, 21000, -15700]].forEach(([x0, y0, x1, y1]) => box((x0+x1)/2, (y0+y1)/2, 0, mm(x1-x0), .9, mm(y1-y0), 0, M_.hedge));
  [[-21000, -15000, -20200, 34000], [20200, -15000, 21000, 34000], [-21000, 34000, 21000, 34800]].forEach(([x0, y0, x1, y1]) => box((x0+x1)/2, (y0+y1)/2, 0, mm(x1-x0), 1.6, mm(y1-y0), 0, M_.hedge));
  function tree(x, y, s, slim){
    const t = new THREE.Mesh(new THREE.CylinderGeometry(.09*s, .14*s, 2.4*s, 7), M_.trunk); t.position.set(mm(x), 1.2*s, -mm(y)); t.castShadow = true; scene.add(t);
    if(slim){ const c = new THREE.Mesh(new THREE.ConeGeometry(.75*s, 5.5*s, 9), M_.leaf2); c.position.set(mm(x), 4.4*s, -mm(y)); c.castShadow = true; scene.add(c); return; }
    [[0, 3.6, 0, 1.7], [.9, 3.1, .3, 1.2], [-.8, 3.2, -.4, 1.25], [.2, 4.5, -.5, 1.1]].forEach(([dx, dy, dz, r], i) => {
      const c = new THREE.Mesh(new THREE.IcosahedronGeometry(r*s, 1), i % 2 ? M_.leaf2 : M_.leaf); c.position.set(mm(x) + dx*s, dy*s, -mm(y) + dz*s); c.castShadow = true; scene.add(c);
    });
  }
  [[-15500, -9000, 1.25], [15800, -10000, 1.15], [-12000, -13000, .8], [11500, -13200, .85], [-18000, 6000, 1.1], [18200, 12000, 1.2], [-17500, 25000, 1.15], [17800, 31000, 1.0]].forEach(([x, y, s]) => tree(x, y, s));
  for(let y = 0; y <= 30000; y += 4000){ tree(-19300, y, .9, true); tree(19300, y + 2000, .9, true); }
  // đèn sân
  for(let x = -700; x <= 2500; x += 3200) for(let y = -14000; y <= -4000; y += 2500){ const l = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, .5, 8), M_.lamp); l.position.set(mm(x), .25, -mm(y)); scene.add(l); lamps.push(l); }
  document.getElementById('load').remove();
  setMode('day'); go('front34', true);
}).catch(e => { document.getElementById('load').textContent = 'Không tải được dữ liệu mô hình: ' + e; });

// ---------- chế độ ánh sáng ----------
function setMode(m){
  const dusk = m === 'dusk';
  skyU.top.value.set(dusk ? 0x2c3557 : 0x6fa3d6); skyU.mid.value.set(dusk ? 0xf0a374 : 0xcfe0ec); skyU.bot.value.set(dusk ? 0x5b4a45 : 0xeef0ea);
  sun.color.set(dusk ? 0xffa868 : 0xfff3e0); sun.intensity = dusk ? 1.25 : 2.2;
  sun.position.set(dusk ? -60 : -38, dusk ? 9 : 46, dusk ? -2 : 26).add(sun.target.position);
  hemi.intensity = dusk ? .28 : .55; hemi.color.set(dusk ? 0xb9a6c9 : 0xdfeaf5);
  renderer.toneMappingExposure = dusk ? .95 : 1.0;
  M_.glass.opacity = dusk ? .38 : .62;
  glowMeshes.forEach(g => g.visible = dusk); lamps.forEach(l => l.visible = dusk);
  document.querySelectorAll('.mode button').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === m ? 'true' : 'false'));
}
document.querySelector('.mode').addEventListener('click', e => { const b = e.target.closest('button'); if(b) setMode(b.dataset.m); });

// ---------- góc nhìn ----------
const VIEWS = {
  front34: {p: [-24, 8.5, 27], t: [0, 5.2, -9]},
  front: {p: [1, 5.5, 34], t: [1, 6, -9]},
  side: {p: [38, 6.5, 4], t: [2, 5.5, -11]},
  rear: {p: [20, 9, -58], t: [0, 5, -14]},
  air: {p: [-34, 42, 28], t: [0, 3, -13]}
};
let anim = null;
function go(v, now){
  const V = VIEWS[v]; if(!V) return;
  document.querySelectorAll('.bar button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v ? 'true' : 'false'));
  const p1 = new THREE.Vector3(...V.p), t1 = new THREE.Vector3(...V.t);
  // màn hình dọc: lùi camera để thấy trọn nhà
  const r = innerHeight / innerWidth; if(innerWidth < 700 && r > 1.1) p1.sub(t1).multiplyScalar(Math.min(1.9, r * .95)).add(t1);
  if(now || matchMedia('(prefers-reduced-motion: reduce)').matches){ cam.position.copy(p1); ctl.target.copy(t1); ctl.update(); return; }
  anim = {p0: cam.position.clone(), t0: ctl.target.clone(), p1, t1, s: performance.now()};
}
document.querySelector('.bar').addEventListener('click', e => { const b = e.target.closest('button'); if(b) go(b.dataset.v); });

const ro = new ResizeObserver(() => { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); cam.aspect = w / h; cam.fov = w < 700 ? 45 : 32; cam.updateProjectionMatrix(); });
ro.observe(document.body);
renderer.setAnimationLoop(now => {
  if(anim){ const k = Math.min(1, (now - anim.s) / 1400), e = k < .5 ? 2*k*k : 1 - Math.pow(-2*k + 2, 2)/2; cam.position.lerpVectors(anim.p0, anim.p1, e); ctl.target.lerpVectors(anim.t0, anim.t1, e); if(k >= 1) anim = null; }
  ctl.update(); renderer.render(scene, cam);
});
}
