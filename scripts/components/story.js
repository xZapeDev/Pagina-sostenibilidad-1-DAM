import { motionPreference as reducedMotion } from "./motion-preference.js";

const sceneContent = {
  foundations: {
    index: "01 / 05 — FUNDAMENTOS",
    title: "Sostenibilidad: un equilibrio vivo",
    copy: "Una mirada que conecta bienestar social, viabilidad económica y límites ambientales para pensar el desarrollo a largo plazo.",
    label: "Sistemas conectados",
  },
  risk: {
    index: "02 / 05 — PLANETA",
    title: "Los sistemas que nos sostienen",
    copy: "Clima, biodiversidad, contaminación y desigualdad se relacionan; comprender sus causas ayuda a diseñar respuestas justas.",
    label: "Presión planetaria",
  },
  ods: {
    index: "03 / 05 — AGENDA 2030",
    title: "Metas compartidas, acción local",
    copy: "Los Objetivos de Desarrollo Sostenible ofrecen un marco común para coordinar decisiones públicas, privadas y ciudadanas.",
    label: "Agenda compartida",
  },
  asg: {
    index: "04 / 05 — ORGANIZACIONES",
    title: "Transformar cómo producimos",
    copy: "Los criterios ambientales, sociales y de gobernanza convierten principios de sostenibilidad en decisiones, prácticas y rendición de cuentas.",
    label: "Transición productiva",
  },
  design: {
    index: "05 / 05 — CIRCULARIDAD",
    title: "Diseñar para cuidar el valor",
    copy: "Durabilidad, reparación y ciclos bien pensados pueden reducir presión sobre recursos y mantener productos y materiales útiles durante más tiempo.",
    label: "Diseño regenerativo",
  },
};

function animateTransition(update) {
  if (reducedMotion.matches) {
    update();
  } else {
    const stage = document.querySelector("#planet-stage");
    if (!stage) {
      update();
      return;
    }
    stage.dataset.transitioning = "true";
    window.requestAnimationFrame(() => {
      update();
      window.setTimeout(() => delete stage.dataset.transitioning, 560);
    });
  }
}

function initParticleDiagrams() {
  const diagrams = [...document.querySelectorAll("[data-particle-diagram]")];
  if (!diagrams.length) return () => {};

  const states = diagrams.map((diagram) => ({
    diagram,
    visible: false,
    frame: 0,
    progressByFlow: new Map(),
    lastTime: 0,
  }));
  const pathLengths = new WeakMap();

  const draw = (state, time = 0) => {
    const selectedModel = state.diagram.dataset.diagram;
    const groups = [...state.diagram.querySelectorAll(".particle-flow")]
      .filter((group) => !selectedModel || group.querySelector("[data-flow-path]")?.dataset.flowPath === selectedModel);

    groups.forEach((group, groupIndex) => {
      const path = group.querySelector("[data-flow-path]");
      const particles = [...group.querySelectorAll(".journey-particle")];
      if (!path || !particles.length) return;
      let length = pathLengths.get(path);
      if (length === undefined) {
        length = path.getTotalLength();
        pathLengths.set(path, length);
      }
      const startOffset = Number(path.dataset.flowStart || 0) * length;
      const flowKey = path.dataset.flowPath || `group-${groupIndex}`;
      const progress = state.progressByFlow.get(flowKey) ?? 0;
      particles.forEach((particle, particleIndex) => {
        const cyclePhase = (
          progress
          + groupIndex / groups.length
          + startOffset / length
          + particleIndex / particles.length
        ) % 1;
        const offset = cyclePhase * length;
        const point = path.getPointAtLength(offset);
        particle.setAttribute("cx", point.x.toFixed(2));
        particle.setAttribute("cy", point.y.toFixed(2));
        if (path.dataset.flowPath === "linear") {
          const edgeFade = Math.max(0, Math.min(1, cyclePhase / 0.12, (1 - cyclePhase) / 0.12));
          particle.setAttribute("opacity", edgeFade.toFixed(2));
        }
      });
    });

    if (!reducedMotion.matches && state.visible && !document.hidden) {
      const delta = state.lastTime ? Math.min(40, time - state.lastTime) : 16;
      state.lastTime = time;
      groups.forEach((group, groupIndex) => {
        const path = group.querySelector("[data-flow-path]");
        if (!path) return;
        let length = pathLengths.get(path);
        if (length === undefined) {
          length = path.getTotalLength();
          pathLengths.set(path, length);
        }
        const flowKey = path.dataset.flowPath || `group-${groupIndex}`;
        const progress = state.progressByFlow.get(flowKey) ?? 0;
        state.progressByFlow.set(flowKey, (progress + (delta * 0.05) / length) % 1);
      });
      state.frame = window.requestAnimationFrame((nextTime) => draw(state, nextTime));
    } else {
      state.frame = 0;
    }
  };

  const start = (state) => {
    if (!reducedMotion.matches && state.visible && !state.frame && !document.hidden) {
      state.frame = window.requestAnimationFrame((time) => draw(state, time));
    } else {
      draw(state);
    }
  };
  const onVisibility = () => states.forEach((state) => {
    if (document.hidden && state.frame) {
      window.cancelAnimationFrame(state.frame);
      state.frame = 0;
      state.lastTime = 0;
    } else {
      start(state);
    }
  });
  const onMotionChange = () => states.forEach((state) => {
    if (reducedMotion.matches && state.frame) {
      window.cancelAnimationFrame(state.frame);
      state.frame = 0;
      draw(state);
    } else {
      start(state);
    }
  });
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      const state = states.find((item) => item.diagram === entry.target);
      if (!state) return;
      state.visible = entry.isIntersecting;
      state.diagram.classList.toggle("is-in-view", state.visible);
      if (state.visible) {
        state.lastTime = 0;
        start(state);
      } else {
        if (state.frame) {
          window.cancelAnimationFrame(state.frame);
          state.frame = 0;
        }
        state.lastTime = 0;
      }
    });
  }, { threshold: 0.05 });

  const listeners = [];
  states.forEach((state) => {
    observer.observe(state.diagram);
    const onChange = () => {
      state.lastTime = 0;
      start(state);
    };
    state.diagram.addEventListener("diagramchange", onChange);
    listeners.push(() => {
      state.diagram.removeEventListener("diagramchange", onChange);
    });
  });
  document.addEventListener("visibilitychange", onVisibility);
  reducedMotion.addEventListener("change", onMotionChange);

  return () => {
    observer.disconnect();
    states.forEach((state) => {
      if (state.frame) window.cancelAnimationFrame(state.frame);
    });
    listeners.forEach((remove) => remove());
    document.removeEventListener("visibilitychange", onVisibility);
    reducedMotion.removeEventListener("change", onMotionChange);
  };
}

export function initStory() {
  const stage = document.querySelector("#planet-stage");
  const title = document.querySelector("#planet-scene-title");
  const copy = document.querySelector("#planet-scene-copy");
  const index = document.querySelector("#planet-scene-index");
  const status = document.querySelector("#planet-scene-status");
  const chapters = [...document.querySelectorAll("[data-story-scene]")];
  const navLinks = [...document.querySelectorAll(".expedition-nav a")];
  if (!stage || !title || !copy || !index || !chapters.length) return () => {};

  let activeScene = chapters.find((chapter) => chapter.classList.contains("is-active"))?.dataset.storyScene
    ?? chapters[0].dataset.storyScene;
  let sceneFrame = 0;
  const activate = (chapter) => {
    const scene = chapter.dataset.storyScene;
    const content = sceneContent[scene];
    if (!content || scene === activeScene) return;
    activeScene = scene;

    animateTransition(() => {
      stage.dataset.scene = scene;
      stage.dispatchEvent(new CustomEvent("planet-scene-change"));
      title.textContent = content.title;
      copy.textContent = content.copy;
      index.textContent = content.index;
      if (status) status.textContent = content.label;
      chapters.forEach((item) => item.classList.toggle("is-active", item === chapter));
      navLinks.forEach((link) => {
        if (link.hash === `#${chapter.id}`) link.setAttribute("aria-current", "step");
        else link.removeAttribute("aria-current");
      });
      document.dispatchEvent(new CustomEvent("eco-module-active", {
        detail: { id: chapter.id, scene },
      }));
    });
  };

  const updateActiveChapter = () => {
    sceneFrame = 0;
    if (document.documentElement.dataset.viewMode === "presentation") return;
    const center = window.innerHeight * 0.5;
    const chapter = chapters.reduce((closest, candidate) => {
      const bounds = candidate.getBoundingClientRect();
      const distance = center < bounds.top ? bounds.top - center : center > bounds.bottom ? center - bounds.bottom : 0;
      return !closest || distance < closest.distance ? { element: candidate, distance } : closest;
    }, null);
    if (chapter) activate(chapter.element);
  };
  const onRequestedActivation = (event) => {
    const chapter = chapters.find((item) => item.id === event.detail?.id
      || item.dataset.storyScene === event.detail?.scene);
    if (chapter) activate(chapter);
  };
  const scheduleActiveChapter = () => {
    if (!sceneFrame) sceneFrame = window.requestAnimationFrame(updateActiveChapter);
  };
  document.addEventListener("eco-activate-module", onRequestedActivation);
  window.addEventListener("scroll", scheduleActiveChapter, { passive: true });
  window.addEventListener("resize", scheduleActiveChapter, { passive: true });
  chapters[0].classList.add("is-active");
  navLinks[0]?.setAttribute("aria-current", "step");
  updateActiveChapter();

  const cleanupParticles = initParticleDiagrams();
  return () => {
    if (sceneFrame) window.cancelAnimationFrame(sceneFrame);
    document.removeEventListener("eco-activate-module", onRequestedActivation);
    window.removeEventListener("scroll", scheduleActiveChapter);
    window.removeEventListener("resize", scheduleActiveChapter);
    cleanupParticles();
  };
}
