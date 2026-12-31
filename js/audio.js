import { configuracion } from "./config.js";

export function createSoundtrack(track, onState) {
  const { fundido, volumen, volumenCarta, ciclo } = configuracion.musica;
  let enabled = false;
  let declined = false;
  let ducked = false;
  let attempt = 0;
  let fade;
  let level = 0;
  let audioContext;
  let gain;
  let requestedPosition;
  let lastSync = -Infinity;

  track.loop = true;
  track.volume = 0;

  function writeLevel(value) {
    level = value;
    if (gain) gain.gain.value = value;
    else track.volume = value;
  }

  // Algunos reproductores móviles solo permiten ajustar el volumen mediante GainNode.
  function unlockOutput() {
    const AudioEngine = window.AudioContext ?? window.webkitAudioContext;
    if (!audioContext && track.volume !== level && AudioEngine) {
      try {
        audioContext = new AudioEngine();
        const destination = audioContext.createGain();
        destination.gain.value = level;
        audioContext.createMediaElementSource(track).connect(destination);
        destination.connect(audioContext.destination);
        track.volume = 1;
        gain = destination;
      } catch {
        audioContext?.close().catch(() => {});
        audioContext = undefined;
      }
    }
    audioContext?.resume().catch(() => {});
  }

  function update(now) {
    if (!fade) return;
    const progress = Math.min(1, Math.max(0, (now - fade.start) / fundido));
    const eased = progress * progress * (3 - 2 * progress);
    writeLevel(fade.from + (fade.to - fade.from) * eased);
    if (progress === 1) {
      fade = undefined;
      if (!enabled) track.pause();
    }
  }

  function fadeTo(target) {
    const start = performance.now();
    update(start);
    if (level === target) {
      fade = undefined;
      if (!enabled) track.pause();
      return;
    }
    fade = { from: level, to: target, start };
  }

  function seek(seconds) {
    try {
      track.currentTime = seconds % ciclo;
      requestedPosition = undefined;
    } catch {
      requestedPosition = seconds;
    }
  }

  track.addEventListener("loadedmetadata", () => {
    if (requestedPosition !== undefined) seek(requestedPosition);
  });

  function play(seconds = null) {
    if (declined) return;
    if (seconds !== null) seek(seconds);
    if (!enabled) {
      enabled = true;
      onState(true);
    }
    fadeTo(ducked ? volumenCarta : volumen);
    unlockOutput();

    if (!track.paused) return;
    const id = ++attempt;
    function failed() {
      if (id !== attempt) return;
      enabled = false;
      fadeTo(0);
      onState(false, true);
    }
    try {
      track.play()?.catch(failed);
    } catch {
      failed();
    }
  }

  function toggle(seconds) {
    if (!enabled) {
      declined = false;
      play(seconds);
      return;
    }
    declined = true;
    enabled = false;
    ++attempt;
    fadeTo(0);
    onState(false);
  }

  function sync(seconds, now, force = false) {
    if (!enabled || track.paused || (!force && now - lastSync < 950)) return;
    lastSync = now;
    if (Math.abs(track.currentTime - (seconds % ciclo)) > 0.34) seek(seconds);
  }

  function duck(open) {
    ducked = open;
    if (enabled) fadeTo(open ? volumenCarta : volumen);
  }

  function settle() {
    if (fade) update(fade.start + fundido);
  }

  return {
    get enabled() {
      return enabled;
    },
    play,
    toggle,
    sync,
    duck,
    seek,
    update,
    settle,
  };
}
