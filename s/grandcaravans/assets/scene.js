/* Dreamer 20' Centre Door straight: 3D model drawn by Rowsmith HQ from the 20' floor-plan picture on
   grandcaravans.com.au, at the stated body size (6100 x 2440 mm). Cabinet and wall heights are estimates.
   Materials come from the four 2026 colour-board photos on the same site. Free sample, not live on their site. */
(function () {
  'use strict';
  var T = window.THREE;
  var MM = 0.001, LEN = 6100, WID = 2440, H = 1960;

  var BOARDS = {
    bluegum:  { name: 'Bluegum',  panel: '#bcc5cb', panelName: 'Lana Grey Matt',    lamName: 'Alberta Walnut' },
    dunes:    { name: 'Dunes',    panel: '#e6eaee', panelName: 'Arctic White Matt', lamName: 'Amber Oak' },
    eucalypt: { name: 'Eucalypt', panel: '#96aaa8', panelName: 'Sage Green Matt',   lamName: 'Skyros White' },
    saltbush: { name: 'Saltbush', panel: '#c2c7c9', panelName: 'Ash Matt',          lamName: 'Avena Microcement' }
  };

  // plan millimetres (X from the front, Z from the left / door side, Y up) -> world metres
  function wx(x) { return (x - LEN / 2) * MM; }
  function wz(z) { return (WID / 2 - z) * MM; }

  function worldUV(mesh) {
    var g = mesh.geometry, pos = g.attributes.position, nor = g.attributes.normal, uv = g.attributes.uv;
    if (!uv || !nor) return;
    var p = mesh.position;
    for (var i = 0; i < pos.count; i++) {
      var x = pos.getX(i) + p.x, y = pos.getY(i) + p.y, z = pos.getZ(i) + p.z;
      var ax = Math.abs(nor.getX(i)), ay = Math.abs(nor.getY(i)), az = Math.abs(nor.getZ(i));
      if (ay >= ax && ay >= az) uv.setXY(i, x, z);
      else if (ax >= az) uv.setXY(i, z, y);
      else uv.setXY(i, x, y);
    }
    uv.needsUpdate = true;
  }

  function create(canvas, opts) {
    opts = opts || {};
    var renderer = new T.WebGLRenderer({ canvas: canvas, antialias: true, alpha: false, preserveDrawingBuffer: !!opts.preserve });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, opts.maxDpr || 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;

    var scene = new T.Scene();
    scene.background = new T.Color(opts.bg || '#f4f2ed');
    var camera = new T.PerspectiveCamera(34, 1, 0.05, 80);

    scene.add(new T.HemisphereLight(0xffffff, 0xd9d2c4, 1.15));
    var sun = new T.DirectionalLight(0xfff6ea, 1.9);
    sun.position.set(-3.2, 8.5, 4.6);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    var sc = sun.shadow.camera; sc.left = -5; sc.right = 5; sc.top = 5; sc.bottom = -5; sc.near = 1; sc.far = 20;
    sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
    scene.add(sun);
    var fill = new T.DirectionalLight(0xffffff, 0.55); fill.position.set(4, 5, -4); scene.add(fill);

    // textures (data: URLs, so WebGL accepts them from a zip opened on file://)
    var loader = new T.TextureLoader();
    var TEX = {};
    function tex(key, tileW, tileH) {
      var t = loader.load(window.GC_TEX[key], function () { requestRender(); });
      t.colorSpace = T.SRGBColorSpace;
      t.wrapS = t.wrapT = T.MirroredRepeatWrapping;
      t.repeat.set(1 / tileW, 1 / tileH);
      t.anisotropy = 4;
      return t;
    }
    Object.keys(BOARDS).forEach(function (b) {
      TEX[b] = {
        floor: tex(b + '_floor', 2.2, b === 'saltbush' ? 0.27 : b === 'dunes' ? 0.33 : 0.4),
        lam: tex(b + '_lam', 0.95, 0.5),
        fab: tex(b + '_fab', 0.36, 0.52)
      };
    });

    var M = {
      wall: new T.MeshStandardMaterial({ color: '#f5f4f0', roughness: 0.9 }),
      white: new T.MeshStandardMaterial({ color: '#f7f6f3', roughness: 0.75 }),
      cap: new T.MeshStandardMaterial({ color: '#2f3331', roughness: 0.8 }),
      plinth: new T.MeshStandardMaterial({ color: '#2a2c2b', roughness: 0.9 }),
      floor: new T.MeshStandardMaterial({ color: '#ffffff', roughness: 0.72 }),
      panel: new T.MeshStandardMaterial({ color: '#bcc5cb', roughness: 0.78 }),
      lam: new T.MeshStandardMaterial({ color: '#ffffff', roughness: 0.55 }),
      fab: new T.MeshStandardMaterial({ color: '#ffffff', roughness: 0.96 }),
      linen: new T.MeshStandardMaterial({ color: '#fbfaf7', roughness: 1 }),
      black: new T.MeshStandardMaterial({ color: '#16181a', roughness: 0.32, metalness: 0.25 }),
      chrome: new T.MeshStandardMaterial({ color: '#cfd3d6', roughness: 0.22, metalness: 0.85 }),
      steel: new T.MeshStandardMaterial({ color: '#b9bec2', roughness: 0.35, metalness: 0.7 }),
      glass: new T.MeshStandardMaterial({ color: '#dbe8ee', roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.22, depthWrite: false }),
      mirror: new T.MeshStandardMaterial({ color: '#e3ebef', roughness: 0.08, metalness: 0.9 }),
      led: new T.MeshBasicMaterial({ color: '#fff3d6' })
    };

    var root = new T.Group(); scene.add(root);
    var walls = { front: new T.Group(), rear: new T.Group(), left: new T.Group(), right: new T.Group() };
    var wallN = { front: new T.Vector3(-1, 0, 0), rear: new T.Vector3(1, 0, 0), left: new T.Vector3(0, 0, 1), right: new T.Vector3(0, 0, -1) };
    Object.keys(walls).forEach(function (k) { root.add(walls[k]); });

    function box(x0, x1, z0, z1, y0, y1, mat, parent, uvw) {
      var m = new T.Mesh(new T.BoxGeometry((x1 - x0) * MM, (y1 - y0) * MM, (z1 - z0) * MM), mat);
      m.position.set(wx((x0 + x1) / 2), (y0 + y1) / 2 * MM, wz((z0 + z1) / 2));
      m.castShadow = true; m.receiveShadow = true;
      if (uvw) worldUV(m);
      (parent || root).add(m);
      return m;
    }
    function soft(x0, x1, z0, z1, y0, y1, r, mat, parent) {
      var w = (x1 - x0) * MM, d = (z1 - z0) * MM, h = (y1 - y0) * MM;
      var bev = Math.min(r * MM, h / 2.2, w / 4, d / 4);
      var hw = w / 2 - bev, hd = d / 2 - bev, rr = Math.min(r * MM, hw, hd) * 0.7;
      var s = new T.Shape();
      s.moveTo(-hw + rr, -hd); s.lineTo(hw - rr, -hd); s.quadraticCurveTo(hw, -hd, hw, -hd + rr);
      s.lineTo(hw, hd - rr); s.quadraticCurveTo(hw, hd, hw - rr, hd); s.lineTo(-hw + rr, hd);
      s.quadraticCurveTo(-hw, hd, -hw, hd - rr); s.lineTo(-hw, -hd + rr); s.quadraticCurveTo(-hw, -hd, -hw + rr, -hd);
      var g = new T.ExtrudeGeometry(s, { depth: Math.max(0.002, h - 2 * bev), bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelSegments: 4, curveSegments: 5 });
      g.rotateX(-Math.PI / 2); g.translate(0, bev, 0);
      var m = new T.Mesh(g, mat);
      m.position.set(wx((x0 + x1) / 2), y0 * MM, wz((z0 + z1) / 2));
      m.castShadow = true; m.receiveShadow = true;
      (parent || root).add(m);
      return m;
    }
    function cyl(x, z, r, y0, y1, mat, parent, seg) {
      var m = new T.Mesh(new T.CylinderGeometry(r * MM, r * MM, (y1 - y0) * MM, seg || 32), mat);
      m.position.set(wx(x), (y0 + y1) / 2 * MM, wz(z));
      m.castShadow = true; m.receiveShadow = true;
      (parent || root).add(m);
      return m;
    }

    // ---- shell: floor, plinth, walls with dark cut tops ----
    box(0, LEN, 0, WID, -70, -8, M.plinth);
    box(50, LEN - 50, 50, WID - 50, -8, 0, M.floor, root, true);
    var T_ = 50;
    function wall(x0, x1, z0, z1, y0, y1, side) {
      box(x0, x1, z0, z1, y0, y1, M.wall, walls[side]);
      if (y1 >= H) box(x0, x1, z0, z1, H, H + 14, M.cap, walls[side]);
    }
    wall(0, T_, 0, WID, 0, H, 'front');
    wall(LEN - T_, LEN, 0, WID, 0, H, 'rear');
    wall(T_, LEN - T_, WID - T_, WID, 0, H, 'right');
    // left (door) side: door opening read from the plan, X 1620-2236
    wall(T_, 1620, 0, T_, 0, H, 'left');
    wall(2236, LEN - T_, 0, T_, 0, H, 'left');
    wall(1620, 2236, 0, T_, 1880, H, 'left');
    box(1600, 1620, -6, T_ + 6, 0, 1880, M.cap, walls.left); box(2236, 2256, -6, T_ + 6, 0, 1880, M.cap, walls.left);

    // ---- front: queen bed (east-west), bedside ledge, upholstered bedhead ----
    box(264, 1690, 181, 1951, 0, 470, M.white);
    soft(285, 1675, 195, 1945, 470, 690, 70, M.linen);
    soft(320, 975, 1555, 1915, 690, 790, 60, M.linen);
    soft(1000, 1650, 1555, 1915, 690, 790, 60, M.linen);
    box(282, 1690, 1955, 2150, 0, 610, M.white);
    box(276, 1696, 1950, 2156, 610, 640, M.lam, root, true);
    box(282, 1690, 2150, WID - T_, 0, 640, M.white);
    soft(300, 1670, 2300, WID - T_, 640, 1240, 40, M.fab);
    // overhead lockers around the bed (front wall, right wall, left wall)
    function locker(x0, x1, z0, z1, side) {
      box(x0, x1, z0, z1, 1540, 1940, M.panel, walls[side]);
      box(x0 + 10, x1 - 10, z0 + 10, z1 - 10, 1528, 1540, M.led, walls[side]).castShadow = false;
    }
    locker(T_, 400, 200, WID - T_, 'front');
    locker(400, 1690, WID - 380, WID - T_, 'right');
    locker(400, 1600, T_, 380, 'left');

    // ---- kitchen bench by the door (left side) ----
    box(2307, 4068, T_, 763, 0, 880, M.white);
    box(2295, 4080, T_, 783, 880, 915, M.lam, root, true);
    box(3399, 3980, 251, 712, 905, 918, M.steel);
    box(3420, 3960, 272, 690, 909, 919, M.black).castShadow = false;
    cyl(3690, 130, 16, 915, 1180, M.chrome);
    var spout = box(3690, 3712, 130, 330, 1160, 1182, M.chrome); spout.castShadow = false;
    locker(2307, 4068, T_, 380, 'left');

    // ---- dinette (right side): seat, banded back, table ----
    box(1708, 3258, 1650, WID - T_, 0, 400, M.white);
    soft(1716, 3250, 1660, 2280, 400, 490, 45, M.fab);
    soft(1720, 3246, 2250, WID - T_, 490, 720, 40, M.fab);
    soft(1720, 3246, 2250, WID - T_, 722, 950, 40, M.fab);
    soft(1972, 3117, 1278, 1703, 700, 732, 60, M.lam);
    cyl(2545, 1490, 30, 0, 700, M.chrome);
    cyl(2545, 1490, 170, 0, 12, M.chrome);
    locker(1708, 3258, WID - 380, WID - T_, 'right');

    // ---- drawer unit, fridge tower ----
    box(3293, 3522, 1615, WID - T_, 0, 880, M.white);
    box(3285, 3530, 1605, WID - T_, 880, 912, M.lam, root, true);
    box(3557, 4209, 1640, 2330, 0, 1450, M.black);
    box(3557, 4209, 2330, WID - T_, 0, 1940, M.white);
    box(3557, 4209, 1640, 2330, 1450, 1940, M.white);
    box(3600, 4166, 1628, 1641, 1520, 1820, M.black).castShadow = false;

    // ---- bathroom (rear right): walls, toilet, vanity, curved LED mirror, shower ----
    box(4212, 4262, 1490, WID - T_, 0, H, M.wall);
    box(4212, 4262, 1490, WID - T_, H, H + 14, M.cap);
    box(4262, 4330, 1490, 1540, 0, H, M.wall);
    box(4980, 5250, 1490, 1540, 0, H, M.wall);
    box(4262, 5250, 1490, 1540, 1880, H, M.wall);
    box(4330, 4980, 1540, 1556, 0, 1870, M.panel).castShadow = false; // sliding door, open
    [4262, 4980].forEach(function (x0) { box(x0, x0 === 4262 ? 4330 : 5250, 1490, 1540, H, H + 14, M.cap); });
    // toilet (cassette): bowl + seat + cistern
    cyl(4440, 1830, 180, 0, 420, M.white);
    cyl(4440, 1830, 190, 420, 450, M.linen);
    box(4310, 4570, 2010, 2130, 0, 720, M.white);
    // vanity with round basin, mirror on the wall
    box(4649, 5230, 1845, WID - T_, 0, 820, M.panel);
    box(4640, 5240, 1835, WID - T_, 820, 850, M.lam, root, true);
    var basin = cyl(4940, 2080, 165, 850, 975, M.white, root, 40);
    cyl(4940, 2080, 140, 900, 978, M.linen, root, 40).castShadow = false;
    cyl(4940, 2300, 14, 850, 1110, M.chrome);
    var mir = soft(4760, 5120, WID - T_ - 22, WID - T_, 1120, 1760, 170, M.mirror); mir.castShadow = false;
    var ring = soft(4740, 5140, WID - T_ - 8, WID - T_, 1100, 1780, 180, M.led); ring.castShadow = false;
    // shower: tray, glass screen with frame, rail
    box(5250, LEN - T_, 1540, WID - T_, 0, 60, M.white);
    box(5250, LEN - T_, 1490, 1502, 60, 1900, M.glass).castShadow = false;
    box(5250, 5272, 1484, 1508, 0, 1900, M.chrome); box(5250, LEN - T_, 1484, 1508, 1900, 1922, M.chrome);
    cyl(5880, WID - 90, 12, 900, 1900, M.chrome);
    cyl(5880, WID - 150, 55, 1860, 1880, M.chrome);
    box(5250, LEN - T_, 1490, 1540, H, H + 14, M.cap);

    // ---- bunks (rear left), end panel, rail ----
    box(4070, 4121, T_, 818, 0, 1940, M.white);
    box(4121, LEN - T_, T_, 818, 0, 380, M.white);
    soft(4130, LEN - T_ - 10, 60, 808, 380, 530, 55, M.linen);
    box(4121, LEN - T_, T_, 818, 1060, 1120, M.white);
    soft(4130, LEN - T_ - 10, 60, 808, 1120, 1250, 55, M.linen);
    box(4500, 5600, 800, 818, 1120, 1360, M.white);
    // rear centre cabinet with locker above
    box(5248, LEN - T_, 818, 1475, 0, 880, M.white);
    box(5240, LEN - T_, 808, 1485, 880, 912, M.lam, root, true);
    locker(5248, LEN - T_, 818, 1475, 'rear');

    // soft ground shadow
    var ground = new T.Mesh(new T.CircleGeometry(9, 64), new T.ShadowMaterial({ opacity: 0.16 }));
    ground.rotation.x = -Math.PI / 2; ground.position.y = -0.071; ground.receiveShadow = true;
    scene.add(ground);

    // ---- labels (screen positions are computed each frame) ----
    var LABELS = [
      { id: 'bed', x: 977, z: 1066, y: 880 },
      { id: 'door', x: 1928, z: 30, y: 1250 },
      { id: 'kitchen', x: 3180, z: 420, y: 1050 },
      { id: 'dinette', x: 2480, z: 1900, y: 1050 },
      { id: 'fridge', x: 3880, z: 1950, y: 1560 },
      { id: 'bathroom', x: 4900, z: 1950, y: 1250 },
      { id: 'bunks', x: 5050, z: 430, y: 1420 }
    ].map(function (l) { l.v = new T.Vector3(wx(l.x), l.y * MM, wz(l.z)); return l; });

    // ---- board switching ----
    var board = 'bluegum';
    function setBoard(b) {
      if (!BOARDS[b]) return;
      board = b;
      M.floor.map = TEX[b].floor; M.lam.map = TEX[b].lam; M.fab.map = TEX[b].fab;
      M.panel.color.set(BOARDS[b].panel);
      [M.floor, M.lam, M.fab].forEach(function (m) { m.needsUpdate = true; });
      requestRender();
    }
    setBoard(opts.board || 'bluegum');

    // ---- camera: orbit (3D), straight down (Top), first-person look-around (Inside) ----
    var target = new T.Vector3(0, 0.7, 0);
    var EYE = new T.Vector3(wx(4060), 1.52, wz(1200));
    var st = { theta: -0.42, phi: 0.72, r: 11, fov: 34, auto: !!opts.autoSpin, t0: performance.now() };
    var goal = null, mode = 'orbit';
    var corners = [];
    [0, LEN].forEach(function (x) { [0, WID].forEach(function (z) { [0, H].forEach(function (y) { corners.push(new T.Vector3(wx(x), y * MM, wz(z))); }); }); });
    function dirFrom(theta, phi) { var sp = Math.sin(phi); return new T.Vector3(sp * Math.sin(theta), Math.cos(phi), sp * Math.cos(theta)); }
    function place(s, m) {
      m = m || mode;
      if (camera.fov !== s.fov) { camera.fov = s.fov; camera.updateProjectionMatrix(); }
      if (m === 'inside') {
        camera.position.copy(EYE);
        camera.lookAt(EYE.clone().sub(dirFrom(s.theta, s.phi)));
      } else {
        camera.position.copy(target).add(dirFrom(s.theta, s.phi).multiplyScalar(s.r));
        camera.lookAt(target);
      }
      camera.updateMatrixWorld();
    }
    function fitR(theta, phi, fov, margin) {
      var lo = 2, hi = 60, v = new T.Vector3();
      for (var it = 0; it < 24; it++) {
        var mid = (lo + hi) / 2; place({ theta: theta, phi: phi, r: mid, fov: fov }, 'orbit');
        var ok = corners.every(function (c) { v.copy(c).project(camera); return Math.abs(v.x) < margin && Math.abs(v.y) < margin && v.z < 1; });
        if (ok) hi = mid; else lo = mid;
      }
      return hi;
    }
    var VIEWS = {
      orbit: function () { target.set(0, 0.7, 0); return { theta: -0.42, phi: 0.72, fov: 34, r: Math.max(fitR(-0.72, 0.72, 34, 0.96), fitR(-0.42, 0.72, 34, 0.96), fitR(-0.12, 0.72, 34, 0.96)) }; },
      top: function () { target.set(0, 0, 0); return { theta: Math.PI / 2, phi: 0.0008, fov: 20, r: fitR(Math.PI / 2, 0.0008, 20, 0.95) }; },
      // standing in the aisle by the fridge, looking forward to the queen bed
      inside: function () { return { theta: Math.PI / 2 - 0.04, phi: 1.40, fov: 74, r: 1 }; }
    };
    function setView(name, instant) {
      if (!VIEWS[name]) return;
      var prev = mode; mode = name; st.auto = false; zoomK = 1;
      var g = VIEWS[name]();
      if (instant || prev === 'inside' || name === 'inside') { st.theta = g.theta; st.phi = g.phi; st.r = g.r; st.fov = g.fov; goal = null; }
      else goal = { theta: g.theta, phi: g.phi, r: g.r, fov: g.fov, t0: performance.now(), from: { theta: st.theta, phi: st.phi, r: st.r, fov: st.fov } };
      if (opts.onView) opts.onView(name);
      requestRender();
    }

    // ---- pointer controls: drag to spin / look, pinch or wheel to zoom, double tap to reset ----
    // Listeners sit on opts.surface (the box that holds the canvas and the tap labels), so a drag that starts
    // on a label still spins the model, and a tap on a label (no drag) opens it through opts.onLabelTap.
    var surface = opts.surface || canvas;
    var ptrs = {}, lastTap = 0, pinch0 = 0, r0 = 0, f0 = 0, tap = null, justReset = false, zoomK = 1;
    function fitNow() { var r = fitR(st.theta, st.phi, st.fov, 0.95); place(st); return r; }
    function onDown(e) {
      if (e.button > 0) return;
      if (surface.setPointerCapture) { try { surface.setPointerCapture(e.pointerId); } catch (x) {} }
      ptrs[e.pointerId] = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY };
      st.auto = false; goal = null;
      var ids = Object.keys(ptrs);
      var lbl = e.target && e.target.closest ? e.target.closest('[data-l]') : null;
      tap = ids.length === 1 ? { id: e.pointerId, lbl: lbl ? lbl.getAttribute('data-l') : null, t: performance.now(), moved: false } : null;
      if (ids.length === 2) { var a = ptrs[ids[0]], b = ptrs[ids[1]]; pinch0 = Math.hypot(a.x - b.x, a.y - b.y); r0 = st.r; f0 = st.fov; }
      var now = performance.now();
      if (ids.length === 1 && !lbl && now - lastTap < 300) { setView(mode, false); justReset = true; lastTap = 0; }
      else lastTap = lbl ? 0 : now;
      if (opts.onInteract) opts.onInteract();
    }
    function onMove(e) {
      var p = ptrs[e.pointerId]; if (!p) return;
      var ids = Object.keys(ptrs);
      if (tap && tap.id === e.pointerId && Math.hypot(e.clientX - p.x0, e.clientY - p.y0) > 8) tap.moved = true;
      if (tap && tap.lbl && !tap.moved) { p.x = e.clientX; p.y = e.clientY; return; }   // a still finger on a label is a tap, not a spin
      if (ids.length === 1) {
        var dx = e.clientX - p.x, dy = e.clientY - p.y;
        if (mode === 'inside') {
          st.theta += dx * 0.006; st.phi = Math.max(0.9, Math.min(2.0, st.phi + dy * 0.005));
        } else {
          if (mode === 'top' && Math.hypot(dx, dy) > 1) { mode = 'orbit'; if (opts.onView) opts.onView('orbit'); }
          st.theta -= dx * 0.0085;
          st.phi = Math.max(0.0008, Math.min(1.36, st.phi - dy * 0.0065));
        }
      }
      p.x = e.clientX; p.y = e.clientY;
      if (ids.length === 2 && pinch0 > 0) {
        var a = ptrs[ids[0]], b = ptrs[ids[1]], d = Math.hypot(a.x - b.x, a.y - b.y);
        if (mode === 'inside') st.fov = Math.max(35, Math.min(85, f0 * pinch0 / d)); else st.r = clampR(r0 * pinch0 / d);
      }
      requestRender();
    }
    var wasPinch = false;
    function onUp(e) {
      if (!ptrs[e.pointerId]) return;
      var n = Object.keys(ptrs).length;
      var tapLbl = (e.type === 'pointerup' && n === 1 && tap && tap.id === e.pointerId && !tap.moved && performance.now() - tap.t < 700) ? tap.lbl : null;
      var wasTap = !!(tap && tap.id === e.pointerId && !tap.moved);
      if (n >= 2) { wasPinch = true; tap = null; }
      delete ptrs[e.pointerId]; pinch0 = 0;
      if (Object.keys(ptrs).length === 0) {
        if (wasPinch && mode === 'orbit') zoomK = st.r / fitNow();   // remember how far the user zoomed
        else if (mode === 'orbit' && !justReset && !wasTap) {        // re-frame the van after a spin, keeping the user's zoom
          var r = clampR(fitNow() * zoomK);
          goal = { theta: st.theta, phi: st.phi, r: r, fov: st.fov, t0: performance.now(), from: { theta: st.theta, phi: st.phi, r: st.r, fov: st.fov } };
          requestRender();
        }
        wasPinch = false; justReset = false; tap = null;
      }
      if (tapLbl && opts.onLabelTap) { eatClick = e.pointerType === 'touch'; opts.onLabelTap(tapLbl); }
    }
    // after a label tap opens its sheet, stop the phone's own follow-up click from landing on the new backdrop
    var eatClick = false;
    surface.addEventListener('touchend', function (e) { if (eatClick) { e.preventDefault(); eatClick = false; } }, { passive: false });
    function clampR(r) { return Math.max(3.2, Math.min(40, r)); }
    surface.addEventListener('pointerdown', onDown);
    surface.addEventListener('pointermove', onMove);
    surface.addEventListener('pointerup', onUp);
    surface.addEventListener('pointercancel', onUp);
    surface.addEventListener('wheel', function (e) {
      e.preventDefault(); st.auto = false; goal = null;
      if (mode === 'inside') st.fov = Math.max(35, Math.min(85, st.fov * (1 + e.deltaY * 0.001)));
      else { st.r = clampR(st.r * (1 + e.deltaY * 0.0012)); if (mode === 'orbit') zoomK = st.r / fitNow(); }
      requestRender();
    }, { passive: false });

    // ---- render loop (draws only when something changed) ----
    var dirty = true, last = performance.now(), labelEls = opts.labels || {}, w = 0, h = 0;
    function requestRender() { dirty = true; }
    function resize() {
      var cw = canvas.clientWidth, ch = canvas.clientHeight;
      if (!cw || !ch || (cw === w && ch === h)) return;
      w = cw; h = ch; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
      if (mode === 'orbit' || mode === 'top') { var g = VIEWS[mode](); st.r = g.r; zoomK = 1; }
      dirty = true;
    }
    function ease(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
    var forceWalls = null;
    function updateWalls() {
      ground.visible = mode !== 'top';
      Object.keys(walls).forEach(function (k) {
        if (forceWalls) { walls[k].visible = forceWalls.indexOf(k) < 0; return; }
        var n = wallN[k];
        var c = k === 'front' ? wx(0) : k === 'rear' ? wx(LEN) : k === 'left' ? wz(0) : wz(WID);
        var d = (k === 'front' || k === 'rear') ? (camera.position.x - c) * n.x : (camera.position.z - c) * n.z;
        walls[k].visible = !(d > 0 && mode !== 'top' && mode !== 'inside' && st.phi > 0.3);
      });
    }
    var tmpV = new T.Vector3(), camDir = new T.Vector3(), fwd = new T.Vector3();
    function updateLabels() {
      camera.getWorldDirection(fwd);
      var placed = [];
      var items = LABELS.map(function (l) {
        var el = labelEls[l.id]; if (!el) return null;
        tmpV.copy(l.v).project(camera);
        camDir.copy(l.v).sub(camera.position);
        var dist = camDir.length();
        var inFront = camDir.dot(fwd) > 0;
        var vis = inFront && tmpV.z < 1 && Math.abs(tmpV.x) < 0.92 && Math.abs(tmpV.y) < 0.92;
        if (mode === 'inside') vis = vis && dist < 3.6;
        return { el: el, x: (tmpV.x + 1) / 2 * w, y: (1 - tmpV.y) / 2 * h, d: dist, vis: vis, pri: l.pri };
      }).filter(Boolean);
      items.sort(function (a, b) { return (a.pri - b.pri) || (a.d - b.d); });
      items.forEach(function (it) {
        var ew = it.el.offsetWidth || 90, eh = it.el.offsetHeight || 30;
        var r = { l: it.x - ew / 2 - 3, r: it.x + ew / 2 + 3, t: it.y - eh / 2 - 3, b: it.y + eh / 2 + 3 };
        if (it.vis && (r.l < 2 || r.r > w - 2 || r.t < 2 || r.b > h - 2)) it.vis = false;
        if (it.vis) for (var i = 0; i < placed.length; i++) { var q = placed[i]; if (r.l < q.r && r.r > q.l && r.t < q.b && r.b > q.t) { it.vis = false; break; } }
        if (it.vis) placed.push(r);
        it.el.style.opacity = it.vis ? '1' : '0';
        it.el.style.pointerEvents = it.vis ? 'auto' : 'none';
        it.el.style.transform = 'translate(-50%,-50%) translate(' + it.x.toFixed(1) + 'px,' + it.y.toFixed(1) + 'px)';
      });
    }
    LABELS.forEach(function (l, i) { l.pri = { bed: 0, kitchen: 1, bathroom: 2, dinette: 3, bunks: 4, fridge: 5, door: 6 }[l.id]; });
    function drawNow() { place(st); updateWalls(); renderer.render(scene, camera); updateLabels(); }
    function frame(now) {
      var dt = Math.min(0.05, (now - last) / 1000); last = now;
      resize();
      if (goal) {
        var k = Math.min(1, (now - goal.t0) / 900), e = ease(k);
        var dTheta = goal.theta - goal.from.theta; dTheta = Math.atan2(Math.sin(dTheta), Math.cos(dTheta));
        st.theta = goal.from.theta + dTheta * e; st.phi = goal.from.phi + (goal.phi - goal.from.phi) * e;
        st.r = goal.from.r + (goal.r - goal.from.r) * e; st.fov = goal.from.fov + (goal.fov - goal.from.fov) * e;
        if (k >= 1) goal = null;
        dirty = true;
      }
      if (st.auto && mode === 'orbit' && !goal) {
        if (now - st.t0 > 11500) st.auto = false;   // a short sway on arrival, then the model rests (saves phone battery)
        else { st.theta = -0.42 + 0.3 * Math.sin((now - st.t0) / 1000 * 0.55); dirty = true; }
      }
      if (dirty) { drawNow(); dirty = false; }
      requestAnimationFrame(frame);
    }
    if (!opts.manualRender) requestAnimationFrame(frame);
    setTimeout(function () { resize(); var g = VIEWS.orbit(); st.r = g.r; st.fov = g.fov; dirty = true; if (opts.manualRender) drawNow(); }, 0);

    return {
      setBoard: setBoard, setView: setView, boards: BOARDS, getBoard: function () { return board; }, getMode: function () { return mode; },
      // for the video: camera at a plan point (mm), looking at another, then one frame
      shot: function (pos, look, fov, hide) {
        resize();
        st.fov = fov || 34; camera.fov = st.fov; camera.updateProjectionMatrix();
        camera.position.set(wx(pos[0]), pos[1] * MM, wz(pos[2]));
        camera.lookAt(new T.Vector3(wx(look[0]), look[1] * MM, wz(look[2])));
        camera.updateMatrixWorld();
        mode = 'video'; st.phi = 1; forceWalls = hide || null; updateWalls(); forceWalls = null;
        renderer.render(scene, camera); updateLabels();
      },
      ready: function () { return Object.keys(TEX).every(function (b) { return TEX[b].floor.image && TEX[b].lam.image && TEX[b].fab.image; }); },
      render: drawNow,
      resize: function () { w = 0; resize(); drawNow(); },
      state: st
    };
  }
  window.GCScene = { create: create, BOARDS: BOARDS };
})();
