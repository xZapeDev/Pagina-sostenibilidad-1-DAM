import * as THREE from "three";
import { gsap } from "gsap";
import { motionPreference as reducedMotion } from "./motion-preference.js";

const sceneOrder = ["foundations", "risk", "ods", "asg", "design"];
const explorerReadyStatus = "Arrastra o usa flechas para girar · rueda/pellizco para zoom · teclas 1–7";
const explorerTextureLoadingStatus = "Cargando textura de alta resolución…";
const earthRegions = [
  {
    id: "amazon", name: "Cuenca del Amazonas", latitude: -3.5, longitude: -62, risk: "Crítico",
    coordinates: "3,5° S · 62° O", ods: ["13 · Acción por el clima", "15 · Vida de ecosistemas terrestres"],
    threats: ["Pérdida y fragmentación de bosques.", "Incendios, sequías y alteración del ciclo del agua."],
    action: "El plan brasileño PPCDAm combina fiscalización, ordenación territorial y actividades productivas sostenibles; la continuidad y aplicación efectiva son decisivas.",
  },
  {
    id: "iberia", name: "Península Ibérica", latitude: 40, longitude: -4, risk: "Alto",
    coordinates: "40° N · 4° O", ods: ["6 · Agua limpia y saneamiento", "13 · Acción por el clima"],
    threats: ["Más calor extremo y sequías prolongadas.", "Presión sobre acuíferos, agricultura y ecosistemas mediterráneos."],
    action: "La planificación hidrológica y los planes de adaptación priorizan eficiencia, restauración de ríos y gestión de sequías; las medidas deben respetar caudales ecológicos.",
  },
  {
    id: "tuvalu", name: "Tuvalu · Pacífico Sur", latitude: -8.5, longitude: 179.2, risk: "Crítico",
    coordinates: "8,5° S · 179,2° E", ods: ["11 · Ciudades sostenibles", "13 · Acción por el clima", "14 · Vida submarina"],
    threats: ["Inundación costera y erosión.", "Intrusión salina en suelos y reservas de agua dulce."],
    action: "Tuvalu Coastal Adaptation Project desarrolla protección y elevación de terrenos vulnerables; la adaptación local debe acompañarse de fuertes recortes globales de emisiones.",
  },
  {
    id: "sahel", name: "Sahel oriental · Chad", latitude: 14, longitude: 20, risk: "Crítico",
    coordinates: "14° N · 20° E", ods: ["2 · Hambre cero", "6 · Agua limpia y saneamiento", "13 · Acción por el clima"],
    threats: ["Variabilidad de lluvias y sequías.", "Degradación de tierras y vulnerabilidad de los medios de vida."],
    action: "La Gran Muralla Verde impulsa restauración de paisajes y medios de vida resilientes; sus resultados dependen de financiación sostenida y liderazgo de comunidades locales.",
  },
  {
    id: "arctic", name: "Ártico · Groenlandia", latitude: 72, longitude: -40, risk: "Alto",
    coordinates: "72° N · 40° O", ods: ["13 · Acción por el clima", "14 · Vida submarina", "15 · Vida de ecosistemas terrestres"],
    threats: ["Pérdida de hielo y nieve que reduce el albedo.", "Cambios en hábitats, permafrost y sistemas costeros."],
    action: "La observación científica coordinada por programas como AMAP mejora el seguimiento; frenar el calentamiento global es esencial para limitar la pérdida de hielo.",
  },
  {
    id: "ganges", name: "Delta Ganges-Brahmaputra", latitude: 22, longitude: 90, risk: "Crítico",
    coordinates: "22° N · 90° E", ods: ["6 · Agua limpia y saneamiento", "11 · Ciudades sostenibles", "13 · Acción por el clima"],
    threats: ["Inundaciones fluviales y marejadas ciclónicas.", "Salinización, erosión y exposición de asentamientos densos."],
    action: "El Bangladesh Delta Plan 2100 integra gestión del agua, adaptación y desarrollo a largo plazo; los sistemas de alerta temprana y refugios reducen riesgos inmediatos.",
  },
  {
    id: "reef", name: "Gran Barrera de Coral", latitude: -18.3, longitude: 147.7, risk: "Crítico",
    coordinates: "18,3° S · 147,7° E", ods: ["13 · Acción por el clima", "14 · Vida submarina"],
    threats: ["Olas de calor marinas y blanqueamiento coralino.", "Acidificación, contaminación y presión sobre hábitats."],
    action: "El Reef 2050 Plan apoya la calidad del agua y la resiliencia del arrecife; reducir emisiones globales sigue siendo clave para limitar el estrés térmico marino.",
  },
];

function geographicVector(latitude, longitude) {
  const lat = THREE.MathUtils.degToRad(latitude);
  const lon = THREE.MathUtils.degToRad(longitude);
  return new THREE.Vector3(Math.cos(lat) * Math.cos(lon), Math.sin(lat), -Math.cos(lat) * Math.sin(lon));
}

function createRegionBeacon(region, materials) {
  const direction = geographicVector(region.latitude, region.longitude);
  const group = new THREE.Group();
  group.position.copy(direction).multiplyScalar(1.006);
  group.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), direction);
  group.userData.regionId = region.id;

  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.007, 0.052, 8), materials.pin);
  stem.rotation.x = Math.PI / 2;
  stem.position.z = 0.026;
  stem.userData.regionId = region.id;
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.015, 12, 8), materials.pin);
  beacon.position.z = 0.055;
  beacon.userData.regionId = region.id;
  const pulse = new THREE.Mesh(new THREE.RingGeometry(0.018, 0.023, 28), materials.pulse);
  pulse.position.z = 0.052;
  pulse.userData.regionId = region.id;
  const hitArea = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), materials.hitArea);
  hitArea.position.z = 0.045;
  hitArea.userData.regionId = region.id;
  group.add(stem, beacon, pulse, hitArea);
  return { group, pulse, hitArea, region };
}

const planetVertexShader = `
  varying vec2 vUv;
  varying vec3 vNormal;
  void main() {
    vUv = uv;
    vNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const planetFragmentShader = `
  precision highp float;
  uniform sampler2D uEarthTexture;
  uniform sampler2D uExplorerTexture;
  uniform float uExplorerBlend;
  uniform float uProgress;
  uniform float uTintStrength;
  uniform vec3 uThemeTint;
  uniform vec2 uPointer;
  varying vec2 vUv;
  varying vec3 vNormal;

  void main() {
    vec3 mapColor = texture2D(uEarthTexture, vUv).rgb;
    if (uExplorerBlend >= 0.999) {
      mapColor = texture2D(uExplorerTexture, vUv).rgb;
    } else if (uExplorerBlend > 0.001) {
      mapColor = mix(mapColor, texture2D(uExplorerTexture, vUv).rgb, uExplorerBlend);
    }
    vec3 satellite = pow(mapColor, vec3(0.82));
    float luminance = dot(satellite, vec3(0.2126, 0.7152, 0.0722));
    vec3 damaged = mix(
      vec3(luminance * 1.08),
      satellite * vec3(0.78, 0.8, 0.77),
      0.42
    );
    vec3 regenerated = satellite * vec3(0.98, 1.08, 0.98);

    float boundary = 1.06 - clamp(uProgress, 0.0, 1.0) * 1.14;
    float regeneratedArea = smoothstep(boundary - 0.018, boundary + 0.018, vUv.x);
    float sweepGlow = exp(-abs(vUv.x - boundary) * 85.0) * step(0.0, boundary) * step(boundary, 1.0);
    float light = 0.82 + 0.18 * max(dot(normalize(vNormal), normalize(vec3(-0.45, 0.48, 0.82))), 0.0);

    vec3 surface = mix(damaged, regenerated, regeneratedArea);
    surface = mix(surface, surface * uThemeTint, uTintStrength);
    surface *= light;
    surface += vec3(0.55, 0.88, 0.56) * sweepGlow * 0.82;
    surface += vec3(uPointer.x, uPointer.y, 0.0) * 0.018;
    gl_FragColor = vec4(surface, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

const atmosphereVertexShader = `
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vView = -viewPosition.xyz;
    gl_Position = projectionMatrix * viewPosition;
  }
`;

const atmosphereFragmentShader = `
  precision highp float;
  uniform vec3 uAtmosphereColor;
  uniform float uAtmosphereStrength;
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    float rim = pow(1.0 - max(dot(normalize(vNormal), normalize(vView)), 0.0), 2.35);
    gl_FragColor = vec4(uAtmosphereColor, rim * uAtmosphereStrength);
  }
`;

function createCloudTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = 384;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("No se pudo crear la textura de nubes.");

  let seed = 9271;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let index = 0; index < 460; index += 1) {
    const x = random() * canvas.width;
    const y = random() * canvas.height;
    const radiusX = 4 + random() * 28;
    const radiusY = 2 + random() * 8;
    context.beginPath();
    context.ellipse(x, y, radiusX, radiusY, (random() - 0.5) * 0.45, 0, Math.PI * 2);
    context.fillStyle = `rgba(255, 255, 255, ${0.08 + random() * 0.2})`;
    context.fill();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  return texture;
}

function createSurfaceNetwork(radius = 1.012) {
  const points = [];
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  for (let index = 0; index < 28; index += 1) {
    const y = 1 - (index / 27) * 2;
    const ringRadius = Math.sqrt(1 - y * y);
    const angle = goldenAngle * index;
    points.push(new THREE.Vector3(
      Math.cos(angle) * ringRadius * radius,
      y * radius,
      Math.sin(angle) * ringRadius * radius,
    ));
  }

  const positions = [];
  for (let index = 0; index < points.length; index += 1) {
    for (const neighbor of [index + 1, index + 4]) {
      if (neighbor >= points.length) continue;
      positions.push(...points[index].toArray(), ...points[neighbor].toArray());
    }
  }
  const nodeGeometry = new THREE.BufferGeometry().setFromPoints(points);
  const linkGeometry = new THREE.BufferGeometry();
  linkGeometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  return { nodeGeometry, linkGeometry };
}

function createOrbitalRing(radius, rotation) {
  const points = [];
  for (let index = 0; index <= 128; index += 1) {
    const angle = (index / 128) * Math.PI * 2;
    points.push(new THREE.Vector3(Math.cos(angle) * radius, Math.sin(angle) * radius, 0));
  }
  const geometry = new THREE.BufferGeometry().setFromPoints(points);
  const material = new THREE.LineBasicMaterial({
    color: "#b7d9bb",
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const ring = new THREE.LineLoop(geometry, material);
  ring.rotation.set(...rotation);
  return ring;
}

function seededRandom(initialSeed) {
  let seed = initialSeed;
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

const sceneVisuals = {
  foundations: {
    tint: [1, 1.04, 1.02],
    tintStrength: 0.08,
    atmosphere: "#66d9b2",
    atmosphereStrength: 0.5,
    cloudOpacity: 0.24,
    orbitColor: "#a9dfbb",
    orbitOpacity: 0.52,
    rotationSpeed: 0.000085,
    networkOpacity: 0,
    structureOpacity: 0.12,
    regenerationOpacity: 0.06,
  },
  risk: {
    tint: [1.18, 0.8, 0.53],
    tintStrength: 0.28,
    atmosphere: "#ffad5c",
    atmosphereStrength: 0.86,
    cloudOpacity: 0.34,
    orbitColor: "#ffb366",
    orbitOpacity: 0.82,
    rotationSpeed: 0.00017,
    networkOpacity: 0,
    structureOpacity: 0.08,
    regenerationOpacity: 0.02,
  },
  ods: {
    tint: [0.83, 1.02, 1.18],
    tintStrength: 0.17,
    atmosphere: "#75d7ff",
    atmosphereStrength: 0.76,
    cloudOpacity: 0.24,
    orbitColor: "#9bdfff",
    orbitOpacity: 0.64,
    rotationSpeed: 0.00011,
    networkOpacity: 0.94,
    structureOpacity: 0.15,
    regenerationOpacity: 0.12,
  },
  asg: {
    tint: [0.94, 1.07, 0.98],
    tintStrength: 0.12,
    atmosphere: "#9ed5bd",
    atmosphereStrength: 0.56,
    cloudOpacity: 0.22,
    orbitColor: "#b1d5bd",
    orbitOpacity: 0.32,
    rotationSpeed: 0.00008,
    networkOpacity: 0.14,
    structureOpacity: 0.82,
    regenerationOpacity: 0.08,
  },
  design: {
    tint: [0.69, 1.18, 0.78],
    tintStrength: 0.3,
    atmosphere: "#69f4a8",
    atmosphereStrength: 0.9,
    cloudOpacity: 0.27,
    orbitColor: "#8df5ac",
    orbitOpacity: 0.78,
    rotationSpeed: 0.00015,
    networkOpacity: 0.3,
    structureOpacity: 0.12,
    regenerationOpacity: 0.9,
  },
};

export async function initPlanetWebGL() {
  const canvas = document.querySelector("#planet-canvas");
  const fallbackCanvas = document.querySelector("#planet-canvas-fallback");
  const stage = document.querySelector("#planet-stage");
  const stageShell = document.querySelector("#planet-stage-shell");
  const pauseButton = document.querySelector("#planet-pause");
  const explorerButton = document.querySelector("#earth-explorer-open");
  const explorer = document.querySelector("#earth-explorer");
  const closeExplorerButton = document.querySelector("#earth-explorer-close");
  const regionNavigation = document.querySelector("#earth-region-nav");
  if (!canvas || !stage) throw new Error("No se encontró el lienzo del planeta.");
  canvas.hidden = false;
  if (fallbackCanvas) fallbackCanvas.hidden = true;

  const earthTexture = await new THREE.TextureLoader().loadAsync(
    new URL("../../assets/earth-blue-marble.jpg", import.meta.url).href,
  );
  const explorerTextureUrl = new URL("../../assets/earth-blue-marble-cloudless-hd.jpg", import.meta.url).href;
  earthTexture.colorSpace = THREE.SRGBColorSpace;
  earthTexture.wrapS = THREE.RepeatWrapping;

  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: false,
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  earthTexture.anisotropy = Math.min(16, renderer.capabilities.getMaxAnisotropy());

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
  camera.position.set(0, 0, 3.65);

  const uniforms = {
    uEarthTexture: { value: earthTexture },
    uExplorerTexture: { value: earthTexture },
    uExplorerBlend: { value: 0 },
    uProgress: { value: Math.max(0, sceneOrder.indexOf(stage.dataset.scene)) / (sceneOrder.length - 1) },
    uTintStrength: { value: 0.08 },
    uThemeTint: { value: new THREE.Vector3(1, 1, 1) },
    uPointer: { value: new THREE.Vector2() },
  };
  const earth = new THREE.Mesh(
    new THREE.SphereGeometry(1, 192, 128),
    new THREE.ShaderMaterial({
      uniforms,
      vertexShader: planetVertexShader,
      fragmentShader: planetFragmentShader,
    }),
  );
  const cloudTexture = createCloudTexture();
  const clouds = new THREE.Mesh(
    new THREE.SphereGeometry(1.012, 128, 96),
    new THREE.MeshBasicMaterial({
      map: cloudTexture,
      transparent: true,
      opacity: 0.23,
      depthWrite: false,
    }),
  );
  clouds.renderOrder = 1;
  const atmosphereMaterial = new THREE.ShaderMaterial({
    uniforms: {
      uAtmosphereColor: { value: new THREE.Color("#63d6ac") },
      uAtmosphereStrength: { value: 0.48 },
    },
    vertexShader: atmosphereVertexShader,
    fragmentShader: atmosphereFragmentShader,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const atmosphere = new THREE.Mesh(
    new THREE.SphereGeometry(1.045, 96, 72),
    atmosphereMaterial,
  );
  atmosphere.renderOrder = 4;
  const network = createSurfaceNetwork();
  const networkNodesMaterial = new THREE.PointsMaterial({
    color: "#b3f3ff",
    size: 0.028,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    sizeAttenuation: true,
  });
  const networkLinksMaterial = new THREE.LineBasicMaterial({
    color: "#74d8f4",
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const networkNodes = new THREE.Points(network.nodeGeometry, networkNodesMaterial);
  const networkLinks = new THREE.LineSegments(network.linkGeometry, networkLinksMaterial);
  networkLinks.renderOrder = 2;
  networkNodes.renderOrder = 3;
  const structuredRings = new THREE.Group();
  structuredRings.add(
    createOrbitalRing(1.14, [0.25, 0.18, 0]),
    createOrbitalRing(1.2, [Math.PI / 2, 0.2, 0.1]),
    createOrbitalRing(1.26, [0.2, Math.PI / 2, 0.1]),
  );

  const markerMaterials = {
    criticalPin: new THREE.MeshBasicMaterial({ color: "#ffb779", depthWrite: false }),
    highPin: new THREE.MeshBasicMaterial({ color: "#f0d894", depthWrite: false }),
    criticalPulse: new THREE.MeshBasicMaterial({ color: "#ffad70", transparent: true, opacity: 0.82, side: THREE.DoubleSide, depthWrite: false }),
    highPulse: new THREE.MeshBasicMaterial({ color: "#f0d894", transparent: true, opacity: 0.76, side: THREE.DoubleSide, depthWrite: false }),
    hitArea: new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, colorWrite: false, depthWrite: false, side: THREE.DoubleSide }),
  };
  const regionMarkers = earthRegions.map((region) => createRegionBeacon(region, {
    pin: region.risk === "Crítico" ? markerMaterials.criticalPin : markerMaterials.highPin,
    pulse: region.risk === "Crítico" ? markerMaterials.criticalPulse : markerMaterials.highPulse,
    hitArea: markerMaterials.hitArea,
  }));
  const regionMarkerGroup = new THREE.Group();
  regionMarkers.forEach(({ group }) => {
    group.traverse((object) => {
      if (object.isMesh) object.renderOrder = 6;
    });
    regionMarkerGroup.add(group);
  });

  const orbitalRandom = seededRandom(4817);
  const orbitPositions = new Float32Array(320 * 3);
  for (let index = 0; index < 320; index += 1) {
    const angle = orbitalRandom() * Math.PI * 2;
    const radius = 1.16 + orbitalRandom() * 0.28;
    orbitPositions[index * 3] = Math.cos(angle) * radius;
    orbitPositions[index * 3 + 1] = Math.sin(angle) * radius * 0.52;
    orbitPositions[index * 3 + 2] = (orbitalRandom() - 0.5) * 0.22;
  }
  const orbitalGeometry = new THREE.BufferGeometry();
  orbitalGeometry.setAttribute("position", new THREE.BufferAttribute(orbitPositions, 3));
  const orbitalMaterial = new THREE.PointsMaterial({
    color: "#aadfba",
    size: 0.014,
    transparent: true,
    opacity: 0.5,
    depthWrite: false,
    sizeAttenuation: true,
  });
  const orbitalParticles = new THREE.Points(orbitalGeometry, orbitalMaterial);
  orbitalParticles.renderOrder = 1;
  orbitalParticles.rotation.x = 0.48;
  orbitalParticles.rotation.z = -0.16;

  const regenerationCount = 112;
  const regenerationPositions = new Float32Array(regenerationCount * 3);
  for (let index = 0; index < regenerationCount; index += 1) {
    const angle = orbitalRandom() * Math.PI * 2;
    const radius = 1.08 + orbitalRandom() * 0.38;
    regenerationPositions[index * 3] = Math.cos(angle) * radius;
    regenerationPositions[index * 3 + 1] = orbitalRandom() * 2.8 - 1.4;
    regenerationPositions[index * 3 + 2] = Math.sin(angle) * radius;
  }
  const regenerationGeometry = new THREE.BufferGeometry();
  regenerationGeometry.setAttribute("position", new THREE.BufferAttribute(regenerationPositions, 3));
  const regenerationMaterial = new THREE.PointsMaterial({
    color: "#78f7a9",
    size: 0.018,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    sizeAttenuation: true,
  });
  const regenerationParticles = new THREE.Points(regenerationGeometry, regenerationMaterial);
  regenerationParticles.renderOrder = 2;

  const planetGroup = new THREE.Group();
  planetGroup.add(
    earth,
    clouds,
    atmosphere,
    networkLinks,
    networkNodes,
    structuredRings,
    orbitalParticles,
    regenerationParticles,
    regionMarkerGroup,
  );
  scene.add(planetGroup);

  let width = 1;
  let height = 1;
  let frame = 0;
  let lastTime = 0;
  let visible = false;
  let paused = false;
  let disposed = false;
  let scrollDriven = false;
  let dragging = false;
  let dragPointerId = null;
  let lastDragX = 0;
  let lastDragY = 0;
  const activeTouchPoints = new Map();
  let pinchDistance = 0;
  let pointerX = 0;
  let pointerY = 0;
  let targetPointerX = 0;
  let targetPointerY = 0;
  let explorerActive = false;
  let explorerTransitioning = false;
  let explorerTargetOpen = false;
  let explorerEarthTexture = null;
  let explorerEarthTexturePromise = null;
  let regionFocusAnimating = false;
  let previousFocus = null;
  let savedOverflow = "";
  let savedStageStyle = null;
  let savedCanvasTabIndex = null;
  let savedStageRole = null;
  let inertSnapshot = [];
  let fullscreenRect = null;
  let stageOriginalParent = null;
  let stageOriginalNextSibling = null;
  let baseCameraZ = 3.65;
  let targetCameraZ = 3.65;
  let currentScene = stage.dataset.scene || "foundations";
  let introPlayed = false;
  const visualState = {
    rotationSpeed: sceneVisuals[currentScene]?.rotationSpeed ?? 0.000085,
    turbulence: 0,
    regenerationFlow: sceneVisuals[currentScene]?.regenerationOpacity ?? 0,
    atmosphereStrength: sceneVisuals[currentScene]?.atmosphereStrength ?? 0.5,
  };
  const spinState = { boost: 0 };
  const markerRaycaster = new THREE.Raycaster();
  const markerPointer = new THREE.Vector2();
  const markerHitTargets = regionMarkers.map(({ hitArea }) => hitArea);
  const regionButtons = new Map(
    [...(regionNavigation?.querySelectorAll("[data-earth-region]") ?? [])]
      .map((button) => [button.dataset.earthRegion, button]),
  );
  const inertTargets = [
    ...[...document.body.children].filter((element) => !element.contains(stage)),
    ...document.querySelectorAll("main > :not(#viaje), #viaje > .planet-journey__intro, .planet-journey__chapters, .planet-stage__caption, .expedition-nav, .journey-view-controls"),
  ];

  const render = () => {
    if (disposed) return;
    renderer.render(scene, camera);
  };
  const setExplorerTexture = (active, duration = 0) => {
    if (explorerEarthTexture) uniforms.uExplorerTexture.value = explorerEarthTexture;
    gsap.killTweensOf(uniforms.uExplorerBlend);
    gsap.killTweensOf(clouds.material, "opacity");
    const tweenDuration = reducedMotion.matches || paused ? 0 : duration;
    const targetBlend = active && explorerEarthTexture ? 1 : 0;
    const targetCloudOpacity = active ? 0 : 0.23;
    if (tweenDuration === 0) {
      gsap.set(uniforms.uExplorerBlend, { value: targetBlend });
      gsap.set(clouds.material, { opacity: targetCloudOpacity });
      render();
    } else {
      gsap.to(uniforms.uExplorerBlend, {
        value: targetBlend,
        duration: tweenDuration,
        ease: "power2.inOut",
      });
      gsap.to(clouds.material, {
        opacity: targetCloudOpacity,
        duration: tweenDuration,
        ease: "power2.inOut",
      });
      start();
    }
    if (active && explorerEarthTexture) {
      const status = document.querySelector("#earth-explorer-status");
      if (status?.textContent === explorerTextureLoadingStatus) status.textContent = explorerReadyStatus;
    }
  };
  const loadExplorerTexture = () => {
    if (explorerEarthTexture) return Promise.resolve(explorerEarthTexture);
    if (!explorerEarthTexturePromise) {
      explorerEarthTexturePromise = new THREE.TextureLoader()
        .loadAsync(explorerTextureUrl)
        .then((texture) => {
          texture.colorSpace = THREE.SRGBColorSpace;
          texture.wrapS = THREE.RepeatWrapping;
          texture.anisotropy = Math.min(16, renderer.capabilities.getMaxAnisotropy());
          texture.minFilter = THREE.LinearMipmapLinearFilter;
          texture.magFilter = THREE.LinearFilter;
          explorerEarthTexture = texture;
          uniforms.uExplorerTexture.value = texture;
          if (explorerTargetOpen) setExplorerTexture(true, reducedMotion.matches ? 0 : 0.45);
          return texture;
        })
        .catch((error) => {
          console.error("No se pudo cargar la textura de alta resolución de la Tierra.", error);
          const status = document.querySelector("#earth-explorer-status");
          if (status?.textContent === explorerTextureLoadingStatus) {
            status.textContent = "Se mantiene activa la textura estándar; no se pudo cargar el mapa de alta resolución.";
          }
          explorerEarthTexturePromise = null;
          return null;
        });
    }
    return explorerEarthTexturePromise;
  };
  const resize = () => {
    const bounds = stage.getBoundingClientRect();
    width = Math.max(1, bounds.width);
    height = Math.max(1, bounds.height);
    camera.aspect = width / height;
    const verticalHalfFov = THREE.MathUtils.degToRad(camera.fov * 0.5);
    const horizontalHalfFov = Math.atan(Math.tan(verticalHalfFov) * camera.aspect);
    const limitingHalfFov = Math.min(verticalHalfFov, horizontalHalfFov);
    const previousBaseCameraZ = baseCameraZ;
    baseCameraZ = Math.max(3.65, 1.045 * 1.08 / Math.sin(limitingHalfFov));
    if (!explorerActive) {
      camera.position.z = baseCameraZ;
      targetCameraZ = baseCameraZ;
    } else {
      const baseChange = baseCameraZ - previousBaseCameraZ;
      camera.position.z = THREE.MathUtils.clamp(camera.position.z + baseChange, 1.38, 7);
      targetCameraZ = THREE.MathUtils.clamp(targetCameraZ + baseChange, 1.38, 7);
    }
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    render();
  };
  const animate = (time) => {
    frame = 0;
    if (disposed || !visible || paused || reducedMotion.matches || document.hidden) return;
    const delta = lastTime ? Math.min(40, time - lastTime) : 16;
    lastTime = time;
    pointerX += (targetPointerX - pointerX) * 0.045;
    pointerY += (targetPointerY - pointerY) * 0.045;
    camera.position.z += (targetCameraZ - camera.position.z) * Math.min(1, delta * 0.012);
    if (Math.abs(targetCameraZ - camera.position.z) < 0.001) camera.position.z = targetCameraZ;
    if (!dragging && !explorerActive) {
      planetGroup.rotation.y += delta * (visualState.rotationSpeed + spinState.boost) + pointerX * 0.002;
      planetGroup.rotation.x += (pointerY * 0.1 - planetGroup.rotation.x) * 0.035;
    }
    if (explorerActive) {
      regionMarkers.forEach(({ pulse, region }) => {
        const phase = region.latitude * 0.08 + region.longitude * 0.02;
        const wave = 0.5 + Math.sin(time * 0.003 + phase) * 0.5;
        pulse.scale.setScalar(0.82 + wave * 0.42);
      });
    }
    clouds.rotation.y -= delta * 0.000027;
    clouds.rotation.x = Math.sin(time * 0.00012) * 0.025;
    orbitalParticles.rotation.y += delta * (0.000018 + visualState.turbulence * 0.000075);
    orbitalParticles.rotation.z += delta * (0.000009 + visualState.turbulence * 0.000055);
    structuredRings.rotation.y += delta * 0.000013;
    if (visualState.regenerationFlow > 0.01) {
      for (let index = 0; index < regenerationCount; index += 1) {
        const positionIndex = index * 3 + 1;
        regenerationPositions[positionIndex] += delta * 0.00015 * visualState.regenerationFlow;
        if (regenerationPositions[positionIndex] > 1.45) regenerationPositions[positionIndex] = -1.45;
      }
      regenerationGeometry.attributes.position.needsUpdate = true;
    }
    if (currentScene === "risk") {
      atmosphereMaterial.uniforms.uAtmosphereStrength.value =
        visualState.atmosphereStrength * (1 + Math.sin(time * 0.004) * 0.055 * visualState.turbulence);
    }
    uniforms.uPointer.value.set(pointerX, pointerY);
    render();
    frame = window.requestAnimationFrame(animate);
  };
  const start = () => {
    if (!frame && !disposed && visible && !paused && !reducedMotion.matches && !document.hidden) {
      lastTime = 0;
      frame = window.requestAnimationFrame(animate);
    } else if (reducedMotion.matches || paused) {
      render();
    }
  };
  const stop = () => {
    if (!frame) return;
    window.cancelAnimationFrame(frame);
    frame = 0;
    lastTime = 0;
  };
  const setProgress = (value) => {
    uniforms.uProgress.value = Math.max(0, Math.min(1, value));
    if (reducedMotion.matches || paused) render();
    else start();
  };
  const setScrollDriver = (active) => {
    scrollDriven = active;
    if (!active) onSceneChange();
  };
  const setBackgroundInert = (active) => {
    if (active) {
      inertSnapshot = inertTargets.map((element) => ({
        element,
        inert: element.inert,
        ariaHidden: element.getAttribute("aria-hidden"),
      }));
      inertSnapshot.forEach(({ element }) => {
        element.inert = true;
        element.setAttribute("aria-hidden", "true");
      });
      return;
    }
    inertSnapshot.forEach(({ element, inert, ariaHidden }) => {
      element.inert = inert;
      if (ariaHidden === null) element.removeAttribute("aria-hidden");
      else element.setAttribute("aria-hidden", ariaHidden);
    });
    inertSnapshot = [];
  };
  const renderRegionDetails = (region) => {
    const emptyState = document.querySelector("#earth-telemetry-empty");
    const telemetry = document.querySelector("#earth-telemetry");
    if (!emptyState || !telemetry) return;
    if (!region) {
      emptyState.hidden = false;
      telemetry.hidden = true;
      regionButtons.forEach((button) => button.setAttribute("aria-pressed", "false"));
      return;
    }
    emptyState.hidden = true;
    telemetry.hidden = false;
    document.querySelector("#earth-region-name").textContent = region.name;
    document.querySelector("#earth-region-coordinates").textContent = region.coordinates;
    const risk = document.querySelector("#earth-risk-level");
    risk.textContent = region.risk;
    risk.parentElement.dataset.level = region.risk.toLowerCase();
    const threats = document.querySelector("#earth-threats");
    threats.replaceChildren(...region.threats.map((text) => {
      const item = document.createElement("li");
      item.textContent = text;
      return item;
    }));
    const ods = document.querySelector("#earth-ods");
    ods.replaceChildren(...region.ods.map((text) => {
      const item = document.createElement("span");
      item.textContent = text;
      return item;
    }));
    document.querySelector("#earth-action").textContent = region.action;
    regionButtons.forEach((button, id) => button.setAttribute("aria-pressed", String(id === region.id)));
  };
  const setZoomTarget = (value) => {
    targetCameraZ = THREE.MathUtils.clamp(value, 1.38, 7);
    if (reducedMotion.matches || paused) {
      camera.position.z = targetCameraZ;
      render();
    } else start();
  };
  const regionFocusDistance = () => THREE.MathUtils.clamp(baseCameraZ * 0.7, 1.9, 7);
  const focusRegion = (region) => {
    if (!region || !explorerActive) return;
    stage.dataset.selectedRegion = region.id;
    renderRegionDetails(region);
    const localDirection = geographicVector(region.latitude, region.longitude);
    const worldDirection = localDirection.applyQuaternion(planetGroup.quaternion).normalize();
    const rotateToFront = new THREE.Quaternion()
      .setFromUnitVectors(worldDirection, new THREE.Vector3(0, 0, 1))
      .multiply(planetGroup.quaternion);
    const startRotation = planetGroup.quaternion.clone();
    gsap.killTweensOf(regionFocusProgress);
    if (reducedMotion.matches) {
      regionFocusAnimating = false;
      planetGroup.quaternion.copy(rotateToFront);
      setZoomTarget(regionFocusDistance());
      render();
    } else {
      regionFocusProgress.value = 0;
      regionFocusAnimating = true;
      gsap.to(regionFocusProgress, {
        value: 1,
        duration: 1.05,
        ease: "power3.inOut",
        onUpdate() {
          planetGroup.quaternion.copy(startRotation).slerp(rotateToFront, regionFocusProgress.value);
          if (paused) render();
          else start();
        },
        onComplete() {
          regionFocusAnimating = false;
        },
      });
      setZoomTarget(regionFocusDistance());
    }
    regionMarkers.forEach(({ group, region: markerRegion }) => {
      gsap.to(group.scale, {
        x: markerRegion.id === region.id ? 1.35 : 1,
        y: markerRegion.id === region.id ? 1.35 : 1,
        z: markerRegion.id === region.id ? 1.35 : 1,
        duration: reducedMotion.matches ? 0 : 0.28,
        ease: "power2.out",
      });
    });
    const status = document.querySelector("#earth-explorer-status");
    if (status) status.textContent = `Baliza ${earthRegions.indexOf(region) + 1} de 7 · ${region.name}`;
  };
  const resetExplorerView = () => {
    if (!explorerActive) return;
    delete stage.dataset.selectedRegion;
    renderRegionDetails(null);
    const startRotation = planetGroup.quaternion.clone();
    const resetRotation = explorerStartQuaternion.clone();
    gsap.killTweensOf(regionFocusProgress);
    regionFocusAnimating = false;
    if (reducedMotion.matches) {
      planetGroup.quaternion.copy(resetRotation);
      setZoomTarget(baseCameraZ);
      render();
    } else {
      regionFocusProgress.value = 0;
      regionFocusAnimating = true;
      gsap.to(regionFocusProgress, {
        value: 1,
        duration: 0.8,
        ease: "power2.inOut",
        onUpdate() {
          planetGroup.quaternion.copy(startRotation).slerp(resetRotation, regionFocusProgress.value);
          if (paused) render();
          else start();
        },
        onComplete() {
          regionFocusAnimating = false;
        },
      });
      setZoomTarget(baseCameraZ);
    }
    regionMarkers.forEach(({ group }) => {
      gsap.to(group.scale, { x: 1, y: 1, z: 1, duration: reducedMotion.matches ? 0 : 0.2 });
    });
    const status = document.querySelector("#earth-explorer-status");
    if (status) status.textContent = "Vista restablecida · arrastra o usa flechas para girar";
  };
  let regionFocusProgress = { value: 0 };
  let explorerTransitionTween = null;
  let explorerCurtain = null;
  let explorerStartQuaternion = planetGroup.quaternion.clone();
  const curtainOrigin = (rect) => ({
    x: THREE.MathUtils.clamp(((rect.left + rect.width * 0.5) / window.innerWidth) * 100, 0, 100),
    y: THREE.MathUtils.clamp(((rect.top + rect.height * 0.5) / window.innerHeight) * 100, 0, 100),
  });
  const createExplorerCurtain = (origin, label) => {
    const curtain = document.createElement("div");
    curtain.className = "earth-explorer-curtain";
    curtain.setAttribute("aria-hidden", "true");
    curtain.style.clipPath = `circle(0% at ${origin.x}% ${origin.y}%)`;
    const title = document.createElement("span");
    title.className = "earth-explorer-curtain__label";
    title.textContent = label;
    curtain.append(title);
    document.body.append(curtain);
    explorerCurtain = curtain;
    return { curtain, title };
  };
  const removeExplorerCurtain = () => {
    explorerCurtain?.remove();
    explorerCurtain = null;
  };
  const placeStageInExplorer = () => {
    document.body.append(stage);
    stage.style.position = "fixed";
    stage.style.top = "0px";
    stage.style.left = "0px";
    stage.style.width = `${window.innerWidth}px`;
    stage.style.height = `${window.innerHeight}px`;
    stage.style.minHeight = "0";
    stage.style.margin = "0";
    stage.style.zIndex = "11000";
    stage.style.transform = "none";
    stage.style.transformOrigin = "top left";
    stage.classList.add("is-explorer-expanded");
    stage.dataset.explorerTransitioning = "true";
    explorer.hidden = false;
    explorer.setAttribute("aria-hidden", "true");
    explorer.style.opacity = "0";
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    resize();
    setExplorerTexture(true, reducedMotion.matches ? 0 : 0.42);
    start();
  };
  const dispatchExplorerChange = (active) => {
    document.dispatchEvent(new CustomEvent("eco-earth-explorer-change", { detail: { active } }));
  };
  const finishOpeningExplorer = () => {
    explorerTransitioning = false;
    explorerTransitionTween = null;
    explorerActive = true;
    stage.classList.add("is-explorer-expanded");
    stage.style.top = "0px";
    stage.style.left = "0px";
    stage.style.width = `${window.innerWidth}px`;
    stage.style.height = `${window.innerHeight}px`;
    stage.style.transform = "none";
    stage.removeAttribute("data-explorer-transitioning");
    explorer.hidden = false;
    explorer.setAttribute("aria-hidden", "false");
    explorer.style.opacity = "";
    explorerStartQuaternion.copy(planetGroup.quaternion);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    resize();
    start();
    closeExplorerButton?.focus({ preventScroll: true });
  };
  const openExplorer = () => {
    if (!stageShell || !explorer || explorerActive || explorerTransitioning) return;
    const bounds = stage.getBoundingClientRect();
    fullscreenRect = { top: bounds.top, left: bounds.left, width: bounds.width, height: bounds.height };
    previousFocus = document.activeElement;
    savedOverflow = document.documentElement.style.overflow;
    savedStageStyle = stage.getAttribute("style");
    savedCanvasTabIndex = canvas.getAttribute("tabindex");
    stageOriginalParent = stage.parentElement;
    stageOriginalNextSibling = stage.nextSibling;
    savedStageRole = {
      role: stage.getAttribute("role"),
      modal: stage.getAttribute("aria-modal"),
      labelledby: stage.getAttribute("aria-labelledby"),
      hidden: stage.getAttribute("aria-hidden"),
    };
    explorerTransitioning = true;
    explorerTargetOpen = true;
    const status = document.querySelector("#earth-explorer-status");
    if (!explorerEarthTexture) {
      if (status) status.textContent = explorerTextureLoadingStatus;
      loadExplorerTexture();
    }
    explorerStartQuaternion.copy(planetGroup.quaternion);
    document.documentElement.classList.add("earth-explorer-open");
    document.documentElement.style.overflow = "hidden";
    stage.setAttribute("role", "dialog");
    stage.setAttribute("aria-modal", "true");
    stage.setAttribute("aria-labelledby", "earth-explorer-title");
    setBackgroundInert(true);
    dispatchExplorerChange(true);
    if (reducedMotion.matches) {
      placeStageInExplorer();
      finishOpeningExplorer();
      return;
    }
    const origin = curtainOrigin(bounds);
    const initialClip = `circle(0% at ${origin.x}% ${origin.y}%)`;
    const coveredClip = `circle(160% at ${origin.x}% ${origin.y}%)`;
    const { curtain, title } = createExplorerCurtain(origin, "EXPEDICIÓN · TIERRA");
    explorerTransitionTween = gsap.timeline({
      onComplete() {
        finishOpeningExplorer();
        removeExplorerCurtain();
      },
    });
    explorerTransitionTween.to(curtain, {
      clipPath: coveredClip,
      duration: 0.34,
      ease: "power3.in",
    }, 0);
    explorerTransitionTween.to(title, {
      opacity: 1,
      y: 0,
      duration: 0.2,
      ease: "power2.out",
    }, 0.1);
    explorerTransitionTween.to(title, {
      opacity: 0,
      duration: 0.16,
      ease: "power1.out",
    }, 0.28);
    explorerTransitionTween.call(placeStageInExplorer, null, 0.34);
    explorerTransitionTween.to(curtain, {
      clipPath: initialClip,
      duration: 0.62,
      ease: "power3.inOut",
    }, 0.34);
    explorerTransitionTween.to(explorer, {
      opacity: 1,
      duration: 0.4,
      ease: "power2.out",
    }, 0.55);
  };
  const restoreStageAfterExplorer = () => {
    explorerActive = false;
    explorerTargetOpen = false;
    setExplorerTexture(false, 0);
    stage.classList.remove("is-explorer-expanded");
    if (stageOriginalParent) {
      const nextSibling = stageOriginalNextSibling?.parentNode === stageOriginalParent ? stageOriginalNextSibling : null;
      stageOriginalParent.insertBefore(stage, nextSibling);
      stageOriginalParent = null;
      stageOriginalNextSibling = null;
    }
    stage.removeAttribute("data-explorer-transitioning");
    if (savedStageStyle === null) stage.removeAttribute("style");
    else stage.setAttribute("style", savedStageStyle);
    explorer.hidden = true;
    explorer.setAttribute("aria-hidden", "true");
    explorer.style.opacity = "";
    delete stage.dataset.selectedRegion;
    delete stage.dataset.hoveredRegion;
    renderRegionDetails(null);
    regionMarkers.forEach(({ group }) => gsap.set(group.scale, { x: 1, y: 1, z: 1 }));
    const status = document.querySelector("#earth-explorer-status");
    if (status) status.textContent = "Arrastra o usa flechas para girar · rueda/pellizco para zoom · teclas 1–7";
    if (savedCanvasTabIndex === null) canvas.removeAttribute("tabindex");
    else canvas.setAttribute("tabindex", savedCanvasTabIndex);
    if (savedStageRole.role === null) stage.removeAttribute("role");
    else stage.setAttribute("role", savedStageRole.role);
    if (savedStageRole.modal === null) stage.removeAttribute("aria-modal");
    else stage.setAttribute("aria-modal", savedStageRole.modal);
    if (savedStageRole.labelledby === null) stage.removeAttribute("aria-labelledby");
    else stage.setAttribute("aria-labelledby", savedStageRole.labelledby);
    if (savedStageRole.hidden === null) stage.removeAttribute("aria-hidden");
    else stage.setAttribute("aria-hidden", savedStageRole.hidden);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    resize();
    setZoomTarget(baseCameraZ);
    start();
  };
  const finishClosingExplorer = () => {
    explorerTransitioning = false;
    explorerTransitionTween = null;
    document.documentElement.style.overflow = savedOverflow;
    document.documentElement.classList.remove("earth-explorer-open");
    setBackgroundInert(false);
    dispatchExplorerChange(false);
    fullscreenRect = null;
    removeExplorerCurtain();
    if (previousFocus instanceof HTMLElement) previousFocus.focus({ preventScroll: true });
  };
  const closeExplorer = () => {
    if (!explorerActive || explorerTransitioning || !fullscreenRect) return;
    explorerTransitioning = true;
    explorerTargetOpen = false;
    gsap.killTweensOf(regionFocusProgress);
    regionFocusAnimating = false;
    regionMarkers.forEach(({ group }) => gsap.killTweensOf(group.scale));
    stage.dataset.explorerTransitioning = "true";
    const target = stageShell.getBoundingClientRect();
    setExplorerTexture(false, reducedMotion.matches ? 0 : 0.32);
    if (reducedMotion.matches) {
      restoreStageAfterExplorer();
      finishClosingExplorer();
      return;
    }
    const coverOrigin = { x: 50, y: 50 };
    const returnOrigin = curtainOrigin(target);
    const coveredClip = `circle(160% at ${coverOrigin.x}% ${coverOrigin.y}%)`;
    const returnClip = `circle(0% at ${returnOrigin.x}% ${returnOrigin.y}%)`;
    const { curtain, title } = createExplorerCurtain(coverOrigin, "VOLVIENDO AL RECORRIDO");
    explorerTransitionTween = gsap.timeline({ onComplete: finishClosingExplorer });
    explorerTransitionTween.to(curtain, {
      clipPath: coveredClip,
      duration: 0.32,
      ease: "power3.in",
    }, 0);
    explorerTransitionTween.to(explorer, {
      opacity: 0,
      duration: 0.22,
      ease: "power2.in",
    }, 0);
    explorerTransitionTween.to(title, {
      opacity: 1,
      y: 0,
      duration: 0.2,
      ease: "power2.out",
    }, 0.1);
    explorerTransitionTween.to(title, {
      opacity: 0,
      duration: 0.16,
      ease: "power1.out",
    }, 0.28);
    explorerTransitionTween.call(restoreStageAfterExplorer, null, 0.32);
    explorerTransitionTween.to(curtain, {
      clipPath: returnClip,
      duration: 0.62,
      ease: "power3.inOut",
    }, 0.32);
  };
  const findRegionAtPointer = (event) => {
    const bounds = stage.getBoundingClientRect();
    markerPointer.set(
      ((event.clientX - bounds.left) / bounds.width) * 2 - 1,
      -((event.clientY - bounds.top) / bounds.height) * 2 + 1,
    );
    markerRaycaster.setFromCamera(markerPointer, camera);
    const hits = markerRaycaster.intersectObjects(markerHitTargets, false);
    const globePosition = planetGroup.getWorldPosition(new THREE.Vector3());
    for (const hit of hits) {
      const normal = hit.object.getWorldPosition(new THREE.Vector3()).sub(globePosition).normalize();
      const view = camera.position.clone().sub(hit.point).normalize();
      if (normal.dot(view) > 0.04) {
        return earthRegions.find((region) => region.id === hit.object.userData.regionId) ?? null;
      }
    }
    return null;
  };
  const onExplorerPointerDown = (event) => {
    if (!explorerActive || event.pointerType !== "touch" || event.target.closest("button, a")) return;
    activeTouchPoints.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (activeTouchPoints.size === 2) {
      dragging = false;
      dragPointerId = null;
      delete stage.dataset.dragging;
      const [first, second] = [...activeTouchPoints.values()];
      pinchDistance = Math.hypot(first.x - second.x, first.y - second.y);
    }
  };
  const tweenColor = (color, hex, duration) => {
    const target = new THREE.Color(hex);
    gsap.to(color, { r: target.r, g: target.g, b: target.b, duration, ease: "power2.inOut" });
  };
  const setSceneVisual = (scene) => {
    const style = sceneVisuals[scene];
    if (!style) return;
    currentScene = scene;
    const duration = reducedMotion.matches ? 0 : 0.9;
    gsap.killTweensOf(visualState);
    gsap.killTweensOf(uniforms.uThemeTint.value);
    gsap.killTweensOf(uniforms.uTintStrength);
    gsap.killTweensOf(atmosphereMaterial.uniforms.uAtmosphereColor.value);
    gsap.killTweensOf(atmosphereMaterial.uniforms.uAtmosphereStrength);
    gsap.killTweensOf([
      clouds.material,
      orbitalMaterial,
      regenerationMaterial,
      networkNodesMaterial,
      networkLinksMaterial,
      ...structuredRings.children.map((ring) => ring.material),
    ]);

    gsap.to(visualState, {
      rotationSpeed: style.rotationSpeed,
      turbulence: scene === "risk" ? 1 : 0,
      regenerationFlow: style.regenerationOpacity,
      atmosphereStrength: style.atmosphereStrength,
      duration,
      ease: "power2.inOut",
    });
    gsap.to(uniforms.uThemeTint.value, {
      x: style.tint[0],
      y: style.tint[1],
      z: style.tint[2],
      duration,
      ease: "power2.inOut",
    });
    gsap.to(uniforms.uTintStrength, { value: style.tintStrength, duration, ease: "power2.inOut" });
    tweenColor(atmosphereMaterial.uniforms.uAtmosphereColor.value, style.atmosphere, duration);
    gsap.to(atmosphereMaterial.uniforms.uAtmosphereStrength, { value: style.atmosphereStrength, duration });
    gsap.to(clouds.material, { opacity: style.cloudOpacity, duration });
    tweenColor(orbitalMaterial.color, style.orbitColor, duration);
    gsap.to(orbitalMaterial, { opacity: style.orbitOpacity, duration });
    gsap.to(regenerationMaterial, { opacity: style.regenerationOpacity, duration });
    gsap.to(networkNodesMaterial, { opacity: style.networkOpacity, duration });
    gsap.to(networkLinksMaterial, { opacity: style.networkOpacity * 0.68, duration });
    structuredRings.children.forEach((ring) => {
      gsap.to(ring.material, { opacity: style.structureOpacity, duration });
    });
    if (reducedMotion.matches || paused) render();
    else start();
  };
  const onCinematicTransition = (event) => {
    const scene = event.detail?.scene;
    if (!sceneVisuals[scene]) return;
    setSceneVisual(scene);
    if (!reducedMotion.matches) {
      gsap.killTweensOf(spinState);
      gsap.fromTo(spinState, { boost: 0 }, {
        boost: 0.00072,
        duration: 0.16,
        ease: "power2.out",
        repeat: 1,
        yoyo: true,
      });
    }
  };
  const onPointerDown = (event) => {
    if (explorerTransitioning) return;
    if (explorerActive && event.pointerType === "touch" && !event.target.closest(".earth-explorer")) onExplorerPointerDown(event);
    if ((!event.isPrimary && !(explorerActive && event.pointerType === "touch")) || (event.pointerType === "mouse" && event.button !== 0)) return;
    if (event.target.closest("button, a, .earth-explorer")) return;
    if (explorerActive && event.pointerType === "touch" && activeTouchPoints.size > 1) {
      stage.setPointerCapture(event.pointerId);
      return;
    }
    dragging = true;
    dragPointerId = event.pointerId;
    lastDragX = event.clientX;
    lastDragY = event.clientY;
    stage.dataset.dragging = "true";
    stage.setPointerCapture(event.pointerId);
  };
  const onPointerMove = (event) => {
    if (explorerActive && event.pointerType === "touch" && activeTouchPoints.has(event.pointerId)) {
      activeTouchPoints.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (activeTouchPoints.size > 1) {
        const [first, second] = [...activeTouchPoints.values()];
        const nextPinchDistance = Math.hypot(first.x - second.x, first.y - second.y);
        if (pinchDistance > 0) setZoomTarget(targetCameraZ - (nextPinchDistance - pinchDistance) * 0.012);
        pinchDistance = nextPinchDistance;
        return;
      }
    }
    if (dragging && event.pointerId === dragPointerId) {
      const deltaX = event.clientX - lastDragX;
      const deltaY = event.clientY - lastDragY;
      planetGroup.rotation.y += deltaX * 0.007;
      planetGroup.rotation.x = THREE.MathUtils.clamp(
        planetGroup.rotation.x + deltaY * 0.005,
        -1.2,
        1.2,
      );
      lastDragX = event.clientX;
      lastDragY = event.clientY;
      if (reducedMotion.matches || paused) render();
      else start();
      return;
    }
    if (explorerActive && !event.target.closest(".earth-explorer")) {
      const region = findRegionAtPointer(event);
      stage.dataset.hoveredRegion = region?.id ?? "";
      canvas.style.cursor = region ? "pointer" : "grab";
      if (region && region.id !== stage.dataset.selectedRegion && !regionFocusAnimating) focusRegion(region);
    }
    if (reducedMotion.matches) return;
    const bounds = stage.getBoundingClientRect();
    targetPointerX = ((event.clientX - bounds.left) / bounds.width - 0.5) * 2;
    targetPointerY = ((event.clientY - bounds.top) / bounds.height - 0.5) * 2;
    start();
  };
  const onPointerUp = (event) => {
    if (activeTouchPoints.has(event.pointerId)) {
      activeTouchPoints.delete(event.pointerId);
      pinchDistance = 0;
    }
    if (!dragging || event.pointerId !== dragPointerId) return;
    dragging = false;
    dragPointerId = null;
    delete stage.dataset.dragging;
    if (stage.hasPointerCapture(event.pointerId)) stage.releasePointerCapture(event.pointerId);
    if (!reducedMotion.matches && !paused) start();
  };
  const onPointerLeave = () => {
    if (dragging) return;
    targetPointerX = 0;
    targetPointerY = 0;
    if (explorerActive) {
      delete stage.dataset.hoveredRegion;
      canvas.style.cursor = "grab";
    }
  };
  const onKeyDown = (event) => {
    if (explorerActive) return;
    const step = 0.12;
    const movement = {
      ArrowLeft: [step, 0],
      ArrowRight: [-step, 0],
      ArrowUp: [0, step],
      ArrowDown: [0, -step],
    }[event.key];
    if (!movement) return;
    event.preventDefault();
    planetGroup.rotation.y += movement[0];
    planetGroup.rotation.x = THREE.MathUtils.clamp(
      planetGroup.rotation.x + movement[1],
      -1.2,
      1.2,
    );
    if (reducedMotion.matches || paused) render();
    else start();
  };
  const onExplorerKeyDown = (event) => {
    if (!explorerActive && !explorerTransitioning) return;
    if (event.key === "Escape") {
      event.preventDefault();
      if (explorerTransitioning) {
        const opening = explorerTargetOpen;
        explorerTransitionTween?.progress(1);
        if (opening && explorerActive) closeExplorer();
      } else if (explorerActive) {
        closeExplorer();
      }
      return;
    }
    if (!explorerActive) return;
    if (event.key === "Tab") {
      const focusable = [...stage.querySelectorAll("button:not(:disabled), canvas[tabindex]")]
        .filter((element) => element.getClientRects().length > 0 && getComputedStyle(element).visibility !== "hidden");
      const activeIndex = focusable.indexOf(document.activeElement);
      if (event.shiftKey && activeIndex <= 0) {
        event.preventDefault();
        focusable[focusable.length - 1]?.focus();
      } else if (!event.shiftKey && (activeIndex === -1 || activeIndex === focusable.length - 1)) {
        event.preventDefault();
        focusable[0]?.focus();
      }
      return;
    }
    if (/^[1-7]$/.test(event.key)) {
      event.preventDefault();
      focusRegion(earthRegions[Number(event.key) - 1]);
      return;
    }
    if (event.key === "+" || event.key === "=") {
      event.preventDefault();
      setZoomTarget(targetCameraZ - 0.32);
    } else if (event.key === "-") {
      event.preventDefault();
      setZoomTarget(targetCameraZ + 0.32);
    } else if (event.key.toLowerCase() === "r") {
      event.preventDefault();
      resetExplorerView();
    } else if (event.key.startsWith("Arrow")) {
      const step = 0.12;
      const movement = {
        ArrowLeft: [step, 0],
        ArrowRight: [-step, 0],
        ArrowUp: [0, step],
        ArrowDown: [0, -step],
      }[event.key];
      if (!movement) return;
      event.preventDefault();
      planetGroup.rotation.y += movement[0];
      planetGroup.rotation.x = THREE.MathUtils.clamp(planetGroup.rotation.x + movement[1], -1.2, 1.2);
      if (reducedMotion.matches || paused) render();
      else start();
    }
  };
  const onExplorerWheel = (event) => {
    if (!explorerActive) return;
    if (event.target.closest(".earth-explorer")) return;
    event.preventDefault();
    setZoomTarget(targetCameraZ + event.deltaY * 0.0035);
  };
  const onExplorerClick = (event) => {
    if (!explorerActive || event.target.closest("button, a, .earth-explorer")) return;
    const region = findRegionAtPointer(event);
    if (region && region.id !== stage.dataset.selectedRegion) focusRegion(region);
  };
  const onRegionNavigationClick = (event) => {
    const button = event.target instanceof Element ? event.target.closest("[data-earth-region]") : null;
    const region = earthRegions.find((item) => item.id === button?.dataset.earthRegion);
    if (region) focusRegion(region);
  };
  const onWindowResize = () => {
    if (!explorerActive || explorerTransitioning) return;
    stage.style.width = `${window.innerWidth}px`;
    stage.style.height = `${window.innerHeight}px`;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    resize();
  };
  const onZoomIn = () => setZoomTarget(targetCameraZ - 0.32);
  const onZoomOut = () => setZoomTarget(targetCameraZ + 0.32);
  const onResetView = () => resetExplorerView();
  const onSceneChange = () => {
    setSceneVisual(stage.dataset.scene || "foundations");
    if (!reducedMotion.matches && scrollDriven) return;
    const sceneIndex = sceneOrder.indexOf(stage.dataset.scene);
    setProgress(sceneIndex < 0 ? 0 : sceneIndex / (sceneOrder.length - 1));
  };
  const onVisibilityChange = () => {
    if (document.hidden) stop();
    else start();
  };
  const onMotionChange = () => {
    if (reducedMotion.matches) {
      if (explorerTransitioning && explorerTransitionTween) explorerTransitionTween.progress(1);
      gsap.killTweensOf(regionFocusProgress);
      regionFocusAnimating = false;
      setExplorerTexture(explorerTargetOpen, 0);
      targetPointerX = 0;
      targetPointerY = 0;
      camera.position.z = targetCameraZ;
      if (pauseButton) {
        pauseButton.disabled = true;
        pauseButton.setAttribute("aria-label", "Animación pausada por preferencia de movimiento reducido");
        pauseButton.querySelector("[data-pause-icon]").textContent = "–";
      }
      stop();
      onSceneChange();
      render();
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
      render();
    } else {
      start();
    }
  };

  const visibilityObserver = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) {
      if (!introPlayed) {
        introPlayed = true;
        if (!reducedMotion.matches) {
          gsap.fromTo(planetGroup.scale, { x: 0.9, y: 0.9, z: 0.9 }, {
            x: 1,
            y: 1,
            z: 1,
            duration: 0.9,
            ease: "power3.out",
          });
        }
      }
      start();
    } else stop();
  }, { threshold: 0.04 });
  const resizeObserver = new ResizeObserver(resize);
  setSceneVisual(currentScene);
  visibilityObserver.observe(stage);
  resizeObserver.observe(stage);
  stage.addEventListener("pointerdown", onPointerDown);
  stage.addEventListener("pointermove", onPointerMove, { passive: true });
  stage.addEventListener("pointerup", onPointerUp);
  stage.addEventListener("pointercancel", onPointerUp);
  stage.addEventListener("lostpointercapture", onPointerUp);
  stage.addEventListener("pointerleave", onPointerLeave, { passive: true });
  stage.addEventListener("click", onExplorerClick);
  stage.addEventListener("wheel", onExplorerWheel, { passive: false });
  canvas.addEventListener("keydown", onKeyDown);
  document.addEventListener("keydown", onExplorerKeyDown);
  window.addEventListener("resize", onWindowResize);
  stage.addEventListener("planet-scene-change", onSceneChange);
  stage.addEventListener("planet-cinematic-transition", onCinematicTransition);
  document.addEventListener("visibilitychange", onVisibilityChange);
  reducedMotion.addEventListener("change", onMotionChange);
  if (pauseButton) pauseButton.addEventListener("click", onPause);
  if (explorerButton) explorerButton.addEventListener("click", openExplorer);
  if (closeExplorerButton) closeExplorerButton.addEventListener("click", closeExplorer);
  if (regionNavigation) regionNavigation.addEventListener("click", onRegionNavigationClick);
  document.querySelector("#earth-zoom-in")?.addEventListener("click", onZoomIn);
  document.querySelector("#earth-zoom-out")?.addEventListener("click", onZoomOut);
  document.querySelector("#earth-zoom-reset")?.addEventListener("click", onResetView);
  if (explorerButton) explorerButton.disabled = false;
  resize();
  onMotionChange();

  return {
    setProgress,
    setScrollDriver,
    cleanup() {
      disposed = true;
      stop();
      explorerTransitionTween?.kill();
      removeExplorerCurtain();
      if (explorerActive || explorerTransitioning) {
        explorerActive = false;
        explorerTransitioning = false;
        stage.classList.remove("is-explorer-expanded");
        stage.removeAttribute("data-explorer-transitioning");
        if (stageOriginalParent) {
          const nextSibling = stageOriginalNextSibling?.parentNode === stageOriginalParent ? stageOriginalNextSibling : null;
          stageOriginalParent.insertBefore(stage, nextSibling);
          stageOriginalParent = null;
          stageOriginalNextSibling = null;
        }
        if (savedStageStyle === null) stage.removeAttribute("style");
        else stage.setAttribute("style", savedStageStyle);
        document.documentElement.style.overflow = savedOverflow;
        document.documentElement.classList.remove("earth-explorer-open");
        explorer.hidden = true;
        explorer.setAttribute("aria-hidden", "true");
        explorer.style.opacity = "";
        if (savedCanvasTabIndex === null) canvas.removeAttribute("tabindex");
        else canvas.setAttribute("tabindex", savedCanvasTabIndex);
        if (savedStageRole.role === null) stage.removeAttribute("role");
        else stage.setAttribute("role", savedStageRole.role);
        if (savedStageRole.modal === null) stage.removeAttribute("aria-modal");
        else stage.setAttribute("aria-modal", savedStageRole.modal);
        if (savedStageRole.labelledby === null) stage.removeAttribute("aria-labelledby");
        else stage.setAttribute("aria-labelledby", savedStageRole.labelledby);
        if (savedStageRole.hidden === null) stage.removeAttribute("aria-hidden");
        else stage.setAttribute("aria-hidden", savedStageRole.hidden);
        setBackgroundInert(false);
        dispatchExplorerChange(false);
      }
      visibilityObserver.disconnect();
      resizeObserver.disconnect();
      stage.removeEventListener("pointerdown", onPointerDown);
      stage.removeEventListener("pointermove", onPointerMove);
      stage.removeEventListener("pointerup", onPointerUp);
      stage.removeEventListener("pointercancel", onPointerUp);
      stage.removeEventListener("lostpointercapture", onPointerUp);
      stage.removeEventListener("pointerleave", onPointerLeave);
      stage.removeEventListener("click", onExplorerClick);
      stage.removeEventListener("wheel", onExplorerWheel);
      canvas.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("keydown", onExplorerKeyDown);
      window.removeEventListener("resize", onWindowResize);
      stage.removeEventListener("planet-scene-change", onSceneChange);
      stage.removeEventListener("planet-cinematic-transition", onCinematicTransition);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      reducedMotion.removeEventListener("change", onMotionChange);
      if (pauseButton) pauseButton.removeEventListener("click", onPause);
      if (explorerButton) explorerButton.removeEventListener("click", openExplorer);
      if (closeExplorerButton) closeExplorerButton.removeEventListener("click", closeExplorer);
      if (regionNavigation) regionNavigation.removeEventListener("click", onRegionNavigationClick);
      document.querySelector("#earth-zoom-in")?.removeEventListener("click", onZoomIn);
      document.querySelector("#earth-zoom-out")?.removeEventListener("click", onZoomOut);
      document.querySelector("#earth-zoom-reset")?.removeEventListener("click", onResetView);
      gsap.killTweensOf(visualState);
      gsap.killTweensOf(spinState);
      gsap.killTweensOf(regionFocusProgress);
      gsap.killTweensOf(uniforms.uThemeTint.value);
      gsap.killTweensOf(uniforms.uTintStrength);
      gsap.killTweensOf(atmosphereMaterial.uniforms.uAtmosphereColor.value);
      gsap.killTweensOf(atmosphereMaterial.uniforms.uAtmosphereStrength);
      gsap.killTweensOf([
        planetGroup.scale,
        clouds.material,
        orbitalMaterial,
        orbitalMaterial.color,
        regenerationMaterial,
        networkNodesMaterial,
        networkLinksMaterial,
        ...regionMarkers.map(({ group }) => group.scale),
        ...structuredRings.children.map((ring) => ring.material),
      ]);
      earth.geometry.dispose();
      earth.material.dispose();
      clouds.geometry.dispose();
      clouds.material.dispose();
      cloudTexture.dispose();
      atmosphere.geometry.dispose();
      atmosphereMaterial.dispose();
      network.nodeGeometry.dispose();
      network.linkGeometry.dispose();
      networkNodesMaterial.dispose();
      networkLinksMaterial.dispose();
      regionMarkers.forEach(({ group }) => {
        group.traverse((object) => {
          if (object.isMesh) object.geometry.dispose();
        });
      });
      Object.values(markerMaterials).forEach((material) => material.dispose());
      structuredRings.children.forEach((ring) => {
        ring.geometry.dispose();
        ring.material.dispose();
      });
      orbitalGeometry.dispose();
      orbitalMaterial.dispose();
      regenerationGeometry.dispose();
      regenerationMaterial.dispose();
      earthTexture.dispose();
      renderer.dispose();
    },
  };
}
