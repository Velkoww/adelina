{
  const root = document.documentElement;

  /* 1. Светла / тъмна тема с плавен преход и синхронизация на theme-color */
  const th = document.getElementById('th');
  const setMetaTheme = (theme) => {
    const m = document.querySelector('meta[name="theme-color"]');
    if (m) m.content = theme === 'dark' ? '#17121a' : '#3d2740';
    const cs = document.querySelector('meta[name="color-scheme"]');
    if (cs) cs.content = theme;
  };
  const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');
  const applyThemeMode = (mode, animate = false) => {
    if (animate) root.classList.add('theme-anim');
    if (mode === 'system') {
      root.dataset.theme = 'system';
      setMetaTheme(systemTheme.matches ? 'dark' : 'light');
    } else {
      root.dataset.theme = mode;
      setMetaTheme(mode);
    }
    try { localStorage.setItem('theme-mode-v2', mode); } catch (e) {}
    if (animate) setTimeout(() => root.classList.remove('theme-anim'), 400);
  };
  if (th) {
    th.addEventListener('click', () => {
      let mode = 'system';
      try { mode = localStorage.getItem('theme-mode-v2') || 'system'; } catch (e) {}
      const next = mode === 'system'
        ? (systemTheme.matches ? 'light' : 'dark')
        : mode === 'light' ? 'dark' : 'system';
      applyThemeMode(next, true);
      th.setAttribute('aria-label', next === 'system' ? 'Тема според устройството' : next === 'dark' ? 'Включена е тъмна тема' : 'Включена е светла тема');
      th.title = next === 'system' ? 'Автоматична тема (според устройството)' : next === 'dark' ? 'Тъмна тема' : 'Светла тема';
    });
  }
  systemTheme.addEventListener?.('change', (event) => {
    let mode = 'system';
    try { mode = localStorage.getItem('theme-mode-v2') || 'system'; } catch (e) {}
    if (mode === 'system') setMetaTheme(event.matches ? 'dark' : 'light');
  });

  /* 2. Мобилно падащо меню с пълна клавиатурна достъпност (inert) */
  const mn = document.getElementById('mn');
  const mnavWrap = document.getElementById('mnav-wrap');
  const navHeader = document.querySelector('.nav');
  if (mn && mnavWrap) {
    mnavWrap.inert = true;
    const closeMenu = () => {
      mn.setAttribute('aria-expanded', 'false');
      mn.setAttribute('aria-label', 'Отвори меню');
      mnavWrap.classList.remove('open');
      mnavWrap.setAttribute('aria-hidden', 'true');
      mnavWrap.inert = true;
    };
    const toggleMenu = () => {
      const open = mn.getAttribute('aria-expanded') === 'true';
      if (open) {
        closeMenu();
      } else {
        mn.setAttribute('aria-expanded', 'true');
        mn.setAttribute('aria-label', 'Затвори меню');
        mnavWrap.classList.add('open');
        mnavWrap.setAttribute('aria-hidden', 'false');
        mnavWrap.inert = false;
      }
    };
    mn.addEventListener('click', toggleMenu);
    mnavWrap.addEventListener('click', (e) => {
      if (e.target.closest('a')) closeMenu();
    });
    document.addEventListener('click', (e) => {
      if (mn.getAttribute('aria-expanded') === 'true' && navHeader && !navHeader.contains(e.target)) {
        closeMenu();
      }
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && mn.getAttribute('aria-expanded') === 'true') {
        closeMenu();
        mn.focus();
      }
    });
  }

  /* 3. Карусел с отзиви */
  const rl = document.getElementById('rl');
  const rp = document.getElementById('rp');
  const rn = document.getElementById('rn');
  if (rl && rp && rn) {
    const step = (d) => {
      const c = rl.querySelector('.rc');
      if (c) rl.scrollBy({ left: d * (c.offsetWidth + 18), behavior: 'smooth' });
    };
    rp.addEventListener('click', () => step(-1));
    rn.addEventListener('click', () => step(1));
    rl.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') step(1);
      if (e.key === 'ArrowLeft') step(-1);
    });
  }

  /* 4. Упражнение за дишане с брояч на секундите и авто-пауза при смяна на таба */
  const bb = document.getElementById('bb');
  const bc = document.getElementById('bc');
  const bw = document.getElementById('bw');
  const bn = document.getElementById('bn');
  if (bb && bc && bw) {
    let tm = null, tick = null;
    const ph = [['Вдишайте…', 1.7, 4], ['Задръжте', 1.7, 4], ['Издишайте бавно…', 1, 6]];
    const stopBreath = () => {
      clearTimeout(tm);
      clearInterval(tick);
      tm = null;
      tick = null;
      bc.style.transitionDuration = '.6s';
      bc.style.transform = 'scale(1)';
      bw.textContent = 'Готови ли сте?';
      if (bn) bn.textContent = '';
      bb.textContent = 'Започни упражнението';
    };
    const run = (i) => {
      const p = ph[i % 3];
      let sec = p[2];
      bw.textContent = p[0];
      if (bn) bn.textContent = sec;
      bc.style.transitionDuration = sec + 's';
      bc.style.transform = `scale(${p[1]})`;
      clearInterval(tick);
      tick = setInterval(() => {
        sec -= 1;
        if (sec > 0 && bn) bn.textContent = sec;
      }, 1000);
      tm = setTimeout(() => run(i + 1), p[2] * 1000);
    };
    bb.addEventListener('click', () => {
      if (tm) stopBreath();
      else {
        bb.textContent = 'Спри';
        run(0);
      }
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && tm) stopBreath();
    });
  }

  /* 5. Въпросник (с прехвърляне на резултата към /kontakt/?tema=...) */
  const qb = document.getElementById('qbox');
  if (qb) {
    const QQ = [
      'Трудно ми е да се отпусна и да спра да мисля за проблемите.',
      'Чувствам се уморен/а, дори след като съм почивал/а.',
      'Неща, които преди ми харесваха, вече не ме радват.',
      'Сънят ми е неспокоен или прекъсва.',
      'Имам усещането, че няма с кого да споделя.'
    ];
    const QA = ['Рядко', 'Понякога', 'Често'];
    let qi = 0, qs = 0;
    const qdraw = () => {
      if (qi < QQ.length) {
        qb.innerHTML = `<div class="qbar"><i style="width:${(qi / QQ.length) * 100}%"></i></div><div class="qn">Въпрос ${qi + 1} от ${QQ.length} · През последните две седмици</div><p class="qq">${QQ[qi]}</p><div class="qa">${QA.map((a, k) => `<button type="button" data-k="${k}">${a}</button>`).join('')}</div>`;
        return;
      }
      const r = qs <= 3
        ? ['Изглежда се справяте добре', 'Все пак, ако нещо ви тежи, един разговор може да ви помогне да го подредите.', 'Първа консултация за подкрепа']
        : qs <= 6
          ? ['Носите доста напрежение', 'Това е честа реакция при натоварен период. Разговорът с психолог може да ви помогне да намерите начин да го облекчите, преди да се натрупа.', 'Напрежение и стрес (след краткия тест)']
          : ['Изглежда, че ви е трудно', 'Не е нужно да се справяте сами. Запишете час или ми се обадете – ще намерим време да поговорим. Ако имате мисли да си навредите, обадете се веднага на 112.', 'Повишено напрежение и тревожност (след краткия тест)'];
      qb.innerHTML = `<div class="qbar"><i style="width:100%"></i></div><div class="qr"><h3>${r[0]}</h3><p>${r[1]}</p><a class="btn" href="/kontakt/?tema=${encodeURIComponent(r[2])}">Запишете час</a><button type="button" class="qlink" id="qre">Отначало</button></div>`;
    };
    qb.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.id === 'qre') { qi = 0; qs = 0; }
      else if (b.dataset.k) { qs += +b.dataset.k; qi++; }
      qdraw();
    });
    qdraw();
  }

  /* 6. Форма за записване (URL ?tema=..., достъпна валидация и honeypot) */
  const f = document.getElementById('f');
  const days = document.getElementById('days');
  const slots = document.getElementById('slots');
  if (f && days && slots) {
    const fn = document.getElementById('fn');
    const fp = document.getElementById('fp');
    const fm = document.getElementById('fm');
    const hp = document.getElementById('hp');

    /* Автоматично попълване на темата от URL (?tema=...) */
    try {
      const tema = new URLSearchParams(location.search).get('tema');
      if (tema && fm && !fm.value.trim()) {
        fm.value = `Интересувам се от консултация във връзка с: ${tema.trim()}`;
      }
    } catch (e) {}

    const DN = ['нд', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'];
    const MN = ['януари', 'февруари', 'март', 'април', 'май', 'юни', 'юли', 'август', 'септември', 'октомври', 'ноември', 'декември'];
    const now = new Date(), D = [];
    for (let i = 1; i <= 14; i++) D.push(new Date(now.getFullYear(), now.getMonth(), now.getDate() + i));
    const HRS = [10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21];
    let sd = null, sh = null;
    const bkm = document.getElementById('bkm');
    const ok = document.getElementById('ok');
    const done = document.getElementById('done');
    const esc = (t) => t.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

    const drawSlots = () => {
      if (!sd) {
        slots.innerHTML = '<p class="no">Изберете ден, за да видите часовете.</p>';
        return;
      }
      slots.innerHTML = HRS.map((h) => `<button type="button" data-h="${h}" aria-pressed="${sh === h}">${h}:00</button>`).join('');
    };

    days.innerHTML = D.map((d, i) => `<button type="button" data-i="${i}" aria-pressed="false"><span>${DN[d.getDay()]}</span><b>${d.getDate()}</b><span>${MN[d.getMonth()].slice(0, 3)}</span></button>`).join('');
    days.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      sd = D[+b.dataset.i];
      sh = null;
      if (bkm) bkm.textContent = MN[sd.getMonth()] + ' ' + sd.getFullYear();
      days.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', x === b));
      drawSlots();
    });
    slots.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b || b.disabled) return;
      sh = +b.dataset.h;
      slots.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', x === b));
    });
    drawSlots();

    [fn, fp].forEach((el) => {
      if (!el) return;
      el.addEventListener('input', () => {
        el.removeAttribute('aria-invalid');
        if (ok.style.display === 'block') ok.style.display = 'none';
      });
    });

    const fe = document.getElementById('fe');
    const fc = document.getElementById('fc');
    const fs = document.getElementById('fs');
    if (fc) fc.addEventListener('change', () => fc.closest('label').removeAttribute('aria-invalid'));

    f.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (hp && hp.value.trim()) return; /* honeypot защита срещу ботове */
      const n = fn.value.trim();
      const p = fp.value.trim();
      const em = fe ? fe.value.trim() : '';
      const badName = !n;
      const badPhone = p.replace(/\D/g, '').length < 9;
      const badEmail = em && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em);
      const badConsent = fc && !fc.checked;

      fn.setAttribute('aria-invalid', badName ? 'true' : 'false');
      fp.setAttribute('aria-invalid', badPhone ? 'true' : 'false');
      if (fe) fe.setAttribute('aria-invalid', badEmail ? 'true' : 'false');
      if (fc) fc.closest('label').setAttribute('aria-invalid', badConsent ? 'true' : 'false');

      const errs = [];
      if (badName) errs.push('вашето име');
      if (badPhone) errs.push('валиден телефон (поне 9 цифри)');
      if (badEmail) errs.push('валиден имейл или оставете полето празно');
      if (errs.length || badConsent) {
        ok.style.display = 'block';
        ok.textContent = errs.length ? 'Моля, попълнете ' + errs.join(', ') + '.' : 'Моля, отбележете съгласието за обработка на данните.';
        (badName ? fn : badPhone ? fp : badEmail ? fe : fc).focus();
        return;
      }

      ok.style.display = 'none';
      const fmtVal = f.querySelector('input[name=fmt]:checked').value;
      const pr = sd ? `${DN[sd.getDay()]}, ${sd.getDate()} ${MN[sd.getMonth()]}${sh != null ? ' около ' + sh + ':00' : ''}` : '';
      fs.disabled = true;
      const label = fs.textContent;
      fs.textContent = 'Изпращане…';
      try {
        const r = await fetch('/api/zayavka', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ name: n, phone: p, email: em, format: fmtVal, preferred: pr, message: fm ? fm.value.trim() : '', consent: true, website: hp ? hp.value : '' }),
        });
        const d = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(d.error || 'send_failed');
        done.innerHTML = `<div class="ck">✓</div><h3>Благодаря, ${esc(n)}!</h3><p>Заявката ви (${fmtVal.toLowerCase()})${pr ? ' с удобно време <b>' + esc(pr) + '</b>' : ''} е изпратена.</p><p>Ще ви се обадя на ${esc(p)}. Датата и часът на посещението ще уточним в разговора.</p><button type="button" id="again">Нова заявка</button>`;
        f.hidden = true;
        done.hidden = false;
        f.reset();
        sd = null;
        sh = null;
        days.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', 'false'));
        if (bkm) bkm.textContent = '';
        drawSlots();
      } catch (err) {
        ok.style.display = 'block';
        ok.textContent = (err && err.message && err.message !== 'send_failed' && !/fetch/i.test(err.message))
          ? err.message
          : 'Заявката не можа да бъде изпратена. Моля, опитайте отново или се обадете на 088 507 0842.';
      } finally {
        fs.disabled = false;
        fs.textContent = label;
      }
    });
    done.addEventListener('click', (e) => {
      if (e.target.id === 'again') {
        done.hidden = true;
        f.hidden = false;
      }
    });
  }

  /* 7. Плавно появяване при скрол */
  const targets = document.querySelectorAll('.rv, .rv-stagger');
  if (targets.length && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((es) => {
      es.forEach((x) => {
        if (x.isIntersecting) {
          x.target.classList.add('in');
          io.unobserve(x.target);
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -32px 0px' });
    targets.forEach((el) => io.observe(el));
  } else {
    targets.forEach((el) => el.classList.add('in'));
  }

  /* 8. Бисквитки и Google Analytics – GA се зарежда САМО след „Приемам“.
     Впишете ID-то на GA4 (G-XXXXXXX). Банерът се показва винаги; докато ID-то е празно, GA не се зарежда. */
  const GA_ID = '';
  const CK = 'cookie-consent';
  const YEAR = 365 * 24 * 3600 * 1000;
  const readConsent = () => {
    try {
      const v = JSON.parse(localStorage.getItem(CK) || 'null');
      return v && Date.now() - v.t < YEAR ? v.a : null;   // изборът важи 12 месеца
    } catch (e) { return null; }
  };
  const saveConsent = (a) => { try { localStorage.setItem(CK, JSON.stringify({ a, t: Date.now() })); } catch (e) {} };
  let gaLoaded = false;
  const loadGA = () => {
    if (!GA_ID || gaLoaded) return;
    gaLoaded = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'granted' });
    window.gtag('js', new Date());
    window.gtag('config', GA_ID, { anonymize_ip: true });
    const sc = document.createElement('script');
    sc.async = true;
    sc.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(GA_ID);
    document.head.appendChild(sc);
  };
  const clearGA = () => {
    const host = location.hostname.split('.').slice(-2).join('.');
    document.cookie.split(';').map((c) => c.split('=')[0].trim()).filter((n) => /^_ga/.test(n)).forEach((n) => {
      [location.hostname, '.' + location.hostname, '.' + host].forEach((d) => {
        document.cookie = `${n}=; Max-Age=0; path=/; domain=${d}`;
      });
      document.cookie = `${n}=; Max-Age=0; path=/`;
    });
  };
  const showBanner = () => {
    if (document.querySelector('.cc')) return;
    const b = document.createElement('div');
    b.className = 'cc';
    b.setAttribute('role', 'dialog');
    b.setAttribute('aria-label', 'Бисквитки');
    b.innerHTML = '<p>Сайтът използва задължителни бисквитки, за да работи. С ваше съгласие ползваме и Google Analytics, за да разберем как се използва сайтът. <a href="/biskvitki/">Повече за бисквитките</a></p><div class="cc-b"><button type="button" class="n">Отказвам</button><button type="button" class="y">Приемам</button></div>';
    b.addEventListener('click', (e) => {
      const btn = e.target.closest('button');
      if (!btn) return;
      const yes = btn.classList.contains('y');
      saveConsent(yes);
      b.remove();
      if (yes) loadGA(); else if (gaLoaded) { clearGA(); location.reload(); } else clearGA();
    });
    document.body.appendChild(b);
  };
  {
    const c = readConsent();
    if (c === true) loadGA();          // loadGA не прави нищо, докато GA_ID е празно
    else if (c === null) showBanner();
  }
  document.querySelectorAll('[data-cookie-settings]').forEach((btn) => btn.addEventListener('click', showBanner));

  /* 9. Превод на страницата (Google Translate) – скриптът на Google се зарежда САМО след избор на език */
  const LANGS = [['bg', 'Български'], ['en', 'English'], ['ru', 'Русский'], ['uk', 'Українська'], ['de', 'Deutsch'], ['tr', 'Türkçe'], ['el', 'Ελληνικά']];
  const acts = document.querySelector('header .acts');
  const curLang = () => { const m = document.cookie.match(/(?:^|;\s*)googtrans=\/bg\/([a-z-]+)/i); return m ? m[1] : 'bg'; };
  const setTransCookie = (lang) => {
    const host = location.hostname;
    const parent = '.' + host.split('.').slice(-2).join('.');
    [undefined, host, '.' + host, parent].forEach((d) => {
      const dom = d ? `; domain=${d}` : '';
      document.cookie = lang === 'bg' ? `googtrans=; Max-Age=0; path=/${dom}` : `googtrans=/bg/${lang}; path=/${dom}`;
    });
  };
  const loadTranslate = () => {
    if (window.__gtLoaded) return;
    window.__gtLoaded = true;
    const box = document.createElement('div');
    box.id = 'gt_el';
    box.hidden = true;
    document.body.appendChild(box);
    window.gtInit = () => { new window.google.translate.TranslateElement({ pageLanguage: 'bg', autoDisplay: false }, 'gt_el'); };
    const sc = document.createElement('script');
    sc.src = 'https://translate.google.com/translate_a/element.js?cb=gtInit';
    sc.async = true;
    document.head.appendChild(sc);
  };
  if (acts) {
    const wrap = document.createElement('div');
    wrap.className = 'lgw notranslate';
    wrap.setAttribute('translate', 'no');
    const cur = curLang();
    wrap.innerHTML = `<button class="ib lg" type="button" aria-label="Превод на страницата" title="Превод / Translate" aria-haspopup="true" aria-expanded="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm6.9 6h-2.95a15.6 15.6 0 0 0-1.38-3.56A8.03 8.03 0 0 1 18.9 8ZM12 4.04c.83 1.2 1.48 2.53 1.91 3.96h-3.82c.43-1.43 1.08-2.76 1.91-3.96ZM4.26 14a8.2 8.2 0 0 1 0-4h3.38a16.5 16.5 0 0 0 0 4H4.26Zm.84 2h2.95c.32 1.25.78 2.45 1.38 3.56A8 8 0 0 1 5.1 16Zm2.95-8H5.1a8 8 0 0 1 4.33-3.56A15.6 15.6 0 0 0 8.05 8ZM12 19.96A14.1 14.1 0 0 1 10.09 16h3.82A14.1 14.1 0 0 1 12 19.96ZM14.34 14H9.66a14.7 14.7 0 0 1 0-4h4.68a14.7 14.7 0 0 1 0 4Zm.25 5.56c.6-1.11 1.06-2.31 1.38-3.56h2.95a8.03 8.03 0 0 1-4.33 3.56ZM16.36 14a16.5 16.5 0 0 0 0-4h3.38a8.2 8.2 0 0 1 0 4h-3.38Z"/></svg>${cur !== 'bg' ? `<em>${cur.toUpperCase()}</em>` : ''}</button><ul class="lgm" role="menu" hidden>${LANGS.map(([c, n]) => `<li><button type="button" role="menuitem" data-lang="${c}" lang="${c}"${c === cur ? ' aria-current="true"' : ''}>${n}</button></li>`).join('')}</ul>`;
    acts.insertBefore(wrap, acts.firstChild);
    const btn = wrap.querySelector('.lg');
    const menu = wrap.querySelector('.lgm');
    const close = () => { menu.hidden = true; btn.setAttribute('aria-expanded', 'false'); };
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      menu.hidden = !menu.hidden;
      btn.setAttribute('aria-expanded', String(!menu.hidden));
    });
    document.addEventListener('click', (e) => { if (!wrap.contains(e.target)) close(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
    menu.addEventListener('click', (e) => {
      const b = e.target.closest('[data-lang]');
      if (!b) return;
      const lang = b.dataset.lang;
      close();
      if (lang === curLang()) return;
      setTransCookie(lang);
      location.reload();
    });
    // На телефон езиците са в мобилното меню (в хедъра няма място)
    const mi = document.querySelector('.mnav-inner');
    if (mi) {
      const ml = document.createElement('div');
      ml.className = 'mlang notranslate';
      ml.setAttribute('translate', 'no');
      ml.innerHTML = '<b>Превод / Translate</b><div>' + LANGS.map(([c, n]) => `<button type="button" data-lang="${c}" lang="${c}"${c === cur ? ' aria-current="true"' : ''}>${n}</button>`).join('') + '</div>';
      ml.addEventListener('click', (e) => {
        const b = e.target.closest('[data-lang]');
        if (!b || b.dataset.lang === curLang()) return;
        setTransCookie(b.dataset.lang);
        location.reload();
      });
      mi.appendChild(ml);
    }
    if (cur !== 'bg') loadTranslate();
  }
}
