import * as THREE from 'three';
import { DEFS, ItemDef, Slot } from './defs';
import { makeItemMesh } from './placeholders';

export interface NoiseEvent { pos: THREE.Vector3; radius: number; level: number; duration: number; kind: 'noise' | 'stun' | 'smoke' }
export class NoiseEvents {
  private cbs: ((e: NoiseEvent) => void)[] = [];
  on(cb: (e: NoiseEvent) => void) { this.cbs.push(cb); }
  emit(e: NoiseEvent) { this.cbs.forEach((c) => c(e)); }
}

interface Pickup { id: string; obj: THREE.Group; glint: THREE.Mesh; base: THREE.Vector3 }
interface Ring { mesh: THREE.Mesh; t: number; dur: number; r: number }
const COL = { noise: 0xe8601c, stun: 0x4aa8ff, smoke: 0xaaaaaa };

export class ItemSystem {
  events = new NoiseEvents();
  slots: { mouth: string | null; vest: string | null; collar: string | null } = { mouth: null, vest: null, collar: null };
  backpack: string[] = [];
  private pickups: Pickup[] = [];
  private rings: Ring[] = [];
  private cd = new Map<string, number>();
  private boost = { mult: 1, t: 0 };
  private noiseT = 0; // silent pads time left
  private muffleT = 0;
  private dog = new THREE.Vector3();
  private time = 0;
  private hud = document.createElement('div');
  private toastEl = document.createElement('div');
  private toastT = 0;
  private lastHud = '';

  constructor(private scene: THREE.Scene) {
    Object.assign(this.hud.style, { position: 'fixed', left: '10px', bottom: '10px', font: '12px monospace', color: '#fff', background: 'rgba(0,0,0,.55)', padding: '8px', borderRadius: '6px', whiteSpace: 'pre', pointerEvents: 'none' });
    Object.assign(this.toastEl.style, { position: 'fixed', left: '50%', bottom: '24px', transform: 'translateX(-50%)', font: '16px monospace', color: '#ffd9a0', textShadow: '0 1px 3px #000', pointerEvents: 'none' });
    document.body.append(this.hud, this.toastEl);
    addEventListener('keydown', (e) => {
      if (e.repeat) return;
      if (e.code === 'KeyE') this.tryPickup();
      else if (e.code === 'Space') { e.preventDefault(); this.use('vest'); }
      else if (e.code === 'KeyQ') this.use('mouth');
      else if (e.code === 'KeyR') this.use('backpack');
    });
  }

  get speedMult() { return this.boost.t > 0 ? this.boost.mult : 1; }
  get barkMuffled() { return this.slots.mouth !== null || this.muffleT > 0; }
  get footstepNoise() { return this.noiseT > 0 ? 0 : 1; }

  // engine primitives
  radiusStun(pos: THREE.Vector3, r: number, dur: number) { this.ring(pos, r, dur, COL.stun); this.events.emit({ pos: pos.clone(), radius: r, level: 0, duration: dur, kind: 'stun' }); }
  decoyNoise(pos: THREE.Vector3, r: number, dur: number, level: number) { this.ring(pos, r, dur, COL.noise); this.events.emit({ pos: pos.clone(), radius: r, level, duration: dur, kind: 'noise' }); }
  speedBoost(mult: number, dur: number) { this.boost = { mult, t: dur }; }
  noiseRadius(level: number) { this.events.emit({ pos: this.dog.clone(), radius: level * 5, level, duration: 0.5, kind: 'noise' }); this.ring(this.dog, level * 5, 0.5, COL.noise); }

  spawn(id: string, pos: THREE.Vector3) {
    const obj = makeItemMesh(id);
    obj.position.copy(pos).setY(0.3);
    const glint = new THREE.Mesh(new THREE.RingGeometry(0.25, 0.32, 24), new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, side: THREE.DoubleSide, depthWrite: false }));
    glint.rotation.x = -Math.PI / 2;
    glint.position.set(pos.x, 0.03, pos.z);
    this.scene.add(obj, glint);
    this.pickups.push({ id, obj, glint, base: pos.clone() });
  }

  private ring(pos: THREE.Vector3, r: number, dur: number, color: number) {
    if (r <= 0) return;
    const mesh = new THREE.Mesh(new THREE.RingGeometry(0.94, 1, 48), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false }));
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(pos.x, 0.05, pos.z);
    this.scene.add(mesh);
    this.rings.push({ mesh, t: 0, dur: Math.max(dur, 0.5), r });
  }

  private toast(s: string) { this.toastEl.textContent = s; this.toastT = 2.5; }

  private tryPickup() {
    let best = -1, bd = 1;
    this.pickups.forEach((p, i) => { const d = p.base.distanceTo(this.dog.clone().setY(0)); if (d < bd) { bd = d; best = i; } });
    if (best < 0) return;
    const p = this.pickups[best], def = DEFS[p.id];
    if (def.slot === 'backpack') {
      if (this.backpack.length >= 3) return this.toast('Backpack full');
      this.backpack.push(def.id);
    } else {
      const old = this.slots[def.slot];
      if (old) this.spawn(old, this.dog.clone().add(new THREE.Vector3(1.6, 0, 0)));
      this.slots[def.slot] = def.id;
      if (def.fx === 'pads') this.noiseT = def.duration;
    }
    this.scene.remove(p.obj, p.glint);
    this.pickups.splice(best, 1);
    this.toast(`Picked up ${def.name} (${def.slot})`);
  }

  private use(slot: 'mouth' | 'vest' | 'backpack') {
    const id = slot === 'backpack' ? this.backpack[0] : this.slots[slot];
    if (!id) return;
    const d = DEFS[id];
    if ((this.cd.get(id) ?? 0) > 0) return this.toast(`${d.name} cooling down`);
    this.fire(d);
    this.toast(`Used ${d.name}`);
    if (d.singleUse) { if (slot === 'backpack') this.backpack.shift(); else this.slots[slot] = null; }
    else this.cd.set(id, d.cooldown);
  }

  private fire(d: ItemDef) {
    const p = this.dog.clone().setY(0);
    switch (d.fx) {
      case 'decoy': this.decoyNoise(p, d.radius, d.duration, d.noise); break;
      case 'chili': this.radiusStun(p, d.radius, d.duration); this.decoyNoise(p, 10, 3, d.noise); this.muffleT = 5; break;
      case 'tesla': this.radiusStun(p, d.radius, d.duration); this.decoyNoise(p, 15, 1, d.noise); break;
      case 'smoke': this.ring(p, d.radius, d.duration, COL.smoke); this.events.emit({ pos: p, radius: d.radius, level: 0, duration: d.duration, kind: 'smoke' }); this.noiseRadius(d.noise); break;
      case 'firecracker': for (let i = 0; i < 6; i++) setTimeout(() => this.decoyNoise(p.clone().add(new THREE.Vector3(0, 0, -(i * d.radius) / 5)), 6, 1.5, d.noise), i * (d.duration * 1000) / 6); break;
      case 'rocket': this.speedBoost(2.5, d.duration); break;
      case 'radio': this.decoyNoise(p, d.radius, d.duration, d.noise); break;
      default: break;
    }
  }

  update(dt: number, dogPos: THREE.Vector3) {
    this.dog.copy(dogPos);
    this.time += dt;
    this.cd.forEach((v, k) => this.cd.set(k, Math.max(0, v - dt)));
    this.boost.t = Math.max(0, this.boost.t - dt);
    this.muffleT = Math.max(0, this.muffleT - dt);
    if (this.noiseT > 0 && (this.noiseT -= dt) <= 0) { this.noiseT = 0; if (this.slots.collar === 'silent-pads') { this.slots.collar = null; this.toast('Silent Pads worn out'); } }
    this.pickups.forEach((p, i) => {
      p.obj.position.y = 0.3 + Math.sin(this.time * 2 + i) * 0.06;
      p.obj.rotation.y += dt;
      const k = 0.5 + 0.5 * Math.sin(this.time * 4 + i);
      p.glint.scale.setScalar(1 + k * 0.7);
      (p.glint.material as THREE.MeshBasicMaterial).opacity = 0.9 - k * 0.7;
    });
    this.rings = this.rings.filter((r) => {
      r.t += dt;
      const k = r.t / r.dur;
      if (k >= 1) { this.scene.remove(r.mesh); r.mesh.geometry.dispose(); (r.mesh.material as THREE.Material).dispose(); return false; }
      r.mesh.scale.setScalar(Math.max(0.01, r.r * Math.min(1, r.t / 0.4)));
      (r.mesh.material as THREE.MeshBasicMaterial).opacity = 0.6 * (1 - k);
      return true;
    });
    this.toastT -= dt;
    if (this.toastT <= 0) this.toastEl.textContent = '';
    this.renderHud();
  }

  private line(label: string, id: string | null) {
    if (!id) return `${label}: -`;
    const c = this.cd.get(id) ?? 0;
    return `${label}: ${DEFS[id].name}${c > 0 ? ` (${c.toFixed(0)}s)` : ''}${id === 'silent-pads' && this.noiseT > 0 ? ` (${this.noiseT.toFixed(0)}s)` : ''}`;
  }

  private renderHud() {
    const s = [this.line('Mouth [Q]', this.slots.mouth), this.line('Vest  [Space]', this.slots.vest), this.line('Collar', this.slots.collar),
      `Pack  [R]: ${this.backpack.map((i) => DEFS[i].name).join(', ') || '-'}`, this.barkMuffled ? 'Bark MUFFLED' : '', 'WASD move | E pick up'].filter(Boolean).join('\n');
    if (s !== this.lastHud) { this.hud.textContent = s; this.lastHud = s; }
  }
}
export type { Slot };
