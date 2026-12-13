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

    f.addEventListener('submit', (e) => {
      e.preventDefault();
      if (hp && hp.value.trim()) return; /* honeypot защита срещу ботове */
      const n = fn.value.trim();
      const p = fp.value.trim();
      const badName = !n;
      const badPhone = p.replace(/\D/g, '').length < 9;

      fn.setAttribute('aria-invalid', badName ? 'true' : 'false');
      fp.setAttribute('aria-invalid', badPhone ? 'true' : 'false');

      if (badName || badPhone) {
        ok.style.display = 'block';
        ok.textContent = badName && badPhone
          ? 'Моля, попълнете име и валиден телефон.'
          : badName
            ? 'Моля, попълнете вашето име.'
            : 'Моля, въведете валиден телефонен номер (поне 9 цифри).';
        (badName ? fn : fp).focus();
        return;
      }

      ok.style.display = 'none';
      fn.removeAttribute('aria-invalid');
      fp.removeAttribute('aria-invalid');
      const fmtVal = f.querySelector('input[name=fmt]:checked').value;
      const pr = sd ? `${DN[sd.getDay()]}, ${sd.getDate()} ${MN[sd.getMonth()]}${sh != null ? ' около ' + sh + ':00' : ''}` : '';
      done.innerHTML = `<div class="ck">✓</div><h3>Благодаря, ${esc(n)}!</h3><p>Получих заявката ви (${fmtVal.toLowerCase()})${pr ? ' с удобно време <b>' + pr + '</b>' : ''}.</p><p>Ще ви се обадя на ${esc(p)}. Датата и часът на посещението ще уточним в разговора.</p><p class="demo">Демо: в готовия сайт заявката ще пристига директно при Аделина.</p><button type="button" id="again">Нова заявка</button>`;
      f.hidden = true;
      done.hidden = false;
      f.reset();
      sd = null;
      sh = null;
      days.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', 'false'));
      if (bkm) bkm.textContent = '';
      drawSlots();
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
}
