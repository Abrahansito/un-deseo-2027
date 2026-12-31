import { configuracion, textos } from "./config.js";

const pi = Math.PI,
  tau = pi * 2;
const clamp = (x) => Math.max(0, Math.min(1, x)),
  lerp = (a, b, n) => a + (b - a) * n;
function smooth(a, b, value) {
  const n = clamp((value - a) / (b - a));
  return n * n * (3 - 2 * n);
}

// Evalúa cubic-bezier(0.22, 1, 0.36, 1) para el Canvas y los controles.
export function coverProgress(age, [start, end]) {
  const progress = clamp((age - start) / (end - start));
  if (progress === 0 || progress === 1) return progress;

  let lower = 0;
  let upper = 1;
  for (let index = 0; index < 12; index++) {
    const t = (lower + upper) / 2;
    const remaining = 1 - t;
    const x = 0.66 * remaining ** 2 * t + 1.08 * remaining * t ** 2 + t ** 3;
    if (x < progress) lower = t;
    else upper = t;
  }
  return 1 - (1 - (lower + upper) / 2) ** 3;
}

const {
  anioAnterior,
  anioNuevo,
  portada,
  intro: { inicioCuenta, cambioDeAnio },
} = configuracion;
const cream = "#fff1db",
  champagne = "#ffd090";

// Las distancias de la escena se expresan en centésimas del alto útil.
export function createCelebrationScene(canvas, photo, hasTypeface) {
  const ctx = canvas.getContext("2d", { alpha: false });
  if (!ctx) throw new Error("No se pudo iniciar el Canvas.");

  const canvasStyle = getComputedStyle(canvas);
  const skyStops = [
    [0, "--cielo-alto", "#0d1027"],
    [0.35, "--cielo-medio", "#1b152b"],
    [0.76, "--cielo-bajo", "#100e1e"],
    [1, "--cielo-fondo", "#060713"],
  ].map(([position, property, fallback]) => [
    position,
    canvasStyle.getPropertyValue(property).trim() || fallback,
  ]);

  const coverTypefaces = {};
  let celebrationTypefaces = {};
  let previousState;
  let sceneWidth,
    sceneHeight,
    sceneUnit,
    sceneTop,
    clockTime,
    baseSky,
    staticSky,
    distantSky,
    photoLayer,
    portraitOpacity = 0,
    clouds,
    stars = [],
    shells = [],
    interactiveShells = [],
    random,
    sampledFont,
    sampledDensity,
    yearParticles = [],
    floatingDust = [],
    reducedMotion = false,
    density = 1,
    frameDensity = 1,
    cameraX = 0,
    cameraY = 0,
    pointer,
    previousClock,
    firelight = 0,
    bouquetHover = false,
    bouquetPress = -Infinity,
    envelopeOrigin,
    clickedShells = 0;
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
  function makeShell(x, y, radius, palette, born, pattern) {
    const rays = [];
    const amount = Math.round((pattern === "heart" ? 118 : 132) * density);
    const cascade = pattern === "cascade";
    for (let i = 0; i < amount; i++) {
      const angle = (tau * (i + random() * 0.8)) / amount;
      const size = (0.42 + 0.58 * Math.sqrt(1 - random() ** 2)) * (0.74 + random() * 0.28);
      let dx = Math.cos(angle) * size;
      let dy = Math.sin(angle) * size;
      if (pattern === "heart") {
        const spread = 0.83 + random() * 0.18;
        dx = Math.sin(angle) ** 3 * spread;
        dy = -heartCurve(angle) * 0.063 * spread + 0.14;
      } else if (cascade) {
        dy = dy * 0.45 - 0.28;
      }
      rays.push({
        x: dx,
        y: dy,
        life: (cascade ? 1.93 : 1.32) + random() * 1.3,
        width: random() ** 2 * 1.37 + 0.46,
        color: palette[Math.floor(random() * palette.length)],
        jitter: random() * tau,
        tail: (cascade ? 0.53 : 0.21) + random() * 0.42,
      });
    }
    return {
      x,
      y,
      radius,
      born,
      rays,
      palette,
      gravity: (cascade ? 0.16 : pattern === "heart" ? 0.048 : 0.078) * radius,
      duration: cascade ? 3.24 : 2.63,
    };
  }
  function burst(shell, age, intensity) {
    const { x, y, radius, rays, palette, gravity, duration } = shell;
    if (age > duration || age < -0.76 || intensity <= 0) return;
    if (age < 0) {
      const distance = -age / 0.76;
      for (let i = 0; i < 16; i++) {
        const along = distance + 0.016 * i;
        if (along > 1) break;
        const px = x - 0.17 * radius * along;
        const py = y + radius * (along + along * along) * 0.96;
        const strength = intensity * (1 - i / 16);
        glow(px, py, 3.4, palette[2], 0.64 * strength);
        circle(px, py, 0.9, palette[3], strength);
        if (!i) glow(px, py, 11, palette[1], 0.8 * strength);
      }
      return;
    }
    const flash = Math.exp(-age * 1.9) * intensity;
    firelight = Math.min(1, firelight + flash * 0.63);
    glow(x, y, radius * 1.42, palette[1], 0.24 * flash);
    glow(x, y, radius * 0.3, palette[0], 0.83 * intensity * Math.exp(-age * 7));
    ellipseGlow(
      ctx,
      x,
      sceneTop + sceneUnit * 88,
      radius * 1.36,
      3.6 * sceneUnit,
      palette[1],
      0.11 * flash,
    );
    ellipseGlow(ctx, x, y + radius * 0.52, radius * 2.1, radius * 2.2, palette[1], 0.055 * flash);
    const speed = 1 - Math.exp(-age * 2.29);
    const drop = gravity * age * age;
    const width = Math.min(1.5, radius / 96);
    const count = Math.max(1, Math.floor(rays.length * frameDensity));
    const segments = density * frameDensity < 0.78 ? 3 : 4;
    ctx.lineCap = "round";
    for (let index = 0; index < count; index++) {
      const ray = rays[Math.floor((index * rays.length) / count)];
      if (age > ray.life) continue;
      const bright = clamp((ray.life - age) * 1.42);
      const flicker = age > 0.64 ? 0.42 + 0.58 * Math.sin(ray.jitter + age * 16) ** 2 : 1;
      const opacity = intensity * bright * flicker;
      const px = x + ray.x * radius * speed;
      const py = y + ray.y * radius * speed + drop;
      const duration = ray.tail * clamp(age * 3) * (0.78 + 0.22 * speed);
      let lastX = px;
      let lastY = py;
      for (let i = 1; i <= segments; i++) {
        const past = Math.max(0, age - (duration * i) / segments);
        const distance = radius * (1 - Math.exp(-past * 2.29));
        const tailX = x + ray.x * distance;
        const tailY = y + ray.y * distance + gravity * past ** 2;
        ctx.globalAlpha = opacity * (0.91 - (0.69 * i) / segments);
        ctx.strokeStyle = ray.color;
        ctx.lineWidth = (1.02 - (0.64 * i) / segments) * ray.width * width;
        ctx.beginPath();
        ctx.moveTo(lastX, lastY);
        ctx.lineTo(tailX, tailY);
        ctx.stroke();
        lastX = tailX;
        lastY = tailY;
      }
      if (ray.width > 1) glow(px, py, ray.width * width * 5.2, ray.color, 0.57 * opacity);
      circle(px, py, width * ray.width * 0.88, ray.color, opacity);
    }
  }

  function heartCurve(angle) {
    return (
      13 * Math.cos(angle) - 5 * Math.cos(2 * angle) - 2 * Math.cos(3 * angle) - Math.cos(4 * angle)
    );
  }
  function paintText(c, str, x, y, font, size, ink, opacity = 1, tracking = 0, maxWidth) {
    if (opacity <= 0 || !str) return;
    c.save();
    c.globalAlpha = clamp(opacity);
    c.fillStyle = ink;
    c.font = `normal ${size}px ${font}, serif`;
    c.textAlign = "center";
    c.textBaseline = "alphabetic";
    if (tracking && "letterSpacing" in c) c.letterSpacing = tracking + "px";
    if (maxWidth !== undefined) {
      const width = c.measureText(str).width;
      if (width > maxWidth) c.font = `normal ${(size * maxWidth) / width}px ${font}, serif`;
    }
    c.fillText(str, x, y);
    c.restore();
  }
  function sceneTypeface(family) {
    const choices = previousState === "wait" ? coverTypefaces : celebrationTypefaces;
    return (choices[family] ??= hasTypeface(family) ? family : "Georgia");
  }
  function title(
    str,
    y,
    size,
    font = "Saludo",
    alpha = 1,
    color = cream,
    tracking = -0.095,
    maxWidth,
  ) {
    if (alpha <= 0) return;
    paintText(
      ctx,
      str,
      sceneWidth / 2,
      sceneTop + y * sceneUnit,
      sceneTypeface(font),
      size * sceneUnit,
      color,
      alpha,
      tracking * sceneUnit,
      maxWidth,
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
  function preparePortrait() {
    if (photoLayer || !photo.naturalWidth) return false;
    const portrait = createLayer(390, 458);
    const layer = portrait.getContext("2d");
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
    photoLayer = portrait;
    return true;
  }

  function nightGradient(context) {
    const gradient = context.createLinearGradient(0, 0, 0, sceneHeight);
    for (const [position, color] of skyStops) gradient.addColorStop(position, color);
    return gradient;
  }

  function background() {
    baseSky = nightGradient(ctx);
    staticSky = createLayer(sceneWidth, sceneHeight);
    const c = staticSky.getContext("2d");
    c.fillStyle = nightGradient(c);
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
    distantSky = createLayer(sceneWidth, sceneHeight);
    const distance = distantSky.getContext("2d");
    for (let i = 0; i < Math.min(2550 * density, (sceneWidth * sceneHeight) / 300); i++) {
      const x = random() * sceneWidth,
        y = random() * sceneHeight,
        r = (0.15 + random() ** 4 * 0.94) * Math.min(1.3, sceneUnit / 8);
      const color = random() < 0.7 ? "#ffda99" : "#e7d6ff",
        d = random();
      circle(x, y, r, color, 0.09 + 0.59 * d, distance);
      if (r > 0.61 && d > 0.57) glow(x, y, 4 * r, color, 0.28, distance);
    }
    for (let i = 0; i < Math.min(144 * density, 62 + (sceneWidth * sceneHeight) / 13000); i++) {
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
        ignition: random() * 1.72,
      });
    }
    // Filamentos de polvo de estrellas en los extremos del cielo.
    for (const d of [-1, 1]) {
      const offset = d < 0 ? 0.85 : 0.77;
      for (let j = 0; j < 4; j++) {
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
        for (let n = 0; n < 140 * density; n++) {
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
    for (let i = 0; i < 106 * density; i++)
      floatingDust.push({ a: random() * tau, s: random(), x: random(), y: random(), k: random() });
    const compact = sceneWidth / sceneUnit < 79;
    const edge = Math.min(sceneWidth * 0.417, Math.max(sceneUnit * 30, sceneWidth * 0.286)),
      r = Math.min(0.238 * sceneWidth, 17.7 * sceneUnit);
    shells = [
      [-1, 0.99, compact ? 41 : 34, 1.02, 0, 0.035, "round"],
      [1, 0.98, compact ? 29 : 41, 1.08, 1, 0.28, "heart"],
      [1, 0.76, compact ? 57 : 23, 0.94, 0, 2.13, "cascade"],
      [-1, 0.89, compact ? 17 : 52, 0.72, 1, 3.22, "round"],
      [1, 1.06, compact ? 17 : 56, 0.87, 3, 4.38, "round"],
      [-1, 1.09, compact ? 57 : 21, 0.86, 0, 5.34, "cascade"],
      [1, 1.04, compact ? 38 : 35, 0.76, 0, 6.36, "round"],
      [-1, 0.91, compact ? 31 : 43, 0.75, 1, 7.21, "heart"],
    ].map(([d, f, y, s, p, delay, pattern]) => ({
      ...makeShell(
        sceneWidth * 0.5 + d * edge * f,
        sceneTop + sceneUnit * y,
        r * s,
        palettes[p],
        0,
        pattern,
      ),
      delay,
    }));
    clouds = createLayer(Math.min(sceneWidth, 108 * sceneUnit), 26 * sceneUnit);
    const a = clouds.getContext("2d");
    a.globalCompositeOperation = "lighter";
    for (let i = 0; i < 380 * density; i++) {
      const x = (random() - 0.5) * clouds.width,
        y = (random() - 0.44) * (sceneUnit * 1.6 + Math.abs(x) * 0.23);
      if (Math.abs(x) < sceneUnit * 5.8) continue;
      const r = (0.015 + random() ** 4 * 0.128) * sceneUnit;
      circle(clouds.width / 2 + x, clouds.height / 2 + y, r, champagne, random() * 0.6, a);
      if (r > 0.1 * sceneUnit)
        glow(clouds.width / 2 + x, clouds.height / 2 + y, r * 7, "#ff9e52", 0.44, a);
    }
    ellipseGlow(
      a,
      clouds.width / 2,
      clouds.height / 2,
      35 * sceneUnit,
      4 * sceneUnit,
      "#f3a358",
      0.29,
    );
  }
  function followCamera() {
    if (reducedMotion) {
      cameraX = 0;
      cameraY = 0;
      return;
    }
    const elapsed = Math.min(0.22, Math.max(0, clockTime - (previousClock ?? clockTime - 0.03)));
    const ease = 1 - Math.exp(-elapsed * 5.6);
    const targetX = pointer?.x ?? Math.sin(clockTime * 0.29) * 0.43;
    const targetY = pointer?.y ?? Math.cos(clockTime * 0.23) * 0.31;
    cameraX = lerp(cameraX, targetX, ease);
    cameraY = lerp(cameraY, targetY, ease);
    previousClock = clockTime;
  }

  function meteor(strength) {
    if (reducedMotion) return;
    const cycle = Math.floor((clockTime + 11) / 19.7);
    const age = (clockTime + 11) % 19.7;
    if (age > 0.95) return;
    const side = cycle % 2 === 0 ? -1 : 1;
    const x = sceneWidth * (side < 0 ? 0.035 : 0.965) - side * sceneWidth * 0.23 * age;
    const y = sceneHeight * 0.15 + age * sceneHeight * 0.15;
    const alpha = strength * smooth(0, 0.13, age) * (1 - smooth(0.53, 0.95, age));
    const length = Math.min(sceneWidth * 0.23, sceneUnit * 12) * smooth(0, 0.29, age);
    if (!length || alpha <= 0) return;
    const trail = ctx.createLinearGradient(x + side * length, y - length * 0.43, x, y);
    trail.addColorStop(0, "#ffbb7000");
    trail.addColorStop(0.76, "#ffd8a17d");
    trail.addColorStop(1, "#fff3d8");
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = trail;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x + side * length, y - length * 0.43);
    ctx.lineTo(x, y);
    ctx.stroke();
    spark(x, y, sceneUnit * 0.62, alpha, "#fff5d7");
  }

  function sceneBase(coverAge) {
    followCamera();
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
    const skyOpacity = coverProgress(coverAge, portada.cielo);
    if (skyOpacity < 1) {
      ctx.fillStyle = baseSky;
      ctx.fillRect(0, 0, sceneWidth, sceneHeight);
    }
    if (skyOpacity === 0) return;
    ctx.globalAlpha = skyOpacity;
    ctx.drawImage(staticSky, 0, 0, sceneWidth, sceneHeight);
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = skyOpacity * (0.32 + 0.68 * smooth(0.12, 1.83, coverAge));
    ctx.drawImage(distantSky, cameraX * 2.5, cameraY * 2, sceneWidth, sceneHeight);
    const middle = sceneUnit * 0.85;
    const near = sceneUnit * 1.65;
    const starCount = Math.ceil(stars.length * frameDensity);
    for (let i = 0; i < starCount; i++) {
      const s = stars[i];
      const b = 0.52 + 0.45 * Math.sin(s.phase + clockTime * s.rate);
      const ignition = 0.13 + 0.87 * smooth(s.ignition, s.ignition + 0.66, coverAge);
      spark(
        s.x + cameraX * middle,
        s.y + cameraY * middle,
        s.size * (0.7 + 0.4 * b),
        skyOpacity * b * ignition,
        "#ffebb6",
      );
    }
    const dustCount = Math.ceil(floatingDust.length * frameDensity);
    for (let i = 0; i < dustCount; i++) {
      const f = floatingDust[i];
      const x =
        f.x * sceneWidth + Math.sin(f.a + clockTime * 0.46) * 1.45 * sceneUnit + cameraX * near;
      const y =
        ((f.y + 1 - ((clockTime * (0.007 + 0.005 * f.s)) % 1)) % 1) * sceneHeight + cameraY * near;
      if (Math.abs(x - sceneWidth * 0.5) < sceneUnit * 15) continue;
      const a =
        (0.55 + 0.45 * Math.sin(clockTime * 1.4 + f.a)) * 0.69 * smooth(0.45, 2.6, coverAge);
      glow(x, y, (0.3 + f.k * 0.85) * sceneUnit, "#ffac57", a * 0.55);
      circle(x, y, (0.042 + 0.1 * f.k) * sceneUnit, cream, a * 0.88);
    }
    meteor(smooth(0.7, 2.45, coverAge));
  }
  function fireworks(time, cover, intensity) {
    firelight = 0;
    if (intensity <= 0) {
      ctx.globalCompositeOperation = "source-over";
      return;
    }
    const period = 8.5;
    for (const s of shells) {
      const k = ((time - s.delay + 0.76 + period) % period) - 0.76;
      if (!cover && time < s.delay - 0.76) continue;
      burst(s, k, intensity);
    }
    interactiveShells = interactiveShells.filter((s) => clockTime - s.born < s.duration);
    for (const s of interactiveShells) {
      const distance = Math.abs(s.x - sceneWidth / 2) / sceneUnit;
      burst(s, clockTime - s.born, intensity * (0.64 + 0.36 * smooth(11, 24, distance)));
    }
    ctx.globalCompositeOperation = "source-over";
    const compact = sceneWidth < 78 * sceneUnit;
    const shading = cover ? clamp(intensity / 0.78) : 1;
    ellipseGlow(
      ctx,
      sceneWidth / 2,
      sceneTop + 21 * sceneUnit,
      31 * sceneUnit,
      25 * sceneUnit,
      "#140f22",
      shading * (compact ? 0.63 : 0.39),
    );
    ellipseGlow(
      ctx,
      sceneWidth / 2,
      sceneTop + 65 * sceneUnit,
      29 * sceneUnit,
      32 * sceneUnit,
      "#110c19",
      shading * (compact ? 0.64 : 0.35),
    );
  }
  function shoot(x, y, when = clockTime) {
    if (interactiveShells.length >= 4) interactiveShells.shift();
    const patterns = ["round", "cascade", "round", "heart", "round"];
    const pattern = patterns[clickedShells++ % patterns.length];
    interactiveShells.push(
      makeShell(
        x,
        y,
        Math.min(sceneWidth, sceneHeight) * 0.18,
        pattern === "cascade"
          ? gold
          : pattern === "heart"
            ? rose
            : palettes[Math.floor(random() * palettes.length)],
        when,
        pattern,
      ),
    );
  }
  function figure(base, scale, opacity, light) {
    opacity *= portraitOpacity;
    if (opacity <= 0 || !photoLayer) return;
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
      opacity * (0.16 + light * 0.095 + firelight * 0.19),
    );
    ellipseGlow(
      ctx,
      x,
      y + 0.7 * unit,
      unit * 21,
      unit * 3.4,
      "#ffc680",
      opacity * (0.11 + firelight * 0.12),
    );
    ctx.globalAlpha = opacity * 0.85;
    ctx.drawImage(clouds, x - clouds.width / 2, y - clouds.height / 2);
    ctx.globalCompositeOperation = "screen";
    // Se utiliza directamente la imagen que acompaña a la postal. Mantener las proporciones.
    ctx.globalAlpha = opacity;
    ctx.drawImage(photoLayer, x - 19.5 * unit, y - 36.5 * unit, 39 * unit, 45.8 * unit);
    ctx.globalCompositeOperation = "lighter";
    const flowersX = x + 9 * unit;
    const flowersY = y - 22 * unit;
    const pressAge = clockTime - bouquetPress;
    const reaction =
      (bouquetHover ? 0.39 + 0.1 * Math.sin(clockTime * 2.7) : 0) +
      0.62 * Math.exp(-Math.max(0, pressAge) * 2.65);
    ellipseGlow(
      ctx,
      flowersX,
      flowersY,
      unit * 8.5,
      unit * 6.8,
      "#ffb340",
      (0.075 + light * 0.1 + firelight * 0.14 + reaction * 0.43) * opacity,
    );
    for (const [dx, dy, phase] of [
      [-2.3, -0.6, 0],
      [1.1, -2.8, 2.1],
      [4.4, 0.35, 4.7],
    ]) {
      const blink = Math.max(0, Math.sin(clockTime * 1.9 + phase)) ** 6;
      spark(
        flowersX + dx * unit,
        flowersY + dy * unit,
        unit * (0.38 + reaction * 0.32),
        opacity * (0.41 * blink + reaction * 0.55),
        "#fff0bc",
      );
    }
    if (!reducedMotion) petals(flowersX, flowersY, unit, opacity, pressAge);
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

  function petals(x, y, unit, opacity, pressAge) {
    const colors = ["#ffd9a0", "#eebfea", "#ffbc9c", "#ffce8b"];
    for (let i = 0; i < colors.length; i++) {
      const ambientAge = (clockTime + 1.76 - i * 0.29 + 7.35) % 7.35;
      const age = pressAge < 1.88 ? pressAge - i * 0.08 : ambientAge;
      if (age < 0 || age > 1.78) continue;
      const dx = (i - 1.46) * 2.9 * age + 2.1 * Math.sin(age * 2.2 + i);
      const dy = -1.5 * age + age * age * 4.2;
      const alpha = smooth(0, 0.16, age) * (1 - smooth(1.02, 1.78, age)) * opacity;
      const px = x + dx * unit;
      const py = y + dy * unit;
      ctx.globalAlpha = alpha * 0.68;
      ctx.fillStyle = colors[i];
      ctx.beginPath();
      ctx.ellipse(
        px,
        py,
        (0.25 + 0.06 * i) * unit,
        (0.13 + 0.05 * Math.sin(age * 5 + i)) * unit,
        age * 3.3 + i,
        0,
        tau,
      );
      ctx.fill();
      glow(px, py, unit * 0.78, colors[i], alpha * 0.17);
    }
  }

  function swingEnvelope(anchorX, anchorY, unit, opacity) {
    if (opacity <= 0) return;
    const lean = 0.36 * Math.sin(clockTime * 1.54) + 0.06 * Math.sin(clockTime * 3.08);
    const x = anchorX + Math.sin(lean) * unit * 4.75;
    const y = anchorY + Math.cos(lean) * unit * 4.05;
    const angle = 0.13 - lean * 0.7;
    envelopeOrigin = { x: x - Math.sin(angle) * unit * 2.6, y: y + Math.cos(angle) * unit * 2.6 };
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.strokeStyle = "#ffce84";
    ctx.lineWidth = unit * 0.1;
    ctx.beginPath();
    ctx.moveTo(anchorX - unit * 1.35, anchorY - unit * 0.4);
    ctx.bezierCurveTo(anchorX + unit * 1.7, anchorY - unit, x - unit * 0.95, y - unit * 1.7, x, y);
    ctx.stroke();
    ctx.translate(x, y);
    ctx.scale(unit, unit);
    ctx.rotate(angle);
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
    const part = clamp((sec - inicioCuenta) / (cambioDeAnio - inicioCuenta)),
      n = Math.max(1, Math.ceil(cambioDeAnio - sec - 1e-6));
    const phase = sec - inicioCuenta - Math.floor(sec - inicioCuenta);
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
    const font = sceneTypeface("Anio");
    if (font === sampledFont && density === sampledDensity) return;
    sampledFont = font;
    sampledDensity = density;
    // Leer las siluetas tipográficas de los dos años y emparejar sus partículas.
    const a = createLayer(480, 182),
      p = a.getContext("2d", { willReadFrequently: true });
    function read(text) {
      p.clearRect(0, 0, a.width, a.height);
      paintText(p, text, 240, 147, font, 171, "#ffffff", 1, -5);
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
    const count = Math.round(1700 * density);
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
    sampleYears();
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const count = Math.ceil(yearParticles.length * frameDensity);
    for (let index = 0; index < count; index++) {
      const p = yearParticles[Math.floor((index * yearParticles.length) / count)];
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
    if (opacity <= 0) return;
    title(word, y, 17.1 * sc, "Anio", opacity, goldPaint(y - 13 * sc, y), -0.5 * sc);
  }

  function assembleYear(age, line, scale) {
    const [start, end] = portada.cifras;
    const light =
      coverProgress(age, [start, start + 0.23]) * (1 - coverProgress(age, [end - 0.14, end]));
    if (light <= 0 || reducedMotion) return;
    sampleYears();
    const assembly = clamp((age - start) / (end - start));
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const count = Math.ceil(yearParticles.length * frameDensity);
    for (let index = 0; index < count; index++) {
      const p = yearParticles[Math.floor((index * yearParticles.length) / count)];
      const arrival = smooth(p.k * 0.2, 0.78 + p.k * 0.19, assembly);
      const distance = (1 - arrival) * (11 + p.k * 35);
      const angle = p.h + (1 - arrival) * 1.7;
      const x = sceneWidth / 2 + sceneUnit * (p.b[0] * scale + Math.cos(angle) * distance);
      const y = sceneTop + sceneUnit * (line + p.b[1] * scale + Math.sin(angle) * distance * 0.56);
      const alpha = light * (0.43 + 0.54 * p.k);
      circle(x, y, sceneUnit * p.size * 1.12, p.k > 0.7 ? cream : champagne, alpha);
      if (index % 15 === 0) glow(x, y, sceneUnit * p.size * 5.8, "#ffc462", alpha * 0.56);
    }
    ctx.restore();
  }

  function portraitLight() {
    return 0.48 + 0.22 * Math.sin(2.05 * clockTime) + 0.17 * Math.cos(3.03 * clockTime);
  }

  function paintCover(age) {
    const titleOpacity = coverProgress(age, portada.titulo);
    const subtitleOffset = 1.4 * (1 - titleOpacity);
    const endOfYear = portada.cifras[1];
    const line = 30.15;
    const scale = 0.91;
    if (titleOpacity > 0) rule(6.65, titleOpacity);
    title(
      textos.escena.portada,
      15.9 + subtitleOffset,
      7.1,
      "Saludo",
      titleOpacity,
      cream,
      -0.18,
      sceneWidth * 0.9,
    );
    assembleYear(age, line, scale);
    year(line, scale, coverProgress(age, [endOfYear - 0.35, endOfYear]));
    const reveal = coverProgress(age, portada.retrato);
    figure(64.6 + (1 - reveal) * 1.65, 0.9, reveal, portraitLight());
    const shine = coverProgress(age, portada.fuegos);
    spark(
      sceneWidth / 2 - sceneUnit * 16.55,
      sceneTop + (line - 2.6) * sceneUnit,
      1.08 * sceneUnit,
      shine * (0.72 + 0.25 * Math.sin(clockTime * 1.6)),
    );
    spark(
      sceneWidth / 2 + sceneUnit * 18.25,
      sceneTop + (line - 9.9) * sceneUnit,
      1.21 * sceneUnit,
      shine * (0.73 + 0.21 * Math.cos(clockTime * 1.7)),
    );
  }

  function evening(delta, age, prompt, letterOpen) {
    const progress = smooth(0.26, 1.89, delta);
    const line = lerp(54.3, 32.65, progress);
    const sc = lerp(1.07, 0.97, progress);
    const opacity = prompt ? 0 : 1 - smooth(0, 0.55, age);
    const old = 1 - smooth(-0.32, 0.035, delta);
    if (delta < 0.1) year(line, sc, old * smooth(-0.36, -0.22, delta), anioAnterior);
    magic(delta, line, sc);
    year(line, sc, opacity * smooth(0.33, 1.29, delta));
    const titleOpacity = opacity * smooth(0.48, 1.95, delta);
    rule(7.75, titleOpacity);
    title(textos.escena.celebracion, 17.35, 6.82, "Saludo", titleOpacity, cream, -0.2);
    if (titleOpacity > 0) {
      spark(
        sceneWidth / 2 - 15.49 * sceneUnit * sc,
        sceneTop + (line - 4.2) * sceneUnit,
        sceneUnit * 1.43,
        titleOpacity * (0.65 + 0.32 * Math.sin(2 * clockTime)),
      );
      spark(
        sceneWidth / 2 + 17 * sceneUnit * sc,
        sceneTop + (line - 10) * sceneUnit,
        sceneUnit * 1.61,
        titleOpacity * (0.69 + 0.29 * Math.cos(2 * clockTime)),
      );
    }
    const f = smooth(0.85, 2.36, delta);
    const shrink = smooth(0, 0.88, age);
    const y = 74.6 + 3.6 * (1 - f) + shrink * 2.55;
    const scale = (0.89 + 0.11 * f) * (1 - shrink * 0.13);
    figure(y, scale, f * (prompt ? 0.44 : 1), portraitLight());
    if (!prompt && !letterOpen && age < 0) {
      swingEnvelope(
        sceneWidth / 2 + 9.35 * sceneUnit,
        sceneTop + (y - 12.8) * sceneUnit,
        0.92 * sceneUnit,
        smooth(1.52, 2.54, delta),
      );
    }
  }

  // Corazón de estrellas
  function heartPoint(a, s = 1) {
    return [
      sceneWidth * 0.5 + 12 * sceneUnit * Math.sin(a) ** 3 * s,
      sceneTop + sceneUnit * (19.75 - heartCurve(a) * 0.69 * s),
    ];
  }
  function gatherWish(origin, progress) {
    if (!origin || !progress || reducedMotion) return;
    const x = origin.x * sceneWidth;
    const y = origin.y * sceneHeight;
    const count = Math.round((12 + 42 * progress) * density * frameDensity);
    for (let i = 0; i < count; i++) {
      const angle = i * 2.39996 + clockTime * (0.55 + (i % 4) * 0.14);
      const distance = sceneUnit * (7 + (i % 9) * 1.74) * (1 - progress * 0.55);
      const px = x + Math.cos(angle) * distance;
      const py = y + Math.sin(angle) * distance * 0.8;
      const alpha = progress * (0.43 + 0.47 * Math.sin(clockTime * 3.8 + i) ** 2);
      spark(px, py, sceneUnit * 0.35, alpha);
    }
  }

  function wish(age, origin) {
    const progress = clamp((age - 0.92) / 1.26);
    if (age < 1.35) {
      const startX = origin ? origin.x * sceneWidth : sceneWidth / 2;
      const startY = origin ? origin.y * sceneHeight : sceneTop + sceneUnit * 50.5;
      const [destinationX, destinationY] = heartPoint(0);
      for (let m = 0; m < 36; m++) {
        const k = clamp((age - m * 0.009) / 0.92);
        if (!k || k === 1) continue;
        const a = 1 - (1 - k) ** 2;
        const x = lerp(startX, destinationX, a) + sceneUnit * 8 * Math.sin(pi * a);
        const y = lerp(startY, destinationY, a);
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
      const points = Math.round(247 * density * frameDensity);
      for (let i = 0; i < points * progress; i++) {
        const a = (pi * i) / points;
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
  function resize(width, height, pixels, unit, reduced, compactDevice) {
    sceneWidth = width;
    sceneHeight = height;
    sceneUnit = unit;
    reducedMotion = reduced;
    density = reduced ? 0.56 : compactDevice ? 0.72 : 1;
    canvas.width = Math.round(sceneWidth * pixels);
    canvas.height = Math.round(sceneHeight * pixels);
    ctx.setTransform(pixels, 0, 0, pixels, 0, 0);
    sceneTop = (sceneHeight - sceneUnit * 100) / 2;
    random = generator(27985942);
    interactiveShells = [];
    background();
  }

  function openingMessage(message, opacity) {
    if (opacity <= 0) return;
    const size = 6.4;
    const lines = [];
    let line = "";
    ctx.save();
    ctx.font = `${size * sceneUnit}px ${sceneTypeface("Saludo")}, serif`;
    for (const word of message.split(" ")) {
      const next = line ? `${line} ${word}` : word;
      if (line && ctx.measureText(next).width > sceneWidth * 0.83) {
        lines.push(line);
        line = word;
      } else {
        line = next;
      }
    }
    lines.push(line);
    ctx.restore();
    lines.forEach((text, index) => {
      title(
        text,
        48 + (index - (lines.length - 1) / 2) * 7.2,
        size,
        "Saludo",
        opacity,
        cream,
        -0.13,
      );
    });
  }

  function paint(state, time, clock, options) {
    const { coverAge, letterOpen, prompt, introMessage, wishAge, wishOrigin, holdProgress } =
      options;
    if (
      state !== previousState &&
      (state === "intro" || (state === "card" && previousState !== "intro"))
    ) {
      celebrationTypefaces = {};
    }
    previousState = state;
    portraitOpacity = options.portraitOpacity;
    clockTime = reducedMotion ? 0 : clock;
    const cover = state === "wait",
      intro = state === "intro",
      delta = time - cambioDeAnio;
    envelopeOrigin = undefined;
    sceneBase(cover ? coverAge : configuracion.portada.duracion);
    if (intro && delta < -0.36) {
      ctx.globalCompositeOperation = "source-over";
      if (time < inicioCuenta) {
        const v = reducedMotion
          ? 1
          : smooth(0.02, 0.85, time) * (1 - smooth(2.7, inicioCuenta, time));
        if (!reducedMotion) {
          ctx.globalAlpha = 0.53 * (1 - smooth(0, 1.3, time));
          ctx.fillStyle = "#03040a";
          ctx.fillRect(0, 0, sceneWidth, sceneHeight);
        }
        rule(29, v);
        openingMessage(introMessage, v);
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
    const phase = cover
      ? reducedMotion
        ? 1.15
        : coverAge - portada.fuegos[0]
      : reducedMotion
        ? 1.22
        : delta;
    const atmosphere = letterOpen
      ? 0.38
      : prompt
        ? 0.45
        : cover
          ? 0.78 * coverProgress(coverAge, portada.fuegos)
          : 1;
    fireworks(phase, cover, atmosphere);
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
    if (cover) paintCover(coverAge);
    else evening(delta, wishAge, prompt, letterOpen);
    if (prompt) {
      ctx.globalCompositeOperation = "lighter";
      gatherWish(wishOrigin, holdProgress);
    } else if (wishAge >= 0) {
      ctx.globalCompositeOperation = "lighter";
      wish(wishAge, wishOrigin);
    }
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
  }
  return {
    resize,
    preparePortrait,
    paint,
    shoot,
    setPointer(position) {
      pointer = position;
    },
    setDetail(detail) {
      frameDensity = detail;
    },
    lightBouquet(on) {
      bouquetHover = on;
    },
    flashBouquet(time) {
      bouquetPress = time;
    },
    getEnvelopeOrigin() {
      return envelopeOrigin;
    },
  };
}
