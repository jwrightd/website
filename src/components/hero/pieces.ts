import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

/**
 * Chess-piece geometry, in board units (one square = 1), each piece standing on
 * y = 0 and centred on its own axis.
 *
 * All six are the sculpted Staunton set from the Khronos "A Beautiful Game"
 * sample (original model (c) 2020 ASWF, MaterialX Project; glTF conversion
 * (c) 2022 Ed Mackey; CC BY 4.0). The knight is the sample's own mesh
 * (public/models/knight.glb), since the film studies it up close. The other
 * five (public/models/chess-set.glb) are the same sculpts reduced to a few
 * thousand triangles each, already scaled to stand beside it.
 */

export type PieceType = 1 | 2 | 3 | 4 | 5 | 6; // pawn, knight, bishop, rook, queen, king

/** Every piece but the knight, by type. Shared; do not dispose. */
export type PieceSet = Record<Exclude<PieceType, 2>, THREE.BufferGeometry>;

const IN_FILE: Record<string, Exclude<PieceType, 2>> = { pawn: 1, bishop: 3, rook: 4, queen: 5, king: 6 };

let setPromise: Promise<PieceSet> | null = null;

export function loadPieces(): Promise<PieceSet> {
  setPromise ??= new GLTFLoader().loadAsync('/models/chess-set.glb').then((gltf) => {
    const set: Partial<PieceSet> = {};
    gltf.scene.traverse((object) => {
      const mesh = object as THREE.Mesh;
      if (mesh.isMesh && mesh.name in IN_FILE) set[IN_FILE[mesh.name]] = mesh.geometry;
    });
    for (const [name, type] of Object.entries(IN_FILE)) {
      if (!set[type]) throw new Error(`chess-set.glb has no ${name}`);
    }
    return set as PieceSet;
  });
  return setPromise;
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
