'use client';

import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

import { apexBestMove, apexMate, decodeMove } from '@/lib/apex';
import { KING, KNIGHT, PAWN, Position, QUEEN, WHITE, moveFrom, movePromo, moveTo } from '@/lib/chess-rules';

import LabCopy from './LabCopy';
import { loadKnight, pieceGeometry, type PieceType } from '../hero/pieces';
import { createStage } from '../hero/stage';

/**
 * Concept B — the hero is a game. A real-time 3D board where the visitor plays
 * White against Apex (the C++ engine, running as WebAssembly in the tab). The
 * readout shows how much the engine searched for each reply.
 */

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const DEPTH = 12;
const BOARD_Y = 0.07;
const ACCENT = '#4f8ef7';

const squareX = (sq: number) => (sq & 7) - 3.5;
const squareZ = (sq: number) => 3.5 - (sq >> 4);

interface Tween {
  object: THREE.Object3D;
  from: THREE.Vector3;
  to: THREE.Vector3;
  delay: number;
  duration: number;
  lift: number;
  elapsed: number;
  shrink?: boolean;
  done?: () => void;
}

export default function PlayApex() {
  const trackRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const statusRef = useRef<HTMLParagraphElement>(null);
  const statsRef = useRef<HTMLParagraphElement>(null);
  const evalRef = useRef<HTMLDivElement>(null);
  const resetRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const track = trackRef.current;
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!track || !stage || !canvas) return;
    let disposed = false;
    const timers: number[] = [];
    const later = (fn: () => void, ms: number) => timers.push(window.setTimeout(fn, ms));

    const setStatus = (text: string) => {
      if (statusRef.current) statusRef.current.textContent = text;
    };
    const setStats = (text: string) => {
      if (statsRef.current) statsRef.current.textContent = text;
    };
    /** `white` is the evaluation from White's side, in the engine's units. */
    const setEval = (white: number) => {
      if (!evalRef.current) return;
      const mate = apexMate(white);
      const share = mate ? (mate > 0 ? 1 : 0) : 0.5 + 0.5 * Math.tanh(white / 350);
      evalRef.current.style.width = `${(share * 100).toFixed(1)}%`;
    };

    const stop = createStage(
      track,
      stage,
      canvas,
      (ctx) => {
        const { scene, camera, renderer } = ctx;
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        const pmrem = new THREE.PMREMGenerator(renderer);
        scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
        scene.environmentIntensity = 0.42;
        renderer.toneMappingExposure = 0.92;
        pmrem.dispose();

        const key = new THREE.DirectionalLight('#ffffff', 1.7);
        key.position.set(-5, 11, 6);
        key.castShadow = true;
        key.shadow.mapSize.set(2048, 2048);
        key.shadow.camera.left = key.shadow.camera.bottom = -7;
        key.shadow.camera.right = key.shadow.camera.top = 7;
        key.shadow.camera.far = 30;
        key.shadow.bias = -0.0004;
        key.shadow.radius = 5;
        const fill = new THREE.PointLight(ACCENT, 90, 30);
        fill.position.set(7, 4, -6);
        scene.add(key, fill);

        // Board.
        const tiles = new THREE.InstancedMesh(
          new THREE.BoxGeometry(1, 0.14, 1),
          new THREE.MeshStandardMaterial({ roughness: 0.42, metalness: 0.1 }),
          64,
        );
        tiles.receiveShadow = true;
        const matrix = new THREE.Matrix4();
        const light = new THREE.Color('#7f8dab');
        const dark = new THREE.Color('#222c42');
        for (let rank = 0; rank < 8; rank++) {
          for (let file = 0; file < 8; file++) {
            const i = rank * 8 + file;
            matrix.setPosition(file - 3.5, 0, 3.5 - rank);
            tiles.setMatrixAt(i, matrix);
            tiles.setColorAt(i, (rank + file) % 2 === 1 ? light : dark);
          }
        }
        const frame = new THREE.Mesh(
          new THREE.BoxGeometry(8.7, 0.2, 8.7),
          new THREE.MeshStandardMaterial({ color: '#0d1320', roughness: 0.3, metalness: 0.6 }),
        );
        frame.position.y = -0.06;
        frame.receiveShadow = true;
        scene.add(frame, tiles);

        // Square overlays: selection, last move, check.
        const overlay = (color: string, opacity: number) => {
          const mesh = new THREE.Mesh(
            new THREE.BoxGeometry(1, 0.012, 1),
            new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false }),
          );
          mesh.visible = false;
          scene.add(mesh);
          return mesh;
        };
        const selectedTile = overlay(ACCENT, 0.55);
        const lastFrom = overlay(ACCENT, 0.3);
        const lastTo = overlay(ACCENT, 0.42);
        const checkTile = overlay('#ff6b5e', 0.7);
        const place = (mesh: THREE.Mesh, sq: number) => {
          mesh.position.set(squareX(sq), BOARD_Y + 0.008, squareZ(sq));
          mesh.visible = true;
        };

        const markers = new THREE.InstancedMesh(
          new THREE.CylinderGeometry(0.16, 0.16, 0.02, 24),
          new THREE.MeshBasicMaterial({ color: '#9ec1ff', transparent: true, opacity: 0.85 }),
          32,
        );
        markers.count = 0;
        scene.add(markers);

        // Pieces.
        const white = new THREE.MeshPhysicalMaterial({ color: '#d9d2c3', roughness: 0.34, clearcoat: 0.7, clearcoatRoughness: 0.2 });
        const black = new THREE.MeshPhysicalMaterial({ color: '#2a3a5c', roughness: 0.26, metalness: 0.55, clearcoat: 1, clearcoatRoughness: 0.15 });
        const pieces = new THREE.Group();
        scene.add(pieces);
        const meshAt: Array<THREE.Mesh | null> = new Array(128).fill(null);
        let knightGeometry: THREE.BufferGeometry | null = null;
        const geometryFor = (type: number) =>
          type === KNIGHT ? (knightGeometry as THREE.BufferGeometry) : pieceGeometry(type as Exclude<PieceType, 2>);

        let position = new Position(START);
        const tweens: Tween[] = [];
        let selected = -1;
        let targets: number[] = [];
        let busy = true; // intro, animation, or engine thinking
        let over = false;

        const clearSelection = () => {
          selected = -1;
          targets = [];
          selectedTile.visible = false;
          markers.count = 0;
        };

        const setUp = () => {
          for (const mesh of [...pieces.children]) pieces.remove(mesh);
          meshAt.fill(null);
          tweens.length = 0;
          clearSelection();
          lastFrom.visible = lastTo.visible = checkTile.visible = false;
          let order = 0;
          for (let sq = 0; sq < 120; sq++) {
            if (sq & 0x88) continue;
            const piece = position.board[sq];
            if (!piece) continue;
            const isWhite = (piece & 8) === WHITE;
            const mesh = new THREE.Mesh(geometryFor(piece & 7), isWhite ? white : black);
            mesh.castShadow = true;
            // Knights stand at an angle, heads toward the centre, as a set is usually dressed.
            const turn = (piece & 7) === KNIGHT ? ((sq & 7) < 4 ? -0.6 : 0.6) : 0;
            mesh.rotation.y = isWhite ? turn : Math.PI - turn;
            const rest = new THREE.Vector3(squareX(sq), BOARD_Y, squareZ(sq));
            mesh.position.copy(rest).setY(9);
            pieces.add(mesh);
            meshAt[sq] = mesh;
            // Drop in, back rank first, staggered across the files.
            const row = isWhite ? sq >> 4 : 7 - (sq >> 4);
            tweens.push({
              object: mesh,
              from: mesh.position.clone(),
              to: rest,
              delay: 0.15 + row * 0.22 + (sq & 7) * 0.035 + (isWhite ? 0 : 0.12),
              duration: 0.55,
              lift: 0,
              elapsed: 0,
            });
            order++;
          }
          busy = true;
          over = false;
          later(() => {
            busy = false;
            setStatus('Your move. You are White: click a piece.');
          }, 1500);
          return order;
        };

        const finishIfOver = () => {
          const legal = position.legalMoves();
          const inCheck = position.inCheck();
          if (inCheck) place(checkTile, position.kingSq[position.side === WHITE ? 0 : 1]);
          else checkTile.visible = false;
          if (legal.length) return false;
          over = true;
          setStatus(inCheck ? (position.side === WHITE ? 'Checkmate. Apex wins.' : 'Checkmate. You beat it.') : 'Stalemate.');
          return true;
        };

        const play = (m: number, then?: () => void) => {
          const from = moveFrom(m);
          const to = moveTo(m);
          const promo = movePromo(m);
          const piece = position.board[from];
          const type = piece & 7;
          let captureSq = position.board[to] ? to : -1;
          if (type === PAWN && (from & 7) !== (to & 7) && captureSq < 0) captureSq = (from & 0x70) | (to & 7);
          const castle = type === KING && Math.abs((to & 7) - (from & 7)) === 2;
          position.make(m);

          const slide = (a: number, b: number, lift: number, done?: () => void) => {
            const mesh = meshAt[a];
            if (!mesh) return;
            meshAt[a] = null;
            meshAt[b] = mesh;
            tweens.push({
              object: mesh,
              from: mesh.position.clone(),
              to: new THREE.Vector3(squareX(b), BOARD_Y, squareZ(b)),
              delay: 0,
              duration: 0.34,
              lift,
              elapsed: 0,
              done,
            });
          };
          const captured = captureSq >= 0 ? meshAt[captureSq] : null;
          if (captured) {
            meshAt[captureSq] = null;
            tweens.push({
              object: captured,
              from: captured.position.clone(),
              to: captured.position.clone(),
              delay: 0.18,
              duration: 0.2,
              lift: 0,
              elapsed: 0,
              shrink: true,
              done: () => pieces.remove(captured),
            });
          }
          slide(from, to, type === KNIGHT ? 1.1 : 0.35, () => {
            if (promo) (meshAt[to] as THREE.Mesh).geometry = geometryFor(promo);
            place(lastFrom, from);
            place(lastTo, to);
            then?.();
          });
          if (castle) slide(to > from ? from + 3 : from - 4, to > from ? from + 1 : from - 1, 0.35);
        };

        const engineTurn = async () => {
          setStatus('Apex is thinking…');
          const fen = position.fen();
          const reply = await apexBestMove(fen, DEPTH).catch(() => null);
          if (disposed) return;
          if (!reply) {
            setStatus('The engine failed to load.');
            return;
          }
          const move = decodeMove(reply.move);
          const m = position.findMove(move.from, move.to, move.promo, move.castling);
          if (!m) return;
          const san = position.san(m);
          setStats(
            `${reply.engineNodes.toLocaleString('en-US')} positions · depth ${reply.depth} · ${Math.max(1, Math.round(reply.elapsedMs))} ms`,
          );
          setEval(-reply.score);
          play(m, () => {
            if (!finishIfOver()) setStatus(`Apex played ${san}. Your move.`);
            busy = false;
          });
        };

        const userMove = (m: number) => {
          clearSelection();
          busy = true;
          play(m, () => {
            if (finishIfOver()) return;
            later(engineTurn, 60);
          });
        };

        const select = (sq: number) => {
          clearSelection();
          const moves = position.legalMoves().filter((m) => moveFrom(m) === sq);
          if (!moves.length) return;
          selected = sq;
          targets = moves;
          place(selectedTile, sq);
          const seen = new Set<number>();
          let count = 0;
          for (const m of moves) {
            const to = moveTo(m);
            if (seen.has(to)) continue;
            seen.add(to);
            const capture = position.board[to] !== 0;
            matrix.makeScale(capture ? 2.6 : 1, 1, capture ? 2.6 : 1);
            matrix.setPosition(squareX(to), BOARD_Y + (capture ? 0.004 : 0.012), squareZ(to));
            markers.setMatrixAt(count++, matrix);
          }
          markers.count = count;
          markers.instanceMatrix.needsUpdate = true;
        };

        const raycaster = new THREE.Raycaster();
        const boardPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -BOARD_Y);
        const hit = new THREE.Vector3();
        const onPointerDown = (event: PointerEvent) => {
          if (busy || over || position.side !== WHITE) return;
          const bounds = canvas.getBoundingClientRect();
          raycaster.setFromCamera(
            new THREE.Vector2(
              ((event.clientX - bounds.left) / bounds.width) * 2 - 1,
              -(((event.clientY - bounds.top) / bounds.height) * 2 - 1),
            ),
            camera,
          );
          if (!raycaster.ray.intersectPlane(boardPlane, hit)) return;
          const file = Math.floor(hit.x + 4);
          const rank = Math.floor(4 - hit.z);
          if (file < 0 || file > 7 || rank < 0 || rank > 7) {
            clearSelection();
            return;
          }
          const sq = rank * 16 + file;
          if (selected >= 0) {
            const choices = targets.filter((m) => moveTo(m) === sq);
            if (choices.length) {
              userMove(choices.find((m) => movePromo(m) === QUEEN) ?? choices[0]);
              return;
            }
          }
          const piece = position.board[sq];
          if (piece && (piece & 8) === WHITE) select(sq);
          else clearSelection();
        };
        canvas.addEventListener('pointerdown', onPointerDown);

        const reset = () => {
          if (!knightGeometry) return;
          position = new Position(START);
          setUp();
          setStatus('New game.');
          setStats('Make a move to see what the engine does with it.');
          setEval(0);
        };
        const resetButton = resetRef.current;
        resetButton?.addEventListener('click', reset);

        loadKnight().then((model) => {
          if (disposed) return;
          knightGeometry = model.geometry;
          setUp();
        });

        return {
          resize(c) {
            const aspect = c.width / c.height;
            const wide = c.width > 900;
            // Keep the whole board in frame, then slide it off-centre to leave room for the copy.
            const radius = Math.max(13.4, 10.4 / (2 * Math.tan((camera.fov * Math.PI) / 360) * aspect * (wide ? 0.54 : 1)));
            camera.userData.radius = radius;
            if (wide) camera.setViewOffset(c.width, c.height, -c.width * 0.21, 0, c.width, c.height);
            else camera.setViewOffset(c.width, c.height, 0, -c.height * 0.27, c.width, c.height);
          },
          frame(c, dt) {
            const radius = (camera.userData.radius as number) ?? 13.4;
            const yaw = c.pointer.x * 0.09;
            camera.position.set(Math.sin(yaw) * radius * 0.72, radius * 0.69 + c.pointer.y * 0.25, Math.cos(yaw) * radius * 0.72);
            camera.lookAt(0, 0.2, 0.35);

            for (let i = tweens.length - 1; i >= 0; i--) {
              const tween = tweens[i];
              tween.elapsed += dt;
              const raw = (tween.elapsed - tween.delay) / tween.duration;
              if (raw <= 0) continue;
              const t = Math.min(1, raw);
              const eased = 1 - Math.pow(1 - t, 3);
              tween.object.position.lerpVectors(tween.from, tween.to, eased);
              tween.object.position.y += Math.sin(Math.PI * t) * tween.lift;
              if (tween.shrink) tween.object.scale.setScalar(1 - t);
              if (t >= 1) {
                tweens.splice(i, 1);
                tween.done?.();
              }
            }
          },
          dispose() {
            canvas.removeEventListener('pointerdown', onPointerDown);
            resetButton?.removeEventListener('click', reset);
          },
        };
      },
      { fov: 30 },
    );

    return () => {
      disposed = true;
      timers.forEach((id) => window.clearTimeout(id));
      stop();
    };
  }, []);

  return (
    <section ref={trackRef} className="relative">
      <div ref={stageRef} className="sticky top-14 h-[calc(100svh-56px)] min-h-[560px] overflow-hidden">
        <canvas ref={canvasRef} className="absolute inset-0 h-full w-full cursor-pointer" />
        <LabCopy align="middle" scrim>
          <div className="max-w-[400px] font-mono text-[11.5px] leading-[1.6]" style={{ color: 'rgba(255,255,255,0.72)' }}>
            <p className="uppercase tracking-[0.2em]" style={{ color: 'var(--os-accent)' }}>
              Play my chess engine
            </p>
            <p ref={statusRef} className="mt-2 text-[13px]" style={{ color: 'rgba(255,255,255,0.92)' }}>
              Setting up the board…
            </p>
            <p ref={statsRef} className="mt-1 tabular-nums">
              Make a move to see what the engine does with it.
            </p>
            <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full" style={{ background: '#1b2336' }} aria-hidden="true">
              <div ref={evalRef} className="h-full transition-[width] duration-500" style={{ width: '50%', background: '#e9effd' }} />
            </div>
            <div className="mt-3 flex items-center gap-3">
              <button
                ref={resetRef}
                type="button"
                className="rounded-md border px-2.5 py-1 text-[11.5px]"
                style={{ borderColor: 'rgba(255,255,255,0.16)', color: 'rgba(255,255,255,0.8)' }}
              >
                New game
              </button>
              <span style={{ color: 'rgba(255,255,255,0.4)' }}>Apex · C++ → WebAssembly · in this tab</span>
            </div>
          </div>
        </LabCopy>
      </div>
    </section>
  );
}
