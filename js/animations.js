import { configuracion, textos } from "./config.js";

const pi = Math.PI,
  tau = pi * 2;
const clamp = (x) => Math.max(0, Math.min(1, x)),
  lerp = (a, b, n) => a + (b - a) * n;
function smooth(a, b, clockTime) {
  const n = clamp((clockTime - a) / (b - a));
  return n * n * (3 - 2 * n);
}
const {
  anioAnterior,
  anioNuevo,
  intro: { cambioDeAnio },
} = configuracion;
const cream = "#fff1db",
  champagne = "#ffd090";

// Las distancias de la escena se expresan en centésimas del alto útil.
export function createCelebrationScene(canvas, photo) {
  const ctx = canvas.getContext("2d", { alpha: false });
  let sceneWidth,
    sceneHeight,
    dpr,
    sceneUnit,
    sceneTop,
    clockTime,
    staticSky,
    photoLayer,
    clouds,
    stars = [],
    shells = [],
    interactiveShells = [],
    random,
    yearParticles = [],
    floatingDust = [],
    reducedMotion = false;
  const gold = ["#ffeaba", "#ffbb64", "#ffeaac", "#ffcb87", "#fff6da"];
  const rose = ["#ffc0b6", "#fe857d", "#ffb1bb", "#ffd1a2", "#ee889e"];
  const lilac = ["#eebfea", "#bea1fc", "#ffe6c8", "#ffaecd", "#fcf4dd"];
  const palettes = [gold, rose, gold, lilac];
  function createLayer(width, height) {
    const layer = document.createElement("canvas");
    layer.width = Math.max(1, Math.round(width));
    layer.height = Math.max(1, Math.round(height));
    return layer;
  }
  const sprites = new Map();
  function halo(color) {
    if (!sprites.has(color)) {
      const a = createLayer(96, 96);
      const p = a.getContext("2d"),
        g = p.createRadialGradient(48, 48, 0, 48, 48, 48);
      for (const [r, alpha] of [
        [0, "ff"],
        [0.08, "d0"],
        [0.22, "72"],
        [0.5, "29"],
        [1, "00"],
      ])
        g.addColorStop(r, color + alpha);
      p.fillStyle = g;
      p.fillRect(0, 0, 96, 96);
      sprites.set(color, a);
    }
    return sprites.get(color);
  }
  function glow(x, y, r, color, alpha = 1, c = ctx) {
    if (alpha <= 0 || r <= 0) return;
    c.globalAlpha = clamp(alpha);
    c.drawImage(halo(color), x - r, y - r, r * 2, r * 2);
  }
  function spark(x, y, r, a, color = "#ffdda0", c = ctx) {
    if (a <= 0) return;
    glow(x, y, r * 2.5, color, a * 0.4, c);
    c.globalAlpha = clamp(a);
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(x, y - r);
    c.quadraticCurveTo(x + r * 0.07, y - r * 0.08, x + r * 0.75, y);
    c.quadraticCurveTo(x + r * 0.08, y + r * 0.09, x, y + r);
    c.quadraticCurveTo(x - r * 0.08, y + r * 0.09, x - r * 0.75, y);
    c.quadraticCurveTo(x - r * 0.08, y - r * 0.09, x, y - r);
    c.fill();
  }
  function circle(x, y, r, color, a = 1, c = ctx) {
    if (a <= 0 || r <= 0) return;
    c.globalAlpha = clamp(a);
    c.fillStyle = color;
    c.beginPath();
    c.arc(x, y, r, 0, tau);
    c.fill();
  }
  function generator(seed) {
    return () => {
      seed = (1664525 * seed + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }

  // Partículas y fuegos artificiales
  function makeShell(x, y, R, pal, born, index) {
    let rays = [];
    const amount = (reducedMotion ? 58 : sceneWidth < 560 ? 84 : 133) * (index < 2 ? 1 : 0.75);
    for (let i = 0; i < amount; i++) {
      const angle = (tau * (i + random() * 0.88)) / amount,
        size = (0.34 + 0.66 * Math.sqrt(1 - random() ** 2)) * (0.84 + random() * 0.29);
      const col = pal[Math.floor(random() * pal.length)];
      rays.push({
        x: Math.cos(angle) * size,
        y: Math.sin(angle) * size,
        life: 1.24 + random() * 1.28,
        width: random() ** 2 * 1.37 + 0.46,
        color: col,
        jitter: random() * tau,
        tail: 0.24 + random() * 0.4,
      });
    }
    return { x, y, R, born, rays, pal, index };
  }
  function burst(shell, age) {
    const { x, y, R, rays, pal } = shell;
    if (age > 2.55 || age < -0.76) return;
    if (age < 0) {
      const d = -age / 0.76;
      for (let i = 0; i < 23; i++) {
        const s = d + 0.012 * i;
        if (s > 1) break;
        const X = x - 0.17 * R * s,
          Y = y + R * (s + s * s) * 0.96;
        glow(X, Y, 3.4, pal[2], 0.64 * (1 - i / 23));
        circle(X, Y, 0.9, pal[3], 1 - i / 23);
        if (!i) glow(X, Y, 11, pal[1], 0.8);
      }
      return;
    }
    glow(x, y, R * 1.35, pal[1], 0.27 * Math.exp(-age * 1.3));
    glow(x, y, R * 0.3, pal[0], 0.95 * Math.exp(-age * 7));
    const speed = 1 - Math.exp(-age * 2.29);
    const drop = 0.085 * age * age * R;
    const width = Math.min(1.4, R / 101);
    ctx.lineCap = "round";
    for (const ray of rays) {
      if (age > ray.life) continue;
      const bright = clamp((ray.life - age) * 1.42);
      const flicker = age > 0.64 ? 0.42 + 0.58 * Math.sin(ray.jitter + age * 16) ** 2 : 1;
      const opacity = bright * flicker;
      const X = x + ray.x * R * speed,
        Y = y + ray.y * R * speed + drop;
      const len = ray.tail * clamp(age * 3) * (0.78 + 0.22 * speed);
      for (let i = 0; i < 5; i++) {
        const s = Math.max(0, age - (len * (i + 1)) / 5),
          d = 1 - Math.exp(-s * 2.29);
        const X0 = x + ray.x * R * d,
          Y0 = y + ray.y * R * d + 0.085 * s * s * R;
        const b = Math.max(0, age - (len * i) / 5),
          e = 1 - Math.exp(-b * 2.29);
        ctx.globalAlpha = opacity * (0.86 - i * 0.15);
        ctx.strokeStyle = ray.color;
        ctx.lineWidth = (0.95 - i * 0.12) * ray.width * width;
        ctx.beginPath();
        ctx.moveTo(X0, Y0);
        ctx.lineTo(x + ray.x * R * e, y + ray.y * R * e + 0.085 * b * b * R);
        ctx.stroke();
        if (ray.width > 1.15 && i % 2 === 0)
          circle(X0, Y0, width * 0.52, ray.color, opacity * 0.85);
      }
      if (ray.width > 0.79) glow(X, Y, ray.width * width * 5.4, ray.color, 0.59 * opacity);
      circle(X, Y, width * ray.width * 0.92, ray.color, opacity);
    }
  }
  function paintText(c, str, x, y, font, size, ink, opacity = 1, tracking = 0, style = "normal") {
    if (opacity <= 0 || !str) return;
    c.save();
    c.globalAlpha = clamp(opacity);
    c.fillStyle = ink;
    c.font = style + " " + size + "px " + font + ", serif";
    c.textAlign = "center";
    c.textBaseline = "alphabetic";
    if (tracking && "letterSpacing" in c) c.letterSpacing = tracking + "px";
    c.fillText(str, x, y);
    c.restore();
  }
  function title(str, y, size, font = "Saludo", alpha = 1, color = cream, tracking = -0.095) {
    paintText(
      ctx,
      str,
      sceneWidth / 2,
      sceneTop + y * sceneUnit,
      font,
      size * sceneUnit,
      color,
      alpha,
      tracking * sceneUnit,
    );
  }
  function goldPaint(y1, y2, x = sceneWidth / 2) {
    const g = ctx.createLinearGradient(
      x - sceneUnit * 1.6,
      sceneTop + y1 * sceneUnit,
      x + 1.6 * sceneUnit,
      sceneTop + y2 * sceneUnit,
    );
    for (const [p, v] of [
      [0, "#e3aa61"],
      [0.19, "#fff0ca"],
      [0.39, "#fff7e2"],
      [0.65, "#e8aa59"],
      [0.85, "#ffdc9c"],
      [1, "#fff1d7"],
    ])
      g.addColorStop(p, v);
    return g;
  }
  function rule(y, a = 1) {
    const X = sceneWidth / 2,
      Y = sceneTop + y * sceneUnit;
    ctx.strokeStyle = "#e2ba81";
    ctx.lineWidth = 0.105 * sceneUnit;
    for (const d of [-1, 1]) {
      ctx.globalAlpha = 0.8 * a;
      ctx.beginPath();
      ctx.moveTo(X + d * 3.4 * sceneUnit, Y);
      ctx.lineTo(X + d * 7.2 * sceneUnit, Y);
      ctx.stroke();
      spark(X + d * 2.28 * sceneUnit, Y, 0.45 * sceneUnit, a, champagne);
    }
    spark(X, Y, sceneUnit * (1.32 + 0.14 * Math.sin(2 * clockTime)), a, "#ffe7b7");
  }
  function ellipseGlow(c, x, y, w, h, color, a) {
    c.save();
    c.translate(x, y);
    c.scale(w, h);
    glow(0, 0, 1, color, a, c);
    c.restore();
  }
  function orbit(c, x, y, rx, ry, a, b, rotate, color, opacity, line) {
    c.save();
    c.translate(x, y);
    c.rotate(rotate);
    c.strokeStyle = color;
    c.globalAlpha = clamp(opacity);
    c.lineWidth = line;
    c.beginPath();
    c.ellipse(0, 0, rx, ry, 0, a, b);
    c.stroke();
    c.restore();
  }

  // Capas del cielo y del retrato
  function background() {
    photoLayer = createLayer(390, 458);
    const layer = photoLayer.getContext("2d");
    if (photo.width) {
      layer.drawImage(photo, 411, 172, 390, 458, 0, 0, 390, 458);
      const floor = layer.createLinearGradient(0, 366, 0, 454);
      floor.addColorStop(0, "#00000000");
      floor.addColorStop(1, "#000000");
      layer.fillStyle = floor;
      layer.fillRect(0, 366, 390, 92);
      for (const [x, y, sx, sy] of [
        [0, 0, 28, 0],
        [390, 0, 357, 0],
        [0, 0, 0, 7],
      ]) {
        const edge = layer.createLinearGradient(x, y, sx, sy);
        edge.addColorStop(0, "#000");
        edge.addColorStop(1, "#0000");
        layer.fillStyle = edge;
        layer.fillRect(0, 0, 390, 458);
      }
    }
    staticSky = createLayer(sceneWidth * dpr, sceneHeight * dpr);
    const c = staticSky.getContext("2d");
    c.scale(dpr, dpr);
    let g = c.createLinearGradient(0, 0, 0, sceneHeight);
    g.addColorStop(0, "#0d1027");
    g.addColorStop(0.35, "#1b152b");
    g.addColorStop(0.76, "#100e1e");
    g.addColorStop(1, "#060713");
    c.fillStyle = g;
    c.fillRect(0, 0, sceneWidth, sceneHeight);
    c.globalCompositeOperation = "lighter";
    ellipseGlow(
      c,
      sceneWidth * 0.05,
      sceneHeight * 0.21,
      sceneWidth * 0.72,
      sceneHeight * 0.72,
      "#5d49a6",
      0.22,
    );
    ellipseGlow(
      c,
      sceneWidth * 0.88,
      sceneHeight * 0.48,
      sceneWidth * 0.8,
      sceneHeight * 0.68,
      "#883f57",
      0.22,
    );
    ellipseGlow(
      c,
      sceneWidth * 0.55,
      sceneHeight * 0.23,
      sceneWidth * 0.53,
      sceneHeight * 0.75,
      "#ce6736",
      0.082,
    );
    stars = [];
    floatingDust = [];
    for (let i = 0; i < Math.min(3000, (sceneWidth * sceneHeight) / 390); i++) {
      const x = random() * sceneWidth,
        y = random() * sceneHeight,
        r = (0.15 + random() ** 4 * 0.94) * Math.min(1.3, sceneUnit / 8);
      const color = random() < 0.7 ? "#ffda99" : "#e7d6ff",
        d = random();
      circle(x, y, r, color, 0.04 + 0.48 * d, c);
      if (r > 0.61 && d > 0.57) glow(x, y, 4 * r, color, 0.26, c);
    }
    for (let i = 0; i < Math.min(158, 50 + (sceneWidth * sceneHeight) / 14000); i++) {
      const x = random() * sceneWidth,
        y = random() * sceneHeight;
      if (
        Math.abs(x - sceneWidth * 0.5) < Math.min(17 * sceneUnit, sceneWidth * 0.32) &&
        y > sceneTop + 8 * sceneUnit &&
        y < sceneTop + sceneUnit * 80
      )
        continue;
      stars.push({
        x,
        y,
        phase: random() * tau,
        rate: random() * 1.3 + 0.55,
        size: (random() ** 3 * 0.53 + 0.065) * sceneUnit,
      });
    }
    // Filamentos de polvo de estrellas en los extremos del cielo.
    for (const d of [-1, 1]) {
      const offset = d < 0 ? 0.85 : 0.77;
      for (let j = 0; j < 5; j++) {
        const x = sceneWidth / 2 + d * (sceneWidth * 0.5 + 6 * sceneUnit),
          y = sceneHeight * offset;
        const rx = sceneWidth * 0.52 + j * sceneUnit,
          ry = (6 + j * 0.64) * sceneUnit;
        const rot = -d * (0.37 + j * 0.02);
        orbit(
          c,
          x,
          y,
          rx,
          ry,
          0,
          tau,
          rot,
          "#e49064",
          0.1 + j * 0.012,
          sceneUnit * (j === 1 ? 0.1 : 0.045),
        );
        for (let n = 0; n < 156; n++) {
          const w = random() * tau,
            v = Math.cos(w) * rx,
            z = Math.sin(w) * ry + (random() - 0.5) * (random() ** 2 * 3.3) * sceneUnit;
          const px = x + v * Math.cos(rot) - z * Math.sin(rot),
            py = y + v * Math.sin(rot) + z * Math.cos(rot);
          const r = (0.017 + random() ** 5 * 0.12) * sceneUnit;
          circle(px, py, r, "#ffc583", 0.1 + random() * 0.47, c);
          if (r > sceneUnit * 0.105) glow(px, py, r * 7, "#ff9048", 0.35, c);
        }
      }
    }
    for (let i = 0; i < 105; i++)
      floatingDust.push({ a: random() * tau, s: random(), x: random(), y: random(), k: random() });
    const compact = sceneWidth / sceneUnit < 79;
    const edge = Math.min(sceneWidth * 0.417, Math.max(sceneUnit * 30, sceneWidth * 0.286)),
      r = Math.min(0.238 * sceneWidth, 17.7 * sceneUnit);
    shells = [
      [-1, 0.99, compact ? 40 : 30, 1.02, 0, 0.035],
      [1, 0.98, compact ? 28 : 38, 0.95, 1, 0.22],
      [1, 0.74, compact ? 57 : 18, 0.76, 0, 1.59],
      [-1, 0.82, compact ? 14 : 52, 0.66, 1, 2.65],
      [1, 1.18, compact ? 11 : 57, 0.9, 3, 3.74],
      [-1, 1.09, compact ? 58 : 17, 0.72, 0, 4.89],
      [1, 1.04, compact ? 37 : 33, 0.7, 0, 5.74],
      [-1, 0.91, compact ? 32 : 38, 0.77, 3, 6.3],
    ].map(([d, f, y, s, p, delay], i) => ({
      ...makeShell(
        sceneWidth * 0.5 + d * edge * f,
        sceneTop + sceneUnit * y,
        r * s,
        palettes[p],
        0,
        i,
      ),
      delay,
    }));
    clouds = createLayer(sceneWidth * dpr, sceneHeight * dpr);
    const a = clouds.getContext("2d");
    a.scale(dpr, dpr);
    a.globalCompositeOperation = "lighter";
    for (let i = 0; i < 540; i++) {
      const x = (random() - 0.5) * Math.min(sceneWidth * 1.25, 102 * sceneUnit),
        y = (random() - 0.44) * (sceneUnit * 1.6 + Math.abs(x) * 0.23);
      if (Math.abs(x) < sceneUnit * 5.8) continue;
      const r = (0.015 + random() ** 4 * 0.128) * sceneUnit;
      circle(sceneWidth * 0.5 + x, sceneHeight * 0.5 + y, r, champagne, random() * 0.6, a);
      if (r > 0.1 * sceneUnit)
        glow(sceneWidth * 0.5 + x, sceneHeight * 0.5 + y, r * 7, "#ff9e52", 0.44, a);
    }
    ellipseGlow(
      a,
      sceneWidth * 0.5,
      sceneHeight * 0.5,
      35 * sceneUnit,
      4 * sceneUnit,
      "#f3a358",
      0.29,
    );
  }
  function sceneBase() {
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
    ctx.drawImage(staticSky, 0, 0, sceneWidth, sceneHeight);
    ctx.globalCompositeOperation = "lighter";
    for (const s of stars) {
      const b = 0.52 + 0.45 * Math.sin(s.phase + clockTime * s.rate);
      spark(s.x, s.y, s.size * (0.7 + 0.4 * b), b, "#ffebb6");
    }
    for (const f of floatingDust) {
      const x = f.x * sceneWidth + Math.sin(f.a + clockTime * 0.46) * 1.9 * sceneUnit,
        y = ((f.y + 1 - ((clockTime * (0.007 + 0.005 * f.s)) % 1)) % 1) * sceneHeight;
      if (Math.abs(x - sceneWidth * 0.5) < sceneUnit * 15) continue;
      const a = (0.55 + 0.45 * Math.sin(clockTime * 1.4 + f.a)) * 0.66;
      glow(x, y, (0.3 + f.k * 0.85) * sceneUnit, "#ffac57", a * 0.55);
      circle(x, y, (0.035 + 0.084 * f.k) * sceneUnit, cream, a);
    }
  }
  function fireworks(time, cover = false) {
    for (const s of shells) {
      const k = ((time - s.delay + 0.76 + 72) % 7.2) - 0.76;
      if (!cover && time < s.delay - 0.76) continue;
      burst(s, k);
    }
    interactiveShells = interactiveShells.filter((s) => clockTime - s.born < 2.55);
    for (const s of interactiveShells) burst(s, clockTime - s.born);
    ctx.globalCompositeOperation = "source-over";
    if (sceneWidth < 78 * sceneUnit) {
      ellipseGlow(
        ctx,
        sceneWidth / 2,
        sceneTop + 23 * sceneUnit,
        27 * sceneUnit,
        20 * sceneUnit,
        "#170f20",
        0.62,
      );
      ellipseGlow(
        ctx,
        sceneWidth / 2,
        sceneTop + 54 * sceneUnit,
        24 * sceneUnit,
        32 * sceneUnit,
        "#110c19",
        0.83,
      );
    }
  }
  function shoot(x, y, when = clockTime) {
    if (interactiveShells.length >= 4) interactiveShells.shift();
    interactiveShells.push(
      makeShell(
        x,
        y,
        Math.min(sceneWidth, sceneHeight) * 0.18,
        palettes[Math.floor(random() * 4)],
        when,
        0,
      ),
    );
  }
  function figure(base, scale, opacity, light) {
    if (opacity <= 0 || !photo.width) return;
    const x = sceneWidth / 2,
      y = sceneTop + base * sceneUnit,
      unit = scale * sceneUnit;
    ctx.save();
    ctx.globalCompositeOperation = "source-over";
    // Luz de escenario detrás del retrato para separar los destellos de la silueta.
    const shadow = ctx.createRadialGradient(
      x,
      y - 20 * unit,
      4 * unit,
      x,
      y - 20 * unit,
      22 * unit,
    );
    shadow.addColorStop(0, "#100d19");
    shadow.addColorStop(0.55, "#120f1eec");
    shadow.addColorStop(1, "#160f2200");
    ctx.globalAlpha = opacity;
    ctx.fillStyle = shadow;
    ctx.fillRect(x - 24 * unit, y - 44 * unit, 48 * unit, 46 * unit);
    ctx.globalCompositeOperation = "lighter";
    ellipseGlow(
      ctx,
      x,
      y - unit * 16,
      unit * 22,
      unit * 28,
      "#ff9664",
      opacity * (0.13 + light * 0.11),
    );
    ctx.globalAlpha = opacity;
    ctx.drawImage(clouds, 0, y - sceneHeight / 2, sceneWidth, sceneHeight);
    ctx.globalCompositeOperation = "screen";
    // Se utiliza directamente la imagen que acompaña a la postal. Mantener las proporciones.
    ctx.drawImage(photoLayer, x - 19.5 * unit, y - 36.5 * unit, 39 * unit, 45.8 * unit);
    ctx.globalCompositeOperation = "lighter";
    ellipseGlow(
      ctx,
      x + 10 * unit,
      y - 23 * unit,
      unit * 6,
      unit * 6,
      "#ffb340",
      (0.045 + light * 0.12) * opacity,
    );
    spark(
      x + 14.9 * unit,
      y - 20.8 * unit,
      unit * 0.77,
      (0.6 + 0.32 * Math.sin(2.4 * clockTime)) * opacity,
    );
    spark(
      x - 14.1 * unit,
      y - 10 * unit,
      unit * 1.1,
      (0.63 + 0.28 * Math.cos(1.9 * clockTime)) * opacity,
    );
    ctx.restore();
  }
  function swingEnvelope(x, y, sc, opacity) {
    if (opacity <= 0) return;
    ctx.save();
    ctx.translate(sceneWidth / 2 + x * sceneUnit, sceneTop + y * sceneUnit);
    ctx.scale(sc * sceneUnit, sc * sceneUnit);
    ctx.globalAlpha = opacity;
    ctx.strokeStyle = "#ffce84";
    ctx.lineWidth = 0.12;
    ctx.beginPath();
    ctx.moveTo(0, 0.3);
    ctx.bezierCurveTo(1.5, -0.4, 7.8, 0.6, 6.3, 1.65);
    ctx.bezierCurveTo(4.6, 2.9, 4.3, -1.1, 5.4, 0.18);
    ctx.quadraticCurveTo(6.2, 1.1, 5.3, 3.9);
    ctx.stroke();
    ctx.translate(5.3, 3.1);
    ctx.rotate(0.185 + 0.075 * Math.sin(clockTime * 1.7));
    ctx.fillStyle = "#602813";
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(-4, 0.28, 8, 5.3, 0.26);
    else ctx.rect(-4, 0.28, 8, 5.3);
    ctx.fill();
    const g = ctx.createLinearGradient(0, 0, 0, 5.3);
    g.addColorStop(0, "#fff8e3");
    g.addColorStop(1, "#edbf97");
    ctx.fillStyle = g;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(-4, 0, 8, 5.3, 0.26);
    else ctx.rect(-4, 0, 8, 5.3);
    ctx.fill();
    ctx.strokeStyle = "#c88f66";
    ctx.lineWidth = 0.075;
    ctx.beginPath();
    ctx.moveTo(-3.9, 5.13);
    ctx.lineTo(0, 2.43);
    ctx.lineTo(3.9, 5.13);
    ctx.stroke();
    ctx.fillStyle = "#ffefd3";
    ctx.beginPath();
    ctx.moveTo(-3.91, 0.1);
    ctx.lineTo(0, 3.1);
    ctx.lineTo(3.91, 0.1);
    ctx.fill();
    ctx.stroke();
    circle(0, 2.99, 0.98, "#9f5230", opacity * 0.65);
    circle(0, 2.8, 0.96, "#b32d35", opacity);
    circle(-0.05, 2.69, 0.8, "#d54938", opacity);
    ctx.fillStyle = "#ffd7aa";
    ctx.beginPath();
    ctx.moveTo(0, 3.24);
    ctx.bezierCurveTo(-1, 2.61, -0.34, 2.17, 0, 2.58);
    ctx.bezierCurveTo(0.34, 2.17, 1, 2.61, 0, 3.24);
    ctx.fill();
    ctx.restore();
  }

  // Introducción y cambio de año
  function introClock(sec) {
    const x = sceneWidth * 0.5,
      y = sceneTop + 48 * sceneUnit,
      r = 18.45 * sceneUnit;
    const part = clamp((sec - 3.3) / 10),
      n = Math.max(1, Math.ceil(cambioDeAnio - sec - 1e-6));
    const phase = sec - 3.3 - Math.floor(sec - 3.3);
    const flash = reducedMotion ? 0 : Math.exp(-phase * 5.75);
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ellipseGlow(ctx, x, y, 31 * sceneUnit, 31 * sceneUnit, "#b16346", 0.26 + 0.17 * flash);
    for (const [a, k] of [
      [0.34, 1.067],
      [0.46, 1],
      [0.14, 0.82],
    ]) {
      orbit(ctx, x, y, r * k, r * k, 0, tau, 0, champagne, a, 0.08 * sceneUnit);
    }
    for (let i = 0; i < 120; i++) {
      const w = (pi * i) / 60 - pi / 2,
        k = i % 10 === 0 ? 1.47 : i % 5 === 0 ? 0.99 : 0.44;
      const dx = Math.cos(w),
        dy = Math.sin(w);
      ctx.globalAlpha = i % 10 === 0 ? 0.92 : 0.42;
      ctx.lineWidth = (i % 5 === 0 ? 0.125 : 0.07) * sceneUnit;
      ctx.strokeStyle = champagne;
      ctx.beginPath();
      ctx.moveTo(x + dx * (r - 0.43 * sceneUnit), y + dy * (r - 0.43 * sceneUnit));
      ctx.lineTo(x + dx * (r - sceneUnit * (0.43 + k)), y + dy * (r - sceneUnit * (0.43 + k)));
      ctx.stroke();
      if (i % 10 === 0)
        spark(
          x + dx * r * 1.067,
          y + dy * r * 1.067,
          i % 30 === 0 ? 1.36 * sceneUnit : 0.64 * sceneUnit,
          0.98,
        );
    }
    orbit(ctx, x, y, r, r, 0, part * tau, -pi / 2, "#ffc36a", 0.85, 0.2 * sceneUnit);
    const a = tau * part - pi / 2;
    const X = x + r * Math.cos(a),
      Y = y + r * Math.sin(a);
    spark(X, Y, 2 * sceneUnit, 0.9, cream);
    glow(X, Y, 5.5 * sceneUnit, "#ffad51", 0.88);
    for (let i = 0; i < 100; i++) {
      const v = i / 100,
        b = a - v * 0.77,
        d = r + Math.sin(48 * i + clockTime * 2) * v * sceneUnit * 1.55;
      circle(
        x + d * Math.cos(b),
        y + d * Math.sin(b),
        sceneUnit * (1 - v) * 0.118,
        champagne,
        0.82 * (1 - v),
      );
    }
    ctx.restore();
    title(textos.escena.despedida, 21.8, 5.8, "Saludo", 1, cream, -0.1);
    title(String(n), 54.1, 17.7 + flash * 0.45, "Anio", 1, goldPaint(40, 54), -0.46);
    title(textos.escena.pedirDeseo, 78.5, 5.25, "Saludo", 1, cream, -0.08);
    rule(85, 0.75);
  }
  function sampleYears() {
    // Leer las siluetas tipográficas de los dos años y emparejar sus partículas.
    const a = createLayer(480, 182),
      p = a.getContext("2d", { willReadFrequently: true });
    function read(text) {
      p.clearRect(0, 0, a.width, a.height);
      paintText(p, text, 240, 147, "Anio", 171, "#ffffff", 1, -5);
      const data = p.getImageData(0, 0, 480, 182).data,
        res = [];
      for (let x = 0; x < 480; x += 2)
        for (let y = 0; y < 182; y += 2)
          if (data[(480 * y + x) * 4 + 3] > 128) res.push([(x - 240) / 10, (y - 147) / 10]);
      if (!res.length) res.push([0, 0]);
      return res;
    }
    const old = read(anioAnterior),
      next = read(anioNuevo);
    const count = reducedMotion ? 360 : sceneWidth < 600 ? 1080 : 1780;
    yearParticles = Array.from({ length: count }, (_, i) => ({
      a: old[Math.floor((i / count) * old.length)],
      b: next[Math.floor((i / count) * next.length)],
      h: random() * tau,
      k: random(),
      size: random() * 0.122 + 0.05,
    }));
  }
  function magic(delta, base, sc) {
    const k = smooth(-0.34, 1.12, delta),
      spin = Math.sin(k * pi);
    const a = smooth(-0.4, -0.1, delta) * (1 - smooth(0.97, 1.81, delta));
    if (a <= 0 || reducedMotion) return;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (const p of yearParticles) {
      const q = p.h + k * 3.1,
        d = spin * (0.36 + 9 * p.k * p.k);
      const x = sceneWidth * 0.5 + sceneUnit * (lerp(p.a[0], p.b[0], k) * sc + Math.cos(q) * d);
      const y =
        sceneTop +
        sceneUnit * (base + lerp(p.a[1], p.b[1], k) * sc + Math.sin(q) * d - 1.35 * spin);
      circle(
        x,
        y,
        sceneUnit * p.size,
        p.k > 0.6 ? cream : champagne,
        a * (0.54 + 0.39 * Math.cos(p.h * 3.4 + clockTime * 4)),
      );
      if (p.k > 0.76) glow(x, y, sceneUnit * p.size * 4, "#ffc462", 0.49 * a);
    }
    ctx.restore();
  }
  function year(y, sc, opacity, word = anioNuevo) {
    title(word, y, 17.1 * sc, "Anio", opacity, goldPaint(y - 13 * sc, y), -0.5 * sc);
  }
  function evening(delta, cover, wished) {
    const on = cover ? 1 : smooth(0.48, 1.95, delta);
    const base = cover ? 65.7 : 74.6;
    const size = cover ? 0.878 : 1;
    let opacity = 1 - smooth(0, 0.55, wished);
    const progress = cover ? 1 : smooth(0.26, 1.89, delta);
    const line = cover ? 29.1 : lerp(54.3, 33.55, progress);
    const sc = cover ? 0.846 : lerp(1.07, 0.97, progress);
    const v = cover ? 1 : 1 - smooth(-0.32, 0.035, delta);
    if (!cover && delta < 0.1) year(line, sc, v * smooth(-0.36, -0.22, delta), anioAnterior);
    if (!cover) magic(delta, line, sc);
    year(line, sc, opacity * (cover ? 1 : smooth(0.33, 1.29, delta)));
    const e = on * opacity;
    rule(cover ? 6.1 : 7.75, e);
    title(
      cover ? textos.escena.portada : textos.escena.celebracion,
      cover ? 15.8 : 17.35,
      cover ? 7.05 : 6.82,
      "Saludo",
      e,
      cream,
      -0.2,
    );
    if (e > 0) {
      spark(
        sceneWidth / 2 - 15.49 * sceneUnit * sc,
        sceneTop + (line - 4.2) * sceneUnit,
        sceneUnit * 1.43,
        e * (0.65 + 0.32 * Math.sin(2 * clockTime)),
      );
      spark(
        sceneWidth / 2 + 17 * sceneUnit * sc,
        sceneTop + (line - 10) * sceneUnit,
        sceneUnit * 1.61,
        e * (0.69 + 0.29 * Math.cos(2 * clockTime)),
      );
    }
    const f = cover ? 1 : smooth(0.85, 2.36, delta),
      shrink = smooth(0, 0.88, wished);
    const y = base + 3.6 * (1 - f) + shrink * 2.8;
    const scale = size * (0.89 + 0.11 * f) * (1 - shrink * 0.09);
    figure(y, scale, f, 0.4 + 0.34 * Math.sin(4.34 * clockTime) + 0.26 * Math.sin(5.2 * clockTime));
    if (!cover) swingEnvelope(3, y - 12.76, 0.98, opacity * smooth(1.63, 2.58, delta));
  }

  // Corazón de estrellas
  function heartPoint(a, s = 1) {
    return [
      sceneWidth * 0.5 + 12 * sceneUnit * Math.sin(a) ** 3 * s,
      sceneTop +
        sceneUnit *
          (19.75 -
            (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) *
              0.69 *
              s),
    ];
  }
  function wish(age) {
    if (age < 0) return;
    const progress = clamp((age - 0.92) / 1.26);
    if (age < 1.35) {
      for (let m = 0; m < 36; m++) {
        const k = clamp((age - m * 0.009) / 0.92);
        if (!k || k === 1) continue;
        const a = 1 - (1 - k) ** 2;
        const x = sceneWidth * 0.5 + sceneUnit * (9 * (1 - a) + 8 * Math.sin(pi * a));
        const y = sceneTop + sceneUnit * (50.5 - 34.2 * a);
        glow(x, y, 1.45 * sceneUnit * (1 - m / 40), "#ffb553", 0.58 * (1 - m / 36));
        circle(x, y, sceneUnit * 0.28 * (1 - m / 36), "#ffeead", 1 - m / 36);
        if (!m) spark(x, y, 2.5 * sceneUnit, 1, "#fff7e3");
      }
    }
    if (!progress) return;
    const pulse = 1 + 0.017 * Math.sin((age - 2.18) * 2.5) * clamp(age - 2.18);
    glow(sceneWidth * 0.5, sceneTop + sceneUnit * 19, 20 * sceneUnit, "#e87e52", progress * 0.14);
    for (const sign of [-1, 1]) {
      ctx.beginPath();
      for (let i = 0; i <= 115; i++) {
        const [x, y] = heartPoint((pi * progress * sign * i) / 115, pulse);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.lineWidth = 1;
      ctx.globalAlpha = 0.66;
      ctx.strokeStyle = "#ffc176";
      ctx.stroke();
      for (let i = 0; i < 255 * progress; i++) {
        const a = (pi * i) / 255;
        const [x, y] = heartPoint(a * sign, pulse);
        const intensity = 0.64 + 0.36 * Math.sin(i * 236.2 + age * 3.1);
        const w = (i % 3 === 0 ? 1 : 0.18) * sceneUnit;
        const xx = x + w * Math.sin(154 * i + sign),
          yy = y + w * Math.cos(i * 82 - 1);
        circle(xx, yy, 1.12 * intensity + 0.28, "#ffde96", 0.94 * intensity);
        if (i % 2) glow(xx, yy, sceneUnit * 0.83, "#ffac56", 0.68 * intensity);
        if (i % 38 === 7) spark(x, y, 1.2 * sceneUnit * intensity + 0.7, 0.95, "#fff5c9");
      }
      if (progress < 1) spark(...heartPoint(pi * progress * sign), 2 * sceneUnit, 1, "#fff2d3");
    }
    if (progress >= 1) {
      spark(sceneWidth * 0.5, sceneTop + sceneUnit * 31.46, 1.2 * sceneUnit, 0.96);
      glow(
        sceneWidth * 0.5,
        sceneTop + sceneUnit * 31.46,
        7.3 * sceneUnit,
        "#ffaa58",
        0.77 * Math.exp(-3 * (age - 2.18)),
      );
    }
  }

  // Tamaño y renderizado de la escena
  function resize(width, height, pixels, unit, reduced = false) {
    sceneWidth = width;
    sceneHeight = height;
    dpr = pixels;
    sceneUnit = unit;
    reducedMotion = reduced;
    canvas.width = Math.round(sceneWidth * dpr);
    canvas.height = Math.round(sceneHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    sceneTop = (sceneHeight - sceneUnit * 100) / 2;
    random = generator(27985942);
    interactiveShells = [];
    background();
    sampleYears();
  }
  function paint(state, time, clock, age = -1) {
    clockTime = reducedMotion ? 0 : clock;
    const cover = state === "wait",
      intro = state === "intro",
      delta = time - cambioDeAnio;
    sceneBase();
    if (intro && delta < -0.36) {
      ctx.globalCompositeOperation = "source-over";
      if (time < 3.3) {
        const v = reducedMotion ? 1 : smooth(0.05, 0.94, time) * (1 - smooth(2.7, 3.3, time));
        if (!reducedMotion) {
          ctx.globalAlpha = 0.98 * (1 - smooth(0, 1.3, time));
          ctx.fillStyle = "#03040a";
          ctx.fillRect(0, 0, sceneWidth, sceneHeight);
        }
        rule(29, v);
        title(textos.escena.sorpresa, 43, 5.48, "Saludo", v, cream, -0.15);
        title(textos.escena.antesDeMedianoche, 52, 5.24, "Saludo", v, cream, -0.13);
        year(72, 0.63, 0.84 * v, anioAnterior);
      } else introClock(time);
      if (time > 12.7 && !reducedMotion) {
        ctx.globalCompositeOperation = "lighter";
        glow(
          sceneWidth * 0.5,
          sceneTop + 48 * sceneUnit,
          29 * sceneUnit,
          "#ffb65a",
          0.46 * smooth(12.7, 12.97, time),
        );
      }
      return;
    }
    const phase = cover ? (reducedMotion ? 0.94 : clockTime + 1.12) : reducedMotion ? 0.98 : delta;
    fireworks(phase, cover);
    if (intro && !reducedMotion) {
      ctx.globalCompositeOperation = "lighter";
      glow(
        sceneWidth * 0.5,
        sceneTop + 48 * sceneUnit,
        33 * sceneUnit,
        "#ffc57a",
        0.49 * Math.exp(-Math.abs(delta) * 3.45),
      );
      ctx.globalCompositeOperation = "source-over";
    }
    evening(delta, cover, age);
    if (age >= 0) {
      ctx.globalCompositeOperation = "lighter";
      wish(age);
      ctx.globalCompositeOperation = "source-over";
      title(
        textos.anuncios.deseoCumplido,
        38.2,
        5.08,
        "Saludo",
        smooth(2.1, 2.8, age),
        cream,
        -0.12,
      );
    }
    ctx.globalAlpha = 1;
  }
  return { resize, paint, shoot };
}

export function animateLetter(paper, wishButton, origin) {
  if (!paper.animate) return;

  const destination = paper.getBoundingClientRect();
  const x = origin.left + origin.width * 0.5 - destination.left - destination.width * 0.5;
  const y = origin.top + origin.height * 0.55 - destination.top - destination.height * 0.5;

  const opening = paper.animate(
    [
      { transform: `translate(${x}px,${y}px) rotate(12deg) scale(.13)`, opacity: 0.2 },
      { transform: "translate(0,0) rotate(-1deg) scale(1.012)", opacity: 1, offset: 0.78 },
      { transform: "none", opacity: 1 },
    ],
    { duration: 760, easing: "cubic-bezier(.22,.72,.2,1)", fill: "both" },
  );
  wishButton.animate(
    [
      { opacity: 0, transform: "translateY(10px)" },
      { opacity: 1, transform: "translateY(0)" },
    ],
    { delay: 470, duration: 420, fill: "backwards" },
  );
  return opening;
}
