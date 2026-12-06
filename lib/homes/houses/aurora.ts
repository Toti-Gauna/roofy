import type { Home } from '../model';

/**
 * Casa Aurora: one floor, L-shaped, a patio and a pool to the north (the sun comes from the north: the house is in
 * Argentina). The house of the 360 tour page and of the portal's first listing.
 */
export const aurora: Home = {
  id: 'aurora',
  wallH: 2.7,
  start: 'living',
  rooms: [
    { id: 'living', kind: 'living', x0: 0, z0: 0, x1: 6.5, z1: 5.2, interior: true, floor: 'wood' },
    { id: 'cocina', kind: 'cocina', x0: 6.5, z0: 0, x1: 11, z1: 5.2, interior: true, floor: 'tile' },
    { id: 'dormitorio', kind: 'dormitorio', x0: 0, z0: 5.2, x1: 5, z1: 9.4, interior: true, floor: 'wood' },
    { id: 'bano', kind: 'bano', x0: 5, z0: 5.2, x1: 7.6, z1: 9.4, interior: true, floor: 'tileSmall' },
    { id: 'patio', kind: 'patio', x0: -1.5, z0: -10.5, x1: 12.5, z1: 0, interior: false, floor: 'grass' },
  ],
  openings: [
    { axis: 'x', at: 0, from: 1, to: 3.3, bottom: 0, top: 2.4, kind: 'window' },
    { axis: 'x', at: 0, from: 3.3, to: 5.5, bottom: 0, top: 2.4, kind: 'open' },
    { axis: 'x', at: 0, from: 7.4, to: 10.2, bottom: 1, top: 2.2, kind: 'window' },
    { axis: 'z', at: 11, from: 1.9, to: 3.1, bottom: 1.1, top: 2.2, kind: 'window' },
    { axis: 'x', at: 5.2, from: 8.2, to: 9.8, bottom: 1, top: 2.2, kind: 'window' },
    { axis: 'z', at: 6.5, from: 0.9, to: 4.5, bottom: 0, top: 2.45, kind: 'open' },
    { axis: 'x', at: 5.2, from: 3.9, to: 4.8, bottom: 0, top: 2.1, kind: 'door', hinge: 'from', swing: '+' },
    { axis: 'z', at: 5, from: 5.6, to: 6.4, bottom: 0, top: 2.1, kind: 'door', hinge: 'from', swing: '+' },
    { axis: 'z', at: 0, from: 6.6, to: 8.4, bottom: 0.9, top: 2.2, kind: 'window' },
    { axis: 'x', at: 9.4, from: 6, to: 7, bottom: 1.7, top: 2.2, kind: 'window' },
  ],
  items: [
    // Living
    { type: 'rug', x: 2.9, z: 2.8, w: 3.6, d: 3.0, face: 'S', tone: 'rug' },
    { type: 'sofa', x: 4.03, z: 2.8, w: 2.64, d: 0.97, face: 'W', tone: 'linen' },
    { type: 'coffeeTable', x: 2.7, z: 2.8, w: 1.2, d: 0.8, face: 'W' },
    { type: 'tvUnit', x: 0.31, z: 2.7, w: 2.44, d: 0.47, face: 'E' },
    { type: 'armchair', x: 1.75, z: 4.58, w: 0.8, d: 0.75, face: 'N', tone: 'cognac' },
    { type: 'art', x: 1.8, z: 5.13, w: 1.7, d: 0.04, face: 'N' },
    { type: 'floorLamp', x: 4.95, z: 1.15, w: 0.4, d: 0.4, face: 'S' },
    { type: 'plant', x: 6.05, z: 0.45, w: 0.5, d: 0.5, face: 'S' },
    // Kitchen
    { type: 'kitchenRun', x: 10.63, z: 2.4, w: 4.0, d: 0.6, face: 'W', cooktop: 3.2 },
    { type: 'kitchenRun', x: 8.77, z: 0.37, w: 3.13, d: 0.6, face: 'S', sink: 1.6 },
    { type: 'uppers', x: 10.77, z: 1.1, w: 1.4, d: 0.33, face: 'W' },
    { type: 'uppers', x: 10.77, z: 3.8, w: 1.2, d: 0.33, face: 'W' },
    { type: 'fridge', x: 10.6, z: 4.8, w: 0.66, d: 0.65, face: 'W' },
    { type: 'island', x: 8.8, z: 2.07, w: 1.64, d: 0.95, face: 'S' },
    { type: 'dining', x: 8.4, z: 4.2, w: 2.2, d: 0.9, face: 'S' },
    { type: 'pendant', x: 8.4, z: 4.2, w: 0.6, d: 0.6, face: 'S' },
    // Bedroom
    { type: 'rug', x: 2.4, z: 8.0, w: 3.0, d: 2.4, face: 'S', tone: 'rug' },
    { type: 'bedDouble', x: 2.4, z: 8.25, w: 1.9, d: 2.15, face: 'N' },
    { type: 'nightstand', x: 1.0, z: 9.07, w: 0.5, d: 0.45, face: 'N' },
    { type: 'nightstand', x: 3.8, z: 9.07, w: 0.5, d: 0.45, face: 'N' },
    { type: 'wardrobe', x: 1.81, z: 5.57, w: 3.48, d: 0.6, face: 'S' },
    { type: 'art', x: 2.4, z: 9.33, w: 1.3, d: 0.04, face: 'N', tone: 'ochre' },
    // Bathroom
    { type: 'vanity', x: 7.29, z: 6.7, w: 1.4, d: 0.48, face: 'W' },
    { type: 'toilet', x: 7.24, z: 7.8, w: 0.4, d: 0.58, face: 'W' },
    { type: 'shower', x: 6.3, z: 8.79, w: 2.46, d: 1.08, face: 'N' },
    // Patio
    { type: 'lounger', x: 3.55, z: -3.1, w: 0.7, d: 1.9, face: 'S' },
    { type: 'lounger', x: 4.75, z: -3.1, w: 0.7, d: 1.9, face: 'S' },
    { type: 'outdoorDining', x: 9.0, z: -1.9, w: 1.6, d: 1.0, face: 'S' },
    { type: 'planter', x: 0.4, z: -0.5, w: 0.5, d: 0.5, face: 'S' },
    { type: 'planter', x: 6.0, z: -0.5, w: 0.5, d: 0.5, face: 'S' },
    { type: 'planter', x: 10.6, z: -0.5, w: 0.5, d: 0.5, face: 'S' },
  ],
  site: {
    kind: 'garden',
    lot: { x0: -4, z0: -10.9, x1: 15, z1: 12.5 },
    pool: { x0: 2.5, z0: -7.6, x1: 8.5, z1: -4.4 },
    deck: { x0: 0, z0: -3.2, x1: 11, z1: 0 },
    trees: [
      { x: -2.2, z: -8.6, s: 1.15 },
      { x: 12.9, z: -8.9, s: 1.0 },
      { x: 12.6, z: 8.3, s: 1.1 },
      { x: -2.4, z: 10.6, s: 0.9 },
    ],
  },
  viewpoints: [
    { room: 'living', x: 5.5, z: 4.2, yaw: -42, pitch: -6 },
    { room: 'cocina', x: 7.0, z: 3.0, yaw: 78, pitch: -8 },
    { room: 'dormitorio', x: 4.3, z: 6.1, yaw: -140, pitch: -10 },
    { room: 'bano', x: 5.8, z: 6.6, yaw: 125, pitch: -10 },
    { room: 'patio', x: 5.6, z: -9.2, yaw: 180, pitch: -8 },
  ],
  infos: [
    { id: 'ventanal', room: 'living', x: 2.15, y: 1.55, z: 0.05 },
    { id: 'piso', room: 'living', x: 2.6, y: 0.02, z: 4.4 },
    { id: 'isla', room: 'cocina', x: 8.8, y: 0.98, z: 2.1 },
    { id: 'placard', room: 'dormitorio', x: 1.9, y: 1.5, z: 5.9 },
    { id: 'ducha', room: 'bano', x: 6.0, y: 1.6, z: 8.8 },
    { id: 'pileta', room: 'patio', x: 5.5, y: 0.0, z: -6 },
  ],
  walk: [
    [4.4, -2.6],
    [4.4, 0.2],
    [5.0, 2.2],
    [4.4, 4.6],
    [4.35, 5.6],
    [4.3, 6.5],
    [3.0, 6.7],
    [4.6, 6.0],
    [5.6, 6.0],
    [6.3, 7.3],
  ],
  aoZones: [
    { x0: 0, z0: 0, x1: 11, z1: 5.2 },
    { x0: 0, z0: 5.2, x1: 5, z1: 9.4 },
    { x0: 5, z0: 5.2, x1: 7.6, z1: 9.4 },
  ],
};
