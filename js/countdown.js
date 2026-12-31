import { configuracion, textos } from "./config.js";

export function createCountdown(timer, fields, dayField) {
  const midnight = Date.parse(configuracion.medianoche);
  const { cambioDeAnio, mostrarPostal } = configuracion.intro;
  const liveStart = midnight - cambioDeAnio * 1000;
  const liveEnd = liveStart + mostrarPostal * 1000;
  let liveHandled;
  let lastSeconds = -1;

  function hasReachedMidnight(now) {
    return now !== null && now >= midnight;
  }

  function observeFirstSample(now) {
    if (now !== null) liveHandled ??= hasReachedMidnight(now);
  }

  // Solo las visitas verificadas antes de medianoche se incorporan al evento en vivo.
  function takeLiveEvent(now) {
    if (liveHandled !== false || now === null || now < liveStart) return null;
    liveHandled = true;
    return { start: liveStart, playIntro: now <= liveEnd };
  }

  function render(now, animate) {
    const left = Math.max(0, Math.ceil((midnight - now) / 1000));
    if (left === lastSeconds) return;
    const animateTick = animate && lastSeconds - left === 1;
    lastSeconds = left;

    const values = [
      Math.floor(left / 86400),
      Math.floor(left / 3600) % 24,
      Math.floor(left / 60) % 60,
      left % 60,
    ];

    const hasDays = values[0] > 0;
    dayField.hidden = !hasDays;
    timer.classList.toggle("conDias", hasDays);
    fields.forEach((field, index) => {
      const value = String(values[index]).padStart(2, "0");
      if (value === field.textContent) return;

      field.getAnimations?.().forEach((animation) => animation.cancel());
      field.textContent = value;
      if (animateTick) {
        field.animate?.(
          [
            { translate: "0 85%", opacity: 0.18 },
            { translate: "0 0", opacity: 1 },
          ],
          { duration: 290, easing: "cubic-bezier(.2,.7,.28,1)" },
        );
      }
    });
    timer.setAttribute("aria-label", textos.anuncios.faltan(...values));
  }

  return { hasReachedMidnight, observeFirstSample, takeLiveEvent, render };
}
