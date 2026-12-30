/* Движок сайта: собирает страницы из data.js и управляет анимациями.
   Для обычных правок этот файл трогать не нужно. */
(() => {
  'use strict';

  const P = window.PORTFOLIO;
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const page = document.body.dataset.page;
  const EASE = 'cubic-bezier(.76,0,.24,1)';
  const store = {
    get(k) { try { return sessionStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { sessionStorage.setItem(k, v); } catch { /* недоступно */ } },
    del(k) { try { sessionStorage.removeItem(k); } catch { /* недоступно */ } }
  };

  const NAV = [
    { href: 'index.html', label: 'Главная', page: 'home' },
    { href: 'works.html', label: 'Работы', page: 'works' },
    { href: 'about.html', label: 'Обо мне', page: 'about' },
    { href: 'contact.html', label: 'Контакты', page: 'contact' }
  ];

  /* ---------- Обложки ---------- */
  let uid = 0;
  function art(colors, variant) {
    const [base, mid, light] = colors || ['#041d17', '#127256', '#e5c588'];
    const id = 'art' + (uid++);
    const line = (d, o) => `<path d="${d}" fill="none" stroke="${light}" stroke-opacity="${o}" stroke-width="1.2"/>`;
    const range = n => [...Array(n).keys()];
    const shapes = [
      () => range(11).map(k => `<circle cx="560" cy="240" r="${36 + k * 42}" fill="none" stroke="${light}" stroke-opacity="${(.6 - k * .045).toFixed(2)}"/>`).join('') + `<circle cx="560" cy="240" r="34" fill="${light}"/>`,
      () => range(18).map(k => line(`M-20 ${150 + k * 22} C 180 ${20 + k * 26}, 420 ${420 + k * 8}, 820 ${120 + k * 24}`, .16 + (k % 4) * .1)).join(''),
      () => `<circle cx="500" cy="260" r="160" fill="url(#${id}o)"/>` + range(5).map(k => `<ellipse cx="500" cy="260" rx="${230 + k * 34}" ry="${58 + k * 20}" transform="rotate(${-18 + k * 4} 500 260)" fill="none" stroke="${light}" stroke-opacity=".3"/>`).join(''),
      () => range(8).map(k => { const w = 340 - k * 40; return line(`M${480 - w} 620 V${90 + k * 46 + w * .55} A${w} ${w * .9} 0 0 1 ${480 + w} ${90 + k * 46 + w * .55} V620`, .2 + k * .08); }).join(''),
      () => range(19).map(k => line(`M400 210 L${-500 + k * 100} 620`, .3)).join('') + range(9).map(k => line(`M0 ${250 + k * k * 5.6} H800`, .3)).join('') + `<circle cx="400" cy="200" r="86" fill="url(#${id}o)"/>`,
      () => range(12).map(k => `<ellipse cx="450" cy="280" rx="70" ry="250" transform="rotate(${k * 15} 450 280)" fill="${mid}" fill-opacity=".07" stroke="${light}" stroke-opacity=".34"/>`).join('')
    ];
    return `<svg viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="${id}b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${base}"/><stop offset="1" stop-color="${mid}"/></linearGradient>
        <radialGradient id="${id}g"><stop offset="0" stop-color="${mid}"/><stop offset="1" stop-color="${mid}" stop-opacity="0"/></radialGradient>
        <linearGradient id="${id}o" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${light}"/><stop offset=".6" stop-color="${mid}"/><stop offset="1" stop-color="${base}"/></linearGradient>
      </defs>
      <rect width="800" height="600" fill="url(#${id}b)"/>
      <circle cx="600" cy="140" r="420" fill="url(#${id}g)"/>
      ${shapes[variant % shapes.length]()}
    </svg>`;
  }

  // шахматная доска в перспективе: для кейса с pattern: "board"
  function board([base, mid, light]) {
    const point = (col, row) => { const y = 150 + row * row * 6.2 + row * 6; const half = 190 + (y - 150) * .9; return `${400 - half + col * half / 4},${y}`; };
    let cells = '';
    for (let row = 0; row < 7; row++) for (let col = 0; col < 8; col++) {
      cells += `<polygon points="${point(col, row)} ${point(col + 1, row)} ${point(col + 1, row + 1)} ${point(col, row + 1)}" fill="${(row + col) % 2 ? mid : light}"/>`;
    }
    return `<svg viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="800" height="600" fill="${base}"/>${cells}</svg>`;
  }

  const indexOfCase = c => P.cases.indexOf(c);
  const media = (c, src = c.cover, variant = indexOfCase(c)) =>
    `<div class="media">${c.pattern === 'board' ? board(c.colors) : art(c.colors, variant)}${src ? `<img src="${esc(src)}" alt="${esc(c.title)}" data-fallback>` : ''}</div>`;
  const caseUrl = c => `case.html?id=${encodeURIComponent(c.id)}`;

  /* ---------- Повторяющиеся блоки ---------- */
  const backdrop = key => {
    const src = P.backgrounds?.[key];
    return src ? `<div class="bg" aria-hidden="true" style="background-image:url('${esc(src)}')"></div>` : '';
  };

  function portrait() {
    return `<figure class="portrait" data-reveal>
      <div class="portrait-frame">
        <div class="portrait-empty"><span class="mono">${esc(P.initials)}</span><b>Здесь будет ваше фото</b><small>images/photo.jpg</small></div>
        <img class="portrait-img" width="612" height="409" alt="${esc(P.photoAlt || P.name)}" data-photo>
      </div>
    </figure>`;
  }

  function socials() {
    const filled = P.socials.filter(s => s.url);
    return filled.length ? filled : P.socials;
  }

  // значки соцсетей; выбираются по названию из data.js, для незнакомого названия — значок ссылки
  const stroke = 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';
  const ICONS = {
    telegram: '<path d="M21.94 4.3 18.7 19.57c-.24 1.08-.88 1.34-1.78.83l-4.92-3.62-2.37 2.28c-.26.26-.48.48-.99.48l.35-5 9.12-8.24c.4-.35-.09-.55-.61-.2L6.23 13.2l-4.86-1.52c-1.06-.33-1.08-1.06.22-1.56l18.99-7.32c.88-.33 1.65.2 1.36 1.5z"/>',
    instagram: `<g ${stroke}><rect x="3" y="3" width="18" height="18" rx="5.5"/><circle cx="12" cy="12" r="4.2"/></g><circle cx="17.3" cy="6.7" r="1.3"/>`,
    whatsapp: `<path ${stroke} d="M3 21l1.4-4.6A9 9 0 1 1 7.7 19.600z"/><path d="M9 7.400c.35-.2.75-.1.9.25l.95 2.25c.1.25.05.5-.15.75l-.6.7c.8 1.550 2.050 2.750 3.600 3.500l.700-.850c.200-.250.500-.300.800-.200l2.150 1.050c.300.150.400.400.300.750-.250 1-1.250 1.700-2.250 1.650-3.750-.200-7.400-3.850-7.550-7.600 0-.950.450-1.800 1.150-2.250z"/>`,
    behance: `<path ${stroke} d="M2.500 5.500H7a3.250 3.250 0 0 1 0 6.500H2.500zm0 6.500h5a3.250 3.250 0 0 1 0 6.500h-5zM14 14h7.500a3.750 3.750 0 1 0-1.100 2.900M15 6.500h5"/>`,
    github: '<path d="M12 .5a12 12 0 0 0-3.8 23.400c.6.1.8-.26.8-.58v-2.050c-3.340.73-4.040-1.610-4.040-1.610-.55-1.390-1.340-1.760-1.340-1.760-1.090-.75.080-.73.080-.73 1.210.090 1.840 1.240 1.840 1.240 1.070 1.830 2.810 1.300 3.500 1 .100-.78.420-1.300.760-1.600-2.660-.300-5.470-1.330-5.470-5.930 0-1.310.470-2.380 1.240-3.220-.130-.300-.540-1.520.110-3.180 0 0 1.010-.320 3.300 1.230a11.500 11.500 0 0 1 6 0c2.300-1.550 3.300-1.230 3.300-1.230.650 1.660.240 2.880.120 3.180.770.840 1.230 1.910 1.230 3.220 0 4.610-2.800 5.620-5.480 5.920.430.370.820 1.100.820 2.220v3.300c0 .320.220.690.830.570A12 12 0 0 0 12 .5z"/>',
    link: `<path ${stroke} d="M10 14a4 4 0 0 0 5.700 0l3-3a4 4 0 0 0-5.700-5.700l-1 1M14 10a4 4 0 0 0-5.700 0l-3 3A4 4 0 0 0 11 18.700l1-1"/>`
  };
  const socialKey = name => ICONS[name.toLowerCase()] ? name.toLowerCase() : 'link';
  const icon = name => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ICONS[socialKey(name)]}</svg>`;

  function header() {
    const current = page === 'case' ? 'works' : page;
    return `<header class="header">
      <a class="logo" href="index.html"><b>${esc(P.initials)}</b><span>${esc(P.name)}</span></a>
      <nav class="nav" aria-label="Основное меню">
        ${NAV.map(n => `<a href="${n.href}" ${n.page === current ? 'aria-current="page"' : ''}>${n.label}</a>`).join('')}
      </nav>
      <button class="burger" aria-label="Меню" aria-expanded="false"><span></span><span></span></button>
    </header>`;
  }

  function footer() {
    const links = socials().map(s => s.url
      ? `<a href="${esc(s.url)}" target="_blank" rel="noopener">${icon(s.name)}${esc(s.name)}</a>`
      : `<span>${icon(s.name)}${esc(s.name)}</span>`).join('');
    const cta = page === 'contact' ? '' : `
      <div class="cta has-bg">${backdrop('cta')}
        <span class="eyebrow">Контакты</span>
        <h2><span data-split>Есть идея?</span><br><em class="gold" data-split>Обсудим</em></h2>
        <a class="btn btn-gold" href="contact.html" data-magnetic>Написать мне <span>→</span></a>
      </div>`;
    return `<footer class="footer">${cta}
      <div class="footer-links">${links}</div>
      <div class="footer-bottom"><span>© ${new Date().getFullYear()} ${esc(P.name)}</span><a href="#top">Наверх ↑</a></div>
    </footer>`;
  }

  /* ---------- Блоки главной: 3D-сцена, цифры, темы, вопросы ---------- */
  const lines = list => list.map((t, i) => `<span class="line" data-reveal style="--d:${i * .15}s">${esc(t)}</span>`).join('');

  function stage() {
    const s = P.stage;
    return `<section class="stage" aria-label="Шахматы в объёме">
      <div class="stage-pin"><div class="stage-frame">
        <div class="stage-canvas"><span class="stage-fallback" aria-hidden="true">♞</span></div>
        <div class="stage-ui">
          <h2>${lines(s.title)}</h2>
          <aside class="glass-card" data-reveal>
            <h3>Как я начинаю партию</h3>
            <dl>${s.moves.map(([move, why]) => `<div><dt>${esc(why)}</dt><dd>${esc(move)}</dd></div>`).join('')}</dl>
            <div class="spectrum" aria-hidden="true">${Array.from({ length: 28 }, (_, i) => `<i style="--a:${(22 + (i * 47 + i * i * 13) % 78) / 100};--t:${(-i * .23).toFixed(2)}s"></i>`).join('')}</div>
          </aside>
          <div class="stage-notes">${s.notes.map(n => `<p>${esc(n)}</p>`).join('')}</div>
        </div>
      </div></div>
    </section>`;
  }

  function facts() {
    return `<section class="section facts">
      <h2>${lines(P.facts.title)}</h2>
      <ul>${P.facts.cards.map((c, i) => `
        <li class="fact" data-reveal style="--d:${i * .1}s">
          <h3><span data-count="${c.number}">${c.number}</span><small>${esc(c.unit)}</small></h3>
          <span class="scan" aria-hidden="true"></span>
          <p>${esc(c.text)}</p>
        </li>`).join('')}
      </ul>
    </section>`;
  }

  function topics() {
    const arc = ['♜', '♞', '♝', '♛', '♚', '♟', '♘'];
    return `<section class="section topics">
      <div class="arc" aria-hidden="true">${arc.map((s, i) => `<span style="--slot:${i}">${s}</span>`).join('')}</div>
      <div class="topics-head" data-reveal><span class="eyebrow">Темы занятий</span><h2>Что разбираем <em class="gold">на доске</em></h2></div>
      <ul class="topic-grid" id="topic-list">${P.topics.map((t, i) => `
        <li class="topic${i >= 6 ? ' is-extra' : ''}"><span aria-hidden="true">${esc(t.icon)}</span><div><h3>${esc(t.title)}</h3><p>${esc(t.text)}</p></div></li>`).join('')}
      </ul>
      <button class="btn" type="button" data-more aria-expanded="false" aria-controls="topic-list">Показать все темы</button>
    </section>`;
  }

  function faq() {
    return `<section class="section faq">
      <div data-reveal><span class="eyebrow">Вопросы</span><h2>Перед первым <em class="gold">занятием</em></h2></div>
      <div>${P.faq.map(f => `<details data-reveal><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join('')}</div>
    </section>`;
  }

  /* ---------- Страницы ---------- */
  const pages = {
    home() {
      const badge = `${P.availability} • ${new Date().getFullYear()} •`;
      const marquee = P.skills.map(s => `<span>${esc(s)}</span>`).join('');
      return `
      <section class="hero cover has-bg">
        <span class="year">${new Date().getFullYear()}</span>
        ${backdrop('home')}
        <div>
          <div class="status" data-reveal><i></i>${esc(P.availability)}</div>
          <span class="cover-script" data-reveal>Личное</span>
          <h1><span data-split class="gold">Портфолио</span></h1>
          <div class="cover-name" data-reveal>${esc(P.name)}<small>${esc(P.role)}</small></div>
          <p class="tagline" data-reveal>— ${esc(P.headline.join(' '))}. ${esc(P.intro)}</p>
          <div class="hero-actions" data-reveal style="--d:.5s">
            <a class="btn btn-gold" href="works.html" data-magnetic>Смотреть работы <span>→</span></a>
            <a class="btn" href="about.html" data-magnetic>Обо мне</a>
          </div>
        </div>
        ${portrait().replace('</figure>', `<div class="badge" aria-hidden="true">
            <svg viewBox="0 0 132 132"><path id="ring" d="M66 66 m-50 0 a50 50 0 1 1 100 0 a50 50 0 1 1 -100 0" fill="none"/>
            <text><textPath href="#ring" textLength="308">${esc(badge)}</textPath></text></svg><span>✦</span></div></figure>`)}
      </section>
      <div class="marquee" aria-hidden="true"><div class="marquee-track">${marquee.repeat(4)}</div></div>
      ${stage()}
      ${facts()}
      <section class="section">
        <div class="section-head">
          <div data-reveal><span class="eyebrow">Кроме слов</span><h2>Чем я <em class="gold">занимаюсь</em></h2></div>
          <a class="btn" href="works.html" data-magnetic data-reveal>Все работы <span>→</span></a>
        </div>
        <div class="stack">
          ${P.cases.slice(0, 3).map((c, i) => `
          <a class="stack-card" href="${caseUrl(c)}" style="--n:${i}" data-card data-expand data-cursor="Смотреть">
            ${media(c)}<span class="shade"></span>
            <div class="card-info">
              <div><div class="tags"><span>${esc(c.category)}</span>${c.year ? `<span>${esc(c.year)}</span>` : ''}</div><h3>${esc(c.title)}</h3><p>${esc(c.summary)}</p></div>
              <span class="arrow" aria-hidden="true">↗</span>
            </div>
          </a>`).join('')}
        </div>
      </section>
      <section class="section light has-bg">
        ${backdrop('services')}
        <div class="section-head" data-reveal><div><span class="eyebrow">Услуги</span><h2>Чем могу <em>помочь</em></h2></div></div>
        ${P.services.map((s, i) => `
        <div class="service" data-reveal style="--d:${i * .08}s">
          <small>0${i + 1}</small><h3>${esc(s.title)}</h3><p>${esc(s.text)}</p>
        </div>`).join('')}
      </section>
      ${topics()}
      ${faq()}`;
    },

    works() {
      const cats = ['Все', ...new Set(P.cases.map(c => c.category))];
      return `
      <section class="page-hero has-bg">
        ${backdrop('works')}
        <span class="eyebrow" data-reveal>Портфолио</span>
        <h1><span class="gold" data-split>Работы</span><sup>(${P.cases.length})</sup></h1>
      </section>
      <div class="filters" data-reveal>
        ${cats.map((c, i) => `<button type="button" data-filter="${esc(c)}" aria-pressed="${i === 0}">${esc(c)}</button>`).join('')}
      </div>
      <section class="grid">
        ${P.cases.map((c, i) => `
        <a class="tile" href="${caseUrl(c)}" data-card data-expand data-cursor="Смотреть" data-cat="${esc(c.category)}" style="view-transition-name:tile-${i}">
          <div data-reveal style="--d:${(i % 2) * .12}s">
            <div class="tile-media">${media(c)}</div>
            <div class="tile-caption"><div><h3>${esc(c.title)}</h3><p>${esc([c.category, c.year].filter(Boolean).join(' · '))}</p></div><span class="arrow" aria-hidden="true">↗</span></div>
          </div>
        </a>`).join('')}
      </section>`;
    },

    case() {
      const id = new URLSearchParams(location.search).get('id');
      const c = P.cases.find(x => x.id === id);
      if (!c) {
        return `<section class="page-hero"><span class="eyebrow">Ошибка</span><h1>Кейс не найден</h1>
          <p style="margin:30px 0">Возможно, его переименовали или удалили.</p><a class="btn btn-gold" href="works.html">Все работы</a></section>`;
      }
      const i = indexOfCase(c);
      const next = P.cases[(i + 1) % P.cases.length];
      const gallery = c.gallery.map((src, k) => media(c, src, i + k + 1));
      document.title = `${c.title} — ${P.name}`;
      return `
      <section class="case-hero">
        ${media(c)}<span class="shade"></span>
        <div class="case-title">
          <div class="tags" data-reveal><span>${esc(c.category)}</span>${c.year ? `<span>${esc(c.year)}</span>` : ''}</div>
          <h1><span data-split>${esc(c.title)}</span></h1>
        </div>
      </section>
      <div class="meta">
        <div data-reveal><small>Направление</small><span>${esc(c.category)}</span></div>
        ${c.year ? `<div data-reveal style="--d:.1s"><small>Год</small><span>${esc(c.year)}</span></div>` : ''}
        <div data-reveal style="--d:.2s"><small>Автор</small><span>${esc(P.name)}</span></div>
      </div>
      <section class="section">
        <p class="lead" data-reveal>${esc(c.summary)}</p>
        ${[c.task, c.solution, c.result].map((text, k) => [(c.labels || ['Задача', 'Решение', 'Результат'])[k], text]).filter(x => x[1]).map(([t, text]) => `
        <div class="story" data-reveal><h2>${t}</h2><p>${esc(text)}</p></div>`).join('')}
        <div class="gallery">${gallery.map(g => `<figure data-reveal data-card>${g}</figure>`).join('')}</div>
      </section>
      <a class="next" href="${caseUrl(next)}" data-card data-expand data-cursor="Дальше">
        ${media(next)}<span class="shade"></span>
        <div class="card-info"><div><span class="eyebrow">Дальше</span><h3>${esc(next.title)}</h3></div><span class="arrow" aria-hidden="true">↗</span></div>
      </a>`;
    },

    about() {
      return `
      <section class="about-top has-bg">
        ${backdrop('about')}
        ${portrait()}
        <div>
          <span class="eyebrow" data-reveal>${esc(P.role)}</span>
          <h1><span data-split>${esc(P.aboutTitle)}</span></h1>
          ${P.about.map((t, i) => `<p data-reveal style="--d:${i * .12}s">${esc(t)}</p>`).join('')}
          <div class="chips" data-reveal>${P.skills.map(s => `<span>${esc(s)}</span>`).join('')}</div>
          <a class="btn btn-gold" href="contact.html" data-magnetic data-reveal>Связаться <span>→</span></a>
        </div>
      </section>
      <section class="section">
        <div class="section-head" data-reveal><div><span class="eyebrow">Процесс</span><h2>Как я <em class="gold">работаю</em></h2></div></div>
        <div class="steps">
          ${P.process.map((s, i) => `<div class="step" data-spot data-reveal style="--d:${i * .1}s"><small>0${i + 1}</small><h3>${esc(s.title)}</h3><p>${esc(s.text)}</p></div>`).join('')}
        </div>
      </section>`;
    },

    contact() {
      const mail = P.email
        ? `<a class="btn btn-gold" href="mailto:${esc(P.email)}" data-magnetic>${esc(P.email)}</a>
           <button class="btn" type="button" data-copy="${esc(P.email)}" data-magnetic>Скопировать</button>`
        : `<span class="status">Почта пока не указана: добавьте её в js/data.js</span>`;
      return `
      <section class="page-hero has-bg">
        ${backdrop('contact')}
        <span class="eyebrow" data-reveal>Контакты</span>
        <h1><span data-split>Давайте</span> <em class="gold" data-split>знакомиться</em></h1>
      </section>
      <div class="mail" data-reveal>${mail}</div>
      <section class="socials">
        ${socials().map((s, i) => {
          const inner = `<span class="social-top"><span class="social-ico" data-net="${socialKey(s.name)}">${icon(s.name)}</span><span class="arrow" aria-hidden="true">↗</span></span><div><b>${esc(s.name)}</b><small>${s.url ? 'Открыть профиль' : 'Ссылка скоро появится'}</small></div>`;
          const style = `style="--d:${i * .08}s"`;
          return s.url
            ? `<div data-reveal ${style}><a class="social" data-spot href="${esc(s.url)}" target="_blank" rel="noopener">${inner}</a></div>`
            : `<div data-reveal ${style}><div class="social is-empty" data-spot>${inner}</div></div>`;
        }).join('')}
      </section>`;
    }
  };

  /* ---------- Сборка страницы ---------- */
  function render() {
    document.body.id = 'top';
    $('#header').outerHTML = header();
    $('#app').innerHTML = pages[page]();
    $('#footer').outerHTML = footer();
    document.body.insertAdjacentHTML('afterbegin', '<div class="aurora" aria-hidden="true"><i></i><i></i><i></i></div><div class="progress" aria-hidden="true"></div>');
    if (page !== 'case') {
      const item = NAV.find(n => n.page === page);
      document.title = page === 'home' ? `${P.name} — портфолио` : `${item.label} — ${P.name}`;
    }
    $$('img[data-fallback]').forEach(img => {
      img.addEventListener('error', () => img.remove());
      if (img.complete && !img.naturalWidth) img.remove();
    });
  }

  function loadPhotos() {
    const list = [...new Set([P.photo, 'images/photo.jpg', 'images/photo.jpeg', 'images/photo.png', 'images/photo.webp'].filter(Boolean))];
    $$('[data-photo]').forEach(img => {
      let n = 0;
      img.onerror = () => { if (++n < list.length) img.src = list[n]; else img.remove(); };
      img.onload = () => {
        const box = img.closest('.portrait');
        box.classList.add('has-photo');
        // горизонтальное фото получает широкую рамку, вертикальное остаётся в арке
        box.classList.toggle('is-wide', img.naturalWidth > img.naturalHeight);
      };
      img.src = list[0];
    });
  }

  function splitText() {
    $$('[data-split]').forEach(el => {
      const text = el.textContent.trim();
      let i = 0;
      const words = text.split(/\s+/).map(w => `<span class="w" aria-hidden="true">${[...w].map(ch => `<span class="c" style="--i:${i++}">${esc(ch)}</span>`).join('')}</span>`);
      el.innerHTML = words.join(' ');
      el.setAttribute('aria-label', text);
      // у заголовка с золотым градиентом каждая буква красится отдельно
      if (el.classList.contains('gold')) { el.style.background = 'none'; }
    });
  }

  function startReveals() {
    const io = new IntersectionObserver(entries => entries.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.classList.add('in');
      io.unobserve(e.target);
    }), { threshold: .12 });
    $$('[data-reveal], [data-split]').forEach(el => io.observe(el));
  }

  /* ---------- Переходы ---------- */
  let busy = false;
  // содержимое страницы, которое плавно гаснет и проявляется (шапка остаётся на месте)
  const fade = (from, to, ms) => Promise.race([
    Promise.all([$('#app'), $('.footer')].map(el => el.animate(
      [{ opacity: from, translate: from ? '0 0' : '0 14px' }, { opacity: to, translate: '0 0' }],
      { duration: ms, easing: 'ease', fill: 'both' }
    ).finished.catch(() => {}))),
    wait(ms + 300) // запасной таймер: в фоновой вкладке анимации могут «замирать»
  ]);
  const resetFade = () => [$('#app'), $('.footer')].forEach(el => el.getAnimations().forEach(x => x.cancel()));

  async function preload() {
    const loader = $('.loader');
    const count = $('.loader b');
    $('.loader small').textContent = P.name;
    const start = performance.now();
    let p = 0;
    while (p < 1) {
      p = Math.min(1, (performance.now() - start) / 1300);
      count.textContent = Math.round(100 * (1 - Math.pow(1 - p, 3)));
      await wait(24);
    }
    await Promise.race([
      loader.animate([{ clipPath: 'inset(0 0 0 0)' }, { clipPath: 'inset(0 0 100% 0)' }], { duration: 800, easing: EASE, fill: 'forwards' }).finished,
      wait(1200)
    ]);
  }

  async function entrance() {
    store.del('pt');
    store.set('seen', '1');

    if (root.classList.contains('entering') && !reduce) {
      const done = fade(0, 1, 550);
      root.classList.remove('entering');
      done.then(resetFade);
      return;
    }
    root.classList.remove('entering');
    if (root.classList.contains('first-visit') && $('.loader') && !reduce) await preload();
    root.classList.remove('first-visit');
  }

  async function fadeTo(url) {
    await fade(1, 0, 280);
    store.set('pt', JSON.stringify({ type: 'fade' }));
    location.href = url;
  }

  // Обложка карточки разворачивается на весь экран и становится шапкой кейса
  async function expandTo(link) {
    const source = $('.media', link);
    const from = source.getBoundingClientRect();
    const radius = getComputedStyle(source.parentElement).borderRadius;
    const clone = source.cloneNode(true);
    clone.classList.add('expand-clone');
    clone.insertAdjacentHTML('beforeend', '<span class="shade"></span>');
    document.body.append(clone);
    const box = r => ({ left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
    const to = { left: 0, top: 0, width: root.clientWidth, height: Math.max(innerHeight, 520) };
    const opts = { duration: 850, easing: EASE, fill: 'forwards' };
    $('.shade', clone).animate([{ opacity: 0 }, { opacity: 1 }], opts);
    const anim = clone.animate([{ ...box(from), borderRadius: radius }, { ...box(to), borderRadius: '0px' }], opts);
    await Promise.race([anim.finished, wait(1300)]);
    store.set('pt', JSON.stringify({ type: 'expand' }));
    location.href = link.href;
  }

  function links() {
    document.addEventListener('click', e => {
      const a = e.target.closest('a[href]');
      if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target === '_blank') return;
      const href = a.getAttribute('href');
      if (href === '#top') { e.preventDefault(); scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); return; }
      if (/^(#|mailto:|tel:|https?:)/i.test(href)) return;
      e.preventDefault();
      setMenu(false);
      const url = new URL(a.href);
      if (url.pathname === location.pathname && url.search === location.search) {
        scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
        return;
      }
      if (reduce) { location.href = a.href; return; }
      if (busy) return;
      busy = true;
      if (a.hasAttribute('data-expand')) expandTo(a);
      else fadeTo(a.href);
    });
    // возврат кнопкой «Назад»: убираем следы перехода
    addEventListener('pageshow', e => {
      if (!e.persisted) return;
      busy = false;
      store.del('pt');
      $$('.expand-clone').forEach(n => n.remove());
      root.classList.remove('entering');
      resetFade();
    });
  }

  /* ---------- Меню, фильтры, эффекты ---------- */
  function setMenu(open) {
    document.body.classList.toggle('menu-open', open);
    $('.burger').setAttribute('aria-expanded', String(open));
  }

  function interactions() {
    $('.burger').addEventListener('click', () => setMenu(!document.body.classList.contains('menu-open')));
    addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });

    $$('[data-filter]').forEach(btn => btn.addEventListener('click', () => {
      const apply = () => {
        $$('[data-filter]').forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
        $$('.tile').forEach(t => {
          t.hidden = btn.dataset.filter !== 'Все' && t.dataset.cat !== btn.dataset.filter;
          if (!t.hidden) $('[data-reveal]', t).classList.add('in');
        });
      };
      if (document.startViewTransition && !reduce) document.startViewTransition(apply);
      else apply();
    }));

    $$('[data-copy]').forEach(btn => btn.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(btn.dataset.copy); btn.textContent = 'Скопировано ✓'; }
      catch { btn.textContent = btn.dataset.copy; }
    }));

    $$('[data-more]').forEach(btn => btn.addEventListener('click', () => {
      const open = btn.getAttribute('aria-expanded') !== 'true';
      btn.setAttribute('aria-expanded', String(open));
      btn.textContent = open ? 'Свернуть темы' : 'Показать все темы';
      $('#topic-list').classList.toggle('is-open', open);
    }));

    // цифры «набегают» от нуля, когда карточка появляется на экране
    if (!reduce) {
      const counter = new IntersectionObserver(entries => entries.forEach(e => {
        if (!e.isIntersecting) return;
        counter.unobserve(e.target);
        const goal = Number(e.target.dataset.count);
        const begin = performance.now();
        const step = now => {
          const t = Math.min(1, (now - begin) / 1400);
          e.target.textContent = Math.round(goal * (1 - (1 - t) ** 2));
          if (t < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      }), { threshold: .5 });
      $$('[data-count]').forEach(el => counter.observe(el));
    }

    $$('[data-spot]').forEach(el => el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--x', `${e.clientX - r.left}px`);
      el.style.setProperty('--y', `${e.clientY - r.top}px`);
    }));
  }

  function scrollEffects() {
    const head = $('.header');
    const bar = $('.progress');
    const cards = $$('.stack-card');
    const backs = $$('.bg');
    let queued = false;
    const update = () => {
      queued = false;
      // параллакс: фон движется чуть медленнее содержимого
      if (!reduce) backs.forEach(bg => {
        const r = bg.parentElement.getBoundingClientRect();
        if (r.bottom < 0 || r.top > innerHeight) return;
        const shift = Math.max(-60, Math.min(60, (r.top + r.height / 2 - innerHeight / 2) * -.08));
        bg.style.translate = `0 ${shift.toFixed(1)}px`;
      });
      const max = root.scrollHeight - innerHeight;
      bar.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
      head.classList.toggle('scrolled', scrollY > 30);
      cards.forEach((card, i) => {
        const next = cards[i + 1];
        if (!next || reduce) return;
        const gap = next.getBoundingClientRect().top - card.getBoundingClientRect().top;
        const p = Math.min(1, Math.max(0, 1 - gap / card.offsetHeight));
        card.style.setProperty('--s', (1 - p * .07).toFixed(4));
        card.style.setProperty('--dim', (p * .55).toFixed(3));
      });
    };
    addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(update); } }, { passive: true });
    addEventListener('resize', update);
    update();
  }

  function pointerEffects() {
    if (!fine || reduce) return;
    const cursor = document.createElement('div');
    cursor.className = 'cursor';
    cursor.setAttribute('aria-hidden', 'true');
    document.body.append(cursor);
    let x = 0, y = 0, cx = 0, cy = 0, running = false;
    const follow = () => {
      cx += (x - cx) * .2;
      cy += (y - cy) * .2;
      cursor.style.translate = `${cx}px ${cy}px`;
      running = Math.abs(x - cx) + Math.abs(y - cy) > .2;
      if (running) requestAnimationFrame(follow);
    };
    addEventListener('pointermove', e => {
      x = e.clientX; y = e.clientY;
      if (!root.classList.contains('has-cursor')) { cx = x; cy = y; root.classList.add('has-cursor'); }
      root.style.setProperty('--mx', (x / innerWidth - .5).toFixed(3));
      root.style.setProperty('--my', (y / innerHeight - .5).toFixed(3));
      if (!running) { running = true; requestAnimationFrame(follow); }
    });
    root.addEventListener('pointerleave', () => root.classList.remove('has-cursor'));
    document.addEventListener('pointerover', e => {
      const named = e.target.closest('[data-cursor]');
      cursor.classList.toggle('has-label', !!named);
      cursor.classList.toggle('is-link', !named && !!e.target.closest('a, button'));
      cursor.textContent = named ? named.dataset.cursor : '';
    });
    $$('[data-magnetic]').forEach(el => {
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect();
        el.style.translate = `${(e.clientX - r.left - r.width / 2) * .2}px ${(e.clientY - r.top - r.height / 2) * .3}px`;
      });
      el.addEventListener('pointerleave', () => { el.style.translate = ''; });
    });
  }

  /* ---------- Запуск ---------- */
  render();
  splitText();
  loadPhotos();
  links();
  interactions();
  scrollEffects();
  pointerEffects();
  entrance().then(startReveals);
})();
