// 页面：标注、面板、按钮
{
  const $ = s => document.querySelector(s), money = n => '¥' + n.toLocaleString('en-US');
  const store = { get: (k, d) => { try { return JSON.parse(localStorage.getItem('qg-' + k)) ?? d } catch { return d } }, set: (k, v) => { try { localStorage.setItem('qg-' + k, JSON.stringify(v)) } catch { } } };
  let plan = planA(), CUR = plan.days, day = -1, tab = 'trip', grp = -1, done = store.get('done', {}), playing = false;
  const map = $('#map'), lab = $('#lab'), panel = $('#panel'), byId = Object.fromEntries(LM.map(l => [l[0], l]));
  const total = () => COST.reduce((a, c) => a + c[1], 0), END = DAYS.length - 1;
  const stops = i => CUR[i].st;
  const SR = '<svg class="sr" viewBox="0 0 20 20" aria-label="建议下车玩"><path d="M10 1.2l2.7 5.6 6.1.8-4.5 4.2 1.2 6.1L10 14.9l-5.5 3 1.2-6.1L1.2 7.6l6.1-.8z"/></svg>', BD = '<svg class="bd" viewBox="0 0 20 20" aria-hidden="true"><path d="M1 4h2v7h6V6h6a4 4 0 0 1 4 4v7h-2v-3H3v3H1z"/><circle cx="6" cy="8" r="1.8"/></svg>';
  const star = id => STAR.has(id) ? SR : '';
  // 路牌颜色照真的来：高速绿、国道红、省道黄
  const isHw = r => /^(G\d{4}|G6|S63|S101)$/.test(r.ref), refCls = r => 'ref ' + (isHw(r) ? 'hw' : /^G\d/.test(r.ref) ? 'gd' : /^S\d/.test(r.ref) ? 'sd' : 'xd');
  // 连着的几段高速算一次：第一段标上高速，最后一段标下高速
  const hwRuns = D => { const o = []; D.roads.forEach((r, i) => { if (!isHw(r)) return; if (i && isHw(D.roads[i - 1])) o[o.length - 1].push(r); else o.push([r]) }); return o };
  // 当晚住哪家：同一个镇子订过，就给出那家
  const stayOf = D => { const h = Object.entries(STAYS).find(([, h]) => h.town === D.sleep); return h && { ...h[1], d: +h[0], ok: +h[0] === D.d } };
  const stay = D => {
    if (!D.sleep || /回家|合肥|西安/.test(D.sleep)) return ''; const h = stayOf(D), was = STAYS[D.d];
    const more = was && (!h || !h.ok) ? `<p class="mut">原来订的是${was.town}的${was.s}，记得打电话退或改期。</p>` : '';
    return h ? `<div class="stay" style="--dc:${D.c}"><h3>${BD}${h.n}</h3><p>${h.addr}</p><p>${h.room}，${money(h.p)}，${h.d} 日入住、${h.d + 1} 日退房${h.ok ? '，已订好' : ''}</p>${h.ok ? '' : `<p><b>订的是 ${h.d} 日，今晚要住，先打电话问能不能改。</b></p>`}${h.tip && h.ok ? `<p><b>${h.tip}</b></p>` : ''}${h.ok ? '' : more}</div>` : `<div class="stay no" style="--dc:${D.c}"><h3>${BD}${D.sleep}，还没有订房</h3>${more}</div>`;
  };
  const xy = id => PT[id] ? PT[id] : [byId[id][2], byId[id][3], byId[id][1]];

  const head = () => {
    const A = plan.name === '方案A'; document.body.classList.toggle('alt', !A); document.title = '青甘小环线' + plan.name;
    $('#pn').textContent = plan.name; $('#ps').textContent = A ? '2027 年 1 月 11 日至 16 日，三个人，两位驾驶员' : plan.ev; $('#plan').innerHTML = `<b class="${plan.w || ''}">${plan.name}</b>换方案`;
    $('#days').innerHTML = `<button data-d="-1">小环线<small>六天全程</small></button>` + CUR.map((D, i) => `<button data-d="${i}" style="--c:${D.c}">${D.d} 日<small>${D.chg ? '有改动' : D.wk}</small></button>`).join('');
  }; head();
  const TABS = [['trip', '行程'], ['book', '预订'], ['cost', '预算'], ['note', '注意'], ['emg', '意外'], ['todo', '准备'], ['mark', '地标']];
  $('#tabs').innerHTML = TABS.map(([k, n]) => `<button role="tab" data-t="${k}">${n}</button>`).join('');

  const hm = m => m < 60 ? m + ' 分钟' : Math.floor(m / 60) + ' 小时' + (m % 60 ? ' ' + m % 60 + ' 分' : '');
  const rdOne = r => `<li class="rd"><button data-r="${r.id}"><i class="${refCls(r)}">${r.ref}</i><span>${r.a}到${r.b}<small>${r.km} 公里，约 ${hm(r.min)}</small></span><em class="lv${r.lv}">${ROAD_LV[r.lv]}</em></button></li>`;
  const dayBtn = (D, i) => `<button class="day" data-d="${i}" style="--dc:${D.c}"><div><h3><strong>${D.d} 日</strong> ${D.title}</h3></div><p class="mut">${facts(D, i)}</p></button>`;
  const rdBtn = (r, i, l) => { const D = CUR[r.day], q = hwRuns(D).find(q => q.includes(r)), g = (on, n) => `<li class="gt"><b class="${on ? 'on' : ''}">${on ? '上高速' : '下高速'}</b>${n}</li>`; return (q && q[0] === r ? g(1, r.on || r.a) : '') + rdOne(r) + (q && q[q.length - 1] === r ? g(0, r.off || r.b) : '') };
  const facts = (D, i) => D.km ? `${D.km} 公里，开车${D.drv}，住${D.sleep}` : `今天不开车${D.sleep && D.sleep !== '回家' && i < END ? '，住' + D.sleep : ''}`;
  const line = i => `<ol class="tl" style="--dc:${CUR[i].c}">${stops(i).map((s, k) => `${CUR[i].roads.filter(r => r.at === k).map(r => rdBtn(r)).join('')}<li><time>${s[1]}</time><div ${s[0] ? `role="button" tabindex="0" data-p="${s[0]}" data-i="${k}" data-g="${i}"` : ''}><h3>${star(s[0])}${s[2]}${s[4] ? `<span class="drv ${s[4] === '乙' ? 'y' : ''}">${s[4]}开到这里</span>` : ''}</h3><p>${s[3]}</p></div></li>`).join('')}</ol>${stay(CUR[i])}`;
  const banner = small => { const o = plan.w === 'b' ? 'c' : 'b', D = CUR[plan.d - 11]; return `<div class="pl ${plan.w}"><h2><i>${plan.name}</i>${plan.ev}</h2>${small ? '' : `<p>${plan.txt}</p>${D.lag && plan.d === 15 ? '<p>还车会晚，先给租车行打电话。</p>' : ''}${CUR.some((D, i) => D.chg && D.r.join() !== DAYS[i].r.join()) ? '<p class="mut">灰色虚线是方案A 原来的路。</p>' : ''}`}${plan.on.length > 1 ? `<div class="wd"><span>哪天遇到的</span>${plan.on.map(d => `<button data-day="${d}" aria-pressed="${d === plan.d}">${d} 日</button>`).join('')}</div>` : ''}<div class="pb"><button data-w="${o}">换成方案${o.toUpperCase()}</button><button data-home>回到方案A</button><button data-list>其他意外</button></div></div>` };
  const LEG = `<ul class="leg"><li><i class="r0"></i>普通公路</li><li><i class="r1"></i>高速公路</li><li class="g"><span class="gate on tiny">上</span><span class="gate tiny">下</span>上下高速</li><li>${SR}建议下车玩</li><li>${BD}过夜</li></ul>`;
  const PAN = {
    trip() {
      if (day < 0 && plan.w) return `${banner()}${plan.same ? '<p class="mut" style="margin-top:14px">路线和钟点都不用改，照方案A 走。</p>' : ''}<div style="margin-top:6px">${CUR.map((D, i) => D.chg ? `<section class="cd" style="--dc:${D.c}"><h3><strong>${D.d} 日</strong> ${D.title}<em>有改动</em></h3><p class="mut">${facts(D, i)}</p>${line(i)}</section>` : dayBtn(D, i)).join('')}</div>`;
      if (day < 0) return `<button class="alt" data-list>遇到意外？点这里换方案B、方案C</button><h2>前四天开车绕一圈，15 日留作机动</h2><p class="mut">点一天，看当天路线和钟点。甲、乙是两位驾驶员的换手安排。</p>${LEG}<div style="margin-top:8px">${CUR.map(dayBtn).join('')}</div>
        <div class="sum"><p>每人大约，含税机票</p><b>${money(total() + SPARE)}</b><p>其中 ${SPARE} 元是机动钱。全程约 1,100 公里，按 1,200 公里算油费。</p></div>`;
      const D = CUR[day];
      return `${plan.w ? banner(1) : ''}<div style="--dc:${D.c}"><h2>${D.d} 日 ${D.title}</h2><p class="facts"><span><b>${D.km}</b> 公里</span><span>开车<b>${D.drv.replace('约', '')}</b></span>${D.alt ? `<span>住<b>${D.sleep}</b>，海拔 ${D.alt}</span>` : ''}<span>${D.sun}</span></p><p class="mut">点地点或道路看详情。</p>${line(day)}${D.b ? `<div class="warn"><b>${['走不通怎么办', '为什么空着这天', '航班取消怎么办'][Math.max(0, day - 3)]}</b><p>${D.b}</p>${day < 4 ? '<button class="go" data-list>看其他意外</button>' : ''}</div>` : ''}</div>`;
    },
    book() {
      const kv = l => `<dl class="kv">${l.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>`, h = t => `<h2 style="font-size:19px">${t}</h2>`;
      return `<h2>航班、租车和酒店</h2><p class="mut">抄自订单截图。以订单页面为准，改了就以新的为准。</p><div class="sec">${h('航班，东航')}<ul class="note">${TRIP.map(([a, b, c]) => `<li><b>${a}　${b}</b><p>${c}</p></li>`).join('')}</ul></div><div class="sec">${h('租车')}${kv(RENT)}</div><div class="sec">${h(`酒店，四晚 ${money(Object.values(STAYS).reduce((a, h) => a + h.p, 0))}`)}${DAYS.map((D, i) => stay(D)).join('')}</div>`;
    },
    cost() {
      const mx = Math.max(...COST.map(c => c[1])); return `<h2>预算明细</h2><p class="mut">按三人平摊。${plan.w ? '这里是方案A 的预算，' + plan.name + ' 多出来的住宿、改签、油费从机动钱里出。' : ''}</p><ul class="cost">${COST.map(([n, v, d]) => `<li><div><span>${n}</span><span>${money(v)}</span></div><div class="bar"><i style="width:${v / mx * 100}%"></i></div><p class="mut">${d}</p></li>`).join('')}<li class="x"><div><span>机动钱</span><span>${money(SPARE)}</span></div><div class="bar"><i style="width:${SPARE / mx * 100}%"></i></div><p class="mut">改线、多租一天车、买药</p></li></ul>
        <div class="sum"><p>每人合计</p><b>${money(total() + SPARE)}</b><p>三人一共 ${money((total() + SPARE) * 3)}</p></div>
        <div class="warn"><b>机票这项要换成实付价</b><p>订单截图上没有票价，这里填的是之前查到的同类航班价，含约 400 元机建和燃油费。</p></div>
        <p class="mut" style="margin-top:14px">没算进去：塔尔寺门票、保险不赔的部分、第二位驾驶员的加人费、合肥市区到新桥机场的车费。租车和四晚酒店是实付价，其余是估算。</p>`
    },
    note() { return `<h2>先记住三件事：白天开、早点睡、每天先问路</h2>${NOTE.map(([h, l]) => `<div class="sec"><h2 style="font-size:19px">${h}</h2><ul class="note">${l.map(([a, b]) => `<li><b>${a}</b><p>${b}</p></li>`).join('')}</ul></div>`).join('')}<div class="sec"><h2 style="font-size:19px">资料来源</h2><p class="mut">查于 2026 年 12 月 29 日，路况每天在变。山画高了，雪山拔得更多；哪里高哪里低，顺序和真实一致。地标位置是示意，不能当导航用。</p><ul class="src">${SRC.map(([n, u]) => `<li><a href="${u}" target="_blank" rel="noopener">${n}</a></li>`).join('')}</ul></div>` },
    emg() {
      const sec = (h, p, b) => `<div class="sec"><h2 style="font-size:19px">${h}</h2>${p ? `<p class="mut">${p}</p>` : ''}${b}</div>`, rows = l => `<ul class="note">${l.map(([a, b, c]) => `<li><b>${a}</b><p>${b}</p><p>${c}</p></li>`).join('')}</ul>`;
      return `<h2>出了意外怎么办</h2><p class="mut">方案A 是原来的行程。遇到哪种情况，就点它的方案B，沙盘上的路线和计划表会一起换掉；方案B 走不通再点方案C。</p><div class="warn"><b>有生命危险，先打 120</b><p>高速救援 12122，交通事故 122，报警 110，问路况 12328。</p></div><div class="gp">${['全部', ...EMG.map(g => g[0])].map((h, i) => `<button data-grp="${i - 1}" aria-pressed="${i - 1 === grp}">${h}</button>`).join('')}</div>${EMG.map(([h, l], g) => grp >= 0 && grp !== g ? '' : sec(h, '', l.map(([n], j) => `<div class="em"><b>${n}</b>${['b', 'c'].map(w => `<button class="${w}" data-e="${g},${j},${w}" aria-pressed="${plan.g === g && plan.j === j && plan.w === w}">方案${w.toUpperCase()}</button>`).join('')}</div>`).join(''))).join('')}${sec('耽误一天怎么办', '先用掉 15 日。多租一天车，每人约多花 61 元；多住一晚约 57 元。原来订的房能不能改期，要先打电话。', rows(CUT))}${sec('最近的医院', '号码是网上查到的，没有打过。出发前各打一次。', rows(HOSP))}${sec('在哪里加油', '地图上标出的加油站，冬天开不开没有查到。', rows(FUEL))}${sec('还要打电话问清的', '', ASK.map(([h, l]) => `<h3 style="margin-top:12px">${h}</h3><ul class="ask">${l.map(t => `<li>${t}</li>`).join('')}</ul>`).join(''))}`;
    },
    todo() { return `<h2>出发前要办的事</h2><p class="mut">打勾只存在你这台设备上。</p>${TODO.map(([h, l], i) => `<div class="sec todo"><h2 style="font-size:19px">${h}</h2>${l.map((t, j) => `<label><input type="checkbox" id="k${i}-${j}" ${done[i + '-' + j] ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div>`).join('')}` },
    mark() { const g = (h, p, f) => `<div class="sec"><h2 style="font-size:19px">${h}</h2><p class="mut">${p}</p><div class="marks">${LM.filter(f).map(l => { const D = DAYS.find(d => d.d === l[7]); return `<button data-m="${l[0]}" ${D ? `class="r" style="--dc:${D.c}"` : ''}>${l[7] ? star(l[0]) : ''}${l[1]}</button>` }).join('')}</div></div>`; return `<h2>沙盘上的 ${LM.length} 个地标</h2><p class="mut">点一个，沙盘会飞过去。</p>${g('会到或会路过', '颜色对应哪一天。', l => l[7])}${REG.map(([h, ids]) => { const s = ids.split(' '); return g(h, '这次不去。', l => !l[7] && s.includes(l[0])) }).join('')}<div class="sec"><h2 style="font-size:19px">路线上的道路</h2><p class="mut">路况是 ${ROAD_DATE}官方公告，每天在变。</p>${CUR.map(D => D.roads.length ? `<h3 style="margin-top:14px;color:${D.c}">${D.d} 日</h3><ul class="tl">${D.roads.map(r => rdBtn(r)).join('')}</ul>` : '').join('')}</div>` },
  };
  const paint = top => { panel.innerHTML = PAN[tab](); if (top) panel.scrollTop = 0; document.querySelectorAll('#tabs button').forEach(b => b.setAttribute('aria-selected', b.dataset.t === tab)); document.querySelectorAll('#days button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.d === day)) };

  // 显示哪些字：每类单独开关，也能一键全收起来
  const LAY = [['gate', '上下高速'], ['stop', '站点和住处'], ['ref', '路名牌'], ['way', '路过的地名'], ['far', '不去的地名']], hide = store.get('hide', {});
  const shows = k => poster() || !hide[k], tiny = () => !poster() && (map.clientWidth < 560 || map.clientHeight < 480);
  let S; try { S = makeScene(map, $('#gl'), GEO) } catch (e) { $('#load').textContent = '这台设备打不开三维沙盘，行程在下面照常可看'; paint(); console.error(e) }

  // 标注：每个地名在切换视图时按目标机位选好一边，之后只跟着模型走。
  // 缩放和拖动时不换边；放不下就淡出，松出空间再淡入。
  const E = (c, h, st = '') => { const e = document.createElement('button'); e.className = c; e.innerHTML = h; e.style.cssText = st; e.tabIndex = -1; lab.append(e); return e };
  const poster = () => document.body.classList.contains('poster');
  const item = (key, e, o) => ({ key, e, s: null, n: null, on: false, t: -1e9, ...o });
  const lmsk = LM.map((l, i) => { const D = DAYS.find(d => d.d === l[7]); return item('m' + l[0], E('lm' + (D ? ' on' : l[5] > 1 ? ' lo' : ''), (l[7] ? star(l[0]) : '') + l[1], D ? `--dc:${D.c}` : ''), { i, id: l[0], day: l[7], pr: l[5] - (l[7] ? .5 : 0), click: () => spot(l[0]) }) }).sort((a, b) => a.pr - b.pr);
  let st = [], rds = [], sel = null, quiet = 0, busy = 0, fresh = 1;
  const size = it => it.w ? it : Object.assign(it, { w: it.e.offsetWidth, h: it.e.offsetHeight });
  const drop = l => l.forEach(s => { s.e.remove(); s.o && s.o.remove(); s.ln && s.ln.remove() });
  const seen1 = l => l.id === sel || shows(l.day ? 'way' : 'far');
  const buildStops = () => {
    drop(st); drop(rds); st = []; rds = [];
    const add = (D, key, id, p, cls, html, click, dot) => { const mk = c => { const o = document.createElement('div'); o.className = c; o.style.setProperty('--dc', D.c); lab.prepend(o); return o }, ln = mk('lead ' + (dot || '')), o = mk('dot ' + (dot || '')); st.push(item(key, E(cls, html, `--dc:${D.c}`), { id, o, ln, p, click })) };
    const spotAt = (i, id) => { const [lo, la] = xy(id); return S.snap(i, S.P(lo, la), PT[id] ? 5 : 3) };
    // 上高速、下高速的牌子。全程视图只写三个字，看单独一天时带上地名；手机上换成贴在路上的小路标，一个字
    const mini = tiny(), gates = i => { if (!shows('gate')) return; const D = CUR[i], q = hwRuns(D); S.ramps(i).forEach((g, k) => { const run = q[k >> 1], near2 = mini && day < 0 && st.find(o => o.mini && Math.hypot(o.p[0] - g.p[0], o.p[1] - g.p[1]) < 2); if (near2) { near2.e.textContent = '上下'; near2.e.classList.add('two'); near2.w = 0; return } add(D, 'g' + i + '-' + k, null, g.p, 'gate' + (g.on ? ' on' : '') + (mini ? ' tiny' : ''), mini ? (g.on ? '上' : '下') : `${g.on ? '上高速' : '下高速'}${day < 0 ? '' : `<small>${g.n}</small>`}`, () => run && road(run[g.on ? 0 : run.length - 1].id), mini ? 'no' : 'gd'); st[st.length - 1].mini = mini }) };
    if (mini) (day < 0 ? CUR.map((D, i) => i) : [day]).forEach(gates); // 路标先占位，字再让开它
    if (day < 0) { if (shows('stop')) CUR.forEach((D, i) => { const e = [...D.st].reverse().find(s => s[0]); if (e && i < END && D.sleep) add(D, 'b' + i, null, spotAt(i, e[0]), 'stop bed mini', `${BD}${D.d} 日`, () => spot(e[0], D.st.indexOf(e), i)) }); if (!mini) CUR.forEach((D, i) => gates(i)); return }
    const D = CUR[day], seen = {}, ends = D.st.filter(s => s[0]), bedAt = day < END && ends.length ? ends[ends.length - 1][0] : '', h = stayOf(D);
    if (shows('stop')) D.st.forEach((s, i) => { if (!s[0] || seen[s[0]]) return; seen[s[0]] = 1; const bed = s[0] === bedAt && (i || !D.km); add(D, 's' + s[0], s[0], spotAt(day, s[0]), 'stop' + (bed ? ' bed' : ''), `<i>${s[1]}</i>${star(s[0])}${xy(s[0])[2]}${bed && h && h.ok ? `<small>${BD}${h.s}</small>` : ''}`, () => spot(s[0], i)) });
    if (!mini) gates(day);
    if (shows('ref')) S.roads.forEach(w => { if (w.r.day === day) rds.push(item(w.r.id, E(refCls(w.r), w.r.ref), { w3: w, click: () => road(w.r.id) })) });
  };
  const over = (a, b, m) => a[0] < b[0] + b[2] + m && a[0] + a[2] + m > b[0] && a[1] < b[1] + b[3] + m && a[1] + a[3] + m > b[1];
  const area = (a, b) => Math.max(0, Math.min(a[0] + a[2], b[0] + b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[1] + a[3], b[1] + b[3]) - Math.max(a[1], b[1]));
  const RF = [.5, .38, .62, .26, .74];
  // 地标在屏幕上的位置: [中心x, 底y, 顶y, 半宽]
  const geo = (it, proj) => { const a = S.mk[it.i], [x, y] = proj(a.cx, a.cy, a.cz), top = proj(a.cx, a.cy + 1.5 * a.sc, a.cz)[1], [xr] = proj(a.cx + 1.2 * a.sc, a.cy, a.cz); return it.g = [x, y, top, Math.abs(xr - x)] };
  const cand = ([x, y, top, r], w, h, k) => { const my = (y + top) / 2 - h / 2, low = y + r * .5 + 1; return [[x - w / 2, low], [x - w / 2, top - h - 2], [x + r * .95, my], [x - r * .95 - w, my], [x + r * .5, low - 4], [x - r * .5 - w, low - 4], [x + r * .5, top - h + 4], [x - r * .5 - w, top - h + 4]][k] };
  const KS = [0, 1, 2, 3, 4, 5, 6, 7], dotBox = s => { const r = s.id ? 8 : 5; return [s.x - r, s.y - r, r * 2, r * 2] };
  const active = () => { const ids = new Set(st.map(s => s.id)); return [...st, ...lmsk.filter(l => !ids.has(l.id) && seen1(l)), ...rds] };
  // 选边：在目标机位下，按优先级一个个放
  function choose() {
    S.atDest(() => {
      const { proj } = S, vw = map.clientWidth, vh = map.clientHeight, box = [], full = r => r[0] > 2 && r[1] > 2 && r[0] + r[2] < vw - 2 && r[1] + r[3] < vh - 2;
      for (const s of st) { [s.x, s.y] = proj(s.p[0], s.p[2], s.p[1]); if (!s.mini) box.push(dotBox(s)) }
      const ui = ['#bar', '#play', '#zoom', '#leg'].map($).filter(e => e.offsetWidth && !poster()).map(e => [e.offsetLeft, e.offsetTop, e.offsetWidth, e.offsetHeight]); box.push(...ui); // 牌子不放到按钮底下
      // 先挨个放，再回头挪三遍：离自己的点越近越好，不压别的牌子和点
      const place = s => {
        const { w, h } = size(s), { x, y } = s, X = v => Math.min(Math.max(4, v), vw - w - 4), Z = v => Math.min(Math.max(4, v), vh - h - 4), c = [[x + 14, y - h / 2], [x - w - 14, y - h / 2]], bs = box.concat(st.filter(o => o !== s && o.f).map(o => [...o.f, o.w, o.h]));
        for (const g of [14, 28, 44, 60, 78, 98]) { for (const q of [0, .25, .5, .75, 1]) c.push([x - w * q, y - h - g], [x - w * q, y + g]); for (const v of [y - h, y - h / 2, y]) c.push([x + g, v], [x - w - g, v]) }
        if (s.mini) { c.length = 0; c.push([x - w / 2, y - h / 2]); for (const g of [21, 27, 34, 42]) for (let k = 0; k < 12; k++) { const t = k * Math.PI / 6; c.push([x + Math.cos(t) * g - w / 2, y + Math.sin(t) * g - h / 2]) } }
        let best = 1e9; for (const [a, b] of c) { const p = X(a), t = Z(b), r = [p - 4, t - 4, w + 8, h + 8], dx = Math.max(p - x, 0, x - p - w), dy = Math.max(t - y, 0, y - t - h); let o = s.mini ? Math.hypot(p + w / 2 - x, t + h / 2 - y) * 6 : Math.hypot(dx, dy) * 1.5 + Math.abs(p + w / 2 - x) * .05 + (p < x && p + w > x ? 3 : 0); for (const z of bs) { const q = area(r, z); if (q) o += 60 + q * 4 } if (o < best) { best = o; s.f = [p, t] } } return best;
      };
      // 换两种先后顺序各摆一次，取总体离得近的
      const tryAll = l => { for (const s of st) s.f = null; let t = 0; for (let k = 0; k < 5; k++) { t = 0; for (const s of l) t += place(s) } return [t, st.map(s => s.f)] }, A = tryAll(st), B = tryAll([...st].reverse()); (A[0] <= B[0] ? A : B)[1].forEach((f, i) => st[i].f = f);
      for (const s of st) { s.n = [s.f[0] - s.x, s.f[1] - s.y]; box.push([...s.f, s.w, s.h]) }
      const ids = new Set(st.map(s => s.id)), body = lmsk.map(l => { const [x, y, top, r] = geo(l, proj); return [l, [x - r * .7, top, r * 1.4, y - top + 4]] });
      for (const l of lmsk) {
        if (ids.has(l.id) || !seen1(l)) continue; const { w, h } = size(l); let best = 1e9, bk = 0;
        for (const k of KS) { const r = [...cand(l.g, w, h, k), w, h]; let o = k * .1 + (full(r) ? 0 : 30); for (const z of box) if (over(r, z, 2)) o += 90; for (const [m, z] of body) if (m !== l && over(r, z, 0)) o += 8; if (o < best) { best = o; bk = k } }
        l.n = bk; if (best < 90) box.push([...cand(l.g, w, h, bk), w, h]);
      }
      for (const d of rds) { const { w, h } = size(d); let best = 1e9; RF.forEach((f, i) => { const v = d.w3.mid(f), [x, y] = proj(v.x, v.y, v.z), r = [x - w / 2, y - h / 2, w, h]; let o = i + (full(r) ? 0 : 30); for (const z of box) if (over(r, z, 3)) o += 90; if (o < best) { best = o; d.n = f; d.r0 = r } }); if (best < 90) box.push(d.r0) }
    }); busy = 1; quiet = 0; fresh = 1;
  }
  const same = (a, b) => a === b || (Array.isArray(a) && Array.isArray(b) && Math.hypot(a[0] - b[0], a[1] - b[1]) < 1);
  const FADE = 170;
  function layout({ dirty, proj, vw, vh }) {
    if (dirty) quiet = 0; else quiet++;
    const rest = quiet === 10; if (!dirty && !busy && !rest) return;
    const now = performance.now(), box = []; busy = 0;
    const rectOf = (it, k) => { if (it.w3) { const v = it.w3.mid(k), [x, y] = proj(v.x, v.y, v.z); return [x - it.w / 2, y - it.h / 2, it.w, it.h] } if (it.p) return [it.x + k[0], it.y + k[1], it.w, it.h]; return [...cand(it.g, it.w, it.h, k), it.w, it.h] };
    const inside = r => r[0] > 1 && r[1] > 1 && r[0] + r[2] < vw - 1 && r[1] + r[3] < vh - 1, away = r => r[0] > vw || r[1] > vh || r[0] + r[2] < 0 || r[1] + r[3] < 0;
    const list = active(), use = new Set(list);
    for (const s of st) { [s.x, s.y] = proj(s.p[0], s.p[2], s.p[1]); s.o.style.transform = `translate(${s.x}px,${s.y}px)`; if (!s.mini) box.push(dotBox(s)) }
    for (const l of lmsk) if (!use.has(l) && l.on) { l.on = false; l.t = now; l.e.classList.remove('v') }
    for (const it of list) {
      size(it); if (it.i != null) geo(it, proj); if (it.n == null) continue;
      if (!same(it.s, it.n)) { // 要换边：先淡出，看不见了再挪
        if (it.on) { it.on = false; it.t = now; it.e.classList.remove('v'); if (it.ln) it.ln.classList.remove('v') }
        if (it.s == null || now - it.t > FADE) it.s = it.n; else { busy = 1; const r = rectOf(it, it.s); it.e.style.transform = `translate(${r[0]}px,${r[1]}px)`; continue }
      }
      let r = rectOf(it, it.s); const mine = it.p ? box.filter(b => b[2] !== b[3] || Math.abs(b[0] + b[2] / 2 - it.x) > .5 || Math.abs(b[1] + b[3] / 2 - it.y) > .5) : box, free = (r, m) => !mine.some(b => over(r, b, m));
      let on = it.on ? free(r, -4) : free(r, 3) && (inside(r) || away(r)); // 画面外的先亮着，回来时直接滑进来
      if (rest) { // 停下来后：被切掉的收起，藏着的换个放得下的位置
        if (fresh && on && !inside(r) && !away(r) && it.id !== sel) on = false;
        if (!on && !it.on && now - it.t > FADE) for (const k of it.w3 ? RF : it.p ? [] : KS) { const q = rectOf(it, k); if (inside(q) && free(q, 3)) { it.s = it.n = k; r = q; on = true; break } }
      }
      it.e.style.transform = `translate(${r[0]}px,${r[1]}px)`;
      if (it.ln) { const cx = Math.min(Math.max(it.x, r[0] + 10), r[0] + it.w - 10) - it.x, cy = Math.min(Math.max(it.y, r[1]), r[1] + it.h) - it.y, d = Math.hypot(cx, cy); it.ln.style.transform = `translate(${it.x}px,${it.y}px) rotate(${Math.atan2(cy, cx)}rad) scaleX(${d})`; it.ln.classList.toggle('v', on && d > 24 && !it.mini) }
      if (on !== it.on) { it.on = on; it.t = now; it.e.classList.toggle('v', on) }
      if (on) box.push(r);
    }
    if (rest) fresh = 0;
  }

  // 详情卡
  const card = (c, h) => { const t = $('#tip'); t.style.setProperty('--dc', c); t.innerHTML = h + '<button class="x" data-x aria-label="关闭">×</button>'; t.hidden = false; t.scrollTop = 0; document.body.classList.add('open') };
  const row = (k, v) => v ? `<div><dt>${k}</dt><dd>${v}</dd></div>` : '';
  const mark = id => { sel = id; for (const l of lmsk) l.e.classList.toggle('sel', l.id === id); for (const d of rds) d.e.classList.toggle('sel', d.key === id) };
  const shut = () => { $('#tip').hidden = true; document.body.classList.remove('open'); mark(null); S && S.light(null) };
  // 这次不去的地方，算一下离路线的直线距离
  const off = l => { if (!S) return ''; const [x, z] = S.P(l[2], l[3]); let b = 1e9; for (const D of CUR) for (const k of D.r) for (const p of GEO.R[k] || GEO.X[k]) b = Math.min(b, Math.hypot(p[0] - x, p[1] - z)); const km = b * GEO.KM; return km < 3 ? '就在路边' : `最近处直线约 ${km < 20 ? Math.round(km) : Math.round(km / 5) * 5} 公里，开车更远` };
  const spot = (id, i, on = day) => {
    const l = byId[id], f = INFO[id] || {}, v = []; CUR.forEach((D, d) => stops(d).forEach((s, j) => { if (s[0] === id) v.push([d, D, s, j]) }));
    let me = v.find(a => a[0] === on && (i == null || a[3] === +i)) || v[0]; const D = me ? me[1] : l && DAYS.find(d => d.d === l[7]);
    S && S.light(null); mark(id);
    card(D ? D.c : '#75625a', `<h3>${star(id)}${l ? l[1] : PT[id][2]}</h3><em>${me ? v.map(a => `${a[1].d} 日 ${a[2][1]}`).join('，') : D ? CUR[D.d - 11].chg ? `方案A 里 ${D.d} 日会到，${plan.name}不去` : `${D.d} 日路过，不专门停` : '这次不去'}</em><p>${l ? l[6] : f.p || ''}</p><dl>${row('安排', me && me[2][2])}${row('海拔', f.alt)}${row('离路线', !D && l ? off(l) : '')}${row('开放', f.open)}${row('门票', f.fee)}${row('提醒', f.tip)}</dl>${me && me[1].st.filter(s => s[0]).pop()[0] === id ? stay(me[1]) : ''}${me && me[0] !== day ? `<button class="go" data-d="${me[0]}">看 ${me[1].d} 日行程</button>` : ''}`);
  };
  const road = id => {
    const all = CUR.flatMap(D => D.roads), r = all.find(r => r.id === id), D = CUR[r.day], n = all.indexOf(r); if (S) S.light(id); mark(id);
    card(D.c, `<h3><i class="${refCls(r)}">${r.ref}</i>${r.n}</h3><em>${D.d} 日，${r.a}到${r.b}</em><dl>${row('里程', `${r.km} 公里，不停车约 ${hm(r.min)}`)}${row('类型', isHw(r) ? '高速公路' : '')}${row('上高速', r.on)}${row('下高速', r.off)}${row('路况', `<b class="lv${r.lv}">${ROAD_LV[r.lv]}</b>${r.st}`)}${row('怎么开', r.tip)}</dl><p class="mut">路况是 ${ROAD_DATE}的官方公告，出发当天再查：<a href="https://jtyst.qinghai.gov.cn/" target="_blank" rel="noopener">省交通运输厅</a>，电话 12328。</p><div class="pn">${n ? `<button data-r="${all[n - 1].id}">上一段</button>` : '<span></span>'}${n < all.length - 1 ? `<button data-r="${all[n + 1].id}">下一段</button>` : ''}</div>`);
  };
  const isFull = () => document.body.classList.contains('full'), pads = () => S.setPad(poster() ? { l: 50, r: 50, t: 112, b: 190 } : isFull() ? { l: 10, r: document.body.classList.contains('drawer') ? 336 : 10, t: 60, b: 10 } : { l: 6, r: 6, t: 6, b: 6 });
  if (S) $('#leg').innerHTML = LEG; else $('#leg').hidden = true;
  const setDay = (d, ms) => { day = d; shut(); if (S) { S.stop(); playing = false; playUI(); buildStops(); S.setCar(Math.max(0, d), d < 0 ? .52 : 0); S.view(d, ms); choose(); S.touch() } tab = 'trip'; paint(1); inDays() };
  const inDays = () => { const b = $(`#days [data-d="${day}"]`), w = b.parentNode; w.scrollLeft = b.offsetLeft - (w.clientWidth - b.offsetWidth) / 2 };
  const playUI = () => { $('#play b').textContent = playing ? '停下' : '开车走一遍'; $('#play path').setAttribute('d', playing ? 'M3 2h4v12H3zM9 2h4v12H9z' : 'M4 2l10 6-10 6z') };
  const run = (i, all) => { if (S.empty(i)) { if (all && i < END) return run(i + 1, 1); playing = false; return playUI() } S.play(i, 9000, () => { }, () => { if (all && i < END) run(i + 1, 1); else { playing = false; playUI() } }) };

  // 换方案：路线、日期条、计划表一起换
  const setPlan = p => { plan = p; CUR = p.days; if (S) { S.stop(); S.light(null); S.setPlan(CUR) } head(); setDay(-1); if (isFull() && plan.w) drawer(true); up() };
  const drawer = on => { document.body.classList.toggle('drawer', on); $('#sheet').textContent = on ? '收起' : '行程'; inDays(); if (S) { pads(); S.view(day); choose(); S.touch() } };
  const list = () => { tab = 'emg'; paint(1); if (isFull()) drawer(true); else if (innerWidth < 1050) $('#side').scrollIntoView({ behavior: 'smooth' }) };
  const up = () => { if (innerWidth < 1050 && !isFull()) scrollTo({ top: 0, behavior: 'smooth' }) };
  const stopAt = e => { const p = e.target.closest('[data-p]'); if (!p) return; const id = p.dataset.p, g = p.dataset.g; if (g != null && +g !== day) setDay(+g); spot(id, p.dataset.i); if (S) { const s = st.find(s => s.id === id), q = xy(id); S.focus(id, 900, s ? s.p : S.P(q[0], q[1])); choose() } up(); return true };
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { if ($('#tip').hidden && isFull()) setFull(false); shut() } else if ((e.key === 'Enter' || e.key === ' ') && e.target.dataset && e.target.dataset.p && stopAt(e)) e.preventDefault() });
  document.addEventListener('click', e => {
    if (!e.target.closest('button') && stopAt(e)) return;
    const b = e.target.closest('button'); if (!b) return; const q = b.dataset;
    if (q.e) { const [g, j, w] = q.e.split(','); setPlan(planOf(+g, +j, w, plan.g === +g && plan.j === +j ? plan.d : day + 11)) } else if (q.w) setPlan(planOf(plan.g, plan.j, q.w, plan.d)); else if (q.day) setPlan(planOf(plan.g, plan.j, plan.w, +q.day)); else if (q.home != null) setPlan(planA()); else if (q.list != null) list(); else if (q.grp) { grp = +q.grp; paint() }
    else if (q.d) { setDay(+q.d); if (innerWidth < 1050 && b.classList.contains('day')) scrollTo({ top: 0, behavior: 'smooth' }) } else if (q.t) { tab = q.t; paint(1) } else if (q.x != null) shut()
    else if (q.r) { const r = CUR.flatMap(D => D.roads).find(r => r.id === q.r); if (day >= 0 && r.day !== day) setDay(r.day); road(q.r); if (S) { S.focusRoad(q.r); choose() } up() } else if (q.m && S) { spot(q.m); S.focus(q.m); choose(); up() }
  });
  panel.addEventListener('change', e => { if (e.target.type === 'checkbox') { done[e.target.id.slice(1)] = e.target.checked; store.set('done', done) } });
  // 手机横屏全屏。能锁方向的手机直接转；不能锁的（iPhone）把页面自己转 90 度，指针坐标跟着换算
  let rot = false, native = false; const app = $('#app'), box0 = map.getBoundingClientRect.bind(map);
  map.getBoundingClientRect = () => rot ? new DOMRect(0, 0, map.clientWidth, map.clientHeight) : box0();
  const turn = () => { rot = isFull() && innerWidth < innerHeight; document.body.classList.toggle('rot', rot); app.style.width = rot ? innerHeight + 'px' : ''; app.style.height = rot ? innerWidth + 'px' : '' };
  for (const t of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'click', 'wheel']) window.addEventListener(t, e => { if (!rot || e.rx != null) return; const x = e.clientX, y = e.clientY, u = y, v = innerWidth - x; for (const [k, n] of [['rx', x], ['ry', y], ['clientX', u], ['clientY', v], ['pageX', u], ['pageY', v]]) Object.defineProperty(e, k, { value: n, configurable: true }) }, { capture: true, passive: true });
  const setFull = async on => {
    document.body.classList.toggle('full', on); $('#full').textContent = on ? '退出' : '横屏看'; $('#full').setAttribute('aria-label', on ? '退出全屏' : '横屏全屏看沙盘'); shut(); turn(); drawer(false);
    if (on) { scrollTo(0, 0); try { await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); native = true; await screen.orientation.lock('landscape') } catch { } turn() }
    else { native = false; try { screen.orientation.unlock() } catch { } if (document.fullscreenElement) document.exitFullscreen().catch(() => { }) }
  };
  // “显示”开关
  const lays = () => { const off = LAY.filter(l => hide[l[0]]).length; $('#lay').innerHTML = `<button class="all" data-lay="*">${off === LAY.length ? '全部显示' : '一键隐藏'}</button>${LAY.map(([k, n]) => `<button role="switch" aria-checked="${!hide[k]}" data-lay="${k}">${k === 'gate' ? '<span class="gate on tiny">上</span>' : ''}${n}<i></i></button>`).join('')}`; $('#eye').classList.toggle('off', off > 0); $('#eye').setAttribute('aria-label', off ? `显示，已隐藏 ${off} 类` : '显示') };
  const layOpen = on => { $('#lay').hidden = !on; $('#eye').setAttribute('aria-expanded', on) }; lays(); if (!S) $('#eye').hidden = true;
  $('#eye').onclick = () => layOpen($('#lay').hidden);
  $('#lay').onclick = e => { const b = e.target.closest('[data-lay]'); if (!b) return; const k = b.dataset.lay; if (k === '*') { const all = LAY.every(l => hide[l[0]]); LAY.forEach(l => hide[l[0]] = !all) } else hide[k] = !hide[k]; store.set('hide', hide); lays(); buildStops(); choose(); S.touch(); $(`#lay [data-lay="${k}"]`).focus({ preventScroll: true }) };
  addEventListener('pointerdown', e => { if (!e.target.closest('#lay,#eye')) layOpen(false) }, true); addEventListener('keydown', e => { if (e.key === 'Escape') layOpen(false) });
  $('#full').onclick = () => setFull(!isFull()); $('#sheet').onclick = () => { if (tab === 'mark') { tab = 'trip'; paint(1) } drawer(!document.body.classList.contains('drawer')) };
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && native && isFull()) setFull(false); else turn() }); addEventListener('resize', turn);
  paint();
  if (S) {
    const z = $('#zoom').children; z[0].onclick = () => S.zoom(.72); z[1].onclick = () => S.zoom(1.38); z[2].onclick = () => { shut(); S.view(day); choose() };
    $('#play').onclick = () => { playing = !playing; if (playing) { run(Math.max(0, day), day < 0) } else S.stop(); playUI() };
    // 拖拽控件会捕获指针，按钮要先拦下来；标注则允许从上面开始拖
    for (const s of ['#zoom', '#play', '#tip', '#bar']) $(s).addEventListener('pointerdown', e => e.stopPropagation());
    // 点地图：先看点到的字，再看贴着的路，然后是模型，最后是附近的路
    const at = e => { const l = document.elementFromPoint(e.rx ?? e.clientX, e.ry ?? e.clientY)?.closest('.lm,.stop,.ref,.gate'), it = l && active().find(a => a.e === l && a.on); if (it) return it.click; const b = map.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top, r = S.pickRoad(x, y, e.pointerType === 'touch' ? 20 : 12); if (r && r.d < 6) return () => road(r.id); const id = S.pick(x, y); return id ? () => spot(id) : r && (() => road(r.id)) };
    let dn, mv = 0; map.addEventListener('pointerdown', e => dn = [e.clientX, e.clientY]);
    map.addEventListener('click', e => { if (e.target.closest('#zoom,#play,#tip,#bar') || !dn || Math.hypot(e.clientX - dn[0], e.clientY - dn[1]) > 6) return; const f = at(e); if (f) { e.stopPropagation(); f() } });
    map.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || e.buttons || e.timeStamp - mv < 60) return; mv = e.timeStamp; map.style.cursor = !e.target.closest('#zoom,#play,#tip,#bar') && at(e) ? 'pointer' : '' });
    for (const n of ['wheel']) $('#tip').addEventListener(n, e => e.stopPropagation());
    const ro = new ResizeObserver(() => { lmsk.concat(st, rds).forEach(i => i.w = 0); buildStops(); pads(); S.size(); S.view(day, 0); choose() }); ro.observe(map);
    Promise.all([S.ready, document.fonts ? document.fonts.ready : 0]).then(() => { lmsk.forEach(i => i.w = 0); pads(); S.size(); S.setCar(0, .52); buildStops(); S.view(day, 0); choose(); S.start(layout); setTimeout(() => $('#load').classList.add('off'), 120) });
    // 导出海报时用
    window.posterMode = () => { document.body.classList.add('poster'); $('#cap').innerHTML = `<div class="t"><h2>青甘小环线沙盘</h2><p>方案A，2027 年 1 月 11–16 日，合肥往返西宁，三个人自驾</p></div><ol>${DAYS.map((D, i) => `<li style="--dc:${D.c}"><b><strong>${D.d} 日</strong> ${D.title}</b><p>${D.km ? D.km + ' 公里，住' + (stayOf(D) || { s: D.sleep }).s : '07:15 起飞，21:55 到合肥'}</p></li>`).join('')}</ol>`; lmsk.forEach(i => i.w = 0); buildStops(); st.forEach(i => i.w = 0); pads(); S.size(); S.fat(1.9); S.view(-1, 0); choose() }; window.sandbox = S;
  }
}
