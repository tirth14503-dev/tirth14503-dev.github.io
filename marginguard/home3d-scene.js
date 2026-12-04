'use strict';
/* MarginGuard 3D drafts: a story told on paper. One WebGL canvas, sticky behind the hero and four steps; the scroll
   position is the timeline (s = 0 hero, 1 to 4 the four steps). The engine is here; the story (the records, where each
   sheet stands at each step, what the pen marks, the stamps and the coins) is a plain object: window.MG_STORY if a page
   sets one (the Sellers draft does), otherwise the buyers' story below:
     0  a pile of supplier invoices, floating
     1  "Drop your files": the pile sorts itself into invoices, orders and receipts
     2  "It matches every line": INV-501, PO-1001 and the receipt line up and are joined
     3  "You see the proof": INV-501 comes forward and the red pen circles 14.00; the order's 12.50 is underlined
     4  "You get the money back": the credit note arrives, the $150.00 travels to it, and it is stamped Recovered
   Loaded only after first paint, and only with WebGL, no reduced motion and a capable device.
   three.js r128 (self-hosted at /assets/vendor). Every record is fictional. */
(function () {
  var T = window.THREE;
  var root = document.documentElement, stage = document.getElementById('stage'), canvas = document.getElementById('gl');
  if (!T || !stage || !canvas) return;
  var box = canvas.parentNode;
  var phone = function () { return innerWidth < 900; };
  var SNAP = /[?&]snap=1/.test(location.search);

  /* ---------- the buyers' story (the default) ---------- */
  var HIDE = [[1.4, -8, 1], [0.5, 0.1, 0.4]];
  var BUYERS = {
    specs: [
      { kind: 'Invoice', no: 'INV-501', party: 'Acme Industrial', meta: ['Order PO-1001'], cols: ['Item', 'Qty', 'Unit price', 'Amount'], rows: [['VALVE-10', '100', '14.00', '1,400.00']], total: ['Total', '1,400.00'], foot: 'Payment due in 30 days' },
      { kind: 'Purchase order', no: 'PO-1001', party: 'Acme Industrial', meta: ['The price you agreed'], cols: ['Item', 'Qty', 'Unit price', 'Amount'], rows: [['VALVE-10', '100', '12.50', '1,250.00']], total: ['Total', '1,250.00'], foot: 'Deliver to the main warehouse' },
      { kind: 'Goods received', no: 'PO-1001', party: 'Acme Industrial', meta: ['What arrived and was kept'], cols: ['Item', 'In', 'Back', 'Kept'], rows: [['VALVE-10', '100', '0', '100']], total: ['Kept', '100'], foot: 'Checked in at the dock' },
      { kind: 'Invoice', no: 'INV-502', party: 'Acme Industrial', meta: ['Order PO-1002'], cols: ['Item', 'Qty', 'Unit price', 'Amount'], rows: [['PUMP-20', '55', '80.00', '4,400.00']], total: ['Total', '4,400.00'], foot: 'Payment due in 30 days' },
      { kind: 'Invoice', no: 'INV-502', party: 'Acme Industrial', meta: ['Order PO-1002'], cols: ['Item', 'Qty', 'Unit price', 'Amount'], rows: [['PUMP-20', '55', '80.00', '4,400.00']], total: ['Total', '4,400.00'], foot: 'Payment due in 30 days' },
      { kind: 'Invoice', no: 'INV-2051', party: 'Harbor Fasteners', meta: ['Order SO-781'], cols: ['Item', 'Qty', 'Unit price', 'Amount'], rows: [['HEX-BOLT-M8', '5,000', '0.80', '4,000.00'], ['WASHER-M8', '2,000', '0.12', '240.00']], total: ['Total', '4,240.00'], foot: 'Payment due in 45 days' },
      { kind: 'Invoice', no: 'INV-3310', party: 'Ridgeline Packaging', meta: ['Order RP-4410'], cols: ['Item', 'Qty', 'Unit price', 'Amount'], rows: [['BOX-40', '800', '1.10', '880.00']], total: ['Total', '880.00'], foot: 'Payment due in 30 days' },
      { kind: 'Invoice', no: 'INV-1187', party: 'Northgate Parts', meta: ['Order NP-2207'], cols: ['Item', 'Qty', 'Unit price', 'Amount'], rows: [['GASKET-12', '300', '2.40', '720.00'], ['SEAL-8', '150', '1.20', '180.00']], total: ['Total', '900.00'], foot: 'Payment due in 30 days' },
      { kind: 'Credit note', no: 'CN-118', party: 'Acme Industrial', meta: ['Against INV-501', 'Price difference on VALVE-10'], cols: ['Item', 'Qty', 'Credit', 'Amount'], rows: [['VALVE-10', '100', '1.50', '150.00']], total: ['Credit', '150.00'], foot: 'Applied to your account' }
    ],
    pose: function (stageNo, i) {
      var j = i - 3;                                                   // the other invoices: 3..7 → 0..4
      switch (stageNo) {
        case 0: {                                                      // the pile
          if (i === 8) return HIDE;
          var k = 7 - i, jx = Math.sin(i * 12.9) * 0.22, jy = Math.cos(i * 7.3) * 0.2;
          return [[jx, -1.1 + k * 0.075 + jy, k * 0.06], [-0.98 + Math.sin(i) * 0.04, 0.18 + Math.sin(i * 3.1) * 0.05, 0.28 + Math.sin(i * 5.7) * 0.22]];
        }
        case 1: {                                                      // sorted into three, receding to the right
          if (i === 8) return HIDE;
          if (i === 1) return [[0, 0.1, 0], [-0.2, -0.32, 0.02]];
          if (i === 2) return [[2.55, 0.2, -0.9], [-0.2, -0.42, -0.02]];
          var n = i === 0 ? 0 : j + 1;
          return [[-2.55 + n * 0.07, n * 0.1, 0.9 - n * 0.16], [-0.2, -0.24, (n % 2 ? 1 : -1) * n * 0.014]];
        }
        case 2: {                                                      // lined up and joined
          if (i === 8) return HIDE;
          if (i === 0) return [[-2.4, 0, 0.9], [-0.08, -0.2, 0]];
          if (i === 1) return [[0, 0.05, 0.3], [-0.08, -0.26, 0]];
          if (i === 2) return [[2.4, 0.1, -0.3], [-0.08, -0.32, 0]];
          return [[-3.0 + j * 0.14, 0.45 + j * 0.12, -1.2 - j * 0.3], [-0.12, -0.26, j * 0.03]];
        }
        case 3: {                                                      // the proof
          if (i === 8) return HIDE;
          if (i === 0) return [[0.4, -0.05, 1.6], [0.02, -0.26, 0.02]];
          if (i === 1) return [[-2.05, 0.15, 0.1], [0.02, 0.34, 0.04]];
          if (i === 2) return [[3.0, 0.3, -0.9], [0, -0.5, -0.03]];
          return [[-1.6 + j * 0.7, 6.5 + j * 0.2, -9], [-0.2, 0.1, j * 0.05]];
        }
        default: {                                                     // the money back
          if (i === 8) return [[1.05, -0.1, 1.5], [0.02, -0.24, 0.035]];
          if (i === 0) return [[-1.85, 0.25, 0.1], [0.02, 0.32, -0.04]];
          if (i === 1) return [[-3.9, 0.5, -1.8], [0, 0.5, 0.03]];
          if (i === 2) return [[3.6, 0.8, -2.6], [0, -0.5, -0.03]];
          return [[-1.6 + j * 0.7, 7.5 + j * 0.2, -10], [-0.2, 0.1, j * 0.05]];
        }
      }
    },
    deck: {
      wide: [[[3.35, 0.45, 0], 1.0], [[3.1, 0, 0], 0.72], [[3.1, 0, 0], 0.72], [[2.9, 0, 0], 0.95], [[2.95, 0, 0], 0.95]],
      narrow: [[[0, 2.1, 0], 0.78], [[0, 2.2, 0], 0.46], [[0, 2.2, 0], 0.46], [[-0.15, 1.95, 0], 0.6], [[-0.2, 1.95, 0], 0.55]]
    },
    cam: { wide: [[0.5, 1.1, 13], [0.3, 0.5, 13], [0.3, 0.4, 13], [0.15, 0.2, 12.2], [0.2, 0.35, 12.4]],
           narrow: [[0, 0.6, 15.5], [0, 0.4, 15.5], [0, 0.4, 15.5], [0, 0.3, 15], [0, 0.4, 15]] },
    rings: [{ sheet: 0, cell: 'r0c2', from: 2.5, dur: 0.45 }],               // the pen circles 14.00
    unders: [{ sheet: 1, cell: 'r0c2', from: 2.8, dur: 0.3 }],               // ...and underlines the agreed 12.50
    markers: { cells: [[0, 'r0c1'], [0, 'r0c2'], [1, 'r0c1'], [1, 'r0c2'], [2, 'r0c1'], [2, 'r0c3']], in: [1.4, 0.4], out: [2.45, 0.35] },
    links: [[0, 'r0c2', 1, 'r0c2'], [0, 'r0c1', 2, 'r0c3']],
    stamps: [{ sheet: 8, at: [452, 690], lines: ['Recovered', '$150.00'], from: 3.72, dur: 0.22 }],
    coins: { from: [0, 'r0c2', 30, 12], to: [8, 170, 650], start: 3.3, dur: 0.6 }
  };
  var S = window.MG_STORY || BUYERS;

  var renderer;
  try { renderer = new T.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); }
  catch (e) { return; }
  renderer.setClearColor(0x000000, 0);
  renderer.outputEncoding = T.sRGBEncoding;
  renderer.toneMapping = T.NoToneMapping;
  /* a lost context stays lost here: the loop stops and the still picture shows again (no blank canvas over it) */
  var lost = false;
  canvas.addEventListener('webglcontextlost', function (e) {
    e.preventDefault(); lost = true;
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    root.classList.remove('gl-on');
  });

  var scene = new T.Scene();
  var cam = new T.PerspectiveCamera(30, 1, 0.1, 80);
  scene.add(new T.HemisphereLight(0xffffff, 0xf1ebe4, 0.92));
  var key = new T.DirectionalLight(0xfff6ec, 0.32); key.position.set(4, 7, 9); scene.add(key);
  var rim = new T.DirectionalLight(0xf7d79a, 0.35); rim.position.set(-7, 2, -5); scene.add(rim);
  var warm = new T.PointLight(0xf7d79a, 0.25, 30); warm.position.set(3, -2, 6); scene.add(warm);

  /* ---------- paper: each record drawn on a canvas in the page's own fonts ---------- */
  var PW = 2.1, PH = 2.97, U = 640, UH = Math.round(U * PH / PW);    // design units 640 × 905
  var res = phone() ? 448 : 704;
  var maxAniso = renderer.capabilities.getMaxAnisotropy();
  var COLS = [44, 300, 440, 596];

  function draw(spec) {
    var c = document.createElement('canvas'); c.width = res; c.height = Math.round(res * PH / PW);
    var x = c.getContext('2d'), k = res / U; x.scale(k, k);
    x.fillStyle = '#FCFCFD'; x.fillRect(0, 0, U, UH);
    for (var i = 0; i < 140; i++) {                                  // a little fibre in the paper
      x.strokeStyle = 'rgba(90,96,110,' + (0.015 + Math.random() * 0.03) + ')'; x.lineWidth = 1;
      var px = Math.random() * U, py = Math.random() * UH; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.random() * 30 - 15, py + Math.random() * 6 - 3); x.stroke();
    }
    x.fillStyle = '#172733'; x.font = '600 22px Lato, sans-serif'; x.fillText(spec.kind, 44, 74);
    x.textAlign = 'right'; x.fillStyle = '#1D1D1F'; x.font = '600 23px Lato, sans-serif'; x.fillText(spec.no, 596, 74); x.textAlign = 'left';
    x.fillStyle = '#1D1D1F'; x.font = '900 44px Lato, sans-serif'; x.fillText(spec.party, 44, 132);
    x.fillStyle = '#4A4A4A'; x.font = '400 21px Lato, sans-serif';
    spec.meta.forEach(function (m, i) { x.fillText(m, 44, 178 + i * 31); });
    var y0 = 300, marks = {};
    x.fillStyle = '#4A4A4A'; x.font = '600 18px Lato, sans-serif';
    spec.cols.forEach(function (t, i) { x.textAlign = i ? 'right' : 'left'; x.fillText(t, COLS[i], y0); });
    x.strokeStyle = '#1D1D1F'; x.lineWidth = 2; x.beginPath(); x.moveTo(44, y0 + 16); x.lineTo(596, y0 + 16); x.stroke();
    x.font = '400 23px Lato, sans-serif'; x.fillStyle = '#1D1D1F';
    spec.rows.forEach(function (r, ri) {
      var y = y0 + 60 + ri * 52;
      r.forEach(function (t, i) {
        x.textAlign = i ? 'right' : 'left'; x.fillText(t, COLS[i], y);
        var w = x.measureText(t).width;
        marks['r' + ri + 'c' + i] = { x: i ? COLS[i] - w : COLS[i], y: y - 19, w: w, h: 25 };
      });
      x.strokeStyle = 'rgba(29,29,31,.14)'; x.lineWidth = 1; x.beginPath(); x.moveTo(44, y + 20); x.lineTo(596, y + 20); x.stroke();
    });
    var ty = y0 + 60 + spec.rows.length * 52 + 40;
    x.strokeStyle = '#1D1D1F'; x.lineWidth = 2; x.beginPath(); x.moveTo(300, ty - 34); x.lineTo(596, ty - 34); x.stroke();
    x.textAlign = 'left'; x.font = '600 23px Lato, sans-serif'; x.fillText(spec.total[0], 300, ty);
    x.textAlign = 'right'; x.font = '900 30px Lato, sans-serif'; x.fillText(spec.total[1], 596, ty + 2);
    var tw = x.measureText(spec.total[1]).width; marks.total = { x: 596 - tw, y: ty - 24, w: tw, h: 31 };
    x.textAlign = 'left'; x.fillStyle = '#4A4A4A'; x.font = '400 18px Lato, sans-serif'; x.fillText(spec.foot, 44, UH - 56);
    var tex = new T.CanvasTexture(c); tex.encoding = T.sRGBEncoding; tex.anisotropy = maxAniso;
    return { tex: tex, marks: marks };
  }
  var local = function (px, py, z) { return new T.Vector3((px / U - 0.5) * PW, (0.5 - py / UH) * PH, z || 0.0075); };

  var deck = new T.Group(); scene.add(deck);
  var geo = new T.BoxGeometry(PW, PH, 0.012);
  var edge = new T.MeshStandardMaterial({ color: 0xd8d8dd, roughness: 0.9 });
  var back = new T.MeshStandardMaterial({ color: 0xefeff2, roughness: 0.92 });
  var sheets = [];

  /* the pen: a hand-drawn loop around a cell, or a line under it, drawn as the scroll goes */
  var penMat = new T.MeshBasicMaterial({ color: 0xb3261e });
  function tube(pts, sheet, r) {
    var g = new T.TubeGeometry(new T.CatmullRomCurve3(pts), pts.length * 2, r, 6, false);
    var mesh = new T.Mesh(g, penMat); mesh.userData.total = g.index.count; g.setDrawRange(0, 0);
    sheet.add(mesh); return mesh;
  }
  function penLoop(m, sheet) {
    var cx = m.x + m.w / 2, cy = m.y + m.h / 2, rx = m.w / 2 + 22, ry = m.h / 2 + 15, pts = [];
    for (var i = 0; i <= 90; i++) {
      var t = -0.12 + i / 90 * 1.16, a = t * Math.PI * 2 - 2.4, wob = 1 + 0.05 * Math.sin(t * 9) + (t > 1 ? 0.08 * (t - 1) * 8 : 0);
      pts.push(local(cx + Math.cos(a) * rx * wob, cy + Math.sin(a) * ry * wob * (1 + 0.03 * Math.cos(t * 5)), 0.009));
    }
    return tube(pts, sheet, 0.012);
  }
  function penLine(m, sheet) {
    var pts = [];
    for (var i = 0; i <= 24; i++) { var t = i / 24; pts.push(local(m.x - 8 + t * (m.w + 16), m.y + m.h + 7 + Math.sin(t * 3.1) * 2.5, 0.009)); }
    return tube(pts, sheet, 0.009);
  }
  function stampTex(lines) {
    var c = document.createElement('canvas'); c.width = c.height = 320; var x = c.getContext('2d');
    x.translate(160, 160); x.rotate(-0.18);
    x.strokeStyle = '#C47A0A'; x.fillStyle = '#C47A0A'; x.lineWidth = 7;
    x.beginPath(); x.arc(0, 0, 140, 0, Math.PI * 2); x.stroke();
    x.lineWidth = 2.5; x.beginPath(); x.arc(0, 0, 124, 0, Math.PI * 2); x.stroke();
    x.textAlign = 'center'; x.font = '600 40px Lato, sans-serif'; x.fillText(lines[0], 0, -16);
    x.font = '900 ' + (lines[1].length > 9 ? 40 : 50) + 'px Lato, sans-serif'; x.fillText(lines[1], 0, 46);
    var t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; return t;
  }

  /* on white, paper needs help to read: a soft drop shadow behind each sheet and a thin warm outline round it */
  function softShadow() {
    var c = document.createElement('canvas'); c.width = 256; c.height = 352; var x = c.getContext('2d');
    x.shadowColor = 'rgba(23,39,51,1)'; x.shadowBlur = 34; x.shadowOffsetX = 1000;
    x.fillStyle = '#000'; x.fillRect(48 - 1000, 48, 160, 256);
    return new T.CanvasTexture(c);
  }
  var shadowGeo = new T.PlaneGeometry(PW * 256 / 160, PH * 352 / 256), outlineGeo = new T.EdgesGeometry(geo);
  var shadowMat = new T.MeshBasicMaterial({ map: softShadow(), transparent: true, opacity: 0.34, depthWrite: false });
  var outlineMat = new T.LineBasicMaterial({ color: 0xcdcdd3 });
  function dress(mesh) {
    var sh = new T.Mesh(shadowGeo, shadowMat); sh.position.set(0.09, -0.15, -0.045); sh.renderOrder = -1; mesh.add(sh);
    mesh.add(new T.LineSegments(outlineGeo, outlineMat));
  }

  var rings = [], unders = [], stamps = [], coins = [], links = null, markers = null;
  var cell = function (sh, c) { return sheets[sh].userData.marks[c]; };
  function build() {
    S.specs.forEach(function (spec, i) {
      var d = draw(spec);
      var mesh = new T.Mesh(geo, [edge, edge, edge, edge, new T.MeshStandardMaterial({ map: d.tex, roughness: 0.82 }), back]);
      mesh.userData.marks = d.marks; dress(mesh); deck.add(mesh); sheets.push(mesh);
    });
    (S.rings || []).forEach(function (r) { rings.push([penLoop(cell(r.sheet, r.cell), sheets[r.sheet]), r]); });
    (S.unders || []).forEach(function (r) { unders.push([penLine(cell(r.sheet, r.cell), sheets[r.sheet]), r]); });
    (S.stamps || []).forEach(function (st) {
      var m = new T.Mesh(new T.PlaneGeometry(1.05, 1.05), new T.MeshBasicMaterial({ map: stampTex(st.lines), transparent: true, depthWrite: false }));
      m.position.copy(local(st.at[0], st.at[1], 0.012)); m.scale.setScalar(0.001); sheets[st.sheet].add(m); stamps.push([m, st]);
    });
    if (S.coins) {
      var coinGeo = new T.CylinderGeometry(0.17, 0.17, 0.038, 48);
      var coinMat = new T.MeshStandardMaterial({ color: 0xe09019, metalness: 0.55, roughness: 0.35, emissive: 0x2a1a04, emissiveIntensity: 0.2 });
      for (var c = 0; c < 6; c++) { var coin = new T.Mesh(coinGeo, coinMat); coin.visible = false; deck.add(coin); coins.push(coin); }
    }
    if (S.markers) {                                                   // a highlighter over the fields being matched
      markers = new T.MeshBasicMaterial({ color: 0xf7d79a, transparent: true, opacity: 0, depthWrite: false });
      S.markers.cells.forEach(function (h) {
        var m = cell(h[0], h[1]), hl = new T.Mesh(new T.PlaneGeometry((m.w + 18) / U * PW, (m.h + 12) / UH * PH), markers);
        hl.position.copy(local(m.x + m.w / 2, m.y + m.h / 2, 0.0068)); sheets[h[0]].add(hl);
      });
    }
    if (S.links && S.links.length) {                                   // the lines that join a field to its match
      var lg = new T.BufferGeometry(); lg.setAttribute('position', new T.BufferAttribute(new Float32Array(S.links.length * 6), 3));
      links = new T.LineSegments(lg, new T.LineBasicMaterial({ color: 0xe09019, transparent: true, opacity: 0 })); scene.add(links);
    }
  }

  var ease = function (t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var lerp3 = function (o, a, b, t) { o.set(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t); };
  var qa = new T.Quaternion(), qb = new T.Quaternion(), eu = new T.Euler(), v = new T.Vector3(), w = new T.Vector3(), look = new T.Vector3();
  var at = function (sh, c, out, z) { var m = cell(sh, c); return sheets[sh].localToWorld(out.copy(local(m.x + m.w / 2, m.y + m.h / 2, z || 0.02))); };

  /* ---------- the scroll and the frame ---------- */
  var sNow = 0, sGoal = 0, mx = 0, my = 0, pmx = 0, pmy = 0, raf = 0, last = 0, settled = 0;
  var inView = true, shown = !document.hidden, active = true;      // drawn only while the stage is in view AND the tab is shown
  /* the pile breathes on its own clock (bt), at about 30 fps, and only for 8 s after the last scroll or pointer move */
  var bt = 0, calm = false, drawn = 0, lastInput = 0, BREATHE_MS = 8000;
  /* data-look="plain" (the buyers page): the pile holds still and follows the pointer only slightly */
  var PLAIN = document.documentElement.getAttribute('data-look') === 'plain', DRIFT = PLAIN ? 0.25 : 1;
  if (PLAIN) BREATHE_MS = 0;
  /* s follows the page, not a fixed screen count: step k is reached as its card's section reaches the top of the
     window, so a tall hero (phones) or a long step never puts the paper out of step with the words */
  var beatEls = [].slice.call(stage.querySelectorAll('.beat'));
  function measure() {
    var top = stage.getBoundingClientRect().top, y = -top, pts = [0], s = 0;
    beatEls.forEach(function (b) { pts.push(b.getBoundingClientRect().top - top); });
    for (var k = 0; k < pts.length - 1; k++) if (y >= pts[k]) s = k + clamp((y - pts[k]) / Math.max(1, pts[k + 1] - pts[k]), 0, 1);
    sGoal = clamp(s, 0, 4);
  }
  function resize() {
    var wdt = box.clientWidth, hgt = box.clientHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, phone() ? 1.5 : 1.75));
    renderer.setSize(wdt, hgt, false);
    cam.aspect = wdt / hgt; cam.updateProjectionMatrix();
    wake();
  }
  var draw01 = function (mesh, p) { mesh.geometry.setDrawRange(0, Math.floor(mesh.userData.total * p / 3) * 3); };
  function frame(now) {
    raf = 0;
    if (lost) return;
    if (calm && !SNAP && now - drawn < 32) { raf = requestAnimationFrame(frame); return; }   // only breathing: ~30 fps
    var dt = Math.min(0.05, (now - (last || now)) / 1000); last = now; drawn = now;
    sNow += (sGoal - sNow) * (SNAP ? 1 : 1 - Math.exp(-dt * 6.5));   /* ?snap=1: no easing, for screenshots */
    if (Math.abs(sGoal - sNow) < 0.0004) sNow = sGoal;
    pmx += (mx - pmx) * (1 - Math.exp(-dt * 3)); pmy += (my - pmy) * (1 - Math.exp(-dt * 3));
    var s = sNow, lay = phone() ? 'narrow' : 'wide', a = Math.min(3, Math.floor(s)), f = s - a, t = ease(clamp((f - 0.16) / 0.68, 0, 1));
    var idle = 1 - clamp(s, 0, 1), breathing = idle > 0 && now - lastInput < BREATHE_MS;
    if (breathing) bt += dt;
    var time = bt;
    root.style.setProperty('--gl-o', lay === 'narrow' ? clamp((s - 0.35) / 0.45, 0, 1).toFixed(3) : '1');

    sheets.forEach(function (m, i) {
      var p0 = S.pose(a, i), p1 = S.pose(a + 1, i);
      lerp3(m.position, p0[0], p1[0], t);
      qa.setFromEuler(eu.set(p0[1][0], p0[1][1], p0[1][2])); qb.setFromEuler(eu.set(p1[1][0], p1[1][1], p1[1][2]));
      m.quaternion.copy(qa).slerp(qb, t);
      if (idle > 0) {                                                  // the pile breathes while the hero is in view
        m.position.y += Math.sin(time * 0.8 + i * 0.7) * 0.05 * idle;
        m.rotation.z += Math.sin(time * 0.6 + i) * 0.015 * idle;
      }
    });
    var d0 = S.deck[lay][a], d1 = S.deck[lay][a + 1];
    lerp3(deck.position, d0[0], d1[0], t);
    deck.scale.setScalar(d0[1] + (d1[1] - d0[1]) * t);
    lerp3(cam.position, S.cam[lay][a], S.cam[lay][a + 1], t);
    cam.position.x += pmx * 0.35 * DRIFT; cam.position.y += pmy * 0.22 * DRIFT;
    look.set(deck.position.x * 0.12, 0, 0); cam.lookAt(look);
    deck.updateMatrixWorld(true);

    rings.forEach(function (r) { draw01(r[0], ease(clamp((s - r[1].from) / r[1].dur, 0, 1)) * (r[1].until ? 1 - clamp((s - r[1].until) / 0.3, 0, 1) : 1)); });
    unders.forEach(function (r) { draw01(r[0], ease(clamp((s - r[1].from) / r[1].dur, 0, 1)) * (r[1].until ? 1 - clamp((s - r[1].until) / 0.3, 0, 1) : 1)); });
    var lo = S.markers ? clamp((s - S.markers.in[0]) / S.markers.in[1], 0, 1) * (1 - clamp((s - S.markers.out[0]) / S.markers.out[1], 0, 1)) : 0;
    if (markers) markers.opacity = lo * 0.6;
    if (links) {
      links.material.opacity = lo * 0.9; links.visible = lo > 0.01;
      if (links.visible) {
        var P = links.geometry.attributes.position.array;
        S.links.forEach(function (l, n) { at(l[0], l[1], v); at(l[2], l[3], w); P.set([v.x, v.y, v.z, w.x, w.y, w.z], n * 6); });
        links.geometry.attributes.position.needsUpdate = true;
      }
    }
    if (S.coins) {                                                     // the money goes back to where it belongs
      var C = S.coins, cp = clamp((s - C.start) / C.dur, 0, 1);
      if (cp > 0) {
        var fm = cell(C.from[0], C.from[1]);
        var from = sheets[C.from[0]].localToWorld(v.copy(local(fm.x + C.from[2], fm.y + C.from[3], 0.05)));
        var to = sheets[C.to[0]].localToWorld(w.copy(local(C.to[1], C.to[2], 0.06)));
        deck.worldToLocal(from); deck.worldToLocal(to);
        coins.forEach(function (c, k) {
          var q = clamp((cp - k * 0.08) / 0.55, 0, 1), e = ease(q);
          c.visible = q > 0;
          c.position.set(from.x + (to.x - from.x) * e, from.y + (to.y - from.y) * e + Math.sin(e * Math.PI) * 1.1 + (q >= 1 ? k * 0.045 : 0), from.z + (to.z - from.z) * e + Math.sin(e * Math.PI) * 0.8);
          c.rotation.set(Math.PI / 2 * (1 - e) + 0.3, e * 6 + k, 0.2);
        });
      } else coins.forEach(function (c) { c.visible = false; });
    }
    stamps.forEach(function (sp) {
      var st = clamp((s - sp[1].from) / sp[1].dur, 0, 1);
      sp[0].scale.setScalar(st > 0 ? (st < 1 ? 1.6 - 0.6 * ease(st) : 1) : 0.001); sp[0].material.opacity = st;
    });

    renderer.render(scene, cam);
    if (!root.classList.contains('gl-on')) root.classList.add('gl-on');
    var stirred = sNow !== sGoal || Math.abs(mx - pmx) > 0.001 || Math.abs(my - pmy) > 0.001;
    calm = !stirred && breathing;
    var moving = stirred || breathing;
    if (moving) settled = 0; else settled++;
    if (active && (moving || settled < 30)) raf = requestAnimationFrame(frame);
  }
  function wake() { if (!raf && active && !lost) { last = 0; raf = requestAnimationFrame(frame); } }
  function stir() { lastInput = performance.now(); calm = false; wake(); }
  function setActive() { active = inView && shown; if (active) wake(); else if (raf) { cancelAnimationFrame(raf); raf = 0; } }

  function start() {
    build(); resize(); measure();
    addEventListener('scroll', function () { measure(); stir(); }, { passive: true });
    addEventListener('resize', function () { resize(); measure(); });
    if (matchMedia('(hover:hover) and (pointer:fine)').matches) addEventListener('pointermove', function (e) {
      mx = e.clientX / innerWidth - 0.5; my = -(e.clientY / innerHeight - 0.5); stir();
    }, { passive: true });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (en) { inView = en[0].isIntersecting; setActive(); }).observe(stage);
    document.addEventListener('visibilitychange', function () { shown = !document.hidden; setActive(); });
    active = inView && shown;
    stir();
  }
  var fonts = document.fonts && document.fonts.load ? Promise.all([
    document.fonts.load('900 44px Lato'), document.fonts.load('700 23px Lato'),
    document.fonts.load('400 23px Lato'), document.fonts.load('900 23px Lato')
  ]) : Promise.resolve();
  fonts.then(start, start).catch(function () { root.classList.remove('gl-on'); });
})();
