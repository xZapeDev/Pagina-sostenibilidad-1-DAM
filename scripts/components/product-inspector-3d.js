import * as THREE from "three";
import { gsap } from "gsap";
import { motionPreference as reducedMotion } from "./motion-preference.js";

function makeMaterial(color, options = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.42, metalness: 0.12, ...options });
}

function createBottle() {
  const group = new THREE.Group();
  const body = makeMaterial("#7ba98a", { metalness: 0.05, roughness: 0.25, transparent: true, opacity: 0.88 });
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.39, 1.02, 40), body);
  glass.position.y = -0.02;
  group.add(glass);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.2, 32), makeMaterial("#c7d7b4"));
  neck.position.y = 0.59;
  group.add(neck);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.17, 32), makeMaterial("#35594b", { metalness: 0.35 }));
  cap.position.y = 0.77;
  group.add(cap);
  const base = new THREE.Mesh(new THREE.TorusGeometry(0.37, 0.025, 8, 40), makeMaterial("#d8e2c5"));
  base.rotation.x = Math.PI / 2;
  base.position.y = -0.53;
  group.add(base);
  return group;
}

function createLamp() {
  const group = new THREE.Group();
  const ceramic = makeMaterial("#c5d4ad");
  const dark = makeMaterial("#34564a", { metalness: 0.42, roughness: 0.28 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.46, 0.13, 48), dark);
  base.position.y = -0.58;
  group.add(base);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.07, 0.72, 24), dark);
  stem.position.y = -0.14;
  group.add(stem);
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.58, 0.46, 48, 1, true), ceramic);
  shade.position.y = 0.47;
  group.add(shade);
  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.13, 24, 16),
    makeMaterial("#f2d89a", { emissive: "#c7964f", emissiveIntensity: 0.55 }),
  );
  bulb.position.y = 0.24;
  group.add(bulb);
  return group;
}

function createCrate() {
  const group = new THREE.Group();
  const frame = makeMaterial("#9a7958");
  const panel = makeMaterial("#c8b18b", { roughness: 0.78 });
  const shell = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.9, 0.82), makeMaterial("#8fa98a", { transparent: true, opacity: 0.2 }));
  group.add(shell);
  const edges = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(1.16, 0.91, 0.83)),
    new THREE.LineBasicMaterial({ color: "#d8d1b4" }),
  );
  group.add(edges);
  for (let index = 0; index < 4; index += 1) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.075, 0.035), index % 2 ? panel : frame);
    slat.position.set(0, -0.25 + index * 0.17, 0.43);
    group.add(slat);
    const backSlat = slat.clone();
    backSlat.position.z = -0.43;
    group.add(backSlat);
  }
  const sideRail = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.88, 0.82), frame);
  for (const x of [-0.56, 0.56]) {
    const rail = sideRail.clone();
    rail.position.x = x;
    group.add(rail);
  }
  return group;
}

const productModels = {
  bottle: { make: createBottle, camera: [0.2, 0.65, 3.2], target: [0, 0.1, 0], scale: 1 },
  lamp: { make: createLamp, camera: [-0.72, 0.9, 3.8], target: [0, 0.05, 0], scale: 1.12 },
  crate: { make: createCrate, camera: [0.65, 0.4, 3.15], target: [0, -0.03, 0], scale: 1.05 },
};

function disposeModel(group) {
  group.traverse((object) => {
    object.geometry?.dispose();
    if (Array.isArray(object.material)) object.material.forEach((material) => material.dispose());
    else object.material?.dispose();
  });
}

export function initProductInspector() {
  const inspector = document.querySelector("#product-inspector");
  const canvas = document.querySelector("#product-canvas");
  const viewport = document.querySelector(".product-inspector__viewport");
  if (!inspector || !canvas || !viewport) return () => {};

  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 50);
  const target = new THREE.Vector3(0, 0.1, 0);
  camera.position.set(0.2, 0.65, 3.2);
  camera.lookAt(target);
  scene.add(new THREE.HemisphereLight("#e8f0d7", "#20392f", 2.2));
  const keyLight = new THREE.DirectionalLight("#f4f0dc", 3.2);
  keyLight.position.set(-2.5, 3.8, 4);
  scene.add(keyLight);
  const rimLight = new THREE.DirectionalLight("#86c5a0", 2);
  rimLight.position.set(3, 0.4, -2);
  scene.add(rimLight);

  const ground = new THREE.Mesh(
    new THREE.CircleGeometry(1.6, 48),
    new THREE.MeshBasicMaterial({ color: "#73927b", transparent: true, opacity: 0.13 }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.7;
  scene.add(ground);

  let currentModel = null;
  let frame = 0;
  let lastTime = 0;
  let visible = false;
  let disposed = false;
  let dragging = false;
  let lastPointerX = 0;
  let lastPointerY = 0;
  let cameraFlight;

  const render = () => {
    if (!disposed) renderer.render(scene, camera);
  };
  const resize = () => {
    const bounds = viewport.getBoundingClientRect();
    const width = Math.max(1, bounds.width);
    const height = Math.max(1, bounds.height);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    render();
  };
  const animate = (time) => {
    frame = 0;
    if (disposed || !visible || reducedMotion.matches || document.hidden) return;
    const delta = lastTime ? Math.min(40, time - lastTime) : 16;
    lastTime = time;
    if (currentModel && !dragging) currentModel.rotation.y += delta * 0.00018;
    render();
    frame = window.requestAnimationFrame(animate);
  };
  const start = () => {
    if (!frame && !disposed && visible && !reducedMotion.matches && !document.hidden) {
      lastTime = 0;
      frame = window.requestAnimationFrame(animate);
    } else {
      render();
    }
  };
  const stop = () => {
    if (!frame) return;
    window.cancelAnimationFrame(frame);
    frame = 0;
    lastTime = 0;
  };
  const changeProduct = (event) => {
    const productId = event.detail?.productId ?? inspector.dataset.product;
    const product = productModels[productId];
    if (!product) return;

    if (currentModel) {
      const previous = currentModel;
      currentModel = null;
      gsap.killTweensOf(previous.scale);
      if (reducedMotion.matches) {
        scene.remove(previous);
        disposeModel(previous);
      } else {
        gsap.to(previous.scale, {
          x: 0.72,
          y: 0.72,
          z: 0.72,
          duration: 0.24,
          ease: "power2.in",
          onComplete: () => {
            scene.remove(previous);
            disposeModel(previous);
          },
        });
      }
    }

    currentModel = product.make();
    currentModel.scale.setScalar(reducedMotion.matches ? product.scale : product.scale * 0.72);
    scene.add(currentModel);

    const [x, y, z] = product.camera;
    const [targetX, targetY, targetZ] = product.target;
    cameraFlight?.kill();
    if (reducedMotion.matches) {
      camera.position.set(x, y, z);
      target.set(targetX, targetY, targetZ);
      currentModel.scale.setScalar(product.scale);
    } else {
      cameraFlight = gsap.timeline({ defaults: { duration: 1.05, ease: "power3.inOut" } });
      cameraFlight.to(camera.position, { x, y, z }, 0);
      cameraFlight.to(target, { x: targetX, y: targetY, z: targetZ, onUpdate: () => camera.lookAt(target) }, 0);
      gsap.to(currentModel.scale, { x: product.scale, y: product.scale, z: product.scale, duration: 0.65, ease: "back.out(1.5)" });
    }
    camera.lookAt(target);
    start();
  };
  const onPointerDown = (event) => {
    if (reducedMotion.matches || event.pointerType === "touch") return;
    dragging = true;
    lastPointerX = event.clientX;
    lastPointerY = event.clientY;
    canvas.setPointerCapture(event.pointerId);
  };
  const onPointerMove = (event) => {
    if (!dragging || !currentModel) return;
    currentModel.rotation.y += (event.clientX - lastPointerX) * 0.008;
    currentModel.rotation.x += (event.clientY - lastPointerY) * 0.004;
    lastPointerX = event.clientX;
    lastPointerY = event.clientY;
    render();
  };
  const onPointerUp = () => { dragging = false; };
  const onVisibilityChange = () => {
    if (document.hidden) stop();
    else start();
  };
  const onMotionChange = () => {
    if (!reducedMotion.matches) {
      start();
      return;
    }
    stop();
    cameraFlight?.kill();
    const product = productModels[inspector.dataset.product];
    if (product) {
      camera.position.set(...product.camera);
      target.set(...product.target);
      if (currentModel) {
        gsap.killTweensOf(currentModel.scale);
        currentModel.scale.setScalar(product.scale);
      }
      camera.lookAt(target);
    }
    render();
  };

  const visibilityObserver = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) start();
    else stop();
  }, { threshold: 0.05 });
  const resizeObserver = new ResizeObserver(resize);
  visibilityObserver.observe(viewport);
  resizeObserver.observe(viewport);
  inspector.addEventListener("productchange", changeProduct);
  canvas.addEventListener("pointerdown", onPointerDown);
  canvas.addEventListener("pointermove", onPointerMove);
  canvas.addEventListener("pointerup", onPointerUp);
  canvas.addEventListener("pointercancel", onPointerUp);
  document.addEventListener("visibilitychange", onVisibilityChange);
  reducedMotion.addEventListener("change", onMotionChange);
  inspector.dataset.renderer = "webgl";
  resize();
  changeProduct({ detail: { productId: inspector.dataset.product || "bottle" } });

  return () => {
    disposed = true;
    stop();
    cameraFlight?.kill();
    visibilityObserver.disconnect();
    resizeObserver.disconnect();
    inspector.removeEventListener("productchange", changeProduct);
    canvas.removeEventListener("pointerdown", onPointerDown);
    canvas.removeEventListener("pointermove", onPointerMove);
    canvas.removeEventListener("pointerup", onPointerUp);
    canvas.removeEventListener("pointercancel", onPointerUp);
    document.removeEventListener("visibilitychange", onVisibilityChange);
    reducedMotion.removeEventListener("change", onMotionChange);
    if (currentModel) {
      gsap.killTweensOf(currentModel.scale);
      disposeModel(currentModel);
    }
    ground.geometry.dispose();
    ground.material.dispose();
    renderer.dispose();
  };
}
