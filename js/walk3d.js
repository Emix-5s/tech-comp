var Walk3D = (function () {
  function box(scene, w, h, d, color, x, y, z) {
    var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color: color }));
    m.position.set(x, y, z);
    scene.add(m);
    return m;
  }

  function ball(scene, r, color, x, y, z) {
    var m = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 16), new THREE.MeshLambertMaterial({ color: color }));
    m.position.set(x, y, z);
    scene.add(m);
    return m;
  }

  function buildHall(scene) {
    box(scene, 4, 0.1, 80, 0x8a6a4a, 0, -0.05, -30);
    box(scene, 0.1, 3, 80, 0xe6d9b8, -2, 1.5, -30);
    box(scene, 0.1, 3, 80, 0xe6d9b8, 2, 1.5, -30);
    box(scene, 4, 0.1, 80, 0xd9cfa8, 0, 3, -30);
    for (var i = 0; i < 16; i++) {
      var z = -4 - i * 4.5;
      var c = i % 2 ? 0x3b6fb6 : 0xb63b3b;
      box(scene, 0.5, 2, 1.2, c, -1.85, 1, z);
      box(scene, 0.5, 2, 1.2, c, 1.85, 1, z - 2);
    }
    return { start: [0, 1.6, 4], end: [0, 1.6, -28], look: [0, 1.5, -40], hold: 0.4, dur: 3800 };
  }

  function buildCafe(scene) {
    box(scene, 10, 0.1, 14, 0x6b4a2b, 0, -0.05, -2);
    box(scene, 10, 3, 0.1, 0xe8d3a8, 0, 1.5, -9);
    box(scene, 0.1, 3, 14, 0xe8d3a8, -5, 1.5, -2);
    box(scene, 0.1, 3, 14, 0xe8d3a8, 5, 1.5, -2);
    box(scene, 10, 0.1, 14, 0xd9c7a0, 0, 3, -2);
    box(scene, 8, 1.1, 1.2, 0x4a2f1a, 0, 0.55, -6);
    box(scene, 0.9, 1.6, 0.9, 0x3b6fb6, 0, 1.4, -8.2);
    ball(scene, 0.35, 0xf2c6a0, 0, 2.5, -8.2);
    box(scene, 1.2, 0.8, 0.8, 0xffffff, 2.5, 1.0, -2.5);
    box(scene, 1.2, 0.05, 1.2, 0x7a4a2a, 2.5, 0.8, -2.5);
    box(scene, 1.2, 0.8, 0.8, 0xffffff, -2.5, 1.0, -2.5);
    box(scene, 1.2, 0.05, 1.2, 0x7a4a2a, -2.5, 0.8, -2.5);
    box(scene, 1.2, 0.8, 0.8, 0xffffff, 2.5, 1.0, -5.5);
    box(scene, 1.2, 0.05, 1.2, 0x7a4a2a, 2.5, 0.8, -5.5);
    box(scene, 1.2, 0.8, 0.8, 0xffffff, -2.5, 1.0, -5.5);
    box(scene, 1.2, 0.05, 1.2, 0x7a4a2a, -2.5, 0.8, -5.5);
    return { start: [0, 1.6, 6], end: [0, 1.6, -3.5], look: [0, 1.4, -8], hold: 0.8, dur: 5200 };
  }

  function play(kind, done) {
    if (typeof THREE === "undefined") { done(); return; }

    var overlay = document.createElement("div");
    overlay.style.cssText = "position:fixed;inset:0;z-index:60;background:#000";

    var label = document.createElement("div");
    label.style.cssText = "position:absolute;left:16px;bottom:14px;color:#ffde59;font-size:18px;text-shadow:0 2px 0 #000;z-index:1";
    label.textContent = kind === "cafe" ? "Walking into the cafe..." : kind === "school" ? "Walking into school..." : "Heading to class...";

    var skip = document.createElement("button");
    skip.textContent = "Skip";
    skip.style.cssText = "position:absolute;right:16px;bottom:12px;z-index:1;font:inherit;font-size:16px;padding:6px 16px;border-radius:999px;border:2px solid #ffbd59;background:rgba(27,16,0,.86);color:#ffde59;cursor:pointer";

    var renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true });
    } catch (e) {
      done();
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    overlay.appendChild(renderer.domElement);
    overlay.appendChild(label);
    overlay.appendChild(skip);
    document.body.appendChild(overlay);

    var scene = new THREE.Scene();
    scene.background = new THREE.Color(kind === "cafe" ? 0x2a1d12 : 0x20262e);
    scene.add(new THREE.AmbientLight(0xffffff, 0.85));
    var sun = new THREE.DirectionalLight(0xffffff, 0.6);
    sun.position.set(2, 5, 4);
    scene.add(sun);

    var cfg = kind === "cafe" ? buildCafe(scene) : buildHall(scene);
    var camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.1, 200);

    var t0 = null;
    var raf = null;
    var finished = false;

    function finish() {
      if (finished) return;
      finished = true;
      if (raf) cancelAnimationFrame(raf);
      renderer.dispose();
      overlay.remove();
      done();
    }

    function frame(now) {
      if (t0 === null) t0 = now;
      var k = Math.min((now - t0) / cfg.dur, 1);
      var e = k * k * (3 - 2 * k);
      camera.position.set(
        cfg.start[0] + (cfg.end[0] - cfg.start[0]) * e,
        cfg.start[1] + (cfg.end[1] - cfg.start[1]) * e,
        cfg.start[2] + (cfg.end[2] - cfg.start[2]) * e
      );
      camera.lookAt(cfg.look[0], cfg.look[1], cfg.look[2]);
      renderer.render(scene, camera);
      if (k < 1) {
        raf = requestAnimationFrame(frame);
      } else {
        setTimeout(finish, cfg.hold * 1000);
      }
    }

    skip.addEventListener("click", finish);
    raf = requestAnimationFrame(frame);
  }

  return { play: play };
})();
