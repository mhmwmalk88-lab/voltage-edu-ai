/* VOLTAGE Center 3D world: room, furniture and characters built from primitives */
(function () {
  const { trs, mul } = window.VGL;
  const ROOM = { minX: -6.1, maxX: 6.1, minZ: -5.4, maxZ: 7.7, doorZ: 4.0, doorHalfW: 1.0 };
  const DESKS = [];
  [-3.3, 0, 3.3].forEach(x => [-1.95, 0, 1.95].forEach(z => DESKS.push({ x, z, w: 1.6, d: .6, seatZ: z + .62 })));
  // solid furniture: [x, z, halfW, halfD]
  const SOLIDS = [[3.7, -4.5, .9, .45], [-3.9, 6.1, 1.15, .45], [5.9, 6.1, .35, 1.35], [-5.9, -4.9, .4, .45]];

  const canvasTex = (R, w, h, paint) => { const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d"); g.direction = "rtl"; paint(g, w, h); const t = R.texture(c); t.canvas = c; t.paint = p => { p(g, w, h); t.update(); }; return t; };

  function build(R) {
    const tex = {};
    tex.floor = canvasTex(R, 256, 256, (g, w) => {
      for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
        g.fillStyle = (i + j) % 2 ? "#d9d2c4" : "#e6e0d3"; g.fillRect(i * 128, j * 128, 128, 128);
        for (let k = 0; k < 260; k++) { g.fillStyle = `rgba(110,95,75,${Math.random() * .13})`; g.fillRect(i * 128 + Math.random() * 126, j * 128 + Math.random() * 126, 2, 2); }
        g.strokeStyle = "#a9a091"; g.lineWidth = 2; g.strokeRect(i * 128, j * 128, 128, 128);
      }
    });
    tex.wood = canvasTex(R, 256, 256, g => {
      g.fillStyle = "#b9834f"; g.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 90; i++) { g.strokeStyle = `rgba(${Math.random() < .5 ? "80,45,20" : "230,180,120"},${.1 + Math.random() * .22})`; g.lineWidth = 1 + Math.random() * 2; const y = Math.random() * 256; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(80, y + 8, 170, y - 8, 256, y); g.stroke(); }
    });
    const text = (bg, fg, lines, accent) => canvasTex(R, 512, 256, (g, w, h) => {
      g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = accent; g.fillRect(0, 0, w, 14);
      g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = fg;
      lines.forEach((l, i) => { g.font = `${i ? 700 : 900} ${i ? 30 : 50}px Cairo, sans-serif`; g.fillText(l, w / 2, 62 + i * 48, w - 30); });
    });
    tex.sign = text("#0f2c4d", "#fff", ["سنتر VOLTAGE", "VOLTAGE CENTER"], "#22c1e8");
    tex.rules = text("#fdfaf2", "#1d2a3a", ["قواعد الحصة", "الموبايل صامت", "ارفع إيدك قبل ما تسأل", "احترم زمايلك"], "#d8483b");
    tex.honor = text("#143a2a", "#ffe9a8", ["لوحة الأوائل", "لسه مفيش متصدرين"], "#e0b84a");
    tex.info = text("#fdfaf2", "#1d2a3a", ["حصة النهاردة"], "#22c1e8");
    tex.board = canvasTex(R, 1024, 512, (g, w, h) => { g.fillStyle = "#f7f9f8"; g.fillRect(0, 0, w, h); });
    const poster = src => {
      const t = canvasTex(R, 512, 256, (g, w, h) => { g.fillStyle = "#24415f"; g.fillRect(0, 0, w, h); });
      const im = new Image(); im.onload = () => t.paint((g, w, h) => g.drawImage(im, 0, 0, w, h)); im.src = src; return t;
    };
    tex.p1 = poster("/static/art/voltage_center_hero.jpg");
    tex.p2 = poster("/static/art/voltage_online_arena.jpg");
    return tex;
  }

  function writeBoard(tex, textValue, progress) {
    tex.board.paint((g, w, h) => {
      g.fillStyle = "#f7f9f8"; g.fillRect(0, 0, w, h);
      const lines = String(textValue || "").split("\n").slice(0, 6);
      let left = Math.ceil(lines.join("").length * progress);
      g.textBaseline = "middle"; g.textAlign = "center";
      lines.forEach((l, i) => {
        const part = l.slice(0, Math.max(0, left)); left -= l.length;
        g.fillStyle = i ? (i % 2 ? "#14233b" : "#14522f") : "#b3261e";
        g.font = `${i ? 700 : 900} ${i ? 46 : 58}px Cairo, sans-serif`;
        g.fillText(part, w / 2, 58 + i * 80, w - 60);
      });
    });
  }

  function drawRoom(R, tex, st) {
    const B = (x, y, z, w, h, d, c, o, ry, rx) => R.draw("box", trs(x, y, z, w, h, d, ry || 0, rx || 0), c, o);
    const C = (x, y, z, r, h, c, o, ry, rx, rz) => R.draw("cyl", trs(x, y, z, r * 2, h, r * 2, ry || 0, rx || 0, rz || 0), c, o);
    // flat picture whose face points along +z before rotation
    const pic = (x, y, z, w, h, t, ry) => { R.draw("box", trs(x, y, z, w + .1, h + .1, .04, ry), "#3b3027"); R.draw("box", trs(x + Math.sin(ry) * .025, y, z + Math.cos(ry) * .025, w, h, .012, ry), "#ffffff", { tex: t, em: .55 }); };

    B(0, -.05, 1.2, 13, .1, 14.4, "#ffffff", { tex: tex.floor, rx: 7, ry: 8, sp: .35 });
    B(0, 4.45, 1.2, 13, .1, 14.4, "#eeebe4", { em: .25 });
    for (const [x, z, w, d] of [[0, -5.95, 13, .1], [0, 8.35, 13, .1], [-6.45, 1.2, .1, 14.4], [6.45, 1.2, .1, 14.4]]) {
      B(x, 2.2, z, w, 4.4, d, "#e9ddc6");
      const px = x ? x - Math.sign(x) * .04 : 0, pz = x ? z : z - Math.sign(z) * .04;
      B(px, .55, pz, x ? .1 : w, 1.1, x ? d : .1, "#315d6b");
      B(px, 1.13, pz, x ? .13 : w, .07, x ? d : .13, "#c99a5b");
    }
    // partition wall and swinging door
    if (!st.cut) {
    B(-3.75, 2.2, 4, 5.4, 4.4, .16, "#e3d5ba"); B(3.75, 2.2, 4, 5.4, 4.4, .16, "#e3d5ba");
    B(0, 3.62, 4, 2.1, 1.56, .16, "#e3d5ba");
    B(-1.07, 1.42, 4, .1, 2.84, .24, "#6b4426"); B(1.07, 1.42, 4, .1, 2.84, .24, "#6b4426"); B(0, 2.86, 4, 2.24, .1, .24, "#6b4426");
    const door = mul(trs(-1.0, 0, 4, 1, 1, 1, st.door * 1.75), trs(1, 1.4, 0, 1.98, 2.78, .08));
    R.draw("box", door, "#ffffff", { tex: tex.wood });
    R.draw("sphere", mul(trs(-1.0, 0, 4, 1, 1, 1, st.door * 1.75), trs(1.8, 1.25, .09, .11, .11, .11)), "#d9b25a", { sp: 1 });
    pic(0, 3.55, 4.11, 1.9, .95, tex.sign, 0);

    }

    // whiteboard, tray and markers
    B(0, 2.3, -5.86, 6.5, 2.75, .06, "#9aa4ad", { sp: .6 });
    B(0, 2.3, -5.81, 6.3, 2.58, .03, "#ffffff", { tex: tex.board, em: .62 });
    B(0, .95, -5.76, 6.3, .06, .2, "#b7c0c8");
    ["#d32f2f", "#1565c0", "#111111"].forEach((c, i) => C(-.5 + i * .35, 1.02, -5.74, .028, .24, c, null, 0, 0, Math.PI / 2));
    pic(-4.9, 2.6, -5.86, 1.7, .9, tex.p1, 0); pic(4.9, 2.6, -5.86, 1.7, .9, tex.p2, 0);
    B(0, 3.95, -5.86, 1.8, .4, .06, "#0f2c4d"); B(0, 3.95, -5.82, 1.6, .06, .02, "#22c1e8", { em: 1 });
    // wall clock with real time
    C(-2.5, 3.98, -5.84, .3, .08, "#2d2d2d", null, 0, Math.PI / 2); C(-2.5, 3.98, -5.8, .26, .02, "#fbfbf6", { em: .5 }, 0, Math.PI / 2);
    const now = new Date();
    [[(now.getHours() % 12 + now.getMinutes() / 60) / 12, .13, .035], [now.getMinutes() / 60, .2, .022], [now.getSeconds() / 60, .22, .008]].forEach(([f, len, w]) => {
      const a = f * Math.PI * 2; R.draw("box", trs(-2.5 + Math.sin(a) * len / 2, 3.98 + Math.cos(a) * len / 2, -5.775, w, len, .008, 0, 0, a), "#b3261e");
    });
    // teacher desk, laptop, mug, books
    B(3.7, .84, -4.5, 1.8, .08, .9, "#ffffff", { tex: tex.wood, sp: .3 }); B(3.7, .42, -4.12, 1.72, .78, .05, "#7a4e2d");
    B(2.86, .42, -4.5, .06, .8, .82, "#6b4426"); B(4.54, .42, -4.5, .06, .8, .82, "#6b4426");
    B(3.4, .9, -4.45, .5, .03, .34, "#2b2f36", { sp: .7 }); B(3.4, 1.07, -4.3, .5, .32, .025, "#2b2f36", null, 0, .25);
    C(4.15, .97, -4.45, .07, .17, "#c0392b", { sp: .5 }); B(4.3, .91, -4.7, .34, .05, .26, "#1f5f8b"); B(4.3, .96, -4.7, .3, .05, .24, "#d9a03c", null, .2);
    // speakers
    for (const x of [-3.75, 3.75]) { B(x, 3.6, -5.78, .34, .6, .24, "#22242a"); C(x, 3.5, -5.64, .12, .04, "#54585f", null, 0, Math.PI / 2); }
    // bookshelf
    B(-5.95, 1.1, -4.9, .6, 2.2, .9, "#7a4e2d");
    for (let s = 0; s < 4; s++) for (let b = 0; b < 7; b++) B(-5.64, .38 + s * .5, -5.25 + b * .115, .04, .3 + (b * 7 + s) % 3 * .035, .08, ["#c0392b", "#1f5f8b", "#2e7d4f", "#d9a03c", "#6d4c8e"][(b + s * 2) % 5]);

    // student benches
    for (const d of DESKS) {
      B(d.x, .76, d.z, d.w, .06, d.d, "#ffffff", { tex: tex.wood, sp: .25 });
      B(d.x, .5, d.z - .24, d.w - .1, .34, .03, "#8a5a33");
      for (const sx of [-.72, .72]) { B(d.x + sx, .37, d.z, .05, .73, .05, "#3f4650", { sp: .5 }); B(d.x + sx, .03, d.z, .07, .05, d.d, "#3f4650"); }
      for (const sx of [-.4, .4]) {
        B(d.x + sx, .46, d.seatZ, .46, .06, .4, "#2f6f86", { sp: .2 });
        B(d.x + sx, .78, d.seatZ + .22, .46, .34, .05, "#2f6f86", null, 0, .1);
        for (const lx of [-.18, .18]) for (const lz of [-.15, .15]) C(d.x + sx + lx, .22, d.seatZ + lz, .018, .44, "#3f4650");
        B(d.x + sx, .8, d.z + .02, .24, .015, .3, "#fdfdfb", null, sx * .2);
        C(d.x + sx + .17, .81, d.z - .02, .009, .2, "#1565c0", null, .5, Math.PI / 2);
      }
    }
    // windows with daylight and blinds
    for (const z of [-3.4, -.6, 2.2]) {
      B(-6.38, 2.55, z, .05, 1.6, 1.7, "#f4f4f0");
      B(-6.34, 2.55, z, .03, 1.45, 1.55, "#bfe4ff", { em: .95 });
      for (let i = 0; i < 8; i++) B(-6.31, 3.2 - i * .1, z, .03, .045, 1.55, "#e8e2d4");
      B(-6.31, 2.55, z, .04, 1.45, .05, "#f4f4f0");
      B(-6.28, 1.7, z, .2, .07, 1.8, "#c99a5b");
    }
    // AC units, projector, ceiling light panels, fans
    for (const z of [-2.5, 1.5]) { B(6.24, 3.55, z, .32, .42, 1.3, "#f6f7f8", { sp: .5 }); B(6.07, 3.4, z, .03, .06, 1.15, "#4a5560"); B(6.07, 3.66, z + .45, .02, .03, .1, "#35e08a", { em: 1 }); }
    B(0, 4.0, -1.9, .55, .2, .42, "#e9eaec"); C(0, 4.0, -2.14, .07, .08, "#20252b", { sp: 1 }, 0, Math.PI / 2); C(0, 4.25, -1.9, .03, .35, "#777f88");
    for (const x of [-3, 0, 3]) for (const z of [-3.4, -.2, 2.6, 6.2]) { B(x, 4.39, z, 1.1, .03, .6, "#c9ced3"); B(x, 4.37, z, 1.0, .02, .5, "#fffdf2", { em: 1 }); }
    for (const x of [-1.5, 1.5]) {
      C(x, 4.2, .9, .025, .4, "#7a828b"); C(x, 3.98, .9, .13, .09, "#d8dbde", { sp: .6 });
      for (let i = 0; i < 4; i++) { const a = st.t * 5 + i * Math.PI / 2; R.draw("box", trs(x + Math.sin(a) * .5, 3.98, .9 + Math.cos(a) * .5, .16, .012, .75, a), "#8a6a48"); }
    }
    // reception: counter, screen, waiting sofa, water cooler, plants, boards
    B(-3.9, .55, 6.1, 2.2, 1.1, .8, "#315d6b"); B(-3.9, 1.14, 6.1, 2.35, .08, .95, "#ffffff", { tex: tex.wood, sp: .4 }); B(-3.9, .55, 6.52, 2.0, .5, .03, "#ffffff", { tex: tex.wood });
    B(-3.5, 1.45, 5.95, .7, .42, .04, "#20252b", { sp: .7 }); B(-3.5, 1.23, 5.95, .08, .12, .08, "#20252b");
    B(5.95, .32, 6.1, .65, .28, 2.6, "#8f3b32"); B(6.24, .74, 6.1, .2, .62, 2.6, "#8f3b32");
    for (const z of [4.82, 7.38]) B(5.95, .52, z, .68, .42, .14, "#73302a");
    for (const z of [5.5, 6.7]) B(5.9, .52, z, .55, .13, 1.1, "#a6483d");
    B(5.95, .5, 7.95, .42, 1.0, .42, "#f1f3f4", { sp: .4 }); C(5.95, 1.25, 7.95, .18, .5, "#7cc4ee", { sp: .9 });
    for (const [x, z] of [[-5.9, 4.7], [-5.9, 7.8], [5.8, -5.3], [2.0, 4.6]]) {
      C(x, .24, z, .2, .48, "#b5633c");
      for (let i = 0; i < 6; i++) { const a = i * 1.05; R.draw("sphere", trs(x + Math.sin(a) * .13, .72 + (i % 3) * .14, z + Math.cos(a) * .13, .26, .46, .1, a, .35), i % 2 ? "#2e7d4f" : "#3d9460"); }
    }
    pic(-6.36, 2.45, 6.1, 2.3, 1.35, tex.honor, Math.PI / 2);
    pic(3.6, 2.4, 4.11, 1.9, 1.05, tex.info, 0);
    pic(-3.6, 2.4, 4.11, 1.9, 1.05, tex.rules, 0);
    pic(-3.6, 2.4, 3.89, 1.9, 1.05, tex.rules, Math.PI);
    pic(3.6, 2.4, 3.89, 1.9, 1.05, tex.sign, Math.PI);
  }

  // p: {x,y,z,yaw,look,walk,sit,talk,hand,write,angry,t,seed}; yaw 0 faces +z
  function drawPerson(R, p) {
    const k = p.look || {}, fem = !!k.female, build = k.build || 1;
    const skin = k.skin || "#e8b892", shirt = k.jacket || k.shirt || "#0ea5e9", pants = k.pants || k.skirt || "#27344a", hair = k.hair || "#1f1916";
    const t = p.t + (p.seed || 0), sit = p.sit ? 1 : 0;
    const bob = p.walk ? Math.abs(Math.sin(t * 9)) * .04 : Math.sin(t * 1.8) * .006;
    const root = trs(p.x, (p.y || 0) + bob - sit * .42, p.z, 1, 1, 1, p.yaw || 0);
    const P = (shape, m, c, o) => R.draw(shape, mul(root, m), c, o);
    const limb = (base, x, y, z, rx, rz, len, r, c) => { const j = mul(base, trs(x, y, z, 1, 1, 1, 0, rx, rz)); R.draw("cyl", mul(j, trs(0, -len / 2, 0, r * 2, len, r * 2)), c); R.draw("sphere", mul(j, trs(0, -len, 0, r * 2, r * 2, r * 2)), c); return mul(j, trs(0, -len, 0)); };

    R.blend(true); R.draw("cyl", trs(p.x, .012, p.z, .62, .004, .62), "#000000", { al: .24, em: 1 }); R.blend(false);
    for (const s of [-1, 1]) {
      const swing = p.walk ? Math.sin(t * 9) * .55 * s : 0;
      const knee = limb(root, s * .12 * build, .9, 0, sit ? -Math.PI / 2 : swing, 0, .42, .09, pants);
      const foot = limb(knee, 0, 0, 0, sit ? Math.PI / 2 : Math.max(0, -swing) * .7, 0, .42, .075, pants);
      R.draw("box", mul(foot, trs(0, -.02, .07, .15, .09, .28)), k.shoes || "#1b1b1f", { sp: .3 });
    }
    if (k.skirt && !sit) P("cyl", trs(0, .66, 0, .46 * build, .56, .34), k.skirt);
    P("cyl", trs(0, 1.18, 0, .46 * build, .6, .3 * build), shirt);
    P("sphere", trs(0, 1.45, 0, .5 * build, .2, .32), shirt);
    P("sphere", trs(0, .9, 0, .42 * build, .2, .3), pants);
    if (k.jacket) P("box", trs(0, 1.3, .148 * build, .14, .34, .02), k.shirt || "#eeeeee");
    if (k.tie) P("box", trs(0, 1.26, .163 * build, .05, .3, .012), k.tie);
    for (const s of [-1, 1]) {
      let ax = p.walk ? -Math.sin(t * 9) * .5 * s : (sit ? -.55 : 0), az = s * .1, bend = sit ? -.9 : -.15;
      if (p.talk && !p.write) { ax = -.45 + Math.sin(t * 3.2 + s) * .3; bend = -1.0 + Math.sin(t * 4.1 + s * 2) * .3; }
      if (s === -1 && p.hand) { ax = -2.9; az = -.2; bend = -.1; }
      if (s === -1 && p.write) { ax = -2.0 + Math.sin(t * 11) * .1; az = -.25 + Math.sin(t * 7) * .15; bend = -.35; }
      const elbow = limb(root, s * .27 * build, 1.42, 0, ax, az, .3, .062, shirt);
      const hand = limb(elbow, 0, 0, 0, bend, 0, .27, .048, shirt);
      R.draw("sphere", mul(hand, trs(0, -.04, 0, .095, .11, .08)), skin);
      if (s === -1 && p.write) R.draw("cyl", mul(hand, trs(0, -.1, .02, .026, .14, .026)), "#1565c0");
    }
    P("cyl", trs(0, 1.53, 0, .13, .12, .13), skin);
    const nod = p.talk ? Math.sin(t * 3) * .04 : 0;
    const head = mul(root, trs(0, 1.72, 0, 1, 1, 1, 0, nod));
    const H = (shape, m, c, o) => R.draw(shape, mul(head, m), c, o);
    H("sphere", trs(0, 0, 0, .34, .4, .34), skin);
    for (const s of [-1, 1]) {
      const blink = (t * .9 + s) % 4 < .08 ? .006 : .036;
      H("sphere", trs(s * .065, .03, .158, .05, blink, .02), "#ffffff");
      H("sphere", trs(s * .065, .03, .169, .025, Math.min(blink, .027), .012), "#24160e");
      H("box", trs(s * .068, .084, .157, .075, .016, .015, 0, 0, (p.angry ? .4 : -.06) * s), k.style === "white" ? "#cfcfc8" : hair);
      if (k.style !== "hijab") H("sphere", trs(s * .172, 0, 0, .04, .09, .06), skin);
      if (k.glasses) { H("box", trs(s * .07, .068, .175, .1, .012, .008), k.glasses); H("box", trs(s * .07, -.008, .175, .1, .012, .008), k.glasses); for (const e of [-.05, .05]) H("box", trs(s * .07 + e, .03, .175, .01, .08, .008), k.glasses); }
    }
    H("sphere", trs(0, -.022, .17, .045, .08, .05), k.skin2 || skin);
    H("sphere", trs(0, -.095, .153, .085, p.talk ? .018 + Math.abs(Math.sin(t * 13)) * .05 : .016, .02), "#7a2e2a");
    if (k.mustache) H("box", trs(0, -.064, .168, .13, .028, .025), k.mustache);
    if (k.beard) H("sphere", trs(0, -.152, .07, .27, .15, .2), k.beard);
    if (k.style === "hijab") {
      const c = k.hijab || shirt;
      H("sphere", trs(0, .06, -.05, .42, .42, .38), c); H("sphere", trs(0, .158, .035, .35, .14, .29), c);
      for (const s of [-1, 1]) H("sphere", trs(s * .152, -.04, .02, .11, .34, .24), c);
      H("sphere", trs(0, -.2, .02, .34, .2, .28), c);
    } else if (k.style !== "bald") {
      H("sphere", trs(0, .11, -.025, .36, .24, .36), hair);
      if (fem || k.style === "long") H("sphere", trs(0, -.07, -.1, .36, .42, .2), hair);
      if (k.style === "ponytail") H("sphere", trs(0, -.02, -.23, .15, .36, .15), hair);
      if (k.style === "spiky") H("sphere", trs(0, .2, .06, .26, .14, .2), hair);
    }
  }
  window.VWorld = { ROOM, DESKS, SOLIDS, build, writeBoard, drawRoom, drawPerson };
})();
