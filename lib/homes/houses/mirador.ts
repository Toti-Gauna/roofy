import type { Home } from '../model';

/**
 * Departamento Mirador: three rooms (ambientes) on an eighth floor, a balcony to the north over the city and the river,
 * the bedrooms to the back. Between two buildings, so its windows look only to the front and to the back.
 */
export const mirador: Home = {
  id: 'mirador',
  wallH: 2.6,
  start: 'living',
  rooms: [
    { id: 'living', kind: 'living', x0: 0, z0: 0, x1: 6.2, z1: 4.4, interior: true, floor: 'wood' },
    { id: 'cocina', kind: 'cocina', x0: 6.2, z0: 0, x1: 9, z1: 4.4, interior: true, floor: 'tile' },
    { id: 'pasillo', kind: 'pasillo', x0: 3.6, z0: 4.4, x1: 9, z1: 5.6, interior: true, floor: 'wood' },
    { id: 'dormitorio', kind: 'dormitorio', n: 1, x0: 0, z0: 4.4, x1: 3.6, z1: 8.4, interior: true, floor: 'wood' },
    { id: 'dormitorio2', kind: 'dormitorio', n: 2, x0: 3.6, z0: 5.6, x1: 6.4, z1: 8.4, interior: true, floor: 'wood' },
    { id: 'bano', kind: 'bano', x0: 6.4, z0: 5.6, x1: 9, z1: 8.4, interior: true, floor: 'tileSmall' },
    { id: 'balcon', kind: 'balcon', x0: 0.4, z0: -1.6, x1: 6, z1: 0, interior: false, floor: 'tile' },
  ],
  openings: [
    // The balcony's glass front: a fixed pane and the open slider.
    { axis: 'x', at: 0, from: 0.6, to: 2.6, bottom: 0, top: 2.3, kind: 'window' },
    { axis: 'x', at: 0, from: 2.6, to: 4.6, bottom: 0, top: 2.3, kind: 'open' },
    { axis: 'x', at: 0, from: 4.6, to: 5.8, bottom: 0, top: 2.3, kind: 'window' },
    { axis: 'x', at: 0, from: 6.8, to: 8.6, bottom: 1.0, top: 2.2, kind: 'window' },
    { axis: 'z', at: 6.2, from: 0.4, to: 3.9, bottom: 0, top: 2.4, kind: 'open' },
    { axis: 'x', at: 4.4, from: 4.2, to: 5.4, bottom: 0, top: 2.4, kind: 'open' },
    { axis: 'z', at: 3.6, from: 4.6, to: 5.4, bottom: 0, top: 2.1, kind: 'door', hinge: 'from', swing: '-' },
    { axis: 'x', at: 5.6, from: 4.0, to: 4.8, bottom: 0, top: 2.1, kind: 'door', hinge: 'from', swing: '+' },
    { axis: 'x', at: 5.6, from: 6.8, to: 7.6, bottom: 0, top: 2.1, kind: 'door', hinge: 'to', swing: '+' },
    // The back: the bedrooms' and the bathroom's windows.
    { axis: 'x', at: 8.4, from: 0.8, to: 2.8, bottom: 0.9, top: 2.2, kind: 'window' },
    { axis: 'x', at: 8.4, from: 4.0, to: 5.0, bottom: 1.0, top: 2.2, kind: 'window' },
    { axis: 'x', at: 8.4, from: 7.2, to: 8.2, bottom: 1.6, top: 2.1, kind: 'window' },
  ],
  items: [
    // Living
    { type: 'rug', x: 2.1, z: 2.2, w: 3.0, d: 2.6, face: 'S', tone: 'rug' },
    { type: 'sofa', x: 3.6, z: 2.2, w: 2.4, d: 0.95, face: 'W', tone: 'linen' },
    { type: 'coffeeTable', x: 2.2, z: 2.2, w: 1.1, d: 0.6, face: 'W' },
    { type: 'tvUnit', x: 0.31, z: 2.2, w: 2.0, d: 0.47, face: 'E' },
    { type: 'armchair', x: 1.6, z: 3.85, w: 0.8, d: 0.75, face: 'N', tone: 'navy' },
    { type: 'floorLamp', x: 0.45, z: 4.0, w: 0.4, d: 0.4, face: 'S' },
    { type: 'plant', x: 5.75, z: 0.5, w: 0.5, d: 0.5, face: 'S' },
    { type: 'art', x: 2.0, z: 4.31, w: 1.4, d: 0.04, face: 'N', tone: 'ochre' },
    // Kitchen, with the table
    { type: 'kitchenRun', x: 8.63, z: 2.0, w: 3.2, d: 0.6, face: 'W', sink: 1.0, cooktop: 2.4 },
    { type: 'uppers', x: 8.77, z: 2.6, w: 1.6, d: 0.33, face: 'W' },
    { type: 'fridge', x: 8.6, z: 4.0, w: 0.66, d: 0.65, face: 'W' },
    { type: 'dining', x: 7.2, z: 2.2, w: 1.3, d: 0.8, face: 'W' },
    { type: 'pendant', x: 7.2, z: 2.2, w: 0.6, d: 0.6, face: 'S' },
    // Hall
    { type: 'art', x: 5.6, z: 5.51, w: 1.0, d: 0.04, face: 'N', tone: 'sage' },
    { type: 'plant', x: 8.55, z: 5.0, w: 0.4, d: 0.4, face: 'S' },
    // Bedroom 1
    { type: 'rug', x: 2.3, z: 6.6, w: 1.4, d: 2.2, face: 'S', tone: 'rugDark' },
    { type: 'bedDouble', x: 1.07, z: 6.6, w: 1.6, d: 2.0, face: 'E' },
    { type: 'nightstand', x: 0.3, z: 5.35, w: 0.45, d: 0.4, face: 'E' },
    { type: 'nightstand', x: 0.3, z: 7.85, w: 0.45, d: 0.4, face: 'E' },
    { type: 'wardrobe', x: 1.3, z: 4.77, w: 2.4, d: 0.6, face: 'S' },
    { type: 'desk', x: 3.2, z: 7.4, w: 1.1, d: 0.55, face: 'W' },
    // Bedroom 2
    { type: 'rug', x: 4.9, z: 7.2, w: 1.2, d: 1.6, face: 'S', tone: 'rug' },
    { type: 'bedSingle', x: 5.7, z: 7.33, w: 1.0, d: 2.0, face: 'N' },
    { type: 'desk', x: 3.95, z: 7.3, w: 1.1, d: 0.55, face: 'E' },
    { type: 'shelf', x: 5.6, z: 5.85, w: 1.2, d: 0.32, face: 'S' },
    // Bathroom
    { type: 'tub', x: 7.7, z: 7.95, w: 1.7, d: 0.75, face: 'N' },
    { type: 'vanity', x: 8.69, z: 6.6, w: 1.0, d: 0.48, face: 'W' },
    { type: 'toilet', x: 6.76, z: 6.9, w: 0.4, d: 0.58, face: 'E' },
    // Balcony
    { type: 'outdoorDining', x: 1.6, z: -0.8, w: 0.8, d: 0.7, face: 'E' },
    { type: 'planter', x: 5.6, z: -0.3, w: 0.6, d: 0.4, face: 'S' },
    { type: 'plant', x: 5.65, z: -1.25, w: 0.4, d: 0.4, face: 'S' },
  ],
  site: { kind: 'city', height: 24, balcony: { x0: 0.4, z0: -1.6, x1: 6, z1: 0 } },
  viewpoints: [
    { room: 'living', x: 5.6, z: 3.9, yaw: -62, pitch: -6 },
    { room: 'cocina', x: 6.6, z: 3.9, yaw: 40, pitch: -8 },
    { room: 'pasillo', x: 4.0, z: 5.0, yaw: 90, pitch: -6 },
    { room: 'dormitorio', x: 3.0, z: 5.3, yaw: -125, pitch: -10 },
    { room: 'dormitorio2', x: 4.4, z: 6.2, yaw: 145, pitch: -10 },
    { room: 'bano', x: 7.2, z: 6.2, yaw: 160, pitch: -12 },
    { room: 'balcon', x: 4.3, z: -0.45, yaw: -12, pitch: -8 },
  ],
  infos: [
    { id: 'vista', room: 'balcon', x: 3.2, y: 1.2, z: -1.6 },
    { id: 'integrada', room: 'living', x: 6.2, y: 1.6, z: 2.2 },
    { id: 'placard', room: 'dormitorio', x: 1.3, y: 1.5, z: 5.08 },
    { id: 'banera', room: 'bano', x: 7.7, y: 0.65, z: 7.9 },
  ],
  walk: [
    [3.6, -0.9],
    [3.6, 0.4],
    [4.7, 1.0],
    [4.8, 3.6],
    [4.8, 5.0],
    [3.0, 5.0],
    [2.6, 6.0],
  ],
  aoZones: [
    { x0: 0, z0: 0, x1: 9, z1: 4.4 },
    { x0: 3.6, z0: 4.4, x1: 9, z1: 5.6 },
    { x0: 0, z0: 4.4, x1: 3.6, z1: 8.4 },
    { x0: 3.6, z0: 5.6, x1: 6.4, z1: 8.4 },
    { x0: 6.4, z0: 5.6, x1: 9, z1: 8.4 },
  ],
};
