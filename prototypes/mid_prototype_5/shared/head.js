// The Tynel head, in 3D, hosting the beaches: the cream CRT with the bow tie
// ("Tynel face/"). It sits in the top corner and talks in one-line bubbles.
// It never plays and never hints at a solution. Its reactions are scripted
// and the same for everyone (the levels direction, rule 2).
//
// The emotes are material variants inside the GLB (KHR_materials_variants):
// screen, screen-happy, screen-thinking... Switching one swaps the screen
// mesh's material. The parts are separate nodes, so the bow tie wiggles
// while it talks and the head can turn on its own.

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export const EMOTES = ['neutral', 'happy', 'grin', 'wink', 'surprised', 'confused', 'thinking', 'sad', 'error', 'off'];

export async function createHead(canvas, url) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(26, 1, 0.05, 50);
  scene.add(new THREE.HemisphereLight(0xfff8ec, 0x8a7f78, 2.1));
  const sun = new THREE.DirectionalLight(0xffffff, 2.2);
  sun.position.set(2.5, 3.5, 4);
  scene.add(sun);
  const rim = new THREE.DirectionalLight(0xbfe3ff, 0.9);
  rim.position.set(-3, 1, -2);
  scene.add(rim);

  const gltf = await new GLTFLoader().loadAsync(url);
  const root = gltf.scene;
  const pivot = new THREE.Group();
  pivot.add(root);
  scene.add(pivot);

  // Centre it, and frame it so the head fills the canvas.
  const bounds = new THREE.Box3().setFromObject(root);
  const centre = bounds.getCenter(new THREE.Vector3());
  const size = bounds.getSize(new THREE.Vector3());
  root.position.sub(centre);
  const radius = Math.max(size.x, size.y, size.z) * 0.62;
  camera.position.set(0, size.y * 0.06, radius / Math.tan((camera.fov * Math.PI) / 360) * 1.02);
  camera.lookAt(0, 0, 0);

  // The emote materials, from the GLB's own list.
  const json = gltf.parser.json;
  const screen = root.getObjectByName('screen');
  const bowtie = root.getObjectByName('bowtie');
  const knot = root.getObjectByName('knot');
  const led = root.getObjectByName('led');
  const materials = {};
  await Promise.all((json.materials || []).map(async (m, i) => {
    if (m.name === 'screen' || m.name.startsWith('screen-')) {
      const name = m.name === 'screen' ? 'neutral' : m.name.slice(7);
      materials[name] = await gltf.parser.getDependency('material', i);
    }
  }));
  const screenMesh = screen.isMesh ? screen : screen.getObjectByProperty('isMesh', true);

  let emote = 'neutral';
  let talkUntil = 0;
  let bootAt = null;
  let reactAt = -1e9;
  const setEmote = (name) => {
    if (!materials[name]) return;
    emote = name;
    screenMesh.material = materials[name];
  };

  function resize() {
    const r = canvas.getBoundingClientRect();
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.setSize(Math.max(1, r.width), Math.max(1, r.height), false);
    camera.aspect = r.width / Math.max(1, r.height);
    camera.updateProjectionMatrix();
  }
  resize();

  const baseBow = bowtie ? bowtie.rotation.z : 0;
  const baseKnot = knot ? knot.rotation.z : 0;

  function frame(real) {
    // Switching on: the screen flickers between off and the first emote.
    if (bootAt != null) {
      const t = real - bootAt;
      if (t < 900) screenMesh.material = materials[(Math.floor(t / 90) % 3 === 0 && t > 300) ? emote : 'off'];
      else { screenMesh.material = materials[emote]; bootAt = null; }
    }
    const talking = real < talkUntil;
    const k = (real - reactAt) / 600;
    const hop = k >= 0 && k < 1 ? Math.sin(k * Math.PI) * 0.06 * (1 - k) : 0;
    pivot.position.y = Math.sin(real / 900) * 0.02 + hop;
    pivot.rotation.y = -0.42 + Math.sin(real / 2300) * 0.08 + (talking ? Math.sin(real / 260) * 0.03 : 0);
    pivot.rotation.x = 0.06 + (talking ? Math.sin(real / 180) * 0.015 : 0);
    pivot.rotation.z = Math.sin(real / 1700) * 0.02;
    if (bowtie) bowtie.rotation.z = baseBow + (talking ? Math.sin(real / 70) * 0.18 : Math.sin(real / 1100) * 0.03);
    if (knot) knot.rotation.z = baseKnot + (talking ? Math.sin(real / 70) * 0.18 : 0);
    if (led) led.visible = Math.floor(real / 700) % 4 !== 0;
    renderer.render(scene, camera);
  }

  setEmote('off');
  return {
    frame, resize, setEmote,
    get emote() { return emote; },
    boot: (real, to = 'happy') => { emote = to; bootAt = real; },
    talk: (real, ms) => { talkUntil = real + ms; },
    react: (real) => { reactAt = real; },
  };
}
