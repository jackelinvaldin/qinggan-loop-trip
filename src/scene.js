// 三维沙盘：地形、地标、路线、小车
function makeScene(wrap, canvas, GEO) {
  const { THREE: T, MapControls, Line2, LineGeometry, LineMaterial, RoundedBoxGeometry: RB, mergeGeometries, unzlibSync } = V;
  const V3 = T.Vector3, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x) };
  const { W, H, step, NX, NY } = GEO, YS = .95;
  const Hq = new Int16Array(unzlibSync(Uint8Array.from(atob(GEO.HB), c => c.charCodeAt(0))).buffer);
  const Y = (x, z) => { const u = clamp((x + W / 2) / step, 0, NX - 1.001), v = clamp((z + H / 2) / step, 0, NY - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, n = j * NX + i; return ((Hq[n] * (1 - a) + Hq[n + 1] * a) * (1 - b) + (Hq[n + NX] * (1 - a) + Hq[n + NX + 1] * a) * b) / 2000 * YS };
  const P = (lo, la) => { const L = GEO.LX; let i = clamp(Math.floor((lo - L[0][0]) / .1), 0, L.length - 2); return [lerp(L[i][1], L[i + 1][1], (lo - L[i][0]) / .1), (GEO.LA0 - la) / (GEO.LA0 - GEO.LA1) * H - H / 2] };

  const R = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.shadowMap.autoUpdate = false;
  let D0 = 120, vw = 1, vh = 1, tw = null;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(28, 1, 4, 600);
  const ctl = new MapControls(cam, wrap);
  Object.assign(ctl, { enableDamping: true, dampingFactor: .12, minDistance: 16, maxDistance: 260, minPolarAngle: .05, maxPolarAngle: 1.15, zoomToCursor: true, screenSpacePanning: false, rotateSpeed: .6 });
  const sun = new T.DirectionalLight('#fff3dc', 2.7); sun.position.set(-46, 62, -34); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -.0007; sun.shadow.normalBias = .06; sun.shadow.radius = 4;
  Object.assign(sun.shadow.camera, { left: -66, right: 66, top: 64, bottom: -64, near: 5, far: 230 }); scene.add(sun, new T.HemisphereLight('#ffffff', '#d9b98c', 1.75));

  // 滚轮和按钮缩放：只记目标距离，每帧朝它靠一点，绕着光标下的地面缩放
  let zg = null; const rayZ = new T.Raycaster(), flat = new T.Plane(new V3(0, 1, 0), 0);
  const zoomBy = (k, x, y) => { tw = null; const d = cam.position.distanceTo(ctl.target); let p = ctl.target.clone(); if (x != null) { rayZ.setFromCamera(new T.Vector2(x / vw * 2 - 1, -y / vh * 2 + 1), cam); flat.constant = -ctl.target.y; const h = rayZ.ray.intersectPlane(flat, new V3()); if (h) p.set(clamp(h.x, -W / 2, W / 2), ctl.target.y, clamp(h.z, -H / 2, H / 2)) } zg = { d: clamp((zg ? zg.d : d) * k, ctl.minDistance, ctl.maxDistance), p } };
  wrap.addEventListener('wheel', e => { if (e.target.closest('#tip')) return; e.preventDefault(); e.stopPropagation(); const r = wrap.getBoundingClientRect(), u = e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 400 : 1; zoomBy(Math.exp(clamp(e.deltaY * u, -240, 240) * (e.ctrlKey ? .008 : .0013)), e.clientX - r.left, e.clientY - r.top) }, { capture: true, passive: false });
  ctl.addEventListener('start', () => { tw = null; zg = null });

  // 地形
  const tex = new T.Texture(); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8;
  const ready = new Promise(ok => { const im = new Image(); im.onload = () => { tex.image = im; tex.needsUpdate = true; ok() }; im.src = GEO.TEX });
  {
    const pos = new Float32Array(NX * NY * 3), uv = new Float32Array(NX * NY * 2), ix = new Uint32Array((NX - 1) * (NY - 1) * 6); let q = 0;
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const n = j * NX + i; pos.set([i * step - W / 2, Hq[n] / 2000 * YS, j * step - H / 2], n * 3); uv.set([i / (NX - 1), 1 - j / (NY - 1)], n * 2); if (i < NX - 1 && j < NY - 1) { ix.set([n, n + NX, n + 1, n + 1, n + NX, n + NX + 1], q); q += 6 } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setIndex(new T.BufferAttribute(ix, 1)); g.computeVertexNormals();
    // 雪线以上：缓处盖雪，陡处露岩石；谷底压暗一点，起伏看得更清楚
    const nr = g.attributes.normal, sn = new Float32Array(NX * NY * 3); for (let n = 0; n < NX * NY; n++) { const y = pos[n * 3 + 1], up = nr.getY(n), hi = ss(2.79, 4.05, y), sn0 = ss(4.05, 5.30, y); sn[n * 3] = sn0 * ss(.2, .52, up); sn[n * 3 + 1] = hi * (1 - ss(.35, .75, up)) * .75; sn[n * 3 + 2] = .84 + .16 * ss(1.15, 2.79, y) } g.setAttribute('snow', new T.BufferAttribute(sn, 3));
    const tm = new T.MeshStandardMaterial({ map: tex, roughness: 1 }); tm.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 snow; varying vec3 vSnow;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSnow = snow;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vSnow;').replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb *= vSnow.z; diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .3, .245, .22 ), vSnow.y ); diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 1.16, 1.2, 1.3 ), vSnow.x );') };
    const m = new T.Mesh(g, tm); m.castShadow = m.receiveShadow = true; scene.add(m);
    // 侧面土层
    const sp = [], sc = [], cs = ['#e0b06c', '#c98f52', '#a86d40'].map(c => new T.Color(c));
    const side = (n, f) => { for (let i = 0; i < n; i++) { const [a, b] = [f(i), f(i + 1)]; let ya = Y(...a), yb = Y(...b); [.55, .22, 0].forEach((k, l) => { const na = Y(...a) * k - (l === 2 ? 1.2 : 0), nb = Y(...b) * k - (l === 2 ? 1.2 : 0); sp.push(a[0], ya, a[1], a[0], na, a[1], b[0], yb, b[1], b[0], yb, b[1], a[0], na, a[1], b[0], nb, b[1]); for (let t = 0; t < 6; t++) sc.push(cs[l].r, cs[l].g, cs[l].b); ya = na; yb = nb }) } };
    side(W * 2, i => [i / 2 - W / 2, H / 2]); side(W * 2, i => [W / 2 - i / 2, -H / 2]); side(H * 2, i => [W / 2, H / 2 - i / 2]); side(H * 2, i => [-W / 2, i / 2 - H / 2]);
    const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.Float32BufferAttribute(sp, 3)); sg.setAttribute('color', new T.Float32BufferAttribute(sc, 3)); sg.computeVertexNormals(); { const m = new T.Mesh(sg, new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: 2 })); m.castShadow = true; scene.add(m) }
    // 木框和桌面
    const wood = new T.MeshStandardMaterial({ color: '#b9753f', roughness: .7 }), bar = (w, d, x, z) => { const b = new T.Mesh(new RB(w, 2.3, d, 3, .35), wood); b.position.set(x, -.35, z); b.castShadow = b.receiveShadow = true; scene.add(b) };
    bar(W + 5.4, 2.6, 0, H / 2 + 1.35); bar(W + 5.4, 2.6, 0, -H / 2 - 1.35); bar(2.6, H + 1, W / 2 + 1.35, 0); bar(2.6, H + 1, -W / 2 - 1.35, 0);
    for (const x of [-1, 1]) for (const z of [-1, 1]) { const b = new T.Mesh(new T.CylinderGeometry(.42, .42, .2, 20), new T.MeshStandardMaterial({ color: '#f2c14e', roughness: .4 })); b.position.set(x * (W / 2 + 1.35), .85, z * (H / 2 + 1.35)); scene.add(b) }
    const tb = new T.Mesh(new T.PlaneGeometry(500, 500).rotateX(-Math.PI / 2), new T.ShadowMaterial({ opacity: .2, color: '#6b3f1e' })); tb.position.y = -1.5; tb.receiveShadow = true; scene.add(tb);
  }

  // 随机但固定
  let sd = 11; const rnd = () => { sd = Math.imul(1664525, sd) + 1013904223 | 0; return (sd >>> 0) / 4294967296 };
  const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: .82 });
  const paint = (g, c) => { const k = new T.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i * 3); g.setAttribute('color', new T.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g.index ? g.toNonIndexed() : g };
  const roads = []; for (const k in GEO.R) for (const [x, z] of GEO.R[k]) roads.push([x, z]);
  {
    const cone = (r, h, y, c) => paint(new T.ConeGeometry(r, h, 7).translate(0, y, 0), c), pine = mergeGeometries([paint(new T.CylinderGeometry(.05, .07, .2, 5).translate(0, .1, 0), '#8a5a3a'), cone(.3, .46, .38, '#3f8a56'), cone(.22, .38, .64, '#59a468'), cone(.13, .26, .86, '#f3faf6')]);
    const pop = mergeGeometries([paint(new T.CylinderGeometry(.04, .06, .3, 5).translate(0, .15, 0), '#8a5a3a'), paint(new T.IcosahedronGeometry(.24, 1).scale(1, 1.5, 1).translate(0, .55, 0), '#8fb845')]);
    const inst = (g, l) => { const M = new T.InstancedMesh(g, mat, l.length), o = new T.Object3D(); l.forEach(([x, z, s], i) => { o.position.set(x, Y(x, z) - .02, z); o.scale.setScalar(s); o.rotation.y = i; o.updateMatrix(); M.setMatrixAt(i, o.matrix) }); M.castShadow = true; M.frustumCulled = false; scene.add(M) };
    const free = (x, z, r) => !roads.some(p => Math.abs(p[0] - x) < r && Math.abs(p[1] - z) < r), a = [], b = [];
    for (let i = 0; i < 9000 && a.length < 760; i++) { const lo = 99 + rnd() * 3.5, la = 37.2 + rnd() * 1.4, [x, z] = P(lo, la), y = Y(x, z); if (y > 1.35 && y < 3.66 && Math.abs((la - 38.15) + (lo - 100.4) * .42) < .3 && free(x, z, 1)) a.push([x, z, 1 + rnd() * .8]) }
    for (const [lo, la, n, r] of [[100.45, 38.92, 30, 3.2], [100.8, 38.75, 12, 2], [101.08, 38.8, 12, 1.7], [102.62, 37.95, 20, 2.2], [101.96, 36.83, 9, 1.4], [101.8, 36.68, 26, 2.6], [101.66, 37.0, 14, 1.8], [101.25, 36.72, 9, 1.4]]) for (let i = 0; i < n; i++) { const [x, z] = P(lo, la), t = rnd() * 6.283, q = Math.sqrt(rnd()) * r; b.push([x + Math.cos(t) * q * 1.4, z + Math.sin(t) * q, 1 + rnd() * .7]) }
    inst(pine, a); inst(pop, b);
  }

  // 云
  const clouds = [], cm = new T.MeshStandardMaterial({ color: '#fff', roughness: 1, transparent: true, opacity: .93 });
  for (const [x, y, z, s] of [[-50, 9, 8, 1.7], [-8, 8, -46, 1.5], [32, 8, -46, 1.8]]) { const C = new T.Group(); for (const [a, b, c, r] of [[0, 0, 0, 1.1], [1.15, -.15, .1, .8], [-1.15, -.2, 0, .75], [.4, .55, 0, .75], [2, -.35, 0, .45]]) { const q = new T.Mesh(new T.SphereGeometry(r, 16, 12), cm); q.position.set(a, b, c); q.scale.y = .78; C.add(q) } C.position.set(x, y, z); C.scale.setScalar(s); C.userData.x = x; scene.add(C); clouds.push(C) }

  // 地标：先互相推开、让出路面，之后位置和大小都固定在地面上，缩放时不再动
  const G = makeModels(), mk = LM.map(([id, n, lo, la, k, p, d, day]) => { const [x, z] = P(lo, la), m = new T.Mesh(G[k], mat); m.castShadow = m.receiveShadow = true; m.userData.id = id; scene.add(m); return { id, n, k, p, d, day, x, z, X: x, Z: z, m } });
  for (const a of mk) a.sc = a.day ? 2 * (a.p === 1 ? 1.05 : a.p === 2 ? .9 : .78) : a.p === 1 ? 1.7 : a.p === 2 ? 1.4 : 1.15;
  {
    const rd = []; for (const k in GEO.R) { const a = GEO.R[k]; for (let i = 1; i < a.length; i++) { const L = Math.hypot(a[i][0] - a[i - 1][0], a[i][1] - a[i - 1][1]), n = Math.ceil(L / .5); for (let j = 0; j < n; j++) rd.push([lerp(a[i - 1][0], a[i][0], j / n), lerp(a[i - 1][1], a[i][1], j / n)]) } }
    for (let t = 0; t < 420; t++) {
      for (const a of mk) { a.X += (a.x - a.X) * .02; a.Z += (a.z - a.Z) * .02 }
      for (let i = 0; i < mk.length; i++) for (let j = i + 1; j < mk.length; j++) { const a = mk[i], b = mk[j]; const R0 = (a.sc + b.sc) * 1.72; let dx = (b.X - a.X) / R0, dz = (b.Z - a.Z) / (R0 * .98), d = Math.hypot(dx, dz) || .01; if (d < 1) { const f = (1 - d) * .9; dx = dx / d * f; dz = dz / d * f; a.X -= dx; a.Z -= dz; b.X += dx; b.Z += dz } }
      for (const a of mk) { for (const [x, z] of rd) { const dx = a.X - x, dz = a.Z - z, d = Math.hypot(dx, dz) || .01; const q = a.sc * 1.15 + .3; if (d < q) { a.X += dx / d * (q - d) * .06; a.Z += dz / d * (q - d) * .06 } } a.X = clamp(a.X, -W / 2 + 4, W / 2 - 4); a.Z = clamp(a.Z, -H / 2 + 3.6, H / 2 - 3.6) }
    }
  }

  for (const a of mk) { a.cx = a.X; a.cz = a.Z; { let hi = Y(a.X, a.Z), c = hi; for (let k = 0; k < 12; k++) { const t = k * Math.PI / 6; hi = Math.max(hi, Y(a.X + Math.cos(t) * a.sc * .95, a.Z + Math.sin(t) * a.sc * .95)) } a.cy = lerp(c, hi, .75) } a.m.position.set(a.cx, a.cy - .03, a.cz); a.m.scale.setScalar(a.sc) }

  // 路线
  const res = new T.Vector2(), lines = [];
  // 路面跟着地形起伏，稍微抹平小坎；海拔越高，路基垫得越高，一眼能看出哪里在上、哪里在下
  const lift = y => .1 + .8 * ss(1.09, 3.62, y);
  const pathOf = keys => {
    const o = [], ks = []; for (const k of keys) { const a = GEO.R[k] || GEO.X[k], n0 = Math.max(0, o.length - 1); for (let i = 0; i < a.length; i++) { const [x, z] = a[i]; if (!i) { if (!o.length) o.push([x, z]); continue } const [u, v] = a[i - 1], n = Math.max(1, Math.ceil(Math.hypot(x - u, z - v) / .18)); for (let j = 1; j <= n; j++) o.push([lerp(u, x, j / n), lerp(v, z, j / n)]) } ks.push([k, n0, o.length - 1]) }
    const h = o.map(([x, z]) => Y(x, z)), K = 5, p = o.map(([x, z], i) => { let t = 0, w = 0; for (let j = -K; j <= K; j++) { const q = h[i + j]; if (q != null) { const g = K + 1 - Math.abs(j); t += q * g; w += g } } const y = Math.max(t / w, h[i]); return new V3(x, y + lift(y), z) });
    const c = [0]; for (let i = 1; i < p.length; i++) c.push(c[i - 1] + Math.hypot(p[i].x - p[i - 1].x, p[i].z - p[i - 1].z)); return { p, c, h, ks, len: c[c.length - 1] };
  };
  const cut = (r, a, b) => { const o = [at(r, a / r.len)]; r.p.forEach((v, i) => { if (r.c[i] > a && r.c[i] < b) o.push(v) }); o.push(at(r, b / r.len)); return { p: o } };
  // 一条路线里哪几截在高速上 [起, 止, 入口, 出口]，单位是沙盘长度
  const hwOf = r => { const o = []; for (const [k, i, j] of r.ks) for (const [f, g, n, m] of GEO.HW[k] || []) { const a = lerp(r.c[i], r.c[j], f), b = lerp(r.c[i], r.c[j], g), e = o[o.length - 1]; if (e && a - e[1] < 2.2) { e[1] = b; e[3] = m } else o.push([a, b, n, m]) } return o };
  // 路线会被前面的大山挡住，但不被脚下的小坡切断：算深度时往镜头挪近一点
  const NEAR = 'gl_Position = clip; { float w0 = clip.w, w1 = max( .5, w0 - .5 ); gl_Position.z = ( - projectionMatrix[ 2 ][ 2 ] * w1 + projectionMatrix[ 3 ][ 2 ] ) / w1 * w0; }', WHITE = new T.Color('#fff');
  const line = (r, c, w, o = {}) => { const g = new LineGeometry(); g.setPositions(r.p.flatMap(v => [v.x, v.y, v.z])); if (o.tone) { const k = new T.Color(c), q = new T.Color(); g.setColors(r.p.flatMap(v => { const t = ss(1.15, 4.66, v.y); q.copy(k).multiplyScalar(lerp(.68, 1, t)).lerp(WHITE, .1 * t * t); return [q.r, q.g, q.b] })) }
    const m = new LineMaterial({ color: o.tone ? '#fff' : c, vertexColors: !!o.tone, linewidth: w, transparent: true, depthTest: !!o.deep, depthWrite: false, dashed: !!o.dash }); if (o.deep) m.vertexShader = m.vertexShader.replace('gl_Position = clip;', NEAR); if (o.dash) { m.dashSize = o.dash[0]; m.gapSize = o.dash[1] } m.resolution.copy(res); const l = new Line2(g, m); if (o.dash) l.computeLineDistances(); l.renderOrder = o.z || 1; l.frustumCulled = false; scene.add(l); const q = { l, m, w, ...o }; lines.push(q); return q };
  const kill = q => { lines.splice(lines.indexOf(q), 1); scene.remove(q.l); q.l.geometry.dispose(); q.m.dispose() };
  // 路基：从路面垂到地面的一道矮墙
  let walls = []; const wall = (r, c, i) => { const v = [], ix = [], n = r.p.length, d = new V3(); for (let k = 0; k < n; k++) { const a = r.p[Math.max(0, k - 1)], b = r.p[Math.min(n - 1, k + 1)], p = r.p[k]; d.set(b.z - a.z, 0, a.x - b.x).normalize().multiplyScalar(.13); const g = r.h[k] - .08; v.push(p.x + d.x, p.y - .015, p.z + d.z, p.x + d.x, g, p.z + d.z, p.x - d.x, p.y - .015, p.z - d.z, p.x - d.x, g, p.z - d.z); if (k) { const q = k * 4, o = q - 4; ix.push(o, o + 1, q, q, o + 1, q + 1, o + 2, q + 2, o + 3, q + 2, q + 3, o + 3, o, q, o + 2, q, q + 2, o + 2) } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setIndex(ix); const G = g.toNonIndexed(); G.computeVertexNormals(); g.dispose(); const m = new T.Mesh(G, new T.MeshStandardMaterial({ color: new T.Color(c).multiplyScalar(.62), roughness: .9, side: 2 })); m.castShadow = true; m.frustumCulled = false; m.userData.day = i; scene.add(m); walls.push(m) };
  let RT = [], fatK = 1; const RT0 = DAYS.map(D => pathOf(D.r)), RDS = [];
  // 换方案：改过的那天画新路线，方案A 的原路线留成灰虚线
  // 普通公路：细，白边，白色虚线。高速：宽，深绿边，中间一条白色实线
  const ROAD = c => [['#ffffff', 9, 4], [c, 5.6, 5, { tone: 1 }], ['#ffffff', 1.6, 6, { dash: [.6, 1.6], flow: 1 }]], MOTOR = c => [['#07603a', 16.5, 4], ['#ffffff', 12.5, 5], [c, 9.5, 6, { tone: 1 }], ['#ffffff', 1.8, 7]];
  const setPlan = days => {
    lines.filter(q => q.day != null).forEach(kill); for (const m of walls) { scene.remove(m); m.geometry.dispose(); m.material.dispose() } walls = [];
    RT = days.map((D, i) => D.r.length ? pathOf(D.r) : { p: [], c: [0], h: [], ks: [], len: 0 });
    days.forEach((D, i) => {
      if (D.chg && RT0[i].p.length && D.r.join() !== DAYS[i].r.join()) line(RT0[i], '#4f4541', 4.2 * fatK, { day: i, z: 3, dash: [.8, .6], old: 1 });
      const r = RT[i]; if (!r.p.length) return; wall(r, D.c, i);
      line(r, D.c, 5 * fatK, { day: i, z: 3, dim: .4 }); // 被山挡住的地方，透出淡淡一条
      const hw = r.hw = hwOf(r); let a = 0; const put = (a, b, L) => { if (b - a > .05) { const q = cut(r, a, b); for (const [c, w, z, o] of L) line(q, c, w * fatK, { day: i, z, deep: 1, ...o }) } };
      for (const [f, g] of [...hw, [r.len, r.len]]) { put(a, f, ROAD(D.c)); put(f, g, MOTOR(D.c)); a = g }
    });
    RDS.length = 0; for (const D of days) for (const r of D.roads) RDS.push(mkRoad(r)); dirty = 1; shadowN = 3;
  };
  const at = (r, f) => { const d = clamp(f, 0, 1) * r.len; let lo = 0, hi = r.c.length - 1; while (hi - lo > 1) { const k = (lo + hi) >> 1; r.c[k] <= d ? lo = k : hi = k } return r.p[lo].clone().lerp(r.p[hi], (d - r.c[lo]) / (r.c[hi] - r.c[lo] || 1)) };

  // 小车(青绿色 SUV)和飞机
  const car = new T.Group(), top = c => new T.MeshStandardMaterial({ color: c, roughness: .5, transparent: true, depthTest: true });
  { const add = (g, c, x, y, z) => { const m = new T.Mesh(g, top(c)); m.position.set(x, y, z); m.renderOrder = 20; m.castShadow = true; car.add(m); return m };
    add(new RB(1.75, .42, .82, 4, .14), '#17a2a0', 0, .42, 0); add(new RB(1.12, .4, .72, 4, .15), '#17a2a0', -.12, .76, 0); add(new RB(1.0, .26, .75, 3, .06), '#34465a', -.12, .77, 0); add(new RB(1.16, .24, .6, 3, .06), '#34465a', -.12, .77, 0); add(new RB(.9, .05, .66, 2, .02), '#e8f2f2', -.14, .97, 0);
    for (const z of [-.24, .24]) { add(new T.CylinderGeometry(.02, .02, .8, 6).rotateZ(Math.PI / 2), '#8a8f99', -.14, 1.02, z); add(new T.SphereGeometry(.075, 10, 8), '#fff0b0', .85, .47, z * 1.15); add(new T.SphereGeometry(.06, 10, 8), '#e23b3b', -.87, .5, z * 1.2) }
    add(new RB(.5, .2, .42, 3, .06), '#e2703a', -.25, 1.14, 0); for (const x of [-.55, .55]) for (const z of [-.4, .4]) add(new T.CylinderGeometry(.2, .2, .14, 18).rotateX(Math.PI / 2), '#2f2b30', x, .22, z); car.children[0].renderOrder = 19; car.children[0].onBeforeRender = r => r.clearDepth(); scene.add(car) }
  const plane = new T.Group(); { const add = (g, c, x, y, z) => { const m = new T.Mesh(g, new T.MeshStandardMaterial({ color: c, roughness: .5 })); m.position.set(x, y, z); m.castShadow = true; plane.add(m) }; add(new T.CapsuleGeometry(.3, 2, 6, 14).rotateZ(Math.PI / 2), '#ffffff', 0, 0, 0); add(new RB(.65, .08, 3, 2, .03), '#e6edf3', 0, -.05, 0); add(new RB(.4, .75, .08, 2, .03), '#d92b3a', 1.15, .4, 0); add(new RB(.35, .06, 1.1, 2, .02), '#e6edf3', 1.15, .1, 0); plane.traverse(o => { o.castShadow = false }); scene.add(plane) }
  const air = P(102.0415, 36.5275), arc = f => { const x = lerp(W / 2 + 9, air[0], f), z = lerp(air[1] - 9, air[1], f); return new V3(x, lerp(13, Y(...air) + .5, f * f), z) };
  { const p = []; for (let i = 0; i <= 40; i++) p.push(arc(i / 40)); const c = [0]; for (let i = 1; i < p.length; i++) c.push(c[i - 1] + p[i].distanceTo(p[i - 1])); line({ p, c, len: c[40] }, '#ffffff', 3, { z: 7, dash: [1.1, .9], deep: 1 }) }

  // 视角
  let day = -1, dirty = 1, pad = { l: 0, r: 0, t: 0, b: 0 }, dest = null;
  const dirV = new V3(), fit = (box, pol) => { // 让 box 四角都进画面
    const c = new V3((box[0] + box[2]) / 2, 0, (box[1] + box[3]) / 2); c.y = Y(c.x, c.z) * .4; dirV.set(0, Math.cos(pol), Math.sin(pol));
    const t = Math.tan(cam.fov * Math.PI / 360), w = Math.max(80, vw - pad.l - pad.r), h = Math.max(80, vh - pad.t - pad.b); let d = 10, lo = 0, hi = 0;
    for (; d < 400; d += 1) { let ok = true; lo = 9; hi = -9; for (const x of [box[0], box[2]]) for (const z of [box[1], box[3]]) { const px = x - c.x, pz = z - c.z, dep = d - (pz * dirV.z), sy = -pz * dirV.y / dep; lo = Math.min(lo, sy); hi = Math.max(hi, sy); if (Math.abs(px) / dep > t * w / vh) ok = false } if (ok && (hi - lo) / 2 <= t * h / vh) break }
    c.z -= (hi + lo) / 2 * d / dirV.y; // 近大远小，上下留白对齐
    if (box[2] < W / 2 + .5) { const zb = c.z + d * (Math.sin(pol) - Math.cos(pol) * Math.tan(pol - cam.fov * Math.PI / 360)) - H / 2; if (zb > 0) c.z -= Math.min(zb, 9) }
    const k = 2 * d * t / vh; c.x += (pad.r - pad.l) / 2 * k; c.z += (pad.b - pad.t) / 2 * k; return { c, d, pol };
  };
  const go = (v, ms = 900) => { const to = v.c.clone().add(new V3(0, Math.cos(v.pol), Math.sin(v.pol)).multiplyScalar(v.d)); zg = null; dest = { c: v.c.clone(), to: to.clone() }; if (!ms) { ctl.target.copy(v.c); cam.position.copy(to); ctl.update(); tw = null; dirty = 1; return } tw = { a: cam.position.clone(), b: to, c: ctl.target.clone(), d: v.c, t: 0, ms } };
  const boxOf = i => { if (i === -1 || !RT[i].p.length) return [-W / 2 - .6, -H / 2 - 2.6, W / 2 + .6, H / 2 + 2.6]; let b = [99, 99, -99, -99]; for (const p of RT[i].p) b = [Math.min(b[0], p.x), Math.min(b[1], p.z), Math.max(b[2], p.x), Math.max(b[3], p.z)]; const m = 5, cx = (b[0] + b[2]) / 2, cz = (b[1] + b[3]) / 2, hx = Math.max(11, (b[2] - b[0]) / 2 + m), hz = Math.max(8, (b[3] - b[1]) / 2 + m); return [cx - hx, cz - hz, cx + hx, cz + hz] };
  const view = (i, ms) => { day = i; for (const q of lines) { if (q.day != null) { const on = i < 0 || q.day === i; q.m.opacity = (on ? 1 : .28) * (q.old ? .85 : q.dim || 1); q.l.renderOrder = q.z + (on && i >= 0 ? 10 : 0) } } for (const m of walls) m.visible = i < 0 || m.userData.day === i; shadowN = 3; go(fit(boxOf(i), i === -1 || !RT[i].p.length ? .62 : .78), ms) };
  const focus = (id, ms = 900, p) => { const m = mk.find(m => m.id === id), a = m ? { x: m.X, z: m.Z } : { x: p[0], z: p[1] }; go(fit([a.x - 14, a.z - 11, a.x + 14, a.z + 11], .72), ms) };
  const size = () => { vw = wrap.clientWidth; vh = wrap.clientHeight; if (!vw || !vh) return; const dpr = Math.min(2, devicePixelRatio || 1); R.setPixelRatio(dpr); R.setSize(vw, vh, false); cam.aspect = vw / vh; cam.updateProjectionMatrix(); res.set(vw, vh); for (const q of lines) q.m.resolution.copy(res); D0 = fit(boxOf(-1), .62).d; ctl.minDistance = 22; ctl.maxDistance = Math.max(60, D0 * 1.3); dirty = 1 };
  // 借目标机位算一次投影，用来提前定好地名放哪边
  const atDest = fn => { const p = cam.position.clone(), k = cam.quaternion.clone(); if (dest) { cam.position.copy(dest.to); cam.lookAt(dest.c); cam.updateMatrixWorld() } fn(); cam.position.copy(p); cam.quaternion.copy(k); cam.updateMatrixWorld() };

  // 播放
  let play = null, carDay = 0, carF = 0;
  const setCar = (i, f) => { carDay = i; carF = f; const r = RT[i]; car.visible = !!r.p.length; if (!r.p.length) return; const a = at(r, f), b = at(r, Math.min(1, f + .006)), c = at(r, Math.max(0, f - .006)); car.position.copy(a); car.rotation.y = Math.atan2(-(b.z - c.z), b.x - c.x) };
  car.scale.setScalar(1.8); plane.scale.setScalar(1.6);
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

  let last = 0, cb = () => { }, shadowN = 3; const tmp = new V3();
  const proj = (x, y, z) => { tmp.set(x, y, z).project(cam); return [(tmp.x * .5 + .5) * vw, (-tmp.y * .5 + .5) * vh, tmp.z] };
  function frame(now) {
    const dt = Math.min(60, now - last); last = now;
    if (tw) { tw.t += dt / tw.ms; const e = ss(0, 1, tw.t); cam.position.lerpVectors(tw.a, tw.b, e); ctl.target.lerpVectors(tw.c, tw.d, e); cam.lookAt(ctl.target); if (tw.t >= 1) tw = null; dirty = 1 }
    if (zg) { const d = cam.position.distanceTo(ctl.target), m = Math.log(zg.d / d), end = Math.abs(m) < .002, k = Math.exp(end ? m : m * (1 - Math.exp(-dt / 120))); ctl.target.sub(zg.p).multiplyScalar(k).add(zg.p); cam.position.sub(zg.p).multiplyScalar(k).add(zg.p); if (end) zg = null; dirty = 1 }
    if (!tw && ctl.update()) dirty = 1;
    const tg = ctl.target; dx = clamp(tg.x, -W / 2, W / 2) - tg.x, dz = clamp(tg.z, -H / 2, H / 2) - tg.z; if (dx || dz) { tg.x += dx; tg.z += dz; cam.position.x += dx; cam.position.z += dz; cam.updateMatrixWorld() } // 到边就停，机位跟着平移，画面不歪
    const dist = cam.position.distanceTo(ctl.target), q = clamp(dist / D0, .1, 1.1);
    if (play) { play.t += dt / play.ms; const f = clamp(play.t, 0, 1); setCar(play.i, f); play.tick(play.i, f); if (f >= 1) { const e = play.end; play = null; e() } }
    if (!calm) { for (const l of lines) if (l.flow) l.m.dashOffset = -now * .0011; const t = (now * .00006) % 1; clouds.forEach((c, i) => c.position.x = c.userData.x + Math.sin(now * .00012 + i * 2) * 2.4); const f = Math.min(1, t * 1.6); plane.position.copy(arc(f)); plane.visible = f < .97 } else plane.position.copy(arc(.45));
    plane.rotation.set(0, Math.atan2(9, W / 2 + 9 - air[0]), 0);
    cm.opacity = .93 * ss(.45, .8, q);
    if (play || shadowN-- > 0) R.shadowMap.needsUpdate = true;
    R.render(scene, cam); cb({ dirty, q, day, mk, proj, vw, vh }); dirty = 0; requestAnimationFrame(frame);
  }
  const ray = new T.Raycaster(), pick = (x, y) => { ray.setFromCamera(new T.Vector2(x / vw * 2 - 1, -y / vh * 2 + 1), cam); const h = ray.intersectObjects(mk.map(a => a.m))[0]; return h && h.object.userData.id };
  // 可点的道路：从路线段里按里程百分比切出来
  const cutSeg = ([k, f, g]) => { const r = pathOf([k]), o = [at(r, f)]; r.p.forEach((p, i) => { if (r.c[i] > f * r.len && r.c[i] < g * r.len) o.push(p) }); o.push(at(r, g)); return o };
  function mkRoad(r) { const p = r.seg.flatMap(cutSeg), c = [0]; for (let i = 1; i < p.length; i++) c.push(c[i - 1] + p[i].distanceTo(p[i - 1])); const path = { p, c, len: c[c.length - 1] }; return { r, path, q: Array.from({ length: Math.max(6, Math.ceil(path.len / .8)) }, (_, i) => at(path, i / (Math.max(6, Math.ceil(path.len / .8)) - 1))), mid: f => at(path, f) } }
  const pickRoad = (x, y, far) => { let b = far, o = null; for (const w of RDS) { if (day >= 0 && w.r.day !== day) continue; let a = null; for (const v of w.q) { const [u, t] = proj(v.x, v.y, v.z); if (a) { const dx = u - a[0], dy = t - a[1], f = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1), d = Math.hypot(a[0] + dx * f - x, a[1] + dy * f - y); if (d < b || (d === b && o)) { b = d; o = w.r.id } } a = [u, t] } } return o && { id: o, d: b } };
  const focusRoad = (id, ms) => { const w = RDS.find(w => w.r.id === id); let b = [99, 99, -99, -99]; for (const p of w.q) b = [Math.min(b[0], p.x), Math.min(b[1], p.z), Math.max(b[2], p.x), Math.max(b[3], p.z)]; const cx = (b[0] + b[2]) / 2, cz = (b[1] + b[3]) / 2, hx = Math.max(12, (b[2] - b[0]) / 2 + 5), hz = Math.max(9, (b[3] - b[1]) / 2 + 5); go(fit([cx - hx, cz - hz, cx + hx, cz + hz], .66), ms) };
  let hl = null; const light = id => { if (hl) { kill(hl); hl = null } const w = id && RDS.find(w => w.r.id === id); if (w) { hl = line(w.path, '#ffcf3a', 19, { z: day >= 0 ? 13 : 3 }) } dirty = 1 };
  const snap = (i, [x, z], far) => { let b = far, o = [x, z, Y(x, z) + .1]; for (const p of RT[i].p) { const d = Math.hypot(p.x - x, p.z - z); if (d < b) { b = d; o = [p.x, p.z, p.y] } } return o };
  // 上下高速的位置
  const ramps = i => (RT[i].hw || []).flatMap(([a, b, n, m]) => [[a, 1, n], [b, 0, m]].map(([d, on, n]) => { const v = at(RT[i], d / RT[i].len); return { on, n, p: [v.x, v.z, v.y] } }));
  setPlan(planA().days); setCar(0, 0);
  return { setPlan, ramps, empty: i => !RT[i].p.length, fat: k => { fatK = k; for (const l of lines) l.m.linewidth = (l.w *= k) }, snap, size, view, focus, pick, proj, P, Y, mk, ready, start: f => { cb = f; requestAnimationFrame(frame) }, zoom: k => zoomBy(k), atDest, roads: RDS, pickRoad, focusRoad, light, setPad: p => { pad = p }, play: (i, ms, tick, end) => { play = { i, ms, t: 0, tick, end } }, stop: () => { play = null }, setCar, renderer: R, ctl, touch: () => { dirty = 1 } };
}
