'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

export interface BrandConceptSpec {
  id: 'silver-teal' | 'crimson-carbon' | 'navy-crimson-gold';
  code: string;
  title: string;
  inspirationTitle: string;
  inspirationNote: string;
  subtitle: string;
  bodyColor: string;
  secondaryCarbon: string;
  accentPrimary: string;
  accentSecondary: string;
  tireRingColor: string;
  studioGlowColor: string;
  metalness: number;
  roughness: number;
  clearcoat: number;
  aeroNote: string;
  renderImageUrl?: string;
}

function createCarbonTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#0d0e14';
    ctx.fillRect(0, 0, 64, 64);
    ctx.fillStyle = '#171923';
    for (let y = 0; y < 64; y += 8) {
      for (let x = 0; x < 64; x += 8) {
        if ((x / 8 + y / 8) % 2 === 0) {
          ctx.fillRect(x, y, 4, 8);
        } else {
          ctx.fillRect(x, y, 8, 4);
        }
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 16);
  return tex;
}

export default function F1BrandConceptStage({
  spec,
  interactive = true,
}: {
  spec: BrandConceptSpec;
  interactive?: boolean;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || 640;
    const height = container.clientHeight || 360;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#06070c');
    scene.fog = new THREE.Fog('#06070c', 8, 19);

    const camera = new THREE.PerspectiveCamera(32, width / height, 0.1, 50);
    // Dramatic low front three-quarter automotive studio angle (car on left-center, brand lockup right)
    camera.position.set(4.15, 1.48, 5.25);
    camera.lookAt(0.35, 0.42, 0.1);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    } catch {
      return;
    }

    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.28;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const carbonTex = createCarbonTexture();

    const carbonMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(spec.secondaryCarbon),
      map: carbonTex,
      roughness: 0.48,
      metalness: 0.35,
    });

    const bodyMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(spec.bodyColor),
      metalness: spec.metalness,
      roughness: spec.roughness,
      clearcoat: spec.clearcoat,
      clearcoatRoughness: spec.roughness * 0.5,
    });

    const accentMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(spec.accentPrimary),
      emissive: new THREE.Color(spec.accentPrimary),
      emissiveIntensity: 0.28,
      metalness: 0.4,
      roughness: 0.25,
      clearcoat: 0.85,
    });

    const accentSecondaryMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(spec.accentSecondary),
      emissive: new THREE.Color(spec.accentSecondary),
      emissiveIntensity: 0.2,
      metalness: 0.65,
      roughness: 0.25,
    });

    const tireMat = new THREE.MeshStandardMaterial({
      color: 0x0b0b0e,
      roughness: 0.82,
      metalness: 0.08,
    });

    const wheelRimMat = new THREE.MeshStandardMaterial({
      color: 0x1a1c24,
      roughness: 0.32,
      metalness: 0.85,
    });

    const car = new THREE.Group();
    car.position.set(-0.35, 0, 0.2);

    // 1. Ground-Effect Carbon Floor & Venturi Edge Winglet Strakes
    const floor = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.05, 4.45), carbonMat);
    floor.position.set(0, 0.1, -0.05);
    floor.castShadow = true;
    floor.receiveShadow = true;
    car.add(floor);

    for (const side of [-1, 1]) {
      const edgeLip = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.035, 3.1), accentMat);
      edgeLip.position.set(side * 0.89, 0.12, -0.15);
      car.add(edgeLip);
    }

    // 2. Sculpted Monocoque Chassis & Nosecone (sloped taper toward nose)
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.42, 2.35), bodyMat);
    chassis.position.set(0, 0.38, 0.35);
    chassis.castShadow = true;
    car.add(chassis);

    const noseGeo = new THREE.CylinderGeometry(0.11, 0.26, 2.1, 16);
    noseGeo.rotateX(Math.PI / 2);
    const nose = new THREE.Mesh(noseGeo, bodyMat);
    nose.scale.set(1.05, 0.62, 1);
    nose.position.set(0, 0.31, 2.15);
    nose.rotation.x = 0.08;
    nose.castShadow = true;
    car.add(nose);

    const noseStripe = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.025, 1.75), accentSecondaryMat);
    noseStripe.position.set(0, 0.41, 2.1);
    noseStripe.rotation.x = 0.08;
    car.add(noseStripe);

    // 3. Multi-Element Front Wing + Curved Endplates
    const mainPlane = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.035, 0.44), carbonMat);
    mainPlane.position.set(0, 0.15, 3.02);
    mainPlane.castShadow = true;
    car.add(mainPlane);

    const flap1 = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.028, 0.22), bodyMat);
    flap1.position.set(0, 0.21, 2.86);
    flap1.rotation.x = 0.22;
    car.add(flap1);

    const flapAccent = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.024, 0.12), accentMat);
    flapAccent.position.set(0, 0.26, 2.74);
    flapAccent.rotation.x = 0.3;
    car.add(flapAccent);

    for (const side of [-1, 1]) {
      const endplate = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.34, 0.56), bodyMat);
      endplate.position.set(side * 1.01, 0.28, 2.95);
      endplate.rotation.z = side * -0.14;
      car.add(endplate);

      const endplateTrim = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.04, 0.54), accentMat);
      endplateTrim.position.set(side * 1.01, 0.42, 2.95);
      endplateTrim.rotation.z = side * -0.14;
      car.add(endplateTrim);
    }

    // 4. Tightly Packaged Undercut Sidepods + Engine Cover Shark Fin & Airbox
    for (const side of [-1, 1]) {
      const sidepod = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.36, 2.05), bodyMat);
      sidepod.position.set(side * 0.54, 0.39, -0.05);
      sidepod.rotation.y = side * -0.12;
      sidepod.castShadow = true;
      car.add(sidepod);

      const intake = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 0.14), carbonMat);
      intake.position.set(side * 0.57, 0.45, 0.96);
      car.add(intake);

      const podAccent = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.045, 1.92), accentMat);
      podAccent.position.set(side * 0.81, 0.45, -0.05);
      podAccent.rotation.y = side * -0.12;
      car.add(podAccent);
    }

    const engineCover = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.52, 2.2), bodyMat);
    engineCover.position.set(0, 0.62, -0.58);
    engineCover.rotation.x = -0.11;
    engineCover.castShadow = true;
    car.add(engineCover);

    const rollHoop = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.28, 0.38), accentSecondaryMat);
    rollHoop.position.set(0, 0.94, 0.24);
    car.add(rollHoop);

    const sharkFin = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.34, 1.55), bodyMat);
    sharkFin.position.set(0, 0.92, -0.82);
    car.add(sharkFin);

    // 5. Titanium Halo Cockpit Safety Structure
    const haloRingGeo = new THREE.TorusGeometry(0.28, 0.035, 12, 28, Math.PI * 1.18);
    haloRingGeo.rotateX(Math.PI / 2);
    haloRingGeo.rotateZ(-Math.PI * 0.09);
    const haloRing = new THREE.Mesh(haloRingGeo, carbonMat);
    haloRing.position.set(0, 0.72, 0.78);
    car.add(haloRing);

    const haloPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.03, 0.28, 10), accentMat);
    haloPillar.position.set(0, 0.61, 1.03);
    haloPillar.rotation.x = -0.45;
    car.add(haloPillar);

    // 6. Double-Wishbone Suspension Arms + Brake Ducts + Wide Slick Racing Tires
    const wheels = [
      { x: -0.9, z: 2.02, w: 0.34, r: 0.36 },
      { x: 0.9, z: 2.02, w: 0.34, r: 0.36 },
      { x: -0.92, z: -1.68, w: 0.42, r: 0.37 },
      { x: 0.92, z: -1.68, w: 0.42, r: 0.37 },
    ];

    for (const wh of wheels) {
      const side = Math.sign(wh.x);
      const wheelGroup = new THREE.Group();
      wheelGroup.position.set(wh.x, wh.r, wh.z);

      const tireGeo = new THREE.CylinderGeometry(wh.r, wh.r, wh.w, 36);
      tireGeo.rotateZ(Math.PI / 2);
      const tire = new THREE.Mesh(tireGeo, tireMat);
      tire.castShadow = true;
      wheelGroup.add(tire);

      const rimGeo = new THREE.CylinderGeometry(0.21, 0.21, wh.w + 0.015, 24);
      rimGeo.rotateZ(Math.PI / 2);
      const rim = new THREE.Mesh(rimGeo, wheelRimMat);
      wheelGroup.add(rim);

      const ringGeo = new THREE.TorusGeometry(0.28, 0.014, 10, 32);
      ringGeo.rotateY(Math.PI / 2);
      const sideWallRing = new THREE.Mesh(
        ringGeo,
        new THREE.MeshBasicMaterial({ color: spec.tireRingColor })
      );
      sideWallRing.position.x = side * (wh.w / 2 + 0.005);
      wheelGroup.add(sideWallRing);

      // Carbon Aero Wheel Fairing Deflector on Front Tires
      if (wh.z > 0) {
        const deflector = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.48, 0.28), carbonMat);
        deflector.position.set(side * -0.21, 0.08, 0.08);
        wheelGroup.add(deflector);
      }

      // Upper & Lower Wishbones
      for (const yOff of [-0.08, 0.09]) {
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.025, 0.07), carbonMat);
        arm.position.set(side * 0.52, wh.r + yOff, wh.z);
        arm.rotation.z = side * (yOff > 0 ? -0.14 : 0.06);
        car.add(arm);
      }

      car.add(wheelGroup);
    }

    // 7. High-Downforce DRS Rear Wing + Twin Endplates + Rain Light
    for (const side of [-1, 1]) {
      const rwPlate = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.68, 0.5), bodyMat);
      rwPlate.position.set(side * 0.56, 0.8, -2.05);
      car.add(rwPlate);
    }

    const rwMain = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.045, 0.34), carbonMat);
    rwMain.position.set(0, 0.96, -2.06);
    rwMain.rotation.x = 0.14;
    car.add(rwMain);

    const rwDrs = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.04, 0.22), accentMat);
    rwDrs.position.set(0, 1.12, -2.18);
    rwDrs.rotation.x = 0.38;
    car.add(rwDrs);

    const rainLight = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.14, 0.06),
      new THREE.MeshBasicMaterial({ color: '#E10600' })
    );
    rainLight.position.set(0, 0.34, -2.28);
    car.add(rainLight);

    scene.add(car);

    // 8. Architectural Dark Reflective Showroom Floor & Studio Overhead Strip Lighting
    const studioFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(36, 36),
      new THREE.MeshStandardMaterial({
        color: 0x090a10,
        roughness: 0.18,
        metalness: 0.72,
      })
    );
    studioFloor.rotation.x = -Math.PI / 2;
    studioFloor.receiveShadow = true;
    scene.add(studioFloor);

    // Overhead Light Bar Geometry for Automotive Reflections
    const lightBar = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 0.04, 5.5),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    lightBar.position.set(0.3, 3.6, 0.3);
    scene.add(lightBar);

    // Studio Lighting Rig
    scene.add(new THREE.AmbientLight(0xdbe2f0, 0.9));

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.8);
    keyLight.position.set(4.5, 6.2, 4.2);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    scene.add(keyLight);

    const rimLight = new THREE.SpotLight(new THREE.Color(spec.studioGlowColor), 18, 18, 0.65, 0.5);
    rimLight.position.set(-4.5, 3.4, -3.5);
    scene.add(rimLight);

    const fillLight = new THREE.PointLight(new THREE.Color(spec.accentPrimary), 8, 12);
    fillLight.position.set(2.4, 1.3, 3.2);
    scene.add(fillLight);

    let rafId = 0;
    let targetYaw = 0;
    let currentYaw = 0;

    const handlePointerMove = (e: PointerEvent) => {
      if (!interactive) return;
      const rect = container.getBoundingClientRect();
      const normX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      targetYaw = normX * 0.22;
    };

    const handlePointerLeave = () => {
      targetYaw = 0;
    };

    container.addEventListener('pointermove', handlePointerMove);
    container.addEventListener('pointerleave', handlePointerLeave);

    const animate = (time: number) => {
      rafId = window.requestAnimationFrame(animate);
      currentYaw += (targetYaw - currentYaw) * 0.06;
      const subtleIdle = interactive ? Math.sin(time * 0.00055) * 0.035 : 0;
      car.rotation.y = currentYaw + subtleIdle;
      renderer.render(scene, camera);
    };
    rafId = window.requestAnimationFrame(animate);

    const handleResize = () => {
      const nextW = container.clientWidth || 640;
      const nextH = container.clientHeight || 360;
      camera.aspect = nextW / nextH;
      camera.updateProjectionMatrix();
      renderer.setSize(nextW, nextH);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      container.removeEventListener('pointermove', handlePointerMove);
      container.removeEventListener('pointerleave', handlePointerLeave);
      carbonTex.dispose();
      renderer.dispose();
    };
  }, [spec, interactive]);

  return (
    <div className="relative w-full aspect-[16/9] rounded-2xl overflow-hidden bg-[#06070c] border border-white/10">
      <div
        ref={containerRef}
        className="absolute inset-0 w-full h-full"
        aria-label={`Coffee x F1 3D Studio Render — ${spec.title}`}
      />

      {/* Studio Backdrop Radial Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background: `radial-gradient(circle at 78% 28%, ${spec.studioGlowColor}26, transparent 52%)`,
        }}
      />

      {/* Elegant "COFFEE × F1" Brand Identity Lockup Alongside Car */}
      <div className="pointer-events-none absolute top-5 right-5 sm:top-7 sm:right-8 text-right max-w-[46%] select-none">
        <div
          className="font-mono text-[9px] sm:text-[10px] tracking-[0.26em] uppercase mb-1"
          style={{ color: spec.accentSecondary }}
        >
          {spec.code} • STUDIO CONCEPT
        </div>
        <div className="font-orbitron font-black tracking-tight leading-none text-2xl sm:text-3xl lg:text-4xl text-white drop-shadow-[0_6px_24px_rgba(0,0,0,0.85)]">
          COFFEE{' '}
          <span style={{ color: spec.accentPrimary }} className="italic">
            ×
          </span>{' '}
          F1
        </div>
        <div
          className="h-[2px] w-24 sm:w-32 ml-auto mt-2.5 rounded-full"
          style={{
            background: `linear-gradient(to left, ${spec.accentPrimary}, ${spec.accentSecondary}, transparent)`,
          }}
        />
        <div className="font-orbitron text-[9px] sm:text-[10px] font-bold uppercase tracking-[0.22em] text-white/75 mt-2">
          {spec.subtitle}
        </div>
      </div>

      {/* Bottom Corner Aero Spec Strip */}
      <div className="pointer-events-none absolute bottom-3 left-4 right-4 flex items-center justify-between gap-2 text-[10px] font-mono text-white/45">
        <span>FRONT 3/4 STUDIO VIEW • MOVE CURSOR TO ORBIT</span>
        <span className="hidden sm:inline">{spec.aeroNote}</span>
      </div>
    </div>
  );
}
