'use client';

import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

import LabCopy from './LabCopy';
import { loadKnight } from '../hero/pieces';
import { createStage, ramp } from '../hero/stage';

/**
 * Concept A — one hero object. A glass knight stands in front of the name set
 * in giant type and bends it as it turns; scrolling runs a scan line up the
 * piece that strips the glass away to the mesh underneath.
 */

const BACKGROUND = '#0a0c12';
const KNIGHT_SCALE = 2.5;
const KNIGHT_HEIGHT = 1.25 * KNIGHT_SCALE;

function nameTexture(family: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 1024;
  const g = canvas.getContext('2d') as CanvasRenderingContext2D;
  g.fillStyle = BACKGROUND;
  g.fillRect(0, 0, canvas.width, canvas.height);
  g.fillStyle = '#f2f5fb';
  g.textBaseline = 'alphabetic';
  g.font = `800 372px ${family}`;
  g.letterSpacing = '-14px';
  g.fillText('JAMES', 300, 490);
  g.fillText('WRIGHT', 300, 820);
  g.font = `600 30px ${family}`;
  g.letterSpacing = '9px';
  g.fillStyle = '#4f8ef7';
  g.fillText('DUKE MATH + CS ’28 · SOFTWARE & ML', 312, 180);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

export function glowTexture(): THREE.CanvasTexture {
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

export default function GlassKnight() {
  const trackRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const actRef = useRef<HTMLParagraphElement>(null);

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
        renderer.localClippingEnabled = true;
        renderer.toneMappingExposure = 1.05;
        const backdrop = new THREE.Color(BACKGROUND);
        scene.background = backdrop.clone();
        const pmrem = new THREE.PMREMGenerator(renderer);
        scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
        pmrem.dispose();

        // The name, as an opaque plane so the glass can refract it.
        const poster = new THREE.Mesh(
          new THREE.PlaneGeometry(17, 8.5),
          new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }),
        );
        poster.position.set(0, 0, -3.4);
        scene.add(poster);
        document.fonts.ready.then(() => {
          if (disposed) return;
          const material = poster.material as THREE.MeshBasicMaterial;
          material.map = nameTexture(getComputedStyle(document.body).fontFamily || 'system-ui, sans-serif');
          material.needsUpdate = true;
        });

        const keyLight = new THREE.PointLight('#8fb8ff', 60, 30);
        keyLight.position.set(-5, 3, 4);
        const warmLight = new THREE.PointLight('#ffb27a', 34, 30);
        warmLight.position.set(5, -1, 5);
        const cursorLight = new THREE.PointLight('#ffffff', 18, 14);
        scene.add(keyLight, warmLight, cursorLight);

        const knight = new THREE.Group();
        knight.scale.setScalar(KNIGHT_SCALE);
        scene.add(knight);

        // Everything above the scan plane is glass; everything below is mesh.
        const above = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
        const below = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0);

        const glass = new THREE.MeshPhysicalMaterial({
          color: '#ffffff',
          roughness: 0.07,
          metalness: 0,
          transmission: 1,
          thickness: 0.42,
          ior: 1.32,
          dispersion: 4,
          attenuationColor: new THREE.Color('#a9ccff'),
          attenuationDistance: 5,
          iridescence: 0.4,
          iridescenceIOR: 1.3,
          clearcoat: 1,
          clearcoatRoughness: 0.08,
          envMapIntensity: 1.9,
          clippingPlanes: [above],
        });
        const wire = new THREE.LineBasicMaterial({
          color: '#74a9ff',
          transparent: true,
          opacity: 0.34,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          clippingPlanes: [below],
        });
        const dots = new THREE.PointsMaterial({
          color: '#d6e6ff',
          size: 0.028,
          transparent: true,
          opacity: 0.9,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          clippingPlanes: [below],
        });

        const glow = new THREE.Mesh(
          new THREE.PlaneGeometry(3.2, 3.2),
          new THREE.MeshBasicMaterial({
            map: glowTexture(),
            transparent: true,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            side: THREE.DoubleSide,
          }),
        );
        glow.rotation.x = -Math.PI / 2;
        scene.add(glow);

        loadKnight().then((model) => {
          if (disposed) return;
          glass.normalMap = model.normalMap;
          glass.normalScale.set(0.6, 0.6);
          glass.needsUpdate = true;
          knight.add(new THREE.Mesh(model.geometry, glass));
          knight.add(new THREE.LineSegments(new THREE.WireframeGeometry(model.geometry), wire));
          knight.add(new THREE.Points(model.geometry, dots));
        });

        let wide = true;
        return {
          resize(c) {
            wide = c.width > 900;
            const aspect = c.width / c.height;
            knight.position.set(wide ? 1.2 + aspect * 0.75 : 0.55, -KNIGHT_HEIGHT / 2 - (wide ? 0.1 : 0.9), 0);
            // Keep both lines of the name inside the frame at any aspect ratio.
            poster.scale.setScalar(Math.min(1.05, 0.47 * aspect));
            poster.position.x = wide ? -0.15 : 0;
            poster.position.y = wide ? 0.55 : 1.75;
          },
          frame(c) {
            const p = c.progress;
            const scan = ramp(p, 0.3, 0.74);
            const out = ramp(p, 0.86, 1);

            knight.rotation.y = -0.9 + p * Math.PI * 2.6 + c.time * 0.1 + c.pointer.x * 0.45;
            knight.rotation.x = c.pointer.y * -0.08;
            knight.position.y = -KNIGHT_HEIGHT / 2 - (wide ? 0.1 : 0.9) + Math.sin(c.time * 0.8) * 0.04;

            // The type steps back as the scan starts, so the mesh reads against it.
            const dim = 1 - 0.8 * ramp(p, 0.26, 0.5);
            (poster.material as THREE.MeshBasicMaterial).color.setScalar(dim);
            (scene.background as THREE.Color).copy(backdrop).multiplyScalar(dim);

            const cut = knight.position.y - 0.05 + scan * (KNIGHT_HEIGHT + 0.12);
            above.constant = -cut;
            below.constant = cut;
            glow.position.set(knight.position.x, cut, 0);
            const glowMaterial = glow.material as THREE.MeshBasicMaterial;
            glowMaterial.opacity = Math.sin(Math.PI * scan) * 0.7;
            glow.scale.setScalar(0.75 + 0.35 * Math.sin(Math.PI * scan));
            wire.opacity = 0.34 + out * 0.3;

            const dolly = ramp(p, 0, 0.4);
            camera.position.set(c.pointer.x * 0.5, 0.15 + c.pointer.y * 0.3 + dolly * 0.2, 9.6 - dolly * 0.9);
            camera.lookAt(wide ? 0.25 * dolly : 0, 0, 0);
            cursorLight.position.set(c.pointer.x * 6, c.pointer.y * 3.2, 4.2);

            if (actRef.current) {
              const text =
                p < 0.3
                  ? '01 — Polished on the surface'
                  : p < 0.74
                    ? '02 — Scroll to see what it is made of'
                    : '03 — 6,432 vertices, drawn live';
              if (actRef.current.textContent !== text) actRef.current.textContent = text;
            }
          },
        };
      },
      { fov: 30 },
    );
    return () => {
      disposed = true;
      stop();
    };
  }, []);

  return (
    <section ref={trackRef} className="relative" style={{ height: '320svh' }}>
      <div ref={stageRef} className="sticky top-14 h-[calc(100svh-56px)] min-h-[520px] overflow-hidden">
        <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
        <LabCopy hideName />
        <p
          ref={actRef}
          className="pointer-events-none absolute bottom-6 right-6 font-mono text-[11px] uppercase tracking-[0.2em] lg:right-10"
          style={{ color: 'rgba(255,255,255,0.55)' }}
        />
      </div>
    </section>
  );
}
