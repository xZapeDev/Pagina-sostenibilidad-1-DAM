import { motionPreference as reducedMotion } from "./motion-preference.js";

const landmasses = [
  [[-168, 64], [-158, 69], [-143, 70], [-133, 62], [-128, 55], [-124, 49], [-126, 41], [-122, 34], [-116, 31], [-110, 28], [-105, 23], [-97, 18], [-91, 18], [-87, 12], [-82, 9], [-78, 8], [-80, 19], [-76, 25], [-81, 31], [-80, 36], [-73, 41], [-67, 45], [-61, 50], [-58, 55], [-68, 59], [-78, 61], [-91, 68], [-108, 72], [-128, 72], [-145, 69], [-157, 67]],
  [[-81, 12], [-76, 8], [-70, 10], [-65, 6], [-59, 2], [-52, -2], [-47, -11], [-44, -20], [-49, -31], [-54, -39], [-62, -49], [-70, -55], [-75, -43], [-78, -27], [-80, -10]],
  [[-17, 36], [-7, 37], [1, 34], [10, 37], [20, 33], [28, 31], [34, 22], [40, 12], [43, 1], [41, -11], [36, -22], [31, -30], [18, -35], [10, -34], [1, -28], [-8, -18], [-15, -3], [-17, 13]],
  [[-11, 36], [-9, 43], [-10, 50], [-7, 55], [0, 58], [9, 56], [16, 60], [22, 67], [31, 70], [43, 72], [58, 69], [73, 72], [87, 70], [100, 69], [112, 63], [125, 55], [138, 52], [151, 59], [164, 58], [173, 53], [166, 47], [155, 50], [146, 44], [140, 38], [130, 34], [124, 26], [119, 18], [111, 20], [106, 10], [101, 2], [95, 10], [91, 22], [82, 21], [75, 8], [68, 10], [65, 23], [58, 25], [52, 30], [44, 33], [40, 39], [35, 46], [29, 42], [26, 35], [18, 37], [12, 41], [5, 36], [-3, 35]],
  [[112, -11], [117, -19], [125, -23], [132, -20], [137, -25], [145, -28], [153, -34], [151, -40], [145, -43], [136, -39], [129, -34], [119, -31], [114, -22]],
  [[-53, 60], [-50, 67], [-45, 73], [-41, 79], [-33, 82], [-25, 78], [-28, 70], [-37, 62], [-45, 59]],
  [[47, -13], [50, -16], [51, -22], [49, -28], [45, -25], [44, -18]],
  [[130, 32], [136, 34], [141, 38], [145, 42], [142, 45], [137, 43], [133, 38]],
];

const sceneOrder = ["foundations", "risk", "ods", "asg", "design"];
const sceneColors = [
  { ocean: [62, 91, 87], land: [155, 159, 119], haze: [179, 153, 113] },
  { ocean: [61, 77, 82], land: [130, 133, 111], haze: [179, 124, 99] },
  { ocean: [45, 99, 104], land: [155, 177, 133], haze: [137, 177, 157] },
  { ocean: [39, 105, 88], land: [171, 192, 129], haze: [150, 187, 124] },
  { ocean: [29, 119, 95], land: [205, 220, 149], haze: [190, 218, 130] },
];

function color(rgb, alpha) {
  return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha})`;
}

function mixColor(from, to, amount) {
  return from.map((value, index) => Math.round(value + (to[index] - value) * amount));
}

function seededPoints(count) {
  let seed = 7241;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  return Array.from({ length: count }, () => ({
    x: random(),
    y: random(),
    size: 0.45 + random() * 1.35,
    phase: random() * Math.PI * 2,
  }));
}

export function initPlanet() {
  const canvas = document.querySelector("#planet-canvas-fallback") ?? document.querySelector("#planet-canvas");
  const stage = document.querySelector("#planet-stage");
  const pauseButton = document.querySelector("#planet-pause");
  if (!canvas || !stage) return () => {};
  canvas.hidden = false;
  canvas.removeAttribute("aria-hidden");
  canvas.setAttribute("role", "group");
  canvas.setAttribute("tabindex", "0");
  canvas.setAttribute("aria-label", "Globo terrestre interactivo. Arrastra para girarlo o usa las teclas de flecha.");
  const webglCanvas = document.querySelector("#planet-canvas");
  if (webglCanvas && webglCanvas !== canvas) webglCanvas.hidden = true;

  const context = canvas.getContext("2d", { alpha: false });
  if (!context) return () => {};

  const stars = seededPoints(68);
  let width = 1;
  let height = 1;
  let pixelRatio = 1;
  let frameId = 0;
  let lastFrame = 0;
  let spinBoostUntil = 0;
  let inView = false;
  let paused = false;
  let disposed = false;
  let dragging = false;
  let dragPointerId = null;
  let dragRotation = 0;
  let lastDragX = 0;
  let lastDragY = 0;
  let rotation = 0;
  let scrollRotation = 0;
  let sceneBlend = 0;
  let targetBlend = 0;
  let pointerX = 0;
  let pointerY = 0;
  let pointerTargetX = 0;
  let pointerTargetY = 0;

  const resize = () => {
    const bounds = stage.getBoundingClientRect();
    width = Math.max(1, bounds.width);
    height = Math.max(1, bounds.height);
    pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    draw(performance.now(), 0);
  };

  const project = (longitude, latitude, centerX, centerY, radius, angle, tilt) => {
    const lon = (longitude * Math.PI) / 180 + angle;
    const lat = (latitude * Math.PI) / 180;
    const cosLat = Math.cos(lat);
    const rawX = cosLat * Math.sin(lon);
    const rawY = Math.sin(lat);
    const depth = cosLat * Math.cos(lon);
    const y = rawY * Math.cos(tilt) - depth * Math.sin(tilt);
    const z = rawY * Math.sin(tilt) + depth * Math.cos(tilt);
    return { x: centerX + rawX * radius, y: centerY - y * radius, z };
  };

  const drawGeoLine = (coordinates, centerX, centerY, radius, angle, tilt) => {
    let drawing = false;
    context.beginPath();
    coordinates.forEach(([longitude, latitude]) => {
      const point = project(longitude, latitude, centerX, centerY, radius, angle, tilt);
      if (point.z > 0) {
        if (!drawing) context.moveTo(point.x, point.y);
        else context.lineTo(point.x, point.y);
        drawing = true;
      } else {
        drawing = false;
      }
    });
    context.stroke();
  };

  const drawLand = (coordinates, centerX, centerY, radius, angle, tilt, fill) => {
    let points = [];
    const segments = [];
    for (let index = 0; index <= coordinates.length; index += 1) {
      const [longitude, latitude] = coordinates[index % coordinates.length];
      const point = project(longitude, latitude, centerX, centerY, radius, angle, tilt);
      if (point.z > 0) {
        points.push(point);
      } else if (points.length > 2) {
        segments.push(points);
        points = [];
      } else {
        points = [];
      }
    }
    if (points.length > 2) segments.push(points);

    segments.forEach((segment) => {
      context.beginPath();
      context.moveTo(segment[0].x, segment[0].y);
      segment.slice(1).forEach((point) => context.lineTo(point.x, point.y));
      context.closePath();
      context.fillStyle = fill;
      context.fill();
      context.strokeStyle = "rgba(241, 238, 203, 0.28)";
      context.lineWidth = 0.8;
      context.stroke();
    });
  };

  const draw = (now, delta = 16) => {
    if (disposed) return;
    const sceneIndex = sceneOrder.indexOf(stage.dataset.scene);
    targetBlend = sceneIndex < 0 ? 0 : sceneIndex;
    if (paused || reducedMotion.matches) {
      sceneBlend = targetBlend;
    } else {
      sceneBlend += (targetBlend - sceneBlend) * 0.045;
      pointerX += (pointerTargetX - pointerX) * 0.035;
      pointerY += (pointerTargetY - pointerY) * 0.035;
      rotation += (scrollRotation + dragRotation + pointerX * 0.55 - rotation) * 0.025;
      const sceneSpeed = stage.dataset.scene === "risk" || stage.dataset.scene === "design" ? 0.00008 : 0.000035;
      rotation += delta * (sceneSpeed + (now < spinBoostUntil ? 0.0003 : 0));
    }

    const fromIndex = Math.min(sceneColors.length - 1, Math.floor(sceneBlend));
    const toIndex = Math.min(sceneColors.length - 1, fromIndex + 1);
    const blend = sceneBlend - fromIndex;
    const fromPalette = sceneColors[fromIndex];
    const toPalette = sceneColors[toIndex];
    const palette = {
      ocean: mixColor(fromPalette.ocean, toPalette.ocean, blend),
      land: mixColor(fromPalette.land, toPalette.land, blend),
      haze: mixColor(fromPalette.haze, toPalette.haze, blend),
    };

    context.clearRect(0, 0, width, height);
    const backdrop = context.createRadialGradient(width * 0.5, height * 0.42, 0, width * 0.5, height * 0.42, Math.max(width, height) * 0.72);
    backdrop.addColorStop(0, "#183d39");
    backdrop.addColorStop(0.55, "#102e2d");
    backdrop.addColorStop(1, "#0b201f");
    context.fillStyle = backdrop;
    context.fillRect(0, 0, width, height);

    stars.forEach((star) => {
      const twinkle = 0.35 + (Math.sin(now * 0.0008 + star.phase) + 1) * 0.2;
      context.beginPath();
      context.arc(star.x * width, star.y * height, star.size, 0, Math.PI * 2);
      context.fillStyle = `rgba(226, 238, 206, ${reducedMotion.matches ? 0.55 : twinkle})`;
      context.fill();
    });

    const centerX = width * 0.5 + pointerX * 8;
    const centerY = height * 0.42 + pointerY * 7;
    const radius = Math.max(72, Math.min(width * 0.42, height * 0.345));
    const tilt = -0.08 + pointerY * 0.09;

    context.save();
    context.beginPath();
    context.ellipse(centerX, centerY, radius * 1.18, radius * 1.12, -0.25, 0, Math.PI * 2);
    context.strokeStyle = "rgba(201, 222, 181, 0.2)";
    context.lineWidth = 1;
    context.stroke();
    context.beginPath();
    context.ellipse(centerX, centerY, radius * 1.27, radius * 0.62, 0.4, 0, Math.PI * 2);
    context.strokeStyle = "rgba(183, 210, 170, 0.12)";
    context.stroke();

    context.beginPath();
    context.arc(centerX, centerY, radius, 0, Math.PI * 2);
    context.clip();
    const oceanGradient = context.createRadialGradient(centerX - radius * 0.32, centerY - radius * 0.38, radius * 0.05, centerX, centerY, radius * 1.1);
    oceanGradient.addColorStop(0, color(mixColor(palette.ocean, [190, 204, 167], 0.47), 1));
    oceanGradient.addColorStop(0.52, color(palette.ocean, 1));
    oceanGradient.addColorStop(1, "#102d30");
    context.fillStyle = oceanGradient;
    context.fillRect(centerX - radius, centerY - radius, radius * 2, radius * 2);

    const landGradient = context.createLinearGradient(centerX - radius, centerY - radius, centerX + radius, centerY + radius);
    landGradient.addColorStop(0, color(mixColor(palette.land, [236, 218, 164], 0.38), 0.96));
    landGradient.addColorStop(1, color(mixColor(palette.land, [60, 106, 76], 0.35), 0.95));
    landmasses.forEach((landmass) => drawLand(landmass, centerX, centerY, radius, rotation, tilt, landGradient));

    context.lineWidth = 0.7;
    context.strokeStyle = "rgba(208, 227, 197, 0.18)";
    for (let latitude = -60; latitude <= 60; latitude += 30) {
      const coordinates = [];
      for (let longitude = -180; longitude <= 180; longitude += 4) coordinates.push([longitude, latitude]);
      drawGeoLine(coordinates, centerX, centerY, radius, rotation, tilt);
    }
    for (let longitude = -150; longitude <= 180; longitude += 30) {
      const coordinates = [];
      for (let latitude = -88; latitude <= 88; latitude += 3) coordinates.push([longitude, latitude]);
      drawGeoLine(coordinates, centerX, centerY, radius, rotation, tilt);
    }

    for (let cloud = 0; cloud < 3; cloud += 1) {
      const longitude = ((now * 0.0006 + cloud * 125) % 360) - 180;
      const latitude = 22 * Math.sin(now * 0.00018 + cloud * 2.2);
      const point = project(longitude, latitude, centerX, centerY, radius, rotation, tilt);
      if (point.z <= 0) continue;
      context.beginPath();
      context.ellipse(point.x, point.y, radius * 0.12, radius * 0.025, -0.2, 0, Math.PI * 2);
      context.fillStyle = "rgba(230, 239, 218, 0.13)";
      context.fill();
    }

    const edge = context.createRadialGradient(centerX - radius * 0.12, centerY - radius * 0.2, radius * 0.28, centerX, centerY, radius * 1.02);
    edge.addColorStop(0.55, "rgba(6, 23, 24, 0)");
    edge.addColorStop(1, "rgba(4, 18, 19, 0.68)");
    context.fillStyle = edge;
    context.fillRect(centerX - radius, centerY - radius, radius * 2, radius * 2);
    context.restore();

    context.beginPath();
    context.arc(centerX, centerY, radius + 1.5, 0, Math.PI * 2);
    context.strokeStyle = color(palette.haze, 0.63 + Math.min(1, sceneBlend / (sceneOrder.length - 1)) * 0.2);
    context.lineWidth = 2;
    context.shadowColor = color(palette.haze, 0.7);
    context.shadowBlur = 22;
    context.stroke();
    context.shadowBlur = 0;

    stars.slice(0, 12).forEach((particle, index) => {
      const angle = now * 0.00013 + particle.phase + rotation * 0.16;
      const orbit = radius * (1.1 + (index % 4) * 0.065);
      const x = centerX + Math.cos(angle) * orbit;
      const y = centerY + Math.sin(angle) * orbit * 0.42;
      context.beginPath();
      context.arc(x, y, particle.size * 0.8, 0, Math.PI * 2);
      context.fillStyle = color(palette.haze, 0.65);
      context.fill();
    });
  };

  const animate = (now) => {
    frameId = 0;
    if (disposed || !inView || paused || reducedMotion.matches || document.hidden) return;
    const delta = lastFrame ? Math.min(40, now - lastFrame) : 16;
    lastFrame = now;
    draw(now, delta);
    frameId = window.requestAnimationFrame(animate);
  };

  const start = () => {
    if (frameId || disposed || !inView || paused || reducedMotion.matches || document.hidden) return;
    lastFrame = 0;
    frameId = window.requestAnimationFrame(animate);
  };

  const stop = () => {
    if (!frameId) return;
    window.cancelAnimationFrame(frameId);
    frameId = 0;
    lastFrame = 0;
  };

  const onPointerMove = (event) => {
    if (dragging && event.pointerId === dragPointerId) {
      const bounds = stage.getBoundingClientRect();
      const deltaX = event.clientX - lastDragX;
      const deltaY = event.clientY - lastDragY;
      const dragStep = deltaX * 0.006;
      dragRotation += dragStep;
      rotation += dragStep;
      pointerY = Math.max(-1, Math.min(1, pointerY + (deltaY / bounds.height) * 0.7));
      pointerTargetY = pointerY;
      lastDragX = event.clientX;
      lastDragY = event.clientY;
      if (reducedMotion.matches || paused) draw(performance.now(), 0);
      else start();
      return;
    }
    if (reducedMotion.matches) return;
    const bounds = stage.getBoundingClientRect();
    pointerTargetX = ((event.clientX - bounds.left) / bounds.width - 0.5) * 2;
    pointerTargetY = ((event.clientY - bounds.top) / bounds.height - 0.5) * 2;
    start();
  };
  const onPointerDown = (event) => {
    if (!event.isPrimary || (event.pointerType === "mouse" && event.button !== 0)) return;
    if (event.target.closest("button, a")) return;
    dragging = true;
    dragPointerId = event.pointerId;
    lastDragX = event.clientX;
    lastDragY = event.clientY;
    stage.dataset.dragging = "true";
    stage.setPointerCapture(event.pointerId);
  };
  const onPointerUp = (event) => {
    if (!dragging || event.pointerId !== dragPointerId) return;
    dragging = false;
    dragPointerId = null;
    delete stage.dataset.dragging;
    if (stage.hasPointerCapture(event.pointerId)) stage.releasePointerCapture(event.pointerId);
    if (!reducedMotion.matches && !paused) start();
  };
  const onPointerLeave = () => {
    if (dragging) return;
    pointerTargetX = 0;
    pointerTargetY = 0;
    if (reducedMotion.matches) draw(performance.now(), 0);
  };
  const onKeyDown = (event) => {
    const step = 0.12;
    const movement = {
      ArrowLeft: [step, 0],
      ArrowRight: [-step, 0],
      ArrowUp: [0, step],
      ArrowDown: [0, -step],
    }[event.key];
    if (!movement) return;
    event.preventDefault();
    const dragStep = movement[0];
    dragRotation += dragStep;
    rotation += dragStep;
    pointerY = Math.max(-1, Math.min(1, pointerY + movement[1]));
    pointerTargetY = pointerY;
    if (reducedMotion.matches || paused) draw(performance.now(), 0);
    else start();
  };
  const onSceneChange = () => {
    if (reducedMotion.matches || paused) draw(performance.now(), 0);
    else start();
  };
  const onCinematicTransition = () => {
    if (reducedMotion.matches) return;
    spinBoostUntil = performance.now() + 360;
    start();
  };
  const onScroll = () => {
    if (reducedMotion.matches) return;
    scrollRotation = Math.min(window.scrollY * 0.00016, Math.PI * 1.35);
    start();
  };
  const onVisibilityChange = () => {
    if (document.hidden) stop();
    else start();
  };
  const onMotionChange = () => {
    if (reducedMotion.matches) {
      scrollRotation = 0;
      pointerTargetX = 0;
      pointerTargetY = 0;
      stop();
      if (pauseButton) {
        pauseButton.disabled = true;
        pauseButton.setAttribute("aria-label", "Animación pausada por preferencia de movimiento reducido");
        pauseButton.querySelector("[data-pause-icon]").textContent = "–";
      }
      draw(performance.now(), 0);
    } else {
      if (pauseButton) {
        pauseButton.disabled = false;
        pauseButton.setAttribute("aria-label", paused ? "Reanudar animación del planeta" : "Pausar animación del planeta");
        pauseButton.querySelector("[data-pause-icon]").textContent = paused ? "▶" : "Ⅱ";
      }
      start();
    }
  };
  const onPause = () => {
    paused = !paused;
    pauseButton.setAttribute("aria-pressed", String(paused));
    pauseButton.setAttribute("aria-label", paused ? "Reanudar animación del planeta" : "Pausar animación del planeta");
    pauseButton.querySelector("[data-pause-icon]").textContent = paused ? "▶" : "Ⅱ";
    stage.dataset.paused = String(paused);
    if (paused) {
      stop();
      draw(performance.now(), 0);
    } else {
      start();
    }
  };

  const visibilityObserver = new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    if (inView) start();
    else stop();
  }, { threshold: 0.04 });
  visibilityObserver.observe(stage);
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(stage);
  stage.addEventListener("pointerdown", onPointerDown);
  stage.addEventListener("pointermove", onPointerMove, { passive: true });
  stage.addEventListener("pointerup", onPointerUp);
  stage.addEventListener("pointercancel", onPointerUp);
  stage.addEventListener("lostpointercapture", onPointerUp);
  stage.addEventListener("pointerleave", onPointerLeave, { passive: true });
  canvas.addEventListener("keydown", onKeyDown);
  stage.addEventListener("planet-scene-change", onSceneChange);
  stage.addEventListener("planet-cinematic-transition", onCinematicTransition);
  window.addEventListener("scroll", onScroll, { passive: true });
  document.addEventListener("visibilitychange", onVisibilityChange);
  reducedMotion.addEventListener("change", onMotionChange);
  if (pauseButton) pauseButton.addEventListener("click", onPause);
  resize();
  onScroll();
  onMotionChange();

  return () => {
    disposed = true;
    stop();
    visibilityObserver.disconnect();
    resizeObserver.disconnect();
    stage.removeEventListener("pointerdown", onPointerDown);
    stage.removeEventListener("pointermove", onPointerMove);
    stage.removeEventListener("pointerup", onPointerUp);
    stage.removeEventListener("pointercancel", onPointerUp);
    stage.removeEventListener("lostpointercapture", onPointerUp);
    stage.removeEventListener("pointerleave", onPointerLeave);
    canvas.removeEventListener("keydown", onKeyDown);
    stage.removeEventListener("planet-scene-change", onSceneChange);
    stage.removeEventListener("planet-cinematic-transition", onCinematicTransition);
    window.removeEventListener("scroll", onScroll);
    document.removeEventListener("visibilitychange", onVisibilityChange);
    reducedMotion.removeEventListener("change", onMotionChange);
    if (pauseButton) pauseButton.removeEventListener("click", onPause);
  };
}
