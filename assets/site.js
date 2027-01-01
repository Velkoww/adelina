{
  const root = document.documentElement;
  const EN = root.lang === 'en';
  const T = (bg, en) => (EN ? en : bg);

  /* 1. Светла / тъмна тема с плавен преход и синхронизация на theme-color */
  const th = document.getElementById('th');
  const setMetaTheme = (theme) => {
    const m = document.querySelector('meta[name="theme-color"]');
    if (m) m.content = theme === 'dark' ? '#252323' : '#fbf8f5';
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

  /* 5. Въпросник */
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
    let qi = 0, qs = 0; const answers = [];
    const qdraw = () => {
      if (qi < QQ.length) {
        qb.innerHTML = `<div class="qbar"><i style="--qp:${qi / QQ.length}"></i></div><div class="qn">${T('Въпрос', 'Question')} ${qi + 1} ${T('от', 'of')} ${QQ.length}. ${T('През последните две седмици', 'Over the last two weeks')}</div><p class="qq">${QQ[qi]}</p><div class="qa">${QA.map((a, k) => `<button type="button" data-k="${k}">${a}</button>`).join('')}</div>`;
        if (qi) qb.insertAdjacentHTML('beforeend', '<button type="button" class="qlink" data-back>← ' + T('Предишен въпрос','Previous question') + '</button>');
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
      qb.innerHTML = `<div class="qbar"><i style="--qp:1"></i></div><div class="qr"><h3>${r[0]}</h3><p>${r[1]}</p><a class="btn" href="${T('/kontakt/', '/en/contact/')}#bk">${T('Запишете час', 'Book a session')}</a><button type="button" class="qlink" id="qre">${T('Отначало', 'Start over')}</button></div>`;
    };
    qb.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.id === 'qre') { qi = 0; qs = 0; answers.length = 0; }
      else if (b.hasAttribute('data-back') && qi) { qi--; qs -= answers.pop(); }
      else if (b.dataset.k) { answers.push(+b.dataset.k); qs += +b.dataset.k; qi++; }
      qdraw();
      const heading = qb.querySelector('.qq,h3');
      if (heading) { heading.tabIndex = -1; heading.focus({preventScroll:true}); heading.scrollIntoView({block:'nearest'}); }
    });
    qdraw();
  }

  /* 6. Форма за записване (достъпна валидация и honeypot) */
  const f = document.getElementById('f');
  const days = document.getElementById('days');
  const slots = document.getElementById('slots');
  if (f && days && slots) {
    const fn = document.getElementById('fn');
    const fp = document.getElementById('fp');
    const fm = document.getElementById('fm');
    const hp = document.getElementById('hp');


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

    const resetTime = document.createElement('button');
    resetTime.type = 'button';
    resetTime.className = 'qlink';
    resetTime.textContent = T('Изчистете предпочитания час и дата','Clear preferred date and time');
    resetTime.hidden = true;
    slots.after(resetTime);
    resetTime.onclick = () => {
      sd = sh = null;
      days.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed','false'));
      if (bkm) bkm.textContent = '';
      drawSlots();
      days.focus();
    };
    const drawSlots = () => {
      resetTime.hidden = !sd;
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
      sh = sh === +b.dataset.h ? null : +b.dataset.h;
      slots.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', sh !== null && x === b));
    });
    drawSlots();

    /* 6а. Три въпроса преди данните (структура по 21st „Appointment Intake Match“) */
    const IQ = [
      { k: 'topic', q: T('Какво ви води?', 'What brings you here?'), d: T('Изберете най-близкото. Така ще се подготвя за първия разговор.', 'Pick the closest one. It helps me prepare for our first conversation.'), c: [
        [T('Тревожност, паник атаки и страхове', 'Anxiety, panic attacks and fears')],
        [T('Депресивни състояния и емоционални трудности', 'Depressive states and emotional difficulties')],
        [T('Партньорски и семейни взаимоотношения', 'Couple and family relationships')],
        [T('Самооценка и перфекционизъм', 'Self-esteem and perfectionism')],
        [T('Асертивност и лични граници', 'Assertiveness and personal boundaries')],
        [T('Бърнаут и хроничен стрес', 'Burnout and chronic stress')],
        [T('Загуба, раздяла и житейски кризи', 'Loss, separation and life crises')],
        [T('Психологическа подкрепа при психиатрично лечение', 'Psychological support alongside psychiatric treatment')],
        [T('Друго / не съм сигурен(на)', 'Something else / not sure')],
      ] },
      { k: 'history', q: T('Били ли сте при психолог досега?', 'Have you seen a psychologist before?'), c: [
        [T('Това ще е първата ми среща с психолог', 'This will be my first time')],
        [T('Имал(а) съм терапия преди', 'I have had therapy before')],
        [T('Вече работя с Аделина', 'I already work with Adelina')],
      ] },
      { k: 'meet', q: T('Как предпочитате да се срещнем?', 'How would you like to meet?'), c: [
        [T('На живо в кабинета', 'In person at the office'), T('ул. „Гургулят“ № 2, до НДК', '2 Gurgulyat St., near NDK'), 0],
        [T('Онлайн', 'Online'), T('Видеоразговор от вкъщи или от друг град', 'Video call from home or another city'), 1],
        [T('Още не знам', 'Not sure yet'), T('Ще решим заедно по телефона', 'We will decide together on the phone'), -1],
      ] },
    ];
    const iqA = {};
    let iqStep = 0;
    const fmtWrap = f.querySelector('.fmt');
    const iq = document.createElement('div');
    iq.className = 'iq';
    iq.innerHTML = `<div class="iq-top"><p class="iq-p" aria-live="polite"></p><div class="iq-bar" aria-hidden="true"><i></i></div></div>` +
      IQ.map((s, i) => `<fieldset class="iq-s" data-i="${i}"${i ? ' hidden' : ''}><legend>${s.q}</legend>${s.d ? `<p class="iq-d">${s.d}</p>` : ''}<div class="iq-c">` +
        s.c.map((c, j) => `<label><input type="radio" name="iq_${s.k}" value="${j}"><span><b>${c[0]}</b>${c[1] ? `<small>${c[1]}</small>` : ''}</span></label>`).join('') +
        `</div></fieldset>`).join('') +
      `<div class="iq-nav"><button type="button" class="iq-back">${T('← Назад', '← Back')}</button><button type="button" class="btn iq-next" disabled>${T('Напред', 'Next')}</button></div>`;
    const iqSum = document.createElement('div');
    iqSum.className = 'iq-sum';
    iqSum.hidden = true;
    f.insertBefore(iqSum, f.firstChild.nextSibling);
    f.insertBefore(iq, iqSum);
    f.classList.add('iq-on');
    const iqP = iq.querySelector('.iq-p'), iqBar = iq.querySelector('.iq-bar i');
    const iqBack = iq.querySelector('.iq-back'), iqNext = iq.querySelector('.iq-next');
    const iqShow = () => {
      iq.querySelectorAll('.iq-s').forEach((x, i) => { x.hidden = i !== iqStep; });
      iqP.innerHTML = T(`Въпрос <b>${iqStep + 1}</b> от ${IQ.length}`, `Question <b>${iqStep + 1}</b> of ${IQ.length}`);
      iqBar.style.setProperty('--qp', String((iqStep + 1) / IQ.length));
      iqBack.style.visibility = iqStep ? 'visible' : 'hidden';
      iqNext.textContent = iqStep === IQ.length - 1 ? T('Към данните за връзка →', 'Continue to contact details →') : T('Напред →', 'Next →');
      iqNext.disabled = iqA[IQ[iqStep].k] == null;
    };
    const iqLabel = (k) => { const s = IQ.find((x) => x.k === k); return iqA[k] == null ? '' : s.c[iqA[k]][0]; };
    const iqFinish = () => {
      const meet = IQ[2].c[iqA.meet];
      if (fmtWrap && meet[2] >= 0) fmtWrap.querySelectorAll('input')[meet[2]].checked = true;
      const sess = meet[2] === 1 ? T('Онлайн сесия', 'Online session') : meet[2] === 0 ? T('Индивидуална сесия в кабинета', 'In-person session') : T('Сесия на живо или онлайн', 'In person or online session');
      const first = iqA.history === 0;
      iqSum.innerHTML = `<p class="iq-k">${T('Вашата заявка', 'Your request')}</p><h3>${sess}</h3>` +
        `<p class="iq-d">${first ? T('На първата среща ще поговорим какво ви води и как бихме могли да работим. Не е нужно да се подготвяте.', 'In the first session we will talk about what brings you here and how we could work together. No preparation needed.') : T('Ще продължим от там, докъдето сте стигнали.', 'We will continue from where you are now.')}</p>` +
        `<dl><div><dt>${T('Тема', 'Topic')}</dt><dd>${iqLabel('topic')}</dd></div>${meet[2] !== 1 ? `<div><dt>${T('Кабинет', 'Office')}</dt><dd>${T('ул. „Гургулят“ № 2, до НДК', '2 Gurgulyat St., near NDK')}</dd></div>` : ''}<div><dt>${T('Продължителност', 'Length')}</dt><dd>${T('60 минути', '60 minutes')}</dd></div><div><dt>${T('Цена', 'Price')}</dt><dd>40 €</dd></div></dl>` +
        (meet[2] !== 1 ? `<a class="iq-map" href="https://www.google.com/maps/dir/?api=1&amp;destination=%D1%83%D0%BB.+%D0%93%D1%83%D1%80%D0%B3%D1%83%D0%BB%D1%8F%D1%82+2%2C+%D0%A1%D0%BE%D1%84%D0%B8%D1%8F%2C+%D0%91%D1%8A%D0%BB%D0%B3%D0%B0%D1%80%D0%B8%D1%8F" target="_blank" rel="noopener">${T('Упътване до кабинета в Google Maps', 'Directions to the office in Google Maps')}</a>` : '') +
        `<button type="button" class="qlink iq-edit">${T('Промени отговорите', 'Change my answers')}</button>`;
      iq.hidden = true;
      iqSum.hidden = false;
      f.classList.remove('iq-on');
      fn.focus();
    };
    iq.addEventListener('change', (e) => {
      const r = e.target.closest('input[type=radio]');
      if (!r) return;
      iqA[IQ[iqStep].k] = +r.value;
      iqNext.disabled = false;
    });
    iqNext.addEventListener('click', () => {
      if (iqStep < IQ.length - 1) { iqStep++; iqShow(); const x = iq.querySelector(`.iq-s[data-i="${iqStep}"] input`); if (x) x.focus(); }
      else iqFinish();
    });
    iqBack.addEventListener('click', () => { if (iqStep) { iqStep--; iqShow(); } });
    iqSum.addEventListener('click', (e) => {
      if (!e.target.closest('.iq-edit')) return;
      iqStep = 0; iq.hidden = false; iqSum.hidden = true; f.classList.add('iq-on'); iqShow();
    });
    // A quick request never sends answers from the optional questionnaire.
    const clearAnswers = () => {
      Object.keys(iqA).forEach(key => delete iqA[key]);
      iq.querySelectorAll('input').forEach(input => { input.checked = false; });
      iqStep = 0;
    };
    const quickRequest = (format, moveFocus) => {
      clearAnswers();
      iq.hidden = true;
      iqSum.hidden = true;
      f.classList.remove('iq-on');
      f.classList.add('quick-request');
      const formats = fmtWrap.querySelectorAll('input');
      formats[format === 'online' ? 1 : 0].checked = true;
      if (moveFocus) fmtWrap.querySelector('input:checked').focus();
    };
    const iqReset = () => {
      clearAnswers();
      f.classList.remove('quick-request');
      iq.hidden = false;
      iqSum.hidden = true;
      f.classList.add('iq-on');
      iqShow();
    };
    const skip = document.createElement('button');
    skip.type = 'button';
    skip.className = 'qlink skip-intake';
    skip.textContent = T('Продължете без въпросник', 'Continue without questionnaire');
    skip.addEventListener('click', () => {
      const online = fmtWrap.querySelectorAll('input')[1].checked;
      quickRequest(online ? 'online' : 'office', true);
    });
    iq.prepend(skip);
    const restart = document.createElement('button');
    restart.type = 'button';
    restart.className = 'qlink restart-intake';
    restart.textContent = T('Към въпросника', 'Use the questionnaire');
    restart.addEventListener('click', () => { iqReset(); skip.focus(); });
    fmtWrap.after(restart);
    iqShow();
    const requestedFormat = new URLSearchParams(location.search).get('format');
    if (['online', 'office'].includes(requestedFormat)) quickRequest(requestedFormat, false);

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

    for (const field of [fn,fp,fe].filter(Boolean)) {
      const hint = document.createElement('small');
      hint.id = field.id + '-validation';
      hint.setAttribute('aria-live','polite');
      field.setAttribute('aria-describedby', [field.getAttribute('aria-describedby'),hint.id].filter(Boolean).join(' '));
      field.after(hint);
      const validate = () => {
        const bad = field === fp ? fp.value.replace(/\D/g,'').length < 9 :
          field === fn ? !fn.value.trim() : field.value.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(field.value.trim());
        field.setAttribute('aria-invalid',String(!!bad));
        hint.textContent = !bad ? '' : field === fp ? T('Въведете поне 9 цифри.','Enter at least 9 digits.') :
          field === fn ? T('Въведете име.','Enter a name.') : T('Проверете имейла.','Check your email.');
      };
      field.addEventListener('blur',validate);
      field.addEventListener('input',()=>{ if(field.value || hint.textContent || field.hasAttribute('aria-invalid')) validate(); });
    }
    f.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!iq.hidden || fs.disabled) return;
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
      let fmtVal = f.querySelector('input[name=fmt]:checked').value;
      if (iqA.meet === 2) fmtVal = T('На живо или онлайн (ще уточним)', 'In person or online (to be agreed)');
      const iqHead = [iqA.topic != null ? T('Тема: ', 'Topic: ') + iqLabel('topic') : '', iqA.history != null ? T('Опит с психолог: ', 'Experience with a psychologist: ') + iqLabel('history') : ''].filter(Boolean).join('\n');
      const msgVal = [iqHead, fm ? fm.value.trim() : ''].filter(Boolean).join('\n\n');
      const pr = sd ? `${DN[sd.getDay()]}, ${sd.getDate()} ${MN[sd.getMonth()]}${sh != null ? T(' около ', ' around ') + sh + ':00' : ''}` : '';
      const info = [n, p, em, fmtVal, pr, msgVal, T('40 € · 60 минути. Часът подлежи на потвърждение.', '€40 · 60 minutes. Appointment subject to confirmation.')];
      if (!confirm(info.filter(Boolean).join('\n') + '\n\n' + T('Да изпратя ли заявката?', 'Send this request?'))) return;
      fs.disabled = true;
      const label = fs.textContent;
      fs.textContent = T('Изпращане…', 'Sending…');
      try {
        const r = await fetch('/api/zayavka', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ lang: EN ? 'en' : 'bg', name: n, phone: p, email: em, format: fmtVal, preferred: pr, message: msgVal, consent: true, website: hp ? hp.value : '' }),
        });
        const d = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(d.error || 'send_failed');
        done.innerHTML = EN
          ? `<div class="ck">✓</div><h3>Thank you, ${esc(n)}!</h3><p>Your request (${esc(fmtVal.toLowerCase())})${pr ? ' with preferred time <b>' + esc(pr) + '</b>' : ''} has been sent.</p><p>I will call you on ${esc(p)}. We will agree on the exact date and time during the call.</p><button type="button" id="again">New request</button>`
          : `<div class="ck">✓</div><h3>Благодаря, ${esc(n)}!</h3><p>Заявката ви (${fmtVal.toLowerCase()})${pr ? ' с удобно време <b>' + esc(pr) + '</b>' : ''} е изпратена.</p><p>Ще ви се обадя на ${esc(p)}. Датата и часът на посещението ще уточним в разговора.</p><button type="button" id="again">Нова заявка</button>`;
        f.hidden = true;
        done.hidden = false;
        f.reset();
        iqReset();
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

  /* 6б. Отзиви: целият текст се вижда; всяка карта се чете като „отзив, 3 от 7“ */
  if (rl) {
    const cards = [...rl.querySelectorAll('.rc')];
    cards.forEach((c, i) => {
      c.setAttribute('role', 'group');
      c.setAttribute('aria-roledescription', T('отзив', 'review'));
      c.setAttribute('aria-label', T(`${i + 1} от ${cards.length}`, `${i + 1} of ${cards.length}`));
    });
  }

  /* 6г. Отзиви от сайта: одобрените се добавят към реда с отзиви; формата праща нов отзив за одобрение */
  if (rl) {
    fetch('/api/otzivi').then((r) => (r.ok ? r.json() : [])).then((list) => {
      if (!Array.isArray(list) || !list.length) return;
      const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
      rl.insertAdjacentHTML('afterbegin', list.map((v) => `<figure class="rc"><q>${esc(v.text)}</q><figcaption class="who"><i>${esc(v.name.trim()[0] || '•')}</i><span>${esc(v.name)}<br>${T('Отзив от сайта', 'Review on this site')}</span></figcaption></figure>`).join(''));
      const cards = [...rl.querySelectorAll('.rc')];
      cards.forEach((c, i) => {
        c.setAttribute('role', 'group');
        c.setAttribute('aria-roledescription', T('отзив', 'review'));
        c.setAttribute('aria-label', T(`${i + 1} от ${cards.length}`, `${i + 1} of ${cards.length}`));
      });
    }).catch(() => {});
  }
  const rvd = document.getElementById('rvd');
  const rvf = document.getElementById('rvf');
  if (rvd && rvf && typeof rvd.showModal === 'function') {
    const msgEl = document.getElementById('rvmsg');
    document.querySelectorAll('[data-rv-open]').forEach((b) => b.addEventListener('click', () => { rvd.showModal(); rvf.querySelector('#rvn').focus(); }));
    rvd.querySelector('[data-rv-close]').addEventListener('click', () => rvd.close());
    rvd.addEventListener('click', (e) => { if (e.target === rvd) rvd.close(); });
    rvf.addEventListener('submit', async (e) => {
      e.preventDefault();
      const f = new FormData(rvf);
      const data = { name: f.get('name'), rating: Number(f.get('rating')), text: f.get('text'), consent: f.get('consent') === 'on', website: f.get('website'), lang: EN ? 'en' : 'bg' };
      const bad = !String(data.name || '').trim() ? '#rvn' : String(data.text || '').trim().length < 10 ? '#rvt' : !data.consent ? '[name=consent]' : '';
      rvf.querySelectorAll('[aria-invalid]').forEach((x) => x.removeAttribute('aria-invalid'));
      if (bad) {
        const el = rvf.querySelector(bad); el.setAttribute('aria-invalid', 'true'); el.focus();
        msgEl.textContent = bad === '#rvn' ? T('Моля, напишете име или инициали.', 'Please enter a name or initials.')
          : bad === '#rvt' ? T('Моля, напишете поне едно изречение.', 'Please write at least one sentence.')
          : T('Моля, отбележете съгласието за публикуване.', 'Please tick the consent box.');
        msgEl.className = 'rvmsg err'; return;
      }
      const btn = rvf.querySelector('[type=submit]'); btn.disabled = true;
      msgEl.className = 'rvmsg'; msgEl.textContent = T('Изпращане…', 'Sending…');
      try {
        const r = await fetch('/api/otziv', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) });
        const j = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(j.error || T('Отзивът не беше изпратен. Опитайте отново.', 'The review was not sent. Please try again.'));
        rvf.reset(); msgEl.textContent = '';
        // Изглед „Благодарим“ вместо формата; при следващо отваряне формата е отново празна
        const ty = document.createElement('div');
        ty.className = 'rvty';
        ty.innerHTML = `<h2 tabindex="-1">${T('Благодарим!', 'Thank you!')}</h2><p>${T('Отзивът ще се появи на сайта, след като Аделина го прегледа.', 'Your review will appear on the site once Adelina has read it.')}</p><button class="btn primary" type="button">${T('Затвори', 'Close')}</button>`;
        rvf.hidden = true; rvd.append(ty); ty.querySelector('h2').focus();
        ty.querySelector('button').addEventListener('click', () => rvd.close());
        rvd.addEventListener('close', () => { ty.remove(); rvf.hidden = false; }, { once: true });
      } catch (err) { msgEl.className = 'rvmsg err'; msgEl.textContent = err.message; }
      finally { btn.disabled = false; }
    });
  }

  /* 6в. Картата на Google се зарежда чак след клик (дотогава Google не получава нищо) */
  document.querySelectorAll('.map[data-src]').forEach((m) => {
    const b = m.querySelector('.map-on');
    if (!b) return;
    b.addEventListener('click', () => {
      const f = document.createElement('iframe');
      f.src = m.dataset.src;
      f.title = m.dataset.title || '';
      f.referrerPolicy = 'no-referrer-when-downgrade';
      m.replaceChildren(f);
      f.focus();
    });
  });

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
  // Mental-health topics, the questionnaire, journal, booking and reviews must not
  // be sent to a third-party analytics provider. This is a conservative allowlist,
  // not a substitute for reviewing the GA property and consent with the site owner.
  const GA_PATHS = new Set(['/', '/en/', '/za-men/', '/en/about/', '/tseni/', '/en/prices/', '/uslugi/', '/en/services/']);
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
    if (!GA_ID || gaLoaded || !GA_PATHS.has(location.pathname)) return;
    window['ga-disable-' + GA_ID] = false;
    gaLoaded = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'granted' });
    window.gtag('js', new Date());
    window.gtag('config', GA_ID, {
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      page_location: location.origin + location.pathname,
      page_referrer: '',
    });
    const sc = document.createElement('script');
    sc.async = true;
    sc.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(GA_ID);
    document.head.appendChild(sc);
  };
  const clearGA = () => {
    if (GA_ID) window['ga-disable-' + GA_ID] = true;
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
    ['/kontakt/', '/en/contact/'], ['/poveritelnost/', '/en/privacy/'], ['/biskvitki/', '/en/cookies/'], ['/instrumenti/', '/en/tools/']];
  const acts = document.querySelector('header .acts');
  if (acts) {
    const path = location.pathname.replace(/index\.html$/, '');
    const pair = PAIRS.find(([bg, en]) => (EN ? en : bg) === path);
    // Първо: страницата на другия език от <link rel="alternate" hreflang> (напр. подстраниците на услугите)
    const alt = document.querySelector(`link[rel="alternate"][hreflang="${EN ? 'bg' : 'en'}"]`);
    const altPath = alt ? new URL(alt.href).pathname : '';
    const target = altPath && altPath !== path ? altPath : pair ? (EN ? pair[0] : pair[1]) : (EN ? '/' : '/en/');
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

// Use the canonical address only, without campaign parameters or fragments.
{
  const actions = document.querySelector('[data-article-actions]');
  if (actions) {
    const url = document.querySelector('link[rel="canonical"]').href;
    const status = actions.querySelector('[role="status"]');
    const share = actions.querySelector('[data-share]');
    share.hidden = !navigator.share;
    share.addEventListener('click', async () => {
      try { await navigator.share({ title: document.title, url }); }
      catch (err) { if (err.name !== 'AbortError') status.textContent = 'Можете да копирате връзката.'; }
    });
    actions.querySelector('[data-copy]').addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(url);
        status.textContent = 'Връзката е копирана.';
      } catch {
        const field = actions.querySelector('input');
        field.hidden = false;
        field.value = url;
        field.select();
      }
    });
    actions.hidden = false;
  }
}

// Keep the original service link usable when scripts are disabled.
{
  const en = document.documentElement.lang === 'en';
  const base = en ? '/en/services/' : '/uslugi/';
  const topics = en ? [
    ['anxiety','Anxiety, panic attacks and fears'],
    ['low-mood','Depressive states and emotional difficulties'],
    ['relationships','Couple and family relationships'],
    ['self-esteem','Self-esteem and perfectionism'],
    ['assertiveness','Assertiveness and personal boundaries'],
    ['burnout','Burnout and chronic stress'],
    ['loss','Loss, separation and life crises']
  ] : [
    ['trevozhnost','Тревожност, паник атаки и страхове'],
    ['depresivni-sastoyaniya','Депресивни състояния и емоционални трудности'],
    ['vzaimootnosheniya','Партньорски и семейни взаимоотношения'],
    ['samootsenka','Самооценка и перфекционизъм'],
    ['lichni-granitsi','Асертивност и лични граници'],
    ['pregaryane','Бърнаут и хроничен стрес'],
    ['zaguba-razdyala','Загуба, раздяла и житейски кризи']
  ];
  const services = en ? [
    [base, 'All services'], ['/en/services/online/', 'Online psychologist'],
    ['/en/services/psychiatric-treatment/', 'Support alongside psychiatric treatment'], ['/en/about/#methods','Methods']
  ] : [
    [base, 'Всички услуги'], ['/uslugi/online/', 'Онлайн психолог'],
    ['/uslugi/psihiatrichno-lechenie/', 'Подкрепа при психиатрично лечение'],
    ['/za-men/#metodi','Методи']
  ];
  document.querySelectorAll('.links,.mnav').forEach(nav => {
    const link = nav.querySelector('a[href="' + base + '"]');
    if (!link) return;
    const menu = document.createElement('details');
    menu.className = 'topic-menu';
    const title = document.createElement('summary');
    title.textContent = en ? 'Topics' : 'Състояния';
    const panel = document.createElement('div');
    panel.className = 'topic-panel';
    const group = (name, items) => {
      const col = document.createElement('div');
      const heading = document.createElement('strong');
      heading.textContent = name;
      col.append(heading);
      for (const [url, label] of items) {
        const a = document.createElement('a');
        a.href = url;
        a.textContent = label;
        if (url === location.pathname) a.setAttribute('aria-current','page');
        col.append(a);
      }
      panel.append(col);
    };
    group(en ? 'Topics' : 'Състояния',topics.map(([slug,label])=>[base+slug+'/',label]));
    group(en ? 'Services' : 'Услуги',services);
    menu.append(title,panel);
    link.replaceWith(menu);
    document.addEventListener('click',e => {
      if (!menu.contains(e.target) || e.target.closest('a')) menu.open = false;
    });
    menu.addEventListener('focusout',e => {
      if (e.relatedTarget && !menu.contains(e.relatedTarget)) menu.open = false;
    });
    menu.addEventListener('keydown',e => {
      if (menu.open && e.key === 'Escape') {
        e.stopPropagation();
        menu.open = false;
        title.focus();
      }
    });
  });
}

// Navigation, reading and contact controls.
(() => {
  const $ = sel => document.querySelector(sel);
  const en = document.documentElement.lang === 'en';
  const t = (bg, english) => en ? english : bg;
  function make(tag, label, cls) {
    const n = document.createElement(tag);
    if (label) n.textContent = label;
    if (cls) n.className = cls;
    return n;
  }
  function button(label, fn) {
    const b = make('button',label,'utility');
    b.type = 'button';
    b.onclick = fn;
    return b;
  }
  const main = $('main');
  if (!main) return;
  const top = button('↑', () => {
    window.scrollTo(0,0);
    main.tabIndex = -1;
    main.focus({preventScroll:true});
  });
  top.classList.add('go-up');
  top.setAttribute('aria-label', t('Към началото на страницата','Back to top'));
  document.body.append(top);
  const article = $('.art-body');
  const progress = make('div','','reading-line');
  if (article) document.body.append(progress);
  function update() {
    top.hidden = scrollY < innerHeight || !!document.querySelector('input:focus,textarea:focus,dialog[open],#mn[aria-expanded=true]');
    if (article) {
      const r = article.getBoundingClientRect();
      progress.style.transform = 'scaleX(' + Math.max(0,Math.min(1,(innerHeight-r.top)/r.height)) + ')';
    }
  }
  for(const event of ['scroll','resize','focusin','focusout','click']) window.addEventListener(event,update,{passive:true});
  update();
  if (article) {
    const tools = $('[data-article-actions]') || article.querySelector('.wrap');
    tools.append(button('Печат / PDF',()=>window.print()));
    const key = 'read:'+location.pathname;
    const mark = button('Запомни мястото на това устройство',()=>{
      try {
        if (localStorage.getItem(key)) localStorage.removeItem(key);
        else localStorage.setItem(key,String(Math.round(scrollY)));
        sync();
      } catch { mark.textContent='Съхранението е недостъпно'; }
    });
    const resume = button('Продължете четенето',()=>window.scrollTo(0,Number(resume.dataset.y)));
    function sync(){
      const y = localStorage.getItem(key);
      resume.hidden = y === null;
      resume.dataset.y = y || '0';
      mark.textContent = y === null ? 'Запомни мястото на това устройство' : 'Изтрий отметката';
    }
    try {
      sync();
      const bar=make('div','','utilities');
      bar.append(resume,mark);
      article.querySelector('.wrap').prepend(bar);
    } catch {}
  }
  const cards = [...document.querySelectorAll('.alist .ar')];
  if (location.pathname==='/statii/' && cards.length) {
    const bar=make('div','','utilities search-bar');
    const search=make('input'), topics=make('div','','journal-topics'), count=make('span');
    count.setAttribute('role','status');
    topics.setAttribute('role','group');
    topics.setAttribute('aria-label','Теми');
    search.type='search';
    search.placeholder='Търсене в статиите';
    search.setAttribute('aria-label',search.placeholder);
    const topic = c => c.querySelector('.tp')?.textContent.trim() || '';
    const names=['', ...new Set(cards.map(topic).filter(Boolean))];
    const initial=new URLSearchParams(location.search).get('tema');
    let active=names.includes(initial) ? initial : '';
    names.forEach(name => topics.append(button(name || 'Всички',()=>{active=name;draw();})));
    function draw(){
      const term=search.value.trim().toLowerCase();
      [...topics.children].forEach((el,i)=>el.setAttribute('aria-pressed',String(names[i]===active)));
      $('.alist').classList.toggle('filtered',Boolean(term||active));
      let n=0;
      for(const c of cards){
        c.hidden = Boolean(active && active!==topic(c)) || !c.textContent.toLowerCase().includes(term);
        if (!c.hidden) n++;
      }
      count.textContent=n ? 'Показани статии: '+n : 'Няма съвпадения. Пробвайте друга дума или тема.';
    }
    search.oninput=draw;
    bar.append(topics,search,button('Изчисти',()=>{search.value=active='';draw();search.focus();}),count);
    $('.alist').before(bar);
    draw();
  }
  const map=$('.map[data-src]');
  if(map){
    const address='ул. „Гургулят“ № 2, София';
    const q=encodeURIComponent(address);
    const bar=make('div','','utilities');
    const status=make('span');
    status.setAttribute('role','status');
    for (const [label,url] of [['Google Maps','https://www.google.com/maps/dir/?api=1&destination='+q],['Waze','https://waze.com/ul?q='+q],['Apple Maps','https://maps.apple.com/?daddr='+q]]){
      const a=make('a',label,'utility');
      a.href=url; a.target='_blank'; a.rel='noopener noreferrer';
      bar.append(a);
    }
    function copy(label,value){
      bar.append(button(label,async()=>{
        try {await navigator.clipboard.writeText(value);status.textContent=t('Копирано: ','Copied: ')+value;}
        catch {window.prompt(label,value);}
      }));
    }
    copy(t('Копирайте адреса','Copy address'),address);
    const tel=$('a[href^="tel:"]');
    if(tel) copy(t('Копирайте телефона','Copy phone'),tel.getAttribute('href').slice(4));
    bar.append(status);
    map.before(bar);
  }
})();
