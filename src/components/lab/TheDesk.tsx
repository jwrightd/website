'use client';

import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

import { ENGINE_POSITION } from '@/data/enginePosition';
import { KNIGHT, Position, WHITE } from '@/lib/chess-rules';

import LabCopy from './LabCopy';
import { loadKnight, pieceGeometry, type PieceType } from '../hero/pieces';
import { createStage, ramp } from '../hero/stage';

/**
 * Concept E — one small scene, one camera move. A lamp-lit board on a desk
 * with a monitor behind it; the cursor steers the lamp, and scrolling pulls
 * back to show the desk, then pushes into the screen, where the existing
 * OS-style portfolio would take over.
 */

export const SCREEN = new THREE.Vector3(4.6, 4.3, -5.6);
export const SCREEN_YAW = -0.26;
export const SCREEN_W = 9.6;
export const SCREEN_H = 6;

/** A stand-in for the OS-style portfolio; the real build would show the live one. */
export function screenTexture(family: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1600;
  canvas.height = 1000;
  const g = canvas.getContext('2d') as CanvasRenderingContext2D;
  const wallpaper = g.createLinearGradient(0, 0, 1600, 1000);
  wallpaper.addColorStop(0, '#0d1a36');
  wallpaper.addColorStop(0.55, '#16264d');
  wallpaper.addColorStop(1, '#0a1022');
  g.fillStyle = wallpaper;
  g.fillRect(0, 0, 1600, 1000);
  const glow = g.createRadialGradient(1150, 260, 0, 1150, 260, 620);
  glow.addColorStop(0, 'rgba(79,142,247,0.5)');
  glow.addColorStop(1, 'rgba(79,142,247,0)');
  g.fillStyle = glow;
  g.fillRect(0, 0, 1600, 1000);

  g.fillStyle = 'rgba(8,12,22,0.72)';
  g.fillRect(0, 0, 1600, 44);
  g.fillStyle = '#e8eefc';
  g.font = `600 22px ${family}`;
  g.fillText('JamesOS', 26, 30);
  g.fillStyle = 'rgba(232,238,252,0.6)';
  g.font = `500 20px ${family}`;
  ['Projects', 'Research', 'Resume', 'Chess'].forEach((item, i) => g.fillText(item, 150 + i * 122, 30));

  const windowAt = (x: number, y: number, w: number, h: number, title: string, lines: string[]) => {
    g.fillStyle = 'rgba(0,0,0,0.35)';
    g.fillRect(x + 10, y + 16, w, h);
    g.fillStyle = '#111827';
    g.beginPath();
    g.roundRect(x, y, w, h, 16);
    g.fill();
    g.fillStyle = '#1b2538';
    g.beginPath();
    g.roundRect(x, y, w, 46, [16, 16, 0, 0]);
    g.fill();
    ['#ff5f57', '#febc2e', '#28c840'].forEach((dot, i) => {
      g.fillStyle = dot;
      g.beginPath();
      g.arc(x + 26 + i * 24, y + 23, 7, 0, Math.PI * 2);
      g.fill();
    });
    g.fillStyle = 'rgba(232,238,252,0.75)';
    g.font = `600 19px ${family}`;
    g.fillText(title, x + 108, y + 30);
    lines.forEach((line, i) => {
      g.fillStyle = i === 0 ? '#ffffff' : 'rgba(232,238,252,0.62)';
      g.font = i === 0 ? `700 34px ${family}` : `500 21px ${family}`;
      g.fillText(line, x + 30, y + 100 + i * 40 + (i ? 12 : 0));
    });
  };
  windowAt(110, 120, 760, 420, 'Projects', ['Selected work', 'Saynario · HackPrinceton', 'MINGL · bioRxiv co-author', 'STINGAR · Code+ SWE', 'Apex · chess engine in C++']);
  windowAt(700, 400, 760, 400, 'Terminal', ['$ apex go depth 11', 'info depth 10 score cp 25 pv b3b7', 'info depth 11 score mate 2 pv b3b8 d7b8 d1d8', 'bestmove b3b8']);

  g.fillStyle = 'rgba(8,12,22,0.7)';
  g.beginPath();
  g.roundRect(560, 896, 480, 78, 22);
  g.fill();
  ['#4f8ef7', '#28c840', '#febc2e', '#ff6b5e', '#b48cff', '#e8eefc'].forEach((icon, i) => {
    g.fillStyle = icon;
    g.beginPath();
    g.roundRect(584 + i * 74, 910, 50, 50, 12);
    g.fill();
  });
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

export default function TheDesk() {
  const trackRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const copyRef = useRef<HTMLDivElement>(null);
  const enterRef = useRef<HTMLParagraphElement>(null);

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
        renderer.toneMappingExposure = 1.0;
        scene.background = new THREE.Color('#07090e');
        scene.fog = new THREE.Fog('#07090e', 24, 52);
        const pmrem = new THREE.PMREMGenerator(renderer);
        scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
        scene.environmentIntensity = 0.12;
        pmrem.dispose();

        // Desk.
        const desk = new THREE.Mesh(
          new THREE.PlaneGeometry(70, 46),
          new THREE.MeshStandardMaterial({ color: '#15181f', roughness: 0.55, metalness: 0.2 }),
        );
        desk.rotation.x = -Math.PI / 2;
        desk.position.y = -0.17;
        desk.receiveShadow = true;
        scene.add(desk);

        // Lamp: the cursor steers where it points.
        const lamp = new THREE.SpotLight('#ffcf99', 1700, 44, 0.44, 0.8, 1.6);
        lamp.position.set(-7, 10.5, 6.5);
        lamp.castShadow = true;
        lamp.shadow.mapSize.set(2048, 2048);
        lamp.shadow.bias = -0.0005;
        lamp.shadow.radius = 5;
        scene.add(lamp, lamp.target);
        const screenGlow = new THREE.PointLight('#5b8fff', 70, 26, 1.8);
        scene.add(screenGlow);

        // Board and the position from the landing page.
        const board = new THREE.Group();
        board.position.set(-0.4, 0, 2.2);
        board.rotation.y = 0.32;
        scene.add(board);
        const tiles = new THREE.InstancedMesh(
          new THREE.BoxGeometry(1, 0.14, 1),
          new THREE.MeshStandardMaterial({ roughness: 0.4, metalness: 0.1 }),
          64,
        );
        tiles.receiveShadow = true;
        const matrix = new THREE.Matrix4();
        const light = new THREE.Color('#8c97b2');
        const dark = new THREE.Color('#252e45');
        for (let i = 0; i < 64; i++) {
          matrix.setPosition((i & 7) - 3.5, 0, 3.5 - (i >> 3));
          tiles.setMatrixAt(i, matrix);
          tiles.setColorAt(i, ((i & 7) + (i >> 3)) % 2 === 1 ? light : dark);
        }
        const frame = new THREE.Mesh(
          new THREE.BoxGeometry(8.8, 0.22, 8.8),
          new THREE.MeshStandardMaterial({ color: '#0c1019', roughness: 0.35, metalness: 0.5 }),
        );
        frame.position.y = -0.06;
        frame.receiveShadow = true;
        frame.castShadow = true;
        board.add(frame, tiles);

        const white = new THREE.MeshPhysicalMaterial({ color: '#ddd5c4', roughness: 0.32, clearcoat: 0.7, clearcoatRoughness: 0.2 });
        const black = new THREE.MeshPhysicalMaterial({ color: '#2a3a5c', roughness: 0.26, metalness: 0.55, clearcoat: 1, clearcoatRoughness: 0.15 });
        loadKnight().then((model) => {
          if (disposed) return;
          const position = new Position(ENGINE_POSITION.fen);
          for (let sq = 0; sq < 120; sq++) {
            if (sq & 0x88) continue;
            const piece = position.board[sq];
            if (!piece) continue;
            const type = piece & 7;
            const isWhite = (piece & 8) === WHITE;
            const mesh = new THREE.Mesh(
              type === KNIGHT ? model.geometry : pieceGeometry(type as Exclude<PieceType, 2>),
              isWhite ? white : black,
            );
            mesh.castShadow = true;
            mesh.receiveShadow = true;
            mesh.position.set((sq & 7) - 3.5, 0.07, 3.5 - (sq >> 4));
            mesh.rotation.y = (isWhite ? 0 : Math.PI) + (type === KNIGHT ? 0.6 : 0);
            board.add(mesh);
          }
        });

        // Monitor.
        const monitor = new THREE.Group();
        monitor.position.copy(SCREEN);
        monitor.rotation.y = SCREEN_YAW;
        scene.add(monitor);
        const bezel = new THREE.Mesh(
          new THREE.BoxGeometry(SCREEN_W + 0.36, SCREEN_H + 0.36, 0.3),
          new THREE.MeshStandardMaterial({ color: '#0b0d12', roughness: 0.4, metalness: 0.7 }),
        );
        bezel.position.z = -0.17;
        bezel.castShadow = true;
        const display = new THREE.Mesh(
          new THREE.PlaneGeometry(SCREEN_W, SCREEN_H),
          new THREE.MeshBasicMaterial({ color: '#16264d', toneMapped: false }),
        );
        const neck = new THREE.Mesh(new THREE.BoxGeometry(0.7, 2.2, 0.3), bezel.material);
        neck.position.set(0, -SCREEN_H / 2 - 0.7, -0.5);
        const foot = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.16, 2.2), bezel.material);
        foot.position.set(0, -SCREEN.y - 0.09, -0.3);
        foot.receiveShadow = true;
        monitor.add(bezel, display, neck, foot);
        document.fonts.ready.then(() => {
          if (disposed) return;
          const material = display.material as THREE.MeshBasicMaterial;
          material.map = screenTexture(getComputedStyle(document.body).fontFamily || 'system-ui, sans-serif');
          material.color.set('#ffffff');
          material.needsUpdate = true;
        });
        const normal = new THREE.Vector3(Math.sin(SCREEN_YAW), 0, Math.cos(SCREEN_YAW));
        screenGlow.position.copy(SCREEN).addScaledVector(normal, 2.6);

        // Camera move: close on the board, back to show the desk, then into the screen.
        const eyes = new THREE.CatmullRomCurve3([
          new THREE.Vector3(-9.2, 3.0, 13.4),
          new THREE.Vector3(-3.5, 8.6, 17.5),
          new THREE.Vector3(2.4, 6.2, 9.5),
          SCREEN.clone().addScaledVector(normal, 9),
        ]);
        const targets = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0.6, 1.3, 0.6),
          new THREE.Vector3(1.4, 1.6, -1.2),
          new THREE.Vector3(3.8, 3.6, -4.4),
          SCREEN.clone(),
        ]);
        const eye = new THREE.Vector3();
        const target = new THREE.Vector3();
        let wide = true;

        return {
          resize(c) {
            wide = c.width > 900;
            // End the move with the screen just filling the frame, whatever its shape.
            const half = Math.tan((camera.fov * Math.PI) / 360);
            const distance = Math.min(SCREEN_H / 2 / half, SCREEN_W / 2 / (half * (c.width / c.height))) * 0.96;
            eyes.points[3].copy(SCREEN).addScaledVector(normal, distance);
          },
          frame(c) {
            const p = c.progress;
            const u = ramp(p, 0.02, 0.96);
            eyes.getPoint(u, eye);
            targets.getPoint(u, target);
            camera.position.copy(eye);
            camera.position.x += c.pointer.x * 0.5 * (1 - u);
            camera.position.y += c.pointer.y * 0.25 * (1 - u);
            camera.lookAt(target);
            // Scene sits right of the copy at first, then centres for the dive.
            const shift = (wide ? -0.2 : 0) * (1 - ramp(p, 0.35, 0.8));
            const drop = (wide ? 0 : -0.24) * (1 - ramp(p, 0.35, 0.8));
            camera.setViewOffset(c.width, c.height, c.width * shift, c.height * drop, c.width, c.height);

            lamp.target.position.set(-0.4 + c.pointer.x * 4.2, 0, 2.2 - c.pointer.y * 3.4);
            lamp.intensity = 1700 * (1 - 0.55 * ramp(p, 0.55, 0.95));

            if (copyRef.current) copyRef.current.style.opacity = String(1 - ramp(p, 0.5, 0.7));
            if (enterRef.current) enterRef.current.style.opacity = String(ramp(p, 0.9, 0.99));
          },
        };
      },
      { fov: 35 },
    );
    return () => {
      disposed = true;
      stop();
    };
  }, []);

  return (
    <section ref={trackRef} className="relative" style={{ height: '360svh' }}>
      <div ref={stageRef} className="sticky top-14 h-[calc(100svh-56px)] min-h-[560px] overflow-hidden">
        <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
        <div ref={copyRef}>
          <LabCopy align="middle" scrim />
        </div>
        <p
          ref={enterRef}
          className="pointer-events-none absolute left-1/2 top-6 -translate-x-1/2 whitespace-nowrap rounded-full px-4 py-2 font-mono text-[11.5px] uppercase tracking-[0.2em]"
          style={{ color: '#ffffff', opacity: 0, background: 'rgba(7,9,14,0.82)', border: '1px solid rgba(255,255,255,0.16)' }}
        >
          Here the real JamesOS takes over
        </p>
      </div>
    </section>
  );
}
