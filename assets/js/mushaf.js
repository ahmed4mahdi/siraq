/* =====================================================================
   سِراج — mushaf.js : المصحف الشريف بصفحاته (604 صفحة)
   • صفحة المصحف كاملة على الشاشة (يُضبط حجم الخط ليتّسع نص الصفحة)، وتنقّل حرّ: سحب يميناً/يساراً، أزرار، شريط الصفحات، وقائمة انتقال
     (صفحة • سورة • جزء • آية).
   • تكبير وتصغير بالقرصة أو بالأزرار؛ عند التكبير تُمرَّر الصفحة عمودياً.
   • لا نص قرآني هنا: النص ورقم صفحة كل آية يأتيان من النسخة المحمّلة والمتحقَّق منها في quran.js (Tanzil عبر AlQuran.cloud)،
     وتخطيط الصفحات هو تقسيم المصحف المدني المعتمد (رقم الصفحة المرافق لكل آية).
   ===================================================================== */
(function () {
  'use strict';
  const S = window.SIRAJ; const Q = S.quran; const esc = S.esc; const D = () => S.data.quran;
  const BASM = '\u0628\u0650\u0633\u0652\u0645\u0650 \u0671\u0644\u0644\u064e\u0651\u0647\u0650 \u0671\u0644\u0631\u064e\u0651\u062d\u0652\u0645\u064e\u0670\u0646\u0650 \u0671\u0644\u0631\u064e\u0651\u062d\u0650\u064a\u0645\u0650'; /* البسملة بترميز يونيكود صريح حتى لا يتغيّر النص عند النسخ */
  const MIN_Z = 0.8, MAX_Z = 2.4;
  let PI = null; /* PI[p] = [{s, from, to}] */
  let cur = 1, active = false, lastRead = null, lastEnd = null, saveT = null, ctl = null;

  /* ---------- فهرس الصفحات ---------- */
  function index() {
    if (PI || !Q.pages) return PI;
    PI = Array.from({ length: 606 }, () => []);
    Q.pages.forEach((arr, si) => {
      let p = 0, from = 0;
      arr.forEach((pg, ai) => { if (pg !== p) { if (p) PI[p].push({ s: si + 1, from, to: ai }); p = pg; from = ai + 1; } });
      if (p) PI[p].push({ s: si + 1, from, to: arr.length });
    });
    return PI;
  }
  const clampP = (n) => Math.min(604, Math.max(1, Math.round(+n) || 1));
  const pageOf = (s, a) => { const p = Q.pageOf(s, a); return p ? clampP(p) : null; };
  const juzOfPage = (p) => {
    const seg = (index() || [])[p] && PI[p][0]; if (!seg) return 1;
    const g = Q.gid(seg.s, seg.from); const J = D().juzStarts; let j = 1;
    J.forEach(([s, a], i) => { if (Q.gid(s, a) <= g) j = i + 1; }); return j;
  };
  const WJ = () => new Set(D().sajdaWajib.map(([s, a]) => s + ':' + a));

  /* ---------- رسم الصفحة ---------- */
  function ornament(s) {
    const su = Q.surah(s);
    return `<div class="mp-surah" aria-label="سورة ${esc(su.name)}"><span class="mp-orn">❖</span><b>سورة ${esc(su.name)}</b><span class="mp-orn">❖</span></div>${s !== 1 && s !== 9 ? `<div class="mp-basmala">${BASM}</div>` : ''}`;
  }
  function pageHtml(p, marks) {
    const segs = (index() || [])[p] || []; const wj = WJ(); let h = '';
    segs.forEach((g) => {
      if (g.from === 1) h += ornament(g.s);
      let t = '';
      for (let a = g.from; a <= g.to; a++) {
        const k = g.s + ':' + a;
        t += `<span class="ayah${marks.has(k) ? ' marked' : ''}" id="ay-${g.s}-${a}" data-act="qAyah" data-s="${g.s}" data-a="${a}">${esc(Q.display(g.s, a))} <span class="ayah-end">${S.arNum(a)}</span>${wj.has(k) ? '<span class="sajda" title="سجدة واجبة">۩</span>' : ''}</span> `;
      }
      h += `<div class="mp-flow">${t}</div>`;
    });
    return h;
  }
  const head = (p) => { const seg = ((index() || [])[p] || [])[0]; return { surah: seg ? Q.surahName(seg.s) : '', juz: juzOfPage(p) }; };

  async function marksSet() { try { return new Set((await S.bm.list('quran')).map((x) => x.ref)); } catch (e) { return new Set(); } }

  /* يضبط حجم الخط الأساسي ليتّسع نص الصفحة في إطارها (ثم يضرب فيه معامل التكبير --q-scale) */
  function fit() {
    const body = S.$('#mp-body'), text = S.$('#mp-text'); if (!body || !text) return;
    const root = document.documentElement; const prev = root.style.getPropertyValue('--q-scale'); root.style.setProperty('--q-scale', '1');
    const H = body.clientHeight - 2; let lo = 12, hi = 40;
    for (let i = 0; i < 9; i++) { const m = (lo + hi) / 2; text.style.setProperty('--mp-fit', m + 'px'); if (text.offsetHeight <= H) lo = m; else hi = m; }
    const few = (PI && PI[cur] ? PI[cur].reduce((n, g) => n + (g.to - g.from + 1), 0) : 99) < 12; /* صفحات قليلة الآيات (الأولى والثانية…) لا تُكبَّر أكثر من اللازم */
    text.style.setProperty('--mp-fit', Math.min(lo, few ? 30 : 36) + 'px'); root.style.setProperty('--q-scale', prev || String(S.settings.quranScale || 1));
    body.scrollTop = 0;
  }

  async function paint(dir) {
    const marks = await marksSet(); const box = S.$('#mp-text'); if (!box) return;
    box.innerHTML = pageHtml(cur, marks);
    const h = head(cur);
    S.$('#mp-h-s').textContent = h.surah; S.$('#mp-h-j').textContent = 'الجزء ' + S.n(h.juz); S.$('#mp-pg').textContent = S.n(cur);
    S.$('#mp-ind').textContent = 'صفحة ' + S.n(cur) + ' من ' + S.n(604);
    const sl = S.$('#mp-range'); if (sl) sl.value = String(cur);
    const mp = S.$('#mp'); if (mp && dir) { mp.classList.remove('to-next', 'to-prev'); void mp.offsetWidth; mp.classList.add(dir > 0 ? 'to-next' : 'to-prev'); }
    S.setTitle && S.setTitle(h.surah ? 'سورة ' + h.surah : 'المصحف');
    const first = (PI[cur] || [])[0], seg = (PI[cur] || []).slice(-1)[0];
    if (first) { Q.currentCtx = { type: 'page', s: first.s, a: first.from }; const pb = S.$('#mp-play'); if (pb) { pb.dataset.s = first.s; pb.dataset.a = first.from; } }
    fit(); if (Q.audio && Q.audio.attach) Q.audio.attach();
    /* حفظ موضع القراءة وتحديث الختمة */
    if (first && seg) {
      const pos = { s: first.s, a: first.from }; const end = { s: seg.s, a: seg.to };
      clearTimeout(saveT); saveT = setTimeout(() => { S.progress.set('quran', 'last', pos); if (lastEnd) Q.autoMark(lastEnd, end); lastEnd = end; lastRead = pos; }, 600);
    }
  }
  function go(n, opts) {
    n = clampP(n); if (n === cur && !(opts && opts.force)) return;
    const dir = n > cur ? 1 : -1; cur = n;
    try { history.replaceState(null, '', '#/quran/page/' + cur); } catch (e) { /* */ }
    paint(opts && opts.noAnim ? 0 : dir).then(() => { if (opts && opts.ayah) flash(opts.ayah); });
  }
  function flash(k) { const el = document.getElementById('ay-' + k.s + '-' + k.a); if (el) { el.classList.add('active'); setTimeout(() => el.classList.remove('active'), 2600); } }

  /* ---------- اللمس: سحب للتقليب وقرصة للتكبير ---------- */
  function wire(view) {
    const body = S.$('#mp-body'); if (!body) return; const pts = new Map(); let sx = 0, sy = 0, d0 = 0, z0 = 1, pinch = false, moved = false;
    const dist = () => { const [a, b] = [...pts.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
    const down = (e) => { pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (pts.size === 1) { sx = e.clientX; sy = e.clientY; moved = false; } if (pts.size === 2) { pinch = true; d0 = dist(); z0 = +S.settings.quranScale || 1; } };
    const move = (e) => {
      if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pinch && pts.size >= 2 && d0 > 0) { const z = Math.min(MAX_Z, Math.max(MIN_Z, Math.round(z0 * dist() / d0 * 20) / 20)); document.documentElement.style.setProperty('--q-scale', String(z)); body.dataset.z = String(z); }
      else if (Math.abs(e.clientX - sx) > 8) moved = true;
    };
    const up = (e) => {
      if (!pts.has(e.pointerId)) return; const was = pts.size; pts.delete(e.pointerId);
      if (pinch) { if (was >= 2 && pts.size < 2) { pinch = false; const z = +body.dataset.z; if (z) { S.set('quranScale', z); paintZoom(); } } return; }
      const dx = e.clientX - sx, dy = e.clientY - sy;
      if (moved && Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.4) go(cur + (dx > 0 ? 1 : -1)); /* اتجاه الكتاب العربي: السحب لليمين يقلّب إلى الأمام */
    };
    body.addEventListener('pointerdown', down); body.addEventListener('pointermove', move); body.addEventListener('pointerup', up); body.addEventListener('pointercancel', up);
    const key = (e) => { if (!active || /INPUT|SELECT|TEXTAREA/.test((e.target || {}).tagName || '')) return; if (e.key === 'ArrowLeft') go(cur + 1); else if (e.key === 'ArrowRight') go(cur - 1); };
    const rs = S.debounce(() => { if (active) fit(); }, 150);
    document.addEventListener('keydown', key); window.addEventListener('resize', rs);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (active) fit(); });
    ctl = { key, rs };
    const rg = S.$('#mp-range'); if (rg) { rg.addEventListener('input', () => { S.$('#mp-ind').textContent = 'صفحة ' + S.n(+rg.value) + ' من ' + S.n(604); }); rg.addEventListener('change', () => go(+rg.value, { noAnim: true })); }
  }
  const paintZoom = () => { const z = S.$('#mp-zoom'); if (z) z.textContent = S.n(Math.round((+S.settings.quranScale || 1) * 100)) + '%'; };

  /* ---------- الواجهة ---------- */
  Q.mushaf = {
    available: () => !!(Q.hasText() && Q.pages && index()),
    pageOf,
    async view(page, o) {
      o = o || {}; index(); cur = clampP(page); active = true; lastEnd = null; lastRead = null;
      const marks = await marksSet(); const h = head(cur); Q.currentCtx = { type: 'page', s: ((PI[cur] || [])[0] || {}).s || 1, a: ((PI[cur] || [])[0] || {}).from || 1 };
      const first = (PI[cur] || [])[0] || { s: 1, from: 1 };
      return {
        title: h.surah ? 'سورة ' + h.surah : 'المصحف', nav: 'quran', back: '/quran', noNav: true,
        actions: [{ icon: 'search', label: 'بحث في القرآن', href: '#/quran/search' }, { icon: 'list', label: 'انتقال', act: 'mpJump' }],
        html: S.h`<div class="mushaf" id="mushaf">
          <div class="mp-tools">
            <button class="iconbtn" data-act="mpPrev" aria-label="الصفحة السابقة">${S.icon('chevron-right')}</button>
            <button class="mp-ind" id="mp-ind" data-act="mpJump" aria-label="انتقال إلى صفحة">صفحة ${S.n(cur)} من ${S.n(604)}</button>
            <button class="iconbtn" data-act="mpNext" aria-label="الصفحة التالية">${S.icon('chevron-left')}</button>
          </div>
          <div class="mp" id="mp">
            <div class="mp-head"><span id="mp-h-s">${h.surah}</span><span id="mp-h-j">الجزء ${S.n(h.juz)}</span></div>
            <div class="mp-body" id="mp-body"><div class="mp-text" id="mp-text">${S.raw(pageHtml(cur, marks))}</div></div>
            <div class="mp-foot"><span class="mp-num" id="mp-pg">${S.n(cur)}</span></div>
          </div>
          <div class="mp-bar">
            <button class="btn sm primary" id="mp-play" data-act="qPlayFrom" data-s="${first.s}" data-a="${first.from}">${S.icon('play')} استماع</button>
            <button class="iconbtn" data-act="mpZoom" data-d="-0.1" aria-label="تصغير الخط">${S.icon('minus')}</button>
            <b class="mp-z" id="mp-zoom">${S.n(Math.round((+S.settings.quranScale || 1) * 100))}%</b>
            <button class="iconbtn" data-act="mpZoom" data-d="0.1" aria-label="تكبير الخط">${S.icon('plus')}</button>
            <a class="btn sm" id="mp-list" href="#/quran/surah/${first.s}?a=${first.from}&view=list">آية بآية</a>
          </div>
          <input class="mp-range" id="mp-range" type="range" min="1" max="604" step="1" value="${cur}" dir="rtl" aria-label="شريط الصفحات">
        </div>`,
        mount(view) { wire(view); paint(0).then(() => { if (o.a) flash({ s: o.s || first.s, a: o.a }); }); if (Q.audio && Q.audio.attach) Q.audio.attach(); },
        unmount() { active = false; clearTimeout(saveT); if (ctl) { document.removeEventListener('keydown', ctl.key); window.removeEventListener('resize', ctl.rs); ctl = null; } }
      };
    }
  };

  /* يتابع تلاوةَ الآية الجارية فيقلّب إلى صفحتها تلقائياً */
  if (Q.audio) {
    const orig = Q.audio.mark;
    Q.audio.mark = function () {
      orig.call(Q.audio);
      if (active && Q.audio.cur) { const p = pageOf(Q.audio.cur.s, Q.audio.cur.a); if (p && p !== cur) go(p, { ayah: Q.audio.cur }); }
    };
  }

  /* ---------- الأوامر ---------- */
  S.act('mpNext', () => go(cur + 1)); S.act('mpPrev', () => go(cur - 1));
  S.act('mpZoom', (el) => { const z = S.clamp(Math.round(((+S.settings.quranScale || 1) + +el.dataset.d) * 10) / 10, MIN_Z, MAX_Z); S.set('quranScale', z); paintZoom(); });
  S.act('mpJump', () => {
    const sur = D().surahs; const J = D().juzStarts;
    S.modal({
      title: 'الانتقال في المصحف',
      body: S.h`<div class="tabs mj-tabs"><button class="tab active" data-act="mpTab" data-t="p">صفحة</button><button class="tab" data-act="mpTab" data-t="s">سورة</button><button class="tab" data-act="mpTab" data-t="j">جزء</button></div>
        <div class="mj-pane" id="mj-p"><label class="small muted">رقم الصفحة (1 – 604)</label><div class="row"><input class="input grow" id="mj-page" type="number" inputmode="numeric" min="1" max="604" value="${cur}"><button class="btn primary" data-act="mpGoPage">اذهب</button></div>
          <label class="small muted mt">أو آية محددة (مثال 2:255)</label><div class="row"><input class="input grow op-ltr" id="mj-ay" placeholder="2:255" inputmode="text" dir="ltr"><button class="btn" data-act="mpGoAyah">اذهب</button></div></div>
        <div class="mj-pane" id="mj-s" hidden><input class="input" id="mj-q" data-inp="mpFilter" placeholder="ابحث باسم السورة أو رقمها" autocomplete="off"><div class="mj-list" id="mj-sl">${sur.map((x) => S.h`<button class="li" data-act="mpGoS" data-s="${x.n}" data-n="${S.norm(x.name + ' ' + x.en + ' ' + x.n)}"><span class="surah-num"><span>${S.n(x.n)}</span></span><span class="li-body"><span class="li-t q-name">${x.name}</span><span class="li-s">${S.n(x.ayahs)} آية • صفحة ${Q.pageOf(x.n, 1) ? S.n(Q.pageOf(x.n, 1)) : ''}</span></span></button>`)}</div></div>
        <div class="mj-pane" id="mj-j" hidden><div class="mj-grid">${J.map(([s, a], i) => S.h`<button class="btn" data-act="mpGoJ" data-s="${s}" data-a="${a}">${S.n(i + 1)}</button>`)}</div></div>`,
      actions: [{ label: 'إغلاق', cls: 'ghost' }]
    });
  });
  S.act('mpTab', (el) => { S.$$('.mj-tabs .tab').forEach((t) => t.classList.toggle('active', t === el)); ['p', 's', 'j'].forEach((k) => { const pn = S.$('#mj-' + k); if (pn) pn.hidden = k !== el.dataset.t; }); });
  S.onInput('mpFilter', (el) => { const q = S.norm(el.value); S.$$('#mj-sl .li').forEach((b) => (b.hidden = !!q && !b.dataset.n.includes(q))); });
  const close = () => S.closeAllModals();
  S.act('mpGoPage', () => { const v = +S.$('#mj-page').value; if (!(v >= 1 && v <= 604)) return S.toast('رقم صفحة غير صحيح (1 – 604)', 'err'); close(); go(v, { noAnim: true, force: true }); });
  S.act('mpGoAyah', () => {
    const m = String(S.$('#mj-ay').value).match(/^\s*(\d+)\s*[:：\/]\s*(\d+)\s*$/); const s = m && +m[1], a = m && +m[2];
    if (!m || !(s >= 1 && s <= 114) || !(a >= 1 && a <= Q.surah(s).ayahs)) return S.toast('اكتب السورة والآية هكذا: 2:255', 'err');
    close(); go(pageOf(s, a), { noAnim: true, force: true, ayah: { s, a } });
  });
  S.act('mpGoS', (el) => { close(); go(pageOf(+el.dataset.s, 1), { noAnim: true, force: true }); });
  S.act('mpGoJ', (el) => { close(); go(pageOf(+el.dataset.s, +el.dataset.a), { noAnim: true, force: true }); });
})();
