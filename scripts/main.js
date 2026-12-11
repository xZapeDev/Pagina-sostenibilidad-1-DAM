import { initReveal, initReadingProgress, initCounters } from "./animations/scroll.js";
import { initCircularDiagram } from "./components/circular-diagram.js";
import { initDepthParallax } from "./components/depth-parallax.js";
import { initHabitSimulator } from "./components/habit-simulator.js";
import { initLearningExplorers } from "./components/learning-explorers.js";
import { initPlanet as initPlanetCanvas } from "./components/planet.js";
import { initProductControls } from "./components/product-controls.js";
import { initStory } from "./components/story.js";
import { initMotionControl, motionPreference } from "./components/motion-preference.js";

document.documentElement.classList.add("js");

function initCinematicNavigation() {
  const curtain = document.querySelector("#page-curtain");
  const curtainIndex = document.querySelector("#page-curtain-index");
  const curtainTitle = document.querySelector("#page-curtain-title");
  const curtainContent = document.querySelector(".page-curtain__content");
  const wave = document.querySelector(".page-curtain__wave");
  const announcer = document.querySelector("#page-transition-announcer");
  const stage = document.querySelector("#planet-stage");
  const modeToggle = document.querySelector("#journey-mode-toggle");
  const controls = document.querySelector("#presentation-controls");
  const previousButton = document.querySelector("#module-previous");
  const nextButton = document.querySelector("#module-next");
  const moduleStep = document.querySelector("#module-step");
  const modules = [...document.querySelectorAll("[data-story-scene]")];
  if (!modules.length) return () => {};

  const openingWave = "M0 -80 C220 30 380 -35 620 -10 C860 15 1120 55 1440 -45 L1440 1000 L0 1000 Z";
  const closingWave = "M0 -45 C220 55 380 -80 620 0 C860 75 1120 -20 1440 -20 L1440 1000 L0 1000 Z";
  let gsap = null;
  let transitionTimeline = null;
  let transitioning = false;
  let pendingNavigation = null;
  let disposed = false;

  const activeIndex = () => Math.max(0, modules.findIndex((module) => module.classList.contains("is-active")));
  const cleanLabel = (element) => element?.innerText
    .replace(/\s+/g, " ")
    .replace(/([,;:!?])(?=\S)/g, "$1 ")
    .trim();
  const renderModeControls = () => {
    const presentation = document.documentElement.dataset.viewMode === "presentation";
    if (modeToggle) {
      modeToggle.setAttribute("aria-pressed", String(presentation));
      modeToggle.innerHTML = `${presentation ? "Modo scroll continuo" : "Modo presentación"} <span aria-hidden="true">${presentation ? "↙" : "↗"}</span>`;
    }
    if (controls) controls.hidden = !presentation;
    if (moduleStep) moduleStep.textContent = `${String(activeIndex() + 1).padStart(2, "0")} / 05`;
    if (previousButton) previousButton.disabled = activeIndex() === 0;
    if (nextButton) nextButton.disabled = activeIndex() === modules.length - 1;
  };
  const setPresentationMode = (presentation) => {
    if (presentation) document.documentElement.dataset.viewMode = "presentation";
    else delete document.documentElement.dataset.viewMode;
    renderModeControls();
    document.dispatchEvent(new CustomEvent("eco-view-mode-change", { detail: { presentation } }));
  };
  const updateHistory = (target) => {
    if (!target?.id) return;
    const hash = `#${target.id}`;
    if (window.location.hash !== hash) window.history.pushState(null, "", hash);
  };
  const activateModule = (module) => {
    if (!module) return;
    const detail = { id: module.id, scene: module.dataset.storyScene };
    document.dispatchEvent(new CustomEvent("eco-activate-module", { detail }));
    if (stage) stage.dispatchEvent(new CustomEvent("planet-cinematic-transition", { detail }));
    renderModeControls();
  };
  const scrollToTarget = (target, duration = 0.9) => {
    if (target.id === "inicio" && document.documentElement.dataset.viewMode === "presentation") {
      setPresentationMode(false);
    }
    if (document.documentElement.dataset.viewMode === "presentation") {
      target.setAttribute("tabindex", "-1");
      target.focus({ preventScroll: true });
      return;
    }
    document.dispatchEvent(new CustomEvent("eco-scroll-to", { detail: { target, duration } }));
  };
  const nativeNavigate = (target, module, shouldUpdateHistory) => {
    if (module) activateModule(module);
    if (shouldUpdateHistory) updateHistory(target);
    if (announcer) {
      const index = module ? modules.indexOf(module) : activeIndex();
      const title = cleanLabel(module?.querySelector("h3")) || cleanLabel(target);
      announcer.textContent = target.id === "inicio"
        ? "Volviendo al inicio de Eco·lógica."
        : target.id === "viaje" ? "Abriendo el recorrido: Mira más cerca. Piensa en grande."
          : `Abriendo módulo ${index + 1}: ${title}`;
    }
    scrollToTarget(target, motionPreference.matches ? 0 : 0.75);
  };

  const navigate = async (target, module, shouldUpdateHistory = true) => {
    if (!target || disposed) return;
    if (transitioning) {
      pendingNavigation = { target, module, shouldUpdateHistory };
      return;
    }
    if (motionPreference.matches || !curtain || !gsap) {
      nativeNavigate(target, module, shouldUpdateHistory);
      return;
    }

    transitioning = true;
    const isHome = target.id === "inicio";
    const isJourney = target.id === "viaje";
    const index = isHome ? -1 : module ? modules.indexOf(module) : activeIndex();
    const destinationName = isHome ? "Volver al inicio"
      : isJourney ? "Mira más cerca. Piensa en grande."
        : cleanLabel(module?.querySelector("h3"))
      || cleanLabel(target.querySelector("h2"))
      || cleanLabel(target);
    if (curtainIndex) curtainIndex.textContent = isHome ? "00 / 05 — INICIO" : `${String(index + 1).padStart(2, "0")} / 05`;
    if (curtainTitle) curtainTitle.textContent = destinationName;
    if (announcer) {
      announcer.textContent = isHome
        ? "Volviendo al inicio de Eco·lógica."
        : isJourney ? `Abriendo el recorrido: ${destinationName}`
          : `Abriendo módulo ${index + 1}: ${destinationName}`;
    }
    curtain.setAttribute("aria-hidden", "false");
    curtain.dataset.active = "true";
    gsap.set(curtain, { yPercent: 103, autoAlpha: 1 });
    gsap.set(curtainContent, { y: 18, autoAlpha: 0 });
    if (wave) gsap.set(wave, { attr: { d: openingWave } });

    const entranceItems = isHome
      ? [...target.querySelectorAll(".hero__eyebrow, .hero__title-mask, .hero__intro, .hero__actions, .hero__note, .scroll-cue")]
      : isJourney
        ? [
          ...target.querySelectorAll(".planet-journey__intro, #planet-stage, .expedition-nav"),
          ...(module?.querySelectorAll(".eyebrow, h3, .journey-chapter__lead, .module-card") ?? []),
        ]
        : module ? [...module.querySelectorAll(".eyebrow, h3, .journey-chapter__lead, .module-card")] : [];
    const timeline = gsap.timeline({
      onComplete() {
        curtain.setAttribute("aria-hidden", "true");
        delete curtain.dataset.active;
        gsap.set(curtain, { yPercent: 103, autoAlpha: 0 });
        gsap.set(curtainContent, { clearProps: "all" });
        if (wave) gsap.set(wave, { attr: { d: openingWave } });
        if (entranceItems.length) gsap.set(entranceItems, { clearProps: "transform,opacity" });
        transitioning = false;
        transitionTimeline = null;
        const queuedNavigation = pendingNavigation;
        pendingNavigation = null;
        if (queuedNavigation && !disposed) {
          void navigate(queuedNavigation.target, queuedNavigation.module, queuedNavigation.shouldUpdateHistory);
        }
      },
    });
    transitionTimeline = timeline;
    timeline
      .to(curtain, { yPercent: 0, duration: 0.58, ease: "power4.inOut" })
      .to(curtainContent, { y: 0, autoAlpha: 1, duration: 0.24, ease: "power2.out" }, "-=0.18")
      .to(wave, { attr: { d: closingWave }, duration: 0.32, ease: "sine.inOut", yoyo: true, repeat: 1 }, "-=0.12")
      .add("covered")
      .add(() => {
        if (module) activateModule(module);
      }, "covered")
      .add(() => {
        if (shouldUpdateHistory) updateHistory(target);
        scrollToTarget(target);
      }, "covered+=0.08")
      .to(curtain, { yPercent: -103, duration: 0.62, ease: "power4.inOut" }, "covered+=0.42")
      .to(curtainContent, { y: -14, autoAlpha: 0, duration: 0.2, ease: "power2.in" }, "covered+=0.24")
      .fromTo(entranceItems, { y: 18, autoAlpha: 0 }, {
        y: 0,
        autoAlpha: 1,
        duration: 0.38,
        stagger: 0.04,
        ease: "power2.out",
        clearProps: "transform,opacity",
      }, "covered+=0.62");
  };

  const onDocumentClick = (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target instanceof Element ? event.target.closest('a[href^="#"]') : null;
    if (!link || link.target === "_blank") return;
    const target = document.getElementById(link.hash.slice(1));
    if (!target) return;
    const module = modules.find((item) => item === target);
    const isLandingTarget = target.id === "viaje" || target.id === "inicio";
    if (!module && !isLandingTarget) return;
    event.preventDefault();
    void navigate(target, module ?? modules[0]);
  };
  const onModeToggle = () => {
    const presentation = document.documentElement.dataset.viewMode !== "presentation";
    const module = modules[activeIndex()];
    setPresentationMode(presentation);
    window.requestAnimationFrame(() => {
      if (presentation) window.scrollTo(0, 0);
      void navigate(module, module, false);
    });
  };
  const onPrevious = () => {
    const index = activeIndex();
    if (index > 0) void navigate(modules[index - 1], modules[index - 1]);
  };
  const onNext = () => {
    const index = activeIndex();
    if (index < modules.length - 1) void navigate(modules[index + 1], modules[index + 1]);
  };
  const onModuleActive = () => renderModeControls();

  document.addEventListener("click", onDocumentClick);
  document.addEventListener("eco-module-active", onModuleActive);
  if (modeToggle) modeToggle.addEventListener("click", onModeToggle);
  if (previousButton) previousButton.addEventListener("click", onPrevious);
  if (nextButton) nextButton.addEventListener("click", onNext);
  renderModeControls();

  void import("gsap").then((module) => {
    if (!disposed) gsap = module.gsap ?? module.default;
  }).catch((error) => {
    console.warn("No se pudo cargar GSAP para las transiciones; se usará la navegación suave disponible.", error);
  });

  return () => {
    disposed = true;
    if (transitionTimeline) transitionTimeline.kill();
    if (curtain) {
      curtain.setAttribute("aria-hidden", "true");
      delete curtain.dataset.active;
    }
    document.removeEventListener("click", onDocumentClick);
    document.removeEventListener("eco-module-active", onModuleActive);
    if (modeToggle) modeToggle.removeEventListener("click", onModeToggle);
    if (previousButton) previousButton.removeEventListener("click", onPrevious);
    if (nextButton) nextButton.removeEventListener("click", onNext);
  };
}

const cleanupMotionControl = initMotionControl();
const cleanupCinematicNavigation = initCinematicNavigation();
initReveal();
initReadingProgress();
initCounters();
initCircularDiagram();
initHabitSimulator();
initLearningExplorers();
const cleanupDepthParallax = initDepthParallax();
const cleanupProductControls = initProductControls();
const cleanupStory = initStory();

let disposed = false;
let cleanupPlanet = () => {};
let cleanupProductInspector = () => {};
let cleanupScrollExperience = () => {};
let planetProgress = null;
let scrollDriverActive = false;
let planetController = {
  setProgress: () => {},
  setScrollDriver: () => {},
};
const onViewModeChange = (event) => {
  scrollDriverActive = !event.detail?.presentation;
  planetController.setScrollDriver(scrollDriverActive);
};
document.addEventListener("eco-view-mode-change", onViewModeChange);

const startThreePlanet = async () => {
  try {
    const { initPlanetWebGL } = await import("./components/planet-webgl.js");
    if (disposed) return;
    const controller = await initPlanetWebGL();
    if (disposed) {
      controller.cleanup();
      return;
    }
    planetController = controller;
    cleanupPlanet = () => planetController.cleanup();
    planetController.setScrollDriver(scrollDriverActive);
    if (planetProgress !== null) planetController.setProgress(planetProgress);
  } catch (error) {
    console.warn("Three.js no está disponible; se activa el globo Canvas 2D.", error);
    if (!disposed) {
      cleanupPlanet = initPlanetCanvas();
      const explorerButton = document.querySelector("#earth-explorer-open");
      if (explorerButton) explorerButton.hidden = true;
    }
  }
};

const startProductInspector = async () => {
  try {
    const { initProductInspector } = await import("./components/product-inspector-3d.js");
    if (!disposed) cleanupProductInspector = initProductInspector();
  } catch (error) {
    console.warn("No se pudo cargar el inspector 3D; se mantiene la selección descriptiva.", error);
    const inspector = document.querySelector("#product-inspector");
    if (!disposed && inspector) inspector.dataset.renderer = "fallback";
  }
};

const startScrollExperience = async () => {
  try {
    const { initScrollExperience } = await import("./components/scroll-experience.js");
    if (disposed) return;
    cleanupScrollExperience = initScrollExperience({
      setProgress(value) {
        planetProgress = value;
        planetController.setProgress(value);
      },
      setScrollDriver(active) {
        scrollDriverActive = active;
        planetController.setScrollDriver(active);
      },
    });
  } catch (error) {
    console.warn("GSAP/Lenis no están disponibles; se conserva el desplazamiento nativo.", error);
  }
};

void startThreePlanet();
void startProductInspector();
void startScrollExperience();

window.addEventListener("pagehide", () => {
  disposed = true;
  cleanupPlanet();
  cleanupProductInspector();
  cleanupScrollExperience();
  cleanupMotionControl();
  cleanupCinematicNavigation();
  document.removeEventListener("eco-view-mode-change", onViewModeChange);
  cleanupProductControls();
  cleanupDepthParallax();
  cleanupStory();
}, { once: true });
