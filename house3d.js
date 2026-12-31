/* ===== Ngôi nhà 3D (Three.js) =====
 * Nạp SAU main.js. Đọc tầng/phòng từ HOUSE_CONFIG và dựng mô hình nhà cắt mặt
 * trước (cutaway): ánh sáng vật lý, đổ bóng mềm, phản chiếu môi trường, bầu trời
 * khí quyển, ngày/đêm. Không có WebGL / không tải được Three.js (CDN) → giữ bản
 * 2D của main.js. Thêm ?view=2d vào URL để ép dùng bản 2D.
 * Đơn vị: mét. Trục x sang phải, y lên trên, z hướng về phía người xem (mặt trước mở).
 */
(() => {
  'use strict';
  const HH = window.HomeHub;
  const clearBoot = () => document.documentElement.classList.remove('three-boot', 'three-boot-night');
  const fallback2d = () => { clearBoot(); HH?.ensure2d?.(); };
  if (!HH || new URLSearchParams(location.search).get('view') === '2d') { fallback2d(); return; }
  try {
    const t = document.createElement('canvas');
    if (!(t.getContext('webgl2') || t.getContext('webgl'))) { fallback2d(); return; }
  } catch { fallback2d(); return; }

  Promise.all([
    import('three'),
    import('three/addons/controls/OrbitControls.js'),
    import('three/addons/environments/RoomEnvironment.js'),
    import('three/addons/objects/Sky.js')
  ]).then(([THREE, oc, re, sk]) => start(THREE, oc.OrbitControls, re.RoomEnvironment, sk.Sky))
    .catch(err => {
      console.warn('[house3d] Không dựng được bản 3D, dùng bản 2D:', err);
      fallback2d();
      document.getElementById('stage3d')?.remove();
      document.getElementById('hint3d')?.remove();
      document.body.classList.remove('three');
    });

  function start(THREE, OrbitControls, RoomEnvironment, Sky) {
    const body = document.body;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isNight = () => body.classList.contains('night');
    const { lerp, degToRad, smoothstep, clamp } = THREE.MathUtils;
    const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
    let seed = 20261231;
    const rnd = () => {
      seed = seed + 0x6D2B79F5 | 0;
      let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
    const R = (a, b) => a + rnd() * (b - a);
    const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

    /* ---------- Renderer / scene / camera ---------- */
    const stage = document.createElement('div');
    stage.id = 'stage3d';
    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(innerWidth, innerHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const canvas = renderer.domElement;
    canvas.setAttribute('aria-hidden', 'true');
    stage.append(canvas);
    body.prepend(stage);

    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0xbfd6e6, 80, 260);
    const camera = new THREE.PerspectiveCamera(35, innerWidth / innerHeight, .5, 4500);
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture;
    const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());

    /* ---------- Texture thủ tục (vẽ bằng canvas, không cần file ảnh) ---------- */
    function cv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
    function noise(g, amt) {
      const { width: w, height: h } = g.canvas, img = g.getImageData(0, 0, w, h), d = img.data;
      for (let i = 0; i < d.length; i += 4) { const n = (rnd() - .5) * amt; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
      g.putImageData(img, 0, 0);
    }
    function blotch(g, n, h, s, l, dl, rmin, rmax, a = .35) {
      const { width: w, height: hh } = g.canvas;
      for (let i = 0; i < n; i++) {
        const x = R(0, w), y = R(0, hh), r = R(rmin, rmax), ll = l + R(-dl, dl);
        const gr = g.createRadialGradient(x, y, 0, x, y, r);
        gr.addColorStop(0, `hsla(${h},${s}%,${ll}%,${a})`); gr.addColorStop(1, `hsla(${h},${s}%,${ll}%,0)`);
        g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
      }
    }
    // tile = số mét cho một lần lặp texture (UV của hộp tính theo mét, xem boxGeo)
    function tex(c, tile = 1, tileY = tile, srgb = true) {
      const t = new THREE.CanvasTexture(c);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(1 / tile, 1 / tileY);
      if (srgb) t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = maxAniso;
      return t;
    }
    function woodCanvas(hue, light, sat = 45) {
      const [c, g] = cv(256, 256), rows = 6, rh = 256 / rows;
      for (let i = 0; i < rows; i++) {
        let x = -R(0, 150);
        while (x < 256) {
          const len = R(100, 200), l = light + R(-5, 5), hh = hue + R(-3, 3), ss = sat + R(-6, 6);
          g.fillStyle = `hsl(${hh},${ss}%,${l}%)`; g.fillRect(x, i * rh, len, rh);
          for (let k = 0; k < 10; k++) {
            g.strokeStyle = `hsla(${hh},${ss}%,${l - R(4, 12)}%,${R(.12, .4)})`; g.lineWidth = R(.5, 1.4);
            const y0 = i * rh + R(2, rh - 2), ph = R(0, 6), amp = R(.3, 1.4);
            g.beginPath(); g.moveTo(x, y0);
            for (let s = 0; s <= len; s += 16) g.lineTo(x + s, y0 + Math.sin(s * .03 + ph) * amp);
            g.stroke();
          }
          g.fillStyle = 'rgba(25,12,4,.55)'; g.fillRect(x, i * rh, 1.5, rh);
          x += len;
        }
        g.fillStyle = 'rgba(20,10,4,.65)'; g.fillRect(0, i * rh, 256, 1.5);
      }
      noise(g, 12);
      return c;
    }
    function concreteCanvas(l = 62, hue = 40, sat = 4, pores = 300) {
      const [c, g] = cv(256, 256);
      g.fillStyle = `hsl(${hue},${sat}%,${l}%)`; g.fillRect(0, 0, 256, 256);
      blotch(g, 24, hue, sat, l, 9, 16, 75);
      for (let i = 0; i < pores; i++) { g.fillStyle = `rgba(0,0,0,${R(.08, .3)})`; g.fillRect(R(0, 256), R(0, 256), R(.6, 1.8), R(.6, 1.8)); }
      noise(g, 16);
      return c;
    }
    function plasterCanvas(color) {
      const [c, g] = cv(128, 128);
      g.fillStyle = color; g.fillRect(0, 0, 128, 128);
      const col = new THREE.Color(color), hsl = {}; col.getHSL(hsl);
      blotch(g, 10, hsl.h * 360, hsl.s * 100, hsl.l * 100, 3, 12, 40, .3);
      noise(g, 7);
      return c;
    }
    function brickCanvas() {
      const [c, g] = cv(256, 128), rh = 16, bl = 51.2;
      g.fillStyle = '#b3aca0'; g.fillRect(0, 0, 256, 128);
      for (let i = 0; i < 8; i++) {
        for (let x = i % 2 ? -bl / 2 : 0; x < 256; x += bl) {
          g.fillStyle = `hsl(${R(8, 18)},${R(42, 60)}%,${R(30, 44)}%)`;
          g.fillRect(x + 1.5, i * rh + 1.5, bl - 3, rh - 3);
          g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(x + 1.5, i * rh + rh - 3, bl - 3, 1.5);
        }
      }
      noise(g, 24);
      return c;
    }
    function grassCanvas() {
      const [c, g] = cv(256, 256);
      g.fillStyle = '#4b6a2c'; g.fillRect(0, 0, 256, 256);
      blotch(g, 32, 85, 40, 30, 8, 16, 65, .45);
      for (let i = 0; i < 1200; i++) {
        const x = R(0, 256), y = R(0, 256);
        g.strokeStyle = `hsla(${R(70, 105)},${R(30, 55)}%,${R(20, 42)}%,.85)`; g.lineWidth = 1;
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + R(-1.5, 1.5), y - R(2, 5)); g.stroke();
      }
      noise(g, 10);
      return c;
    }
    function pavingCanvas() {
      const [c, g] = cv(256, 256);
      g.fillStyle = '#5d5850'; g.fillRect(0, 0, 256, 256);
      for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
        g.fillStyle = `hsl(36,${R(6, 12)}%,${R(58, 70)}%)`; g.fillRect(x * 64 + 1.5, y * 64 + 1.5, 61, 61);
      }
      blotch(g, 18, 36, 8, 62, 6, 12, 32, .25);
      noise(g, 18);
      return c;
    }
    function roofCanvas() {
      const [c, g] = cv(256, 256), rh = 32;
      for (let i = 0; i < 8; i++) for (let x = i % 2 ? -32 : 0; x < 256; x += 64) {
        const gr = g.createLinearGradient(0, i * rh, 0, i * rh + rh);
        const h = R(8, 16), s = R(48, 62), l = R(34, 42);
        gr.addColorStop(0, `hsl(${h},${s}%,${l + 6}%)`); gr.addColorStop(.8, `hsl(${h},${s}%,${l}%)`); gr.addColorStop(1, `hsl(${h},${s}%,${l - 16}%)`);
        g.fillStyle = gr; g.fillRect(x + 1, i * rh, 62, rh);
      }
      noise(g, 18);
      return c;
    }
    function raisedFloorCanvas() {
      const [c, g] = cv(128, 128);
      g.fillStyle = '#23262c'; g.fillRect(0, 0, 128, 128);
      for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) {
        g.fillStyle = `hsl(215,6%,${R(40, 46)}%)`; g.fillRect(x * 64 + 1, y * 64 + 1, 62, 62);
        if ((x + y) % 2) { g.fillStyle = 'rgba(0,0,0,.45)'; for (let a = 0; a < 8; a++) for (let b = 0; b < 8; b++) g.fillRect(x * 64 + 8 + a * 6.5, y * 64 + 8 + b * 6.5, 2.5, 2.5); }
      }
      noise(g, 10);
      return c;
    }
    function rugCanvas() {
      const [c, g] = cv(256, 176);
      g.fillStyle = '#6e1a1a'; g.fillRect(0, 0, 256, 176);
      g.strokeStyle = '#c9a24a'; g.lineWidth = 5; g.strokeRect(9, 9, 238, 158);
      g.lineWidth = 1.5; g.strokeRect(19, 19, 218, 138);
      g.fillStyle = '#20305a'; g.fillRect(23, 23, 210, 130);
      g.strokeStyle = '#c9a24a'; g.lineWidth = 2;
      g.beginPath(); g.ellipse(128, 88, 60, 40, 0, 0, Math.PI * 2); g.stroke();
      g.beginPath(); g.ellipse(128, 88, 30, 20, 0, 0, Math.PI * 2); g.fillStyle = '#8a2424'; g.fill(); g.stroke();
      for (let i = 0; i < 4; i++) { g.save(); g.translate(i % 2 ? 210 : 46, i < 2 ? 46 : 130); g.rotate(Math.PI / 4); g.strokeRect(-9, -9, 18, 18); g.restore(); }
      noise(g, 20);
      return c;
    }
    function stripeCanvas() {
      const [c, g] = cv(256, 64);
      g.fillStyle = '#f2c200'; g.fillRect(0, 0, 256, 64);
      g.fillStyle = '#151515';
      for (let x = -64; x < 320; x += 64) { g.beginPath(); g.moveTo(x, 64); g.lineTo(x + 32, 64); g.lineTo(x + 64, 0); g.lineTo(x + 32, 0); g.fill(); }
      noise(g, 14);
      return c;
    }

    const T = {};
    T.wood = tex(woodCanvas(26, 36), 2);
    T.oak = tex(woodCanvas(34, 58, 40), 2);
    T.rosewood = tex(woodCanvas(14, 20, 42), 1.2);
    T.oakDark = tex(woodCanvas(26, 30, 38), 1.2);
    T.concrete = tex(concreteCanvas(60), 2.5);
    T.concreteFloor = tex(concreteCanvas(52, 35, 5, 1400), 2.5);
    T.brick = tex(brickCanvas(), 1.2, .6);
    T.grass = tex(grassCanvas(), 5);
    T.paving = tex(pavingCanvas(), 2);
    T.roof = tex(roofCanvas(), 1.1);
    T.raised = tex(raisedFloorCanvas(), 1.2);
    T.stripe = tex(stripeCanvas(), .6, .18);
    T.rug = tex(rugCanvas(), 3.2, 2.2);

    /* ---------- Vật liệu ---------- */
    const std = o => new THREE.MeshStandardMaterial(o);
    const plaster = (col, tile = 2) => std({ map: tex(plasterCanvas(col), tile), roughness: .92 });
    const M = {
      wood: std({ map: T.wood, bumpMap: T.wood, bumpScale: 1.2, roughness: .48 }),
      oak: std({ map: T.oak, bumpMap: T.oak, bumpScale: 1, roughness: .5 }),
      rosewood: std({ map: T.rosewood, roughness: .42 }),
      oakDark: std({ map: T.oakDark, roughness: .55 }),
      slab: std({ map: T.concrete, roughness: .9, color: 0xdedbd5 }),
      concreteWall: std({ map: T.concrete, bumpMap: T.concrete, bumpScale: .8, roughness: .95 }),
      concreteFloor: std({ map: T.concreteFloor, bumpMap: T.concreteFloor, bumpScale: .8, roughness: .9 }),
      brick: std({ map: T.brick, bumpMap: T.brick, bumpScale: 2, roughness: .9 }),
      grass: std({ map: T.grass, roughness: 1, color: 0xe8f0dc }),
      paving: std({ map: T.paving, bumpMap: T.paving, bumpScale: 1.5, roughness: .85 }),
      roof: std({ map: T.roof, bumpMap: T.roof, bumpScale: 2, roughness: .75 }),
      raised: std({ map: T.raised, roughness: .32, metalness: .25 }),
      stripe: std({ map: T.stripe, roughness: .6 }),
      rug: std({ map: T.rug, roughness: 1 }),
      render: plaster('#f0ece4', 3),
      plaster: plaster('#ebe6de'),
      plasterWarm: plaster('#eedcbd'),
      plasterMint: plaster('#e2ece5'),
      serverWall: plaster('#2b323f'),
      ceiling: std({ color: 0xf3f1ec, roughness: .95 }),
      ceilingWarm: std({ color: 0xf1e4cc, roughness: .95 }),
      serverCeil: std({ color: 0x1a1f27, roughness: .9 }),
      steel: std({ color: 0xa0a8b0, metalness: .85, roughness: .32 }),
      steelDark: std({ color: 0x3a3f46, metalness: .7, roughness: .42 }),
      galv: std({ color: 0xa9afb5, metalness: .9, roughness: .45 }),
      black: std({ color: 0x141619, roughness: .5, metalness: .2 }),
      rackBody: std({ color: 0x0f1216, metalness: .6, roughness: .45 }),
      whiteMetal: std({ color: 0xe6e8eb, metalness: .3, roughness: .4 }),
      yellow: std({ color: 0xf0b400, metalness: .35, roughness: .45 }),
      greenPaint: std({ color: 0x2f7d4a, metalness: .4, roughness: .5 }),
      redPaint: std({ color: 0xb3161b, metalness: .3, roughness: .4 }),
      bag: std({ color: 0xd8c6a0, roughness: 1 }),
      soil: std({ color: 0x3b2a1c, roughness: 1 }),
      bark: std({ color: 0x5a4532, roughness: 1 }),
      bamboo: std({ color: 0x7c9a3e, roughness: .55 }),
      gold: std({ color: 0xc9a227, metalness: .9, roughness: .3 }),
      celadon: std({ color: 0x9cc5b0, roughness: .2 }),
      porcelain: std({ color: 0xf5f4ef, roughness: .18 }),
      glazeBlue: std({ color: 0x2b4d7a, roughness: .2 }),
      fabricRed: std({ color: 0x8a2a2a, roughness: 1 }),
      fabricIndigo: std({ color: 0x2d3964, roughness: 1 }),
      fabricTeal: std({ color: 0x2c6c70, roughness: 1 }),
      rugGray: std({ color: 0x8d9290, roughness: 1 }),
      paper: std({ color: 0xf6f1e3, roughness: .9 }),
      glass: new THREE.MeshPhysicalMaterial({ color: 0xd6ecf5, roughness: .04, metalness: 0, transparent: true, opacity: .16, depthWrite: false }),
      darkGlass: std({ color: 0x1b2631, metalness: .7, roughness: .08, emissive: 0xffb866, emissiveIntensity: 0 }),
      lantern: std({ color: 0xa3111b, roughness: .6, emissive: 0xff4a1a, emissiveIntensity: .5 }),
      ledStrip: std({ color: 0xe8f7ff, emissive: 0xc4ecff, emissiveIntensity: 2 }),
      bulb: std({ color: 0xfff3d6, emissive: 0xffcf8a, emissiveIntensity: 2 }),
      lampHead: std({ color: 0xfff1d0, emissive: 0xffc56b, emissiveIntensity: 0 }),
      beacon: std({ color: 0xff2020, emissive: 0xff1a1a, emissiveIntensity: 1 }),
      hit: new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
    };
    const leafMats = ['#3e6b2a', '#4a7a30', '#355e25', '#567f34', '#2f5521'].map(c => std({ color: c, roughness: .85 }));

    /* ---------- Hàm dựng hình ---------- */
    // Hộp với UV tính theo mét để texture lặp đúng tỉ lệ trên mọi kích thước
    function boxGeo(w, h, d) {
      const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv;
      const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
      for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) {
        const i = f * 4 + k;
        uv.setXY(i, uv.getX(i) * dims[f][0], uv.getY(i) * dims[f][1]);
      }
      return g;
    }
    function mesh(geo, mat, x = 0, y = 0, z = 0, parent, shadow = true) {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      m.castShadow = m.receiveShadow = shadow;
      if (parent) parent.add(m);
      return m;
    }
    const box = (w, h, d, mat, x, y, z, parent) => mesh(boxGeo(w, h, d), mat, x, y, z, parent);
    const cyl = (rt, rb, h, mat, x, y, z, parent, seg = 18) => mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat, x, y, z, parent);
    const sph = (r, mat, x, y, z, parent, seg = 20) => mesh(new THREE.SphereGeometry(r, seg, Math.round(seg * .7)), mat, x, y, z, parent);
    const UP = V(0, 1, 0);
    function strut(a, b, r, mat, parent, seg = 6) {
      const dir = b.clone().sub(a), len = dir.length();
      const m = mesh(new THREE.CylinderGeometry(r, r, len, seg), mat, 0, 0, 0, parent);
      m.position.copy(a).addScaledVector(dir, .5);
      m.quaternion.setFromUnitVectors(UP, dir.normalize());
      return m;
    }
    // Tường (đáy ở y=0, tâm x=0, dày theo z) có khoét lỗ tròn {x,y,r} hoặc chữ nhật {x,y,w,h}
    function holedWall(w, h, t, holes, mat) {
      const s = new THREE.Shape();
      s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h); s.lineTo(-w / 2, h); s.lineTo(-w / 2, 0);
      holes.forEach(o => {
        const p = new THREE.Path();
        if (o.r) p.absarc(o.x, o.y, o.r, 0, Math.PI * 2, true);
        else {
          p.moveTo(o.x - o.w / 2, o.y - o.h / 2); p.lineTo(o.x + o.w / 2, o.y - o.h / 2);
          p.lineTo(o.x + o.w / 2, o.y + o.h / 2); p.lineTo(o.x - o.w / 2, o.y + o.h / 2); p.lineTo(o.x - o.w / 2, o.y - o.h / 2);
        }
        s.holes.push(p);
      });
      const g = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false, curveSegments: 48 });
      g.translate(0, 0, -t / 2);
      return mesh(g, mat);
    }
    const blobPool = Array.from({ length: 4 }, () => {
      const g = new THREE.SphereGeometry(1, 14, 10);
      const p = g.attributes.position, v = V(), a = R(0, 9), b = R(0, 9), c = R(0, 9), f = R(1.8, 2.5);
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i);
        const n = Math.sin(v.x * f + a) * Math.cos(v.y * f * 1.3 + b) + Math.sin(v.z * f * 1.1 + c) * .6;
        v.multiplyScalar(1 + .16 * n);
        p.setXYZ(i, v.x, v.y, v.z);
      }
      g.computeVertexNormals();
      return g;
    });
    let blobIdx = 0;
    function blob(r, mat, x, y, z, parent, sx = 1, sy = 1, sz = 1) {
      const m = mesh(blobPool[blobIdx++ % blobPool.length], mat, x, y, z, parent);
      m.scale.set(r * sx, r * sy, r * sz);
      m.rotation.y = R(0, 6.28);
      return m;
    }

    /* ---------- Đèn & vật liệu phát sáng đổi theo ngày/đêm ---------- */
    const lightRegs = [], emisRegs = [];
    function plight(color, day, night, x, y, z, parent, dist = 0, rm = null) {
      const l = new THREE.PointLight(color, day, dist, 2);
      l.position.set(x, y, z);
      parent.add(l);
      lightRegs.push({ l, day, night, rm, color0: l.color.clone() });
      return l;
    }
    const emis = (mat, day, night) => emisRegs.push({ mat, day, night });
    emis(M.lantern, .5, 1.8); emis(M.ledStrip, 2, 3.2); emis(M.bulb, 2.5, 5); emis(M.lampHead, 0, 6); emis(M.darkGlass, 0, .9);

    /* ---------- Canvas động: chữ Hán, log, bảng từ vựng, biển công trường ---------- */
    const dyn = {};
    function dynTex(name, w, h, draw) {
      const [c, g] = cv(w, h), t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso;
      dyn[name] = { t, g, draw: () => { draw(g, w, h); t.needsUpdate = true; } };
      dyn[name].draw();
      return t;
    }
    const scrollTex = dynTex('scroll', 256, 512, (g, w, h) => {
      const [ch, py, mean] = HH.hanzi();
      g.fillStyle = '#5b6b78'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#f4ecd6'; g.fillRect(16, 30, w - 32, h - 60);
      g.globalAlpha = .08; for (let i = 0; i < 400; i++) { g.fillStyle = rnd() < .5 ? '#7a5a2a' : '#fff'; g.fillRect(R(16, w - 16), R(30, h - 30), R(1, 3), R(1, 3)); } g.globalAlpha = 1;
      g.fillStyle = '#141210'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = '180px "Ma Shan Zheng", "KaiTi", "STKaiti", serif'; g.fillText(ch, w / 2, 210);
      g.font = '600 30px "Baloo 2", system-ui, sans-serif'; g.fillStyle = '#3a332a'; g.fillText(py, w / 2, 352);
      g.font = '24px "Baloo 2", system-ui, sans-serif'; g.fillStyle = '#6a5c48'; g.fillText(mean, w / 2, 390);
      g.fillStyle = '#b3141c'; g.fillRect(w - 66, h - 106, 30, 30);
      g.fillStyle = '#f4ecd6'; g.font = '20px serif'; g.fillText('印', w - 51, h - 90);
    });
    const logTex = dynTex('log', 640, 320, (g, w, h) => {
      g.fillStyle = '#030712'; g.fillRect(0, 0, w, h);
      g.font = '600 22px ui-monospace, Consolas, monospace'; g.textBaseline = 'top';
      g.fillStyle = '#38bdf8'; g.fillText('hermes@vps:~$ tail -f ops.log', 22, 18);
      g.fillStyle = '#1e293b'; g.fillRect(22, 50, w - 44, 2);
      g.font = '20px ui-monospace, Consolas, monospace';
      HH.logs().forEach((line, i) => { g.fillStyle = i === HH.logs().length - 1 ? '#86efac' : '#22c55e'; g.fillText(line, 22, 66 + i * 38); });
      g.fillStyle = 'rgba(56,189,248,.06)'; for (let y = 0; y < h; y += 4) g.fillRect(0, y, w, 1);
    });
    const WORDS = ['journey', 'airport', 'ticket', 'luggage', 'boarding', 'arrival', 'schedule', 'invoice'];
    let wordIdx = 0;
    const boardTex = dynTex('board', 512, 224, (g, w, h) => {
      g.fillStyle = '#1f3a30'; g.fillRect(0, 0, w, h);
      g.globalAlpha = .07; for (let i = 0; i < 14; i++) { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(R(0, w), R(0, h), R(20, 80), R(5, 20), R(0, 3), 0, 7); g.fill(); } g.globalAlpha = 1;
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = '#f7dc7a'; g.font = '800 28px "Baloo 2", system-ui, sans-serif'; g.fillText('VOCABULARY', w / 2, 35);
      g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(130, 56); g.lineTo(382, 56); g.stroke();
      g.fillStyle = '#f4f7f2'; g.font = 'italic 600 60px Georgia, serif'; g.fillText(WORDS[wordIdx], w / 2, 115);
      g.fillStyle = 'rgba(244,247,242,.75)'; g.font = '18px "Baloo 2", system-ui, sans-serif'; g.fillText('TOEIC 800 · listening & reading', w / 2, 172);
      g.fillStyle = '#f7a07a'; g.font = '800 15px "Baloo 2", system-ui, sans-serif'; g.textAlign = 'right'; g.fillText(`${wordIdx + 1}/${WORDS.length}`, w - 20, h - 20);
    });
    const signTex = dynTex('sign', 512, 256, (g, w, h) => {
      g.fillStyle = '#f2c200'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#151515'; g.fillRect(10, 10, w - 20, h - 20); g.fillStyle = '#f2c200'; g.fillRect(18, 18, w - 36, h - 36);
      g.fillStyle = '#151515'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = '800 40px "Baloo 2", system-ui, sans-serif';
      const txt = (HH.ui().signConstruction || (HH.lang === 'vi' ? 'ĐANG THI CÔNG' : 'UNDER CONSTRUCTION'));
      g.fillText(txt, w / 2, 110, w - 60);
      g.font = '600 26px "Baloo 2", system-ui, sans-serif';
      g.fillText(HH.lang === 'vi' ? 'Hermes & đội worker' : 'Hermes & worker crew', w / 2, 170, w - 60);
    });
    const laptopTex = dynTex('laptop', 256, 160, (g, w, h) => {
      g.fillStyle = '#f8fafc'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#0f766e'; g.fillRect(0, 0, w, 26);
      g.fillStyle = '#fff'; g.font = '700 15px sans-serif'; g.fillText('ASTRA TOEIC', 10, 18);
      for (let i = 0; i < 6; i++) { g.fillStyle = i === 1 ? '#fbbf24' : '#cbd5e1'; g.fillRect(14, 40 + i * 19, i === 1 ? 140 : R(120, 220), 9); }
    });
    // Mặt tủ server + lớp LED phát sáng (cập nhật liên tục)
    const [rackC, rackG] = cv(128, 512);
    rackG.fillStyle = '#0b0d10'; rackG.fillRect(0, 0, 128, 512);
    const LEDS = [];
    for (let u = 0; u < 14; u++) {
      const y = 10 + u * 35.5;
      rackG.fillStyle = u % 5 === 4 ? '#15181d' : '#22262d'; rackG.fillRect(6, y, 116, 31);
      rackG.fillStyle = '#0d0f12'; for (let k = 0; k < 9; k++) rackG.fillRect(46 + k * 8, y + 6, 4, 19);
      for (let k = 0; k < 3; k++) LEDS.push({ x: 12 + k * 9, y: y + 12, on: rnd() < .7, c: ['#22c55e', '#22c55e', '#38bdf8', '#f59e0b'][Math.floor(rnd() * 4)] });
    }
    noise(rackG, 8);
    const rackFaceTex = new THREE.CanvasTexture(rackC); rackFaceTex.colorSpace = THREE.SRGBColorSpace;
    const [ledC, ledG] = cv(128, 512);
    const ledTex = new THREE.CanvasTexture(ledC); ledTex.colorSpace = THREE.SRGBColorSpace;
    function drawLeds() {
      ledG.fillStyle = '#000'; ledG.fillRect(0, 0, 128, 512);
      LEDS.forEach(l => { if (l.on) { ledG.fillStyle = l.c; ledG.fillRect(l.x, l.y, 6, 6); } });
      ledTex.needsUpdate = true;
    }
    drawLeds();
    M.rackFace = std({ map: rackFaceTex, emissiveMap: ledTex, emissive: 0xffffff, emissiveIntensity: 2.2, roughness: .35, metalness: .5 });
    const screenMat = t => new THREE.MeshBasicMaterial({ map: t, toneMapped: false });

    /* ---------- Bố cục ---------- */
    const W = 12, D = 7, H = 3.3, SLAB = .3, WT = .25, CH = H - SLAB, ZB = -D / 2 + WT, CY = 4.5;
    const floorsCfg = HH.L().floors;
    const plan = [];
    const upF = floorsCfg.map((f, fi) => ({ f, fi })).filter(o => !o.f.underground).reverse();
    const downF = floorsCfg.map((f, fi) => ({ f, fi })).filter(o => o.f.underground);
    upF.forEach((o, k) => plan.push({ ...o, y0: k * H, ug: false }));
    downF.forEach((o, k) => plan.push({ ...o, y0: -(k + 1) * H, ug: true }));
    const topY = upF.length * H, bottomY = -downF.length * H;

    const house = new THREE.Group();
    scene.add(house);
    const rooms = [], hits = [], anims = [];

    function shell(g, rm, o) {
      const iw = rm.ix1 - rm.ix0, ic = (rm.ix0 + rm.ix1) / 2, dz = D - WT, zc = WT / 2;
      box(iw, .016, dz, o.floor, ic, .012, zc, g);
      if (o.ceil !== false) box(iw, .016, dz, o.ceil || M.ceiling, ic, CH - .012, zc, g);
      if (o.holes) {
        const holes = o.holes.map(h => ({ ...h, x: h.x - ic }));
        const w = holedWall(iw, CH, WT, holes, o.wall);
        w.position.set(ic, 0, -D / 2 + WT / 2);
        g.add(w);
      } else box(iw, CH, WT, o.wall, ic, CH / 2, -D / 2 + WT / 2, g);
      [rm.ix0 + .012, rm.ix1 - .012].forEach(x => box(.016, CH, dz, o.wall, x, CH / 2, zc, g));
    }
    function table(g, x, z, w, d, h, top, leg, lt = .06) {
      box(w, .05, d, top, x, h - .025, z, g);
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([sx, sz]) => box(lt, h - .05, lt, leg, x + sx * (w / 2 - lt), (h - .05) / 2, z + sz * (d / 2 - lt), g));
    }
    function chair(g, x, z, rot, seat, leg, back = seat) {
      const c = new THREE.Group(); c.position.set(x, 0, z); c.rotation.y = rot; g.add(c);
      box(.46, .05, .44, seat, 0, .46, 0, c);
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([sx, sz]) => box(.035, .44, .035, leg, sx * .2, .22, sz * .19, c));
      box(.46, .5, .04, back, 0, .74, -.2, c);
      return c;
    }
    function bookshelf(g, x, zb, w, h, d, mat, rows = 5) {
      const s = new THREE.Group(); s.position.set(x, 0, zb + d / 2); g.add(s);
      box(w, h, .03, mat, 0, h / 2, -d / 2 + .015, s);
      box(.05, h, d, mat, -w / 2 + .025, h / 2, 0, s); box(.05, h, d, mat, w / 2 - .025, h / 2, 0, s);
      const rowH = (h - .1) / rows;
      for (let i = 0; i <= rows; i++) box(w, .035, d, mat, 0, .05 + i * rowH, 0, s);
      const max = 260, im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), std({ roughness: .75 }), max);
      const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = V(), p = V(), col = new THREE.Color(), Z = V(0, 0, 1);
      const hues = [0, 8, 30, 45, 140, 160, 210, 220, 260, 350];
      let k = 0;
      for (let i = 0; i < rows; i++) {
        let bx = -w / 2 + .07;
        const y = .07 + i * rowH;
        while (bx < w / 2 - .1 && k < max) {
          if (rnd() < .07) { bx += R(.06, .18); continue; }
          const bw = R(.025, .055), bh = R(.62, .92) * (rowH - .05), bd = R(.7, .92) * d;
          const lean = rnd() < .05 && bx < w / 2 - .3;
          q.setFromAxisAngle(Z, lean ? -.28 : 0);
          p.set(bx + bw / 2 + (lean ? bh * .14 : 0), y + bh / 2 - (lean ? bh * .02 : 0), -d / 2 + bd / 2 + .03);
          im.setMatrixAt(k, m4.compose(p, q, sc.set(bw, bh, bd)));
          im.setColorAt(k, col.setHSL(hues[Math.floor(rnd() * hues.length)] / 360, R(.25, .6), R(.16, .42)));
          k++;
          bx += bw + .003 + (lean ? bh * .3 : 0);
        }
      }
      im.count = k; im.castShadow = im.receiveShadow = true;
      s.add(im);
      return s;
    }
    function plant(g, x, z, size = 1, potMat = M.whiteMetal) {
      const p = new THREE.Group(); p.position.set(x, 0, z); g.add(p);
      cyl(.2 * size, .15 * size, .38 * size, potMat, 0, .19 * size, 0, p);
      cyl(.18 * size, .18 * size, .02, M.soil, 0, .37 * size, 0, p);
      for (let i = 0; i < 6; i++) {
        blob(R(.18, .28) * size, leafMats[i % leafMats.length], R(-.15, .15) * size, (.6 + R(0, .7)) * size, R(-.15, .15) * size, p, 1, R(1, 1.4), 1);
      }
      strut(V(0, .37 * size, 0), V(0, .9 * size, 0), .015 * size, M.bark, p);
      return p;
    }
    function lantern(g, x, z, len, rm) {
      const pivot = new THREE.Group(); pivot.position.set(x, CH, z); g.add(pivot);
      strut(V(0, 0, 0), V(0, -len, 0), .006, M.black, pivot);
      cyl(.09, .09, .04, M.gold, 0, -len - .01, 0, pivot);
      const b = sph(.22, M.lantern, 0, -len - .2, 0, pivot, 24); b.scale.y = .86; b.castShadow = false;
      cyl(.09, .09, .04, M.gold, 0, -len - .39, 0, pivot);
      cyl(.012, .03, .22, M.lantern, 0, -len - .52, 0, pivot, 8);
      if (!reduce) { const ph = R(0, 6); anims.push(t => { pivot.rotation.z = Math.sin(t * .9 + ph) * .035; pivot.rotation.x = Math.cos(t * .7 + ph) * .02; }); }
    }
    function windowFrame(g, o, frameMat = M.whiteMetal) {
      const z = -D / 2 + WT / 2, t = .06, d = WT + .02;
      box(o.w + t * 2, t, d, frameMat, o.x, o.y + o.h / 2 + t / 2, z, g);
      box(o.w + t * 2, t, d, frameMat, o.x, o.y - o.h / 2 - t / 2, z, g);
      box(t, o.h, d, frameMat, o.x - o.w / 2 - t / 2, o.y, z, g);
      box(t, o.h, d, frameMat, o.x + o.w / 2 + t / 2, o.y, z, g);
      box(.04, o.h, .06, frameMat, o.x, o.y, z, g);
      box(o.w + .2, .04, .22, frameMat, o.x, o.y - o.h / 2 - .02, ZB + .1, g);
      const gl = mesh(new THREE.PlaneGeometry(o.w, o.h), M.glass, o.x, o.y, z, g, false);
      gl.renderOrder = 2;
    }

    const BUILD = {};

    /* ----- Thư phòng (học tiếng Trung) ----- */
    BUILD.study = (g, rm) => {
      const ic = (rm.ix0 + rm.ix1) / 2, iw = rm.ix1 - rm.ix0;
      const win = { x: rm.ix1 - 2.3, y: 1.75, r: .9 };
      shell(g, rm, { floor: M.wood, wall: M.plasterWarm, ceil: M.ceilingWarm, holes: [win] });
      box(iw, .7, .03, M.rosewood, ic, .35, ZB + .015, g);
      box(iw, .05, .05, M.rosewood, ic, .72, ZB + .025, g);
      mesh(new THREE.TorusGeometry(win.r + .04, .07, 12, 72), M.rosewood, win.x, win.y, ZB + .02, g);
      [-.45, 0, .45].forEach(d => {
        box(.035, win.r * 2, .035, M.rosewood, win.x + d, win.y, -D / 2 + WT / 2, g);
        box(win.r * 2, .035, .035, M.rosewood, win.x, win.y + d, -D / 2 + WT / 2, g);
      });
      // Rừng trúc phía sau cửa sổ trăng
      const bam = new THREE.Group(); bam.position.set(win.x, -rm.y0, -D / 2 - 1.2); g.add(bam);
      for (let i = 0; i < 11; i++) {
        const h = R(4.5, 7) + rm.y0, x = R(-1.6, 1.6), z = R(-.9, .7), r = R(.035, .06);
        cyl(r, r * 1.1, h, M.bamboo, x, h / 2, z, bam, 8);
        for (let k = 0; k < 3; k++) {
          blob(R(.4, .7), leafMats[k % 3], x + R(-.5, .5), h - R(0, 1.8), z + R(-.4, .4), bam, 1, R(.35, .55), 1);
        }
      }
      bookshelf(g, rm.ix0 + 1.3, ZB, 2.2, 2.6, .42, M.rosewood, 5);
      // Tranh cuộn chữ Hán
      const sx = ic - 1.0;
      mesh(new THREE.PlaneGeometry(.95, 1.85), std({ map: scrollTex, roughness: .9 }), sx, 1.8, ZB + .012, g, false).receiveShadow = true;
      [2.73, .87].forEach(y => { const rod = cyl(.028, .028, 1.1, M.rosewood, sx, y, ZB + .04, g, 12); rod.rotation.z = Math.PI / 2; });
      strut(V(sx - .45, 2.73, ZB + .04), V(sx, 2.93, ZB + .03), .004, M.black, g);
      strut(V(sx + .45, 2.73, ZB + .04), V(sx, 2.93, ZB + .03), .004, M.black, g);
      // Bàn viết, ghế, đồ văn phòng tứ bảo
      box(3.2, .012, 2.2, M.rug, sx, .016, -1.15, g);
      table(g, sx, -1.15, 1.9, .85, .78, M.rosewood, M.rosewood, .07);
      chair(g, sx, -2.05, 0, M.rosewood, M.rosewood);
      [-1, 1].forEach(s => { const pg = box(.3, .012, .22, M.paper, sx - .35 + s * .155, .79, -1.05, g); pg.rotation.z = s * .07; });
      box(.18, .03, .12, M.black, sx + .25, .795, -1.0, g);
      cyl(.05, .05, .13, M.celadon, sx + .65, .845, -1.35, g);
      for (let i = 0; i < 4; i++) strut(V(sx + .65 + R(-.02, .02), .82, -1.35 + R(-.02, .02)), V(sx + .65 + R(-.07, .07), 1.05, -1.35 + R(-.06, .06)), .006, M.oakDark, g);
      box(.7, .004, .4, M.paper, sx - .3, .781, -1.38, g);
      // Bàn trà
      const tx = win.x, tz = .6;
      table(g, tx, tz, 1.2, .75, .38, M.rosewood, M.rosewood, .06);
      [-1, 1].forEach(s => cyl(.3, .3, .09, s < 0 ? M.fabricRed : M.fabricIndigo, tx + s * .95, .045, tz, g, 24));
      const pot = sph(.085, M.celadon, tx, .46, tz, g); pot.scale.y = .8;
      sph(.03, M.celadon, tx, .53, tz, g, 10);
      const sp = cyl(.012, .02, .1, M.celadon, tx + .1, .48, tz, g, 8); sp.rotation.z = -.9;
      [[-.25, .12], [.22, .14], [.25, -.12]].forEach(([dx, dz]) => cyl(.032, .025, .045, M.porcelain, tx + dx, .405, tz + dz, g, 14));
      // Bonsai
      cyl(.18, .2, .8, M.rosewood, ic + 1.3, .4, -2.7, g, 16);
      box(.42, .12, .28, M.glazeBlue, ic + 1.3, .86, -2.7, g);
      strut(V(ic + 1.3, .9, -2.7), V(ic + 1.22, 1.08, -2.7), .02, M.bark, g);
      strut(V(ic + 1.22, 1.08, -2.7), V(ic + 1.42, 1.22, -2.68), .016, M.bark, g);
      [[1.12, 1.15], [1.45, 1.27], [1.3, 1.34]].forEach(([x, y], i) => blob(.13, leafMats[i], ic + x, y, -2.7, g, 1, .55, 1));
      plant(g, rm.ix1 - .45, -2.7, 1.2, M.glazeBlue);
      lantern(g, ic - 3.0, -.3, .5, rm);
      lantern(g, ic + 1.5, -.9, .6, rm);
      plight(0xffd299, 5.5, 8.5, ic, 2.5, .2, g, 0, rm);
    };

    /* ----- Phòng máy (Hermes) ----- */
    function rack(g, x, z) {
      const r = new THREE.Group(); r.position.set(x, 0, z); g.add(r);
      box(.6, 2.1, 1.0, M.rackBody, 0, 1.05, 0, r);
      box(.6, .03, 1.0, M.steel, 0, 2.115, 0, r);
      mesh(new THREE.PlaneGeometry(.56, 2.0), M.rackFace, 0, 1.05, .502, r, false);
      box(.02, 1.9, .03, M.steel, .24, 1.05, .52, r);
    }
    BUILD.server = (g, rm) => {
      const ic = (rm.ix0 + rm.ix1) / 2, iw = rm.ix1 - rm.ix0;
      shell(g, rm, { floor: M.raised, wall: M.serverWall, ceil: M.serverCeil });
      for (let i = 0; i < 4; i++) { rack(g, rm.ix0 + .55 + i * .63, ZB + .55); rack(g, rm.ix1 - .55 - i * .63, ZB + .55); }
      box(3.3, 1.6, .06, M.black, ic, 1.75, ZB + .03, g);
      mesh(new THREE.PlaneGeometry(3.18, 1.48), screenMat(logTex), ic, 1.75, ZB + .062, g, false);
      box(.9, 1.9, .7, M.whiteMetal, ic - 2.45, .95, ZB + .35, g);
      for (let i = 0; i < 6; i++) box(.7, .03, .02, M.steelDark, ic - 2.45, .5 + i * .2, ZB + .71, g);
      box(.8, 1.2, .6, M.black, ic + 2.45, .6, ZB + .3, g);
      box(.5, .06, .01, M.ledStrip, ic + 2.45, 1.0, ZB + .605, g);
      // Bàn điều hành
      table(g, ic, 1.0, 2.3, .75, .74, M.black, M.steelDark, .05);
      [-.42, .42].forEach(dx => {
        box(.6, .36, .03, M.black, ic + dx, 1.12, .76, g);
        mesh(new THREE.PlaneGeometry(.56, .32), screenMat(logTex), ic + dx, 1.12, .776, g, false);
        box(.05, .2, .05, M.steelDark, ic + dx, .86, .74, g);
      });
      box(.45, .02, .15, M.steelDark, ic, .75, 1.1, g);
      cyl(.04, .035, .1, M.redPaint, ic + .7, .79, 1.15, g, 14);
      chair(g, ic, 1.75, Math.PI, M.black, M.steelDark);
      // Máng cáp + đèn trần
      box(iw - .4, .05, .45, M.galv, ic, CH - .32, -1.9, g);
      [['#f2c200', -.12], ['#2563eb', 0], ['#e5e7eb', .12]].forEach(([c, dz]) => box(iw - .5, .04, .05, std({ color: c, roughness: .6 }), ic, CH - .275, -1.9 + dz, g));
      [-1.3, .9].forEach(z => box(iw - 1.6, .025, .1, M.ledStrip, ic, CH - .03, z, g));
      plight(0xbce4ff, 8.5, 9.5, ic, CH - .35, -.2, g, 0, rm);
      cyl(.08, .08, .5, M.redPaint, rm.ix0 + .2, .25, 2.6, g, 14);
    };

    /* ----- Astra TOEIC ----- */
    BUILD.toeic = (g, rm) => {
      const ic = (rm.ix0 + rm.ix1) / 2;
      const wins = [{ x: ic + 1.5, y: 1.6, w: 1.7, h: 1.5 }, { x: ic + 3.75, y: 1.6, w: 1.7, h: 1.5 }];
      shell(g, rm, { floor: M.oak, wall: M.plasterMint, holes: wins });
      wins.forEach(o => windowFrame(g, o));
      box(3.45, 1.55, .05, M.oakDark, ic - 2.3, 1.65, ZB + .025, g);
      mesh(new THREE.PlaneGeometry(3.3, 1.42), std({ map: boardTex, roughness: .9 }), ic - 2.3, 1.65, ZB + .052, g, false).receiveShadow = true;
      box(3.3, .04, .08, M.oakDark, ic - 2.3, .86, ZB + .06, g);
      bookshelf(g, rm.ix0 + .85, ZB, 1.4, 2.4, .38, M.oakDark, 5);
      plant(g, rm.ix1 - .5, -2.65, 1.4);
      const clock = cyl(.17, .17, .03, M.whiteMetal, ic + 2.62, 2.55, ZB + .02, g, 32); clock.rotation.x = Math.PI / 2;
      // Bàn học dài
      const tx = ic + .4, tz = .3;
      box(4.4, .012, 2.6, M.rugGray, tx, .016, tz, g);
      table(g, tx, tz, 3.6, 1.1, .75, M.oak, M.steelDark, .05);
      [-1.1, 0, 1.1].forEach((dx, i) => {
        chair(g, tx + dx, tz - .85, 0, M.fabricTeal, M.steelDark);
        chair(g, tx + dx, tz + .85, Math.PI, M.fabricTeal, M.steelDark);
        if (i !== 1) {
          const lx = tx + dx, lz = tz - .2;
          box(.34, .015, .24, M.steel, lx, .758, lz, g);
          const scr = new THREE.Group(); scr.position.set(lx, .765, lz - .12); scr.rotation.x = -.28; g.add(scr);
          box(.34, .23, .008, M.steel, 0, .115, 0, scr);
          mesh(new THREE.PlaneGeometry(.31, .2), screenMat(laptopTex), 0, .115, .005, scr, false);
        }
      });
      [['#c2410c', .05], ['#0f766e', .1], ['#eab308', .15]].forEach(([c, y], i) => box(.26 - i * .02, .045, .19, std({ color: c, roughness: .7 }), tx + .55, .75 + y - .02, tz + .25, g));
      const hp = mesh(new THREE.TorusGeometry(.085, .013, 8, 24, Math.PI), M.black, tx - .5, .86, tz + .25, g);
      hp.rotation.y = .4;
      [-1, 1].forEach(s => { const cup = cyl(.04, .04, .03, M.black, tx - .5 + s * .078, .79, tz + .25 - s * .033, g, 14); cup.rotation.x = Math.PI / 2; cup.rotation.z = .4; });
      // Đèn thả
      [-1.1, 0, 1.1].forEach(dx => {
        strut(V(tx + dx, CH, tz), V(tx + dx, 2.32, tz), .006, M.black, g);
        const shade = mesh(new THREE.CylinderGeometry(.06, .24, .22, 28, 1, true), std({ color: 0x174a46, metalness: .5, roughness: .4, side: THREE.DoubleSide }), tx + dx, 2.21, tz, g);
        shade.castShadow = false;
        sph(.05, M.bulb, tx + dx, 2.13, tz, g, 12).castShadow = false;
      });
      plight(0xffdfa8, 6.5, 10.5, tx, 2.1, tz, g, 0, rm);
    };

    /* ----- Phòng đang thi công ----- */
    BUILD.construction = (g, rm, r, k) => {
      const ic = (rm.ix0 + rm.ix1) / 2, iw = rm.ix1 - rm.ix0, prog = clamp(r.progress || 0, 0, 100);
      const flip = k % 2 ? -1 : 1;
      box(iw, .016, D - WT, M.concreteFloor, ic, .012, WT / 2, g);
      [rm.ix0 + .012, rm.ix1 - .012].forEach(x => box(.016, CH, D - WT, M.concreteWall, x, CH / 2, WT / 2, g));
      // Tường gạch xây dở: chiều cao theo tiến độ
      const bh = .45 + (CH - .9) * prog / 100;
      box(iw - .02, bh, WT * .9, M.brick, ic, bh / 2, -D / 2 + WT / 2, g);
      for (let x = rm.ix0 + .16; x < rm.ix0 + iw * (.3 + rnd() * .5); x += .25) box(.23, .075, .11, M.brick, x, bh + .04, -D / 2 + WT / 2 + R(-.04, .04), g);
      [rm.ix0 + .17, rm.ix1 - .17].forEach(x => box(.3, CH - .02, .3, M.concreteWall, x, CH / 2, -D / 2 + .18, g));
      box(iw - .04, .34, .3, M.concreteWall, ic, CH - .18, -D / 2 + .18, g);
      // Giàn giáo
      const sx0 = ic + flip * (iw / 2 - 2.3), sz0 = ZB + .35, sz1 = sz0 + .9, lv = 1.45;
      [-1, 0, 1].forEach(i => {
        const x = sx0 + i * .9 * flip;
        strut(V(x, 0, sz0), V(x, 2.9, sz0), .022, M.galv, g); strut(V(x, 0, sz1), V(x, 2.9, sz1), .022, M.galv, g);
        [.2, lv, 2.7].forEach(y => strut(V(x, y, sz0), V(x, y, sz1), .018, M.galv, g));
        if (i < 1) {
          const x2 = x + .9 * flip;
          [lv, 2.7].forEach(y => { strut(V(x, y, sz0), V(x2, y, sz0), .018, M.galv, g); strut(V(x, y, sz1), V(x2, y, sz1), .018, M.galv, g); });
          strut(V(x, .2, sz1), V(x2, lv, sz1), .016, M.galv, g);
          for (let p = 0; p < 3; p++) box(.9, .04, .26, M.oak, (x + x2) / 2, lv + .04, sz0 + .15 + p * .3, g);
        }
      });
      const lad = new THREE.Group(); lad.position.set(sx0 - flip * 1.2, 0, sz1 + .45); lad.rotation.x = -.28; g.add(lad);
      [-.2, .2].forEach(dx => box(.04, 2.0, .05, M.galv, dx, 1.0, 0, lad));
      for (let y = .25; y < 2; y += .3) box(.4, .03, .03, M.galv, 0, y, 0, lad);
      // Pallet gạch, bao xi măng, xe rùa
      const px = ic - flip * (iw / 2 - 1.3), pz = .4;
      for (let i = 0; i < 5; i++) box(.1, .1, 1.0, M.oakDark, px - .4 + i * .2, .05, pz, g);
      box(1.0, .03, 1.0, M.oakDark, px, .115, pz, g);
      const bricks = new THREE.InstancedMesh(boxGeo(.23, .075, .11), M.brick, 120);
      const m4 = new THREE.Matrix4(); let n = 0;
      for (let y = 0; y < 6; y++) for (let a = 0; a < 4; a++) for (let b = 0; b < 5; b++) {
        if (y === 5 && rnd() < .5) continue;
        m4.makeTranslation(px - .36 + a * .24, .17 + y * .078, pz - .4 + b * .2);
        bricks.setMatrixAt(n++, m4);
      }
      bricks.count = n; bricks.castShadow = bricks.receiveShadow = true; g.add(bricks);
      for (let i = 0; i < 5; i++) { const b = box(.46, .12, .32, M.bag, px + flip * 1.1 + (i % 2) * .05, .06 + Math.floor(i / 2) * .12, pz + (i % 2 ? .3 : -.05), g); b.rotation.y = R(-.15, .15); }
      const wb = new THREE.Group(); wb.position.set(ic + flip * .6, 0, 1.6); wb.rotation.y = flip * .6; g.add(wb);
      const tray = box(.62, .22, .5, M.greenPaint, 0, .45, 0, wb); tray.rotation.z = .08;
      const wheel = mesh(new THREE.TorusGeometry(.16, .05, 10, 24), M.black, .45, .2, 0, wb); wheel.rotation.y = Math.PI / 2;
      [-1, 1].forEach(s => { strut(V(.45, .2, s * .05), V(-.7, .55, s * .22), .015, M.steelDark, wb); strut(V(-.25, .4, s * .2), V(-.3, 0, s * .2), .015, M.steelDark, wb); });
      cyl(.15, .13, .3, M.steelDark, px + flip * .2, .15, 1.6, g, 16);
      // Rào chắn + biển (nhóm riêng để rung nhẹ khi bấm, không dịch tường phòng)
      const bar = new THREE.Group(); bar.position.set(ic, 0, 2.5); g.add(bar);
      [-.65, .65].forEach(dx => [-1, 1].forEach(s => strut(V(dx, .95, 0), V(dx + s * .12, 0, s * .18), .02, M.oakDark, bar)));
      box(1.5, .18, .04, M.stripe, 0, .88, 0, bar);
      box(1.5, .14, .04, M.stripe, 0, .45, 0, bar);
      mesh(new THREE.PlaneGeometry(.92, .46), std({ map: signTex, roughness: .6 }), 0, 1.28, .025, bar);
      box(.95, .49, .02, M.steelDark, 0, 1.28, .005, bar);
      rm.bar = bar;
      // Bóng đèn công trường đung đưa
      const pv = new THREE.Group(); pv.position.set(ic - flip * .8, CH, -.6); g.add(pv);
      strut(V(0, 0, 0), V(0, -.75, 0), .006, M.black, pv);
      sph(.06, M.bulb, 0, -.8, 0, pv, 14).castShadow = false;
      plight(0xffcf8a, 3.5, 6, 0, -.85, 0, pv, 0, rm);
      if (!reduce) { const ph = k * 1.7; anims.push(t => { pv.rotation.z = Math.sin(t * 1.3 + ph) * .06 + Math.sin(t * 12) * .22 * rm.shake; }); }
      box(iw, .05, .006, M.stripe, ic, .95, D / 2 - .08, g);
    };

    BUILD.generic = (g, rm) => {
      shell(g, rm, { floor: M.oak, wall: M.plaster });
      plight(0xfff0dc, 4, 5, (rm.ix0 + rm.ix1) / 2, 2.6, .5, g, 0, rm);
    };

    /* ---------- Đèn trần rọi xuống khi hover vào phòng ---------- */
    const spotPoolTex = (() => {
      const [c, g] = cv(256, 256);
      const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
      gr.addColorStop(0, 'rgba(255,255,255,1)');
      gr.addColorStop(.45, 'rgba(255,255,255,.45)');
      gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
      return t;
    })();
    const SPOT_COLORS = { server: 0x8be0ff, study: 0xffcf87, toeic: 0xfff0c8, construction: 0xffcc70 };
    const BEAM_VERT = `
      varying vec2 vUv;
      varying vec3 vN;
      varying vec3 vV;
      void main() {
        vUv = uv;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vN = normalize(normalMatrix * normal);
        vV = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }`;
    const BEAM_FRAG = `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vN;
      varying vec3 vV;
      void main() {
        float edge = pow(abs(dot(normalize(vN), normalize(vV))), 1.5);
        float vert = smoothstep(0.0, 0.62, vUv.y) * smoothstep(1.0, 0.88, vUv.y);
        gl_FragColor = vec4(uColor, edge * vert * uOpacity);
      }`;
    // Dùng chung 1 SpotLight duy nhất cho phòng đang hover (giảm mạnh số đèn trong shader)
    const hoverSpot = new THREE.SpotLight(0xffe8b8, 0, CH * 2.4, Math.PI / 3.2, .75, 1.5);
    house.add(hoverSpot, hoverSpot.target);
    function addHoverSpot(rm, type) {
      const col = new THREE.Color(SPOT_COLORS[type] || 0xffe8b8);
      const sx = rm.cx, sy = rm.y0 + CH - .03, sz = .25;
      const iw = rm.ix1 - rm.ix0;
      const rBot = Math.min(2.5, iw * .36);
      // Chụp đèn âm trần + thấu kính phát sáng
      const fix = cyl(.22, .22, .03, M.steelDark, sx, sy, sz, house, 20);
      fix.castShadow = false;
      const lensMat = std({ color: col, emissive: col, emissiveIntensity: .15, roughness: .2 });
      const lens = mesh(new THREE.CircleGeometry(.17, 20), lensMat, sx, sy - .017, sz, house, false);
      lens.rotation.x = Math.PI / 2;
      // Luồng sáng volumetric mềm (không viền cứng)
      const beamMat = new THREE.ShaderMaterial({
        uniforms: { uColor: { value: col }, uOpacity: { value: 0 } },
        vertexShader: BEAM_VERT, fragmentShader: BEAM_FRAG,
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide
      });
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(.17, rBot, CH - .06, 28, 1, true), beamMat);
      beam.position.set(sx, rm.y0 + (CH - .06) / 2, sz);
      beam.visible = false; beam.renderOrder = 3;
      house.add(beam);
      // Quầng sáng trên mặt sàn
      const poolMat = new THREE.MeshBasicMaterial({ map: spotPoolTex, color: col, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
      const pool = new THREE.Mesh(new THREE.PlaneGeometry(rBot * 2.1, rBot * 1.9), poolMat);
      pool.rotation.x = -Math.PI / 2;
      pool.position.set(sx, rm.y0 + .035, sz);
      pool.visible = false; pool.renderOrder = 3;
      house.add(pool);
      rm.spot = { col, sx, sy: sy - .04, sz, y0: rm.y0, beam, beamMat, pool, poolMat, lensMat };
    }

    /* ---------- Biển tên nhỏ dựng ở góc từng phòng ---------- */
    const SIGN_ACCENTS = { server: '#38bdf8', study: '#fbbf24', toeic: '#5eead4', construction: '#facc15' };
    function addRoomSign(rm, type) {
      const iw = rm.ix1 - rm.ix0;
      const sw = Math.min(2.1, iw * .37), sh = .42, sy = .62;
      const sx = rm.ix1 - sw * .52 - .28, sz = D / 2 - .56;
      const accent = SIGN_ACCENTS[type] || '#e2e8f0';
      const [c, ctx] = cv(512, 104);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso;
      const draw = () => {
        const title = rm.cfg().title || '';
        ctx.fillStyle = '#141c28'; ctx.fillRect(0, 0, 512, 104);
        ctx.strokeStyle = accent; ctx.lineWidth = 4; ctx.strokeRect(5, 5, 502, 94);
        ctx.fillStyle = '#f8fafc'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.font = '800 42px "Baloo 2", system-ui, sans-serif';
        ctx.fillText(title, 256, 54, 464);
        t.needsUpdate = true;
      };
      draw();
      const sg = new THREE.Group();
      sg.position.set(sx, 0, sz);
      sg.rotation.y = -.26;
      rm.g.add(sg);
      // Hai chân thép mảnh + đế dựng trên sàn phòng
      const legX = sw * .34;
      [-legX, legX].forEach(lx => {
        box(.04, sy - sh / 2 + .06, .04, M.steelDark, lx, (sy - sh / 2 + .06) / 2 + .01, -.02, sg);
        box(.12, .02, .26, M.steelDark, lx, .02, 0, sg);
      });
      // Mặt biển nghiêng nhẹ về phía người xem
      const board = new THREE.Group();
      board.position.set(0, sy, 0);
      board.rotation.x = -.14;
      sg.add(board);
      box(sw + .06, sh + .06, .04, M.steelDark, 0, 0, -.02, board);
      const faceMat = std({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: .35, roughness: .42, metalness: .1 });
      mesh(new THREE.PlaneGeometry(sw, sh), faceMat, 0, 0, .003, board, false);
      rm.sign = { draw, faceMat };
    }

    /* ---------- Cửa phòng (nhìn được cả từ trong lẫn ngoài hành lang thang) ---------- */
    function addSideDoor(fg, type, underground) {
      const z = 1.42, dw = .94, dh = 2.16;
      const dg = new THREE.Group(); dg.position.set(0, 0, z); fg.add(dg);
      const xMid = underground ? W / 2 - WT - .03 : W / 2 - WT / 2;
      const fd = underground ? .08 : WT + .08;
      const ld = underground ? .05 : WT + .05;
      const fMat = type === 'study' ? M.rosewood : type === 'toeic' ? M.oakDark : type === 'server' ? M.steelDark : M.oakDark;
      const lMat = type === 'study' ? M.rosewood : type === 'toeic' ? M.oak : type === 'server' ? M.steelDark : M.oak;
      const hMat = type === 'study' ? M.gold : M.steel;
      // Khung bao + ngưỡng cửa
      box(fd, dh + .06, .08, fMat, xMid, (dh + .06) / 2, -dw / 2 - .04, dg);
      box(fd, dh + .06, .08, fMat, xMid, (dh + .06) / 2, dw / 2 + .04, dg);
      box(fd, .08, dw + .16, fMat, xMid, dh + .04, 0, dg);
      box(fd + .02, .03, dw + .16, M.steelDark, xMid, .015, 0, dg);
      // Cánh cửa
      box(ld, dh, dw, lMat, xMid, dh / 2, 0, dg);
      // Ô kính / chỉ trang trí trên cánh cửa
      if (type === 'toeic') {
        box(ld + .012, 1.15, .26, M.darkGlass, xMid, 1.32, .12, dg);
      } else if (type === 'server') {
        box(ld + .012, .44, .34, M.darkGlass, xMid, 1.56, 0, dg);
        // Đầu đọc thẻ an ninh có đèn xanh
        box(.04, .16, .1, M.black, xMid - .04, 1.25, -.62, dg);
        box(.05, .025, .05, std({ color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 2 }), xMid - .045, 1.3, -.62, dg);
      } else if (type === 'study') {
        box(ld + .01, .75, .64, M.oakDark, xMid, 1.55, 0, dg);
        box(ld + .01, .62, .64, M.oakDark, xMid, .62, 0, dg);
      }
      // Tay nắm hai mặt (tầng hầm chỉ mặt trong)
      const sides = underground ? [-1] : [-1, 1];
      sides.forEach(sd => {
        const hx = xMid + sd * (ld / 2 + .035);
        box(.05, .04, .04, hMat, hx - sd * .015, 1.02, -.34, dg);
        box(.025, .025, .14, hMat, hx, 1.02, -.29, dg);
      });
    }
    function addPartitionDoor(fg, xWall) {
      const z = 1.45, dw = .88, dh = 2.1;
      const dg = new THREE.Group(); dg.position.set(xWall, 0, z); fg.add(dg);
      box(.21, dh + .05, .07, M.oakDark, 0, (dh + .05) / 2, -dw / 2 - .035, dg);
      box(.21, dh + .05, .07, M.oakDark, 0, (dh + .05) / 2, dw / 2 + .035, dg);
      box(.21, .07, dw + .14, M.oakDark, 0, dh + .035, 0, dg);
      box(.17, dh, dw, M.oak, 0, dh / 2, 0, dg);
      [-1, 1].forEach(sd => box(.03, .03, .13, M.steel, sd * .11, 1.0, -.28, dg));
    }

    /* ---------- Dựng các tầng ---------- */
    plan.forEach(p => {
      const fg = new THREE.Group(); fg.position.y = p.y0; house.add(fg);
      box(W + .28, SLAB, D + .24, p.ug ? M.concreteWall : M.slab, 0, -SLAB / 2, .02, fg);
      const ext = p.ug ? M.concreteWall : M.render;
      [-1, 1].forEach(s => {
        box(WT, CH, D, ext, s * (W / 2 - WT / 2), CH / 2, 0, fg);
        box(.28, CH, .28, ext, s * (W / 2 - .06), CH / 2, D / 2 - .08, fg);
      });
      if (!p.ug) {
        // Cửa sổ giả trên tường hông (nhìn từ ngoài)
        [-1, 1].forEach(s => {
          const x = s * (W / 2 + .005);
          const gl = mesh(new THREE.PlaneGeometry(1.4, 1.3), M.darkGlass, x, 1.6, -.6, fg, false);
          gl.rotation.y = s * Math.PI / 2;
          box(.06, .08, 1.56, M.whiteMetal, x + s * .03, 2.29, -.6, fg);
          box(.06, .08, 1.56, M.whiteMetal, x + s * .03, .91, -.6, fg);
          box(.06, 1.3, .08, M.whiteMetal, x + s * .03, 1.6, -1.34, fg);
          box(.06, 1.3, .08, M.whiteMetal, x + s * .03, 1.6, .14, fg);
          box(.06, 1.3, .05, M.whiteMetal, x + s * .03, 1.6, -.6, fg);
          box(.14, .05, 1.7, M.slab, x + s * .07, .86, -.6, fg);
        });
      }
      const rs = p.f.rooms, n = rs.length, rw = W / n;
      addSideDoor(fg, rs[n - 1].type, p.ug);
      rs.forEach((_, ri) => {
        const x0 = -W / 2 + rw * ri, cx = x0 + rw / 2;
        if (ri > 0) {
          box(.15, CH, D - WT, M.plaster, x0, CH / 2, WT / 2, fg);
          addPartitionDoor(fg, x0);
        }
        const g = new THREE.Group(); g.position.set(cx, 0, 0); fg.add(g);
        const rm = {
          fi: p.fi, ri, y0: p.y0, cx, w: rw, g, level: p.f.level, hover: 0, goal: 0, shake: 0,
          ix0: (ri === 0 ? -W / 2 + WT : x0 + .075) - cx,
          ix1: (ri === n - 1 ? W / 2 - WT : x0 + rw - .075) - cx,
          cfg: () => HH.L().floors[p.fi].rooms[ri]
        };
        const r = rm.cfg();
        const same = rooms.filter(o => o.cfg().type === r.type).length;
        (BUILD[r.type] || BUILD.generic)(g, rm, r, same);
        const hit = new THREE.Mesh(new THREE.BoxGeometry(rw - .1, CH - .05, D), M.hit);
        hit.position.set(cx, p.y0 + CH / 2, 0); hit.userData.rm = rm;
        house.add(hit); hits.push(hit);
        const frame = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(rw - .16, CH - .08, D - WT - .04)),
          new THREE.LineBasicMaterial({ color: 0xffc95c, transparent: true, opacity: 0 }));
        frame.position.set(cx, p.y0 + CH / 2, WT / 2); frame.visible = false;
        house.add(frame); rm.frame = frame;
        addHoverSpot(rm, r.type);
        addRoomSign(rm, r.type);
        rooms.push(rm);
      });
    });
    // Sàn mái của tầng trên cùng + viền mặt tiền các tầng
    box(W + .28, SLAB, D + .24, M.slab, 0, topY - SLAB / 2, .02, house);
    for (let k = 1; k <= upF.length; k++) box(W + .32, .06, .08, M.whiteMetal, 0, k * H - SLAB - .03, D / 2 + .14, house);

    /* ---------- Cầu thang bộ kiến trúc bên hông phải (kết nối các tầng nổi) ---------- */
    if (upF.length > 1) {
      const st = new THREE.Group(); house.add(st);
      const x0 = W / 2 + .16, sw = 2.08, x1 = x0 + sw, xm = x0 + sw / 2;
      const zBack = .88, zLand = 1.92, zMid0 = 3.24, zMid1 = 3.96;
      const topH = (upF.length - 1) * H + 1.04;
      // 4 trụ thép góc cầu thang chạy từ mặt đất lên tầng cao nhất
      [[x0 + .06, zBack + .06], [x1 - .06, zBack + .06], [x0 + .06, zMid1 - .06], [x1 - .06, zMid1 - .06]]
        .forEach(([x, z]) => box(.08, topH, .08, M.steelDark, x, topH / 2, z, st));
      // Bệ lát đá lối vào chân thang tầng trệt
      box(sw + .5, .06, 1.5, M.paving, xm + .15, .03, (zBack + zLand) / 2 + .1, st);
      const stRail = (a, b, glass = true) => {
        strut(a.clone().add(V(0, .98, 0)), b.clone().add(V(0, .98, 0)), .024, M.steelDark, st, 8);
        strut(a.clone().add(V(0, .5, 0)), b.clone().add(V(0, .5, 0)), .014, M.steel, st, 6);
        if (glass) {
          const len = a.distanceTo(b), mid = a.clone().lerp(b, .5);
          const pane = mesh(new THREE.BoxGeometry(len, .86, .02), M.glass, mid.x, mid.y + .48, mid.z, st, false);
          pane.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x);
          pane.renderOrder = 2;
        }
      };
      for (let k = 0; k < upF.length; k++) {
        const y = k * H;
        // Chiếu tới trước cửa từng tầng
        box(sw, .14, zLand - zBack, M.slab, xm, y - .07, (zBack + zLand) / 2, st);
        stRail(V(x0 + .06, y, zBack + .06), V(x1 - .06, y, zBack + .06));
        stRail(V(x1 - .06, y, zBack + .06), V(x1 - .06, y, zLand));
        if (k === upF.length - 1) stRail(V(x0 + .06, y, zLand), V(xm, y, zLand));
        if (k < upF.length - 1) {
          const ym = y + H / 2, steps = 7, dz = (zMid0 - zLand) / steps, dy = (H / 2) / steps;
          const laneW = sw / 2 - .12, xIn = x0 + sw / 4 + .02, xOut = x1 - sw / 4 - .02;
          // Vế dưới (đi ra trước)
          [-laneW / 2 + .06, laneW / 2 - .06].forEach(dx =>
            strut(V(xIn + dx, y - .06, zLand), V(xIn + dx, ym - .06, zMid0), .04, M.steelDark, st, 6));
          for (let i = 0; i < steps; i++) {
            box(laneW, .055, .24, M.oak, xIn, y + (i + 1) * dy - .03, zLand + (i + .5) * dz, st);
          }
          strut(V(xm, y + .98, zLand), V(xm, ym + .98, zMid0), .022, M.steelDark, st, 8);
          // Chiếu nghỉ giữa tầng
          box(sw, .12, zMid1 - zMid0, M.slab, xm, ym - .06, (zMid0 + zMid1) / 2, st);
          stRail(V(x0 + .06, ym, zMid1 - .06), V(x1 - .06, ym, zMid1 - .06));
          stRail(V(x0 + .06, ym, zMid0), V(x0 + .06, ym, zMid1 - .06));
          stRail(V(x1 - .06, ym, zMid0), V(x1 - .06, ym, zMid1 - .06));
          // Vế trên (quay ngược lại lên tầng trên)
          [-laneW / 2 + .06, laneW / 2 - .06].forEach(dx =>
            strut(V(xOut + dx, ym - .06, zMid0), V(xOut + dx, y + H - .06, zLand), .04, M.steelDark, st, 6));
          for (let i = 0; i < steps; i++) {
            box(laneW, .055, .24, M.oak, xOut, ym + (i + 1) * dy - .03, zMid0 - (i + .5) * dz, st);
          }
          strut(V(x1 - .06, ym + .98, zMid0), V(x1 - .06, y + H + .98, zLand), .022, M.steelDark, st, 8);
          strut(V(xm, ym + .98, zMid0), V(xm, y + H + .98, zLand), .022, M.steelDark, st, 8);
        }
      }
    }

    /* ---------- Mái ngói (đang lợp dở một bên) ---------- */
    (() => {
      const s = W / 2 + .55, hR = 2.7, a = Math.atan2(hR, s), L = Math.hypot(s, hR), RD = D + 1.1, th = .14;
      const roof = new THREE.Group(); roof.position.y = topY; house.add(roof);
      const left = box(L, th, RD, M.roof, -s / 2, hR / 2 + th / 2, 0, roof); left.rotation.z = a;
      const cover = .5, zEnd = -RD / 2 + RD * cover;
      const right = box(L, th, RD * cover, M.roof, s / 2, hR / 2 + th / 2, -RD / 2 + RD * cover / 2, roof); right.rotation.z = -a;
      for (let z = zEnd + .1; z < RD / 2; z += .6) { const rf = box(L, .16, .07, M.oak, s / 2, hR / 2 - .02, z, roof); rf.rotation.z = -a; }
      for (let i = 1; i < 6; i++) {
        const f = i / 6, x = s * (1 - f), y = hR * f + .07;
        box(.05, .04, RD / 2 - zEnd - .1, M.oak, x, y, (zEnd + RD / 2) / 2 + .05, roof);
      }
      box(.3, .14, RD, M.roof, 0, hR + .08, 0, roof);
      const tri = new THREE.Shape();
      tri.moveTo(-W / 2, 0); tri.lineTo(W / 2, 0); tri.lineTo(0, hR * (W / 2) / s); tri.lineTo(-W / 2, 0);
      const hole = new THREE.Path(); hole.absarc(0, 1.05, .5, 0, Math.PI * 2, true); tri.holes.push(hole);
      const gab = mesh(new THREE.ExtrudeGeometry(tri, { depth: .2, bevelEnabled: false, curveSegments: 40 }), M.render, 0, 0, D / 2 - .3, roof);
      const back = new THREE.Shape(); back.moveTo(-W / 2, 0); back.lineTo(W / 2, 0); back.lineTo(0, hR * (W / 2) / s); back.lineTo(-W / 2, 0);
      mesh(new THREE.ExtrudeGeometry(back, { depth: .2, bevelEnabled: false }), M.render, 0, 0, -D / 2 + .05, roof);
      mesh(new THREE.TorusGeometry(.53, .06, 10, 48), M.oakDark, 0, 1.05, D / 2 - .08, roof);
      box(1.0, .04, .04, M.oakDark, 0, 1.05, D / 2 - .2, roof); box(.04, 1.0, .04, M.oakDark, 0, 1.05, D / 2 - .2, roof);
      const glow = mesh(new THREE.CircleGeometry(.5, 40), M.darkGlass, 0, 1.05, D / 2 - .24, roof, false);
      glow.rotation.y = 0;
      [-1, 1].forEach(sd => { const fb = box(L, .22, .05, M.whiteMetal, sd * s / 2, hR / 2 - .02, RD / 2, roof); fb.rotation.z = -sd * a; });
      // Ống khói
      const cx = -3.1, cz = -1.2;
      box(.75, 2.5, .75, M.brick, cx, 1.25, cz, roof);
      box(.9, .1, .9, M.concreteWall, cx, 2.55, cz, roof);
      if (!reduce) {
        const puffs = [];
        for (let i = 0; i < 6; i++) {
          const m = sph(.25, new THREE.MeshStandardMaterial({ color: 0xdedede, transparent: true, opacity: .4, roughness: 1, depthWrite: false }), cx, 2.8, cz, roof, 12);
          m.castShadow = false; puffs.push({ m, o: i / 6 });
        }
        anims.push(t => puffs.forEach(p => {
          const f = (t * .12 + p.o) % 1;
          p.m.position.set(cx + f * 1.2, 2.7 + f * 2.6, cz + Math.sin(f * 6 + p.o * 9) * .15);
          p.m.scale.setScalar(.5 + f * 2);
          p.m.material.opacity = .45 * (1 - f) * smoothstep(f, 0, .12);
        }));
      }
    })();

    /* ---------- Mặt đất, sân trũng (lightwell) trước tầng hầm ---------- */
    const ground = new THREE.Group(); scene.add(ground);
    const E = Math.min(bottomY, 0) - 1.2, BIG = 320;
    const gbox = (x0, x1, z0, z1) => { const m = box(x1 - x0, -E, z1 - z0, M.grass, (x0 + x1) / 2, E / 2, (z0 + z1) / 2, ground); m.castShadow = false; return m; };
    const hasBase = bottomY < 0;
    const zc = D / 2 + (hasBase ? CY : 0);
    gbox(-BIG, BIG, -BIG, -D / 2);
    gbox(-BIG, -W / 2, -D / 2, BIG);
    gbox(W / 2, BIG, -D / 2, BIG);
    gbox(-W / 2, W / 2, zc, BIG);
    if (hasBase) {
      const by = bottomY, dh = -by;
      box(W, .1, CY, M.paving, 0, by - .05, D / 2 + CY / 2, ground);
      box(.25, dh, CY, M.concreteWall, -W / 2 + .125, by / 2, D / 2 + CY / 2, ground);
      box(.25, dh, CY, M.concreteWall, W / 2 - .125, by / 2, D / 2 + CY / 2, ground);
      box(W, dh, .25, M.concreteWall, 0, by / 2, zc - .125, ground);
      // gờ đá + lan can kính
      box(.45, .08, CY + .2, M.slab, -W / 2 + .1, .04, D / 2 + CY / 2, ground);
      box(.45, .08, CY + .2, M.slab, W / 2 - .1, .04, D / 2 + CY / 2, ground);
      box(W + .2, .08, .45, M.slab, 0, .04, zc - .1, ground);
      const rail = (a, b) => {
        const len = a.distanceTo(b), mid = a.clone().lerp(b, .5);
        const pane = mesh(new THREE.BoxGeometry(len, .95, .02), M.glass, mid.x, .56, mid.z, ground, false);
        pane.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x); pane.renderOrder = 2;
        strut(V(a.x, 1.05, a.z), V(b.x, 1.05, b.z), .025, M.steel, ground, 10);
      };
      rail(V(-W / 2 + .1, 0, D / 2 + .2), V(-W / 2 + .1, 0, zc - .1));
      rail(V(W / 2 - .1, 0, D / 2 + .2), V(W / 2 - .1, 0, zc - .1));
      rail(V(-W / 2 + .1, 0, zc - .1), V(-1.1, 0, zc - .1));
      rail(V(.2, 0, zc - .1), V(W / 2 - .1, 0, zc - .1));
      // bậc thang lên sân trước
      const steps = Math.ceil(dh / .18), rise = dh / steps, run = Math.min(.28, (W - 3) / steps);
      for (let i = 0; i < steps; i++) box(run, rise * (i + 1), 1.1, M.slab, -W / 2 + .25 + run * (i + .5), by + rise * (i + 1) / 2, zc - .25 - .55, ground);
      // bồn cây, ghế, đèn sân
      [[-1.8, 0], [2.6, 1]].forEach(([x], i) => {
        box(2.2, .55, .8, M.concreteWall, x, by + .275, D / 2 + 1.5 + i * .4, ground);
        box(2.1, .02, .7, M.soil, x, by + .56, D / 2 + 1.5 + i * .4, ground);
        for (let k = 0; k < 4; k++) blob(R(.28, .4), leafMats[(k + i) % 5], x - .75 + k * .5, by + .75, D / 2 + 1.5 + i * .4 + R(-.1, .1), ground, 1, .8, 1);
      });
      box(1.6, .06, .45, M.oak, 4.2, by + .45, zc - 1.0, ground);
      [-.65, .65].forEach(dx => box(.08, .42, .4, M.steelDark, 4.2 + dx, by + .21, zc - 1.0, ground));
      [[-5.4, D / 2 + .6], [5.4, D / 2 + .6]].forEach(([x, z]) => { cyl(.07, .07, .7, M.steelDark, x, by + .35, z, ground, 12); cyl(.075, .075, .08, M.lampHead, x, by + .72, z, ground, 12); });
    }
    // Đèn đường
    (() => {
      const lx = -W / 2 - 1.8, lz = zc + 1.6;
      cyl(.07, .1, 4.4, M.steelDark, lx, 2.2, lz, ground, 14);
      strut(V(lx, 4.3, lz), V(lx + .9, 4.45, lz), .04, M.steelDark, ground, 10);
      box(.5, .1, .26, M.steelDark, lx + 1.05, 4.42, lz, ground);
      box(.42, .03, .2, M.lampHead, lx + 1.05, 4.36, lz, ground);
      plight(0xffc26b, 0, 22, lx + 1.05, 4.2, lz, ground, 18);
    })();

    /* ---------- Cây cối & đồi xa ---------- */
    function tree(x, z, s = 1, shadow = true) {
      const t = new THREE.Group(); t.position.set(x, 0, z); scene.add(t);
      const h = R(2.2, 3.2) * s;
      const trunk = cyl(.1 * s, .18 * s, h, M.bark, 0, h / 2, 0, t, 10); trunk.castShadow = shadow;
      const n = shadow ? 7 : 4;
      for (let i = 0; i < n; i++) {
        const b = blob(R(.8, 1.4) * s, leafMats[Math.floor(rnd() * leafMats.length)], R(-.9, .9) * s, h + R(-.2, 1.6) * s, R(-.9, .9) * s, t);
        b.castShadow = shadow;
      }
      return t;
    }
    [[-10.5, -1.5, 1.2], [-14, 6, 1.4], [-9.5, 11, 1], [12, 9.5, 1.3], [-5, -11, 1.5], [4, -13, 1.3], [16, -3, 1.1], [-18, -8, 1.6]].forEach(([x, z, s]) => tree(x, z, s));
    for (let i = 0; i < 26; i++) {
      const a = R(-Math.PI * .95, -Math.PI * .05), d = R(28, 70);
      tree(Math.cos(a) * d * 1.3, Math.sin(a) * d, R(1.2, 2), false);
    }
    [[-W / 2 - .9, 1.5], [-W / 2 - 1.1, -1.2], [W / 2 + 2.9, 3.3], [W / 2 + .9, -2.5]].forEach(([x, z], i) => {
      blob(R(.6, .8), leafMats[i % 5], x, .4, z, scene, 1.2, .7, 1);
    });
    const hillMat = std({ color: 0x6f8a5e, roughness: 1 });
    [[-160, -190, 70], [-40, -230, 90], [90, -210, 80], [200, -170, 70], [-260, -120, 60]].forEach(([x, z, r]) => {
      const h = mesh(new THREE.SphereGeometry(r, 32, 16), hillMat, x, -r * .55, z, scene, false); h.scale.set(1.6, 1, 1);
    });

    /* ---------- Cần cẩu tháp ---------- */
    (() => {
      const cr = new THREE.Group(); cr.position.set(W / 2 + 3.8, 0, -D / 2 - 2.6); scene.add(cr);
      const Hm = topY + 7.5, s = .8, seg = 1.6, r = .045;
      box(3, .6, 3, M.concreteWall, 0, .2, 0, cr);
      const cs = [[-s, -s], [s, -s], [s, s], [-s, s]];
      cs.forEach(([x, z]) => strut(V(x, .5, z), V(x, Hm, z), r * 1.5, M.yellow, cr));
      let flipD = false;
      for (let y = .5; y < Hm - .01; y += seg) {
        const y2 = Math.min(y + seg, Hm);
        for (let i = 0; i < 4; i++) {
          const [x1, z1] = cs[i], [x2, z2] = cs[(i + 1) % 4];
          strut(V(x1, y2, z1), V(x2, y2, z2), r, M.yellow, cr);
          if (flipD) strut(V(x1, y, z1), V(x2, y2, z2), r * .8, M.yellow, cr);
          else strut(V(x2, y, z2), V(x1, y2, z1), r * .8, M.yellow, cr);
        }
        flipD = !flipD;
      }
      const top = new THREE.Group(); top.position.y = Hm; cr.add(top);
      box(2, .35, 2, M.yellow, 0, .17, 0, top);
      box(1.1, 1.1, 1.2, M.yellow, .35, .9, 1.3, top);
      box(1.12, .6, 1.0, M.darkGlass, .35, 1.0, 1.32, top);
      const L = 19, Lc = 6.5, jh = 1.1, jw = .5, y0 = .45;
      strut(V(1, y0, -jw), V(-L, y0, -jw), r, M.yellow, top); strut(V(1, y0, jw), V(-L, y0, jw), r, M.yellow, top);
      strut(V(1, y0 + jh, 0), V(-L + .6, y0 + jh, 0), r, M.yellow, top);
      for (let x = 1; x > -L + .5; x -= 1.4) {
        [-jw, jw].forEach(zz => { strut(V(x, y0, zz), V(x - .7, y0 + jh, 0), r * .7, M.yellow, top); strut(V(x - .7, y0 + jh, 0), V(x - 1.4, y0, zz), r * .7, M.yellow, top); });
        strut(V(x, y0, -jw), V(x, y0, jw), r * .7, M.yellow, top);
      }
      strut(V(1, y0, -jw), V(Lc, y0, -jw), r, M.yellow, top); strut(V(1, y0, jw), V(Lc, y0, jw), r, M.yellow, top);
      box(Lc - 1, .04, 1.0, M.galv, (Lc + 1) / 2, y0, 0, top);
      box(1.2, 1.4, 1.1, M.concreteWall, Lc - .8, -.3, 0, top);
      [[.9, -.7], [.9, .7], [-.5, -.7], [-.5, .7]].forEach(([x, z]) => strut(V(x, y0, z), V(.2, 4.4, 0), r, M.yellow, top));
      strut(V(.2, 4.4, 0), V(-L * .62, y0 + jh, 0), .015, M.steel, top);
      strut(V(.2, 4.4, 0), V(Lc, y0, 0), .015, M.steel, top);
      sph(.12, M.beacon, .2, 4.55, 0, top, 12);
      sph(.1, M.beacon, -L + .3, y0 + .2, 0, top, 10);
      const trolley = new THREE.Group(); trolley.position.set(-11, y0 - .05, 0); top.add(trolley);
      box(.8, .25, 1.1, M.steelDark, 0, 0, 0, trolley);
      const cable = mesh(new THREE.CylinderGeometry(.012, .012, 1, 6), M.black, 0, 0, 0, trolley);
      const hook = new THREE.Group(); trolley.add(hook);
      box(.35, .45, .25, M.yellow, 0, -.22, 0, hook);
      const load = new THREE.Group(); load.position.y = -1.6; hook.add(load);
      [[-.5, -.4], [.5, -.4], [.5, .4], [-.5, .4]].forEach(([x, z]) => strut(V(0, 1.15, 0), V(x, .32, z), .006, M.black, load));
      box(1.1, .12, .9, M.oakDark, 0, .06, 0, load);
      box(1.0, .3, .8, M.brick, 0, .27, 0, load);
      anims.push(t => {
        top.rotation.y = reduce ? -.25 : -.25 + Math.sin(t * .06) * .16;
        const len = reduce ? 6 : 6 + Math.sin(t * .23) * 1.4;
        cable.scale.y = len; cable.position.y = -len / 2;
        hook.position.y = -len;
      });
    })();

    /* ---------- Bầu trời, ánh sáng ---------- */
    const sky = new Sky(); sky.scale.setScalar(3000); scene.add(sky);
    const su = sky.material.uniforms;
    su.turbidity.value = 5; su.rayleigh.value = 1.4; su.mieCoefficient.value = .004; su.mieDirectionalG.value = .82;
    const hemi = new THREE.HemisphereLight(0xcfe6ff, 0x5b4a33, .55); scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xfff1dc, 3);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 1, far: 120 });
    sun.shadow.bias = -.0005; sun.shadow.normalBias = .03; sun.shadow.radius = 3;
    const sunTarget = new THREE.Object3D(); sunTarget.position.set(0, 3, 0); scene.add(sunTarget); sun.target = sunTarget;
    scene.add(sun);
    const starGeo = new THREE.BufferGeometry(), sp = [];
    for (let i = 0; i < 1600; i++) { const v = V(R(-1, 1), R(.05, 1), R(-1, 1)).normalize().multiplyScalar(1500); sp.push(v.x, v.y, v.z); }
    starGeo.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
    const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false }));
    scene.add(stars);
    const moonDir = V(-.5, .55, -.65).normalize();
    const moon = new THREE.Mesh(new THREE.SphereGeometry(22, 24, 16), new THREE.MeshBasicMaterial({ color: 0xf6f1de, transparent: true, opacity: 0, fog: false }));
    moon.position.copy(moonDir).multiplyScalar(1400); scene.add(moon);
    const moonLightDir = V(-.45, .8, .55).normalize();
    const cSun = new THREE.Color(0xfff1dc), cMoon = new THREE.Color(0x9fb6ff);
    const fogDay = new THREE.Color(0xbfd6e6), fogNight = new THREE.Color(0x0b1424);
    const sunPos = V(), lightDir = V();
    let nightT = isNight() ? 1 : 0, nightGoal = nightT;
    function applyTime() {
      const t = nightT;
      sunPos.setFromSphericalCoords(1, degToRad(90 - lerp(34, -9, t)), degToRad(32));
      su.sunPosition.value.copy(sunPos);
      lightDir.copy(sunPos).lerp(moonLightDir, smoothstep(t, .2, .8)).normalize();
      sun.position.copy(lightDir).multiplyScalar(50).add(sunTarget.position);
      sun.intensity = lerp(3.0, .45, t);
      sun.color.copy(cSun).lerp(cMoon, t);
      hemi.intensity = lerp(.55, .09, t);
      scene.environmentIntensity = lerp(.5, .07, t);
      renderer.toneMappingExposure = lerp(.82, 1.15, t);
      stars.material.opacity = smoothstep(t, .45, 1);
      moon.material.opacity = smoothstep(t, .45, 1);
      scene.fog.color.copy(fogDay).lerp(fogNight, t);
      emisRegs.forEach(o => { o.mat.emissiveIntensity = lerp(o.day, o.night, t); });
    }
    applyTime();

    /* ---------- Camera, điều khiển ---------- */
    const controls = new OrbitControls(camera, canvas);
    Object.assign(controls, {
      enableDamping: true, dampingFactor: .07, minDistance: 5, maxDistance: 75,
      minPolarAngle: degToRad(18), maxPolarAngle: degToRad(86),
      minAzimuthAngle: -1.2, maxAzimuthAngle: 1.2, screenSpacePanning: true,
      rotateSpeed: .6, zoomSpeed: .9, panSpeed: .7
    });
    const tanV = () => Math.tan(degToRad(camera.fov / 2));
    function homeView() {
      const a = camera.aspect, spanH = topY + 2.9 - bottomY + 1, cy = (topY + 2.9 + bottomY) / 2 - .3;
      const dist = Math.max((spanH / 2) / tanV(), (W / 2 + 3.2) / (tanV() * a)) * 1.12;
      const target = V(0, cy, .6);
      return { target, pos: target.clone().addScaledVector(V(.34, .26, 1).normalize(), dist) };
    }
    function roomView(rm) {
      const target = V(rm.cx, rm.y0 + CH * .47, -.7);
      let dist = Math.max((CH * .5 + .25) / tanV(), (rm.w / 2) / (tanV() * camera.aspect)) * .97;
      if (rm.y0 < 0) dist = Math.min(dist, D / 2 + CY - .5 - target.z);
      return { target, pos: target.clone().add(V(0, rm.y0 < 0 ? .5 : .3, dist)) };
    }
    let flight = null, moved = false, busy = false;
    function fly(view, dur, done) {
      flight = { p0: camera.position.clone(), t0: controls.target.clone(), view, dur: reduce ? .01 : dur, s: performance.now(), done };
      controls.enabled = false;
    }
    const h0 = homeView();
    if (reduce) { camera.position.copy(h0.pos); controls.target.copy(h0.target); }
    else {
      camera.position.copy(h0.target).add(V(-18, 14, 46));
      controls.target.copy(h0.target);
      fly(h0, 2.6, () => {});
    }
    controls.addEventListener('start', () => { moved = true; hint.classList.add('gone'); });
    const tMin = V(-11, bottomY + .5, -4), tMax = V(11, topY + 3, 9);
    controls.addEventListener('change', () => controls.target.clamp(tMin, tMax));

    const redrawSigns = () => rooms.forEach(rm => rm.sign?.draw());
    const hint = document.createElement('div');
    hint.id = 'hint3d';
    hint.textContent = HH.ui().hint3d || 'Drag to orbit · Scroll to zoom · Click a room';
    body.append(hint);
    setTimeout(() => hint.classList.add('gone'), 9000);

    /* ---------- Tương tác ---------- */
    let hovered = null;
    function setHover(rm) {
      if (rm === hovered) return;
      if (hovered) hovered.goal = 0;
      hovered = rm;
      canvas.style.cursor = rm ? 'pointer' : '';
      if (!rm) return;
      rm.goal = 1;
      HH.scheduleIdle(); HH.roomSay(rm.cfg());
    }
    function activate(rm) {
      if (busy) return;
      const r = rm.cfg();
      setHover(rm);
      if (r.type === 'construction') {
        rm.shake = 1;
        HH.toast(HH.pick(HH.ui().toastUnderConstruction));
        return;
      }
      busy = true;
      HH.say(HH.ui().sayWelcome);
      fly(roomView(rm), 1.3, () => HH.go(r.url, () => fly(homeView(), 1.1, () => { busy = false; })));
    }
    const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
    function pick(e) {
      ndc.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      const h = ray.intersectObjects(hits, false)[0];
      return h ? h.object.userData.rm : null;
    }
    let down = null;
    canvas.addEventListener('pointermove', e => { if (e.pointerType !== 'touch' && !flight && !busy) setHover(pick(e)); });
    canvas.addEventListener('pointerleave', () => setHover(null));
    canvas.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY }; });
    canvas.addEventListener('pointerup', e => {
      if (!down || flight) return;
      const d = Math.hypot(e.clientX - down.x, e.clientY - down.y);
      down = null;
      if (d < 6) { const rm = pick(e); if (rm) activate(rm); }
    });
    addEventListener('pageshow', e => {
      if (!e.persisted) return;
      busy = false; flight = null; controls.enabled = true;
      const v = homeView(); camera.position.copy(v.pos); controls.target.copy(v.target);
    });
    addEventListener('resize', () => {
      camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
      renderer.setSize(innerWidth, innerHeight);
      if (!moved && !flight && !busy) { const v = homeView(); camera.position.copy(v.pos); controls.target.copy(v.target); }
    });
    new MutationObserver(() => { nightGoal = isNight() ? 1 : 0; }).observe(body, { attributes: true, attributeFilter: ['class'] });
    HH.on(ev => {
      if (ev === 'lang') { redrawSigns(); dyn.sign.draw(); dyn.scroll.draw(); hint.textContent = HH.ui().hint3d || hint.textContent; }
      if (ev === 'hanzi') dyn.scroll.draw();
    });
    document.fonts?.ready.then(() => { redrawSigns(); dyn.scroll.draw(); dyn.board.draw(); dyn.sign.draw(); });
    document.fonts?.load('180px "Ma Shan Zheng"', '家').then(() => dyn.scroll.draw()).catch(() => {});
    setInterval(() => dyn.log.draw(), 1300);
    setInterval(() => { wordIdx = (wordIdx + 1) % WORDS.length; dyn.board.draw(); }, 6000);
    let ledAcc = 0;

    /* ---------- Vòng lặp render ---------- */
    const clock = new THREE.Clock();
    const pv = V(), ease = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
    let partyWas = false;
    function frame() {
      requestAnimationFrame(frame);
      const dt = Math.min(clock.getDelta(), .05), t = clock.elapsedTime;
      if (document.hidden) return;
      if (nightT !== nightGoal) {
        nightT += Math.sign(nightGoal - nightT) * Math.min(Math.abs(nightGoal - nightT), dt / 1.6);
        applyTime();
      }
      anims.forEach(fn => fn(t, dt));
      ledAcc += dt;
      if (ledAcc > .15) { ledAcc = 0; for (let i = 0; i < 6; i++) { const l = LEDS[Math.floor(rnd() * LEDS.length)]; l.on = !l.on || rnd() < .4; } drawLeds(); }
      M.beacon.emissiveIntensity = (Math.sin(t * 3) > .2 ? 1 : .1) * lerp(1.5, 4, nightT);
      // party (gõ "hermes")
      const party = body.classList.contains('party');
      lightRegs.forEach((o, i) => {
        const hv = o.rm ? 1 + .55 * o.rm.hover : 1;
        o.l.intensity = lerp(o.day, o.night, nightT) * hv * (party ? 1.6 : 1);
        if (party) o.l.color.setHSL((t * .6 + i * .17) % 1, .9, .6);
      });
      if (partyWas && !party) lightRegs.forEach(o => o.l.color.copy(o.color0));
      partyWas = party;
      let bestSpot = null;
      rooms.forEach(rm => {
        rm.hover += (rm.goal - rm.hover) * Math.min(1, dt * 8);
        const h = rm.hover;
        rm.frame.visible = h > .01;
        rm.frame.material.opacity = h * .35;
        if (rm.spot) {
          const s = rm.spot, on = h > .008;
          s.lensMat.emissiveIntensity = lerp(.12, 3.8, h);
          s.beam.visible = s.pool.visible = on;
          s.beamMat.uniforms.uOpacity.value = h * lerp(.24, .4, nightT);
          s.poolMat.opacity = h * lerp(.26, .45, nightT);
          if (on && (!bestSpot || h > bestSpot.hover)) bestSpot = rm;
        }
        if (rm.sign) rm.sign.faceMat.emissiveIntensity = lerp(.32, .95, h) + nightT * .22;
        if (rm.shake > 0) {
          rm.shake = Math.max(0, rm.shake - dt * 1.4);
          if (rm.bar) {
            rm.bar.rotation.z = Math.sin(t * 46) * .045 * rm.shake;
            rm.bar.position.y = Math.abs(Math.sin(t * 32)) * .03 * rm.shake;
          }
        } else if (rm.bar && (rm.bar.rotation.z !== 0 || rm.bar.position.y !== 0)) {
          rm.bar.rotation.z = 0; rm.bar.position.y = 0;
        }
      });
      if (bestSpot) {
        const s = bestSpot.spot;
        hoverSpot.position.set(s.sx, s.sy, s.sz);
        hoverSpot.target.position.set(s.sx, s.y0, s.sz);
        hoverSpot.color.copy(s.col);
        hoverSpot.intensity = bestSpot.hover * lerp(26, 40, nightT);
      } else hoverSpot.intensity = 0;
      if (flight) {
        const k = Math.min(1, (performance.now() - flight.s) / (flight.dur * 1000)), e = ease(k);
        camera.position.lerpVectors(flight.p0, flight.view.pos, e);
        controls.target.lerpVectors(flight.t0, flight.view.target, e);
        camera.lookAt(controls.target);
        if (k >= 1) {
          const f = flight; flight = null;
          if (!busy) controls.enabled = true;
          f.done && f.done();
          if (!busy) controls.enabled = true;
        }
      } else controls.update();
      renderer.render(scene, camera);
    }
    renderer.render(scene, camera);
    requestAnimationFrame(() => {
      body.classList.add('three');
      clearBoot();
      setTimeout(() => document.getElementById('loader3d')?.remove(), 600);
    });
    frame();
  }
})();
