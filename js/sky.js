/* Аниме-ночь: большая луна, город, северное сияние и атлет на турнике.
   Всё нарисовано кодом. Чтобы убрать, удалите из html строки с sky.css, dark.css и sky.js. */
(() => {
  'use strict';

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const small = matchMedia('(max-width: 700px)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  // отсчёт от часов, чтобы при переходе между страницами ничего не начиналось заново
  const clock = Date.now() / 1000;
  const at = (t, off = 0) => `animation-duration:${t}s;animation-delay:-${((clock + off) % t).toFixed(2)}s`;
  // «случайные» числа с постоянным зерном: на всех страницах картина одинаковая
  const rnd = i => { const x = Math.sin(i * 91.7) * 43758.5453; return x - Math.floor(x); };
  const many = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');

  /* ---------- Атлет: выход силой (вис → подтягивание → упор и обратно) ---------- */
  const CYCLE = 5.6;
  const ORDER = [0, 0, 1, 2, 2, 1, 0];
  const TIMES = '0;.12;.34;.54;.68;.84;1';
  const begin = `-${(clock % CYCLE).toFixed(2)}s`;
  const anim = (name, poses) => reduce ? '' :
    `<animate attributeName="${name}" values="${ORDER.map(i => poses[i]).join(';')}" keyTimes="${TIMES}" calcMode="spline" keySplines="${Array(6).fill('.45 0 .2 1').join(';')}" dur="${CYCLE}s" begin="${begin}" repeatCount="indefinite"/>`;
  const still = reduce ? 1 : 0; // без анимаций атлет замирает в подтягивании
  const limb = (width, poses) => `<path fill="none" stroke-width="${width}" d="${poses[still]}">${anim('d', poses)}</path>`;

  const man = [
    limb(14, ['M140 248L140 292L136 332', 'M140 200L142 242L134 280', 'M140 132L141 178L137 222']),
    limb(14, ['M160 248L160 292L164 332', 'M160 200L160 242L166 280', 'M160 132L159 178L163 222']),
    `<path stroke-width="15" d="M130 180L170 180L161 248L139 248Z">${anim('d', ['M130 180L170 180L161 248L139 248Z', 'M130 132L170 132L161 200L139 200Z', 'M128 64L172 64L161 132L139 132Z'])}</path>`,
    limb(11, ['M130 180L122 150L118 120', 'M130 132L102 148L118 120', 'M128 64L113 94L118 120']),
    limb(11, ['M170 180L178 150L182 120', 'M170 132L198 148L182 120', 'M172 64L187 94L182 120']),
    `<circle cx="150" r="15" cy="${[161, 108, 40][still]}">${anim('cy', [161, 108, 40])}</circle>`
  ].join('');

  const athlete = `<svg viewBox="0 0 300 380">
    <defs><g id="man" stroke-linecap="round" stroke-linejoin="round">${man}</g></defs>
    <g stroke="#8fd0ff" stroke-linecap="round" fill="none"><path stroke-width="10" d="M62 354V120M238 354V120"/><path stroke-width="8" d="M52 120H248"/></g>
    <g stroke="#060a18" stroke-linecap="round" fill="none"><path stroke-width="8" d="M62 354V121M238 354V121"/><path stroke-width="6" d="M53 121H247"/></g>
    <use href="#man" fill="#8fd8ff" stroke="#8fd8ff" transform="translate(3 -2.5)"/>
    <use href="#man" fill="#060a18" stroke="#060a18"/>
    <path fill="#060a18" d="M-10 350H310V420H-10z"/><path stroke="#5fb6ff" stroke-width="2" d="M-10 351H310"/>
  </svg>`;

  /* ---------- Шахматные фигуры-голограммы ---------- */
  const base = 'M20 138h60v8H20zM14 149h72v9H14z';
  const PIECES = {
    king: `M46 4h8v11h11v8H54v12h-8V23H35v-8h11zM28 52q22-18 44 0l-8 22H36zM32 77h36v7H32zM38 87h24q2 33 14 49H24q12-16 14-49z${base}`,
    queen: `M17 36l15 27 7-41 11 39 11-39 7 41 15-27-12 46H29zM32 85h36v7H32zM38 95h24q2 27 14 41H24q12-14 14-41z${base}`,
    knight: `M25 136c0-30 14-43 23-55-8 2-15 8-21 14l-14-7c-2-14 8-20 16-30 7-12 11-26 23-34l-2-16 14 14c20 8 29 30 29 54 0 28-14 40-12 60zM50 40a3 3 0 1 0 .1 0z${base}`
  };
  const piece = (name, x, y, size, t, off) => `<div class="piece" style="left:${x};top:${y};--w:${size};${at(t, off)}">
    <svg viewBox="0 0 100 170" fill-rule="evenodd">
      <ellipse class="orbit" cx="50" cy="150" rx="62" ry="13" fill="none" stroke="#6cc4ff" stroke-opacity=".55" stroke-dasharray="10 9"/>
      <path fill="none" stroke="#3aa8ff" stroke-opacity=".22" stroke-width="7" stroke-linejoin="round" d="${PIECES[name]}"/>
      <path fill="rgba(100,180,255,.13)" stroke="#a6daff" stroke-width="1.5" stroke-linejoin="round" d="${PIECES[name]}"/>
    </svg></div>`;

  /* ---------- Город ---------- */
  function city(seed, fill, minH, maxH, windowChance) {
    let x = -20, i = seed, out = '';
    while (x < 1620) {
      const w = Math.round(46 + rnd(i) * 66);
      const h = Math.round(minH + rnd(i + 500) * (maxH - minH));
      const top = 300 - h;
      out += `<path fill="${fill}" d="M${x} 300V${top}h${w}V300z"/>`;
      if (rnd(i + 900) > .72) out += `<path fill="${fill}" d="M${x + w / 2 - 2} ${top}v-26h4v26z"/><circle class="beacon" style="${at(2.2, i)}" cx="${x + w / 2}" cy="${top - 28}" r="3" fill="#7fe3ff"/>`;
      for (let wy = top + 10, row = 0; wy < 290; wy += 17, row++) {
        for (let wx = x + 8, col = 0; wx < x + w - 10; wx += 14, col++) {
          const k = rnd(i * 37 + row * 7 + col * 3 + seed);
          if (k < windowChance) out += `<path ${k < .012 ? `class="tw" style="${at(4 + k * 300, col + row)}"` : ''} fill="${k < windowChance * .65 ? '#ffd08a' : '#9fd6ff'}" fill-opacity=".8" d="M${wx} ${wy}h6v8h-6z"/>`;
        }
      }
      x += w + Math.round(rnd(i + 200) * 10);
      i++;
    }
    return out;
  }
  const skyline = `<svg viewBox="0 0 1600 300" preserveAspectRatio="xMidYMax slice">${city(11, '#101d42', 80, 220, .14)}${city(77, '#080f26', 36, 130, .2)}</svg>`;

  /* ---------- Расстановка ---------- */
  const stars = many(small ? 45 : 110, i =>
    `<i class="star" style="left:${(rnd(i + 2) * 99).toFixed(1)}%;top:${(rnd(i + 42) * 68).toFixed(1)}%;--s:${(1 + rnd(i + 82) * 2.2).toFixed(1)}px;${at((2.5 + rnd(i + 122) * 4).toFixed(2), i)}"></i>`);

  const north = [[-8, 0, 17], [6, 5, 23], [-2, 9, 29]]
    .map(([top, off, t], i) => `<div class="north n${i}" style="top:${top}%"><b style="${at(t, off)}"></b></div>`).join('');

  const comets = [[88, 6, 8, 0], [52, 3, 13, 5], [72, 24, 17, 9]]
    .map(([x, y, t, off]) => `<i class="comet" style="left:${x}%;top:${y}%;${at(t, off)}"></i>`).join('');

  const pieces = small
    ? piece('knight', '74%', '11%', '58px', 9, 0) + piece('king', '6%', '60%', '48px', 11, 3)
    : piece('knight', '47%', '11%', 'clamp(64px, 6.5vw, 108px)', 9, 0) +
      piece('king', '70%', '10%', 'clamp(60px, 6vw, 100px)', 11, 3) +
      piece('queen', '91%', '75%', 'clamp(54px, 5vw, 86px)', 13, 6);

  const wisps = [[62, 'clamp(260px, 36vw, 620px)', 70, .2], [74, 'clamp(300px, 44vw, 760px)', 96, .65], [40, 'clamp(220px, 28vw, 460px)', 120, .85]]
    .map(([top, w, t, k]) => `<div class="wisp" style="top:${top}%;--w:${w};--x:${Math.round(k * 80)}vw;${at(t, k * t)}"></div>`).join('');

  const motes = many(small ? 10 : 22, i => {
    const t = (11 + rnd(i + 7) * 12).toFixed(1);
    return `<i class="mote" style="left:${(rnd(i + 17) * 99).toFixed(1)}%;--s:${(2 + rnd(i + 27) * 4).toFixed(1)}px;--dx:${Math.round(rnd(i + 37) * 120 - 60)}px;${at(t, i * 1.7)}"></i>`;
  });

  const layer = (depth, scroll, inner) => `<div class="sky-layer" style="--depth:${depth}px;--scroll:${scroll}">${inner}</div>`;

  document.body.insertAdjacentHTML('afterbegin', `<div class="sky" aria-hidden="true">
    ${layer(5, -.008, `<div class="galaxy"></div>${stars}${comets}`)}
    ${layer(10, -.02, `${north}<i class="plane" style="${at(40, 12)}"></i>`)}
    ${layer(18, -.03, pieces)}
    ${layer(12, .02, `<div class="city">${skyline}</div>`)}
    ${layer(24, .012, `<div class="hero-scene"><div class="moon"><b></b></div>${wisps.replace(/class="wisp"/g, 'class="wisp near"')}<div class="athlete">${athlete}</div></div>`)}
    ${layer(40, -.015, `${wisps}${motes}`)}
    <div class="spot"></div>
    <div class="vignette"></div>
  </div>`);

  if (reduce) return;

  /* ---------- Отклик на прокрутку, мышь и нажатие ---------- */
  const sky = document.querySelector('.sky');
  let queued = false;
  addEventListener('scroll', () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      sky.style.setProperty('--sy', `${Math.min(scrollY, 1500)}px`);
    });
  }, { passive: true });

  // круг на воде там, где нажали
  addEventListener('click', e => {
    if (!e.detail) return; // нажатие с клавиатуры: координат нет
    const ring = document.createElement('i');
    ring.className = 'ripple';
    ring.setAttribute('aria-hidden', 'true');
    ring.style.cssText = `left:${e.clientX}px;top:${e.clientY}px`;
    document.body.append(ring);
    ring.animate([{ transform: 'scale(.1)', opacity: 1 }, { transform: 'scale(1)', opacity: 0 }], { duration: 650, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'forwards' });
    setTimeout(() => ring.remove(), 650);
  });

  // мягкий свет за курсором
  if (fine) {
    const spot = sky.querySelector('.spot');
    addEventListener('pointermove', e => {
      spot.style.translate = `${e.clientX}px ${e.clientY}px`;
      spot.style.opacity = '1';
    }, { passive: true });
  }
})();
