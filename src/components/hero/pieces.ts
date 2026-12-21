import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/**
 * Chess-piece geometry for the /lab mockups, in board units (one square = 1),
 * each piece standing on y = 0.
 *
 * The knight is the sculpted Staunton model already used on the site
 * (public/models/knight.glb — from the Khronos "A Beautiful Game" sample,
 * CC BY 4.0). The other five are turned on a lathe from hand-written profiles,
 * which is enough for a mockup; a finished build would use the matching
 * sculpted set.
 */

export type PieceType = 1 | 2 | 3 | 4 | 5 | 6; // pawn, knight, bishop, rook, queen, king

type Profile = Array<[radius: number, y: number]>;

function arc(cy: number, r: number, from: number, to: number, steps = 10): Profile {
  const points: Profile = [];
  for (let i = 0; i <= steps; i++) {
    const a = from + ((to - from) * i) / steps;
    points.push([Math.max(0, r * Math.cos(a)), cy + r * Math.sin(a)]);
  }
  return points;
}

function lathe(profile: Profile): THREE.BufferGeometry {
  const geometry = new THREE.LatheGeometry(
    profile.map(([r, y]) => new THREE.Vector2(r, y)),
    56,
  );
  geometry.computeVertexNormals();
  return geometry;
}

function at(geometry: THREE.BufferGeometry, x: number, y: number, z: number, rotateY = 0): THREE.BufferGeometry {
  if (rotateY) geometry.rotateY(rotateY);
  geometry.translate(x, y, z);
  return geometry;
}

const base = (r: number): Profile => [
  [0, 0],
  [r, 0],
  [r + 0.012, 0.05],
  [r - 0.02, 0.11],
  [r - 0.085, 0.155],
  [r - 0.13, 0.24],
];

function build(type: Exclude<PieceType, 2>): THREE.BufferGeometry {
  switch (type) {
    case 1:
      return lathe([
        ...base(0.29),
        [0.115, 0.42],
        [0.1, 0.55],
        [0.19, 0.585],
        [0.19, 0.615],
        [0.1, 0.645],
        ...arc(0.8, 0.17, -1.05, Math.PI / 2, 14),
      ]);
    case 4: {
      const body = lathe([
        ...base(0.33),
        [0.185, 0.62],
        [0.2, 0.73],
        [0.275, 0.79],
        [0.275, 0.96],
        [0.2, 0.96],
        [0.2, 0.9],
        [0, 0.9],
      ]);
      const parts = [body];
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        parts.push(at(new THREE.BoxGeometry(0.15, 0.1, 0.075), Math.sin(a) * 0.2375, 1.01, Math.cos(a) * 0.2375, a));
      }
      return mergeGeometries(parts);
    }
    case 3:
      return lathe([
        ...base(0.31),
        [0.11, 0.6],
        [0.09, 0.8],
        [0.19, 0.84],
        [0.19, 0.87],
        [0.1, 0.9],
        [0.145, 0.98],
        [0.17, 1.07],
        [0.15, 1.18],
        [0.09, 1.28],
        [0.035, 1.325],
        ...arc(1.37, 0.055, -0.9, Math.PI / 2, 8),
      ]);
    case 5: {
      const body = lathe([
        ...base(0.34),
        [0.12, 0.72],
        [0.1, 1.0],
        [0.21, 1.04],
        [0.21, 1.07],
        [0.11, 1.105],
        [0.13, 1.21],
        [0.24, 1.39],
        [0.25, 1.415],
        [0.2, 1.42],
        ...arc(1.4, 0.15, 0.2, 1.25, 6),
        ...arc(1.59, 0.055, -0.9, Math.PI / 2, 8),
      ]);
      const parts = [body];
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        parts.push(at(new THREE.SphereGeometry(0.036, 12, 8), Math.sin(a) * 0.238, 1.435, Math.cos(a) * 0.238));
      }
      return mergeGeometries(parts);
    }
    case 6: {
      const body = lathe([
        ...base(0.35),
        [0.13, 0.76],
        [0.11, 1.06],
        [0.22, 1.1],
        [0.22, 1.13],
        [0.12, 1.165],
        [0.14, 1.27],
        [0.24, 1.44],
        [0.25, 1.47],
        [0.2, 1.49],
        [0.1, 1.52],
        [0, 1.535],
      ]);
      return mergeGeometries([
        body,
        at(new THREE.BoxGeometry(0.07, 0.27, 0.07), 0, 1.655, 0),
        at(new THREE.BoxGeometry(0.2, 0.07, 0.07), 0, 1.68, 0),
      ]);
    }
  }
}

export interface KnightModel {
  geometry: THREE.BufferGeometry;
  normalMap: THREE.Texture | null;
  aoMap: THREE.Texture | null;
}

let knightPromise: Promise<KnightModel> | null = null;

/** The sculpted knight, scaled to `height` 1.25 and standing on the origin. */
export function loadKnight(): Promise<KnightModel> {
  knightPromise ??= new GLTFLoader().loadAsync('/models/knight.glb').then((gltf) => {
    let source: THREE.Mesh | null = null;
    gltf.scene.traverse((object) => {
      if ((object as THREE.Mesh).isMesh) source = object as THREE.Mesh;
    });
    if (!source) throw new Error('knight.glb has no mesh');
    const mesh = source as THREE.Mesh;
    const geometry = mesh.geometry.clone();
    geometry.computeBoundingBox();
    const box = geometry.boundingBox as THREE.Box3;
    const scale = 1.25 / (box.max.y - box.min.y);
    geometry.translate(-(box.min.x + box.max.x) / 2, -box.min.y, 0);
    geometry.scale(scale, scale, scale);
    const material = mesh.material as THREE.MeshStandardMaterial;
    return { geometry, normalMap: material.normalMap ?? null, aoMap: material.aoMap ?? null };
  });
  return knightPromise;
}

const cache = new Map<PieceType, THREE.BufferGeometry>();

/** Geometry for a lathe-turned piece (everything but the knight). Shared; do not dispose. */
export function pieceGeometry(type: Exclude<PieceType, 2>): THREE.BufferGeometry {
  let geometry = cache.get(type);
  if (!geometry) {
    geometry = build(type);
    cache.set(type, geometry);
  }
  return geometry;
}
