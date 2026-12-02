/* Realistic 3D background (Three.js r128)
   - physically based chrome, glass and glossy materials lit by a studio environment (softboxes + strip lights)
   - real soft shadows cast onto a back wall, depth fog, rim light, micro-surface roughness
   - objects at several depths with mouse + scroll parallax
   Adaptive quality; pauses when the tab is hidden or effects are off; fails safe (canvas is hidden, page keeps working). */
(function () {
  'use strict';
  var canvas = document.getElementById('bg3d');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var root = document.documentElement;
  if (!canvas || !window.THREE || reduce) { if (canvas) canvas.style.display = 'none'; return; }

  var running = false, failed = false;
  function fail() { failed = true; running = false; canvas.style.display = 'none'; }

  try {
    var small = window.innerWidth < 768;
    var M = window.MOUSE || { x: 0, y: 0 };
    var renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: !small, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1 : 1.75));
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    renderer.setClearColor(0x000000, 0);
    if (!small) {
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFShadowMap; // radius-based soft edges
    }
    var maxAniso = renderer.capabilities.getMaxAnisotropy ? renderer.capabilities.getMaxAnisotropy() : 1;

    var scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x04050f, small ? 0.02 : 0.026);
    var camera = new THREE.PerspectiveCamera(48, 1, 0.1, 100);
    camera.position.set(0, 0, 9);

    /* ---------- studio environment (what the chrome and glass reflect) ---------- */
    var envScene = new THREE.Scene();
    var domeGeo = new THREE.SphereGeometry(30, 32, 20);
    var cols = [], dp = domeGeo.attributes.position, lo = new THREE.Color(0x03040c), hi = new THREE.Color(0x232a6b), tmp = new THREE.Color();
    for (var v = 0; v < dp.count; v++) {
      tmp.copy(lo).lerp(hi, Math.pow(Math.max(0, (dp.getY(v) / 30 + 1) / 2), 1.6));
      cols.push(tmp.r, tmp.g, tmp.b);
    }
    domeGeo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    envScene.add(new THREE.Mesh(domeGeo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
    function panel(w, h, color, power, x, y, z) {
      var m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide }));
      m.position.set(x, y, z); m.lookAt(0, 0, 0); envScene.add(m);
    }
    panel(10, 7, 0xff7a18, 7, -11, 6, 8);      // warm key softbox
    panel(9, 7, 0x6366f1, 6, 12, -2, 7);       // indigo fill
    panel(18, 2, 0xffffff, 5, 0, 14, 2);       // overhead strip
    panel(14, 0.6, 0xffffff, 9, 0, 5, -12);    // thin back strip (crisp streak)
    panel(0.6, 14, 0xffffff, 7, 9, 0, 9);      // vertical strip right
    panel(0.6, 14, 0xffb066, 6, -9, 0, 10);    // vertical strip left
    panel(7, 7, 0xff4d6d, 3, 3, -11, -4);
    panel(7, 7, 0x22d3ee, 2.5, -10, -5, -9);
    var pmrem = new THREE.PMREMGenerator(renderer);
    var envTex = pmrem.fromScene(envScene, 0.015).texture;
    pmrem.dispose();
    scene.environment = envTex;

    /* ---------- materials ---------- */
    // micro-surface variation so reflections are not perfectly mirror-flat
    var nc = document.createElement('canvas'); nc.width = nc.height = 256;
    var nx = nc.getContext('2d'), img = nx.createImageData(256, 256);
    for (var n = 0; n < img.data.length; n += 4) {
      var g = 150 + Math.random() * 105; img.data[n] = g; img.data[n + 1] = g; img.data[n + 2] = g; img.data[n + 3] = 255;
    }
    nx.putImageData(img, 0, 0);
    var rough = new THREE.CanvasTexture(nc);
    rough.wrapS = rough.wrapT = THREE.RepeatWrapping; rough.repeat.set(4, 4); rough.anisotropy = Math.min(4, maxAniso);

    function phys(o) { o.envMap = envTex; return new THREE.MeshPhysicalMaterial(o); }
    var chrome = phys({ color: 0x20265a, metalness: 1, roughness: 0.28, roughnessMap: rough, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.7 });
    var glass = phys({ color: 0xb9c2ff, metalness: 0, roughness: 0.03, transparent: true, opacity: 0.34, clearcoat: 1, clearcoatRoughness: 0.03, reflectivity: 1, envMapIntensity: 2.8 });
    var amber = phys({ color: 0xff7a18, metalness: 0.95, roughness: 0.2, clearcoat: 1, envMapIntensity: 1.8, flatShading: true });
    var indigo = phys({ color: 0x5b5bf0, metalness: 0.95, roughness: 0.16, clearcoat: 1, envMapIntensity: 1.8 });
    var pearl = phys({ color: 0xf2f3ff, metalness: 0.2, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 1.6 });
    var tileMat = phys({ color: 0x151b4d, metalness: 0.4, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 1.5 });
    var coreMat = new THREE.MeshBasicMaterial({ color: 0xff8a2a, fog: false });

    function shadowed(mesh) { mesh.castShadow = !small; return mesh; }

    /* ---------- hero objects ---------- */
    var hero = new THREE.Group();
    scene.add(hero);
    var knot = shadowed(new THREE.Mesh(new THREE.TorusKnotGeometry(1.5, 0.34, small ? 140 : 260, small ? 20 : 40), chrome));
    var orb = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.9, 64, 48), glass));
    var core = new THREE.Mesh(new THREE.SphereGeometry(0.2, 24, 16), coreMat); // glowing core inside the glass marble
    orb.add(core);
    var gem = shadowed(new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), amber));
    var ring = shadowed(new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.07, 28, 140), indigo));
    orb.position.set(-3.8, -1.4, -1.5); gem.position.set(3.9, 2.5, -1.2); ring.position.set(-3.2, 2.4, -2.5);
    hero.add(knot, orb, gem, ring);

    // small glossy spheres at different depths: strong parallax = real sense of space
    var beads = [];
    [[-1.6, 3.1, 0.8, 0.26, pearl], [2.1, -2.6, 0.6, 0.34, indigo], [-5.4, -0.2, 0.2, 0.2, amber], [5.6, 0.4, 1.0, 0.3, chrome]].forEach(function (b, i) {
      var m = shadowed(new THREE.Mesh(new THREE.SphereGeometry(b[3], 40, 28), b[4]));
      m.position.set(b[0], b[1], b[2]); m.userData = { p: i * 1.3, y0: b[1], d: 0.6 + i * 0.35 };
      beads.push(m); hero.add(m);
    });

    function roundedTile(s, r, d) {
      var x = -s / 2, y = -s / 2, sh = new THREE.Shape();
      sh.moveTo(x + r, y); sh.lineTo(x + s - r, y); sh.quadraticCurveTo(x + s, y, x + s, y + r);
      sh.lineTo(x + s, y + s - r); sh.quadraticCurveTo(x + s, y + s, x + s - r, y + s);
      sh.lineTo(x + r, y + s); sh.quadraticCurveTo(x, y + s, x, y + s - r);
      sh.lineTo(x, y + r); sh.quadraticCurveTo(x, y, x + r, y);
      var geo = new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: true, bevelThickness: 0.07, bevelSize: 0.07, bevelSegments: 6, curveSegments: 14 });
      geo.center(); return geo;
    }
    var tileGeo = roundedTile(1, 0.26, 0.22), tiles = [];
    [[-4.6, 0.6, -0.5, 0.7], [4.7, -1.2, -0.8, 0.9], [1.2, -3, -1.5, 0.6]].forEach(function (t, i) {
      var m = shadowed(new THREE.Mesh(tileGeo, tileMat));
      m.position.set(t[0], t[1], t[2]); m.scale.setScalar(t[3]); m.userData.p = i * 1.7; m.userData.y0 = t[1]; tiles.push(m); hero.add(m);
    });

    /* ---------- build-in animation (driven by Swarm Rebuild through window.SWARM3D) ---------- */
    var parts = [];
    function addPart(mesh, wireGeo, start, color, base) {
      var w = new THREE.Mesh(wireGeo, new THREE.MeshBasicMaterial({ color: color, wireframe: true, transparent: true, opacity: 0.9, fog: false, depthWrite: false }));
      mesh.add(w);
      var vp = new THREE.Points(wireGeo, new THREE.PointsMaterial({ color: 0xffb066, size: small ? 0.07 : 0.055, sizeAttenuation: true, transparent: true, opacity: 1, fog: false, depthWrite: false }));
      mesh.add(vp);
      var pt = { m: mesh, w: w, v: vp, base: base || 1, cur: 1, start: start };
      parts.push(pt); return pt;
    }
    var knotPart = addPart(knot, new THREE.TorusKnotGeometry(1.5, 0.34, 90, 10), 0.0, 0xff9a3c, 1);
    addPart(orb, new THREE.SphereGeometry(0.9, 16, 12), 0.12, 0x7c9cff, 1);
    addPart(gem, gem.geometry, 0.22, 0xffb066, 1);
    addPart(ring, new THREE.TorusGeometry(1.05, 0.07, 6, 40), 0.3, 0x7c7cff, 1);
    tiles.forEach(function (m, i) { addPart(m, new THREE.BoxGeometry(1.1, 1.1, 0.4, 3, 3, 1), 0.4 + i * 0.1, 0x7c9cff, m.scale.x); });
    beads.forEach(function (m, i) { addPart(m, new THREE.SphereGeometry(m.geometry.parameters.radius, 10, 8), 0.6 + i * 0.08, 0xff9a3c, 1); });
    var dustK = 1;

    /* Blender-style viewport floor: grid with the red X axis and green Z axis, shown while the swarm builds the scene */
    var floor = new THREE.Group();
    var gridHelper = new THREE.GridHelper(44, 44, 0x4a5390, 0x252b57);
    gridHelper.material.transparent = true; gridHelper.material.depthWrite = false; gridHelper.material.fog = true;
    floor.add(gridHelper);
    function axisLine(x, z, color) {
      var g = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-x, 0.002, -z), new THREE.Vector3(x, 0.002, z)]);
      var l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: color, transparent: true, fog: true, depthWrite: false })); floor.add(l); return l;
    }
    var axX = axisLine(22, 0, 0xe0453a), axZ = axisLine(0, 22, 0x6fcf3e);
    floor.position.set(0, -3.6, -3); floor.visible = false; scene.add(floor);
    var floorK = 0, camOrbit = 0;

    /* ---------- back wall that catches real soft shadows ---------- */
    var wall = null;
    if (!small) {
      wall = new THREE.Mesh(new THREE.PlaneGeometry(70, 50), new THREE.ShadowMaterial({ opacity: 0.5 }));
      wall.position.set(0, 0, -7.5); wall.receiveShadow = true; scene.add(wall);
    }

    /* ---------- glowing dust (depth-faded) ---------- */
    var sc = document.createElement('canvas'); sc.width = sc.height = 64;
    var sg = sc.getContext('2d'), gr = sg.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    sg.fillStyle = gr; sg.fillRect(0, 0, 64, 64);
    var N = small ? 240 : 560, pos = new Float32Array(N * 3), col = new Float32Array(N * 3), pal = [new THREE.Color(0xff8a2a), new THREE.Color(0x7c7cff), new THREE.Color(0xffffff)];
    for (var i = 0; i < N; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 30; pos[i * 3 + 1] = (Math.random() - 0.5) * 22; pos[i * 3 + 2] = (Math.random() - 0.5) * 20 - 3;
      var c = pal[Math.floor(Math.random() * 3)]; col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    var pg = new THREE.BufferGeometry();
    pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    pg.setAttribute('color', new THREE.BufferAttribute(col, 3));
    var pts = new THREE.Points(pg, new THREE.PointsMaterial({ size: 0.15, map: new THREE.CanvasTexture(sc), vertexColors: true, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending }));
    scene.add(pts);

    /* ---------- lights ---------- */
    scene.add(new THREE.AmbientLight(0x303060, 0.3));
    var key = new THREE.DirectionalLight(0xffffff, 0.9); key.position.set(3, 5, 10); scene.add(key);
    if (!small) {
      key.castShadow = true;
      key.shadow.mapSize.set(1024, 1024);
      key.shadow.camera.left = -12; key.shadow.camera.right = 12; key.shadow.camera.top = 12; key.shadow.camera.bottom = -12;
      key.shadow.camera.near = 1; key.shadow.camera.far = 40;
      key.shadow.radius = 6; key.shadow.bias = -0.0008;
    }
    var rim = new THREE.DirectionalLight(0x7c7cff, 1.6); rim.position.set(-6, 3, -7); scene.add(rim); // edge light from behind
    var warm = new THREE.PointLight(0xff7a18, 2.6, 24); scene.add(warm);
    var cool = new THREE.PointLight(0x6366f1, 2.4, 24); scene.add(cool);

    /* ---------- loop ---------- */
    var sy = window.scrollY || 0, enabled = !root.classList.contains('no-fx');
    window.addEventListener('scroll', function () { sy = window.scrollY; }, { passive: true });
    function resize() {
      var w = window.innerWidth, h = window.innerHeight, wide = w >= 992;
      renderer.setSize(w, h, false);
      camera.aspect = w / h; camera.updateProjectionMatrix();
      knot.position.set(wide ? 3.2 : 0, wide ? 0 : 2.4, -2.5);
      knotPart.base = wide ? 1 : 0.8;
    }
    window.addEventListener('resize', resize);
    resize();

    canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); running = false; }, false);
    canvas.addEventListener('webglcontextrestored', function () { if (enabled && !document.hidden && !failed) play(true); }, false);

    var clock = new THREE.Clock(), rx = 0, ry = 0;
    function loop() {
      if (!running) return;
      try {
        var t = clock.getElapsedTime();
        knot.rotation.x = t * 0.18 + sy * 0.0008; knot.rotation.y = t * 0.27;
        orb.position.y = -1.4 + Math.sin(t * 0.8) * 0.25;
        core.scale.setScalar(1 + Math.sin(t * 2) * 0.12);
        gem.rotation.y = t * 0.6; gem.rotation.x = t * 0.35; gem.position.y = 2.5 + Math.sin(t * 0.9 + 1) * 0.22;
        ring.rotation.x = t * 0.5; ring.rotation.y = t * 0.3;
        tiles.forEach(function (m) { var p = m.userData.p; m.rotation.y = Math.sin(t * 0.5 + p) * 0.5; m.rotation.x = Math.cos(t * 0.4 + p) * 0.3; m.position.y = m.userData.y0 + Math.sin(t * 0.7 + p) * 0.22; });
        beads.forEach(function (b) { b.position.y = b.userData.y0 + Math.sin(t * 0.8 * b.userData.d + b.userData.p) * 0.3 - sy * 0.0009 * b.userData.d; });
        pts.rotation.y = t * 0.02 + sy * 0.0003; pts.rotation.x = Math.sin(t * 0.05) * 0.05;
        warm.position.set(Math.cos(t * 0.5) * 6, 2 + Math.sin(t * 0.7) * 2, 4);
        cool.position.set(-Math.cos(t * 0.4) * 6, -2 + Math.cos(t * 0.6) * 2, 4);
        var sw = window.SWARM3D, building = !!(sw && sw.active), gp = building ? Math.max(0, Math.min(1, sw.p)) : 1;
        parts.forEach(function (pt) {
          var target = building ? Math.max(0, Math.min(1, (gp * 1.2 - pt.start) / 0.3)) : 1;
          pt.cur += (target - pt.cur) * 0.1;
          var k = pt.cur, e = k * k * (3 - 2 * k);
          pt.m.visible = k > 0.01;
          pt.m.scale.setScalar(Math.max(0.0001, pt.base * e));
          var active = building && k > 0.04 && k < 0.96;
          pt.w.visible = k < 0.985;
          pt.w.material.opacity = active ? 0.95 : 0.9 * (1 - e);
          pt.w.material.color.setHex(active ? (Math.sin(t * 14) > 0 ? 0xffd08a : 0xff8a2a) : pt.w.userData.c || (pt.w.userData.c = pt.w.material.color.getHex()));
          pt.v.visible = building && k < 0.985;
          pt.v.material.opacity = active ? 1 : 0.9 * (1 - e);
        });
        floorK += ((building ? 1 : 0) - floorK) * (building ? 0.08 : 0.04);
        floor.visible = floorK > 0.01;
        if (floor.visible) {
          gridHelper.material.opacity = 0.75 * floorK; axX.material.opacity = floorK; axZ.material.opacity = floorK;
          floor.position.z = -3 + (1 - floorK) * 2;
        }
        camOrbit += ((building ? Math.sin(gp * Math.PI) * 1.6 : 0) - camOrbit) * 0.05;
        dustK += ((building ? gp : 1) - dustK) * 0.08;
        pts.material.opacity = 0.85 * (0.15 + 0.85 * dustK);
        // the whole scene leans toward the pointer (eased) and drifts up with scroll
        ry += (M.x * 0.22 - ry) * 0.05; rx += (M.y * 0.12 - rx) * 0.05;
        hero.rotation.y = ry; hero.rotation.x = rx;
        hero.position.y = sy * 0.0016;
        camera.position.x += (M.x * 1.6 + camOrbit - camera.position.x) * 0.05;
        camera.position.y += (-M.y * 1.6 - camera.position.y) * 0.05;
        camera.lookAt(0, 0, 0);
        canvas.style.opacity = (1 - Math.min(sy / 700, 1) * 0.5).toFixed(2);
        renderer.render(scene, camera);
        requestAnimationFrame(loop);
      } catch (err) { fail(); }
    }
    function play(on) {
      if (failed) return;
      if (on && !running) { running = true; clock.getDelta(); loop(); }
      else if (!on) running = false;
    }
    document.addEventListener('visibilitychange', function () { play(!document.hidden && enabled); });
    window.addEventListener('fxchange', function () { enabled = !root.classList.contains('no-fx'); play(enabled && !document.hidden); });
    play(enabled);
  } catch (err) { fail(); }
})();
