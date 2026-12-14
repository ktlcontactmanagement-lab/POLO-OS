// Banc de rendu hors ligne — Polo OS (Copper). Rendu déterministe piloté par window.renderAt(t).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const C = {
  bg: 0x090b0f, copper: 0xb8734b, copperLight: 0xd69a70, copperMuted: 0x754b35,
};

let renderer, scene, camera, car, carRoot, lights = {}, floor, cfg, L;

function makeEnv(renderer) {
  // Studio sombre : deux bandeaux cuivre et une boîte à lumière froide très faible.
  const env = new THREE.Scene();
  env.background = new THREE.Color(0x05070a);
  const box = (w, h, color, intensity, pos, rot) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(intensity), side: THREE.DoubleSide }));
    m.position.set(...pos); if (rot) m.rotation.set(...rot); env.add(m);
  };
  box(14, 1.2, C.copperLight, 3.2, [0, 5.5, -4], [Math.PI / 2.4, 0, 0]);
  box(1.2, 8, C.copper, 2.4, [-7, 2.5, 2], [0, Math.PI / 2, 0]);
  box(1.0, 8, C.copperMuted, 1.6, [7, 2.5, -2], [0, -Math.PI / 2, 0]);
  box(10, 3, 0x8db4d9, 0.25, [0, 3, 8], [0, Math.PI, 0]);
  box(7, 4, 0xf3e6da, 1.1, [0, 7, 0], [Math.PI / 2, 0, 0]);
  const pm = new THREE.PMREMGenerator(renderer);
  return pm.fromScene(env, 0.02).texture;
}

function contactShadowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(128, 128, 8, 128, 128, 128);
  grd.addColorStop(0, 'rgba(0,0,0,0.85)'); grd.addColorStop(0.55, 'rgba(0,0,0,0.45)'); grd.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}

// Étalonnage de la texture photo : 'graphite' neutralise la teinte (garde feux rouges et détails),
// 'photo' garde la couleur d'origine ; les deux compressent les hautes lumières (ciel reflété sur le toit).
function gradeMap(map, grade) {
  const img = map.image; const w = img.width, h = img.height;
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const g = cv.getContext('2d'); g.drawImage(img, 0, 0);
  const d = g.getImageData(0, 0, w, h); const px = d.data;
  const tint = new THREE.Color(grade.tint || '#3a424c');
  const comp = (v) => (v < grade.knee ? v : grade.knee + (v - grade.knee) * grade.compress);
  for (let i = 0; i < px.length; i += 4) {
    let r = px[i] / 255, gg = px[i + 1] / 255, b = px[i + 2] / 255;
    const l = 0.299 * r + 0.587 * gg + 0.114 * b;
    const isRed = r - Math.max(gg, b) > 0.16 && r > 0.3;
    if (grade.mode === 'graphite' && !isRed) {
      const k = Math.min(comp(l) / grade.mid, 3.2);
      r = tint.r * k; gg = tint.g * k; b = tint.b * k;
    } else {
      const f = l > 0 ? comp(l) / l : 1; r *= f; gg *= f; b *= f;
      if (grade.mode === 'photo' && grade.sat !== undefined && !isRed) {
        r = l + (r - l) * grade.sat; gg = l + (gg - l) * grade.sat; b = l + (b - l) * grade.sat;
      }
    }
    px[i] = Math.max(0, Math.min(255, r * 255)); px[i + 1] = Math.max(0, Math.min(255, gg * 255)); px[i + 2] = Math.max(0, Math.min(255, b * 255));
  }
  g.putImageData(d, 0, 0);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace; t.flipY = map.flipY; t.channel = map.channel;
  t.wrapS = map.wrapS; t.wrapT = map.wrapT; t.anisotropy = 4;
  return t;
}

window.setup = async (config) => {
  cfg = config;
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(cfg.width, cfg.height);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = cfg.exposure ?? 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  document.body.appendChild(renderer.domElement);

  scene = new THREE.Scene();
  scene.background = cfg.transparent ? null : new THREE.Color(C.bg);
  scene.environment = makeEnv(renderer);
  scene.environmentIntensity = cfg.envIntensity ?? 0.6;

  camera = new THREE.PerspectiveCamera(cfg.fov ?? 28, cfg.width / cfg.height, 0.05, 100);

  L = { key: cfg.keyI ?? 3.2, rim: cfg.rimI ?? 4.0, fill: cfg.fillI ?? 0.6, env: cfg.envIntensity ?? 1.6 };
  lights.key = new THREE.DirectionalLight(cfg.keyColor ?? 0xf3e3d3, L.key);
  lights.key.castShadow = true; lights.key.shadow.mapSize.set(2048, 2048);
  Object.assign(lights.key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4 });
  lights.key.shadow.radius = 6;
  lights.rim = new THREE.DirectionalLight(C.copperLight, L.rim);
  lights.fill = new THREE.HemisphereLight(0x9fb3c8, 0x090b0f, L.fill);
  lights.sweep = new THREE.SpotLight(C.copperLight, 0, 0, 0.35, 0.9, 1.2);
  scene.add(lights.key, lights.rim, lights.fill, lights.sweep, lights.sweep.target, lights.key.target, lights.rim.target);

  // Sol : récepteur d'ombre + ombre de contact.
  floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: 0.55 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const cs = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: contactShadowTexture(), transparent: true, depthWrite: false }));
  cs.rotation.x = -Math.PI / 2; cs.position.y = 0.002; cs.scale.set(4.6, 2.2, 1); scene.add(cs);

  carRoot = new THREE.Group(); scene.add(carRoot);
  const gltf = await new GLTFLoader().loadAsync(cfg.model);
  car = gltf.scene;
  // Orientation du modèle brut -> repère : X = longueur (avant vers +X), Y = haut.
  const r = cfg.modelRotation ?? [0, 0, 0];
  car.rotation.set(r[0], r[1], r[2]);
  car.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(car);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  // Mise à l'échelle sur la longueur réelle du 9N (3,897 m).
  const s = 3.897 / Math.max(size.x, size.z);
  car.position.sub(center).multiplyScalar(1);
  const wrap = new THREE.Group(); wrap.add(car); wrap.scale.setScalar(s);
  wrap.position.y = (size.y / 2) * s; carRoot.add(wrap);
  car.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = true; o.receiveShadow = true;
    const old = o.material;
    const hasVC = !!o.geometry.attributes.color;
    if (hasVC && cfg.vcSRGB !== false && !o.geometry.userData.lin) {
      // trimesh exporte des couleurs de sommets sRGB ; three les attend linéaires.
      const col = o.geometry.attributes.color; const c = new THREE.Color();
      for (let i = 0; i < col.count; i++) { c.setRGB(col.getX(i), col.getY(i), col.getZ(i), THREE.SRGBColorSpace); col.setXYZ(i, c.r, c.g, c.b); }
      o.geometry.userData.lin = true;
    }
    if (cfg.clay) { o.material = new THREE.MeshStandardMaterial({ color: 0xa7adb5, roughness: 0.55, metalness: 0, side: THREE.DoubleSide }); return; }
    const m = new THREE.MeshPhysicalMaterial({
      map: old.map ? (cfg.grade ? gradeMap(old.map, cfg.grade) : old.map) : null, vertexColors: hasVC && !cfg.paint,
      color: cfg.paint ? new THREE.Color(cfg.paint) : 0xffffff,
      roughness: cfg.roughness ?? 0.38, metalness: cfg.metalness ?? 0.15,
      clearcoat: cfg.clearcoat ?? 0.6, clearcoatRoughness: 0.12, side: THREE.DoubleSide,
    });
    if (cfg.paint && cfg.paintMix && hasVC) {
      // Teinte : mélange de la couleur d'origine (détails : vitres, phares) et de la peinture choisie.
      const col = o.geometry.attributes.color; const p = new THREE.Color(cfg.paint); const c = new THREE.Color();
      for (let i = 0; i < col.count; i++) {
        c.setRGB(col.getX(i), col.getY(i), col.getZ(i));
        const l = c.r * 0.3 + c.g * 0.59 + c.b * 0.11;
        const k = cfg.paintMix;
        col.setXYZ(i, p.r * (0.35 + l) * k + c.r * (1 - k), p.g * (0.35 + l) * k + c.g * (1 - k), p.b * (0.35 + l) * k + c.b * (1 - k));
      }
      m.vertexColors = true; m.color.set(0xffffff);
    }
    if (cfg.groundAO !== false) {
      // Occlusion au sol simulée : le bas de caisse s'assombrit près du sol (masque aussi les éclats de sol du maillage).
      m.onBeforeCompile = (sh) => {
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vWorldY;')
          .replace('#include <project_vertex>', '#include <project_vertex>\nvWorldY = (modelMatrix * vec4(transformed, 1.0)).y;');
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vWorldY;')
          .replace('#include <opaque_fragment>', 'outgoingLight *= mix(0.06, 1.0, smoothstep(0.03, 0.32, vWorldY));\n#include <opaque_fragment>');
      };
    }
    o.material = m;
  });
  if (cfg.carYawDeg) carRoot.rotation.y = THREE.MathUtils.degToRad(cfg.carYawDeg);
  window.__bbox = { size: size.toArray(), scale: s };
  return window.__bbox;
};

window.__setPose = (pose) => { cfg.pose = { ...cfg.pose, ...pose }; };

const lerp = (a, b, k) => a + (b - a) * k;
const ease = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));

// Pose de caméra : azimut (deg, 0 = de face, 90 = profil gauche), élévation (deg), distance, cible.
function placeCamera(az, el, dist, ty) {
  const a = THREE.MathUtils.degToRad(az), e = THREE.MathUtils.degToRad(el);
  camera.position.set(Math.cos(a) * Math.cos(e) * dist, Math.sin(e) * dist + ty, Math.sin(a) * Math.cos(e) * dist);
  camera.lookAt(0, ty, 0);
}

window.renderAt = (tMs) => {
  const p = cfg.pose; // pose finale (= image d'accueil)
  if (cfg.anim) {
    const T = cfg.anim.total;
    const k = ease(tMs / T);
    const az = lerp(p.az + cfg.anim.azFrom, p.az, ease(Math.min(1, tMs / (T * 0.8))));
    const dist = lerp(p.dist * 1.12, p.dist, k);
    placeCamera(az, lerp(p.el + 2, p.el, k), dist, p.ty);
    // Révélation : rim d'abord, puis key, puis balayage cuivre.
    const reveal = ease((tMs - T * 0.18) / (T * 0.62));
    lights.rim.intensity = L.rim * ease(tMs / (T * 0.3));
    lights.key.intensity = L.key * reveal;
    lights.fill.intensity = L.fill * reveal;
    scene.environmentIntensity = L.env * lerp(0.04, 1, reveal);
    const sw = (tMs - T * 0.35) / (T * 0.45);
    lights.sweep.intensity = sw > 0 && sw < 1 ? 60 * Math.sin(Math.PI * sw) : 0;
    lights.sweep.position.set(lerp(-6, 6, sw), 3.2, 3.2);
    lights.sweep.target.position.set(lerp(-2.5, 2.5, sw), 0.6, 0);
  } else {
    placeCamera(p.az, p.el, p.dist, p.ty);
  }
  const kp = cfg.keyPos ?? [3.5, 6, 5.5], rp = cfg.rimPos ?? [-6, 3, -4];
  lights.key.position.set(...kp); lights.key.target.position.set(0, 0.5, 0);
  lights.rim.position.set(...rp); lights.rim.target.position.set(0, 0.6, 0);
  renderer.render(scene, camera);
  return renderer.domElement.toDataURL('image/png');
};

// Projection écran (px) d'un point du monde, pour caler la ligne d'horizon de l'interface.
window.__project = (pts) => {
  return pts.map(([x, y, z]) => { const v = new THREE.Vector3(x, y, z).project(camera); return [Math.round((v.x + 1) / 2 * cfg.width), Math.round((1 - v.y) / 2 * cfg.height)]; });
};
