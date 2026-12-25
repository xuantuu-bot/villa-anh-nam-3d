// ---- Kiến trúc: tường xây (tính toán thuần, không phụ thuộc THREE) ----
function archWalls(M, A){
  const UP = {T1:'T2', T2:'T3', T3:'M'};
  const LV = {}; M.levels.forEach(l => LV[l.id] = l.z);
  const FN = {T1:'Tầng 1', T2:'Tầng 2', T3:'Tầng 3'};
  const pip = (x, y, P) => { let c = false; for(let i = 0, j = P.length - 1; i < P.length; j = i++){ const a = P[i], b = P[j]; if((a[1] > y) !== (b[1] > y) && x < (b[0]-a[0])*(y-a[1])/(b[1]-a[1]) + a[0]) c = !c; } return c; };
  const beamsBy = {}, slabsBy = {}, opBy = {};
  M.beams.forEach(b => (beamsBy[b.floor] = beamsBy[b.floor] || []).push(b));
  M.slabs.forEach(s => (slabsBy[s.floor] = slabsBy[s.floor] || []).push(s));
  M.openings.forEach(o => (opBy[o.floor] = opBy[o.floor] || []).push(o));
  function beamHits(fl, x, y, tol){
    return (beamsBy[fl] || []).filter(b => {
      const dx = b.q[0]-b.p[0], dy = b.q[1]-b.p[1], L = Math.hypot(dx, dy);
      const u = ((x-b.p[0])*dx + (y-b.p[1])*dy) / L, v = Math.abs((x-b.p[0])*dy - (y-b.p[1])*dx) / L;
      return u >= -tol && u <= L + tol && v <= b.b/2 + tol;
    });
  }
  function slabHits(fl, x, y){
    if((opBy[fl] || []).some(o => pip(x, y, o.outer))) return [];
    return (slabsBy[fl] || []).filter(s => pip(x, y, s.outer) && !(s.holes || []).some(h => pip(x, y, h)));
  }
  // kết cấu chặn phía trên điểm (x,y) của tầng F
  function above(F, x, y){
    const U = UP[F];
    const bs = beamHits(U, x, y, 0);
    if(bs.length){ const b = bs.reduce((m, b) => (b.top-b.h) < (m.top-m.h) ? b : m); return {z: b.top - b.h, by: 'dầm ' + b.name, beam: b}; }
    const ss = slabHits(U, x, y);
    if(ss.length){ const s = ss.reduce((m, s) => (s.top-s.t) < (m.top-m.t) ? s : m); return {z: s.top - s.t, by: 'sàn (dày ' + s.t + ')', slab: s}; }
    return null;
  }
  function below(F, x, y){
    const ss = slabHits(F, x, y);
    if(ss.length) return {z: Math.max(...ss.map(s => s.top)), by: 'sàn'};
    const bs = beamHits(F, x, y, 0);
    if(bs.length) return {z: Math.max(...bs.map(b => b.top)), by: 'dầm'};
    return null;
  }
  const pieces = [], issues = [];
  const loc = (x, y) => '(' + (x/1000).toFixed(1) + '; ' + (y/1000).toFixed(1) + ') m';
  const untagged = {};
  A.walls.forEach((w, wi) => {
    if(A.openings && (w.m === 'bau' || (w.m === 'cua' && w.win))) return;
    const P = w.poly;
    // trục dài nhất
    let best = 0, ux = 1, uy = 0;
    for(let i = 0; i < P.length; i++){ const a = P[i], b = P[(i+1) % P.length], L = Math.hypot(b[0]-a[0], b[1]-a[1]); if(L > best){ best = L; ux = (b[0]-a[0])/L; uy = (b[1]-a[1])/L; } }
    const nx = -uy, ny = ux;
    const S = P.map(p => p[0]*ux + p[1]*uy), N = P.map(p => p[0]*nx + p[1]*ny);
    const s0 = Math.min(...S), s1 = Math.max(...S), n0 = Math.min(...N), n1 = Math.max(...N);
    let area = 0; for(let i = 0; i < P.length; i++){ const a = P[i], b = P[(i+1) % P.length]; area += a[0]*b[1] - b[0]*a[1]; } area = Math.abs(area)/2;
    const rectish = area > 0.8 * (s1-s0) * (n1-n0) && (n1 - n0) < 600;
    const nc = (n0 + n1) / 2, len = s1 - s0, th = n1 - n0;
    const pt = (s, n) => [s*ux + n*nx, s*uy + n*ny];
    const [cx, cy] = pt((s0+s1)/2, nc);
    const where = (w.code + ' · ' + loc(cx, cy));
    const fl = FN[w.f];
    // bước lấy mẫu dọc trục
    const steps = rectish ? Math.max(1, Math.round(len / 100)) : 1;
    const samp = [];
    for(let i = 0; i < steps; i++){
      const s = s0 + (i + .5) * len / steps;
      const [x, y] = pt(s, nc);
      const a = above(w.f, x, y), b = below(w.f, x, y);
      let edge = null;
      if(a && a.beam && rectish){
        const e1 = pt(s, n0 + 10), e2 = pt(s, n1 - 10);
        const ok1 = beamHits(UP[w.f], e1[0], e1[1], 0).length > 0, ok2 = beamHits(UP[w.f], e2[0], e2[1], 0).length > 0;
        if(!ok1 || !ok2) edge = a.beam;
      }
      samp.push({s, a, b, edge});
    }
    // gom đoạn có cùng đỉnh
    const runs = [];
    samp.forEach(p => {
      const key = p.a ? Math.round(p.a.z) + '|' + p.a.by : 'none';
      const last = runs[runs.length - 1];
      if(last && last.key === key){ last.n++; last.e = p.s; } else runs.push({key, a: p.a, b: p.b, n: 1, st: p.s, e: p.s});
    });
    const step = len / steps;
    const lvlF = LV[w.f], lvlU = LV[UP[w.f]];
    let flagged = [];
    const hasBeam = samp.some(p => p.a && p.a.beam), noBeam = samp.some(p => !p.a || !p.a.beam), noTop = samp.some(p => !p.a), noBot = samp.some(p => !p.b);
    if(w.m === 'dam' && !hasBeam && !noTop) flagged.push(['Tường ghi "dưới dầm" nhưng không có dầm', 'Phía trên không có dầm – đã xây tới đáy sàn tầng trên']);
    else if(w.m === 'dam' && hasBeam && noBeam && rectish && samp.filter(p => !p.a || !p.a.beam).length * step > 300) flagged.push(['Đỉnh tường giật cấp', 'Một đoạn ~' + Math.round(samp.filter(p => !p.a || !p.a.beam).length * step) + ' mm không có dầm phía trên → đoạn đó xây tới đáy sàn']);
    if(w.m === 'san' && hasBeam && samp.filter(p => p.a && p.a.beam).length * step > 150){ const bn = [...new Set(samp.filter(p => p.a && p.a.beam).map(p => p.a.beam.name))].join(', '); flagged.push(['Tường ghi "dưới sàn" nhưng có dầm', 'Dầm ' + bn + ' đi trên tường ~' + Math.round(samp.filter(p => p.a && p.a.beam).length * step) + ' mm → đoạn đó dừng ở đáy dầm']); }
    if(noTop && w.m !== 'bau' && w.m !== 'h1700') flagged.push(['Không có kết cấu phía trên', 'Không tìm thấy dầm/sàn ' + ({T2:'tầng 2',T3:'tầng 3',M:'tầng mái'}[UP[w.f]]) + ' trên đỉnh tường → tạm dựng tới cao độ tầng trên']);
    if(noBot) flagged.push(['Tường không có sàn đỡ', 'Chân tường rơi vào lỗ mở/ngoài phạm vi sàn kết cấu → tạm đặt ở cao độ sàn tầng']);
    const edgeS = samp.filter(p => p.edge);
    if(edgeS.length * step > 300 && (w.m === 'dam' || w.m === 'cua')){
      const b = edgeS[0].edge; const dx = b.q[0]-b.p[0], dy = b.q[1]-b.p[1], L = Math.hypot(dx, dy);
      const [ex, ey] = pt(edgeS[0].s, nc); const off = Math.abs((ex-b.p[0])*dy - (ey-b.p[1])*dx) / L;
      const over = Math.round(off + th/2 - b.b/2);
      if(over > 15) flagged.push(['Tường lệch mép dầm', 'Tường dày ' + Math.round(th) + ' lệch tâm ' + Math.round(off) + ' mm so với dầm ' + b.name + ' (' + b.b + 'x' + b.h + ') → mép tường ló ra ngoài đáy dầm ~' + over + ' mm, dài ~' + Math.round(edgeS.length*step) + ' mm']);
    }
    runs.forEach(r => {
      const sa = r.st - step/2, sb = r.e + step/2;
      let zb = r.b ? r.b.z : lvlF, zt = r.a ? r.a.z : (lvlU - 130);
      let top = r.a ? r.a.by : 'không có (tạm)';
      if(w.m === 'cua'){ zb = w.zb; }
      if(w.m === 'bau' || w.m === 'h1700'){ zt = Math.min(w.zt, zt); top = w.m === 'bau' ? 'bậu cửa sổ' : 'tường thấp 1.7 m'; }
      if(w.m === 'cua' && zt - zb < 100){
        flagged.push([zt - zb < 0 ? 'Đầu cửa cao hơn đáy kết cấu' : 'Khe trên đầu cửa quá nhỏ', 'Đầu ' + (w.win ? 'cửa sổ ' : 'cửa ') + (w.tag || '(chưa ký hiệu)') + ' ở +' + (zb/1000).toFixed(2) + ' m, ' + top + ' ở +' + (zt/1000).toFixed(2) + ' m → ' + (zt - zb < 0 ? 'cửa va vào kết cấu ' + Math.round(zb - zt) + ' mm' : 'chỉ còn ' + Math.round(zt - zb) + ' mm, nên đổ lanh tô liền dầm')]);
        return;
      }
      if(zt - zb < 20) return;
      const poly = rectish ? [pt(sa, n0), pt(sb, n0), pt(sb, n1), pt(sa, n1)].map(p => [Math.round(p[0]), Math.round(p[1])]) : P;
      pieces.push({wi, f: w.f, code: w.code, name: w.name, m: w.m, t: w.t, th: Math.round(th), poly, zb, zt, top, len: Math.round(sb - sa), tag: w.tag, tagW: w.tagW, tagH: w.tagH});
    });
    if(w.m === 'cua' && !w.win && !w.tag){ untagged[w.f] = (untagged[w.f] || 0) + 1; }
    if(w.m === 'bau' && w.sill <= 0) flagged.push(['Cửa sổ có tường dưới bậu nhưng bậu = 0', 'Cửa ' + (w.tag || '') + ' H=' + w.tagH + ' bằng cao độ đầu cửa tầng → kiểm tra lại cao độ bậu']);
    if(rectish && Math.abs(th - w.t) > 40 && th < 600) flagged.push(['Chiều dày vẽ khác ký hiệu', 'Nét vẽ dày ' + Math.round(th) + ' mm, lớp ghi b' + w.t + ' → dựng theo nét vẽ']);
    if(w.tag && w.tagW && Math.abs(w.len - w.tagW) > 30) flagged.push(['Bề rộng ô cửa khác ký hiệu', 'Ô chừa trên MB rộng ' + w.len + ' mm, ký hiệu ' + w.tag + ' ghi W=' + w.tagW]);
    const seen = new Set();
    flagged.forEach(f => { const k = f[0]; if(seen.has(k)) return; seen.add(k); issues.push({floor: fl, kind: f[0], where, note: f[1], wi, x: cx, y: cy}); });
    pieces.filter(p => p.wi === wi).forEach(p => p.bad = flagged.length > 0);
  });
  // ---- lỗ mở theo khung kính trên mặt đứng ----
  if(A.openings){
    const ops = A.openings.map((o, k) => { const L = Math.hypot(o.p1[0]-o.p0[0], o.p1[1]-o.p0[1]) || 1; return Object.assign({k, ux: (o.p1[0]-o.p0[0])/L, uy: (o.p1[1]-o.p0[1])/L, len: L}, o); });
    const FNm = {T1:'Tầng 1', T2:'Tầng 2', T3:'Tầng 3'};
    // cắt các đoạn tường hiện có
    const out = [];
    pieces.forEach(p => {
      const P = p.poly; if(P.length !== 4){ out.push(p); return; }
      let ux = P[1][0]-P[0][0], uy = P[1][1]-P[0][1]; const Lu = Math.hypot(ux, uy) || 1; ux /= Lu; uy /= Lu;
      let nx = P[2][0]-P[1][0], ny = P[2][1]-P[1][1]; const Ln = Math.hypot(nx, ny) || 1; nx /= Ln; ny /= Ln;
      const sA = P[0][0]*ux + P[0][1]*uy, sB = P[1][0]*ux + P[1][1]*uy, nA = P[0][0]*nx + P[0][1]*ny, nB = nA + Ln, nC = (nA + nB)/2;
      const hits = ops.filter(o => o.f === p.f && Math.abs(o.ux*uy - o.uy*ux) < .15 && Math.abs(((o.p0[0]+o.p1[0])/2)*nx + ((o.p0[1]+o.p1[1])/2)*ny - nC) < (Ln + (o.t || 200))/2 + 60)
        .map(o => { const a = o.p0[0]*ux + o.p0[1]*uy, b = o.p1[0]*ux + o.p1[1]*uy; return {o, s0: Math.max(sA, Math.min(a, b)), s1: Math.min(sB, Math.max(a, b)), z0: Math.max(p.zb, o.z0), z1: Math.min(p.zt, o.z1)}; })
        .filter(h => h.s1 - h.s0 > 20 && h.z1 - h.z0 > 20);
      if(!hits.length){ out.push(p); return; }
      const ss = [...new Set([sA, sB].concat(...hits.map(h => [h.s0, h.s1])))].sort((a, b) => a - b);
      const zs = [...new Set([p.zb, p.zt].concat(...hits.map(h => [h.z0, h.z1])))].sort((a, b) => a - b);
      const rect = (s0, s1) => [[s0*ux + nA*nx, s0*uy + nA*ny], [s1*ux + nA*nx, s1*uy + nA*ny], [s1*ux + nB*nx, s1*uy + nB*ny], [s0*ux + nB*nx, s0*uy + nB*ny]].map(q => [Math.round(q[0]), Math.round(q[1])]);
      for(let i = 0; i < ss.length - 1; i++){
        const sm = (ss[i] + ss[i+1])/2; let z0 = null;
        for(let j = 0; j < zs.length - 1; j++){
          const zm = (zs[j] + zs[j+1])/2, inOp = hits.some(h => sm > h.s0 && sm < h.s1 && zm > h.z0 && zm < h.z1);
          if(!inOp && z0 === null) z0 = zs[j];
          if((inOp || j === zs.length - 2) && z0 !== null){ const z1 = inOp ? zs[j] : zs[j+1]; if(z1 - z0 > 20) out.push(Object.assign({}, p, {poly: rect(ss[i], ss[i+1]), zb: z0, zt: z1, len: Math.round(ss[i+1]-ss[i]), cut: true})); z0 = null; }
        }
      }
    });
    pieces.length = 0; out.forEach(p => pieces.push(p));
    // xây bù phần tường quanh ô cửa trong khoảng hở trên mặt bằng
    const groups = [];
    ops.forEach(o => { const g = groups.find(g => g.f === o.f && Math.abs(g.ux*o.uy - g.uy*o.ux) < .05 && Math.abs((o.p0[0]-g.p0[0])*(-g.uy) + (o.p0[1]-g.p0[1])*g.ux) < 60); if(g) g.ops.push(o); else groups.push({f: o.f, ux: o.ux, uy: o.uy, p0: o.p0, t: o.t || 200, ops: [o]}); });
    groups.forEach(g => {
      const ux = g.ux, uy = g.uy, nx = -uy, ny = ux, nc = g.p0[0]*nx + g.p0[1]*ny, t = g.t;
      const onLine = pieces.filter(p => p.f === g.f && p.poly.length === 4).map(p => { const s = p.poly.map(q => q[0]*ux + q[1]*uy), n = p.poly.map(q => q[0]*nx + q[1]*ny); const L = Math.hypot(p.poly[1][0]-p.poly[0][0], p.poly[1][1]-p.poly[0][1]), dir = Math.abs(((p.poly[1][0]-p.poly[0][0])*uy - (p.poly[1][1]-p.poly[0][1])*ux)/(L || 1)); return {s0: Math.min(...s), s1: Math.max(...s), n0: Math.min(...n), n1: Math.max(...n), par: dir < .15, zb: p.zb, zt: p.zt}; })
        .filter(q => q.n0 - 60 <= nc && q.n1 + 60 >= nc);
      const iv = g.ops.map(o => { const a = o.p0[0]*ux + o.p0[1]*uy, b = o.p1[0]*ux + o.p1[1]*uy; return [Math.min(a, b), Math.max(a, b)]; }).sort((a, b) => a[0] - b[0]);
      const clusters = [];
      iv.forEach(v => { const c = clusters[clusters.length - 1]; if(c && v[0] <= c[1] + 1100) c[1] = Math.max(c[1], v[1]); else clusters.push([v[0], v[1]]); });
      clusters.forEach(([c0, c1]) => {
        const left = onLine.filter(q => q.s1 <= c0 + 30).map(q => q.s1), right = onLine.filter(q => q.s0 >= c1 - 30).map(q => q.s0);
        let S0 = c0, S1 = c1;
        if(left.length && c0 - Math.max(...left) <= 1100) S0 = Math.max(...left);
        if(right.length && Math.min(...right) - c1 <= 1100) S1 = Math.min(...right);
        // các đoạn đã có trong khoảng thì bỏ qua
        const occupied = onLine.filter(q => q.par && q.s0 < S1 - 20 && q.s1 > S0 + 20);
        const myOps = g.ops.map(o => { const a = o.p0[0]*ux + o.p0[1]*uy, b = o.p1[0]*ux + o.p1[1]*uy; return {o, s0: Math.min(a, b), s1: Math.max(a, b)}; }).filter(h => h.s1 > S0 && h.s0 < S1);
        const ss = [...new Set([S0, S1].concat(...myOps.map(h => [Math.max(S0, h.s0), Math.min(S1, h.s1)]), ...occupied.map(q => [Math.max(S0, q.s0), Math.min(S1, q.s1)])))].sort((a, b) => a - b);
        const rect = (s0, s1) => [[s0*ux + (nc - t/2)*nx, s0*uy + (nc - t/2)*ny], [s1*ux + (nc - t/2)*nx, s1*uy + (nc - t/2)*ny], [s1*ux + (nc + t/2)*nx, s1*uy + (nc + t/2)*ny], [s0*ux + (nc + t/2)*nx, s0*uy + (nc + t/2)*ny]].map(q => [Math.round(q[0]), Math.round(q[1])]);
        for(let i = 0; i < ss.length - 1; i++){
          const sa = ss[i], sb = ss[i+1], sm = (sa + sb)/2;
          if(sb - sa < 20) continue;
          const occZ = occupied.filter(q => sm > q.s0 && sm < q.s1).map(q => [q.zb, q.zt]);
          const x = sm*ux + nc*nx, y = sm*uy + nc*ny;
          const a = above(g.f, x, y), b = below(g.f, x, y);
          const zb = b ? b.z : LV[g.f], zt = a ? a.z : LV[UP[g.f]] - 130;
          const here = myOps.filter(h => sm > h.s0 && sm < h.s1).map(h => h.o).sort((p, q) => p.z0 - q.z0);
          let z = zb; const add = (Z0, Z1, m, o) => { let segs = [[Z0, Z1]]; occZ.forEach(([a, b]) => { segs = segs.flatMap(([c, d]) => (b <= c || a >= d) ? [[c, d]] : [[c, Math.max(c, a)], [Math.min(d, b), d]]); }); segs.forEach(([z0, z1]) => { if(z1 - z0 > 20) pieces.push({wi: 10000 + g.ops[0].k, f: g.f, code: 'xây bù', name: m === 'cua' ? 'Tường trên đầu cửa (theo mặt đứng)' : (m === 'bau' ? 'Tường dưới bậu (theo mặt đứng)' : 'Trụ/tường giữa ô kính (theo mặt đứng)'), m, t, th: t, poly: rect(sa, sb), zb: z0, zt: z1, top: a ? a.by : 'không có (tạm)', len: Math.round(sb - sa), tag: o ? o.tag : undefined, tagW: o ? Math.round(o.len) : undefined, tagH: o ? o.z1 - o.z0 : undefined}); }); };
          if(!here.length){ add(zb, zt, 'dam'); continue; }
          here.forEach((o, j) => { add(z, Math.max(z, o.z0), j === 0 ? 'bau' : 'dam', o); z = Math.max(z, o.z1); });
          const top = here[here.length - 1];
          if(zt - z < 100 && zt - z > -5){ issues.push({floor: FNm[g.f], kind: 'Khe trên đầu cửa quá nhỏ', where: (top.tag || 'ô kính') + ' · (' + (x/1000).toFixed(1) + '; ' + (y/1000).toFixed(1) + ') m', note: 'Đầu khung ở +' + (top.z1/1000).toFixed(2) + ' m, ' + (a ? a.by : 'kết cấu') + ' ở +' + (zt/1000).toFixed(2) + ' m → chỉ còn ' + Math.round(zt - z) + ' mm, nên đổ lanh tô liền dầm', x, y}); }
          else if(zt < z - 5){ issues.push({floor: FNm[g.f], kind: 'Đầu cửa cao hơn đáy kết cấu', where: (top.tag || 'ô kính') + ' · (' + (x/1000).toFixed(1) + '; ' + (y/1000).toFixed(1) + ') m', note: 'Đầu khung ở +' + (top.z1/1000).toFixed(2) + ' m cao hơn ' + (a ? a.by : 'kết cấu') + ' ở +' + (zt/1000).toFixed(2) + ' m', x, y}); }
          add(z, zt, 'cua', top);
        }
      });
    });
    // so khung mặt đứng với ký hiệu trên mặt bằng
    const tagsByF = {}; (A.doors || []).forEach(d => (tagsByF[d.f] = tagsByF[d.f] || {})[d.n] = d);
    const seenT = new Set();
    ops.forEach(o => { if(!o.tag || seenT.has(o.f + o.tag)) return; const d = (tagsByF[o.f] || {})[o.tag]; if(!d) return; seenT.add(o.f + o.tag);
      const parts = ops.filter(q => q.f === o.f && q.tag === o.tag);
      const sv = parts.flatMap(q => [q.p0[0]*o.ux + q.p0[1]*o.uy, q.p1[0]*o.ux + q.p1[1]*o.uy]), W = Math.round(Math.max(...sv) - Math.min(...sv)), H = Math.max(...parts.map(q => q.z1)) - Math.min(...parts.map(q => q.z0));
      if(Math.abs(W - d.W) > 60 || Math.abs(H - d.H) > 60) issues.push({floor: FNm[o.f], kind: 'Khung cửa trên mặt đứng khác ký hiệu', where: o.tag + ' · (' + (o.p0[0]/1000).toFixed(1) + '; ' + (o.p0[1]/1000).toFixed(1) + ') m', note: 'Mặt đứng: ' + W + ' × ' + H + ' (bậu +' + ((Math.min(...parts.map(q => q.z0)))/1000).toFixed(2) + ' m); ký hiệu: W=' + d.W + ' H=' + d.H, x: o.p0[0], y: o.p0[1]});
    });
  }
  Object.entries(untagged).forEach(([F, n]) => issues.push({floor: FN[F], kind: 'Cửa đi chưa có ký hiệu', where: n + ' đoạn tường trên đầu cửa', note: 'Các cửa trong nhà không có ký hiệu W×H → đầu cửa lấy tạm theo cửa đi của tầng: H=' + A.head[F] + ' mm tính từ FFL'}));
  return {pieces, issues, above};
}


// ---- Trần thạch cao ----
function clipHalf(P, ux, uy, sm, keepLess){
  const out = [], inside = p => keepLess ? (p[0]*ux + p[1]*uy) <= sm : (p[0]*ux + p[1]*uy) >= sm;
  for(let i = 0; i < P.length; i++){
    const a = P[i], b = P[(i+1) % P.length], ia = inside(a), ib = inside(b);
    if(ia) out.push(a);
    if(ia !== ib){ const sa = a[0]*ux + a[1]*uy, sb = b[0]*ux + b[1]*uy, t = (sm - sa) / (sb - sa); out.push([a[0] + (b[0]-a[0])*t, a[1] + (b[1]-a[1])*t]); }
  }
  return out;
}
function offsetPoly(P, d){
  // dịch các cạnh vào trong d (đa giác lồi), trả về đa giác mới
  let A = 0; for(let i = 0; i < P.length; i++){ const p = P[i], q = P[(i+1) % P.length]; A += p[0]*q[1] - q[0]*p[1]; }
  const sg = A > 0 ? 1 : -1, L = [];
  for(let i = 0; i < P.length; i++){ const a = P[i], b = P[(i+1) % P.length], l = Math.hypot(b[0]-a[0], b[1]-a[1]) || 1, nx = -(b[1]-a[1])/l*sg, ny = (b[0]-a[0])/l*sg; L.push([[a[0]+nx*d, a[1]+ny*d], [b[0]+nx*d, b[1]+ny*d]]); }
  return L.map((l, i) => { const m = L[(i - 1 + L.length) % L.length]; const [p1, p2] = m, [p3, p4] = l; const den = (p2[0]-p1[0])*(p4[1]-p3[1]) - (p2[1]-p1[1])*(p4[0]-p3[0]); if(Math.abs(den) < 1e-9) return p3; const t = ((p3[0]-p1[0])*(p4[1]-p3[1]) - (p3[1]-p1[1])*(p4[0]-p3[0]))/den; return [p1[0] + (p2[0]-p1[0])*t, p1[1] + (p2[1]-p1[1])*t]; });
}
function archCeil(M, C, AW){
  const FN = {T1:'Tầng 1', T2:'Tầng 2', T3:'Tầng 3'};
  const pip = (x, y, P) => { let c = false; for(let i = 0, j = P.length - 1; i < P.length; j = i++){ const a = P[i], b = P[j]; if((a[1] > y) !== (b[1] > y) && x < (b[0]-a[0])*(y-a[1])/(b[1]-a[1]) + a[0]) c = !c; } return c; };
  const area = P => { let a = 0; for(let i = 0; i < P.length; i++){ const p = P[i], q = P[(i+1) % P.length]; a += p[0]*q[1] - q[0]*p[1]; } return Math.abs(a)/2; };
  const byF = {};
  C.regions.forEach(r => { r.a = area(r.poly); r.kids = []; (byF[r.f] = byF[r.f] || {})[r.id] = r; });
  C.regions.forEach(r => { if(r.parent !== null && r.parent !== undefined) byF[r.f][r.parent].kids.push(r); });
  C.regions.forEach(r => { if(r.cove && !(r.poly.length >= 3)) r.cove = null; if(r.grid != null) r.gridF = C.feats[r.grid]; if(r.terrace){ const t = r.terrace; t.rise = r.zc - t.base; t.rings = [1, 2].map(k => offsetPoly(r.poly, t.w * k)); } });
  const loc = (x, y) => '(' + (x/1000).toFixed(1) + '; ' + (y/1000).toFixed(1) + ') m';
  const lvTxt = z => '+' + (z/1000).toFixed(2) + ' m';
  // cao độ trần tại điểm (kể cả trần dốc)
  // khoảng cách từ điểm tới mép ô
  const cachMep = (r, x, y) => { let d = 1e9; r.poly.forEach((a, i) => { const b = r.poly[(i+1) % r.poly.length], dx = b[0]-a[0], dy = b[1]-a[1], L2 = dx*dx + dy*dy || 1, t = Math.max(0, Math.min(1, ((x-a[0])*dx + (y-a[1])*dy)/L2)); d = Math.min(d, Math.hypot(x - a[0] - t*dx, y - a[1] - t*dy)); }); return d; };
  // khung = true: mặt trần chính, bỏ qua gờ hắt đèn (để đặt khung xương)
  function hProf(r, x, y, khung){
    if(r.sec){ const c = r.sec, d = cachMep(r, x, y); if(!khung || d < c.dinh[0]) for(const [d0, z0, d1, z1] of c.day) if(d >= d0 && d < d1) return c.base + z0 + (z1 - z0)*(d - d0)/(d1 - d0); return r.zc; }
    if(r.gridF){ const g = r.gridF; return g.tiles.some(t => pip(x, y, t)) ? g.wood : g.bot; }
    if(r.terrace){ const t = r.terrace; const k = 1 + t.rings.filter(q => pip(x, y, q)).length; return t.base + t.rise * k / 3; }
    if(r.cove){ const c = r.cove; let d = 1e9; r.poly.forEach((a, i) => { const b = r.poly[(i+1) % r.poly.length], dx = b[0]-a[0], dy = b[1]-a[1], L2 = dx*dx + dy*dy || 1, t = Math.max(0, Math.min(1, ((x-a[0])*dx + (y-a[1])*dy)/L2)); d = Math.min(d, Math.hypot(x - a[0] - t*dx, y - a[1] - t*dy)); }); return d >= c.w ? r.zc : c.base + (r.zc - c.base) * (1 - Math.cos(Math.PI/2 * d / c.w)); }
    const p = r.prof, rise = p.crown - p.base;
    if(p.box && !khung && pip(x, y, p.box)){ const s = x*p.u[0] + y*p.u[1], e = Math.abs(s - (p.s0 + p.s1)/2), [a, b] = p.hop; return p.base + (e <= a[0] ? a[1] : a[1] + (b[1]-a[1])*(e-a[0])/(b[0]-a[0])); }
    if(p.type === 'dome'){
      const d = p.R - Math.hypot(x - p.cx, y - p.cy), w = 350;
      if(d <= 0) return p.base;
      return p.base + (d >= w ? rise : rise * (1 - Math.cos(Math.PI/2 * d / w)));
    }
    const s = x*p.u[0] + y*p.u[1], span = p.s1 - p.s0, d = Math.min(s - p.s0, p.s1 - s);
    if(d <= 0) return p.base;
    if(p.go && d < p.go && !khung) return p.base;
    if(p.type === 'gable') return p.chan ? p.base + p.chan + (rise - p.chan) * d/(span/2) : p.base + rise * Math.min(1, (d + 20)/(span/2 - p.vai + 20));
    const sag = rise - p.chan, R = (span*span/4 + sag*sag)/(2*sag); // vòm cung tròn
    return p.crown - R + Math.sqrt(Math.max(0, R*R - (span/2 - d)*(span/2 - d)));
  }
  function hAt(r, x, y){ return (r.sec || r.prof || r.gridF || r.terrace || r.cove) ? hProf(r, x, y) : r.zc; }
  function regionAt(F, x, y){ let best = null; Object.values(byF[F] || {}).forEach(r => { if(pip(x, y, r.poly) && (!best || r.a < best.a)) best = r; }); return best && best.absorbed != null ? byF[F][best.absorbed] : best; }
  function ceilAt(F, x, y){ const r = regionAt(F, x, y); return r && !r.void && r.zc != null ? r : null; }
  const surfaces = [], bands = [], strips = [], issues = [], marks = C.marks || [];
  C.issues.forEach(i => issues.push({floor: FN[i.f], kind: i.kind, where: i.where, note: i.note}));
  const band = (f, a, b, z0a, z0b, z1a, z1b, title) => bands.push({f, a, b, z0a, z0b, z1a, z1b, title});
  C.regions.forEach(r => {
    if(r.void || r.zc == null || r.absorbed != null) return;
    surfaces.push(r);
    const p = r.parent != null ? byF[r.f][r.parent] : null;
    if(r.gridF){
      const g = r.gridF, P = g.frame;
      P.forEach((a, i) => { const b = P[(i+1) % P.length]; const zs = [.1, .5, .9].map(t => AW.above(r.f, a[0] + (b[0]-a[0])*t, a[1] + (b[1]-a[1])*t)).filter(Boolean).map(q => q.z); const top = zs.length ? Math.min(...zs) : g.wood + 300; band(r.f, a, b, g.base, g.base, top, top, 'Mặt dựng thạch cao lên trần BT (' + g.c + ')'); });
    }
    if(r.terrace){
      const t = r.terrace;
      [r.poly].concat(t.rings).forEach((Q, k) => Q.forEach((a, i) => { const z0 = k === 0 ? t.base : t.base + t.rise * k/3, z1 = t.base + t.rise * (k+1)/3; band(r.f, a, Q[(i+1) % Q.length], z0, z0, z1, z1, 'Bậc trần (' + t.c + ')'); }));
    }
    if(!r.sec && !r.day && !r.prof && !r.gridF && !r.terrace && !r.cove && p && !p.void && p.zc != null && Math.abs(p.zc - r.zc) > 5){
      const z0 = Math.min(p.zc, r.zc), z1 = Math.max(p.zc, r.zc);
      r.poly.forEach((a, i) => band(r.f, a, r.poly[(i+1) % r.poly.length], z0, z0, z1, z1, 'Giật cấp trần'));
    }
    const xs = r.poly.map(q => q[0]), ys = r.poly.map(q => q[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    const st = Math.max(200, Math.sqrt((x1-x0)*(y1-y0)/900));
    let min = null;
    for(let x = x0 + st/2; x < x1; x += st) for(let y = y0 + st/2; y < y1; y += st){
      if(!pip(x, y, r.poly) || r.kids.some(k => pip(x, y, k.poly))) continue;
      const a = AW.above(r.f, x, y); if(!a) continue;
      const h = hAt(r, x, y), c = a.z - h;
      if(!min || c < min.c) min = {c, x, y, by: a.by, z: a.z, h};
    }
    r.clr = min;
    if(min && min.c < 100){
      r.bad = true;
      issues.push({floor: FN[r.f], kind: min.c < 0 ? 'Trần đâm vào kết cấu' : 'Khoảng hở trên trần < 100 mm', where: (r.cl || 'Trần') + ' ' + lvTxt(r.zc) + (r.prof ? ' (' + r.prof.c + ')' : '') + ' · ' + loc(min.x, min.y), note: 'Trần ở ' + lvTxt(min.h) + ', ' + min.by + ' đáy ở ' + lvTxt(min.z) + ' → ' + (min.c < 0 ? 'trần cao hơn đáy kết cấu ' + Math.round(-min.c) + ' mm' : 'chỉ còn ' + Math.round(min.c) + ' mm cho khung xương'), x: min.x, y: min.y, ceil: r});
    }
  });
  // chi tiết theo ký hiệu mặt cắt
  (C.feats || []).forEach(ft => {
    if(ft.t === 'recess'){
      const [p0, p1, q1, q0] = ft.poly;
      strips.push({f: ft.f, poly: ft.poly, z: ft.z1, c: ft.c});
      band(ft.f, q0, q1, ft.z0, ft.z0, ft.z1, ft.z1, 'Hộp rèm ' + ft.c);
      band(ft.f, p0, q0, ft.z0, ft.z0, ft.z1, ft.z1, 'Hộp rèm ' + ft.c);
      band(ft.f, p1, q1, ft.z0, ft.z0, ft.z1, ft.z1, 'Hộp rèm ' + ft.c);
      const a = AW.above(ft.f, (p0[0]+p1[0]+q0[0]+q1[0])/4, (p0[1]+p1[1]+q0[1]+q1[1])/4);
      if(a && a.z - ft.z1 < 0) issues.push({floor: FN[ft.f], kind: 'Hộp rèm đâm vào kết cấu', where: ft.c + ' · ' + loc((p0[0]+p1[0])/2, (p0[1]+p1[1])/2), note: 'Đỉnh hộp rèm ở ' + lvTxt(ft.z1) + ', ' + a.by + ' đáy ở ' + lvTxt(a.z) + ' → vướng ' + Math.round(ft.z1 - a.z) + ' mm', x: (p0[0]+p1[0])/2, y: (p0[1]+p1[1])/2});
    } else if(ft.t === 'khe'){ const [a, b] = ft.tuong, [c, d] = ft.mo, [e, g] = ft.sau, z = ft.z0, t = ' (C13)', K = ft.f;
      band(K, c, d, z, z, z + 50, z + 50, 'Gờ đỡ LED' + t); band(K, e, g, z, z, ft.z1, ft.z1, 'Thành hõm hắt LED' + t);
      [[a, e], [b, g]].forEach(([p, q]) => band(K, p, q, z, z, ft.z1, ft.z1, 'Đầu khe hắt LED' + t));
      strips.push({f: K, poly: [a, b, g, e], z: ft.z1, c: 'C13', ten: 'Mặt trên khe hắt LED', day: 9}, {f: K, poly: [c, d, g, e], z: z + 22, c: 'C13', ten: 'Mặt gờ đỡ LED', day: 12});
    } else if(ft.t === 'mep'){ const n = ft.poly.length, sg = ft.poly.reduce((x, p, i) => { const q = ft.poly[(i+1) % n]; return x + p[0]*q[1] - q[0]*p[1]; }, 0) > 0 ? -1 : 1, t = ' (C14)';
      const CA = ft.canh.map(i => [ft.poly[i], ft.poly[(i+1) % n]]), noi = (ft.cot || []).map(([i, j]) => [ft.poly[i], ft.poly[j]]), G = CA.concat(noi), mep = p => { const D = G.filter(g => g.some(q => q[0] === p[0] && q[1] === p[1])).map(([u, v]) => { const l = Math.hypot(v[0]-u[0], v[1]-u[1]); return [(v[1]-u[1])/l*sg, -(v[0]-u[0])/l*sg]; }); if(D.length < 2) return [p[0] + D[0][0]*50, p[1] + D[0][1]*50]; const m = [D[0][0]+D[1][0], D[0][1]+D[1][1]], k = 100/(m[0]*m[0]+m[1]*m[1]); return [p[0] + m[0]*k, p[1] + m[1]*k]; };
      G.forEach(([a, b], q) => { const c = mep(a), d = mep(b), ra = (p, e) => [p[0] - 4*(e[0]-p[0]), p[1] - 4*(e[1]-p[1])]; if(q < CA.length) strips.push({f: ft.f, poly: [a, b, ra(b, d), ra(a, c)], z: ft.chi[1] - 50, c: 'C14', ten: 'Lớp hoàn thiện sàn dày 50, lên cote tầng 2', day: 50}); if(q < CA.length) band(ft.f, a, b, ft.z0 + 50, ft.z0 + 50, ft.z1, ft.z1, 'Mặt dựng có miệng gió' + t);
        strips.push({f: ft.f, poly: [a, b, d, c], z: ft.z0, c: 'C14', ten: 'Gờ chân 50x50', day: 50}, {f: ft.f, poly: [a, b, d, c], z: ft.chi[0], c: 'C14', ten: 'Chỉ hồ hoặc thạch cao 50x200', day: ft.chi[1] - ft.chi[0]}); });
    } else if(ft.t === 'dung'){ const n = ft.poly.length, Q = offsetPoly(ft.poly, ft.day);
      ft.poly.forEach((a, i) => { const j = (i+1) % n; strips.push({f: ft.f, poly: [a, ft.poly[j], Q[j], Q[i]], z: ft.z0, c: ft.c, ten: 'Mặt dựng thạch cao cao ' + ft.cao, day: ft.cao}); });
    } else if(ft.t === 'cap'){ band(ft.f, ft.a, ft.b, ft.z0, ft.z0, ft.z1, ft.z1, ft.c ? 'Mặt dựng giật cấp (' + ft.c + ')' : 'Mặt dựng giật cấp trần');
    } else if(ft.t === 'face'){
      const zs = [0, .25, .5, .75, 1].map(t => AW.above(ft.f, ft.a[0] + (ft.b[0]-ft.a[0])*t, ft.a[1] + (ft.b[1]-ft.a[1])*t)).filter(Boolean).map(a => a.z);
      const top = zs.length ? Math.min(...zs) : null;
      if(top && top > ft.z0) band(ft.f, ft.a, ft.b, ft.z0, ft.z0, top, top, 'Mặt dựng thạch cao lên trần BT (' + ft.c + ')');
      else issues.push({floor: FN[ft.f], kind: 'Không dựng được mặt dựng', where: ft.c + ' · ' + loc(ft.a[0], ft.a[1]), note: 'Không tìm thấy dầm/sàn phía trên mép trần để kéo mặt dựng lên'});
    }
  });
  marks.forEach(m => { const r = m.hit != null ? byF[m.f][m.hit] : null; m.z = r ? r.zc : null; });
  // đầu cửa so với trần hai bên
  const seen = new Set();
  AW.pieces.filter(p => p.m === 'cua').forEach(p => {
    if(seen.has(p.wi)) return; seen.add(p.wi);
    const P = p.poly, cx = P.reduce((s, q) => s + q[0], 0)/P.length, cy = P.reduce((s, q) => s + q[1], 0)/P.length;
    let nx = P[2][0]-P[1][0], ny = P[2][1]-P[1][1]; const L = Math.hypot(nx, ny) || 1; nx /= L; ny /= L;
    const d = L/2 + 200;
    [[cx + nx*d, cy + ny*d], [cx - nx*d, cy - ny*d]].some(([x, y]) => {
      const r = ceilAt(p.f, x, y); if(!r) return false;
      const h = hAt(r, x, y);
      if(h < p.zb - 10){
        const assumed = !p.tag;
        issues.push({floor: FN[p.f], kind: assumed ? 'Trần thấp hơn đầu cửa (H cửa giả định)' : 'Trần thấp hơn đầu cửa', where: (p.tag || 'cửa chưa ký hiệu') + ' · ' + loc(cx, cy), note: 'Đầu cửa ở ' + lvTxt(p.zb) + (assumed ? ' (H giả định)' : ' (H=' + p.tagH + ')') + ', trần ' + (r.cl || '') + ' bên cạnh ở ' + lvTxt(h) + ' → cửa bị trần che ' + Math.round(p.zb - h) + ' mm', wi: p.wi, x: cx, y: cy});
        return true;
      }
      return false;
    });
  });
  return {surfaces, bands, strips, marks, issues, hAt, hProf, kids: r => r.kids.filter(k => k.absorbed == null), det: C.det || {}};
}
// ---- vẽ trần (cần THREE) ----
function renderCeil(CE, K){
  const {extrude, mat, addEdges, grp, mm, label, ceilMeshes, CCOL, CNAME} = K;
  const lv = z => '+' + (z/1000).toFixed(3) + ' m';
  CE.surfaces.forEach(r => {
    const color = (CCOL[r.cl] || 0xeeeeee);
    const net = (r.a - r.kids.reduce((s, k) => s + k.a, 0)) / 1e6;
    const ud = {cid: r.f + r.id, title: (CNAME[r.cl] || 'Trần') + (r.cl ? ' (' + r.cl + ')' : ''), rows: [['Cao độ đáy trần', lv(r.zc) + ' = FFL ' + (r.ffl/1000).toFixed(2) + ' + ' + r.lv], ['Diện tích ô (trừ ô con)', net.toFixed(2) + ' m²']]
      .concat(r.clr ? [['Hở nhỏ nhất tới kết cấu', Math.round(r.clr.c) + ' mm (' + r.clr.by + ')']] : [])
      .concat(r.det && r.det.length ? r.det.map(c => ['Mặt cắt ' + c, CE.det[c] || '']) : [])
      .concat(r.inh ? [['Cao độ', 'Không có ký hiệu riêng – lấy ' + r.inh]] : [])};
    if(r.gridF){
      const g = r.gridF;
      ud.rows = [['Kiểu', CE.det[g.c] || g.c], ['Trần thạch cao quanh ô', lv(g.base)], ['Mặt trần gỗ', lv(g.wood)], ['Đáy dầm gỗ', lv(g.bot)], ['Số tấm', g.tiles.length]].concat(ud.rows.slice(1));
      if(g.nan){ // nan lam dưới ván
        const q = g.nan, U = q.u, N = [-U[1], U[0]], tr = (p, v) => p[0]*v[0] + p[1]*v[1], pos = [];
        g.tiles.forEach(T => { const A = T.map(p => tr(p, U)), B = T.map(p => tr(p, N)), a0 = Math.min(...A), a1 = Math.max(...A), b0 = Math.min(...B) + 2, b1 = Math.max(...B) - 2, n = Math.floor((a1 - a0)/q.buoc), le = (a1 - a0 - n*q.buoc)/2 + (q.buoc - q.rong)/2, z1 = g.wood, z0 = z1 - q.cao, D = (a, b, z) => [mm(U[0]*a + N[0]*b), mm(z), -mm(U[1]*a + N[1]*b)];
          for(let i = 0; i < n; i++){ const s = a0 + le + i*q.buoc, e = s + q.rong; [[[s,b0,z0],[e,b0,z0],[e,b1,z0],[s,b1,z0]], [[s,b0,z1],[s,b0,z0],[s,b1,z0],[s,b1,z1]], [[e,b0,z0],[e,b0,z1],[e,b1,z1],[e,b1,z0]], [[s,b0,z0],[s,b0,z1],[e,b0,z1],[e,b0,z0]], [[s,b1,z0],[e,b1,z0],[e,b1,z1],[s,b1,z1]]].forEach(f => [0,1,2,0,2,3].forEach(k => pos.push(...D(...f[k])))); } });
        const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); gg.computeVertexNormals(); const nm = new THREE.Mesh(gg, mat(0xa67647, .95)); nm.userData = {title: 'Nan gỗ lam (' + g.c + ')', rows: [['Nan', q.rong + 'x' + q.cao + ' mm, tim cách tim ' + q.buoc + ' mm (đo trên mặt cắt)'], ['Mặt cắt ' + g.c, CE.det[g.c] || '']]}; grp(r.f, 'ceil').add(nm); }
      g.tiles.forEach(T => { const m = extrude(T, [], g.wood, 15, mat(0xb98a5c, .95)); m.userData = ud; addEdges(m); grp(r.f, 'ceil').add(m); ceilMeshes.push(m); });
      g.dam.forEach(q => { const m = extrude(q.o, q.h, g.bot, g.wood - g.bot, mat(0x8a5f36, .95)); m.userData = ud; addEdges(m); grp(r.f, 'ceil').add(m); ceilMeshes.push(m); });
      return;
    }
    // dải mặt quét theo nét mặt cắt: Q là danh sách [đường, cao độ], mỗi đường cùng số điểm
    const quetNet = (Q, kin, title, mau, rows) => { const pos = []; for(let k = 0; k + 1 < Q.length; k++){ const [A, za] = Q[k], [B, zb] = Q[k+1], n = A.length; for(let i = 0; i < (kin ? n : n - 1); i++){ const j = (i+1) % n, v = [[A[i], za], [A[j], za], [B[j], zb], [A[i], za], [B[j], zb], [B[i], zb]]; v.forEach(([p, z]) => pos.push(mm(p[0]), mm(z), -mm(p[1]))); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat(mau, .95)); m.userData = {title, rows}; grp(r.f, 'ceil').add(m); };
    if(r.day){ const m = extrude(r.poly, r.kids.filter(k => k.absorbed == null || k.absorbed === r.id).map(k => k.poly), r.zc, r.day, mat(0x8a5f36, .95)); m.userData = {title: 'Nẹp gỗ 60x20 quanh ô (C12)', rows: [['Đáy nẹp', lv(r.zc)], ['Mặt cắt C12', CE.det.C12 || '']]}; addEdges(m); grp(r.f, 'ceil').add(m); return; }
    if(r.sec){
      const c = r.sec, ten = ' (' + c.c + ')', rows = [['Mặt cắt ' + c.c, CE.det[c.c] || ''], ['Mặt trần thấp', lv(c.base)], ['Mặt trần trong ô', lv(r.zc)]];
      c.net.forEach(([t, m, P]) => quetNet(P.map(([d, z]) => [d ? offsetPoly(r.poly, d) : r.poly, c.base + z]), true, t + ten, m === 'go' ? 0x8a5f36 : 0xdedad2, rows));
      ud.rows = [['Kiểu', CE.det[c.c] || c.c], ['Mặt trần thấp', lv(c.base)], ['Mặt trần trong ô', lv(r.zc)]].concat(ud.rows.slice(1).filter(q => !/^Mặt cắt/.test(q[0])));
      const m = extrude(c.dinh[0] ? offsetPoly(r.poly, c.dinh[0]) : r.poly, r.kids.filter(k => k.absorbed == null).map(q => q.poly), r.zc, 12, mat(color, .9)); m.userData = ud; addEdges(m); grp(r.f, 'ceil').add(m); ceilMeshes.push(m);
      return;
    }
    if(r.cove){
      const c = r.cove, NK = 6, rings = [];
      for(let k = 0; k <= NK; k++) rings.push(k ? offsetPoly(r.poly, c.w * k/NK) : r.poly);
      const pos = [], idx = [];
      rings.forEach((Q, k) => { const z = mm(c.base + (r.zc - c.base) * (1 - Math.cos(Math.PI/2 * k/NK))); Q.forEach(p => pos.push(mm(p[0]), z, -mm(p[1]))); });
      const n = r.poly.length;
      for(let k = 0; k < NK; k++) for(let i = 0; i < n; i++){ const a = k*n + i, b = k*n + (i+1)%n, cc = (k+1)*n + (i+1)%n, d = (k+1)*n + i; idx.push(a, b, cc, a, cc, d); }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
      ud.rows = [['Kiểu', CE.det[c.c] || c.c], ['Chân hắt', lv(c.base)], ['Mặt trần', lv(r.zc)]].concat(ud.rows.slice(1));
      const cm = new THREE.Mesh(geo, mat(color, .9)); cm.userData = ud; grp(r.f, 'ceil').add(cm); ceilMeshes.push(cm);
      const m = extrude(rings[NK], r.kids.filter(k => k.absorbed == null || k.absorbed === r.id).map(q => q.poly), r.zc, 15, mat(color, .9)); m.userData = ud; addEdges(m); grp(r.f, 'ceil').add(m); ceilMeshes.push(m);
      return;
    }
    if(r.terrace){
      const t = r.terrace, Q = [r.poly].concat(t.rings);
      ud.rows = [['Kiểu', CE.det[t.c] || t.c], ['Chân', lv(t.base)], ['Đỉnh', lv(r.zc)]].concat(ud.rows.slice(1));
      Q.forEach((P, k) => { const m = extrude(P, (Q[k+1] ? [Q[k+1]] : r.kids.filter(k => k.absorbed == null || k.absorbed === r.id).map(q => q.poly)), t.base + t.rise*(k+1)/3, 15, mat(color, .9)); m.userData = ud; addEdges(m); grp(r.f, 'ceil').add(m); ceilMeshes.push(m); });
      return;
    }
    if(r.prof){
      const pr = r.prof, ten = ' (' + pr.c + ')', rows = [['Mặt cắt ' + pr.c, CE.det[pr.c] || '']];
      // hai mép dọc theo trục vòm: e0 phía s0, e1 phía s1
      let P = r.poly.slice(0, 4); 
      const w = [-pr.u[1], pr.u[0]], tt = p => p[0]*w[0] + p[1]*w[1], T = P.map(tt), t0 = Math.min(...T), t1 = Math.max(...T), D = (s, t) => [pr.u[0]*s + w[0]*t, pr.u[1]*s + w[1]*t], duong = s => [D(s, t0), D(s, t1)], tim = (pr.s0 + pr.s1)/2, nua = (pr.s1 - pr.s0)/2;
      const net = []; const h = d => CE.hProf(r, ...D(pr.s0 + d, (t0 + t1)/2), true), het = pr.vai ? nua - pr.vai : nua, NA = pr.type === 'barrel' ? 24 : 1;
      for(let i = 0; i <= NA; i++){ const d = i ? (i === NA ? het - (pr.vai ? .01 : 0) : het*i/NA) : .01; net.push([d, h(d)]); }
      const X = (d, ben) => ben ? pr.s1 - d : pr.s0 + d;
      ud.rows = [['Kiểu', CE.det[pr.c] || pr.c], ['Chân', lv(pr.base)], ['Đỉnh', lv(pr.crown) + ' (cao ' + (pr.crown - pr.base) + ' mm)']].concat(ud.rows.slice(1).filter(q => !/^Mặt cắt/.test(q[0])));
      const pos = []; const mat4 = (A, B, za, zb) => [[A[0], za], [A[1], za], [B[1], zb], [A[0], za], [B[1], zb], [B[0], zb]].forEach(([p, z]) => pos.push(mm(p[0]), mm(z), -mm(p[1])));
      [0, 1].forEach(ben => { for(let i = 0; i < NA; i++) mat4(duong(X(net[i][0], ben)), duong(X(net[i+1][0], ben)), net[i][1], net[i+1][1]); });
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.computeVertexNormals(); const m = new THREE.Mesh(geo, mat(color, .92)); m.userData = ud; grp(r.f, 'ceil').add(m); ceilMeshes.push(m);
      [0, 1].forEach(ben => { if(pr.chan) quetNet([[0, pr.base], [0, pr.base + pr.chan]].map(([d, z]) => [duong(X(d, ben)), z]), false, 'Chân đứng' + ten, 0xdedad2, rows);
        if(pr.go) quetNet([[0, 0], [pr.go, 0], [pr.go, pr.goCao], [pr.go - 9, pr.goCao], [pr.go - 9, pr.goCao - 16], [0, pr.goCao - 16]].map(([d, z]) => [duong(X(d, ben)), pr.base + z]), false, 'Gờ hắt LED' + ten, 0xdedad2, rows);
        if(pr.hop) quetNet([[0, pr.hop[0][1]]].concat(pr.hop, [[pr.vai, pr.crown - pr.base]]).map(([e, z]) => [duong(tim + (ben ? e : -e)), pr.base + z]), false, 'Hộp gỗ giữa ô ôm dầm' + ten, 0x8a5f36, rows.concat([['Đáy hộp', lv(pr.base + pr.hop[0][1])]])); });
      // mặt hồi hai đầu
      [t0, t1].forEach(t => { const pos = []; if(pr.vai){ const a = D(tim - pr.vai, t), b = D(tim + pr.vai, t); [[a, pr.base], [b, pr.base], [b, pr.crown], [a, pr.base], [b, pr.crown], [a, pr.crown]].forEach(([p, z]) => pos.push(mm(p[0]), mm(z), -mm(p[1]))); } [0, 1].forEach(ben => { for(let i = 0; i < NA; i++){ const a = D(X(net[i][0], ben), t), b = D(X(net[i+1][0], ben), t); [[a, pr.base], [b, pr.base], [b, net[i+1][1]], [a, pr.base], [b, net[i+1][1]], [a, net[i][1]]].forEach(([p, z]) => pos.push(mm(p[0]), mm(z), -mm(p[1]))); } });
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); const q = new THREE.Mesh(g, mat(color, .92)); q.userData = {title: 'Mặt hồi hai đầu ô' + ten, rows}; grp(r.f, 'ceil').add(q); });
    } else {
      const m = extrude(r.poly, r.kids.filter(k => k.absorbed == null || k.absorbed === r.id).map(k => k.poly), r.zc, 15, mat(color, .9));
      m.userData = ud; addEdges(m); grp(r.f, 'ceil').add(m); ceilMeshes.push(m);
    }
  });
  CE.strips.forEach(s => {
    const m = extrude(s.poly, [], s.z, s.day || 15, mat(0xf1efe9, .9));
    m.userData = s.ten ? {title: s.ten + ' (' + s.c + ')', rows: [['Mặt cắt ' + s.c, CE.det[s.c] || ''], ['Cao độ đáy', lv(s.z)]]} : {title: 'Hộp rèm (' + s.c + ')', rows: [['Mô tả', CE.det[s.c] || ''], ['Đỉnh hộp', lv(s.z)]]};
    addEdges(m); grp(s.f, 'ceil').add(m);
  });
  const bandMat = mat(0xdedad2, .9);
  CE.bands.forEach(b => {
    const P = [[b.a, b.z0a], [b.b, b.z0b], [b.b, b.z1b], [b.a, b.z0a], [b.b, b.z1b], [b.a, b.z1a]];
    const g = new THREE.BufferGeometry().setFromPoints(P.map(([p, z]) => new THREE.Vector3(mm(p[0]), mm(z), -mm(p[1]))));
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, bandMat);
    m.userData = {title: b.title || 'Giật cấp trần', rows: [['Chân', lv(Math.min(b.z0a, b.z0b))], ['Đỉnh', lv(Math.max(b.z1a, b.z1b))], ['Cao', Math.round(Math.max(b.z1a, b.z1b) - Math.min(b.z0a, b.z0b)) + ' mm']]};
    grp(b.f, 'ceil').add(m);
  });
  const cutMat = new THREE.LineBasicMaterial({color: 0xd6372b});
  CE.marks.forEach(m => {
    if(m.z == null) return;
    const y = mm(m.z) - .03;
    const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(m.cut.map(p => new THREE.Vector3(mm(p[0]), y, -mm(p[1])))), cutMat);
    grp(m.f, 'sect').add(l);
    const sp = label(m.c, mm(m.cut[0][0]), -mm(m.cut[0][1])); sp.scale.set(.75, .75, 1); sp.position.y = y; grp(m.f, 'sect').add(sp);
  });
}
if(typeof module !== 'undefined') module.exports = {archWalls, archCeil};
