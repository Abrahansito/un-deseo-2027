import { animateLetter, createCelebrationScene } from "./animations.js";
import { carta, configuracion, textos } from "./config.js";
import { createCountdown } from "./countdown.js";

const openedAt = Date.now();
const byId = (id) => document.getElementById(id);
const root = document.documentElement;
const scene = byId("escena");
const sky = byId("sky");
const photo = byId("snoopy");
const audio = byId("pista");
const musicButton = byId("musica");
const motionButton = byId("control");
const dialog = byId("carta");
const paper = byId("papel");
const envelope = byId("sobre");
const openButton = byId("abrir");
const openLabel = byId("abrirTexto");
const wishButton = byId("pedir");
const announcement = byId("anuncio");
const previewButton = byId("ver");
const { cambioDeAnio, mostrarPostal } = configuracion.intro;
const stage = createCelebrationScene(sky, photo);
const countdown = createCountdown(
  byId("reloj"),
  ["dias", "horas", "minutos", "segundos"].map(byId),
  openedAt,
);
const stateTitles = {
  wait: textos.titulo,
  intro: textos.tituloIntro,
  card: textos.tituloPostal,
};

let reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
let state = "wait";
let isPreview = false;
let isLive = false;
let introStartedAt = 0;
let audioEnabled = false;
let audioDeclined = false;
let audioAttempt = 0;
let lastAudioCheck = 0;
let letterOpening;
let priorFocus;
let frame = 0;
let lastFrame = 0;
let lastQuietPhase = -1;
let loaded = false;
let wishStart = null;

function fillContent() {
  document.title = textos.titulo;
  document.querySelector(".fechaLocal").textContent = textos.zonaHoraria;
  document.querySelector(".fecha").textContent = textos.fechaCarta;
  byId("directo").textContent = textos.accesoCarta;
  byId("saltar").textContent = textos.saltarIntro;
  byId("volver").textContent = textos.volverAlReloj;
  byId("inicio").textContent = textos.repetir;
  envelope.setAttribute("aria-label", textos.abrirSobre);
  byId("cerrar").setAttribute("aria-label", textos.cerrarCarta);
  wishButton.querySelector("svg").after(textos.pedirDeseo);

  byId("saludo").textContent = carta.saludo;
  byId("despedida").textContent = carta.despedida;
  byId("firma").textContent = carta.firma;
  const letterText = byId("texto");
  for (const text of carta.parrafos) {
    const paragraph = document.createElement("p");
    paragraph.textContent = text;
    letterText.appendChild(paragraph);
  }
}

function announce(text) {
  announcement.textContent = text;
}

function setToggle(button, pressed, label) {
  button.setAttribute("aria-label", label);
  button.title = label;
  button.setAttribute("aria-pressed", String(pressed));
}

function updateAudioControl() {
  root.classList.toggle("sound", audioEnabled);
  const label = audioEnabled ? textos.musica.silenciar : textos.musica.activar;
  setToggle(musicButton, audioEnabled, label);
}

function seekAudio(seconds) {
  try {
    audio.currentTime = seconds % configuracion.musica.ciclo;
  } catch {
    // Algunos navegadores requieren que el audio esté listo para cambiar de posición.
  }
}

function playAudio(seconds) {
  const attempt = ++audioAttempt;
  audio.volume = configuracion.musica.volumen;
  if (seconds !== null) seekAudio(seconds);
  audioEnabled = true;
  updateAudioControl();

  function failed() {
    if (attempt !== audioAttempt) return;
    audioEnabled = false;
    updateAudioControl();
    const notice = byId("aviso");
    notice.textContent = textos.musica.aviso;
    notice.hidden = false;
    setTimeout(() => {
      notice.hidden = true;
    }, 3200);
  }

  try {
    audio.play()?.catch(failed);
  } catch {
    failed();
  }
}

function stopAudio() {
  ++audioAttempt;
  audio.pause();
  audioEnabled = false;
  updateAudioControl();
}

function updateMotionControl() {
  root.classList.toggle("quiet", reducedMotion);
  const label = reducedMotion ? textos.movimiento.activar : textos.movimiento.reducir;
  setToggle(motionButton, reducedMotion, label);
}

function closeLetter() {
  letterOpening?.cancel();
  dialog.close();
  priorFocus?.focus({ preventScroll: true });
}

function openLetter(trigger) {
  if (dialog.open || state !== "card") return;
  priorFocus = trigger;
  const origin = (wishStart === null ? envelope : trigger).getBoundingClientRect();
  dialog.showModal();
  dialog.scrollTop = 0;
  if (!reducedMotion) letterOpening = animateLetter(paper, wishButton, origin);
}

function setState(next) {
  if (dialog.open) closeLetter();
  state = next;
  wishStart = null;
  lastQuietPhase = -1;
  const cover = byId("portada");
  cover.hidden = state !== "wait";
  byId("espera").hidden = state !== "intro" || isLive;
  byId("postal").hidden = state !== "card";
  envelope.hidden = false;
  openLabel.textContent = textos.abrirCarta;
  byId("titulo").textContent = stateTitles[next];

  if (next === "wait") {
    const before = countdown.isBeforeMidnight(Date.now());
    cover.classList.toggle("despues", !before);
    byId("faltan").hidden = !before;
    byId("directo").hidden = before;
    byId("nombre").textContent = before ? textos.vistaPrevia : textos.verCelebracion;
    countdown.reset();
  }
  if (next === "card") {
    byId("volver").hidden = !isPreview;
    announce(textos.anuncios.postal);
  }
}

function introProgress(now = Date.now()) {
  return Math.max(0, (now - introStartedAt) / 1000);
}

function enterIntro(now, liveStart = null) {
  isLive = liveStart !== null;
  isPreview = !isLive && countdown.isBeforeMidnight(now);
  introStartedAt = liveStart ?? now;
  setState("intro");
  if (audioEnabled || (!isLive && !audioDeclined)) playAudio(introProgress());
  announce(isLive ? textos.anuncios.medianoche : textos.anuncios.celebracion);
}

function paintScene(now, seconds, force) {
  const wishAge =
    wishStart === null ? -1 : reducedMotion ? 3 : Math.max(0, (now - wishStart) / 1000);
  if (wishAge >= 2.24 && announcement.textContent !== textos.anuncios.deseoCumplido) {
    announce(textos.anuncios.deseoCumplido);
  }

  const phase =
    state === "intro"
      ? Math.floor(seconds + 0.700001)
      : state === "card"
        ? wishAge >= 0
          ? 82
          : 80
        : 74;
  if (reducedMotion && phase === lastQuietPhase && !force) return;
  lastQuietPhase = phase;

  let time = seconds;
  if (state === "card") time = Math.max(mostrarPostal, seconds);
  if (state === "intro" && reducedMotion) {
    time = seconds < 3.3 ? 1.5 : seconds < cambioDeAnio ? Math.min(12.92, seconds) : mostrarPostal;
  }
  stage.paint(state, time, (now - openedAt) / 1000, wishAge);
}

function step(now = Date.now(), force = false) {
  if (!loaded) return;

  const liveEvent = countdown.takeLiveEvent(now);
  if (liveEvent?.playIntro) {
    enterIntro(now, liveEvent.start);
  } else if (liveEvent) {
    isLive = true;
    isPreview = false;
    introStartedAt = liveEvent.start;
    setState("card");
    if (audioEnabled) playAudio(cambioDeAnio);
  }

  if (state === "wait" && countdown.isBeforeMidnight(now)) countdown.render(now);
  const seconds = introProgress(now);
  if (state === "intro" && seconds >= mostrarPostal - 1e-6) setState("card");

  if (state === "intro" && audioEnabled && !audio.paused && now - lastAudioCheck > 950) {
    lastAudioCheck = now;
    if (Math.abs(audio.currentTime - seconds) > 0.34) seekAudio(seconds);
  }
  paintScene(now, seconds, force);
}

function runFrame(timestamp) {
  if (document.hidden || !loaded) return;
  if (timestamp - lastFrame >= (reducedMotion ? 85 : 30)) {
    step();
    lastFrame = timestamp;
  }
  frame = requestAnimationFrame(runFrame);
}

function resume() {
  cancelAnimationFrame(frame);
  if (document.hidden || !loaded) return;
  step(Date.now(), true);
  frame = requestAnimationFrame(runFrame);
}

function resizeScene() {
  if (!loaded) return;
  const width = Math.max(1, scene.clientWidth);
  const height = Math.max(1, scene.clientHeight);
  const pixels = Math.min(2, window.devicePixelRatio || 1, Math.sqrt(3400000 / (width * height)));
  const unit = byId("composicion").getBoundingClientRect().height / 100;
  stage.resize(width, height, pixels, unit, reducedMotion);
  resume();
}

function startPreview() {
  const now = Date.now();
  if (!countdown.isLiveDue(now)) enterIntro(now);
  resume();
}

function showCard(now) {
  introStartedAt = now - mostrarPostal * 1000;
  setState("card");
}

function bindEvents() {
  musicButton.addEventListener("click", () => {
    if (audioEnabled) {
      audioDeclined = true;
      stopAudio();
      return;
    }
    audioDeclined = false;
    playAudio(state === "intro" ? introProgress() : null);
  });

  motionButton.addEventListener("click", () => {
    reducedMotion = !reducedMotion;
    if (wishStart !== null && reducedMotion) wishStart = Date.now() - 3000;
    updateMotionControl();
    resizeScene();
  });

  previewButton.addEventListener("click", startPreview);
  byId("inicio").addEventListener("click", startPreview);
  byId("directo").addEventListener("click", () => {
    isPreview = false;
    isLive = false;
    showCard(Date.now());
    if (!audioDeclined && !audioEnabled) playAudio(mostrarPostal);
    resume();
    openLetter(openButton);
  });
  byId("volver").addEventListener("click", () => {
    if (countdown.isLiveDue(Date.now())) {
      resume();
      return;
    }
    isLive = false;
    isPreview = false;
    setState("wait");
    resume();
    previewButton.focus({ preventScroll: true });
  });
  byId("saltar").addEventListener("click", () => {
    if (state !== "intro" || isLive) return;
    showCard(Date.now());
    if (audioEnabled) seekAudio(mostrarPostal);
    resume();
    openButton.focus({ preventScroll: true });
  });

  for (const button of [envelope, openButton]) {
    button.addEventListener("click", (event) => openLetter(event.currentTarget));
  }
  byId("cerrar").addEventListener("click", closeLetter);
  dialog.addEventListener("cancel", (event) => {
    event.preventDefault();
    closeLetter();
  });
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) closeLetter();
  });
  wishButton.addEventListener("click", () => {
    closeLetter();
    wishStart = Date.now();
    envelope.hidden = true;
    openLabel.textContent = textos.releerCarta;
    announce(textos.anuncios.deseo);
    openButton.focus({ preventScroll: true });
    resume();
  });

  sky.addEventListener("click", (event) => {
    if (reducedMotion || state === "intro" || dialog.open) return;
    stage.shoot(event.clientX, event.clientY, (Date.now() - openedAt) / 1000);
  });
  document.addEventListener("visibilitychange", resume);
  window.addEventListener("pageshow", resume);
  window.addEventListener("resize", resizeScene);
}

async function start() {
  fillContent();
  audio.loop = true;
  updateMotionControl();
  updateAudioControl();
  setState("wait");
  bindEvents();

  const fonts = ["Anio", "Saludo", "Interfaz", "Firma", "Carta"].map((name) =>
    document.fonts.load(`32px ${name}`),
  );
  await Promise.allSettled([...fonts, photo.decode()]);
  loaded = true;
  resizeScene();
}

start();
