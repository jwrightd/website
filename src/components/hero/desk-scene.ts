import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { MeshSurfaceSampler } from 'three/addons/math/MeshSurfaceSampler.js';

import { apexBestMove, apexMate, decodeMove } from '@/lib/apex';
import { KING, KNIGHT, PAWN, Position, QUEEN, WHITE, moveFrom, movePromo, moveTo } from '@/lib/chess-rules';

import {
  TERMINAL_BAR,
  TERMINAL_BG,
  TERMINAL_DOTS,
  TERMINAL_TITLE,
  measureTerminal,
  type GameState,
  type TerminalHandle,
} from './ApexTerminal';
import { START_FEN, TONES, logBlock, type SearchRecord } from './apex-log';
import { loadKnight, loadPieces, type PieceSet, type PieceType } from './pieces';
import { clamp01, createStage, ramp } from './stage';

/**
 * The 3D half of the landing intro: one desk, one short film.
 *
 *   1. Play: the board is live against Apex before any scrolling.
 *   2. Scroll: the set clears and a knight from that game lifts off, turns to
 *      glass in front of the monitor, and is scanned down to its mesh.
 *   3. The mesh breaks into particles that fly into the monitor, and the
 *      camera follows them in.
 *   4. The monitor has been logging Apex's searches all along. Once it fills
 *      the frame it is the real terminal, which opens on the search from that
 *      game.
 *
 * The monitor's picture and the real terminal are laid out from the same
 * measurements, and the terminal is warped onto the monitor until the camera
 * arrives, so one becomes the other without a cut.
 *
 * This module holds all of three.js, so DeskHero loads it after first paint.
 */

/** The monitor: where its screen is, which way it faces, and its size. */
const SCREEN = new THREE.Vector3(4.6, 4.3, -5.6);
const SCREEN_YAW = -0.26;
const SCREEN_W = 9.6;
const SCREEN_H = 6;

function glowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const g = canvas.getContext('2d') as CanvasRenderingContext2D;
  const gradient = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  gradient.addColorStop(0, 'rgba(160,205,255,0.9)');
  gradient.addColorStop(0.35, 'rgba(79,142,247,0.45)');
  gradient.addColorStop(1, 'rgba(79,142,247,0)');
  g.fillStyle = gradient;
  g.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(canvas);
}

const START = START_FEN;
const DEPTH = 12;
const BOARD_Y = 0.07;
const ACCENT = '#4f8ef7';

const HERO_SCALE = 2.6;
const HERO_FLOAT = new THREE.Vector3(0, 1.3, 0);
const HERO_HEIGHT = 1.25 * HERO_SCALE;
const YAW_START = 2.0;
const YAW_TURN = 5.4;

/** Scroll positions (0..1 through the track) where each beat starts and ends. */
const ACT = {
  play: 0.055,
  lift: [0.06, 0.2],
  scan: [0.22, 0.39],
  points: [0.38, 0.435],
  stream: [0.435, 0.6],
  /** The camera follows the particles into the monitor. */
  push: [0.54, 0.8],
  /** The terminal on the monitor turns from a picture into the real thing. */
  swap: [0.66, 0.74],
} as const;

/** The monitor's picture, in pixels. Same shape as the screen. */
const SCREEN_PX = { w: 2048, h: 1280 };

/**
 * A CSS matrix3d that lays a w×h box (anchored at its top-left corner) onto
 * four points: top-left, top-right, bottom-left, bottom-right.
 */
function boxToQuad(w: number, h: number, q: number[]): string {
  const adj = (m: number[]) => [
    m[4] * m[8] - m[5] * m[7],
    m[2] * m[7] - m[1] * m[8],
    m[1] * m[5] - m[2] * m[4],
    m[5] * m[6] - m[3] * m[8],
    m[0] * m[8] - m[2] * m[6],
    m[2] * m[3] - m[0] * m[5],
    m[3] * m[7] - m[4] * m[6],
    m[1] * m[6] - m[0] * m[7],
    m[0] * m[4] - m[1] * m[3],
  ];
  const mul = (a: number[], b: number[]) => {
    const out = new Array<number>(9).fill(0);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) out[3 * i + j] += a[3 * i + k] * b[3 * k + j];
    return out;
  };
  const basis = (x1: number, y1: number, x2: number, y2: number, x3: number, y3: number, x4: number, y4: number) => {
    const m = [x1, x2, x3, y1, y2, y3, 1, 1, 1];
    const a = adj(m);
    const v = [a[0] * x4 + a[1] * y4 + a[2], a[3] * x4 + a[4] * y4 + a[5], a[6] * x4 + a[7] * y4 + a[8]];
    return mul(m, [v[0], 0, 0, 0, v[1], 0, 0, 0, v[2]]);
  };
  const t = mul(basis(q[0], q[1], q[2], q[3], q[4], q[5], q[6], q[7]), adj(basis(0, 0, w, 0, 0, h, w, h)));
  for (let i = 0; i < 9; i++) t[i] /= t[8];
  return `matrix3d(${t[0]},${t[3]},0,${t[6]},${t[1]},${t[4]},0,${t[7]},0,0,1,0,${t[2]},${t[5]},0,1)`;
}

// 0x88 squares (the rules engine) and 0..63 tiles share one board.
const squareX = (sq: number) => (sq & 7) - 3.5;
const squareZ = (sq: number) => 3.5 - (sq >> 4);
const tileX = (i: number) => (i & 7) - 3.5;
const tileZ = (i: number) => 3.5 - (i >> 3);

const VERTEX = /* glsl */ `
  attribute vec3 aP0;
  attribute vec3 aP1;
  attribute vec4 aSeed;
  uniform float uStage;
  uniform float uTime;
  uniform float uSize;
  varying vec3 vColor;

  void main() {
    float t = clamp(uStage * 1.7 - aSeed.x * 0.7, 0.0, 1.0);
    t = t * t * (3.0 - 2.0 * t);
    vec3 p = mix(aP0, aP1, t);
    vec3 dir = normalize(aSeed.yzw - 0.5);
    float burst = sin(t * 3.14159);
    p += dir * burst * (0.12 + aSeed.x * 0.5);
    p += dir * 0.004 * sin(uTime * 1.6 + aSeed.z * 40.0);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    // Capped, so particles close to the camera do not turn into blobs.
    gl_PointSize = min(uSize * (0.75 + 0.6 * aSeed.w) * (1.0 + 0.7 * burst) / -mv.z, uSize * 0.4);
    vec3 onKnight = mix(vec3(0.3, 0.55, 1.0), vec3(0.8, 0.9, 1.0), aSeed.w);
    vec3 onScreen = mix(vec3(0.25, 0.45, 1.0), vec3(0.8, 0.9, 1.0), aSeed.w);
    vec3 inFlight = mix(vec3(1.0, 0.5, 0.36), vec3(0.62, 0.42, 1.0), aSeed.z);
    vColor = mix(mix(onKnight, onScreen, t), inFlight, burst * 0.7) * (1.0 + 0.6 * burst);
  }
`;

const FRAGMENT = /* glsl */ `
  uniform float uAlpha;
  varying vec3 vColor;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    gl_FragColor = vec4(vColor, smoothstep(0.5, 0.05, d) * uAlpha);
  }
`;

interface Tween {
  object: THREE.Object3D;
  from: THREE.Vector3;
  to: THREE.Vector3;
  delay: number;
  duration: number;
  lift: number;
  elapsed: number;
  shrink?: boolean;
  /** Stay hidden until the tween starts. */
  appear?: boolean;
  done?: () => void;
}

/** Whose move last put the departing knight where it stands. */
type Origin = 'you' | 'apex' | 'start';

/** The page's side of the intro: the elements the scene draws into and writes to. */
export interface DeskParts {
  /** The tall scroll track, the stage pinned inside it, and the canvas on the stage. */
  track: HTMLElement;
  stage: HTMLElement;
  canvas: HTMLCanvasElement;
  /** The name, pitch and buttons. They fade as the camera goes into the monitor. */
  copy: HTMLElement | null;
  eyebrow: HTMLElement | null;
  status: HTMLElement | null;
  line: HTMLElement | null;
  stats: HTMLElement | null;
  evalBar: HTMLElement | null;
  reset: HTMLButtonElement | null;
  tech: HTMLElement | null;
  hint: HTMLElement | null;
  /** The terminal's wrapper on the stage. Null when the terminal sits below the stage instead. */
  terminal: HTMLElement | null;
  handle: () => TerminalHandle | null;
  /** The game as the terminal sees it; the scene keeps it up to date. */
  game: GameState;
  /** No scroll film: the board stays where it is and nothing moves unasked. */
  still: boolean;
}

/** Builds the scene on the canvas and starts it. Throws if WebGL is unavailable. Returns the teardown. */
export function mountDeskScene(parts: DeskParts): () => void {
  const { track, stage, canvas, still } = parts;
  let disposed = false;
  const timers: number[] = [];
  const later = (fn: () => void, ms: number) => timers.push(window.setTimeout(fn, ms));

  const setStatus = (text: string) => {
    if (parts.status) parts.status.textContent = text;
  };
  const setStats = (text: string) => {
    if (parts.stats) parts.stats.textContent = text;
  };
  /** `white` is the evaluation from White's side, in the engine's units. */
  const setEval = (white: number) => {
    if (!parts.evalBar) return;
    const mate = apexMate(white);
    const share = mate ? (mate > 0 ? 1 : 0) : 0.5 + 0.5 * Math.tanh(white / 350);
    parts.evalBar.style.width = `${(share * 100).toFixed(1)}%`;
  };

  const stop = createStage(
    track,
    stage,
    canvas,
    (ctx) => {
      const { scene, camera, renderer } = ctx;
      const narrow = stage.clientWidth <= 900;
      /** Narrow enough that the engine's numbers have to be said in fewer words to stay on one line. */
      const phone = stage.clientWidth < 480;
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.localClippingEnabled = true;
      renderer.toneMappingExposure = 1.0;
      scene.background = new THREE.Color('#07090e');
      scene.fog = new THREE.Fog('#07090e', 42, 95);
      const pmrem = new THREE.PMREMGenerator(renderer);
      const environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environment = environment;
      scene.environmentIntensity = 0.2;
      pmrem.dispose();

      // ── The desk, the lamp and the monitor ──────────────────────────────
      const desk = new THREE.Mesh(
        new THREE.PlaneGeometry(160, 130),
        new THREE.MeshStandardMaterial({ color: '#15181f', roughness: 0.55, metalness: 0.2 }),
      );
      desk.rotation.x = -Math.PI / 2;
      desk.position.y = -0.17;
      desk.receiveShadow = true;
      scene.add(desk);

      const lamp = new THREE.SpotLight('#ffcf99', 1700, 46, 0.46, 0.8, 1.6);
      lamp.position.set(-7, 10.5, 6.5);
      lamp.castShadow = true;
      lamp.shadow.mapSize.set(narrow ? 1024 : 2048, narrow ? 1024 : 2048);
      lamp.shadow.bias = -0.0005;
      lamp.shadow.radius = 5;
      scene.add(lamp, lamp.target);
      const screenGlow = new THREE.PointLight('#5b8fff', 70, 26, 1.8);
      const sparkle = new THREE.PointLight('#ffffff', 0, 16);
      scene.add(screenGlow, sparkle);

      const monitor = new THREE.Group();
      monitor.position.copy(SCREEN);
      monitor.rotation.y = SCREEN_YAW;
      scene.add(monitor);
      const bezelMaterial = new THREE.MeshStandardMaterial({ color: '#0b0d12', roughness: 0.4, metalness: 0.7 });
      const bezel = new THREE.Mesh(new THREE.BoxGeometry(SCREEN_W + 0.36, SCREEN_H + 0.36, 0.3), bezelMaterial);
      bezel.position.z = -0.17;
      const screenCanvas = document.createElement('canvas');
      screenCanvas.width = SCREEN_PX.w;
      screenCanvas.height = SCREEN_PX.h;
      const screenMap = new THREE.CanvasTexture(screenCanvas);
      screenMap.colorSpace = THREE.SRGBColorSpace;
      screenMap.anisotropy = 8;
      const display = new THREE.Mesh(
        new THREE.PlaneGeometry(SCREEN_W, SCREEN_H),
        new THREE.MeshBasicMaterial({ map: screenMap, toneMapped: false }),
      );
      const neck = new THREE.Mesh(new THREE.BoxGeometry(0.7, 2.2, 0.3), bezelMaterial);
      neck.position.set(0, -SCREEN_H / 2 - 0.7, -0.5);
      const foot = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.16, 2.2), bezelMaterial);
      foot.position.set(0, -SCREEN.y - 0.09, -0.3);
      monitor.add(bezel, display, neck, foot);
      const screenNormal = new THREE.Vector3(Math.sin(SCREEN_YAW), 0, Math.cos(SCREEN_YAW));
      const screenRight = new THREE.Vector3(Math.cos(SCREEN_YAW), 0, -Math.sin(SCREEN_YAW));
      screenGlow.position.copy(SCREEN).addScaledVector(screenNormal, 2.6);

      // The part of the screen that fills the frame once the camera is inside,
      // in world units. The terminal is drawn there, at the stage's own shape.
      const frameOnScreen = { w: SCREEN_W, h: SCREEN_H };
      const state = parts.game;
      const termWrap = parts.terminal;
      if (termWrap) termWrap.inert = true;
      /**
       * Paints the monitor: the terminal's bars and its opening lines, placed
       * where the real terminal's will be when it takes over.
       */
      const drawScreen = () => {
        const g = screenCanvas.getContext('2d');
        if (!g) return;
        g.fillStyle = TERMINAL_BG;
        g.fillRect(0, 0, SCREEN_PX.w, SCREEN_PX.h);
        const m = termWrap ? measureTerminal(termWrap) : null;
        if (m) {
          const scale = ((frameOnScreen.h / SCREEN_H) * SCREEN_PX.h) / m.height; // picture pixels per page pixel
          const x0 = SCREEN_PX.w / 2 - (m.width * scale) / 2;
          const y0 = SCREEN_PX.h / 2 - (m.height * scale) / 2;
          const barBottom = y0 + m.bar * scale;
          const footerTop = y0 + (m.height - m.footer) * scale;
          // The bars run past the terminal's edges, so the rest of the screen reads as the same window.
          g.fillStyle = TERMINAL_BAR;
          g.fillRect(0, 0, SCREEN_PX.w, barBottom);
          g.fillRect(0, footerTop, SCREEN_PX.w, SCREEN_PX.h - footerTop);
          g.fillStyle = 'rgba(255,255,255,0.07)';
          g.fillRect(0, barBottom - scale, SCREEN_PX.w, scale);
          g.fillRect(0, footerTop, SCREEN_PX.w, scale);
          const pad = m.width >= 1024 ? 20 : 16;
          TERMINAL_DOTS.forEach((dot, i) => {
            g.fillStyle = dot;
            g.beginPath();
            g.arc(x0 + (pad + 5 + i * 17) * scale, y0 + (m.bar * scale) / 2, 5 * scale, 0, Math.PI * 2);
            g.fill();
          });
          g.textBaseline = 'middle';
          g.font = `${11.5 * scale}px ${m.fontFamily}`;
          g.fillStyle = TONES.dim;
          g.fillText(TERMINAL_TITLE, x0 + (pad + 56) * scale, y0 + (m.bar * scale) / 2);
          g.font = `${m.fontSize * scale}px ${m.fontFamily}`;
          logBlock(state.search, m.cols).forEach((line, i) => {
            let x = x0 + m.x * scale;
            const y = y0 + (m.y + (i + 0.5) * m.lineHeight) * scale;
            for (const seg of line) {
              g.fillStyle = TONES[seg.tone ?? 'text'];
              g.fillText(seg.text, x, y);
              x += seg.text.length * m.charWidth * scale;
            }
          });
        }
        screenMap.needsUpdate = true;
      };
      drawScreen();
      document.fonts.ready.then(() => {
        if (!disposed) drawScreen();
      });

      // ── The board. Everything on it lives in the board's own space. ──────
      const board = new THREE.Group();
      board.position.set(-0.4, 0, 2.2);
      board.rotation.y = 0.32;
      scene.add(board);
      board.updateMatrixWorld(true);
      const local = (x: number, y: number, z: number) => board.localToWorld(new THREE.Vector3(x, y, z));

      const tiles = new THREE.InstancedMesh(
        new THREE.BoxGeometry(1, 0.14, 1),
        new THREE.MeshStandardMaterial({ roughness: 0.4, metalness: 0.1 }),
        64,
      );
      tiles.receiveShadow = true;
      const matrix = new THREE.Matrix4();
      const tileBase = [new THREE.Color('#252e45'), new THREE.Color('#8c97b2')];
      for (let i = 0; i < 64; i++) {
        matrix.setPosition(tileX(i), 0, tileZ(i));
        tiles.setMatrixAt(i, matrix);
        tiles.setColorAt(i, tileBase[((i & 7) + (i >> 3)) % 2]);
      }
      const frame = new THREE.Mesh(
        new THREE.BoxGeometry(8.8, 0.22, 8.8),
        new THREE.MeshStandardMaterial({ color: '#0c1019', roughness: 0.35, metalness: 0.5 }),
      );
      frame.position.y = -0.06;
      frame.receiveShadow = true;
      frame.castShadow = true;
      board.add(frame, tiles);

      // ── 1. The game ─────────────────────────────────────────────────────
      const marks = new THREE.Group();
      board.add(marks);
      const overlay = (color: string, opacity: number) => {
        const mesh = new THREE.Mesh(
          new THREE.BoxGeometry(1, 0.012, 1),
          new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false }),
        );
        mesh.visible = false;
        marks.add(mesh);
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
      marks.add(markers);

      const white = new THREE.MeshPhysicalMaterial({ color: '#ddd5c4', roughness: 0.32, clearcoat: 0.7, clearcoatRoughness: 0.2 });
      const black = new THREE.MeshPhysicalMaterial({ color: '#2a3a5c', roughness: 0.26, metalness: 0.55, clearcoat: 1, clearcoatRoughness: 0.15 });
      const pieces = new THREE.Group();
      board.add(pieces);
      const meshAt: Array<THREE.Mesh | null> = new Array(128).fill(null);
      let knightGeometry: THREE.BufferGeometry | null = null;
      let pieceSet: PieceSet | null = null;
      const geometryFor = (type: number) =>
        type === KNIGHT ? (knightGeometry as THREE.BufferGeometry) : (pieceSet as PieceSet)[type as Exclude<PieceType, 2>];

      let position = new Position(START);
      const tweens: Tween[] = [];
      let selected = -1;
      let targets: number[] = [];
      let busy = true; // intro, animation, or engine thinking
      let over = false;
      let playable = true; // false once the visitor has scrolled past the game
      /** The knight that moved most recently: the one that will leave the board. */
      let lastKnight: { sq: number; by: Origin } = { sq: -1, by: 'start' };
      let opening = '';
      let lastSan = '';
      let lastSearch = '';
      let lastBrief = '';
      let shownBeat = -1;
      /** The game in notation, and Apex's look at the starting position, for the terminal. */
      const sans: string[] = [];
      let openingSearch: SearchRecord | null = null;
      const movesText = () => sans.map((san, i) => (i % 2 === 0 ? `${i / 2 + 1}.${san}` : san)).join(' ');
      /** Hands the terminal, and the monitor's picture of it, the game as it now stands. */
      const publish = () => {
        state.fen = position.fen();
        state.moves = movesText();
        parts.handle()?.sync();
        drawScreen();
      };
      /** The engine's latest numbers. They stay up for the whole film. */
      const showStats = () => {
        if (!lastSan) setStats(opening || 'Make a move to see what the engine does with it.');
        else setStats(shownBeat <= 0 ? lastSearch : `Apex played ${lastSan} · ${phone ? lastBrief : lastSearch}`);
      };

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
        lastKnight = { sq: -1, by: 'start' };
        for (let sq = 0; sq < 120; sq++) {
          if (sq & 0x88) continue;
          const piece = position.board[sq];
          if (!piece) continue;
          const isWhite = (piece & 8) === WHITE;
          const mesh = new THREE.Mesh(geometryFor(piece & 7), isWhite ? white : black);
          mesh.castShadow = true;
          mesh.receiveShadow = true;
          // Knights stand at an angle, heads toward the centre, as a set is usually dressed.
          const turn = (piece & 7) === KNIGHT ? ((sq & 7) < 4 ? -0.6 : 0.6) : 0;
          mesh.rotation.y = isWhite ? turn : Math.PI - turn;
          const rest = new THREE.Vector3(squareX(sq), BOARD_Y, squareZ(sq));
          pieces.add(mesh);
          meshAt[sq] = mesh;
          if (still) {
            mesh.position.copy(rest);
            continue;
          }
          // On a phone the board sits under the copy, so the pieces must not fall through it:
          // there they appear just above their squares instead of dropping in from off-screen.
          mesh.position.copy(rest).setY(narrow ? BOARD_Y + 1.8 : 9);
          mesh.visible = !narrow;
          const row = isWhite ? sq >> 4 : 7 - (sq >> 4);
          tweens.push({
            object: mesh,
            from: mesh.position.clone(),
            to: rest,
            delay: 0.15 + row * 0.22 + (sq & 7) * 0.035 + (isWhite ? 0 : 0.12),
            duration: narrow ? 0.4 : 0.55,
            lift: 0,
            elapsed: 0,
            appear: narrow,
          });
        }
        busy = true;
        over = false;
        later(() => {
          busy = false;
          setStatus('Your move. You are White: click a piece.');
        }, still ? 0 : 1500);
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
        const type = position.board[from] & 7;
        const mover: Origin = position.side === WHITE ? 'you' : 'apex';
        let captureSq = position.board[to] ? to : -1;
        if (type === PAWN && (from & 7) !== (to & 7) && captureSq < 0) captureSq = (from & 0x70) | (to & 7);
        const castle = type === KING && Math.abs((to & 7) - (from & 7)) === 2;
        sans.push(position.san(m));
        position.make(m);
        publish();
        if (type === KNIGHT) lastKnight = { sq: to, by: mover };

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

      const searchLine = (reply: { engineNodes: number; depth: number; elapsedMs: number }, brief = false) =>
        `${reply.engineNodes.toLocaleString('en-US')} positions` +
        (brief ? '' : ` · depth ${reply.depth} · ${Math.max(1, Math.round(reply.elapsedMs))} ms`);

      const engineTurn = async () => {
        setStatus('Apex is thinking…');
        const searched = { fen: position.fen(), label: movesText() };
        const reply = await apexBestMove(searched.fen, DEPTH).catch(() => null);
        if (disposed) return;
        if (!reply) {
          setStatus('The engine failed to load.');
          return;
        }
        const move = decodeMove(reply.move);
        const m = position.findMove(move.from, move.to, move.promo, move.castling);
        if (!m) return;
        const san = position.san(m);
        lastSan = san;
        lastSearch = searchLine(reply);
        lastBrief = searchLine(reply, true);
        state.search = { ...searched, reply };
        showStats();
        setEval(-reply.score);
        play(m, () => {
          if (!finishIfOver()) setStatus(`Apex played ${san}. Your move.`);
          busy = false;
        });
      };

      /** So there is a real engine number on screen even if the visitor never moves. */
      const analyseOpening = async () => {
        const reply = await apexBestMove(START, DEPTH).catch(() => null);
        if (disposed || !reply) return;
        const start = new Position(START);
        const move = decodeMove(reply.move);
        const m = start.findMove(move.from, move.to, move.promo, move.castling);
        if (!m) return;
        opening = `Apex would open ${start.san(m)} · ${searchLine(reply, phone)}`;
        openingSearch = { fen: START, label: 'startpos', reply };
        if (!state.search) {
          state.search = openingSearch;
          publish();
        }
        showStats();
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
        if (!playable || busy || over || position.side !== WHITE) return;
        const bounds = canvas.getBoundingClientRect();
        raycaster.setFromCamera(
          new THREE.Vector2(
            ((event.clientX - bounds.left) / bounds.width) * 2 - 1,
            -(((event.clientY - bounds.top) / bounds.height) * 2 - 1),
          ),
          camera,
        );
        if (!raycaster.ray.intersectPlane(boardPlane, hit)) return;
        board.worldToLocal(hit);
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
        if (!knightGeometry || !playable) return;
        position = new Position(START);
        sans.length = 0;
        state.search = openingSearch;
        publish();
        setUp();
        setStatus('New game.');
        lastSan = lastSearch = lastBrief = '';
        showStats();
        setEval(0);
      };
      const resetButton = parts.reset;
      resetButton?.addEventListener('click', reset);

      // ── 2. The knight that leaves the game ──────────────────────────────
      const hero = new THREE.Group();
      hero.visible = false;
      board.add(hero);
      const above = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
      const below = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0);
      // The piece as it stood in the game, fading out over the glass.
      const fading = [white.clone(), black.clone()];
      for (const material of fading) material.transparent = true;
      const glass = new THREE.MeshPhysicalMaterial({
        color: '#ffffff',
        roughness: 0.07,
        metalness: 0,
        transmission: 1,
        thickness: 0.44,
        ior: 1.32,
        dispersion: 4,
        attenuationColor: new THREE.Color('#a9ccff'),
        attenuationDistance: 5,
        iridescence: 0.4,
        iridescenceIOR: 1.3,
        clearcoat: 1,
        clearcoatRoughness: 0.08,
        envMap: environment,
        envMapIntensity: 1.5,
        clippingPlanes: [above],
        clipShadows: true,
      });
      const wire = new THREE.LineBasicMaterial({
        color: '#74a9ff',
        transparent: true,
        opacity: 0.4,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        clippingPlanes: [below],
      });
      const dots = new THREE.PointsMaterial({
        color: '#d6e6ff',
        size: 0.03,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        clippingPlanes: [below],
      });
      const glow = new THREE.Mesh(
        new THREE.PlaneGeometry(3.4, 3.4),
        new THREE.MeshBasicMaterial({
          map: glowTexture(),
          transparent: true,
          opacity: 0,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.DoubleSide,
        }),
      );
      glow.rotation.x = -Math.PI / 2;
      glow.visible = false;
      board.add(glow);
      let fadeMesh: THREE.Mesh | null = null;
      let glassMesh: THREE.Mesh | null = null;
      let wireMesh: THREE.LineSegments | null = null;
      let dotMesh: THREE.Points | null = null;

      // ── 3. Particles: the knight's surface → the monitor's pixels ───────
      const particleCount = narrow ? 22000 : 46000;
      const uniforms = {
        uStage: { value: 0 },
        uTime: { value: 0 },
        uSize: { value: 1 },
        uAlpha: { value: 0 },
      };
      const particleMaterial = new THREE.ShaderMaterial({
        uniforms,
        vertexShader: VERTEX,
        fragmentShader: FRAGMENT,
        transparent: true,
        depthWrite: false,
        depthTest: false,
        blending: THREE.AdditiveBlending,
      });
      let particles: THREE.Points | null = null;
      let vertexCount = 0;

      Promise.all([loadKnight(), loadPieces()]).then(([model, set]) => {
        if (disposed) return;
        knightGeometry = model.geometry;
        pieceSet = set;
        vertexCount = model.geometry.attributes.position.count;
        setUp();
        later(analyseOpening, still ? 200 : 1700);

        glass.normalMap = model.normalMap;
        glass.normalScale.set(0.6, 0.6);
        glass.needsUpdate = true;
        fadeMesh = new THREE.Mesh(model.geometry, fading[0]);
        glassMesh = new THREE.Mesh(model.geometry, glass);
        glassMesh.castShadow = true;
        wireMesh = new THREE.LineSegments(new THREE.WireframeGeometry(model.geometry), wire);
        dotMesh = new THREE.Points(model.geometry, dots);
        hero.add(glassMesh, fadeMesh, wireMesh, dotMesh);

        // Where each particle starts (on the knight) and ends (a pixel of the
        // monitor), both in the hero knight's own space.
        const sampler = new MeshSurfaceSampler(new THREE.Mesh(model.geometry)).build();
        const heroEnd = new THREE.Matrix4().compose(
          HERO_FLOAT,
          new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), YAW_START + YAW_TURN),
          new THREE.Vector3(HERO_SCALE, HERO_SCALE, HERO_SCALE),
        );
        const toHero = board.matrixWorld.clone().multiply(heroEnd).invert();
        const shape = new Float32Array(particleCount * 3);
        const pixels = new Float32Array(particleCount * 3);
        const point = new THREE.Vector3();
        for (let i = 0; i < particleCount; i++) {
          sampler.sample(point);
          point.toArray(shape, i * 3);
          point
            .copy(SCREEN)
            .addScaledVector(screenRight, (Math.random() - 0.5) * SCREEN_W)
            .addScaledVector(screenNormal, 0.04);
          point.y += (Math.random() - 0.5) * SCREEN_H;
          point.applyMatrix4(toHero).toArray(pixels, i * 3);
        }
        const seeds = new Float32Array(particleCount * 4);
        for (let i = 0; i < seeds.length; i++) seeds[i] = Math.random();
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.BufferAttribute(shape, 3));
        geometry.setAttribute('aP0', new THREE.BufferAttribute(shape, 3));
        geometry.setAttribute('aP1', new THREE.BufferAttribute(pixels, 3));
        geometry.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 4));
        particles = new THREE.Points(geometry, particleMaterial);
        particles.frustumCulled = false;
        particles.visible = false;
        hero.add(particles);
      }).catch(() => {
        // The models did not arrive: the copy and the links are unaffected, so say so and stop.
        if (!disposed) setStatus('The board failed to load. Everything else on the page works.');
      });

      // ── The camera's path, ending inside the monitor ────────────────────
      const heroCentre = new THREE.Vector3(0, HERO_FLOAT.y + HERO_HEIGHT * 0.5, 0);
      // Line the glass knight up with the monitor, so it has the screen to bend.
      const fromScreen = heroCentre.clone().sub(board.worldToLocal(SCREEN.clone())).normalize();
      const facing = (distance: number) => board.localToWorld(heroCentre.clone().addScaledVector(fromScreen, distance));
      const heroCentreWorld = board.localToWorld(heroCentre.clone());
      const key = (at: number, eye: THREE.Vector3, target: THREE.Vector3) => ({ at, eye, target });
      const keys = [
        key(0, new THREE.Vector3(), local(0, 0.2, 0.35)),
        key(ACT.lift[0], new THREE.Vector3(), local(0, 0.2, 0.35)),
        key(ACT.lift[1], facing(9.8), heroCentreWorld.clone()),
        key(ACT.scan[1], facing(8.6), heroCentreWorld.clone()),
        key(ACT.stream[0], facing(9.2), heroCentreWorld.clone()),
        key(1, facing(9.2), heroCentreWorld.clone()),
      ];
      const eye = new THREE.Vector3();
      const target = new THREE.Vector3();
      const view = (p: number) => {
        let i = 0;
        while (i < keys.length - 2 && p > keys[i + 1].at) i++;
        const t = ramp(p, keys[i].at, keys[i + 1].at);
        eye.lerpVectors(keys[i].eye, keys[i + 1].eye, t);
        target.lerpVectors(keys[i].target, keys[i + 1].target, t);
      };
      // Where the push ends: square on to the screen, close enough that it fills the frame.
      const insideEye = new THREE.Vector3();
      // Corners of the part of the screen that fills the frame: top-left, top-right, bottom-left, bottom-right.
      const corners = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
      const projected = new THREE.Vector3();
      const quad = new Array<number>(8).fill(0);
      let termOpacity = '';
      let termTransform = '';
      let termLive = false;
      let termStarted = false;

      const heroStart = new THREE.Vector3(0, BOARD_Y, 0);
      let heroSq = -1;
      let heroOrigin: Origin = 'start';
      let heroStartYaw = 0;
      let heroStartScale = 0;
      let source: THREE.Mesh | null = null;
      let lastCleared = 0;
      let shownOrigin: Origin | '' = '';
      let wide = true;
      /** How far down the frame the board is drawn on a narrow screen, as a share of its height. */
      let shift = 0.25;
      const copyBox = parts.copy?.querySelector<HTMLElement>('.desk-copy') ?? null;
      /**
       * Where the game is watched from. On a wide screen the board sits beside
       * the copy. On a narrow one the copy is a block at the top and the board
       * takes what is left under it: centred in that room, and pulled back if
       * the room is too short for it.
       */
      const framePlay = (width: number, height: number) => {
        const aspect = width / height;
        const half = Math.tan((camera.fov * Math.PI) / 360);
        const fitsWidth = 10.4 / (2 * half * aspect * (wide ? 0.54 : 1));
        let back = 1;
        shift = 0.25;
        if (!wide && copyBox) {
          const used = copyBox.offsetTop + copyBox.offsetHeight;
          const room = Math.max(160, height - used);
          // Drawn to fit the width, the board and its pieces stand about 0.74 of that width tall.
          const drawn = 0.74 * width * Math.min(1, fitsWidth / 12.6);
          back = Math.min(1.6, Math.max(1, drawn / room));
          shift = Math.min(0.4, Math.max(0.1, (used + room / 2) / height - 0.5));
        }
        const playRadius = Math.max(12.6, fitsWidth) * back;
        keys[0].eye.copy(local(0, playRadius * 0.69, playRadius * 0.72));
        keys[1].eye.copy(keys[0].eye);
      };
      // The copy grows and shrinks with its text, and the board has to keep clear of it.
      const copyObserver = copyBox ? new ResizeObserver(() => framePlay(stage.clientWidth, stage.clientHeight)) : null;
      if (copyBox) copyObserver?.observe(copyBox);
      const lampAim = new THREE.Vector3();
      const heroWorld = new THREE.Vector3();

      return {
        resize(c) {
          wide = c.width > 900;
          shownBeat = -1; // re-apply the copy for the new width
          const aspect = c.width / c.height;
          const half = Math.tan((camera.fov * Math.PI) / 360);
          framePlay(c.width, c.height);
          // Inside: the screen just filling the frame, whatever its shape.
          const distance = Math.min(SCREEN_H / 2 / half, SCREEN_W / 2 / (half * aspect)) * 0.96;
          insideEye.copy(SCREEN).addScaledVector(screenNormal, distance);
          frameOnScreen.h = 2 * distance * half;
          frameOnScreen.w = frameOnScreen.h * aspect;
          for (let i = 0; i < 4; i++) {
            corners[i]
              .copy(SCREEN)
              .addScaledVector(screenNormal, 0.02)
              .addScaledVector(screenRight, (i % 2 ? 0.5 : -0.5) * frameOnScreen.w);
            corners[i].y += (i < 2 ? 0.5 : -0.5) * frameOnScreen.h;
          }
          termTransform = '';
          drawScreen();
          uniforms.uSize.value = (c.height * renderer.getPixelRatio()) / 46;
        },
        frame(c, dt) {
          const p = still ? 0 : c.progress;
          const lift = ramp(p, ACT.lift[0], ACT.lift[1]);
          const scan = ramp(p, ACT.scan[0], ACT.scan[1]);
          const toPoints = ramp(p, ACT.points[0], ACT.points[1]);
          const stream = clamp01((p - ACT.stream[0]) / (ACT.stream[1] - ACT.stream[0]));
          const story = p >= ACT.lift[0];
          const inside = ramp(p, ACT.push[0], ACT.push[1]);
          const swap = ramp(p, ACT.swap[0], ACT.swap[1]);
          const arrived = p >= ACT.push[1];

          // Game pieces: moves in flight.
          for (let i = tweens.length - 1; i >= 0; i--) {
            const tween = tweens[i];
            tween.elapsed += dt;
            const raw = (tween.elapsed - tween.delay) / tween.duration;
            if (raw <= 0) continue;
            if (tween.appear) {
              tween.appear = false;
              if (tween.object !== source) tween.object.visible = true;
            }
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
          playable = p < ACT.play;
          if (!playable && selected >= 0) clearSelection();
          marks.visible = !story;

          if (!story) {
            // Still in the game: work out which knight would be the one to leave.
            if (source) {
              source.visible = true;
              source = null;
            }
            const isKnight = (sq: number) => (position.board[sq] & 7) === KNIGHT && meshAt[sq] !== null;
            heroSq = -1;
            heroOrigin = 'start';
            if (lastKnight.sq >= 0 && isKnight(lastKnight.sq)) {
              heroSq = lastKnight.sq;
              heroOrigin = lastKnight.by;
            }
            for (const candidate of [0x06, 0x01]) {
              if (heroSq < 0 && position.board[candidate] === (WHITE | KNIGHT) && isKnight(candidate)) heroSq = candidate;
            }
            for (let sq = 0; sq < 120 && heroSq < 0; sq++) {
              if (!(sq & 0x88) && isKnight(sq)) heroSq = sq;
            }
            if (heroSq >= 0) {
              heroStart.set(squareX(heroSq), BOARD_Y, squareZ(heroSq));
              heroStartYaw = (meshAt[heroSq] as THREE.Mesh).rotation.y;
              heroStartScale = 1;
              if (fadeMesh) fadeMesh.material = fading[(position.board[heroSq] & 8) === WHITE ? 0 : 1];
            } else {
              heroStart.set(0, BOARD_Y, 0);
              heroStartYaw = 0;
              heroStartScale = 0;
            }
          } else if (!source && heroSq >= 0) {
            source = meshAt[heroSq];
            if (source) source.visible = false;
          }

          // The set clears away from the chosen knight.
          const cleared = ramp(p, ACT.lift[0], ACT.lift[0] + 0.09);
          if (cleared !== lastCleared) {
            lastCleared = cleared;
            for (const child of pieces.children) {
              if (child === source) continue;
              const away = Math.hypot(child.position.x - heroStart.x, child.position.z - heroStart.z);
              const gone = clamp01(cleared * 1.6 - (0.6 * away) / 10);
              child.scale.setScalar(Math.max(0.0001, 1 - gone));
              child.visible = gone < 1;
            }
          }

          // The hero knight: lift, turn to glass, scan to mesh.
          const sway = 1 - ramp(p, ACT.points[0], ACT.stream[0]);
          hero.visible = story && !arrived && glassMesh !== null;
          if (hero.visible && glassMesh && fadeMesh && wireMesh && dotMesh) {
            const turned = YAW_START + YAW_TURN * clamp01((p - ACT.lift[0]) / (ACT.points[1] - ACT.lift[0]));
            hero.position.lerpVectors(heroStart, HERO_FLOAT, lift);
            hero.position.y += Math.sin(c.time * 0.8) * 0.04 * lift * sway;
            hero.scale.setScalar(heroStartScale + (HERO_SCALE - heroStartScale) * lift);
            hero.rotation.y = heroStartYaw + (turned + c.pointer.x * 0.4 * sway - heroStartYaw) * lift;
            hero.rotation.x = c.pointer.y * -0.07 * sway * lift;

            const fade = fadeMesh.material as THREE.MeshPhysicalMaterial;
            fade.opacity = 1 - ramp(p, ACT.lift[0] + 0.005, ACT.lift[0] + 0.05);
            fadeMesh.visible = fade.opacity > 0.001;
            glassMesh.visible = scan < 1;
            const cut = hero.position.y - 0.05 * HERO_SCALE + scan * (HERO_HEIGHT + 0.12 * HERO_SCALE);
            above.constant = -cut;
            below.constant = cut;
            wireMesh.visible = dotMesh.visible = scan > 0 && toPoints < 1;
            wire.opacity = 0.4 * (1 - toPoints);
            dots.opacity = 0.9 * (1 - toPoints);
            glow.visible = scan > 0 && scan < 1;
            glow.position.set(hero.position.x, cut, hero.position.z);
            (glow.material as THREE.MeshBasicMaterial).opacity = Math.sin(Math.PI * scan) * 0.75;
            glow.scale.setScalar(0.75 + 0.35 * Math.sin(Math.PI * scan));
          } else {
            glow.visible = false;
          }
          if (particles) {
            // The particles give way to the terminal's text as it takes over the screen.
            const alpha = toPoints * (1 - swap) * 0.62;
            particles.visible = hero.visible && alpha > 0.001;
            uniforms.uAlpha.value = alpha;
            uniforms.uStage.value = stream;
            uniforms.uTime.value = c.time;
          }

          // Camera: the scroll's view, pulled into the screen by however far the push has run.
          view(p);
          eye.lerp(insideEye, inside);
          target.lerp(SCREEN, inside);
          camera.position.copy(eye);
          if (!still) {
            camera.position.x += c.pointer.x * 0.45 * (1 - inside);
            camera.position.y += c.pointer.y * 0.22 * (1 - inside);
          }
          camera.lookAt(target);
          camera.setViewOffset(
            c.width,
            c.height,
            c.width * (wide ? -0.2 : 0) * (1 - inside),
            c.height * (wide ? 0 : -shift) * (1 - inside),
            c.width,
            c.height,
          );

          // The terminal: warped onto the monitor while the camera closes in, then simply the page.
          if (termWrap) {
            const opacity = String(swap);
            if (opacity !== termOpacity) {
              termOpacity = opacity;
              termWrap.style.opacity = opacity;
              termWrap.style.visibility = swap > 0 ? 'visible' : 'hidden';
            }
            let transform = 'none';
            if (swap > 0 && !arrived) {
              camera.updateMatrixWorld();
              let inFront = true;
              for (let i = 0; i < 4; i++) {
                projected.copy(corners[i]).project(camera);
                if (projected.z > 1) inFront = false;
                quad[i * 2] = (projected.x * 0.5 + 0.5) * c.width;
                quad[i * 2 + 1] = (0.5 - projected.y * 0.5) * c.height;
              }
              transform = inFront ? boxToQuad(c.width, c.height, quad) : termTransform;
            }
            if (transform !== termTransform) {
              termTransform = transform;
              termWrap.style.transform = transform;
            }
            if (arrived !== termLive) {
              termLive = arrived;
              termWrap.style.pointerEvents = arrived ? 'auto' : 'none';
              termWrap.inert = !arrived;
              parts.handle()?.setLive(arrived);
            }
            if (!termStarted && p >= ACT.push[1] - 0.04) {
              termStarted = true;
              parts.handle()?.start();
            }
          }

          // Light: the lamp follows the cursor over the board, and the knight while it is in the air.
          hero.getWorldPosition(heroWorld);
          lampAim.copy(local(c.pointer.x * 2.8, 0, -c.pointer.y * 2.4));
          if (hero.visible) lampAim.lerp(heroWorld.setY(heroWorld.y + HERO_HEIGHT * 0.4), lift * (1 - stream));
          lamp.target.position.copy(lampAim);
          lamp.intensity = 1700 * (1 - 0.35 * inside);
          sparkle.intensity = 46 * lift * (1 - toPoints);
          sparkle.position.copy(eye).lerp(heroWorld, 0.55);
          sparkle.position.x += c.pointer.x * 3.2;
          sparkle.position.y += 1 + c.pointer.y * 2.2;

          // Copy: the story line changes, the engine's numbers stay.
          const beat = !story ? 0 : p < ACT.scan[0] ? 1 : p < ACT.points[0] + 0.02 ? 2 : 3;
          if (beat !== shownBeat || (beat === 1 && heroOrigin !== shownOrigin)) {
            shownBeat = beat;
            shownOrigin = heroOrigin;
            showStats();
            if (parts.status) parts.status.style.opacity = beat === 0 ? '1' : '0';
            if (parts.line) {
              parts.line.style.opacity = beat === 0 ? '0' : '1';
              if (beat === 1) {
                parts.line.textContent =
                  heroOrigin === 'apex'
                    ? 'The knight Apex just played leaves the game.'
                    : heroOrigin === 'you'
                      ? 'The knight you just played leaves the game.'
                      : 'One knight leaves the game.';
              } else if (beat === 2) {
                parts.line.textContent = `${vertexCount.toLocaleString('en-US')} vertices of real-time glass. Scroll runs the scan.`;
              } else if (beat === 3) {
                parts.line.textContent = 'Each particle becomes a pixel. Follow them in.';
              }
            }
            if (parts.eyebrow) {
              parts.eyebrow.textContent = [
                'Play my chess engine',
                '01 · From your game',
                '02 · What it is made of',
                '03 · Into the screen',
              ][beat];
            }
            if (parts.reset) parts.reset.style.display = beat === 0 ? '' : 'none';
            // On a phone the copy sits above the scene, so it drops a line once the game is over.
            if (parts.tech) parts.tech.style.display = beat > 0 && !wide ? 'none' : '';
          }
          if (parts.copy) {
            const copy = 1 - ramp(p, ACT.push[0] + 0.02, ACT.push[0] + 0.1);
            parts.copy.style.opacity = String(copy);
            parts.copy.style.visibility = copy > 0 ? 'visible' : 'hidden';
          }
          if (parts.hint) parts.hint.style.opacity = String(1 - ramp(p, 0.01, 0.04));
          // Once the terminal covers the stage there is nothing of the scene left to draw.
          return arrived;
        },
        dispose() {
          canvas.removeEventListener('pointerdown', onPointerDown);
          resetButton?.removeEventListener('click', reset);
          copyObserver?.disconnect();
        },
      };
    },
    { fov: 35 },
  );

  return () => {
    disposed = true;
    timers.forEach((id) => window.clearTimeout(id));
    stop();
  };
}
