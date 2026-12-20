/* Dashboard laporan bulanan Meta Ads.
   Setiap bulan = satu file data/<id>.json, didaftarkan di data/months.json (terbaru di atas).
   Lihat README.md untuk format data. */
{
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rp = n => 'Rp' + Math.round(n).toLocaleString('id-ID');
const jt = n => 'Rp' + (n / 1e6).toLocaleString('id-ID', {minimumFractionDigits: 2, maximumFractionDigits: 2}) + '\u00a0jt';
const num = (n, d = 0) => Number(n).toLocaleString('id-ID', {maximumFractionDigits: d});
const pc = n => (n > 0 ? '+' : n < 0 ? '−' : '') + num(Math.abs(n), 1) + '%';
const ch = (a, b) => (b - a) / a * 100;
const day = (s, opt = {day: 'numeric', month: 'short'}) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString('id-ID', opt); };
const span = p => `${day(p.start)} – ${day(p.end, {day: 'numeric', month: 'short', year: 'numeric'})}`;
const shortSpan = (a, b) => `${day(a)} – ${day(b)}`;
const diffDays = (a, b) => Math.round((new Date(b) - new Date(a)) / 864e5) + 1;
const stCls = s => /aktif/i.test(s) && !/non/i.test(s) ? 'ok' : /tolak/i.test(s) ? 'bad' : /tidak tayang/i.test(s) ? 'warn' : 'off';
const st = (s, k) => `<span class="st ${k || stCls(s)}">${esc(s)}</span>`;
const smooth = () => matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth';

let list = [], cache = {}, seen = null, tops = [];
const motion = !matchMedia('(prefers-reduced-motion: reduce)').matches && 'IntersectionObserver' in window;
if (motion) document.documentElement.classList.add('anim');
const NUM = /\d{1,3}(?:\.\d{3})+(?:,\d+)?|\d+(?:,\d+)?/;
function countUp(el, dur = 1100) {
  const t = el.textContent, m = t.match(NUM); if (!m) return;
  const s = m[0], d = (s.split(',')[1] || '').length, v = parseFloat(s.replace(/\./g, '').replace(',', '.')); if (!v) return;
  const pre = t.slice(0, m.index), post = t.slice(m.index + s.length), f = x => x.toLocaleString('id-ID', {minimumFractionDigits: d, maximumFractionDigits: d});
  const t0 = performance.now();
  const step = now => { const p = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - p, 3); el.textContent = p < 1 ? pre + f(v * e) + post : t; if (p < 1) requestAnimationFrame(step); };
  el.textContent = pre + f(0) + post; requestAnimationFrame(step);
}
const load = async id => cache[id] ??= fetch(`data/${id}.json`, {cache: 'no-cache'}).then(r => { if (!r.ok) throw new Error(id); return r.json(); });

const section = (id, title, sub, body) =>
  `<section class="sec" id="${id}"><header class="sh"><h2>${esc(title)}</h2>${sub ? `<p>${esc(sub)}</p>` : ''}</header>${body}</section>`;

/* ---------- pembuka ---------- */
function hero(m, prev) {
  const t = m.tracking, f = t?.funnel, c = m.meta, a = prev?.meta;
  const win = f ? shortSpan(t.window.from, t.window.to) : '';
  const delta = (x, y, upGood) => { if (x == null) return ''; const v = ch(x, y), g = (v > 0) === upGood; return `<span class="dl ${g ? 'up' : 'down'}">${pc(v)} dibanding bulan lalu</span>`; };
  const fig = (label, val, sub, to) => `<a class="fig" href="#${to}" data-sec="${to}"><span class="lb">${label}</span><b>${val}</b>${sub || ''}</a>`;
  let figs, money = '';
  if (f) {
    const r = f.revenue / f.spend, mx = Math.max(f.spend, f.revenue);
    money = `<figure class="money" aria-label="Biaya iklan dibanding omzet, digambar sesuai skala">
      <figcaption class="lb">Uang keluar untuk iklan dan uang masuk dari pasien iklan, ${esc(win)}</figcaption>
      <div class="mrow"><span>Biaya iklan</span><b>${jt(f.spend)}</b><div class="mbar"><i class="cost" style="width:${f.spend / mx * 100}%"></i></div></div>
      <div class="mrow"><span>Omzet dari ${f.patients} pasien</span><b>${jt(f.revenue)}</b><div class="mbar"><i class="rev" style="width:${f.revenue / mx * 100}%"></i></div></div>
      <p class="roas"><b>${num(r, 1)}x</b><span>Setiap Rp1 biaya iklan kembali menjadi Rp${num(r, 1)} omzet.</span></p></figure>`;
    figs = [
      fig('Pasien membayar', f.patients, `<span class="dl">dari kode iklan, ${esc(win)}</span>`, 'pasien'),
      fig('Biaya iklan per pasien', rp(f.spend / f.patients), `<span class="dl">${esc(win)}</span>`, 'pasien'),
      fig('Biaya iklan sebulan', jt(c.spend), delta(a?.spend, c.spend, false), 'angka'),
      fig('Chat WhatsApp', num(c.chats), delta(a?.chats, c.chats, true), 'tren'),
      fig('Biaya per chat', rp(c.spend / c.chats), delta(a && a.spend / a.chats, c.spend / c.chats, false), 'top')
    ];
  } else {
    const act = m.campaigns.filter(x => stCls(x.status) === 'ok').length;
    figs = [
      fig('Chat WhatsApp', num(c.chats), `<span class="dl">${num(c.chats / m.period.days, 1)} chat per hari</span>`, 'top'),
      fig('Biaya per chat', rp(c.spend / c.chats), '<span class="dl">rata-rata semua iklan</span>', 'top'),
      fig('Biaya iklan', jt(c.spend), `<span class="dl">${rp(c.spend / m.period.days)} per hari</span>`, 'kampanye'),
      fig('Tayangan', num(c.impressions), `<span class="dl">${rp(c.spend / c.impressions * 1000)} per 1.000 tayangan</span>`, 'iklan'),
      fig('Kampanye aktif', `${act} dari ${m.campaigns.length}`, '<span class="dl">di akhir periode</span>', 'kampanye')
    ];
  }
  return `<header class="hero" data-anim><p class="per"><b>${esc(m.title)}</b><span>${esc(span(m.period))}, ${m.period.days} hari</span></p>
    <div class="hg${f ? '' : ' solo'}"><div><h1>${esc(m.headline)}</h1><p class="lead">${esc(m.lead)}</p></div>${money}</div>
    <div class="figs">${figs.join('')}</div></header>`;
}

function owner(m) {
  return section('ringkasan', 'Jawaban singkat untuk owner', 'Pertanyaan yang paling sering muncul tentang iklan bulan ini.',
    `<div class="qa">${m.owner.map(o => `<div class="${o.hot ? 'hot' : ''}"><p class="q">${esc(o.q)}</p><p class="a">${esc(o.a)}</p><p class="p">${esc(o.p)}</p></div>`).join('')}</div>`);
}

/* ---------- pelacakan dan pasien ---------- */
function tracking(m) {
  const t = m.tracking; if (!t) return '';
  const segs = t.segments.map(s => ({...s, n: diffDays(s.from, s.to)}));
  const line = `<div class="tl" data-anim role="img" aria-label="Linimasa ${segs.length} bagian periode laporan"><div class="tlbar">${segs.map((s, i) => `<i data-i="${i}" class="${s.hot ? 'hot' : ''}" style="flex:${s.n}"></i>`).join('')}</div>
    <div class="tlt">${segs.map(s => `<span style="flex:${s.n}">${s.n > 3 ? esc(day(s.from)) : ''}</span>`).join('')}<span class="end">${esc(day(segs.at(-1).to))}</span></div></div>`;
  const parts = `<div class="segs">${segs.map((s, i) => `<div data-i="${i}" class="${s.hot ? 'hot' : ''}"><h3>${esc(s.label)}</h3><span class="d">${esc(day(s.from))}${s.from !== s.to ? ' – ' + esc(day(s.to)) : ''}, ${s.n} hari</span><p>${esc(s.text)}</p></div>`).join('')}</div>`;

  const f = t.funnel, win = shortSpan(t.window.from, t.window.to);
  const steps = `<ol class="steps" data-anim aria-label="Dari chat sampai omzet">
    <li><span class="lb">Chat dari iklan</span><b>${num(f.meta_chats)}</b><span class="dl">menurut Meta, ${esc(win)}</span></li>
    <li><span class="lb">Tercatat di ZA Tracker</span><b>${f.coverage}%</b><span class="dl">dari chat iklan, sejak tracker aktif ${esc(day(t.tracker_start))}</span></li>
    <li><span class="lb">Pasien membayar</span><b>${f.patients}</b><span class="dl">${rp(f.spend / f.patients)} biaya iklan per pasien</span></li>
    <li class="hot"><span class="lb">Omzet</span><b>${jt(f.revenue)}</b><span class="dl">ROAS ${num(f.revenue / f.spend, 1)}x terhadap biaya ${jt(f.spend)}</span></li></ol>`;
  const c = t.codes, sum = i => c.reduce((a, r) => a + r[i], 0), ro = (o, s) => num(o / s, 1) + 'x';
  const table = `<div class="tw"><table class="stack"><thead><tr><th>Iklan</th><th class="r">Biaya iklan</th><th class="r">Chat (Meta)</th><th class="r">Tercatat di tracker</th><th class="r">Pasien</th><th class="r">Omzet</th><th class="r">ROAS</th></tr></thead>
    <tbody>${[...c].sort((a, b) => b[6] - a[6] || b[2] - a[2]).map(([k, n, s, mc, cc, p, o]) => `<tr class="${p ? 'win' : ''}"><td><span class="code">${esc(k)}</span>${esc(n)}</td><td class="r">${rp(s)}</td><td class="r">${mc}</td><td class="r">${cc}</td><td class="r pt">${p || '–'}</td><td class="r">${o ? rp(o) : '–'}</td><td class="r">${o ? ro(o, s) : '–'}</td></tr>`).join('')}</tbody>
    <tfoot><tr><td>Total ${esc(win)}</td><td class="r">${rp(sum(2))}</td><td class="r">${sum(3)}</td><td class="r">${sum(4)}</td><td class="r">${sum(5)}</td><td class="r">${rp(sum(6))}</td><td class="r">${ro(sum(6), sum(2))}</td></tr></tfoot></table></div>`;
  const note = `<div class="callout"><b>Cara membaca angka ini</b><p>${esc(t.note)}</p></div>`;
  return section('cakupan', 'Sejak kapan closing bisa dihitung', 'Biaya dan chat dari Meta tersedia untuk seluruh periode. Pasien dan omzet hanya bisa dihitung sejak tercatat di ZA Tracker.', line + parts)
       + section('pasien', 'Dari chat sampai pasien', `Hasil ${win}, lalu rinciannya per kode iklan. Kode iklan ikut terkirim di pesan WhatsApp pertama calon pasien.`, steps + table + note);
}

/* ---------- bulan lalu ---------- */
function compare(m, prev) {
  const a = prev?.meta, b = m.meta; if (!a) return '';
  const pd = prev.period.days, bd = m.period.days;
  const rows = [
    ['Biaya iklan', a.spend, b.spend, jt, 'cost'], ['Biaya iklan per hari', a.spend / pd, b.spend / bd, rp, 'cost'],
    ['Chat WhatsApp', a.chats, b.chats, x => num(x), 'count'], ['Chat per hari', a.chats / pd, b.chats / bd, x => num(x, 1), 'count'],
    ['Biaya per chat', a.spend / a.chats, b.spend / b.chats, rp, 'cost'], ['Tayangan', a.impressions, b.impressions, x => num(x), 'count'],
    ['Biaya per 1.000 tayangan', a.spend / a.impressions * 1000, b.spend / b.impressions * 1000, rp, 'cost']
  ];
  const word = (v, k) => Math.abs(v) < 5 ? (v > 0 ? 'naik tipis' : 'turun tipis') : k === 'cost' ? (v < 0 ? 'lebih hemat' : 'naik') : (v > 0 ? 'lebih banyak' : 'turun');
  const table = `<div class="tw"><table class="stack"><thead><tr><th>Angka</th><th class="r">${esc(prev.title)}<small>${esc(shortSpan(prev.period.start, prev.period.end))}, ${pd} hari</small></th><th class="r">${esc(m.title)}<small>${esc(shortSpan(m.period.start, m.period.end))}, ${bd} hari</small></th><th class="r">Perubahan</th><th>Artinya</th></tr></thead>
    <tbody>${rows.map(([t, x, y, f, k]) => { const v = ch(x, y), good = k === 'cost' ? v < 0 : v > 0, cl = Math.abs(v) < 5 ? 'mu' : good ? 'up' : 'down';
      return `<tr><td>${t}</td><td class="r mu">${f(x)}</td><td class="r"><b>${f(y)}</b></td><td class="r ${cl}">${pc(v)}</td><td class="${cl}">${word(v, k)}</td></tr>`; }).join('')}</tbody></table></div>`;
  const notes = m.compare_notes ? `<ul class="notes">${m.compare_notes.map(n => `<li><b>${esc(n.t)}</b>${esc(n.x)}</li>`).join('')}</ul>` : '';
  return section('angka', `Dibanding ${prev.title.toLowerCase()}`, 'Angka per hari ikut ditampilkan karena jumlah hari kedua periode berbeda. Sumber: Meta Ads Manager.', table + notes);
}

function insights(m) {
  if (!m.insights) return '';
  return section('insight', 'Temuan utama', '', `<div class="rows">${m.insights.map(x => `<div><h3>${esc(x.t)}</h3><p>${esc(x.x)}</p></div>`).join('')}</div>`);
}

/* ---------- tren ---------- */
function trend(m) {
  if (!m.daily) return '';
  const d = m.daily;
  const ph = m.phases ? `<div class="phases">${m.phases.map(p => { const x = d.slice(p.from, p.to + 1); return `<div class="${p.hot ? 'hot' : ''}"><small>${esc(p.label)}</small><b>${num(x.reduce((a, y) => a + y.chats, 0) / x.length, 1)} chat per hari</b><small>${esc(p.note)}</small></div>`; }).join('')}</div>` : '';
  const tabs = [['chats', 'Chat'], ['spend', 'Biaya iklan'], ['cpc', 'Biaya per chat']];
  return section('tren', 'Tren harian', 'Pilih angka yang ingin dilihat, lalu arahkan kursor atau sentuh grafik untuk melihat angka per hari.',
    `<div><div class="tools"><div class="seg" id="tmetric" role="group" aria-label="Pilih angka grafik">${tabs.map(([k, l], i) => `<button type="button" data-m="${k}" aria-pressed="${!i}" class="${i ? '' : 'on'}">${l}</button>`).join('')}</div><span class="mu" id="tavg"></span></div>
     <div class="plot" id="plot" data-anim><svg id="tsvg" role="img" tabindex="0" aria-label="Grafik tren harian. Gunakan tombol panah kiri dan kanan untuk melihat angka per hari."></svg><div class="tip" id="tip" hidden></div></div></div>${ph}`);
}

function drawTrend(m) {
  const svg = $('#tsvg'); if (!svg || !m.daily) return;
  const d = m.daily, tip = $('#tip'), plot = $('#plot'), n = d.length, hot = i => (m.phases || []).some(q => q.hot && i >= q.from && i <= q.to);
  let metric = 'chats', cur = -1, geo = null;
  const val = x => metric === 'chats' ? x.chats : metric === 'spend' ? x.spend : (x.chats ? x.spend / x.chats : null);
  const fmt = v => v == null ? '–' : metric === 'chats' ? num(v, 1) + ' chat' : rp(v);
  const short = v => metric === 'chats' ? num(v) : (v >= 1e6 ? num(v / 1e6, 1) + ' jt' : num(v / 1e3) + ' rb');
  const draw = (play = false) => {
    const W = plot.clientWidth, H = Math.max(220, Math.min(300, W * 0.3)), L = 44, R = 4, T = 10, B = 28;
    if (!W) return;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('width', W); svg.setAttribute('height', H);
    const vs = d.map(val), ok = vs.filter(v => v != null), top = Math.max(...ok), mx = top * 1.1, bw = (W - L - R) / n;
    const y = v => T + (H - T - B) * (1 - v / mx), x = i => L + i * bw;
    geo = {x, bw, W};
    const avg = ok.reduce((a, b) => a + b, 0) / ok.length;
    const grid = [0, .5, 1].map(f => `<line x1="${L}" x2="${W - R}" y1="${y(top * f)}" y2="${y(top * f)}" class="${f ? 'gl' : 'base'}"/><text x="${L - 8}" y="${y(top * f) + 4}" class="yl">${short(top * f)}</text>`).join('');
    const bars = d.map((p, i) => vs[i] == null ? '' : `<rect data-i="${i}" style="--d:${i * 16}ms" x="${x(i) + bw * .2}" y="${y(vs[i])}" width="${bw * .6}" height="${H - B - y(vs[i])}" class="bar${hot(i) ? ' hot' : ''}"/>`).join('');
    const ticks = [0, Math.round(n / 3), Math.round(n * 2 / 3), n - 1].map(i => `<text x="${x(i) + bw / 2}" y="${H - 8}" class="xl">${esc(day(d[i].date))}</text>`).join('');
    svg.innerHTML = `<rect id="hov" class="hov" width="${bw}" y="${T}" height="${H - T - B}" visibility="hidden"/>` + grid + bars + `<line x1="${L}" x2="${W - R}" y1="${y(avg)}" y2="${y(avg)}" class="avg"/>` + ticks;
    $('#tavg').textContent = metric === 'cpc' ? `Garis putus-putus: rata-rata harian ${rp(avg)} per chat` : `Garis putus-putus: rata-rata ${fmt(avg)} per hari`;
    if (play && motion) { svg.classList.remove('play'); void svg.getBBox?.(); svg.classList.add('play'); clearTimeout(draw.t); draw.t = setTimeout(() => svg.classList.remove('play'), 1400); }
    if (cur >= 0) pick(cur);
  };
  const pick = i => {
    if (!geo) return; cur = i;
    const p = d[i], h = $('#hov'); h.setAttribute('x', geo.x(i)); h.setAttribute('visibility', 'visible');
    svg.querySelectorAll('.bar.hl').forEach(b => b.classList.remove('hl')); svg.querySelector(`.bar[data-i="${i}"]`)?.classList.add('hl');
    tip.hidden = false; tip.innerHTML = `<b>${esc(day(p.date, {weekday: 'long', day: 'numeric', month: 'short'}))}</b><span>${num(p.chats)} chat</span><span>${rp(p.spend)} biaya iklan</span><span>${p.chats ? rp(p.spend / p.chats) : '–'} per chat</span>`;
    const x0 = geo.x(i), tx = x0 + geo.bw + 10 + tip.offsetWidth > geo.W ? x0 - tip.offsetWidth - 10 : x0 + geo.bw + 10;
    tip.style.transform = `translate(${Math.max(0, tx)}px,6px)`;
  };
  const clear = () => { cur = -1; tip.hidden = true; $('#hov')?.setAttribute('visibility', 'hidden'); svg.querySelectorAll('.bar.hl').forEach(b => b.classList.remove('hl')); };
  const at = e => { const r = svg.getBoundingClientRect(); pick(Math.max(0, Math.min(n - 1, Math.floor((e.clientX - r.left - 44) / geo.bw)))); };
  svg.onpointermove = at; svg.onpointerdown = at; svg.onpointerleave = e => { if (e.pointerType === 'mouse') clear(); };
  svg.onkeydown = e => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); pick(cur < 0 ? (e.key === 'ArrowRight' ? 0 : n - 1) : Math.max(0, Math.min(n - 1, cur + (e.key === 'ArrowRight' ? 1 : -1)))); } else if (e.key === 'Escape') clear(); };
  svg.onblur = clear;
  $('#tmetric').onclick = e => { const b = e.target.closest('button'); if (!b || b.classList.contains('on')) return; metric = b.dataset.m; $('#tmetric').querySelectorAll('button').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); draw(true); };
  plot.addEventListener('reveal', () => draw(true));
  let rw = 0; new ResizeObserver(() => { if (plot.clientWidth !== rw) { rw = plot.clientWidth; draw(); } }).observe(plot);
}

/* ---------- kampanye dan iklan ---------- */
function campaigns(m) {
  const tot = m.meta.spend, tc = m.meta.chats, avg = tot / tc, hasB = m.campaigns.some(c => c.budget), hasRole = m.campaigns.some(c => c.role);
  return section('kampanye', 'Kampanye', `Biaya per chat dibandingkan rata-rata bulan ini, ${rp(avg)}.`,
    `<div class="tw"><table class="stack"><thead><tr><th>Kampanye</th><th>Status</th><th class="r">Biaya</th><th class="r">Porsi biaya</th><th class="r">Chat</th><th class="r">Biaya per chat</th>${hasB ? '<th class="r">Anggaran harian</th>' : ''}</tr></thead>
    <tbody>${m.campaigns.map(c => `<tr><td><b class="nm">${esc(c.name)}</b>${hasRole && c.role ? `<small class="role">${esc(c.role)}</small>` : ''}</td><td>${st(c.status)}</td><td class="r">${rp(c.spend)}</td><td class="r mu">${num(c.spend / tot * 100)}%</td><td class="r">${num(c.chats)}</td><td class="r ${c.chats ? (c.spend / c.chats <= avg ? 'up' : 'down') : 'mu'}">${c.chats ? rp(c.spend / c.chats) : '–'}</td>${hasB ? `<td class="r">${c.budget ? rp(c.budget) : '–'}</td>` : ''}</tr>`).join('')}</tbody></table></div>`);
}

function topAds(m) {
  return section('top', 'Iklan teratas', 'Delapan iklan teratas. Urutan termurah hanya menghitung iklan dengan minimal 5 chat.',
    `<div><div class="tools"><div class="seg" id="topsort" role="group" aria-label="Urutkan iklan teratas"><button type="button" data-s="chats" class="on" aria-pressed="true">Chat terbanyak</button><button type="button" data-s="cheap" aria-pressed="false">Termurah per chat</button></div>
     <div class="lg"><span class="good">Lebih murah dari rata-rata ${rp(m.meta.spend / m.meta.chats)}</span><span>Di atas rata-rata</span></div></div><div id="toplist" data-anim></div><p class="hint">Klik nama iklan untuk melihat detailnya di tabel Semua iklan.</p></div>`);
}

function drawTop(m) {
  const avg = m.meta.spend / m.meta.chats, box = $('#toplist'); if (!box) return;
  const render = mode => {
    const l = mode === 'chats' ? [...m.ads].sort((a, b) => b.chats - a.chats) : m.ads.filter(a => a.chats >= 5).sort((a, b) => a.spend / a.chats - b.spend / b.chats);
    const top = l.slice(0, 8), mx = mode === 'chats' ? top[0].chats : Math.max(...top.map(a => a.spend / a.chats));
    box.innerHTML = top.map((a, i) => { const c = a.spend / a.chats, w = mode === 'chats' ? a.chats / mx : c / mx;
      return `<button type="button" class="br" data-name="${esc(a.name)}" style="--i:${i}"><span class="bn">${esc(a.name)}</span><span class="tr"><i class="${c <= avg ? 'good' : ''}" style="--w:${(w * 100).toFixed(1)}%"></i></span><span class="bv"><b>${mode === 'chats' ? num(a.chats) + ' chat' : rp(c)}</b><small>${mode === 'chats' ? rp(c) + ' per chat' : num(a.chats) + ' chat'}</small></span></button>`; }).join('');
  };
  render('chats');
  $('#topsort').onclick = e => { const b = e.target.closest('button'); if (!b || b.classList.contains('on')) return; $('#topsort').querySelectorAll('button').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); render(b.dataset.s); if (motion) { box.classList.add('z'); void box.offsetWidth; box.classList.remove('z'); } };
  box.onclick = e => { const b = e.target.closest('.br'); if (!b) return; focusAd(b.dataset.name); };
}

function focusAd(name) {
  const q = $('#q'); if (!q) return;
  $('#tabs button')?.click();
  q.value = name; q.dispatchEvent(new Event('input'));
  document.getElementById('iklan').scrollIntoView({behavior: smooth()});
  const row = [...$('#tb tbody').rows].find(r => !r.hidden);
  if (row) { row.classList.remove('flash'); void row.offsetWidth; row.classList.add('flash'); }
}

function adsTable(m) {
  const statuses = [...new Set(m.ads.map(a => a.status))];
  const camps = [...new Set(m.ads.map(a => a.campaign).filter(Boolean))];
  const tabs = [['all', `Semua ${m.ads.length}`], ...statuses.map(s => ['s:' + s, `${s} ${m.ads.filter(a => a.status === s).length}`]), ...(camps.length > 1 ? camps.map(c => ['c:' + c, `${c} ${m.ads.filter(a => a.campaign === c).length}`]) : [])];
  const hasCamp = camps.length > 0, hasClicks = m.ads.some(a => a.link_clicks != null), hasRun = m.ads.some(a => a.first);
  return section('iklan', 'Semua iklan', `Semua iklan yang berbelanja. Klik judul kolom untuk mengurutkan. Angka hijau berarti biaya per chat lebih murah dari rata-rata ${rp(m.meta.spend / m.meta.chats)}.`,
    `<div class="full"><div class="tools"><div class="seg" id="tabs">${tabs.map(([k, l], i) => `<button type="button" data-f="${esc(k)}" class="${i ? '' : 'on'}">${esc(l)}</button>`).join('')}</div><input class="search" id="q" type="search" placeholder="Cari nama iklan" aria-label="Cari nama iklan"></div>
     <div class="tw"><table id="tb"><thead><tr><th>#</th><th>Iklan</th>${hasCamp ? '<th>Kampanye</th>' : ''}<th>Status</th><th class="r">Biaya</th><th class="r">Porsi</th><th class="r">Chat</th><th class="r">Biaya/chat</th><th class="r">Vs rata-rata</th><th class="r">Tayangan</th><th class="r">${hasClicks ? 'Klik link' : 'Jangkauan'}</th>${hasRun ? '<th>Tayang</th>' : ''}</tr></thead><tbody></tbody><tfoot></tfoot></table></div></div>`);
}

function fillAds(m) {
  const ads = [...m.ads].sort((a, b) => b.spend - a.spend), tot = ads.reduce((a, r) => a + r.spend, 0), avg = m.meta.spend / m.meta.chats;
  const hasCamp = ads.some(a => a.campaign), hasClicks = ads.some(a => a.link_clicks != null), hasRun = ads.some(a => a.first);
  const tb = $('#tb tbody'), chats = ads.reduce((a, r) => a + r.chats, 0);
  tb.innerHTML = ads.map((a, i) => { const c = a.chats ? a.spend / a.chats : 0, dv = a.chats ? ch(avg, c) : null;
    return `<tr data-s="${esc(a.status)}" data-c="${esc(a.campaign || '')}" data-n="${esc(a.name.toLowerCase())}" data-spend="${a.spend}" data-chats="${a.chats}" data-cpc="${a.chats ? c : 1e12}" data-impr="${a.impressions}" data-clk="${hasClicks ? a.link_clicks : a.reach}" data-dv="${dv ?? 1e12}"><td class="mu">${i + 1}</td><td class="nm">${esc(a.name)}</td>${hasCamp ? `<td class="mu">${esc(a.campaign)}</td>` : ''}<td>${st(a.status)}</td><td class="r">${rp(a.spend)}</td><td class="r mu">${num(a.spend / tot * 100, 1)}%</td><td class="r"><b>${a.chats}</b></td><td class="r">${a.chats ? rp(c) : '–'}</td><td class="r ${a.chats ? (dv <= 0 ? 'up' : 'down') : 'mu'}">${a.chats ? pc(dv) : 'belum ada chat'}</td><td class="r">${num(a.impressions)}</td><td class="r">${num(hasClicks ? a.link_clicks : a.reach)}</td>${hasRun ? `<td class="mu nw">${esc(shortSpan(a.first, a.last))}</td>` : ''}</tr>`; }).join('');
  const foot = all => { const rs = [...tb.rows].filter(r => !r.hidden), S = k => rs.reduce((t, r) => t + +r.dataset[k], 0), sp = S('spend'), c = S('chats');
    $('#tb tfoot').innerHTML = rs.length ? `<tr><td></td><td>${all ? 'Total' : `Total ${rs.length} iklan yang tampil`}</td>${hasCamp ? '<td></td>' : ''}<td></td><td class="r">${rp(sp)}</td><td class="r">${num(sp / tot * 100, 1)}%</td><td class="r">${c}</td><td class="r">${c ? rp(sp / c) : '–'}</td><td></td><td class="r">${num(S('impr'))}</td><td class="r">${num(S('clk'))}</td>${hasRun ? '<td></td>' : ''}</tr>` : `<tr><td></td><td colspan="${hasCamp ? 10 : 9}" class="mu">Tidak ada iklan yang cocok. Hapus kata pencarian atau pilih Semua.</td></tr>`; };
  foot(true);
  let f = 'all';
  const apply = () => { const q = $('#q').value.trim().toLowerCase();
    tb.querySelectorAll('tr').forEach(r => { const okF = f === 'all' || (f.startsWith('s:') ? r.dataset.s === f.slice(2) : r.dataset.c === f.slice(2)); r.hidden = !(okF && (!q || r.dataset.n.includes(q))); }); foot(f === 'all' && !q); };
  $('#tabs').onclick = e => { const b = e.target.closest('button'); if (!b) return; f = b.dataset.f; $('#tabs').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); apply(); };
  $('#q').oninput = apply;
  const keys = {Biaya: 'spend', Chat: 'chats', 'Biaya/chat': 'cpc', 'Vs rata-rata': 'dv', Tayangan: 'impr'};
  let sk = 'spend', dir = -1;
  const ths = [...$('#tb thead').querySelectorAll('th')];
  ths.forEach(th => { const k = keys[th.textContent]; if (!k) return; th.classList.add('sortable'); th.tabIndex = 0; th.setAttribute('aria-sort', k === sk ? 'descending' : 'none');
    const go = () => { dir = sk === k ? -dir : (k === 'cpc' || k === 'dv' ? 1 : -1); sk = k; [...tb.rows].sort((a, b) => (a.dataset[k] - b.dataset[k]) * dir).forEach((r, i) => { r.cells[0].textContent = i + 1; tb.appendChild(r); });
      ths.forEach(x => keys[x.textContent] && x.setAttribute('aria-sort', x === th ? (dir < 0 ? 'descending' : 'ascending') : 'none')); };
    th.onclick = go; th.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } }; });
}

/* ---------- tindak lanjut, top up, rencana ---------- */
function followups(m) {
  if (!m.followups) return '';
  return section('tindak', 'Tindak lanjut bulan lalu', 'Rekomendasi di laporan sebelumnya, apa yang dijalankan, dan hasilnya.',
    `<div class="tw"><table class="stack"><thead><tr><th>Rekomendasi</th><th>Status</th><th>Hasilnya</th></tr></thead><tbody>${m.followups.map(f => `<tr><td><b class="nm">${esc(f.t)}</b></td><td>${st(f.s, f.k)}</td><td class="tx">${esc(f.x)}</td></tr>`).join('')}</tbody></table></div>`);
}

function topup(m) {
  const t = m.topup; if (!t) return '';
  const parts = [['Belanja iklan', t.spend, 'a'], ['Estimasi PPN 11%', t.tax, 'b'], ['Estimasi sisa saldo', t.balance, 'c']];
  return section('topup', 'Rekonsiliasi top up', `Ke mana saja dana top up ${rp(t.amount)}.`,
    `<div><div class="rb" data-anim>${parts.map(([, v, c]) => `<i class="${c}" style="flex:${v}"></i>`).join('')}</div>
     <div class="tw"><table class="stack"><tbody>${parts.map(([l, v, c]) => `<tr><td><span class="key ${c}"></span>${l}</td><td class="r">${rp(v)}</td><td class="r mu">${num(v / t.amount * 100, 1)}%</td></tr>`).join('')}</tbody><tfoot><tr><td>Top up</td><td class="r">${rp(t.amount)}</td><td class="r">100%</td></tr></tfoot></table></div></div>
     <ul class="fnl">${t.notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul>`);
}

function recs(m) {
  let h = section('rekomendasi', 'Rencana bulan berikutnya', 'Diurutkan dari yang paling berpengaruh.', `<ol class="rec">${m.recommendations.map(r => `<li>${esc(r)}</li>`).join('')}</ol>`);
  if (m.watch) h += section('awasi', 'Yang kami awasi', '', `<div class="rows">${m.watch.map(w => `<div><h3>${esc(w.t)}</h3><p>${esc(w.x)}</p></div>`).join('')}</div>`);
  return h;
}

/* ---------- gerak ---------- */
function reveal() {
  seen?.disconnect();
  const run = el => { el.classList.add('in'); el.querySelectorAll('.fig b,.roas b,.mrow b,.steps b').forEach((b, i) => setTimeout(() => countUp(b), i * 80)); el.dispatchEvent(new Event('reveal')); };
  if (!motion) { document.querySelectorAll('[data-anim]').forEach(el => el.classList.add('in')); return; }
  seen = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { seen.unobserve(e.target); run(e.target); } }), {threshold: .2, rootMargin: '0px 0px -8% 0px'});
  document.querySelectorAll('[data-anim]').forEach(el => seen.observe(el));
}

function linkTimeline() {
  const bar = $('.tlbar'), segs = $('.segs'); if (!bar || !segs) return;
  const set = i => { [bar, segs].forEach(p => { p.classList.toggle('dim', i != null); p.querySelectorAll('[data-i]').forEach(x => x.classList.toggle('hl', x.dataset.i === i)); }); };
  [bar, segs].forEach(p => { p.addEventListener('pointerover', e => { const t = e.target.closest('[data-i]'); if (t) set(t.dataset.i); }); p.addEventListener('pointerleave', () => set(null)); });
}

function measure() { tops = [...document.querySelectorAll('main .sec')].map(x => [x.id, x.getBoundingClientRect().top + scrollY]); }
let ticking = false, active = '';
function onScroll() {
  ticking = false;
  const y = scrollY, max = document.documentElement.scrollHeight - innerHeight;
  $('.prog i').style.transform = `scaleX(${max > 0 ? Math.min(1, y / max) : 0})`;
  let idx = -1; tops.forEach(([, t], i) => { if (t - 140 <= y) idx = i; });
  if (y >= max - 2 && tops.length) idx = tops.length - 1;
  const nav = $('#sec'); let a = null;
  for (let i = idx; i >= 0 && !a; i--) a = nav.querySelector(`a[data-sec="${tops[i][0]}"]`);
  const id = a ? a.dataset.sec : '';
  if (id === active) return; active = id;
  nav.querySelectorAll('a').forEach(x => x.classList.toggle('on', x === a));
  const ind = nav.querySelector('.ind'); if (!ind) return;
  if (!a) { ind.style.opacity = 0; return; }
  ind.style.opacity = 1; ind.style.width = a.offsetWidth + 'px'; ind.style.transform = `translateX(${a.offsetLeft}px)`;
  if (nav.scrollWidth > nav.clientWidth) nav.scrollTo({left: a.offsetLeft - nav.clientWidth / 2 + a.offsetWidth / 2, behavior: smooth()});
}
addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, {passive: true});
new ResizeObserver(() => { measure(); active = '_'; onScroll(); }).observe(document.body);

/* ---------- halaman ---------- */
const NAV = [['ringkasan', 'Ringkasan'], ['cakupan', 'Pelacakan'], ['pasien', 'Pasien dan omzet'], ['angka', 'Vs bulan lalu'], ['insight', 'Temuan'], ['tren', 'Tren harian'], ['kampanye', 'Kampanye'], ['top', 'Iklan teratas'], ['iklan', 'Semua iklan'], ['tindak', 'Tindak lanjut'], ['topup', 'Top up'], ['rekomendasi', 'Rencana']];

async function show(id) {
  const i = list.findIndex(x => x.id === id), cur = i < 0 ? 0 : i, meta = list[cur];
  $('#month').value = meta.id;
  try {
    const [m, prev] = await Promise.all([load(meta.id), list[cur + 1] ? load(list[cur + 1].id).catch(() => null) : null]);
    const app = $('#app'); app.classList.remove('swap'); void app.offsetWidth; if (motion && show.done) app.classList.add('swap'); show.done = true;
    app.innerHTML = hero(m, prev) + owner(m) + tracking(m) + compare(m, prev) + insights(m) + trend(m) + campaigns(m) + topAds(m) + adsTable(m) + followups(m) + topup(m) + recs(m);
    fillAds(m); drawTrend(m); drawTop(m);
    $('#notes').textContent = m.notes || '';
    $('#sec').innerHTML = NAV.filter(([k]) => document.getElementById(k)).map(([k, l]) => `<a href="#${k}" data-sec="${k}">${l}</a>`).join('');
    $('#sec').insertAdjacentHTML('beforeend', '<span class="ind" aria-hidden="true"></span>');
    linkTimeline(); measure(); onScroll(); reveal();
    document.title = `${m.title}, Laporan Meta Ads ${list.client || 'Za Wellness Clinic'}`;
  } catch (e) {
    $('#app').innerHTML = `<p class="loading">Laporan ${esc(meta.label)} belum bisa dimuat. Muat ulang halaman, atau pilih periode lain.</p>`;
  }
}

document.addEventListener('click', e => { const a = e.target.closest('a[data-sec]'); if (!a) return; e.preventDefault(); document.getElementById(a.dataset.sec)?.scrollIntoView({behavior: smooth()}); });
$('#month').addEventListener('change', e => { history.replaceState(null, '', '#' + e.target.value); scrollTo({top: 0, behavior: 'instant'}); show(e.target.value); });
addEventListener('hashchange', () => { const h = location.hash.slice(1); if (list.some(x => x.id === h)) show(h); });

fetch('data/months.json', {cache: 'no-cache'}).then(r => r.json()).then(d => {
  list = d.months; list.client = d.client;
  $('#client').textContent = d.client;
  $('#month').innerHTML = list.map(x => `<option value="${esc(x.id)}">${esc(x.label)}</option>`).join('');
  const h = location.hash.slice(1);
  show(list.some(x => x.id === h) ? h : list[0].id);
}).catch(() => { $('#app').innerHTML = '<p class="loading">Daftar laporan belum bisa dimuat. Muat ulang halaman.</p>'; });

const label = () => { for (const c of document.querySelectorAll('table.stack td:not([data-l])')) { let i = 0, p = c; while (p = p.previousElementSibling) i += p.colSpan; const h = c.closest('table').tHead?.rows[0]?.cells[i]; c.dataset.l = h ? h.childNodes[0]?.textContent || '' : ''; } };
new MutationObserver(label).observe(document.body, {childList: true, subtree: true});
}
