'use client';

import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Line2 } from 'three/addons/lines/Line2.js';
import { LineGeometry } from 'three/addons/lines/LineGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';

import LabCopy from './LabCopy';
import { loadKnight } from '../hero/pieces';
import { clamp01, createStage, ramp } from '../hero/stage';

/**
 * Concept D — a small world with a route through it. A knight hops a full
 * knight's tour (every square exactly once, found with Warnsdorff's rule when
 * the page loads) as you scroll, lighting each square and drawing its path.
 * Marked squares are where the site's sections would open.
 */

export const STOPS: Array<{ hop: number; label: string; note: string }> = [
  { hop: 8, label: 'Projects', note: 'Saynario · DataCrawl' },
  { hop: 22, label: 'Research', note: 'MINGL · bioRxiv co-author' },
  { hop: 36, label: 'Experience', note: 'Code+ SWE on STINGAR' },
  { hop: 50, label: 'Chess', note: 'Apex, a C++ engine' },
  { hop: 63, label: 'Contact', note: 'The last square' },
];

const JUMPS = [
  [1, 2],
  [2, 1],
  [2, -1],
  [1, -2],
  [-1, -2],
  [-2, -1],
  [-2, 1],
  [-1, 2],
];

/** A full tour from a1: depth-first search, trying the most constrained square first (Warnsdorff). */
export function knightsTour(): number[] {
  const visited = new Uint8Array(64);
  const path: number[] = [];
  const exits = (sq: number) => {
    const out: number[] = [];
    for (const [df, dr] of JUMPS) {
      const file = (sq & 7) + df;
      const rank = (sq >> 3) + dr;
      if (file >= 0 && file < 8 && rank >= 0 && rank < 8 && !visited[rank * 8 + file]) out.push(rank * 8 + file);
    }
    return out;
  };
  const visit = (sq: number): boolean => {
    visited[sq] = 1;
    path.push(sq);
    if (path.length === 64) return true;
    const next = exits(sq)
      .map((to) => {
        visited[to] = 1;
        const degree = exits(to).length;
        visited[to] = 0;
        return { to, degree };
      })
      .sort((a, b) => a.degree - b.degree);
    for (const { to } of next) if (visit(to)) return true;
    visited[sq] = 0;
    path.pop();
    return false;
  };
  visit(0);
  return path;
}

const tileX = (sq: number) => (sq & 7) - 3.5;
const tileZ = (sq: number) => 3.5 - (sq >> 3);
const squareName = (sq: number) => 'abcdefgh'[sq & 7] + ((sq >> 3) + 1);

export default function KnightsTour() {
  const trackRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const countRef = useRef<HTMLSpanElement>(null);
  const squareRef = useRef<HTMLSpanElement>(null);
  const stopRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const track = trackRef.current;
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!track || !stage || !canvas) return;
    let disposed = false;

    const stop = createStage(
      track,
      stage,
      canvas,
      (ctx) => {
        const { scene, camera, renderer } = ctx;
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        renderer.toneMappingExposure = 0.95;
        const pmrem = new THREE.PMREMGenerator(renderer);
        scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
        scene.environmentIntensity = 0.4;
        pmrem.dispose();

        const key = new THREE.DirectionalLight('#ffffff', 1.9);
        key.position.set(-6, 12, 4);
        key.castShadow = true;
        key.shadow.mapSize.set(2048, 2048);
        key.shadow.camera.left = key.shadow.camera.bottom = -7;
        key.shadow.camera.right = key.shadow.camera.top = 7;
        key.shadow.camera.far = 32;
        key.shadow.bias = -0.0004;
        key.shadow.radius = 6;
        scene.add(key);

        const tour = knightsTour();
        const order = new Int8Array(64).fill(-1);
        tour.forEach((sq, i) => {
          order[sq] = i;
        });

        // Floating tiles; each lights up in the colour of its place in the tour.
        const tiles = new THREE.InstancedMesh(
          new THREE.BoxGeometry(0.92, 0.34, 0.92),
          new THREE.MeshStandardMaterial({ roughness: 0.38, metalness: 0.25 }),
          64,
        );
        tiles.receiveShadow = true;
        tiles.castShadow = true;
        scene.add(tiles);
        const matrix = new THREE.Matrix4();
        const base = [new THREE.Color('#1f2940'), new THREE.Color('#161d2e')];
        const lit = new THREE.Color();
        const colour = new THREE.Color();
        const tourColour = (i: number, out: THREE.Color) => out.setHSL(0.62 - 0.2 * (i / 63), 0.85, 0.56);

        // The route, as one fat line whose drawn length follows the knight.
        const routePoints: number[] = [];
        for (const sq of tour) routePoints.push(tileX(sq), 0.2, tileZ(sq));
        const routeGeometry = new LineGeometry();
        routeGeometry.setPositions(routePoints);
        const routeColours: number[] = [];
        tour.forEach((_, i) => {
          tourColour(i, colour);
          routeColours.push(colour.r, colour.g, colour.b);
        });
        routeGeometry.setColors(routeColours);
        const routeMaterial = new LineMaterial({ linewidth: 3.5, vertexColors: true, toneMapped: false, transparent: true, depthTest: false });
        const route = new Line2(routeGeometry, routeMaterial);
        route.renderOrder = 2;
        scene.add(route);
        const legGeometry = new LineGeometry();
        legGeometry.setPositions([0, 0, 0, 0, 0, 0]);
        const leg = new Line2(legGeometry, new LineMaterial({ linewidth: 3, color: '#ffffff', toneMapped: false, depthTest: false }));
        leg.renderOrder = 2;
        scene.add(leg);
        const legBuffer = (legGeometry.attributes.instanceStart as THREE.InterleavedBufferAttribute).data;

        // Beacons on the squares where sections open.
        const beaconGeometry = new THREE.CylinderGeometry(0.07, 0.07, 2.4, 12, 1, true);
        const beacons = STOPS.map(({ hop }) => {
          const beacon = new THREE.Mesh(
            beaconGeometry,
            new THREE.MeshBasicMaterial({ color: tourColour(hop, new THREE.Color()), transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }),
          );
          beacon.position.set(tileX(tour[hop]), 1.4, tileZ(tour[hop]));
          scene.add(beacon);
          return beacon;
        });

        const knight = new THREE.Group();
        scene.add(knight);
        loadKnight().then((model) => {
          if (disposed) return;
          const mesh = new THREE.Mesh(
            model.geometry,
            new THREE.MeshPhysicalMaterial({ color: '#e8edf7', roughness: 0.22, metalness: 0.35, clearcoat: 1, clearcoatRoughness: 0.1, normalMap: model.normalMap }),
          );
          mesh.castShadow = true;
          knight.add(mesh);
        });

        let heading = 0;
        let shownStop = -2;
        let shownHop = -1;
        const bump = new Float32Array(64);

        return {
          resize(c) {
            const aspect = c.width / c.height;
            const wide = c.width > 900;
            camera.userData.radius = Math.max(38, 12.4 / (2 * Math.tan((camera.fov * Math.PI) / 360) * aspect * (wide ? 0.58 : 1)));
            if (wide) camera.setViewOffset(c.width, c.height, -c.width * 0.2, 0, c.width, c.height);
            else camera.setViewOffset(c.width, c.height, 0, -c.height * 0.16, c.width, c.height);
            routeMaterial.resolution.set(c.width, c.height);
            (leg.material as LineMaterial).resolution.set(c.width, c.height);
          },
          frame(c, dt) {
            const p = c.progress;
            const travel = clamp01((p - 0.03) / 0.85) * 63;
            const hop = Math.min(62, Math.floor(travel));
            const t = travel >= 63 ? 1 : travel - hop;
            const eased = t * t * (3 - 2 * t);
            const from = tour[hop];
            const to = tour[hop + 1];
            const landed = travel >= 63 ? 63 : hop;

            // Knight: an arc from square to square, turning to face the way it jumps.
            const x = tileX(from) + (tileX(to) - tileX(from)) * eased;
            const z = tileZ(from) + (tileZ(to) - tileZ(from)) * eased;
            knight.position.set(x, 0.17 + Math.sin(Math.PI * t) * 1.15, z);
            const want = Math.atan2(-(tileX(to) - tileX(from)), -(tileZ(to) - tileZ(from)));
            let turn = want - heading;
            turn = Math.atan2(Math.sin(turn), Math.cos(turn));
            heading += turn * (1 - Math.exp(-dt * 10));
            knight.rotation.y = heading;

            if (landed !== shownHop) {
              if (landed > shownHop) bump[tour[landed]] = 1;
              shownHop = landed;
              if (countRef.current) countRef.current.textContent = String(landed + 1);
              if (squareRef.current) squareRef.current.textContent = squareName(tour[landed]);
            }

            const rise = ramp(p, 0.88, 1);

            // Tiles.
            for (let sq = 0; sq < 64; sq++) {
              bump[sq] = Math.max(0, bump[sq] - dt * 2.6);
              const visited = order[sq] <= landed;
              const lift = visited ? 0.06 : 0;
              matrix.setPosition(tileX(sq), lift - Math.sin(bump[sq] * Math.PI) * 0.16, tileZ(sq));
              tiles.setMatrixAt(sq, matrix);
              const dark = base[((sq & 7) + (sq >> 3)) % 2];
              if (visited) tiles.setColorAt(sq, lit.copy(dark).lerp(tourColour(order[sq], colour), 0.3 - 0.14 * rise + 0.6 * bump[sq]));
              else tiles.setColorAt(sq, dark);
            }
            tiles.instanceMatrix.needsUpdate = true;
            if (tiles.instanceColor) tiles.instanceColor.needsUpdate = true;

            // Route so far, plus the leg in the air.
            routeGeometry.instanceCount = landed;
            leg.visible = travel < 63;
            legBuffer.array.set([tileX(from), 0.2, tileZ(from), x, 0.2, z]);
            legBuffer.needsUpdate = true;

            // Section card for the stop the knight is on or about to reach.
            let near = -1;
            STOPS.forEach((stopInfo, i) => {
              if (Math.abs(travel - stopInfo.hop) < 2.2) near = i;
              const beacon = beacons[i].material as THREE.MeshBasicMaterial;
              beacon.opacity = travel > stopInfo.hop + 0.5 ? 0.12 : 0.5 + 0.2 * Math.sin(c.time * 3 + i);
            });
            if (near !== shownStop && stopRef.current) {
              shownStop = near;
              stopRef.current.style.opacity = near < 0 ? '0' : '1';
              if (near >= 0) {
                stopRef.current.children[0].textContent = STOPS[near].label;
                stopRef.current.children[1].textContent = STOPS[near].note;
              }
            }

            // Camera: three-quarter view that rises to look straight down at the finished figure.
            const radius = (camera.userData.radius as number) ?? 38;
            const elevation = 0.62 + rise * 0.92;
            const azimuth = 0.7 + p * 0.5 + c.pointer.x * 0.06 - rise * (0.7 + p * 0.5);
            camera.position.set(
              Math.sin(azimuth) * Math.cos(elevation) * radius,
              Math.sin(elevation) * radius,
              Math.cos(azimuth) * Math.cos(elevation) * radius,
            );
            camera.lookAt(0, 0.3, 0);
          },
        };
      },
      { fov: 14 },
    );
    return () => {
      disposed = true;
      stop();
    };
  }, []);

  return (
    <section ref={trackRef} className="relative" style={{ height: '480svh' }}>
      <div ref={stageRef} className="sticky top-14 h-[calc(100svh-56px)] min-h-[560px] overflow-hidden">
        <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
        <LabCopy align="middle" scrim>
          <div className="font-mono text-[11.5px] leading-[1.6]" style={{ color: 'rgba(255,255,255,0.72)' }}>
            <p className="uppercase tracking-[0.2em]" style={{ color: 'var(--os-accent)' }}>
              A knight&rsquo;s tour
            </p>
            <p className="mt-2 text-[13px] tabular-nums" style={{ color: 'rgba(255,255,255,0.92)' }}>
              Square <span ref={countRef}>1</span> of 64 · <span ref={squareRef}>a1</span>
            </p>
            <p className="mt-1">Every square exactly once. Route found when the page loaded.</p>
            <div ref={stopRef} className="mt-4 rounded-lg border px-3.5 py-2.5 transition-opacity duration-300" style={{ opacity: 0, borderColor: 'rgba(255,255,255,0.14)', background: 'rgba(15,17,23,0.8)' }}>
              <p className="text-[15px] font-semibold tracking-[-0.01em]" style={{ color: '#fff', fontFamily: 'inherit' }} />
              <p className="mt-0.5" />
            </div>
          </div>
        </LabCopy>
      </div>
    </section>
  );
}
