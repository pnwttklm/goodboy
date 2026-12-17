// The dense play space of each set. Y is up. X changes fastest in a
// texture slice. The two disconnected Cloud floors can share one texture
// because the upstairs set has its own range of Z coordinates.
export const probeVolumes = {
  airport: [-16, -0.5, -14, 64, 14, 62, 0.5],
  motorway: [-16, -0.5, -37, 52, 24, 120, 0.625],
  cloud: [-21, 0.75, -88, 84, 14, 244, 0.5],
  siam: [-24, -0.6, -38, 72, 15, 120, 0.625],
  yaowarat: [-12, -0.5, -21, 48, 19, 82, 0.5],
  field: [-19, -0.5, -20, 64, 14, 68, 0.6],
  arrival: [-12, -0.5, -12, 48, 13, 48, 0.5],
  ward: [-17, -0.5, -21, 68, 11, 76, 0.5],
}
export const upperDeckOffset = 21.75
export const upperDeckZ = -59
export const radianceRange = 2.4
