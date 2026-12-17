// Each choice modifies an action the player has already learned.
export const prototypes = [
  { key: 'pads', id: 'silent-pads', name: 'Silent pads', label: 'Quicker quiet steps', x: -6.1 },
  { key: 'drone', id: 'decoy-drone', name: 'Decoy drone', label: 'A longer distraction', x: 0.1 },
  { key: 'dash', id: 'rocket-harness', name: 'Sprint rig', label: 'Dash more often', x: 6.3 },
].map((item) => ({ ...item, z: -76.52 }))
export const booth = (key) => prototypes.find((q) => q.key === key)
export const exhibition = ['smoke-canister', 'firecracker-string', 'tesla-coil', 'chili-bomb']
export const relayDuration = 10.8
export const signalDuration = 7.2
export const dashRecovery = (s) => (s.id === 'field' ? 1.52 : 1.94) * (s.story.gear === 'dash' ? 0.6 : 1)
