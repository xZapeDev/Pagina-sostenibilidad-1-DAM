import { motionPreference as reducedMotion } from "./motion-preference.js";

export function initDepthParallax() {
  const root = document.querySelector(".planet-journey__chapters");
  if (!root) return () => {};
  const cards = [...root.querySelectorAll(".module-card, .topic-chip-grid article, .sector-list article")];
  if (!cards.length) return () => {};

  cards.forEach((card) => card.classList.add("depth-card"));
  if (!window.matchMedia("(pointer: fine)").matches) return () => {};

  let activeCard = null;
  let frame = 0;
  let resetTimer = 0;
  let tiltX = 0;
  let tiltY = 0;
  let targetX = 0;
  let targetY = 0;
  let listening = false;

  const reset = () => {
    if (!activeCard) return;
    activeCard.classList.remove("is-tilting");
    activeCard.style.setProperty("--card-tilt-x", "0deg");
    activeCard.style.setProperty("--card-tilt-y", "0deg");
    resetTimer = window.setTimeout(() => {
      activeCard?.style.removeProperty("will-change");
      activeCard = null;
      resetTimer = 0;
    }, 220);
  };
  const update = () => {
    frame = 0;
    if (!activeCard) return;
    tiltX += (targetX - tiltX) * 0.22;
    tiltY += (targetY - tiltY) * 0.22;
    activeCard.style.setProperty("--card-tilt-x", `${tiltX.toFixed(2)}deg`);
    activeCard.style.setProperty("--card-tilt-y", `${tiltY.toFixed(2)}deg`);
    if (Math.abs(targetX - tiltX) > 0.08 || Math.abs(targetY - tiltY) > 0.08) {
      frame = window.requestAnimationFrame(update);
    }
  };
  const onPointerMove = (event) => {
    const card = event.target.closest(".depth-card");
    if (!card || !root.contains(card)) {
      reset();
      return;
    }
    if (activeCard !== card) {
      if (resetTimer) window.clearTimeout(resetTimer);
      if (activeCard) {
        activeCard.classList.remove("is-tilting");
        activeCard.style.removeProperty("will-change");
      }
      activeCard = card;
      activeCard.classList.add("is-tilting");
      activeCard.style.setProperty("will-change", "transform");
      tiltX = 0;
      tiltY = 0;
    }
    const bounds = card.getBoundingClientRect();
    targetX = ((event.clientY - bounds.top) / bounds.height - 0.5) * -7;
    targetY = ((event.clientX - bounds.left) / bounds.width - 0.5) * 9;
    if (!frame) frame = window.requestAnimationFrame(update);
  };
  const onPointerLeave = () => {
    targetX = 0;
    targetY = 0;
    reset();
  };
  const clearTilt = () => {
    if (frame) window.cancelAnimationFrame(frame);
    frame = 0;
    if (resetTimer) window.clearTimeout(resetTimer);
    resetTimer = 0;
    activeCard?.style.removeProperty("will-change");
    cards.forEach((card) => {
      card.classList.remove("is-tilting");
      card.style.setProperty("--card-tilt-x", "0deg");
      card.style.setProperty("--card-tilt-y", "0deg");
    });
    activeCard = null;
    tiltX = 0;
    tiltY = 0;
    targetX = 0;
    targetY = 0;
  };
  const enable = () => {
    if (listening) return;
    root.addEventListener("pointermove", onPointerMove, { passive: true });
    root.addEventListener("pointerleave", onPointerLeave, { passive: true });
    listening = true;
  };
  const disable = () => {
    if (listening) {
      root.removeEventListener("pointermove", onPointerMove);
      root.removeEventListener("pointerleave", onPointerLeave);
      listening = false;
    }
    clearTilt();
  };
  const onMotionChange = () => {
    if (reducedMotion.matches) disable();
    else enable();
  };

  if (reducedMotion.matches) disable();
  else enable();
  reducedMotion.addEventListener("change", onMotionChange);

  return () => {
    disable();
    reducedMotion.removeEventListener("change", onMotionChange);
    cards.forEach((card) => {
      card.classList.remove("depth-card", "is-tilting");
      card.style.removeProperty("will-change");
      card.style.removeProperty("--card-tilt-x");
      card.style.removeProperty("--card-tilt-y");
    });
  };
}
