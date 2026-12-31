import { coverProgress, createCelebrationScene } from "./animations.js";
import { createSoundtrack } from "./audio.js";
import { configuracion, textos } from "./config.js";
import { createCountdown } from "./countdown.js";
import { createLetter } from "./letter.js";
import { createSorpresa } from "./sorpresa.js";
import { createWishGesture } from "./wish.js";

const openedAt = performance.now();
const byId = (id) => document.getElementById(id);
const root = document.documentElement;
const scene = byId("escena");
const canvas = byId("sky");
const photo = byId("snoopy");
const composition = byId("composicion");
const cover = byId("portada");
const controls = byId("controles");
const celebrationMessage = byId("mensajeCelebracion");
const dialog = byId("carta");
const envelope = byId("sobre");
const openButton = byId("abrir");
const celebrationButton = byId("ver");
const directButton = byId("directo");
const replayButton = byId("inicio");
const actions = byId("acciones");
const connection = byId("conexionSorpresa");
const retryButton = byId("reintentar");
const wishButton = byId("pedir");
const ritual = byId("ritual");
const star = byId("estrella");
const finalWish = byId("deseoFinal");
const musicButton = byId("musica");
const motionButton = byId("control");
const announcement = byId("anuncio");

const motionPreference = matchMedia("(prefers-reduced-motion: reduce)");
const compactPointer = matchMedia("(pointer: coarse)");
const { inicioCuenta, cambioDeAnio, mostrarPostal } = configuracion.intro;
const coverTiming = configuracion.portada;
const loadedTypefaces = new Set();
const countdown = createCountdown(
  byId("reloj"),
  ["dias", "horas", "minutos", "segundos"].map(byId),
  byId("campoDias"),
);
const surprise = createSorpresa(updateServerState);
const soundtrack = createSoundtrack(byId("pista"), updateAudioControl);
const letter = createLetter(
  dialog,
  wishButton,
  () => reducedMotion,
  (open) => {
    root.classList.toggle("carta-abierta", open);
    soundtrack.duck(open);
    lastStillFrame = "";
  },
);
const gesture = createWishGesture(star, byId("cargaDeseo"), sendWish);
const stateTitles = { wait: textos.titulo, intro: textos.tituloIntro, card: textos.tituloPostal };

let state = "wait";
let reducedMotion = motionPreference.matches;
let chosenMotion;
let isLive = false;
let introStartedAt = 0;
let introMessage = textos.momentos.antes;
let coverStartedAt;
let coverFinished = false;
let previousCoverProgress = -1;
let coverTypefacesSet = false;
let stage;
let portraitLoadedAt;
let letterRendered = false;
let lastResumeSync = -Infinity;
let wishPhase = "idle";
let wishStartedAt = 0;
let wishOrigin;
let audioNoticeTimer;
let resizeRequested = null;
let lastStillFrame = "";
let frame = 0;
let lastStep = -Infinity;
let lastFrame;
let slowFrames = 0;
let lowerDetail = false;

function fillContent() {
  document.title = textos.titulo;
  document.querySelector(".fechaLocal").textContent = textos.zonaHoraria;
  document.querySelector(".fecha").textContent = textos.fechaCarta;
  byId("reloj").setAttribute("aria-label", textos.bloqueo.esperandoHora);
  byId("detalleBloqueo").textContent = textos.bloqueo.detalle;
  byId("esperaCarta").textContent = textos.bloqueo.esperandoCarta;
  byId("nombre").textContent = textos.verCelebracion;
  directButton.textContent = textos.accesoCarta;
  byId("saltar").textContent = textos.saltarIntro;
  replayButton.textContent = textos.repetir;
  retryButton.textContent = textos.bloqueo.reintentar;
  envelope.setAttribute("aria-label", textos.abrirSobre);
  byId("cerrar").setAttribute("aria-label", textos.cerrarCarta);
  byId("textoPedir").textContent = textos.pedirDeseo;

  celebrationMessage.textContent = textos.momentos.celebracion;
  byId("guiaDeseo").textContent = textos.deseo.guia;
  byId("ayudaDeseo").textContent = textos.deseo.ayuda;
  star.setAttribute("aria-label", textos.deseo.estrella);
  byId("enviarDeseo").textContent = textos.deseo.enviar;
  byId("cancelarDeseo").textContent = textos.deseo.cancelar;
  byId("tituloDeseoFinal").textContent = textos.deseo.tituloFinal;
}

function renderLetter(carta) {
  byId("saludo").textContent = carta.saludo;
  byId("despedida").textContent = carta.despedida;
  byId("firma").textContent = carta.firma;
  const paragraphs = byId("texto");
  for (const text of carta.parrafos) {
    const paragraph = document.createElement("p");
    const emphasis = /^\*\*(.+)\*\*$/u.exec(text);
    if (emphasis) {
      const strong = document.createElement("strong");
      strong.textContent = emphasis[1];
      paragraph.appendChild(strong);
    } else {
      paragraph.textContent = text;
    }
    paragraphs.appendChild(paragraph);
  }
  const finalMessage = byId("dedicatoriaFinal");
  finalMessage.textContent = carta.dedicatoriaFinal ?? "";
  finalMessage.hidden = !carta.dedicatoriaFinal;
}

function announce(text) {
  announcement.textContent = text;
}

function setToggle(button, pressed, label) {
  button.setAttribute("aria-label", label);
  button.title = label;
  button.setAttribute("aria-pressed", String(pressed));
}

function updateAudioControl(enabled = false, failed = false) {
  root.classList.toggle("sound", enabled);
  setToggle(musicButton, enabled, enabled ? textos.musica.silenciar : textos.musica.activar);
  const notice = byId("aviso");
  clearTimeout(audioNoticeTimer);
  notice.hidden = !failed;
  if (failed) {
    notice.textContent = textos.musica.aviso;
    audioNoticeTimer = setTimeout(() => {
      notice.hidden = true;
    }, 3200);
  }
}

function updateMotionControl() {
  const next = chosenMotion ?? motionPreference.matches;
  reducedMotion = next;
  root.classList.toggle("quiet", next);
  setToggle(motionButton, next, next ? textos.movimiento.activar : textos.movimiento.reducir);
  if (next) {
    byId("reloj")
      .getAnimations({ subtree: true })
      .forEach((animation) => animation.cancel());
    letter.settleOpening();
  }
  resizeRequested = performance.now();
  if (frame) refresh();
}

function updateCardControls() {
  byId("postal").hidden = state !== "card" || wishPhase === "prompt";
  envelope.hidden = !surprise.carta || wishPhase !== "idle";
  openButton.hidden = !surprise.carta;
  replayButton.hidden = state !== "card";
  byId("esperaCarta").hidden = Boolean(surprise.carta || surprise.failed);
  byId("abrirTexto").textContent = wishPhase === "sent" ? textos.releerCarta : textos.abrirCarta;
}

function updateCover(now) {
  const after = countdown.hasReachedMidnight(now);
  cover.classList.toggle("despues", after);
  byId("mensajePortada").textContent = after ? textos.momentos.despues : textos.bloqueo.mensaje;
  byId("faltan").hidden = after;
  byId("bloqueoPortada").hidden = after;
  celebrationButton.hidden = !after;
  directButton.hidden = !after || !surprise.carta;
}

function updateConnection() {
  connection.hidden = state === "intro" || !surprise.failed || Boolean(surprise.carta);
  if (connection.hidden) return;
  const container = state === "card" ? actions : cover;
  if (connection.parentElement !== container) container.append(connection);
  const message = surprise.checking ? textos.bloqueo.verificando : textos.bloqueo.error;
  byId("estadoConexion").textContent = message;
  retryButton.disabled = surprise.checking;
}

function updateServerState() {
  const now = surprise.now();
  countdown.observeFirstSample(now);
  if (surprise.carta && !letterRendered) {
    renderLetter(surprise.carta);
    letterRendered = true;
    if (state === "card") announce(textos.anuncios.postal);
  }
  if (state === "wait") updateCover(now);
  updateCardControls();
  updateConnection();
  refresh();
}

function setState(next, now) {
  if (dialog.open) letter.close({ immediate: true, restoreFocus: false });
  state = next;
  wishPhase = "idle";
  wishOrigin = undefined;
  gesture.reset();
  ritual.hidden = true;
  finalWish.hidden = true;
  lastStillFrame = "";
  byId("espera").hidden = state !== "intro" || isLive;
  celebrationMessage.hidden = true;
  updateCardControls();
  updateConnection();
  byId("titulo").textContent = stateTitles[next];

  if (next === "wait") updateCover(now);
  if (next === "card")
    announce(surprise.carta ? textos.anuncios.postal : textos.anuncios.postalBloqueada);
}

function introProgress(now, frameTime) {
  const time = isLive ? now : frameTime;
  return time === null ? 0 : Math.max(0, (time - introStartedAt) / 1000);
}

function enterIntro(now, frameTime, liveStart = null) {
  if (now === null || (liveStart === null ? !countdown.hasReachedMidnight(now) : now < liveStart)) {
    return;
  }
  isLive = liveStart !== null;
  introStartedAt = liveStart ?? frameTime;
  introMessage = !countdown.hasReachedMidnight(now)
    ? textos.momentos.antes
    : isLive
      ? textos.momentos.celebracion
      : textos.momentos.despues;
  setState("intro", now);
  if (!isLive || soundtrack.enabled) soundtrack.play(introProgress(now, frameTime));
  announce(isLive ? textos.anuncios.medianoche : textos.anuncios.celebracion);
}

function showCard(now, frameTime) {
  if (!countdown.hasReachedMidnight(now)) return false;
  isLive = false;
  introStartedAt = frameTime - mostrarPostal * 1000;
  setState("card", now);
  return true;
}

function coverAgeAt(frameTime) {
  coverStartedAt ??= frameTime;
  const elapsed = Math.max(0, (frameTime - coverStartedAt) / 1000);
  if (state !== "wait" || reducedMotion || elapsed >= coverTiming.duracion) coverFinished = true;
  return coverFinished ? Math.max(coverTiming.duracion, elapsed) : elapsed;
}

function renderCoverControls(age) {
  const progress = coverProgress(age, coverTiming.controles);
  const hideCover = state !== "wait" || progress === 0;
  if (!hideCover && !coverTypefacesSet) {
    coverTypefacesSet = true;
    cover.style.setProperty("--tipo-mensaje", loadedTypefaces.has("Saludo") ? "Saludo" : "Georgia");
    cover.style.setProperty("--tipo-cifras", loadedTypefaces.has("Anio") ? "Anio" : "Georgia");
    cover.style.setProperty(
      "--tipo-controles",
      loadedTypefaces.has("Interfaz") ? "Interfaz" : "system-ui",
    );
  }
  if (cover.hidden !== hideCover) cover.hidden = hideCover;
  if (progress === previousCoverProgress) return;
  previousCoverProgress = progress;
  scene.style.setProperty("--avance-portada", progress);
  scene.style.setProperty("--desplazamiento-portada", `${12 * (1 - progress)}px`);
  cover.inert = progress < 1;
  controls.inert = progress < 1;
  controls.hidden = progress === 0;
}

function renderScene(frameTime, seconds, holdProgress, force) {
  const wishAge =
    wishPhase !== "sent" ? -1 : reducedMotion ? 3 : Math.max(0, (frameTime - wishStartedAt) / 1000);
  if (wishAge >= configuracion.deseo.mostrarDedicatoria && finalWish.hidden) {
    finalWish.hidden = false;
    announce(textos.deseo.tituloFinal);
  }
  const coverAge = coverAgeAt(frameTime);
  renderCoverControls(coverAge);

  const clockDigit = Math.ceil(cambioDeAnio - seconds - 1e-6);
  const phase =
    state === "intro" && seconds < cambioDeAnio
      ? seconds < inicioCuenta
        ? "opening"
        : clockDigit
      : state;
  const still = [phase, wishPhase, dialog.open].join("/");
  if (reducedMotion && still === lastStillFrame && !force) return;
  lastStillFrame = still;

  let paintTime = seconds;
  if (state === "card") paintTime = Math.max(mostrarPostal, seconds);
  if (state === "intro" && reducedMotion) {
    paintTime =
      seconds < inicioCuenta
        ? 1.5
        : seconds < cambioDeAnio
          ? Math.min(12.92, seconds)
          : mostrarPostal;
  }
  const portraitOpacity =
    portraitLoadedAt === undefined
      ? 0
      : reducedMotion
        ? 1
        : coverProgress((frameTime - portraitLoadedAt) / 1000, [0, 0.46]);
  stage.paint(state, paintTime, (frameTime - openedAt) / 1000, {
    coverAge,
    portraitOpacity,
    letterOpen: dialog.open,
    prompt: wishPhase === "prompt",
    introMessage,
    wishAge,
    wishOrigin,
    holdProgress,
  });
  if (canvas.hidden) canvas.hidden = false;
}

function step(frameTime, force = false) {
  const now = surprise.now(frameTime);
  const liveEvent = countdown.takeLiveEvent(now);
  if (liveEvent?.playIntro) {
    enterIntro(now, frameTime, liveEvent.start);
  } else if (liveEvent) {
    isLive = true;
    introStartedAt = liveEvent.start;
    setState("card", now);
    if (soundtrack.enabled) soundtrack.play(cambioDeAnio);
  }

  const seconds = introProgress(now, frameTime);
  if (state === "intro" && seconds >= mostrarPostal - 1e-6) setState("card", now);
  if (state === "intro") {
    if (seconds >= cambioDeAnio && celebrationMessage.hidden) {
      celebrationMessage.hidden = false;
      announce(textos.momentos.celebracion);
    }
    soundtrack.sync(seconds, frameTime, force);
  }
  if (state === "wait" && now !== null && !countdown.hasReachedMidnight(now)) {
    countdown.render(now, !reducedMotion && !force && !cover.inert);
  }
  if (resizeRequested !== null && (force || frameTime - resizeRequested >= 80)) {
    resizeStage();
    force = true;
  }
  soundtrack.update(frameTime);
  const holdProgress = wishPhase === "prompt" ? gesture.update(frameTime) : 0;
  renderScene(frameTime, seconds, holdProgress, force);
}

function measureFrame(timestamp) {
  const elapsed = timestamp - (lastFrame ?? timestamp);
  lastFrame = timestamp;
  if (lowerDetail || reducedMotion || elapsed >= 160) return;
  slowFrames = elapsed > 27 ? slowFrames + 1 : Math.max(0, slowFrames - 1);
  if (slowFrames >= 11) {
    lowerDetail = true;
    stage.setDetail(0.7);
  }
}

function runFrame(timestamp) {
  frame = 0;
  if (document.hidden) return;
  measureFrame(timestamp);
  const interval = reducedMotion && wishPhase !== "prompt" ? 84 : 29;
  if (timestamp - lastStep >= interval) {
    step(timestamp);
    lastStep = timestamp;
  }
  frame = requestAnimationFrame(runFrame);
}

function refresh() {
  if (!document.hidden) step(performance.now(), true);
}

function syncOnResume() {
  const time = performance.now();
  if (document.hidden || time - lastResumeSync < 400) return;
  lastResumeSync = time;
  surprise.sync();
}

function onVisibility() {
  cancelAnimationFrame(frame);
  frame = 0;
  lastStep = -Infinity;
  lastFrame = undefined;
  if (document.hidden) {
    lastResumeSync = -Infinity;
    gesture.reset();
    stage.setPointer();
    soundtrack.settle();
    return;
  }
  refresh();
  frame = requestAnimationFrame(runFrame);
  syncOnResume();
}

function resizeStage() {
  resizeRequested = null;
  const width = Math.max(1, scene.clientWidth);
  const height = Math.max(1, scene.clientHeight);
  const compact =
    compactPointer.matches || width < 650 || (navigator.hardwareConcurrency || 8) <= 4;
  const pixels = Math.min(
    compact ? 1.66 : 2,
    window.devicePixelRatio || 1,
    Math.sqrt(2950000 / (width * height)),
  );
  stage.resize(
    width,
    height,
    pixels,
    composition.getBoundingClientRect().height / 100,
    reducedMotion,
    compact,
  );
  if (wishPhase === "prompt") wishOrigin = starPosition();
}

function playCelebration() {
  if (state === "intro" || (state === "wait" && cover.inert)) return;
  const frameTime = performance.now();
  enterIntro(surprise.now(frameTime), frameTime);
  refresh();
}

function openLetter(trigger) {
  if (
    !surprise.carta ||
    !countdown.hasReachedMidnight(surprise.now()) ||
    state !== "card" ||
    dialog.open ||
    wishPhase === "prompt"
  )
    return;
  const origin = stage.getEnvelopeOrigin();
  if (wishPhase === "idle") stage.flashBouquet((performance.now() - openedAt) / 1000);
  letter.open(trigger, wishPhase === "idle" ? origin : undefined);
}

function starPosition() {
  const bounds = scene.getBoundingClientRect();
  const button = star.getBoundingClientRect();
  return {
    x: (button.left + button.width / 2 - bounds.left) / bounds.width,
    y: (button.top + button.height / 2 - bounds.top) / bounds.height,
  };
}

async function askWish() {
  if (state !== "card" || !(await letter.close({ restoreFocus: false })) || state !== "card")
    return;
  wishPhase = "prompt";
  gesture.reset();
  finalWish.hidden = true;
  ritual.hidden = false;
  updateCardControls();
  wishOrigin = starPosition();
  star.focus({ preventScroll: true });
  announce(textos.deseo.ayuda);
}

function sendWish() {
  if (state !== "card" || wishPhase !== "prompt") return;
  wishOrigin = starPosition();
  wishPhase = "sent";
  wishStartedAt = performance.now();
  gesture.reset();
  ritual.hidden = true;
  updateCardControls();
  announce(textos.anuncios.deseo);
  openButton.focus({ preventScroll: true });
}

function cancelWish() {
  if (wishPhase !== "prompt") return;
  wishPhase = "idle";
  gesture.reset();
  ritual.hidden = true;
  updateCardControls();
  openButton.focus({ preventScroll: true });
}

function bindEvents() {
  musicButton.addEventListener("click", () => {
    if (!controls.inert) {
      const frameTime = performance.now();
      soundtrack.toggle(
        state === "intro" ? introProgress(surprise.now(frameTime), frameTime) : null,
      );
    }
  });
  motionPreference.addEventListener("change", updateMotionControl);
  motionButton.addEventListener("click", () => {
    if (controls.inert) return;
    chosenMotion = !reducedMotion;
    updateMotionControl();
  });

  celebrationButton.addEventListener("click", playCelebration);
  replayButton.addEventListener("click", playCelebration);
  directButton.addEventListener("click", () => {
    if (state !== "wait" || cover.inert || !surprise.carta) return;
    const frameTime = performance.now();
    if (!showCard(surprise.now(frameTime), frameTime)) return;
    if (!soundtrack.enabled) soundtrack.play(mostrarPostal);
    refresh();
    openLetter(openButton);
  });
  byId("saltar").addEventListener("click", () => {
    if (state !== "intro" || isLive) return;
    const frameTime = performance.now();
    if (!showCard(surprise.now(frameTime), frameTime)) return;
    if (soundtrack.enabled) soundtrack.seek(mostrarPostal);
    refresh();
    if (state === "card") openButton.focus({ preventScroll: true });
  });
  retryButton.addEventListener("click", () => {
    if (surprise.failed && !surprise.carta) surprise.sync();
  });

  envelope.addEventListener("click", () => openLetter(envelope));
  openButton.addEventListener("click", () => openLetter(openButton));
  for (const event of ["pointerenter", "focus"]) {
    envelope.addEventListener(event, () => stage.lightBouquet(true));
  }
  for (const event of ["pointerleave", "blur"]) {
    envelope.addEventListener(event, () => stage.lightBouquet(false));
  }
  wishButton.addEventListener("click", askWish);
  byId("enviarDeseo").addEventListener("click", sendWish);
  byId("cancelarDeseo").addEventListener("click", cancelWish);
  ritual.addEventListener("keydown", (event) => {
    if (event.key === "Escape") cancelWish();
  });

  scene.addEventListener(
    "pointermove",
    (event) => {
      if (reducedMotion || event.pointerType !== "mouse") return;
      stage.setPointer({
        x: (event.clientX / scene.clientWidth - 0.5) * 2,
        y: (event.clientY / scene.clientHeight - 0.5) * 2,
      });
    },
    { passive: true },
  );
  scene.addEventListener("pointerleave", () => stage.setPointer());
  canvas.addEventListener("click", (event) => {
    if (
      reducedMotion ||
      state === "intro" ||
      (state === "wait" && cover.inert) ||
      dialog.open ||
      wishPhase === "prompt"
    )
      return;
    stage.shoot(event.clientX, event.clientY, (performance.now() - openedAt) / 1000);
  });

  document.addEventListener("visibilitychange", onVisibility);
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) onVisibility();
  });
  window.addEventListener("focus", syncOnResume);
  window.addEventListener("online", () => {
    if (!document.hidden) surprise.sync();
  });
  window.addEventListener("resize", () => {
    resizeRequested = performance.now();
  });
}

function prepareOpeningAssets() {
  for (const family of ["Anio", "Saludo", "Interfaz"]) {
    document.fonts?.load(`32px ${family}`).then(
      (faces) => {
        if (faces.length) loadedTypefaces.add(family);
      },
      () => {},
    );
  }
  function usePortrait() {
    if (!stage.preparePortrait()) return;
    portraitLoadedAt = performance.now();
    if (reducedMotion && frame) refresh();
  }
  if (photo.decode)
    photo
      .decode()
      .then(usePortrait)
      .catch(() => {});
  else if (photo.complete) usePortrait();
  else photo.addEventListener("load", usePortrait, { once: true });
}

export function start() {
  stage = createCelebrationScene(canvas, photo, (family) => loadedTypefaces.has(family));
  fillContent();
  setState("wait", null);
  updateAudioControl();
  prepareOpeningAssets();
  bindEvents();
  updateMotionControl();
  onVisibility();
}
