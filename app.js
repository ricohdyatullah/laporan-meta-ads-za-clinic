/* Dashboard laporan bulanan Meta Ads.
   Setiap bulan = satu file data/<id>.json, didaftarkan di data/months.json (terbaru di atas).
   Lihat README.md untuk format data. */
{
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rp = n => 'Rp' + Math.round(n).toLocaleString('id-ID');
const jt = n => 'Rp' + (n / 1e6).toLocaleString('id-ID', {minimumFractionDigits: 2, maximumFractionDigits: 2}) + '\u00a0jt';
const num = (n, d = 0) => Number(n).toLocaleString('id-ID', {maximumFractionDigits: d});
const pc = n => (n > 0 ? '+' : '') + num(n, 1) + '%';
const ch = (a, b) => (b - a) / a * 100;
const day = (s, opt = {day: 'numeric', month: 'short'}) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString('id-ID', opt); };
const span = p => `${day(p.start)} – ${day(p.end, {day: 'numeric', month: 'short', year: 'numeric'})}`;
const diffDays = (a, b) => Math.round((new Date(b) - new Date(a)) / 864e5) + 1;
const chipFor = s => /aktif/i.test(s) && !/non/i.test(s) ? 'c-ok' : /tolak/i.test(s) ? 'c-bad' : /tidak tayang/i.test(s) ? 'c-warn' : 'c-off';

let list = [], cache = {}, spy = null;
const load = async id => cache[id] ??= fetch(`data/${id}.json`, {cache: 'no-cache'}).then(r => { if (!r.ok) throw new Error(id); return r.json(); });

const section = (id, title, sub, body) =>
  `<section id="${id}"><div class="st"><div><h2>${esc(title)}</h2>${sub ? `<p>${esc(sub)}</p>` : ''}</div></div>${body}</section>`;

function spark(vals, cls) {
  if (!vals || vals.length < 2) return '';
  const w = 120, h = 32, mx = Math.max(...vals), mn = Math.min(...vals), r = mx - mn || 1;
  const pts = vals.map((v, i) => `${(i / (vals.length - 1) * w).toFixed(1)},${(h - 3 - (v - mn) / r * (h - 6)).toFixed(1)}`).join(' ');
  return `<svg class="spark ${cls || ''}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true"><polyline points="${pts}"/></svg>`;
}

function hero(m, prev) {
  const t = m.tracking, f = t?.funnel, c = m.meta, a = prev?.meta, dd = m.daily;
  const d = (x, y, upGood) => { if (x == null) return '<span class="d mu">bulan pertama</span>'; const v = ch(x, y), g = (v > 0) === upGood; return `<span class="d ${g ? 'gd' : 'pk'}">${pc(v)} <span class="mu">vs bulan lalu</span></span>`; };
  const sp = dd ? { spend: dd.map(x => x.spend), chats: dd.map(x => x.chats), cpc: dd.map(x => x.chats ? x.spend / x.chats : 0) } : {};
  const win = f ? span({start: t.window.from, end: t.window.to}) : '';
  const k = (label, val, sub, cls = '', sk = '', to = '') => `<a class="kc ${cls}" href="#${to || 'angka'}" data-sec="${to || 'angka'}"><span class="k">${label}</span><b>${val}</b>${sub}${sk}</a>`;
  const cards = f ? [
    k('Pasien membayar', f.patients, `<span class="d mu">${rp(f.spend / f.patients)} biaya iklan per pasien</span>`, '', '', 'pasien'),
    k('Omzet', jt(f.revenue), `<span class="d">tercatat di ZA Tracker, ${esc(win)}</span>`, 'fill', '', 'pasien'),
    k('ROAS', num(f.revenue / f.spend, 1) + 'x', `<span class="d mu">omzet dibagi biaya iklan, ${esc(win)}</span>`, '', '', 'pasien'),
    k('Biaya iklan', jt(c.spend), d(a?.spend, c.spend, false), '', spark(sp.spend), 'kampanye'),
    k('Chat WhatsApp', num(c.chats), d(a?.chats, c.chats, true), '', spark(sp.chats, 'hi'), 'tren'),
    k('Biaya per chat', rp(c.spend / c.chats), d(a && a.spend / a.chats, c.spend / c.chats, false), '', spark(sp.cpc), 'iklan')
  ] : [
    k('Chat WhatsApp', num(c.chats), `<span class="d mu">${num(c.chats / m.period.days, 1)} chat per hari</span>`, 'fill'),
    k('Biaya per chat', rp(c.spend / c.chats), d(a && a.spend / a.chats, c.spend / c.chats, false)),
    k('Biaya iklan', jt(c.spend), d(a?.spend, c.spend, false)),
    k('Tayangan', num(c.impressions), d(a?.impressions, c.impressions, true)),
    k('Biaya per 1.000 tayangan', rp(c.spend / c.impressions * 1000), d(a && a.spend / a.impressions, c.spend / c.impressions, false)),
    k('Kampanye aktif', m.campaigns.filter(x => /aktif/i.test(x.status) && !/non/i.test(x.status)).length + ' dari ' + m.campaigns.length, '<span class="d mu">di akhir periode</span>')
  ];
  let money = '';
  if (f) { const mx = Math.max(f.spend, f.revenue);
    money = `<div class="card money"><h3>Omzet dibanding biaya iklan</h3><p class="mu" style="margin:2px 0 6px;font-size:14px">${esc(win)}</p>
      <div class="lab"><span>Biaya iklan</span><b>${jt(f.spend)}</b></div><div class="track"><i class="cost" style="width:${f.spend / mx * 100}%"></i></div>
      <div class="lab"><span>Omzet dari pasien iklan</span><b>${jt(f.revenue)}</b></div><div class="track"><i class="rev" style="width:${f.revenue / mx * 100}%"></i></div>
      <p class="fn">Setiap Rp1 biaya iklan kembali menjadi Rp${num(f.revenue / f.spend, 1)} omzet.</p></div>`; }
  return `<div class="phead"><h1>${esc(m.title)}: ${esc(span(m.period))}</h1><p class="mu">${m.period.days} hari. Objektif: ${esc(m.objective)}.</p></div>
    <div class="kpis">${cards.join('')}</div>
    <div class="two${f ? '' : ' one'}"><div class="card find"><span class="k">Temuan bulan ini</span><h2>${esc(m.headline)}</h2><p>${esc(m.lead)}</p></div>${money}</div>`;
}

function owner(m) {
  return section('ringkasan', 'Ringkasan untuk owner', 'Pertanyaan utama bulan ini, dijawab singkat.',
    `<div class="g g3 own">${m.owner.map(o => `<div class="card${o.hot ? ' hot' : ''}"><div class="q">${esc(o.q)}</div><div class="a">${esc(o.a)}</div><p>${esc(o.p)}</p></div>`).join('')}</div>`);
}

function kpis(m, prev) {
  const a = prev?.meta, b = m.meta, pd = prev?.period.days, bd = m.period.days;
  const items = [
    ['Biaya iklan', jt(b.spend), a && ch(a.spend, b.spend), false],
    ['Chat WhatsApp', num(b.chats), a && ch(a.chats, b.chats), true],
    ['Biaya per chat', rp(b.spend / b.chats), a && ch(a.spend / a.chats, b.spend / b.chats), false],
    ['Tayangan', num(b.impressions), a && ch(a.impressions, b.impressions), true],
    ['Biaya per 1.000 tayangan', rp(b.spend / b.impressions * 1000), a && ch(a.spend / a.impressions, b.spend / b.impressions), false]
  ];
  const cards = `<div class="kpi">${items.map(([k, v, c, upGood]) => {
    const good = c == null ? null : (c > 0) === upGood;
    return `<div class="card"><small>${k}</small><b>${v}</b>${c == null ? '<span class="d mu">bulan pertama</span>' : `<span class="d ${good ? 'gd' : 'pk'}">${pc(c)} vs ${esc(prev.title.toLowerCase())}</span>`}</div>`;
  }).join('')}</div>`;
  if (!a) return '';
  const rows = [['Biaya per hari', a.spend / pd, b.spend / bd, rp], ['Chat per hari', a.chats / pd, b.chats / bd, n => num(n, 1)], ['Tayangan', a.impressions, b.impressions, n => num(n / 1000) + ' rb'], ['Biaya per chat', a.spend / a.chats, b.spend / b.chats, rp]];
  const vs = `<div class="card"><p class="mu" style="margin:0 0 12px;font-size:14px">Dihitung per hari agar adil (${pd} vs ${bd} hari)</p>${rows.map(([t, x, y, f]) => { const mx = Math.max(x, y);
    return `<div class="vrow"><div class="t"><span>${t}</span><span class="mu">${pc(ch(x, y))}</span></div><div class="vb"><span class="mu">${esc(prev.title.replace('Bulan ke-', 'Bulan '))}</span><div class="tr"><i style="width:${x / mx * 100}%;background:var(--bar)"></i></div><span class="v">${f(x)}</span></div><div class="vb"><span class="mu">${esc(m.title.replace('Bulan ke-', 'Bulan '))}</span><div class="tr"><i style="width:${y / mx * 100}%;background:var(--pu)"></i></div><span class="v">${f(y)}</span></div></div>`; }).join('')}</div>`;
  const why = m.compare_notes ? `<div class="card"><ul class="why">${m.compare_notes.map(n => `<li><b>${esc(n.t)}</b>${esc(n.x)}</li>`).join('')}</ul></div>` : '';
  return section('angka', `Perbandingan dengan ${prev.title.toLowerCase()}`, `${prev.title}: ${span(prev.period)} (${pd} hari). ${m.title}: ${span(m.period)} (${bd} hari). Sumber: Meta Ads Manager.`, `<div class="g g2">${vs}${why}</div>`);
}

function tracking(m) {
  const t = m.tracking; if (!t) return '';
  const segs = t.segments.map(s => ({...s, n: diffDays(s.from, s.to)}));
  const bar = `<div class="card"><div class="tl" role="img" aria-label="Linimasa periode laporan">${segs.map(s => `<div class="${s.hot ? 'hot' : ''}" style="flex:${s.n}">${s.n > 3 ? esc(s.label) : ''}</div>`).join('')}</div><div class="tk">${segs.map(s => `<span style="flex:${s.n}">${s.n > 3 ? day(s.from) : ''}</span>`).join('')}</div></div>`;
  const cards = `<div class="g g3 seg" style="margin-top:14px">${segs.map(s => `<div class="card${s.hot ? ' hot' : ''}"><h3>${esc(day(s.from))}${s.from !== s.to ? ' – ' + esc(day(s.to)) : ''}, ${s.n} hari</h3><p>${esc(s.text)}</p></div>`).join('')}</div>`;
  const f = t.funnel;
  const flow = `<div class="flow"><div class="card"><b>${num(f.meta_chats)}</b><small>chat dari iklan (Meta) di periode terlacak</small></div><div class="card"><b>${f.coverage}%</b><small>chat tercatat admin sejak tracker aktif ${esc(day(t.tracker_start))}</small></div><div class="card"><b>${f.patients}</b><small>pasien membayar, ${rp(f.spend / f.patients)} biaya iklan per pasien</small></div><div class="card hot"><b>${jt(f.revenue)}</b><small>omzet, ROAS ${num(f.revenue / f.spend, 1)}x</small></div></div>`;
  const c = t.codes, sum = i => c.reduce((a, r) => a + r[i], 0), ro = (o, s) => num(o / s, 1) + 'x';
  const table = `<div class="card tw"><table class="stack"><thead><tr><th>Iklan</th><th class="r">Biaya iklan</th><th class="r">Chat (Meta)</th><th class="r">Dicatat admin</th><th class="r">Pasien</th><th class="r">Omzet</th><th class="r">ROAS</th></tr></thead><tbody>${c.map(([k, n, s, mc, cc, p, o]) => `<tr class="${p ? 'win' : ''}"><td><span class="code">${esc(k)}</span>${esc(n)}</td><td class="r">${rp(s)}</td><td class="r">${mc}</td><td class="r">${cc}</td><td class="r">${p ? `<b class="gd">${p}</b>` : '–'}</td><td class="r">${o ? rp(o) : '–'}</td><td class="r">${o ? ro(o, s) : '–'}</td></tr>`).join('')}</tbody><tfoot><tr><td>Total ${esc(day(t.window.from))} – ${esc(day(t.window.to))}</td><td class="r">${rp(sum(2))}</td><td class="r">${sum(3)}</td><td class="r">${sum(4)}</td><td class="r">${sum(5)}</td><td class="r">${rp(sum(6))}</td><td class="r">${ro(sum(6), sum(2))}</td></tr></tfoot></table><p class="fn">Kode iklan ikut terkirim di pesan WhatsApp pertama calon pasien. Garis hijau = sudah ada pasien yang membayar.</p></div>`;
  const note = `<div class="card note"><small class="mu">Cara membaca angka ini</small><b class="big">ROAS ${num(f.revenue / f.spend, 1)}x minimal</b><p>${esc(t.note)}</p></div>`;
  return section('cakupan', 'Sejak kapan closing bisa dihitung', 'Biaya dan chat dari Meta tersedia untuk seluruh periode. Closing dan omzet hanya bisa dihitung sejak tercatat di ZA Tracker.', bar + cards)
       + section('pasien', 'Pasien dan omzet dari iklan', `Hasil ${span({start: t.window.from, end: t.window.to})}, lalu rinciannya per kode iklan.`, flow + `<div class="cx">${table}${note}</div>`);
}

function insights(m) {
  if (!m.insights) return '';
  return section('insight', 'Insight utama', '', `<div class="g g2 ins">${m.insights.map((x, i) => `<div class="card"><div class="n">${i + 1}</div><div><h3>${esc(x.t)}</h3><p>${esc(x.x)}</p></div></div>`).join('')}</div>`);
}

function trend(m) {
  if (!m.daily) return '';
  const d = m.daily;
  const ph = m.phases ? `<div class="ph">${m.phases.map(p => { const x = d.slice(p.from, p.to + 1); return `<div class="${p.hot ? 'hot' : ''}"><small>${esc(p.label)}</small><b>${num(x.reduce((a, y) => a + y.chats, 0) / x.length, 1)} chat/hari</b><small>${esc(p.note)}</small></div>`; }).join('')}</div>` : '';
  const tabs = [['chats', 'Chat'], ['spend', 'Biaya iklan'], ['cpc', 'Biaya per chat']];
  return section('tren', 'Tren harian', 'Pilih metrik, lalu arahkan kursor atau sentuh grafik untuk melihat angka per hari.',
    `<div class="card chart"><div class="tools"><div class="tabs seg-tabs" id="tmetric" role="group" aria-label="Pilih metrik grafik">${tabs.map(([k, l], i) => `<button type="button" data-m="${k}" aria-pressed="${i ? 'false' : 'true'}" class="${i ? '' : 'on'}">${l}</button>`).join('')}</div><span class="mu" id="tavg"></span></div>
     <div class="plot" id="plot"><svg id="tsvg" role="img" aria-label="Grafik tren harian"></svg><div class="tip" id="tip" hidden></div></div>${ph}</div>`);
}

function drawTrend(m) {
  const svg = $('#tsvg'); if (!svg || !m.daily) return;
  const d = m.daily, tip = $('#tip'), plot = $('#plot');
  let metric = 'chats';
  const val = x => metric === 'chats' ? x.chats : metric === 'spend' ? x.spend : (x.chats ? x.spend / x.chats : null);
  const fmt = v => v == null ? '–' : metric === 'chats' ? num(v) + ' chat' : rp(v);
  const short = v => metric === 'chats' ? num(v) : (v >= 1e6 ? num(v / 1e6, 1) + ' jt' : num(v / 1e3) + ' rb');
  const draw = () => {
    const W = plot.clientWidth, H = Math.max(220, Math.min(320, W * 0.28)), L = 52, R = 12, T = 14, B = 30;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('width', W); svg.setAttribute('height', H);
    const vs = d.map(val), ok = vs.filter(v => v != null), mx = Math.max(...ok) * 1.12, n = d.length, bw = (W - L - R) / n;
    const y = v => T + (H - T - B) * (1 - v / mx), x = i => L + i * bw;
    const avg = ok.reduce((a, b) => a + b, 0) / ok.length;
    const grid = [0, .5, 1].map(f => `<line x1="${L}" x2="${W - R}" y1="${y(mx / 1.12 * f)}" y2="${y(mx / 1.12 * f)}" class="gl"/><text x="${L - 8}" y="${y(mx / 1.12 * f) + 4}" class="yl">${short(mx / 1.12 * f)}</text>`).join('');
    const bands = (m.phases || []).filter(p => p.hot).map(p => `<rect x="${x(p.from)}" y="${T}" width="${(p.to - p.from + 1) * bw}" height="${H - T - B}" class="band"/>`).join('');
    const bars = d.map((p, i) => vs[i] == null ? '' : `<rect x="${x(i) + bw * .18}" y="${y(vs[i])}" width="${bw * .64}" height="${H - B - y(vs[i])}" rx="2" class="bar${(m.phases || []).some(q => q.hot && i >= q.from && i <= q.to) ? ' hot' : ''}" data-i="${i}"/>`).join('');
    const ticks = [0, Math.round(n / 3), Math.round(n * 2 / 3), n - 1].map(i => `<text x="${x(i) + bw / 2}" y="${H - 8}" class="xl">${esc(day(d[i].date))}</text>`).join('');
    svg.innerHTML = bands + grid + `<line x1="${L}" x2="${W - R}" y1="${y(avg)}" y2="${y(avg)}" class="avg"/>` + bars + ticks + `<rect id="hov" class="hov" width="${bw}" y="${T}" height="${H - T - B}" visibility="hidden"/>`;
    $('#tavg').textContent = metric === 'cpc' ? `Garis putus-putus = rata-rata harian ${fmt(avg)} per chat` : `Garis putus-putus = rata-rata ${fmt(avg)} per hari`;
    svg.onpointermove = e => { const r = svg.getBoundingClientRect(), i = Math.max(0, Math.min(n - 1, Math.floor((e.clientX - r.left - L) / bw)));
      const p = d[i], h = $('#hov'); h.setAttribute('x', x(i)); h.setAttribute('visibility', 'visible');
      tip.hidden = false; tip.innerHTML = `<b>${esc(day(p.date, {weekday: 'short', day: 'numeric', month: 'short'}))}</b><span>${num(p.chats)} chat</span><span>${rp(p.spend)} biaya</span><span>${p.chats ? rp(p.spend / p.chats) : '–'} per chat</span>`;
      const tx = Math.min(x(i) + bw + 8, W - tip.offsetWidth - 4); tip.style.left = Math.max(4, tx) + 'px'; tip.style.top = '8px'; };
    svg.onpointerleave = () => { tip.hidden = true; $('#hov')?.setAttribute('visibility', 'hidden'); };
  };
  $('#tmetric').onclick = e => { const b = e.target.closest('button'); if (!b) return; metric = b.dataset.m; $('#tmetric').querySelectorAll('button').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); draw(); };
  new ResizeObserver(draw).observe(plot);
}

function campaigns(m) {
  const tot = m.meta.spend, tc = m.meta.chats;
  return section('kampanye', 'Kinerja per kampanye', '', `<div class="g g2">${m.campaigns.map(c => `<div class="card cc"><h3>${esc(c.name)} <span class="chip ${chipFor(c.status)}">${esc(c.status)}</span></h3>${c.role ? `<p class="role">${esc(c.role)}</p>` : ''}<div class="cg"><div><small>Biaya</small><b>${jt(c.spend)}</b></div><div><small>Chat</small><b>${num(c.chats)}</b></div><div><small>Biaya/chat</small><b class="${c.spend / c.chats <= tot / tc ? 'gd' : 'pk'}">${c.chats ? rp(c.spend / c.chats) : '–'}</b></div>${c.budget ? `<div><small>Anggaran harian</small><b>${rp(c.budget)}</b></div>` : ''}</div><div class="bt"><i style="width:${c.spend / tot * 100}%"></i></div><small class="mu">${num(c.spend / tot * 100)}% dari total biaya, ${num(c.chats / tc * 100)}% dari total chat</small></div>`).join('')}</div>`);
}

function topAds(m) {
  return section('top', 'Iklan teratas', 'Delapan iklan teratas. Ganti urutan untuk melihat iklan dengan chat terbanyak atau biaya per chat termurah (minimal 5 chat).',
    `<div class="card"><div class="tools"><div class="tabs seg-tabs" id="topsort" role="group" aria-label="Urutkan iklan teratas"><button type="button" data-s="chats" class="on" aria-pressed="true">Chat terbanyak</button><button type="button" data-s="cheap" aria-pressed="false">Termurah per chat</button></div></div><div id="toplist"></div><div class="lg"><span style="background:var(--gd)"></span>Lebih murah dari rata-rata (${rp(m.meta.spend / m.meta.chats)})<span style="background:var(--bad)"></span>Lebih mahal</div></div>`);
}

function drawTop(m) {
  const avg = m.meta.spend / m.meta.chats, box = $('#toplist'); if (!box) return;
  const render = mode => {
    const list = mode === 'chats' ? [...m.ads].sort((a, b) => b.chats - a.chats) : m.ads.filter(a => a.chats >= 5).sort((a, b) => a.spend / a.chats - b.spend / b.chats);
    const top = list.slice(0, 8), mx = mode === 'chats' ? top[0].chats : Math.max(...top.map(a => a.spend / a.chats));
    box.innerHTML = top.map(a => { const c = a.spend / a.chats, g = c <= avg, w = mode === 'chats' ? a.chats / mx : c / mx;
      return `<div class="br"><div class="bn">${esc(a.name)}</div><div class="tr"><i style="width:${w * 100}%;background:${g ? 'var(--gd)' : 'var(--bad)'}"></i></div><div class="bv"><b>${mode === 'chats' ? a.chats : rp(c)}</b><small>${mode === 'chats' ? rp(c) + ' per chat' : a.chats + ' chat'}</small></div></div>`; }).join('');
  };
  render('chats');
  $('#topsort').onclick = e => { const b = e.target.closest('button'); if (!b) return; $('#topsort').querySelectorAll('button').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); render(b.dataset.s); };
}

function followups(m) {
  if (!m.followups) return '';
  return section('tindak', 'Tindak lanjut rekomendasi bulan lalu', 'Apa yang sudah dijalankan dari rekomendasi laporan sebelumnya, dan hasilnya.', `<div class="g g2 fu">${m.followups.map(f => `<div class="card"><h3>${esc(f.t)}</h3><span class="chip c-${esc(f.k)}">${esc(f.s)}</span><p>${esc(f.x)}</p></div>`).join('')}</div>`);
}

function adsTable(m) {
  const statuses = [...new Set(m.ads.map(a => a.status))];
  const camps = [...new Set(m.ads.map(a => a.campaign).filter(Boolean))];
  const tabs = [['all', `Semua (${m.ads.length})`], ...statuses.map(s => ['s:' + s, `${s} (${m.ads.filter(a => a.status === s).length})`]), ...(camps.length > 1 ? camps.map(c => ['c:' + c, `${c} (${m.ads.filter(a => a.campaign === c).length})`]) : [])];
  const hasCamp = camps.length > 0, hasClicks = m.ads.some(a => a.link_clicks != null), hasRun = m.ads.some(a => a.first);
  return section('iklan', 'Detail semua iklan', `Seluruh iklan yang berbelanja, diurutkan dari biaya terbesar. Hijau = biaya per chat lebih murah dari rata-rata (${rp(m.meta.spend / m.meta.chats)}).`,
    `<div class="tools"><div class="tabs" id="tabs">${tabs.map(([k, l], i) => `<button type="button" data-f="${esc(k)}" class="${i ? '' : 'on'}">${esc(l)}</button>`).join('')}</div><input class="search" id="q" type="search" placeholder="Cari nama iklan" aria-label="Cari nama iklan"></div>
     <div class="card big-t"><table id="tb"><thead><tr><th>#</th><th>Iklan</th>${hasCamp ? '<th>Kampanye</th>' : ''}<th>Status</th><th>Biaya</th><th>Porsi</th><th>Chat</th><th>Biaya/chat</th><th>vs rata-rata</th><th>Tayangan</th>${hasClicks ? '<th>Klik link</th>' : '<th>Jangkauan</th>'}${hasRun ? '<th>Tayang</th>' : ''}</tr></thead><tbody></tbody><tfoot></tfoot></table></div>`);
}

function fillAds(m) {
  const ads = [...m.ads].sort((a, b) => b.spend - a.spend), tot = ads.reduce((a, r) => a + r.spend, 0), mx = ads[0].spend, avg = m.meta.spend / m.meta.chats;
  const hasCamp = ads.some(a => a.campaign), hasClicks = ads.some(a => a.link_clicks != null), hasRun = ads.some(a => a.first);
  const tb = $('#tb tbody');
  tb.innerHTML = ads.map((a, i) => { const c = a.chats ? a.spend / a.chats : 0, dv = a.chats ? ch(avg, c) : null;
    return `<tr data-s="${esc(a.status)}" data-c="${esc(a.campaign || '')}" data-n="${esc(a.name.toLowerCase())}" data-spend="${a.spend}" data-chats="${a.chats}" data-cpc="${a.chats ? a.spend / a.chats : 1e12}" data-impr="${a.impressions}"><td class="mu">${i + 1}</td><td class="nm">${esc(a.name)}</td>${hasCamp ? `<td>${esc(a.campaign)}</td>` : ''}<td><span class="chip ${chipFor(a.status)}">${esc(a.status)}</span></td><td>${rp(a.spend)}<div class="sb"><i style="width:${a.spend / mx * 100}%"></i></div></td><td class="mu">${num(a.spend / tot * 100, 1)}%</td><td><b>${a.chats}</b></td><td class="${a.chats ? (c <= avg ? 'gd' : 'pk') : 'mu'}">${a.chats ? rp(c) : '–'}</td><td>${a.chats ? `<span class="chip ${dv <= 0 ? 'c-ok' : 'c-bad'}">${pc(dv)}</span>` : '<span class="chip c-warn">Tanpa chat</span>'}</td><td>${num(a.impressions)}</td><td>${num(hasClicks ? a.link_clicks : a.reach)}</td>${hasRun ? `<td class="mu">${esc(day(a.first))} – ${esc(day(a.last))}</td>` : ''}</tr>`; }).join('');
  $('#tb tfoot').innerHTML = `<tr><td></td><td>Total</td>${hasCamp ? '<td></td>' : ''}<td></td><td>${rp(tot)}</td><td>100%</td><td>${ads.reduce((a, r) => a + r.chats, 0)}</td><td>${rp(tot / ads.reduce((a, r) => a + r.chats, 0))}</td><td></td><td>${num(ads.reduce((a, r) => a + r.impressions, 0))}</td><td>${num(ads.reduce((a, r) => a + (hasClicks ? r.link_clicks : r.reach), 0))}</td>${hasRun ? '<td></td>' : ''}</tr>`;
  let f = 'all';
  const apply = () => { const q = $('#q').value.trim().toLowerCase();
    tb.querySelectorAll('tr').forEach(r => { const okF = f === 'all' || (f.startsWith('s:') ? r.dataset.s === f.slice(2) : r.dataset.c === f.slice(2)); r.style.display = okF && (!q || r.dataset.n.includes(q)) ? '' : 'none'; }); };
  $('#tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; f = b.dataset.f; $('#tabs').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); apply(); });
  $('#q').addEventListener('input', apply);
  const keys = {Biaya: 'spend', Chat: 'chats', 'Biaya/chat': 'cpc', Tayangan: 'impr'};
  let sk = 'spend', dir = -1;
  $('#tb thead').querySelectorAll('th').forEach(th => { const k = keys[th.textContent]; if (!k) return; th.classList.add('sortable'); th.tabIndex = 0; th.setAttribute('aria-sort', k === sk ? 'descending' : 'none');
    const go = () => { dir = sk === k ? -dir : -1; sk = k; const rows = [...tb.rows].sort((a, b) => (a.dataset[k] - b.dataset[k]) * dir); rows.forEach((r, i) => { r.cells[0].textContent = i + 1; tb.appendChild(r); });
      $('#tb thead').querySelectorAll('th').forEach(x => x.setAttribute('aria-sort', x === th ? (dir < 0 ? 'descending' : 'ascending') : (keys[x.textContent] ? 'none' : x.getAttribute('aria-sort')))); };
    th.onclick = go; th.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } }; });
}

function topup(m) {
  const t = m.topup; if (!t) return '';
  const parts = [['Belanja iklan', t.spend, 'var(--pu)'], ['Estimasi PPN 11%', t.tax, 'var(--pk)'], ['Estimasi sisa saldo', t.balance, 'var(--gd)']];
  return section('topup', 'Rekonsiliasi top up', `Ke mana saja dana top up ${rp(t.amount)}.`, `<div class="card"><div class="rb">${parts.map(([, v, c]) => `<i style="width:${v / t.amount * 100}%;background:${c}"></i>`).join('')}</div><div class="rl"><div><small>Top up</small><b>${rp(t.amount)}</b></div>${parts.map(([l, v, c]) => `<div><small><span style="background:${c}"></span>${l}</small><b>${rp(v)}</b><small>${num(v / t.amount * 100, 1)}%</small></div>`).join('')}</div><ul class="fn">${t.notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul></div>`);
}

function recs(m) {
  let h = section('rekomendasi', 'Rekomendasi bulan berikutnya', '', `<ol class="rec">${m.recommendations.map(r => `<li>${esc(r)}</li>`).join('')}</ol>`);
  if (m.watch) h += section('awasi', 'Yang kami awasi', '', `<div class="g g3 watch">${m.watch.map(w => `<div class="card"><h3>${esc(w.t)}</h3><p>${esc(w.x)}</p></div>`).join('')}</div>`);
  return h;
}

const NAV = [['ringkasan', 'Ringkasan owner'], ['angka', 'Vs bulan lalu'], ['cakupan', 'Pelacakan'], ['pasien', 'Pasien & omzet'], ['insight', 'Insight'], ['tren', 'Tren'], ['kampanye', 'Kampanye'], ['top', 'Iklan teratas'], ['tindak', 'Tindak lanjut'], ['iklan', 'Semua iklan'], ['topup', 'Top up'], ['rekomendasi', 'Rekomendasi']];

async function show(id) {
  const i = list.findIndex(x => x.id === id), cur = i < 0 ? 0 : i;
  const meta = list[cur];
  $('#month').value = meta.id;
  try {
    const [m, prev] = await Promise.all([load(meta.id), list[cur + 1] ? load(list[cur + 1].id).catch(() => null) : null]);
    $('#app').innerHTML = hero(m, prev) + owner(m) + kpis(m, prev) + tracking(m) + insights(m) + trend(m) + campaigns(m) + topAds(m) + followups(m) + adsTable(m) + topup(m) + recs(m);
    fillAds(m); drawTrend(m); drawTop(m);
    $('#notes').textContent = m.notes || '';
    $('#sec').innerHTML = NAV.filter(([k]) => document.getElementById(k)).map(([k, l]) => `<a href="#${k}" data-sec="${k}">${l}</a>`).join('');
    spy?.disconnect();
    spy = new IntersectionObserver(es => { es.forEach(e => { if (e.isIntersecting) $('#sec').querySelectorAll('a').forEach(a => a.classList.toggle('on', a.dataset.sec === e.target.id)); }); }, {rootMargin: '-30% 0px -60% 0px'});
    document.querySelectorAll('main section').forEach(x => spy.observe(x));
    document.title = `${m.title}, Laporan Meta Ads – ${list.client || 'Za Wellness Clinic'}`;
  } catch (e) {
    $('#app').innerHTML = `<p class="loading">Laporan ${esc(meta.label)} belum bisa dimuat.</p>`;
  }
}

$('#app').addEventListener('click', e => { const a = e.target.closest('a.kc'); if (!a) return; e.preventDefault(); document.getElementById(a.dataset.sec)?.scrollIntoView({behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth'}); });
$('#sec').addEventListener('click', e => { const a = e.target.closest('a'); if (!a) return; e.preventDefault(); document.getElementById(a.dataset.sec)?.scrollIntoView({behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth'}); });
$('#month').addEventListener('change', e => { history.replaceState(null, '', '#' + e.target.value); show(e.target.value); scrollTo(0, 0); });
addEventListener('hashchange', () => { const h = location.hash.slice(1); if (list.some(x => x.id === h)) show(h); });

fetch('data/months.json', {cache: 'no-cache'}).then(r => r.json()).then(d => {
  list = d.months; list.client = d.client;
  $('#client').textContent = d.client;
  $('#month').innerHTML = list.map(x => `<option value="${esc(x.id)}">${esc(x.label)}</option>`).join('');
  const h = location.hash.slice(1);
  show(list.some(x => x.id === h) ? h : list[0].id);
}).catch(() => { $('#app').innerHTML = '<p class="loading">Daftar laporan belum bisa dimuat.</p>'; });

const label = () => { for (const c of document.querySelectorAll('.stack td:not([data-l])')) { let i = 0, p = c; while (p = p.previousElementSibling) i += p.colSpan; c.dataset.l = c.closest('table').rows[0].cells[i]?.textContent || ''; } };
new MutationObserver(label).observe(document.body, {childList: true, subtree: true});
}

