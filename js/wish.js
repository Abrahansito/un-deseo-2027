import { configuracion } from "./config.js";

export function createWishGesture(star, meter, send) {
  let pointer = null;
  let beganAt = 0;
  let progress = 0;
  let percent = 0;

  function show(value) {
    if (progress === value) return;
    progress = value;
    star.style.setProperty("--carga", value);
    const nextPercent = Math.round(value * 100);
    if (percent !== nextPercent) {
      percent = nextPercent;
      meter.setAttribute("aria-valuenow", String(percent));
    }
  }

  function reset() {
    const captured = pointer;
    pointer = null;
    show(0);
    if (captured !== null && star.hasPointerCapture(captured)) star.releasePointerCapture(captured);
  }

  function update(now) {
    if (pointer === null) return progress;
    show(Math.min(1, Math.max(0, (now - beganAt) / configuracion.deseo.pulsacion)));
    if (progress === 1) {
      reset();
      send();
    }
    return progress;
  }

  star.addEventListener("pointerdown", (event) => {
    if (pointer !== null || !event.isPrimary || event.button !== 0) return;
    pointer = event.pointerId;
    beganAt = performance.now();
    star.setPointerCapture(pointer);
  });
  star.addEventListener("pointerup", (event) => {
    if (event.pointerId !== pointer) return;
    update(performance.now());
    reset();
  });
  for (const type of ["pointercancel", "lostpointercapture"]) {
    star.addEventListener(type, (event) => {
      if (event.pointerId === pointer) reset();
    });
  }
  star.addEventListener("contextmenu", (event) => event.preventDefault());
  star.addEventListener("click", (event) => {
    if (event.detail === 0) send();
  });

  return { reset, update };
}
