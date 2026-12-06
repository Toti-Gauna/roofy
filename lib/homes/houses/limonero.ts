import type { Home } from '../model';

/**
 * PH Limonero: a «PH» at the front of a deep lot between party walls. Living and kitchen to the street, a terracotta
 * patio in the middle with a lemon tree and the grill, the two bedrooms and the bathroom at the back. High ceilings.
 */
export const limonero: Home = {
  id: 'limonero',
  wallH: 3.0,
  start: 'living',
  rooms: [
    { id: 'living', kind: 'living', x0: 0, z0: 0, x1: 5.6, z1: 4.8, interior: true, floor: 'wood' },
    { id: 'cocina', kind: 'cocina', x0: 5.6, z0: 0, x1: 8.6, z1: 4.8, interior: true, floor: 'tile' },
    { id: 'patio', kind: 'patio', x0: 0, z0: 4.8, x1: 8.6, z1: 9.8, interior: false, floor: 'terracotta' },
    { id: 'dormitorio', kind: 'dormitorio', n: 1, x0: 0, z0: 9.8, x1: 4, z1: 13.8, interior: true, floor: 'wood' },
    { id: 'bano', kind: 'bano', x0: 4, z0: 9.8, x1: 5.8, z1: 13.8, interior: true, floor: 'tileSmall' },
    { id: 'dormitorio2', kind: 'dormitorio', n: 2, x0: 5.8, z0: 9.8, x1: 8.6, z1: 13.8, interior: true, floor: 'wood' },
  ],
  openings: [
    // To the street.
    { axis: 'x', at: 0, from: 1.0, to: 3.2, bottom: 0.9, top: 2.5, kind: 'window' },
    { axis: 'x', at: 0, from: 4.4, to: 5.3, bottom: 0, top: 2.3, kind: 'door', hinge: 'to', swing: '+' },
    { axis: 'x', at: 0, from: 6.4, to: 8.0, bottom: 1.1, top: 2.3, kind: 'window' },
    // Living and kitchen to the patio.
    { axis: 'x', at: 4.8, from: 0.6, to: 1.8, bottom: 0, top: 2.5, kind: 'window' },
    { axis: 'x', at: 4.8, from: 1.8, to: 3.6, bottom: 0, top: 2.5, kind: 'open' },
    { axis: 'x', at: 4.8, from: 6.6, to: 7.5, bottom: 0, top: 2.3, kind: 'door', hinge: 'from', swing: '-' },
    { axis: 'z', at: 5.6, from: 0.6, to: 2.4, bottom: 0, top: 2.5, kind: 'open' },
    // The back row, from the patio.
    { axis: 'x', at: 9.8, from: 0.6, to: 2.4, bottom: 0.9, top: 2.3, kind: 'window' },
    { axis: 'x', at: 9.8, from: 3.0, to: 3.85, bottom: 0, top: 2.3, kind: 'door', hinge: 'to', swing: '+' },
    { axis: 'x', at: 9.8, from: 4.4, to: 5.2, bottom: 0, top: 2.3, kind: 'door', hinge: 'from', swing: '+' },
    { axis: 'x', at: 9.8, from: 6.1, to: 6.95, bottom: 0, top: 2.3, kind: 'door', hinge: 'from', swing: '+' },
    { axis: 'x', at: 9.8, from: 7.2, to: 8.2, bottom: 0.9, top: 2.3, kind: 'window' },
  ],
  items: [
    // Living
    { type: 'rug', x: 2.0, z: 3.3, w: 2.8, d: 2.2, face: 'S', tone: 'rugDark' },
    { type: 'sofa', x: 0.55, z: 3.3, w: 2.3, d: 0.95, face: 'E', tone: 'sage' },
    { type: 'coffeeTable', x: 2.0, z: 3.3, w: 1.1, d: 0.6, face: 'E' },
    { type: 'tvUnit', x: 5.29, z: 3.6, w: 1.8, d: 0.47, face: 'W' },
    { type: 'armchair', x: 2.6, z: 1.0, w: 0.8, d: 0.75, face: 'S', tone: 'cognac' },
    { type: 'shelf', x: 0.23, z: 0.9, w: 1.2, d: 0.32, face: 'E' },
    { type: 'floorLamp', x: 3.9, z: 0.5, w: 0.4, d: 0.4, face: 'S' },
    { type: 'plant', x: 5.15, z: 4.4, w: 0.5, d: 0.5, face: 'S' },
    { type: 'art', x: 0.09, z: 3.3, w: 1.4, d: 0.04, face: 'E', tone: 'terracotta' },
    // Kitchen
    { type: 'kitchenRun', x: 8.23, z: 2.0, w: 3.2, d: 0.6, face: 'W', sink: 1.2, cooktop: 2.5 },
    { type: 'uppers', x: 8.37, z: 2.6, w: 1.6, d: 0.33, face: 'W' },
    { type: 'fridge', x: 8.2, z: 4.1, w: 0.66, d: 0.65, face: 'W' },
    { type: 'dining', x: 6.7, z: 2.0, w: 1.3, d: 0.8, face: 'W' },
    { type: 'pendant', x: 6.7, z: 2.0, w: 0.6, d: 0.6, face: 'S' },
    // Patio
    { type: 'bbq', x: 8.32, z: 7.3, w: 1.2, d: 0.7, face: 'W' },
    { type: 'outdoorDining', x: 5.0, z: 7.3, w: 1.4, d: 0.9, face: 'S' },
    { type: 'bench', x: 2.0, z: 9.45, w: 1.0, d: 0.4, face: 'N' },
    { type: 'planter', x: 0.4, z: 5.6, w: 0.5, d: 0.5, face: 'S' },
    { type: 'planter', x: 0.4, z: 9.3, w: 0.5, d: 0.5, face: 'S' },
    // Bedroom 1
    { type: 'rug', x: 1.9, z: 11.3, w: 2.4, d: 1.4, face: 'S', tone: 'rug' },
    { type: 'bedDouble', x: 1.9, z: 12.65, w: 1.6, d: 2.0, face: 'N' },
    { type: 'nightstand', x: 0.75, z: 13.5, w: 0.45, d: 0.4, face: 'N' },
    { type: 'nightstand', x: 3.05, z: 13.5, w: 0.45, d: 0.4, face: 'N' },
    { type: 'wardrobe', x: 0.37, z: 10.8, w: 1.6, d: 0.6, face: 'E' },
    { type: 'art', x: 1.9, z: 13.71, w: 1.2, d: 0.04, face: 'N', tone: 'sage' },
    // Bathroom
    { type: 'shower', x: 4.9, z: 13.18, w: 1.66, d: 1.1, face: 'N' },
    { type: 'vanity', x: 4.31, z: 11.2, w: 0.9, d: 0.48, face: 'E' },
    { type: 'toilet', x: 5.44, z: 11.7, w: 0.4, d: 0.58, face: 'W' },
    // Bedroom 2
    { type: 'rug', x: 7.1, z: 11.6, w: 1.4, d: 1.2, face: 'S', tone: 'rug' },
    { type: 'bedSingle', x: 7.9, z: 12.73, w: 1.0, d: 2.0, face: 'N' },
    { type: 'desk', x: 6.15, z: 12.6, w: 1.1, d: 0.55, face: 'E' },
    { type: 'plant', x: 8.2, z: 10.3, w: 0.4, d: 0.4, face: 'S' },
  ],
  site: { kind: 'ph', lot: { x0: 0, z0: 0, x1: 8.6, z1: 13.8 }, trees: [{ x: 1.6, z: 7.4, s: 0.62 }] },
  viewpoints: [
    { room: 'living', x: 4.8, z: 1.0, yaw: -130, pitch: -6 },
    { room: 'cocina', x: 5.95, z: 0.45, yaw: 128, pitch: -9 },
    { room: 'patio', x: 6.8, z: 5.3, yaw: -150, pitch: -4 },
    { room: 'dormitorio', x: 3.4, z: 10.4, yaw: -150, pitch: -10 },
    { room: 'bano', x: 4.9, z: 10.3, yaw: 180, pitch: -12 },
    { room: 'dormitorio2', x: 6.5, z: 10.5, yaw: 150, pitch: -10 },
  ],
  infos: [
    { id: 'techos', room: 'living', x: 2.8, y: 2.95, z: 2.4 },
    { id: 'pinotea', room: 'living', x: 3.2, y: 0.02, z: 2.0 },
    { id: 'limonero', room: 'patio', x: 1.6, y: 2.0, z: 7.4 },
    { id: 'parrilla', room: 'patio', x: 8.3, y: 1.2, z: 7.3 },
  ],
  walk: [
    [4.85, 0.5],
    [4.2, 3.4],
    [2.7, 4.3],
    [2.7, 5.6],
    [3.4, 7.0],
    [3.4, 9.3],
    [3.4, 10.5],
  ],
};
