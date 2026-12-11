const storageKey = "ecologica-motion-override";
const listeners = new Set();

function readOverride() {
  try {
    const stored = window.localStorage.getItem(storageKey);
    return stored === "full" || stored === "reduced" ? stored : null;
  } catch (error) {
    console.warn("No se pudo leer el ajuste de movimiento guardado.", error);
    return null;
  }
}

let override = readOverride();

function isReduced() {
  return override === "reduced";
}

function updateDocumentMode() {
  document.documentElement.dataset.motionMode = isReduced() ? "reduced" : "full";
}

function notify() {
  const event = { matches: isReduced() };
  listeners.forEach((listener) => listener(event));
}

export const motionPreference = {
  get matches() {
    return isReduced();
  },
  addEventListener(type, listener) {
    if (type === "change") listeners.add(listener);
  },
  removeEventListener(type, listener) {
    if (type === "change") listeners.delete(listener);
  },
};

updateDocumentMode();

export function initMotionControl() {
  const button = document.querySelector("#motion-mode-toggle");
  if (!button) return () => {};

  const render = () => {
    const reduced = isReduced();
    button.textContent = reduced ? "Activar animaciones" : "Reducir movimiento";
    button.setAttribute("aria-pressed", String(!reduced));
    button.setAttribute(
      "aria-label",
      reduced
        ? "Activar las animaciones de esta página"
        : "Reducir el movimiento de esta página",
    );
    button.title = button.getAttribute("aria-label");
  };
  const onClick = () => {
    override = isReduced() ? "full" : "reduced";
    try {
      window.localStorage.setItem(storageKey, override);
    } catch (error) {
      console.warn("No se pudo guardar el ajuste de movimiento; se aplicará durante esta sesión.", error);
    }
    updateDocumentMode();
    render();
    notify();
  };
  const onPreferenceChange = () => render();

  button.addEventListener("click", onClick);
  motionPreference.addEventListener("change", onPreferenceChange);
  render();

  return () => {
    button.removeEventListener("click", onClick);
    motionPreference.removeEventListener("change", onPreferenceChange);
  };
}
