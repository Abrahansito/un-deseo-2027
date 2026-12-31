const easeOut = "cubic-bezier(.19,.74,.24,1)";

function centerOf(element) {
  const bounds = element.getBoundingClientRect();
  return { x: bounds.left + bounds.width / 2, y: bounds.top + bounds.height / 2 };
}

export function createLetter(dialog, wishButton, isReduced, onVisibility) {
  const paper = dialog.querySelector("#papel");
  const flight = dialog.querySelector("#vueloSobre");
  const envelope = dialog.querySelector("#sobreAnimado");
  const seal = dialog.querySelector("#sello");
  const flap = dialog.querySelector("#solapa");
  const sheet = dialog.querySelector("#pliego");
  const signature = dialog.querySelector("#firma");
  let animations = [];
  let sequence = 0;
  let closing = false;
  let priorFocus;

  function animate(element, frames, duration, delay = 0, easing = easeOut) {
    const animation = element.animate(frames, { duration, delay, easing, fill: "both" });
    animations.push(animation);
    return animation;
  }

  function clearAnimations() {
    animations.forEach((animation) => animation.cancel());
    animations = [];
    flight.hidden = true;
    wishButton.disabled = false;
  }

  function settleOpening() {
    if (closing) return;
    ++sequence;
    clearAnimations();
  }

  function open(trigger, origin) {
    if (dialog.open) return;
    const source = origin ?? centerOf(trigger);
    priorFocus = trigger;
    dialog.showModal();
    dialog.scrollTop = 0;
    onVisibility(true);
    if (isReduced() || !paper.animate) return;

    const opening = ++sequence;
    flight.hidden = false;
    wishButton.disabled = true;
    const landing = centerOf(envelope);
    const destination = centerOf(paper);
    const x = landing.x - destination.x;
    const y = landing.y - destination.y;

    animate(
      envelope,
      [
        {
          transform: `translate(${source.x - landing.x}px,${source.y - landing.y}px) rotate(11deg) scale(.21)`,
        },
        { transform: "translate(0,-4px) rotate(-3deg) scale(1.03)", offset: 0.78 },
        { transform: "none" },
      ],
      780,
    );
    animate(
      seal,
      [
        { filter: "drop-shadow(0 0 0 #ffbc64)", scale: 1 },
        { filter: "drop-shadow(0 0 15px #ffc173)", scale: 1.13, offset: 0.36 },
        { filter: "drop-shadow(0 0 0 #ffbc64)", scale: 1 },
      ],
      490,
      660,
    );
    animate(flap, [{ transform: "rotateX(0)" }, { transform: "rotateX(-170deg)" }], 490, 930);
    animate(
      sheet,
      [{ transform: "none" }, { transform: "translateY(-63%) rotate(-3deg)" }],
      570,
      1170,
    );
    animate(flight, [{ opacity: 1 }, { opacity: 0 }], 400, 1560);
    animate(
      paper,
      [
        {
          transform: `translate(${x}px,${y}px) scale(.33)`,
          clipPath: "inset(0 0 88% 0)",
          opacity: 0,
        },
        {
          transform: `translate(${x}px,${y - 68}px) scale(.53) rotate(-3deg)`,
          clipPath: "inset(0 0 38% 0)",
          opacity: 1,
          offset: 0.36,
        },
        {
          transform: "translateY(-6px) scale(1.005)",
          clipPath: "inset(0)",
          opacity: 1,
          offset: 0.84,
        },
        { transform: "none", clipPath: "inset(0)", opacity: 1 },
      ],
      860,
      1350,
    );

    const lines = paper.querySelectorAll(".fecha, #saludo, #texto p, #despedida");
    lines.forEach((line, index) => {
      animate(
        line,
        [
          { opacity: 0, translate: "0 8px" },
          { opacity: 1, translate: "0 0" },
        ],
        410,
        1740 + Math.min(index, 5) * 104,
      );
    });
    animate(
      signature,
      [{ clipPath: "inset(-12% 105% -16% -8%)" }, { clipPath: "inset(-12% -10% -16% -8%)" }],
      610,
      2090,
      "cubic-bezier(.4,.15,.35,1)",
    );
    animate(
      wishButton,
      [
        { opacity: 0, translate: "0 8px" },
        { opacity: 1, translate: "0 0" },
      ],
      400,
      2240,
    );

    Promise.allSettled(animations.map((animation) => animation.finished)).then(() => {
      if (opening === sequence) clearAnimations();
    });
  }

  async function close({ immediate = false, restoreFocus = true } = {}) {
    if (!dialog.open || (closing && !immediate)) return false;
    const dismissal = ++sequence;
    closing = true;

    if (!immediate && !isReduced() && dialog.animate) {
      wishButton.disabled = true;
      animations.forEach((animation) => animation.pause());
      dialog.classList.add("cerrando");
      const fade = animate(dialog, [{ opacity: 1 }, { opacity: 0 }], 260);
      await fade.finished.catch(() => {});
    }
    if (dismissal !== sequence) return false;

    dialog.close();
    dialog.classList.remove("cerrando");
    clearAnimations();
    closing = false;
    onVisibility(false);
    if (restoreFocus) priorFocus?.focus({ preventScroll: true });
    return true;
  }

  dialog.querySelector("#cerrar").addEventListener("click", () => close());
  dialog.addEventListener("cancel", (event) => {
    event.preventDefault();
    close();
  });
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) close();
  });

  return { open, close, settleOpening };
}
