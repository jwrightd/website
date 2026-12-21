'use client';

import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { MeshSurfaceSampler } from 'three/addons/math/MeshSurfaceSampler.js';

import LabCopy from './LabCopy';
import { loadKnight } from '../hero/pieces';
import { createStage } from '../hero/stage';

/**
 * Concept C — one cloud of particles that keeps re-forming. It spells the name,
 * then scroll pulls it into a knight, a Lorenz attractor and a surface, each
 * standing for a part of the site. The cursor pushes the particles around.
 */

const CAPTIONS = [
  ['00', 'Scroll. The cursor pushes the particles.'],
  ['01', 'The engine: Apex, a chess engine in C++'],
  ['02', 'The maths: a Lorenz attractor, integrated in your browser'],
  ['03', 'The markets: a volatility surface (illustrative shape)'],
];

const VERTEX = /* glsl */ `
  attribute vec3 aP0;
  attribute vec3 aP1;
  attribute vec3 aP2;
  attribute vec3 aP3;
  attribute vec4 aSeed;
  uniform float uStage;
  uniform float uTime;
  uniform float uSize;
  uniform float uIntro;
  uniform float uMouseOn;
  uniform vec3 uMouse;
  uniform vec3 uOffset;
  varying vec3 vColor;

  vec3 pick(float i) {
    return i < 0.5 ? aP0 : i < 1.5 ? aP1 : i < 2.5 ? aP2 : aP3;
  }

  // Each shape turns at its own pace; the name only sways so it stays readable.
  vec3 placed(float i) {
    vec3 p = pick(i);
    float a = i < 0.5 ? sin(uTime * 0.35) * 0.1 : i < 2.5 ? uTime * 0.2 + i * 1.3 : 0.75 + sin(uTime * 0.25) * 0.5;
    float c = cos(a);
    float s = sin(a);
    p.xz = mat2(c, -s, s, c) * p.xz;
    return p + (i < 0.5 ? vec3(0.0) : uOffset);
  }

  vec3 tint(float i) {
    if (i < 0.5) return mix(vec3(0.72, 0.82, 1.0), vec3(1.0), aSeed.w);
    if (i < 1.5) return mix(vec3(0.22, 0.5, 1.0), vec3(0.75, 0.9, 1.0), aSeed.w);
    if (i < 2.5) return mix(vec3(1.0, 0.42, 0.3), vec3(0.62, 0.38, 1.0), smoothstep(-1.2, 1.2, aP2.x));
    return mix(vec3(0.16, 0.85, 0.74), vec3(0.42, 0.52, 1.0), smoothstep(-1.0, 1.1, aP3.y));
  }

  void main() {
    float i = floor(min(uStage, 2.999));
    float f = uStage - i;
    float t = clamp(f * 1.7 - aSeed.x * 0.7, 0.0, 1.0);
    t = t * t * (3.0 - 2.0 * t);
    vec3 p = mix(placed(i), placed(i + 1.0), t);

    vec3 dir = normalize(aSeed.yzw - 0.5);
    float burst = sin(t * 3.14159);
    p += dir * burst * (0.5 + aSeed.x * 1.5);
    p += dir * 0.014 * sin(uTime * 1.6 + aSeed.z * 40.0);
    p += dir * uIntro * uIntro * (3.0 + aSeed.x * 7.0);

    vec2 away = p.xy - uMouse.xy;
    p.xy += normalize(away + 0.0001) * uMouseOn * 0.85 * smoothstep(1.25, 0.0, length(away));

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = uSize * (0.75 + 0.6 * aSeed.w) / -mv.z;
    vColor = mix(tint(i), tint(i + 1.0), t) * (0.55 + 0.75 * burst + 0.45);
  }
`;

const FRAGMENT = /* glsl */ `
  uniform float uAlpha;
  varying vec3 vColor;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.05, d);
    gl_FragColor = vec4(vColor, a * uAlpha);
  }
`;

/** Points inside the name as set in two lines of heavy type. */
function namePoints(count: number, width: number, family: string): Float32Array {
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 560;
  const g = canvas.getContext('2d', { willReadFrequently: true }) as CanvasRenderingContext2D;
  g.fillStyle = '#fff';
  g.textBaseline = 'alphabetic';
  g.font = `800 262px ${family}`;
  g.letterSpacing = '-8px';
  g.fillText('JAMES', 20, 250);
  g.fillText('WRIGHT', 20, 500);
  const data = g.getImageData(0, 0, canvas.width, canvas.height).data;
  const inside: number[] = [];
  for (let y = 0; y < canvas.height; y += 2) {
    for (let x = 0; x < canvas.width; x += 2) {
      if (data[(y * canvas.width + x) * 4 + 3] > 128) inside.push(x, y);
    }
  }
  const out = new Float32Array(count * 3);
  const scale = width / 1050;
  for (let i = 0; i < count; i++) {
    const at = Math.floor(Math.random() * (inside.length / 2)) * 2;
    out[i * 3] = (inside[at] + Math.random() * 2 - 545) * scale;
    out[i * 3 + 1] = -(inside[at + 1] + Math.random() * 2 - 290) * scale;
    out[i * 3 + 2] = (Math.random() - 0.5) * 0.14;
  }
  return out;
}

function lorenzPoints(count: number): Float32Array {
  const out = new Float32Array(count * 3);
  let x = 0.1;
  let y = 0;
  let z = 0;
  const dt = 0.004;
  for (let i = -2000; i < count; i++) {
    const dx = 10 * (y - x);
    const dy = x * (28 - z) - y;
    const dz = x * y - (8 / 3) * z;
    x += dx * dt;
    y += dy * dt;
    z += dz * dt;
    if (i < 0) continue;
    out[i * 3] = x * 0.092;
    out[i * 3 + 1] = (z - 25) * 0.092;
    out[i * 3 + 2] = y * 0.092;
  }
  return out;
}

function surfacePoints(count: number): Float32Array {
  const out = new Float32Array(count * 3);
  const lines = 26;
  const tilt = 0.42;
  for (let i = 0; i < count; i++) {
    // Points sit along grid lines, so the cloud reads as a wire surface.
    const snapped = Math.round(Math.random() * lines) / lines;
    const free = Math.random();
    const alongU = i % 2 === 0;
    const u = (alongU ? free : snapped) * 2 - 1;
    const v = alongU ? snapped : free;
    // A smile across strikes that flattens with maturity, on a rising term structure.
    const level = 0.62 * u * u * (1.25 - 0.85 * v) + 0.3 * v + 0.07 * Math.sin(3.2 * u + 4.0 * v);
    const px = u * 2.05;
    const py = level * 1.9 - 0.8;
    const pz = (v * 2 - 1) * 2.05;
    out[i * 3] = px;
    out[i * 3 + 1] = py * Math.cos(tilt) - pz * Math.sin(tilt);
    out[i * 3 + 2] = py * Math.sin(tilt) + pz * Math.cos(tilt);
  }
  return out;
}

export default function ParticleMorph() {
  const trackRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const captionRef = useRef<HTMLParagraphElement>(null);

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
        const { scene, camera } = ctx;
        camera.position.set(0, 0, 11);
        const wide = stage.clientWidth > 900;
        const count = wide ? 90000 : 48000;
        const viewWidth = 2 * 11 * Math.tan((camera.fov * Math.PI) / 360) * (stage.clientWidth / stage.clientHeight);

        const uniforms = {
          uStage: { value: 0 },
          uTime: { value: 0 },
          uSize: { value: 1 },
          uIntro: { value: 1 },
          uAlpha: { value: 0.5 },
          uMouseOn: { value: 0 },
          uMouse: { value: new THREE.Vector3() },
          uOffset: { value: new THREE.Vector3(wide ? viewWidth * 0.2 : 0, wide ? 0.15 : -0.6, 0) },
        };
        const material = new THREE.ShaderMaterial({
          uniforms,
          vertexShader: VERTEX,
          fragmentShader: FRAGMENT,
          transparent: true,
          depthWrite: false,
          depthTest: false,
          blending: THREE.AdditiveBlending,
        });

        let started = -1;
        Promise.all([loadKnight(), document.fonts.ready]).then(([model]) => {
          if (disposed) return;
          const family = getComputedStyle(document.body).fontFamily || 'system-ui, sans-serif';
          const name = namePoints(count, Math.min(viewWidth * 0.8, 9.5), family);
          if (wide) for (let i = 1; i < name.length; i += 3) name[i] += 0.75;
          else for (let i = 1; i < name.length; i += 3) name[i] += 1.5;

          const knight = new Float32Array(count * 3);
          const sampler = new MeshSurfaceSampler(new THREE.Mesh(model.geometry)).build();
          const point = new THREE.Vector3();
          for (let i = 0; i < count; i++) {
            sampler.sample(point);
            knight[i * 3] = point.x * 3.5;
            knight[i * 3 + 1] = (point.y - 0.625) * 3.5;
            knight[i * 3 + 2] = point.z * 3.5;
          }

          const seeds = new Float32Array(count * 4);
          for (let i = 0; i < seeds.length; i++) seeds[i] = Math.random();

          const geometry = new THREE.BufferGeometry();
          geometry.setAttribute('position', new THREE.BufferAttribute(name, 3));
          geometry.setAttribute('aP0', new THREE.BufferAttribute(name, 3));
          geometry.setAttribute('aP1', new THREE.BufferAttribute(knight, 3));
          geometry.setAttribute('aP2', new THREE.BufferAttribute(lorenzPoints(count), 3));
          geometry.setAttribute('aP3', new THREE.BufferAttribute(surfacePoints(count), 3));
          geometry.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 4));
          const points = new THREE.Points(geometry, material);
          points.frustumCulled = false;
          scene.add(points);
          started = ctx.time;
        });

        const ray = new THREE.Vector3();
        const hold = (p: number, a: number, b: number) => Math.min(1, Math.max(0, (p - a) / (b - a)));
        let caption = -1;

        return {
          resize(c) {
            uniforms.uSize.value = (c.height * ctx.renderer.getPixelRatio()) / 26;
          },
          frame(c) {
            const p = c.progress;
            const stageValue = hold(p, 0.1, 0.3) + hold(p, 0.4, 0.6) + hold(p, 0.7, 0.9);
            uniforms.uStage.value = stageValue;
            uniforms.uTime.value = c.time;
            uniforms.uIntro.value = started < 0 ? 1 : Math.max(0, 1 - (c.time - started) / 1.6);
            uniforms.uAlpha.value = 0.42 + 0.2 * Math.min(1, stageValue);

            // Cursor position on the z = 0 plane.
            ray.set(c.pointer.x, c.pointer.y, 0.5).unproject(camera).sub(camera.position);
            uniforms.uMouse.value.copy(camera.position).addScaledVector(ray, -camera.position.z / ray.z);
            uniforms.uMouseOn.value += ((c.pointerInside ? 1 : 0) - uniforms.uMouseOn.value) * 0.1;

            const shown = Math.round(stageValue);
            if (shown !== caption && captionRef.current) {
              caption = shown;
              captionRef.current.textContent = `${CAPTIONS[shown][0]} — ${CAPTIONS[shown][1]}`;
            }
          },
        };
      },
      { fov: 35, maxDpr: 1.5 },
    );
    return () => {
      disposed = true;
      stop();
    };
  }, []);

  return (
    <section ref={trackRef} className="relative" style={{ height: '420svh' }}>
      <div ref={stageRef} className="sticky top-14 h-[calc(100svh-56px)] min-h-[520px] overflow-hidden">
        <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
        <LabCopy hideName />
        <p
          ref={captionRef}
          className="pointer-events-none absolute bottom-6 right-6 max-w-[60%] text-right font-mono text-[11px] uppercase tracking-[0.18em] lg:right-10"
          style={{ color: 'rgba(255,255,255,0.6)' }}
        />
      </div>
    </section>
  );
}
