/* =====================================================================
   سِراج — settings.js : الإعدادات، حالة الاتصال والتخزين، عن التطبيق
   ===================================================================== */
(function () {
  'use strict';
  const S = window.SIRAJ;

  const sw = (k, label, sub) => S.h`<div class="setting"><div class="sd">${label}${sub ? S.h`<small>${sub}</small>` : ''}</div><label class="switch"><input type="checkbox" ${S.settings[k] ? S.raw('checked') : ''} data-chg="pref" data-k="${k}" aria-label="${label}"><i></i></label></div>`;

  S.act('toggleTheme', () => S.toggleTheme());
  S.onChange('pref', (el) => {
    const k = el.dataset.k; let v;
    if (el.type === 'checkbox') v = el.checked; else if (el.type === 'range' || el.type === 'number' || el.dataset.num) v = Number(el.value); else v = el.value;
    S.set(k, v);
    if (k === 'digits' || k === 'hijriCal' || k === 'hijriOffset') S.router.refresh();
    else S.toast('تم الحفظ', 'ok');
  });
  S.onInput('prefLive', (el) => { const k = el.dataset.k; const v = Number(el.value); document.documentElement.style.setProperty(k === 'fontScale' ? '--fscale' : '--q-scale', String(v)); S.$('#lbl-' + k) && (S.$('#lbl-' + k).textContent = S.n(Math.round(v * 100)) + '%'); });
  S.onInput('prefText', S.debounce((el) => { S.set(el.dataset.k, el.value.trim()); }, 400));

  S.router.add('/settings', async () => {
    const st = S.settings; const info = await S.storageInfo();
    return {
      title: 'الإعدادات', nav: 'more', back: '/more',
      html: S.h`<div class="stack">
        <div class="card"><div class="card-t">${S.icon('sun')} المظهر والقراءة</div>
          ${S.f.select('theme', 'المظهر', [{ v: 'auto', t: 'تلقائي (حسب الجهاز)' }, { v: 'light', t: 'نهاري' }, { v: 'dark', t: 'ليلي' }], st.theme, { chg: 'pref', k: 'theme', })}
          <div class="field"><label>حجم الخط العام: <b id="lbl-fontScale">${S.n(Math.round(st.fontScale * 100))}%</b></label><input type="range" min="0.85" max="1.5" step="0.05" value="${st.fontScale}" data-inp="prefLive" data-chg="pref" data-k="fontScale"></div>
          <div class="field"><label>حجم خط المصحف: <b id="lbl-quranScale">${S.n(Math.round(st.quranScale * 100))}%</b></label><input type="range" min="0.8" max="2" step="0.05" value="${st.quranScale}" data-inp="prefLive" data-chg="pref" data-k="quranScale"></div>
          ${sw('elder', 'وضع كبار السن', 'خطوط أكبر وأزرار أوضح وتباين أعلى')}
          ${S.f.select('digits', 'نوع الأرقام', [{ v: 'en', t: '0 1 2 3 (لاتينية)' }, { v: 'ar', t: '٠ ١ ٢ ٣ (هندية)' }], st.digits, { chg: 'pref', k: 'digits', })}
        </div>
        <div class="card"><div class="card-t">${S.icon('user')} الملف الشخصي</div>
          <div class="field"><label>الاسم</label><input class="input" value="${st.userName}" data-inp="prefText" data-k="userName" placeholder="اختياري"></div>
          <div class="field"><label>المرجع الذي تقلّده</label><input class="input" value="${st.marja}" data-inp="prefText" data-k="marja" placeholder="اختياري"><span class="hint">يُعرض عند الأحكام الشرعية. لا يضع سِراج فتاوى من عنده، فراجع رسالة مرجعك أو مكتبه.</span></div>
        </div>
        <div class="card"><div class="card-t">${S.icon('moon')} التاريخ الهجري</div>
          ${S.f.select('hijriCal', 'نوع التقويم', [{ v: 'umalqura', t: 'أم القرى' }, { v: 'civil', t: 'الجدول المدني (حسابي)' }], st.hijriCal, { chg: 'pref', k: 'hijriCal', })}
          ${S.f.select('hijriOffset', 'تعديل يدوي (لمطابقة الرؤية في بلدك)', [-2, -1, 0, 1, 2].map((v) => ({ v, t: v === 0 ? 'بلا تعديل' : (v > 0 ? '+' : '') + v + ' يوم' })), st.hijriOffset, { chg: 'pref', k: 'hijriOffset', num: 1, })}
          <p class="tiny muted nm">التقاويم الحسابية تقريبية؛ بداية الشهر الشرعي تثبت بالرؤية عند كثير من المراجع.</p></div>
        <div class="card"><div class="card-t">${S.icon('bell')} التنبيهات والتفاعل</div>
          ${sw('notifyOcc', 'تنبيه المناسبات', 'قبلها بيوم وفي يومها')}${sw('vibrate', 'الاهتزاز')}${sw('sound', 'الأصوات')}
          <a class="btn block mt" href="#/prayer/settings">إعدادات الصلاة والأذان</a></div>
        <div class="card"><div class="card-t">${S.icon('database')} بياناتك</div>
          <p class="small muted nm">كل بياناتك (المفضلة، الملاحظات، التقدم، المسبحة، القضاء) تُحفظ على جهازك فقط ولا تُرفع إلى أي خادم. التطبيق يدير المساحة تلقائياً: لا تقلق بشأن حجمها.</p>
          <div class="kv"><span>حفظ البيانات</span><b class="${info.persisted || info.native ? 'ok' : ''}">${info.mem ? 'مؤقت (التخزين غير متاح)' : info.persisted || info.native ? 'محمي من الحذف التلقائي' : 'قابل للإزالة عند امتلاء الجهاز'}</b></div>
          ${!info.persisted && !info.native && !info.mem ? S.h`<button class="btn block mt-s" data-act="dataPersist">${S.icon('shield')} تفعيل الحماية من الحذف التلقائي</button>` : ''}
          ${info.usage != null ? S.h`<div class="kv"><span>المساحة المستخدمة</span><b class="op-ltr">${S.fmt.bytes(info.usage)}</b></div>` : ''}
          <div class="kv"><span>تلاوات منزَّلة</span><b>${S.fmt.bytes(info.audio || 0)}</b></div>
          ${info.audio ? S.h`<button class="btn block mt-s" data-act="dataClearAudio">${S.icon('trash')} تفريغ التلاوات المنزَّلة وتوفير المساحة</button>` : ''}
          <p class="tiny muted nm mt-s">تُحذف أقدم التلاوات المنزَّلة تلقائياً إذا تجاوزت 300 ميغابايت، ولا يُمسّ شيء من بياناتك الشخصية.</p>
          <div class="grid2 mt"><button class="btn" data-act="backupExport" data-files="0">${S.icon('download')} نسخة احتياطية</button><button class="btn" data-act="backupExport" data-files="1">${S.icon('download')} نسخة مع الملفات</button></div>
          ${S.f.file('bkfile', 'استعادة من نسخة احتياطية', 'application/json,.json')}
          <button class="btn block" data-act="backupImport">${S.icon('upload')} استعادة</button>
        </div>
        <div class="list">${S.ui.li({ icon: 'download', t: 'تحديثات المحتوى', href: '#/updates' })}${S.ui.li({ icon: 'shield', t: 'سياسة الخصوصية', href: '#/privacy' })}${S.ui.li({ icon: 'info', t: 'عن سِراج والمصادر والتراخيص', href: '#/about' })}</div>
      </div>`
    };
  });
  S.act('dataPersist', async () => { const ok = await S.db.persist(); S.toast(ok ? 'فُعّلت الحماية: لن تُحذف بياناتك تلقائياً' : 'لم يمنح النظام الحماية الآن؛ جرّب بعد استخدام التطبيق قليلاً أو أضفه إلى الشاشة الرئيسية', ok ? 'ok' : 'err'); S.router.refresh(); });
  S.act('dataClearAudio', async () => { if (!(await S.confirm('حذف التلاوات المنزَّلة من الجهاز؟ يمكنك تنزيلها لاحقاً.', { danger: true, yes: 'حذف' }))) return; await S.db.clear('audio'); S.toast('تم تفريغ التلاوات وتوفير المساحة', 'ok'); S.router.refresh(); });
  S.act('backupExport', async (el) => {
    const blob = await S.backup.export({ includeFiles: el.dataset.files === '1' });
    S.download(blob, 'siraj-backup-' + S.today() + '.json'); S.toast('تم إنشاء النسخة (' + S.fmt.bytes(blob.size) + ')', 'ok');
  });
  S.act('backupImport', async (el) => {
    const f = S.$('[name=bkfile]', el.parentNode).files[0]; if (!f) return S.toast('اختر ملف النسخة الاحتياطية أولاً', 'err');
    if (!(await S.confirm('ستُدمج بيانات النسخة مع بياناتك الحالية (تُستبدل السجلات المتطابقة). متابعة؟'))) return;
    const n = await S.backup.import(await S.readFile(f, 'text'), { settings: true });
    if (S.library) await S.library.init(); S.toast('تمت استعادة ' + S.n(n) + ' سجلاً', 'ok'); S.router.refresh();
  });
  /* ---------- حالة الاتصال والتخزين ---------- */
  S.router.add('/privacy', () => ({
    title: 'سياسة الخصوصية', nav: 'more', back: '/settings',
    html: S.h`<div class="stack"><div class="card">
      <p class="nm"><b>باختصار:</b> سِراج لا يطلب حساباً ولا يجمع بياناتك ولا يرسلها إلى أي خادم تابع لنا. ما تفعله في التطبيق (المفضلة، الملاحظات، التقدم، المسبحة، الاسم) يُحفظ على جهازك فقط.</p>
      <ul class="small"><li><b>الموقع:</b> إن سمحتَ به يُستعمل داخل جهازك لحساب مواقيت الصلاة والقبلة ولا يُرسل لأحد.</li><li><b>الإشعارات:</b> محلية على جهازك (الأذان والتذكيرات).</li><li><b>الإنترنت:</b> يُستعمل لتنزيل التلاوات والترجمات من خوادم شبكة cdn.islamic.network وAlQuran.cloud، ولجلب تحديثات المحتوى الموقّعة من الناشر؛ هذه الخوادم ترى عنوان IP كأي موقع تزوره.</li><li><b>لا إعلانات ولا تتبّع ولا مشاركة بيانات مع أطراف خارجية.</b></li><li><b>الحذف:</b> بإلغاء تثبيت التطبيق أو بمسح بياناته من إعدادات الهاتف تُحذف كل بياناتك.</li></ul>
      <p class="tiny muted nm">النص الكامل: docs/privacy-policy.html في المستودع.</p></div></div>`
  }));
  S.router.add('/about', () => ({
    title: 'عن سِراج', nav: 'more', back: '/more',
    html: S.h`<div class="stack">
      <div class="card center"><img src="assets/images/icon-512.png" alt="سِراج" width="112" height="112" style="border-radius:24px;margin:auto;display:block"><h2 class="h2 mt-s nm">سِراج</h2><p class="gold nm">نور العلم وهداية الطريق</p><p class="small muted nm">القرآن • العترة • المعرفة</p><p class="small muted nm">الإصدار ${S.version}</p></div>
      <div class="card"><div class="card-t">${S.icon('shield')} ضوابط المحتوى</div>
        <ul class="small"><li>لا يُنشئ سِراج كتباً ولا مؤلفين ولا روايات ولا فتاوى. كل مادة دينية تُضاف بمصدرها.</li><li>روابط الكتب تفتح خارج التطبيق؛ وجود كتاب على موقع لا يعني إذن إعادة نشره.</li><li>الأحكام الشرعية تُنسب لمرجعها، والمساعد العلمي لا يُصدر فتاوى.</li><li>لا يُنشر شيء تلقائياً: قرار النشر النهائي لمالك التطبيق، ولا يقبل التطبيق إلا ما وُقّع بمفتاحه.</li></ul></div>
      <div class="list">${S.ui.li({ icon: 'download', t: 'تحديثات المحتوى', href: '#/updates' })}</div>
      <div class="card"><div class="card-t">${S.icon('link')} المصادر والتراخيص</div>
        <ul class="small">
          <li>نص القرآن الكريم: ${S.data.quran.attribution.text}</li>
          <li>الخطوط: Cairo وAmiri وAmiri Quran عبر Google Fonts — رخصة SIL OFL.</li>
          <li>صوتيات التلاوة: عبر شبكة cdn.islamic.network (تُحمَّل بإذن المستخدم وتُحفظ على جهازه).</li>
        </ul>
        <div class="row wrap">${S.data.quran.attribution.links.map(([t, u]) => S.h`<a class="chip" href="${u}" target="_blank" rel="noopener noreferrer">${t}</a>`)}</div></div>
    </div>`
  }));
})();
