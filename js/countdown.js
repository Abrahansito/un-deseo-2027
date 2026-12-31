import { configuracion, textos } from "./config.js";

export function createCountdown(timer, fields, openedAt) {
  const midnight = Date.parse(configuracion.medianoche);
  const { cambioDeAnio, mostrarPostal } = configuracion.intro;
  const liveStart = midnight - cambioDeAnio * 1000;
  const liveEnd = liveStart + mostrarPostal * 1000;
  let liveHandled = openedAt >= liveEnd;
  let lastSeconds = -1;

  function isBeforeMidnight(now) {
    return now < midnight;
  }

  function isLiveDue(now) {
    return !liveHandled && now >= liveStart;
  }

  // El evento en vivo tiene prioridad sobre el adelanto y se consume una sola vez.
  function takeLiveEvent(now) {
    if (!isLiveDue(now)) return null;
    liveHandled = true;
    return { start: liveStart, playIntro: now <= liveEnd };
  }

  function reset() {
    lastSeconds = -1;
  }

  function render(now) {
    const left = Math.max(0, Math.ceil((midnight - now) / 1000));
    if (left === lastSeconds) return;
    lastSeconds = left;

    const values = [
      Math.floor(left / 86400),
      Math.floor(left / 3600) % 24,
      Math.floor(left / 60) % 60,
      left % 60,
    ];

    fields.forEach((field, index) => {
      field.textContent = String(values[index]).padStart(2, "0");
    });
    timer.setAttribute("aria-label", textos.anuncios.faltan(...values));
  }

  return { isBeforeMidnight, isLiveDue, takeLiveEvent, render, reset };
}
