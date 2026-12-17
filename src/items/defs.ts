export type Slot = 'mouth' | 'vest' | 'collar' | 'backpack';
export type Fx = 'decoy' | 'chili' | 'tesla' | 'smoke' | 'firecracker' | 'rocket' | 'radio' | 'pads';
export interface ItemDef {
  id: string; name: string; slot: Slot; fx: Fx;
  radius: number; duration: number; cooldown: number; noise: number; singleUse: boolean; desc: string;
}
export const ITEMS: ItemDef[] = [
  { id: 'decoy-drone', name: 'Squeaky Decoy Drone', slot: 'vest', fx: 'decoy', radius: 12, duration: 8, cooldown: 20, noise: 3, singleUse: false, desc: 'Decoy noise 3 in 12 m for 8 s. Mochi stands still.' },
  { id: 'chili-bomb', name: 'Chili Bomb', slot: 'mouth', fx: 'chili', radius: 4, duration: 3, cooldown: 0, noise: 2, singleUse: true, desc: 'Stun 4 m for 3 s. Sneezing is noise 2; no barking 5 s.' },
  { id: 'tesla-coil', name: 'Tesla Bark Coil', slot: 'vest', fx: 'tesla', radius: 5, duration: 2.5, cooldown: 15, noise: 3, singleUse: false, desc: 'Bark stuns 5 m for 2.5 s. Crackle is noise 3 in 15 m.' },
  { id: 'smoke-canister', name: 'KGB Smoke Canister', slot: 'vest', fx: 'smoke', radius: 6, duration: 6, cooldown: 18, noise: 1, singleUse: false, desc: '6 m cloud for 6 s muffles sound. Hiss is noise 1.' },
  { id: 'firecracker-string', name: 'Firecracker String', slot: 'mouth', fx: 'firecracker', radius: 20, duration: 10, cooldown: 0, noise: 3, singleUse: true, desc: 'Pops along 20 m for 10 s at noise 3.' },
  { id: 'rocket-harness', name: 'Rocket Harness', slot: 'vest', fx: 'rocket', radius: 0, duration: 2, cooldown: 12, noise: 0, singleUse: false, desc: 'Speed x2.5 for 2 s. Crashes are loud.' },
  { id: 'transistor-radio', name: "Krit's Transistor Radio", slot: 'backpack', fx: 'radio', radius: 10, duration: 15, cooldown: 0, noise: 2, singleUse: true, desc: 'Decoy noise 2 in 10 m for 15 s.' },
  { id: 'silent-pads', name: 'Silent Pads', slot: 'collar', fx: 'pads', radius: 0, duration: 20, cooldown: 0, noise: 0, singleUse: true, desc: 'Footstep noise 0 for 20 s once worn.' },
];
export const DEFS: Record<string, ItemDef> = Object.fromEntries(ITEMS.map((d) => [d.id, d]));
