import * as THREE from 'three';
import { ItemSystem } from './items/system';
import { ITEMS } from './items/defs';

// Minimal scaffold: ground, a "dog" cube you can move with WASD/arrows.
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87ceeb);
const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.1, 200);

scene.add(new THREE.HemisphereLight(0xffffff, 0x444444, 1.2));
const sun = new THREE.DirectionalLight(0xffffff, 1.5);
sun.position.set(5, 10, 5);
scene.add(sun);

const ground = new THREE.Mesh(new THREE.PlaneGeometry(50, 50), new THREE.MeshStandardMaterial({ color: 0x777777 }));
ground.rotation.x = -Math.PI / 2;
scene.add(ground);

const dog = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.5, 1), new THREE.MeshStandardMaterial({ color: 0xe0a030 }));
dog.position.y = 0.25;
scene.add(dog);

const items = new ItemSystem(scene);
ITEMS.forEach((d, i) => {
  const a = (i / ITEMS.length) * Math.PI * 2;
  items.spawn(d.id, new THREE.Vector3(Math.cos(a) * 6, 0, Math.sin(a) * 6));
});

const keys = new Set<string>();
addEventListener('keydown', (e) => keys.add(e.code));
addEventListener('keyup', (e) => keys.delete(e.code));
addEventListener('blur', () => keys.clear());
addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

let lastFrame = 0;
if (import.meta.env.DEV) (window as unknown as { __game: unknown }).__game = { dog, items }; // test hook (dev only)
renderer.setAnimationLoop((time) => {
  const dt = lastFrame ? Math.min((time - lastFrame) / 1000, 0.05) : 0;
  lastFrame = time;
  const x = +(keys.has('KeyD') || keys.has('ArrowRight')) - +(keys.has('KeyA') || keys.has('ArrowLeft'));
  const z = +(keys.has('KeyS') || keys.has('ArrowDown')) - +(keys.has('KeyW') || keys.has('ArrowUp'));
  dog.position.x += x * 5 * items.speedMult * dt;
  dog.position.z += z * 5 * items.speedMult * dt;
  items.update(dt, dog.position);
  camera.position.set(dog.position.x, 6, dog.position.z + 8);
  camera.lookAt(dog.position);
  renderer.render(scene, camera);
});
