// 地标脚下的地面。雪山、丹霞、峡谷、沙丘不放模型，直接从地形里长出来；其余地标把脚下整平、染一点颜色
// 长度单位都是地标的大小：u 向右，v 向前（朝镜头）
const SITE = (() => {
  // 一座山：在 (x, z)，半径 R，高 h，n 条山脊；e 大于 1 山尖瘦，小于 1 山头圆；cap 是平顶高度
  const hill =
    (x, z, R, h, n = 5, ph = 0, e = 1.25, cap = 99) =>
    (u, v) => {
      const a = Math.atan2(v - z, u - x),
        q = 1 - Math.hypot(u - x, v - z) / (R * (1 + 0.15 * Math.cos(n * a + ph) + 0.07 * Math.cos((2 * n + 1) * a - ph)));
      return q > 0 ? Math.min(cap, h * q ** e) : 0;
    };
  const range =
    (...hs) =>
    (u, v) =>
      Math.max(...hs.map(f => f(u, v)));
  const gorge = (f, w) => (u, v) => {
    const d = Math.abs(u + 0.12 * Math.sin(v * 4));
    return f(u, v) * Math.min(1, Math.max(0, (d - w) / 0.16));
  };
  const grass = '#a9b552',
    town = '#cdb77a',
    sand = '#eec27c',
    loess = '#d3ab6c',
    snow = '#eef3f6';
  return {
    // h 长出来的高度，tint 地面颜色，band 岩层条纹（1 彩色，2 红色），wet 周围是水
    snowpeak: { h: range(hill(0, -0.2, 1.25, 2, 5, 0.4), hill(0.8, 0.05, 0.8, 1, 4, 1), hill(-0.8, 0.1, 0.8, 1.15, 4, 2)) },
    bigpeak: { h: range(hill(0, -0.25, 1.5, 2.8, 5, 0.8), hill(0.95, 0, 0.9, 1.4, 4, 1), hill(-0.95, 0.05, 0.95, 1.3, 4, 2.4)) },
    pass: { h: range(hill(-0.75, -0.4, 0.95, 1.35, 5, 0), hill(0.8, -0.45, 0.9, 1.1, 4, 1)) },
    stele2: { h: range(hill(0.55, -0.5, 1.05, 1.75, 5, 0.5), hill(-0.55, -0.7, 0.85, 1.2, 4, 1)) },
    glacier: {
      h: range(hill(-0.35, -0.45, 1.15, 1.7, 5, 0.3), hill(0.6, -0.5, 1, 1.35, 4, 1.4)),
      tint: '#a5dff2',
      only: (u, v) => Math.abs(u - 0.1 - 0.14 * Math.sin(v * 4)) < 0.17 + v * 0.1 && v > -0.45 && v < 0.85,
    },
    danxia: {
      h: range(
        hill(-0.5, -0.35, 0.95, 1.15, 7, 0, 0.85),
        hill(0.5, -0.2, 0.85, 0.9, 6, 1, 0.85),
        hill(0.05, -0.75, 0.8, 1, 5, 2, 0.85),
        hill(-1, 0.25, 0.5, 0.45, 5, 0, 0.8),
        hill(0.95, 0.3, 0.45, 0.4, 5, 1, 0.8)
      ),
      band: 1,
    },
    danxia2: {
      h: range(hill(-0.25, -0.25, 1.05, 1.7, 7, 0, 0.8, 0.95), hill(0.7, -0.3, 0.75, 0.8, 5, 1, 0.85), hill(-1, 0.05, 0.55, 0.5, 5, 2, 0.85)),
      band: 1,
    },
    canyon: { h: gorge(range(hill(-0.75, -0.15, 0.95, 1.8, 5, 0, 0.75, 1.05), hill(0.75, -0.2, 0.95, 1.8, 5, 1, 0.75, 0.9)), 0.13), band: 2 },
    castle: { h: hill(0, -0.1, 1.25, 0.45, 5, 0, 0.6, 0.28), band: 2 },
    dune: { h: range(hill(-0.5, -0.4, 0.95, 0.8, 2, 0.6, 1), hill(0.55, -0.35, 0.85, 0.65, 2, 2.2, 1)), tint: sand, a: 0.95 },
    birds: { h: hill(0, 0.02, 0.85, 0.5, 3, 1, 0.6, 0.22), tint: '#c3b064', only: (u, v) => Math.hypot(u / 1.05, v / 0.85) < 0.72 },
    forest: { tint: '#6f9a4a' },
    buddha: { tint: town },
    wall: { tint: loess },
    wetland: { tint: '#8fae57' },
    temple: { tint: town },
    museum: { tint: town },
    leopard: { tint: grass },
    pottery: { tint: loess },
    mosque: { tint: town },
    airport: { tint: grass },
    stele: { tint: grass },
    river: { tint: grass },
    saltlake: { tint: snow, a: 0.95 },
    salt: { tint: snow, a: 0.95 },
    yurt: { tint: grass },
    town: { tint: town },
    sheep: { tint: grass },
    road9: { tint: grass },
    fortlet: { tint: loess },
    heart: { tint: snow, a: 0.8 },
    flower: { tint: '#a3b84a', a: 0.9 },
    stupa: { tint: town },
    gate: { tint: town },
    atom: { tint: grass },
    tent: { tint: grass },
    wheel: { tint: grass },
    dam: { tint: loess },
    grotto: { tint: loess },
    ruin: { tint: loess },
    fort: { tint: loess },
    pagoda: { tint: town },
    cliff: { tint: grass },
    horse: { tint: grass },
    galloping: { tint: loess },
    yak: {},
    sunrise: {},
    pier: {},
  };
})();

// 改地形：先把每个地标脚下整平，再让山长起来，路经过的地方压低。直接改 land.y，返回染色用的数据
function sculpt(land, sites, roads) {
  const { y, NX, NY, step, W, H } = land,
    N = NX * NY,
    tint = new Float32Array(N * 4),
    band = new Float32Array(N),
    near = new Float32Array(N).fill(9);
  const ss = (a, b, x) => {
    x = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return x * x * (3 - 2 * x);
  };
  // 逐格走一遍 (x, z) 周围 r 以内的地面
  const around = (x, z, r, f) => {
    const i0 = Math.max(0, Math.ceil((x - r + W / 2) / step)),
      i1 = Math.min(NX - 1, (x + r + W / 2) / step),
      j0 = Math.max(0, Math.ceil((z - r + H / 2) / step)),
      j1 = Math.min(NY - 1, (z + r + H / 2) / step);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) f(j * NX + i, i * step - W / 2 - x, j * step - H / 2 - z);
  };
  for (const [x, z] of roads)
    around(x, z, 1.4, (n, dx, dz) => {
      near[n] = Math.min(near[n], Math.hypot(dx, dz));
    });

  const wob = (u, v, s) => {
    const a = Math.atan2(v, u);
    return Math.hypot(u / 1.2, v) * (1 + 0.07 * Math.sin(3 * a + s) + 0.05 * Math.sin(5 * a + s * 2));
  };
  for (const s of sites) {
    let sum = 0,
      hi = 0,
      k = 0;
    around(s.x, s.z, s.r, (n, dx, dz) => {
      if (dx * dx + dz * dz < s.r * s.r) {
        sum += y[n];
        hi = Math.max(hi, y[n]);
        k++;
      }
    });
    s.y = (sum / k) * 0.75 + hi * 0.25;
  }
  for (const s of sites)
    around(s.x, s.z, s.r * 2.1, (n, dx, dz) => {
      y[n] += (s.y - y[n]) * (1 - ss(0.95, 1.7, wob(dx / s.r, dz / s.r, s.x)));
    });

  for (const s of sites) {
    const o = SITE[s.k],
      c = new V.THREE.Color(o.tint || '#fff');
    around(s.x, s.z, s.r * 2.3, (n, dx, dz) => {
      const u = dx / s.r,
        v = dz / s.r,
        d = wob(u, v, s.x);
      if (o.h) y[n] += o.h(u, v) * s.r * (0.12 + 0.88 * ss(0.3, 1.3, near[n]));
      if (o.band) band[n] = Math.max(band[n], (1 - ss(1.05, 1.35, d)) * o.band);
      const a = !o.tint ? 0 : o.only ? +o.only(u, v) : (1 - ss(0.7, 1.15, d)) * (o.a || 0.62);
      if (o.tint && d < 1.6 && a >= tint[n * 4 + 3]) tint.set([c.r, c.g, c.b, a], n * 4);
    });
  }
  return { tint, band };
}
