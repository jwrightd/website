import * as THREE from 'three';

/**
 * Shared scaffolding for the concept mockups on /lab: a WebGL renderer on a
 * sticky stage inside a tall scroll track, with smoothed scroll progress and
 * pointer position handed to the concept every frame.
 */
export interface StageContext {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  stage: HTMLElement;
  width: number;
  height: number;
  /** Pointer over the stage, -1..1 with y up; eased toward the real position. */
  pointer: THREE.Vector2;
  pointerInside: boolean;
  /** Scroll progress through the track, 0..1, eased. */
  progress: number;
  /** Seconds since the stage started. */
  time: number;
}

export interface StageHooks {
  /** Advance and draw one frame. Return true if the concept rendered itself. */
  frame(ctx: StageContext, dt: number): boolean | void;
  resize?(ctx: StageContext): void;
  dispose?(): void;
}

export interface StageOptions {
  maxDpr?: number;
  fov?: number;
  /** Seconds-ish constant for scroll easing; higher is floatier. */
  smoothing?: number;
}

export function createStage(
  track: HTMLElement,
  stage: HTMLElement,
  canvas: HTMLCanvasElement,
  setup: (ctx: StageContext) => StageHooks,
  options: StageOptions = {},
): () => void {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const ctx: StageContext = {
    renderer,
    scene: new THREE.Scene(),
    camera: new THREE.PerspectiveCamera(options.fov ?? 35, 1, 0.1, 200),
    stage,
    width: 1,
    height: 1,
    pointer: new THREE.Vector2(),
    pointerInside: false,
    progress: 0,
    time: 0,
  };
  const pointerTarget = new THREE.Vector2();
  const hooks = setup(ctx);
  const smoothing = options.smoothing ?? 70;

  const resize = () => {
    const bounds = stage.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    ctx.width = bounds.width;
    ctx.height = bounds.height;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, options.maxDpr ?? 2));
    renderer.setSize(bounds.width, bounds.height, false);
    ctx.camera.aspect = bounds.width / bounds.height;
    ctx.camera.updateProjectionMatrix();
    hooks.resize?.(ctx);
  };
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(stage);
  resize();

  const readProgress = () => {
    const travel = track.offsetHeight - stage.offsetHeight;
    if (travel <= 0) return 0;
    const pinnedTop = parseFloat(getComputedStyle(stage).top) || 0;
    return Math.min(1, Math.max(0, (pinnedTop - track.getBoundingClientRect().top) / travel));
  };

  let raf = 0;
  let last = performance.now();
  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, 0.25);
    last = now;
    ctx.time += dt;
    const target = readProgress();
    ctx.progress += (target - ctx.progress) * (1 - Math.exp((-dt * 1000) / smoothing));
    if (Math.abs(target - ctx.progress) < 0.0002) ctx.progress = target;
    ctx.pointer.lerp(pointerTarget, 1 - Math.exp(-dt * 8));
    if (!hooks.frame(ctx, dt)) renderer.render(ctx.scene, ctx.camera);
  };

  const intersection = new IntersectionObserver(([entry]) => {
    cancelAnimationFrame(raf);
    if (entry.isIntersecting) {
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
  });
  intersection.observe(track);

  const onPointerMove = (event: PointerEvent) => {
    const bounds = stage.getBoundingClientRect();
    pointerTarget.set(
      ((event.clientX - bounds.left) / bounds.width) * 2 - 1,
      -(((event.clientY - bounds.top) / bounds.height) * 2 - 1),
    );
    ctx.pointerInside = true;
  };
  const onPointerLeave = () => {
    ctx.pointerInside = false;
  };
  stage.addEventListener('pointermove', onPointerMove);
  stage.addEventListener('pointerleave', onPointerLeave);

  return () => {
    cancelAnimationFrame(raf);
    resizeObserver.disconnect();
    intersection.disconnect();
    stage.removeEventListener('pointermove', onPointerMove);
    stage.removeEventListener('pointerleave', onPointerLeave);
    hooks.dispose?.();
    ctx.scene.traverse((object) => {
      const mesh = object as THREE.Mesh;
      mesh.geometry?.dispose();
      const materials = Array.isArray(mesh.material) ? mesh.material : mesh.material ? [mesh.material] : [];
      for (const material of materials) {
        for (const value of Object.values(material)) {
          if (value instanceof THREE.Texture) value.dispose();
        }
        material.dispose();
      }
    });
    renderer.dispose();
  };
}

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
/** 0 before `a`, 1 after `b`, smooth in between. */
export const ramp = (v: number, a: number, b: number) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
