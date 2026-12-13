{
  const root = document.documentElement;
  const EN = root.lang === 'en';
  const T = (bg, en) => (EN ? en : bg);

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
      th.setAttribute('aria-label', next === 'system' ? T('Тема според устройството', 'Theme follows your device') : next === 'dark' ? T('Включена е тъмна тема', 'Dark theme on') : T('Включена е светла тема', 'Light theme on'));
      th.title = next === 'system' ? T('Автоматична тема (според устройството)', 'Automatic theme (device)') : next === 'dark' ? T('Тъмна тема', 'Dark theme') : T('Светла тема', 'Light theme');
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
      mn.setAttribute('aria-label', T('Отвори меню', 'Open menu'));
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
        mn.setAttribute('aria-label', T('Затвори меню', 'Close menu'));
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
    const ph = [[T('Вдишайте…', 'Breathe in…'), 1.7, 4], [T('Задръжте', 'Hold'), 1.7, 4], [T('Издишайте бавно…', 'Breathe out slowly…'), 1, 6]];
    const stopBreath = () => {
      clearTimeout(tm);
      clearInterval(tick);
      tm = null;
      tick = null;
      bc.style.transitionDuration = '.6s';
      bc.style.transform = 'scale(1)';
      bw.textContent = T('Готови ли сте?', 'Ready?');
      if (bn) bn.textContent = '';
      bb.textContent = T('Започни упражнението', 'Start the exercise');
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
        bb.textContent = T('Спри', 'Stop');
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
    const QQ = EN ? [
      'I find it hard to relax and stop thinking about my problems.',
      'I feel tired, even after resting.',
      'Things I used to enjoy no longer make me happy.',
      'My sleep is restless or interrupted.',
      'I feel I have no one to talk to.'
    ] : [
      'Трудно ми е да се отпусна и да спра да мисля за проблемите.',
      'Чувствам се уморен/а, дори след като съм почивал/а.',
      'Неща, които преди ми харесваха, вече не ме радват.',
      'Сънят ми е неспокоен или прекъсва.',
      'Имам усещането, че няма с кого да споделя.'
    ];
    const QA = EN ? ['Rarely', 'Sometimes', 'Often'] : ['Рядко', 'Понякога', 'Често'];
    let qi = 0, qs = 0;
    const qdraw = () => {
      if (qi < QQ.length) {
        qb.innerHTML = `<div class="qbar"><i style="width:${(qi / QQ.length) * 100}%"></i></div><div class="qn">${T('Въпрос', 'Question')} ${qi + 1} ${T('от', 'of')} ${QQ.length} · ${T('През последните две седмици', 'Over the last two weeks')}</div><p class="qq">${QQ[qi]}</p><div class="qa">${QA.map((a, k) => `<button type="button" data-k="${k}">${a}</button>`).join('')}</div>`;
        return;
      }
      const r = EN ? (qs <= 3
        ? ['You seem to be coping well', 'Still, if something is weighing on you, a conversation can help you sort it out.', 'First consultation for support (after the short test)']
        : qs <= 6
          ? ['You are carrying quite a lot of tension', 'This is a common reaction during a demanding period. Talking to a psychologist can help you find a way to ease it before it builds up.', 'Tension and stress (after the short test)']
          : ['It seems things are hard for you', 'You do not have to cope alone. Book a session or call me – we will find time to talk. If you have thoughts of harming yourself, call 112 right away.', 'High tension and anxiety (after the short test)'])
        : qs <= 3
        ? ['Изглежда се справяте добре', 'Все пак, ако нещо ви тежи, един разговор може да ви помогне да го подредите.', 'Първа консултация за подкрепа']
        : qs <= 6
          ? ['Носите доста напрежение', 'Това е честа реакция при натоварен период. Разговорът с психолог може да ви помогне да намерите начин да го облекчите, преди да се натрупа.', 'Напрежение и стрес (след краткия тест)']
          : ['Изглежда, че ви е трудно', 'Не е нужно да се справяте сами. Запишете час или ми се обадете – ще намерим време да поговорим. Ако имате мисли да си навредите, обадете се веднага на 112.', 'Повишено напрежение и тревожност (след краткия тест)'];
      qb.innerHTML = `<div class="qbar"><i style="width:100%"></i></div><div class="qr"><h3>${r[0]}</h3><p>${r[1]}</p><a class="btn" href="${T('/kontakt/', '/en/contact/')}?tema=${encodeURIComponent(r[2])}">${T('Запишете час', 'Book a session')}</a><button type="button" class="qlink" id="qre">${T('Отначало', 'Start over')}</button></div>`;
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
        fm.value = T(`Интересувам се от консултация във връзка с: ${tema.trim()}`, `I am interested in a consultation about: ${tema.trim()}`);
      }
    } catch (e) {}

    const DN = EN ? ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] : ['нд', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'];
    const MN = EN ? ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'] : ['януари', 'февруари', 'март', 'април', 'май', 'юни', 'юли', 'август', 'септември', 'октомври', 'ноември', 'декември'];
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
        slots.innerHTML = `<p class="no">${T('Изберете ден, за да видите часовете.', 'Choose a day to see the times.')}</p>`;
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
      if (badName) errs.push(T('вашето име', 'your name'));
      if (badPhone) errs.push(T('валиден телефон (поне 9 цифри)', 'a valid phone number (at least 9 digits)'));
      if (badEmail) errs.push(T('валиден имейл или оставете полето празно', 'a valid email or leave it empty'));
      if (errs.length || badConsent) {
        ok.style.display = 'block';
        ok.textContent = errs.length ? T('Моля, попълнете ', 'Please enter ') + errs.join(', ') + '.' : T('Моля, отбележете съгласието за обработка на данните.', 'Please tick the consent box.');
        (badName ? fn : badPhone ? fp : badEmail ? fe : fc).focus();
        return;
      }

      ok.style.display = 'none';
      const fmtVal = f.querySelector('input[name=fmt]:checked').value;
      const pr = sd ? `${DN[sd.getDay()]}, ${sd.getDate()} ${MN[sd.getMonth()]}${sh != null ? T(' около ', ' around ') + sh + ':00' : ''}` : '';
      fs.disabled = true;
      const label = fs.textContent;
      fs.textContent = T('Изпращане…', 'Sending…');
      try {
        const r = await fetch('/api/zayavka', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ lang: EN ? 'en' : 'bg', name: n, phone: p, email: em, format: fmtVal, preferred: pr, message: fm ? fm.value.trim() : '', consent: true, website: hp ? hp.value : '' }),
        });
        const d = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(d.error || 'send_failed');
        done.innerHTML = EN
          ? `<div class="ck">✓</div><h3>Thank you, ${esc(n)}!</h3><p>Your request (${esc(fmtVal.toLowerCase())})${pr ? ' with preferred time <b>' + esc(pr) + '</b>' : ''} has been sent.</p><p>I will call you on ${esc(p)}. We will agree on the exact date and time during the call.</p><button type="button" id="again">New request</button>`
          : `<div class="ck">✓</div><h3>Благодаря, ${esc(n)}!</h3><p>Заявката ви (${fmtVal.toLowerCase()})${pr ? ' с удобно време <b>' + esc(pr) + '</b>' : ''} е изпратена.</p><p>Ще ви се обадя на ${esc(p)}. Датата и часът на посещението ще уточним в разговора.</p><button type="button" id="again">Нова заявка</button>`;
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
        ok.textContent = (!EN && err && err.message && err.message !== 'send_failed' && !/fetch/i.test(err.message))
          ? err.message
          : T('Заявката не можа да бъде изпратена. Моля, опитайте отново или се обадете на 088 507 0842.', 'The request could not be sent. Please try again or call +359 88 507 0842.');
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
    b.setAttribute('aria-label', T('Бисквитки', 'Cookies'));
    b.innerHTML = EN
      ? '<p>This site uses essential cookies to work. With your consent we also use Google Analytics to understand how the site is used. <a href="/en/cookies/">More about cookies</a></p><div class="cc-b"><button type="button" class="n">Decline</button><button type="button" class="y">Accept</button></div>'
      : '<p>Сайтът използва задължителни бисквитки, за да работи. С ваше съгласие ползваме и Google Analytics, за да разберем как се използва сайтът. <a href="/biskvitki/">Повече за бисквитките</a></p><div class="cc-b"><button type="button" class="n">Отказвам</button><button type="button" class="y">Приемам</button></div>';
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

  /* 9. Превключване БГ / EN – бутон към съответната страница на другия език */
  const PAIRS = [['/', '/en/'], ['/uslugi/', '/en/services/'], ['/za-men/', '/en/about/'], ['/tseni/', '/en/prices/'],
    ['/kontakt/', '/en/contact/'], ['/poveritelnost/', '/en/privacy/'], ['/biskvitki/', '/en/cookies/']];
  const acts = document.querySelector('header .acts');
  if (acts) {
    const path = location.pathname.replace(/index\.html$/, '');
    const pair = PAIRS.find(([bg, en]) => (EN ? en : bg) === path);
    const target = pair ? (EN ? pair[0] : pair[1]) : (EN ? '/' : '/en/');
    const a = document.createElement('a');
    a.className = 'ib lg';
    a.href = target;
    a.hreflang = EN ? 'bg' : 'en';
    a.lang = EN ? 'bg' : 'en';
    a.textContent = EN ? 'БГ' : 'EN';
    a.title = EN ? 'Български' : 'English';
    a.setAttribute('aria-label', EN ? 'Български' : 'English version');
    acts.insertBefore(a, acts.firstChild);
  }
}
