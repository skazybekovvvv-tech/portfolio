/* 3D-сцена на главной: крупный конь и летающие вокруг шахматные фигуры и гантели.
   Библиотека three.js грузится из интернета; без интернета остаётся плоский значок коня. */
(() => {
  'use strict';

  const stage = document.querySelector('.stage');
  if (!stage) return;
  const frame = stage.querySelector('.stage-frame');
  const box = stage.querySelector('.stage-canvas');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mobile = matchMedia('(max-width: 767px)');
  let progress = 0;

  // рамка «отъезжает» от краёв, пока страницу прокручивают вдоль сцены
  const onScroll = () => {
    const r = stage.getBoundingClientRect();
    const distance = r.height - innerHeight;
    progress = distance > 0 ? Math.min(1, Math.max(0, -r.top / distance)) : 0;
    frame.style.setProperty('--p', (reduce ? 0 : progress).toFixed(3));
  };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();

  import('https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.module.js')
    .then(start)
    .catch(error => console.warn('3D-сцена не загрузилась:', error));

  function start(THREE) {
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.domElement.setAttribute('aria-hidden', 'true');
    box.append(renderer.domElement);
    box.classList.add('is-ready');

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2('#071027', .03);
    const camera = new THREE.PerspectiveCamera(37, 1, .1, 90);

    // окружение для бликов: три светящиеся панели
    const room = new THREE.Scene();
    room.background = new THREE.Color('#070d1f');
    const panel = new THREE.PlaneGeometry(1, 1);
    [['#d6e8ff', 3, [7, 9, 4], [9, 5]], ['#1668ff', 3, [-7, -3, 3], [7, 8]], ['#74c8ff', 2.5, [5, 4, -8], [5, 9]]].forEach(([color, power, pos, size]) => {
      const m = new THREE.Mesh(panel, new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide }));
      m.position.set(...pos);
      m.scale.set(...size, 1);
      m.lookAt(0, 0, 0);
      room.add(m);
    });
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(room, .04).texture;

    const key = new THREE.DirectionalLight('#dcebff', 3);
    key.position.set(6, 7, 5);
    const rim = new THREE.DirectionalLight('#3aa8ff', 5);
    rim.position.set(-5, 3, -8);
    scene.add(key, rim, new THREE.HemisphereLight('#b4d0ff', '#05081a', .5));

    const mat = (color, roughness, metalness) => new THREE.MeshPhysicalMaterial({ color, roughness, metalness, clearcoat: .8, clearcoatRoughness: .25 });
    const blue = mat('#1c63d6', .28, .45);
    const white = mat('#e4eeff', .3, .15);
    const dark = mat('#0d1b45', .25, .6);

    const lathe = points => new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), 48);
    const base = [[0, -1], [.62, -1], [.64, -.86], [.48, -.76], [.5, -.68]];
    const mesh = (geometry, material, y = 0) => {
      const m = new THREE.Mesh(geometry, material);
      m.position.y = y;
      return m;
    };
    const group = (...children) => new THREE.Group().add(...children);

    const pawnGeo = lathe([...base, [.24, -.45], [.17, .12], [.4, .22], [.18, .32], [0, .32]]);
    const bishopGeo = lathe([...base, [.22, -.4], [.15, .28], [.34, .38], [.16, .46], [.3, .68], [.26, .9], [0, 1.12]]);
    const queenGeo = lathe([...base, [.26, -.35], [.16, .55], [.38, .66], [.18, .74], [.4, 1.12], [.16, 1.08], [0, 1.15]]);
    const ball = new THREE.SphereGeometry(1, 32, 20);
    const sphere = (size, material, y) => {
      const m = mesh(ball, material, y);
      m.scale.setScalar(size);
      return m;
    };
    const block = (w, h, d, material, y) => mesh(new THREE.BoxGeometry(w, h, d), material, y);

    // силуэт головы коня, выдавленный в объём
    const horse = new THREE.Shape();
    horse.moveTo(-.46, -.68);
    horse.bezierCurveTo(-.56, -.05, -.46, .55, -.08, .9);
    horse.lineTo(-.06, 1.2);
    horse.lineTo(.18, .96);
    horse.bezierCurveTo(.46, .84, .66, .52, .86, .2);
    horse.lineTo(.74, -.02);
    horse.bezierCurveTo(.52, -.06, .34, .06, .16, .16);
    horse.bezierCurveTo(.16, -.16, .46, -.36, .44, -.68);
    horse.closePath();
    const horseGeo = new THREE.ExtrudeGeometry(horse, { depth: .34, bevelEnabled: true, bevelSize: .07, bevelThickness: .08, bevelSegments: 5, curveSegments: 32 });
    horseGeo.translate(0, 0, -.17);

    const knight = m => {
      const eyeL = sphere(.055, dark, .62);
      eyeL.position.set(.22, .62, .25);
      const eyeR = eyeL.clone();
      eyeR.position.z = -.25;
      return group(mesh(lathe([...base, [.5, -.64], [0, -.64]]), m), mesh(horseGeo, m), eyeL, eyeR);
    };
    const pawn = m => group(mesh(pawnGeo, m), sphere(.3, m, .55));
    const bishop = m => group(mesh(bishopGeo, m), sphere(.1, m, 1.18));
    const queen = m => group(mesh(queenGeo, m), sphere(.13, m, 1.28));
    const king = m => group(mesh(queenGeo, m), block(.12, .52, .12, m, 1.4), block(.38, .12, .12, m, 1.46));
    const dumbbell = m => {
      const g = new THREE.Group();
      const bar = mesh(new THREE.CylinderGeometry(.09, .09, 1.7, 20), white);
      bar.rotation.z = Math.PI / 2;
      g.add(bar);
      [-.78, -.6, .6, .78].forEach(x => {
        const size = Math.abs(x) > .7 ? .32 : .45;
        const plate = mesh(new THREE.CylinderGeometry(size, size, .16, 36), m);
        plate.rotation.z = Math.PI / 2;
        plate.position.x = x;
        g.add(plate);
      });
      return g;
    };

    const hero = knight(mat('#2b78ee', .22, .5));
    hero.scale.setScalar(2.1);
    scene.add(hero);

    // прицельные кольца вокруг главной фигуры
    const lineMat = new THREE.LineBasicMaterial({ color: '#cfe3ff', transparent: true, opacity: .35 });
    const circle = radius => new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(
      Array.from({ length: 96 }, (_, i) => new THREE.Vector3(Math.cos(i / 96 * Math.PI * 2) * radius, Math.sin(i / 96 * Math.PI * 2) * radius, 0))), lineMat);
    const rings = [circle(3.2), circle(3.75)];
    rings[1].rotation.x = 1.25;
    scene.add(...rings);

    let seed = 513;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const makers = [pawn, knight, bishop, queen, pawn, king, dumbbell];
    const materials = [blue, white, dark, blue];
    const count = mobile.matches ? 22 : 44;
    const flock = Array.from({ length: count }, (_, i) => {
      const object = makers[i % makers.length](materials[i % materials.length]);
      object.scale.setScalar(.34 + random() * .42);
      const item = {
        object,
        x: (random() - .5) * 26, y: (random() - .5) * 15, z: -18 + random() * 22,
        speed: .5 + random() * 1.1, phase: random() * 6.28, push: new THREE.Vector2()
      };
      object.rotation.set(random() * 6, random() * 6, random() * 6);
      scene.add(object);
      return item;
    });

    // пылинки
    const dust = new Float32Array(600 * 3).map((_, i) => (random() - .5) * [34, 20, 30][i % 3]);
    const dustGeo = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(dust, 3));
    const points = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: '#9fd0ff', size: .05, transparent: true, opacity: .6, depthWrite: false }));
    scene.add(points);

    const pointer = new THREE.Vector2();
    const smooth = new THREE.Vector2();
    const ray = new THREE.Raycaster();
    frame.addEventListener('pointermove', e => {
      const r = frame.getBoundingClientRect();
      pointer.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2);
    });
    frame.addEventListener('pointerleave', () => pointer.set(0, 0));

    let spin = 0;
    // нажатие на сцену прокручивает коня вокруг себя
    frame.addEventListener('click', e => { if (!e.target.closest('a, button')) spin += Math.PI * 2; });
    let turn = 0;

    function resize() {
      const w = box.clientWidth, h = box.clientHeight;
      if (!w || !h) return;
      renderer.setPixelRatio(Math.min(devicePixelRatio, mobile.matches ? 1.3 : 1.6));
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    new ResizeObserver(() => { resize(); draw(0); }).observe(box);

    let time = 0, last = performance.now();
    function draw(dt) {
      time += dt;
      smooth.lerp(pointer, 1 - Math.exp(-dt * 3));
      // на широком экране конь стоит правее текста, на узком — выше него
      const narrow = camera.aspect < 1;
      hero.position.set(narrow ? 0 : 3, (narrow ? 1.6 : 0) + Math.sin(time * .9) * .15, 0);
      hero.scale.setScalar(narrow ? 1.35 : 2.1);
      turn += (spin - turn) * (1 - Math.exp(-dt * 3));
      hero.rotation.set(smooth.y * -.2, -.35 + Math.sin(time * .45) * .5 + smooth.x * .5 + turn, 0);
      rings.forEach((ring, i) => {
        ring.position.copy(hero.position);
        ring.scale.setScalar(narrow ? .65 : 1);
        ring.rotation.z = time * (i ? -.12 : .18);
      });

      ray.setFromCamera(pointer, camera);
      flock.forEach(f => {
        // поток снизу вверх; фигуры расступаются перед курсором
        f.y += f.speed * dt * .45;
        if (f.y > 9) { f.y = -9; f.x = (random() - .5) * 26; }
        const o = f.object.position;
        const near = ray.ray.distanceToPoint(o);
        if (near < 2.4 && (pointer.x || pointer.y)) {
          const at = ray.ray.closestPointToPoint(o, new THREE.Vector3());
          f.push.x += (o.x - at.x) * dt * (2.4 - near) * 2;
          f.push.y += (o.y - at.y) * dt * (2.4 - near) * 2;
        }
        f.push.multiplyScalar(Math.exp(-dt * .9));
        o.set(f.x + Math.sin(time * .35 + f.phase) * .5 + f.push.x, f.y + f.push.y, f.z);
        f.object.rotation.x += dt * .22 * f.speed;
        f.object.rotation.y += dt * .3;
      });
      points.rotation.y = time * .02;
      camera.position.set(smooth.x * .8, smooth.y * .5, 16 + progress * 4);
      camera.lookAt(0, 0, 0);
      renderer.render(scene, camera);
    }

    resize();
    draw(0);
    if (reduce) return;

    // рисуем только пока сцена на экране
    new IntersectionObserver(([entry]) => {
      last = performance.now();
      renderer.setAnimationLoop(entry.isIntersecting ? now => {
        const dt = Math.min((now - last) / 1000, .05);
        last = now;
        draw(dt);
      } : null);
    }).observe(box);
  }
})();
