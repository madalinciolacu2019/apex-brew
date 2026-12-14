'use client';

import React, { Suspense, useEffect, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import type * as THREE from 'three';
import { Gauge, RotateCcw, Sliders, Zap } from 'lucide-react';

type DriveMode = 'QUALIFYING' | 'RACE_PACE' | 'ENDURANCE' | 'WET_GRIP';

const MODE_CONFIG: Record<
  DriveMode,
  { label: string; maxRpm: number; boostPct: number; accent: string; brewPairing: string }
> = {
  QUALIFYING: {
    label: 'QUALIFYING ATTACK',
    maxRpm: 12100,
    boostPct: 100,
    accent: '#E10600',
    brewPairing: '9.2-Bar Double Ristretto',
  },
  RACE_PACE: {
    label: 'BALANCED RACE PACE',
    maxRpm: 11400,
    boostPct: 78,
    accent: '#22c55e',
    brewPairing: 'Pit-Wall Precision Cortado',
  },
  ENDURANCE: {
    label: 'HARVEST & ENDURANCE',
    maxRpm: 10600,
    boostPct: 54,
    accent: '#38bdf8',
    brewPairing: 'Single-Origin V60 Pour-Over',
  },
  WET_GRIP: {
    label: 'WET TRACK TRACTION',
    maxRpm: 10100,
    boostPct: 42,
    accent: '#f59e0b',
    brewPairing: 'Citrus Cold Brew Tonic',
  },
};

interface WheelMeshProps {
  steerAngleDeg: number;
  gear: number;
  rpmRatio: number;
  aeroOpen: boolean;
  pitLimiter: boolean;
  modeColor: string;
}

function SteeringWheelAssembly({
  steerAngleDeg,
  gear,
  rpmRatio,
  aeroOpen,
  pitLimiter,
  modeColor,
}: WheelMeshProps) {
  const groupRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (!groupRef.current) return;
    const targetZ = (-steerAngleDeg * Math.PI) / 180;
    const idleTiltX = Math.sin(state.clock.elapsedTime * 1.1) * 0.06;
    const idleTiltY = Math.cos(state.clock.elapsedTime * 0.8) * 0.14;

    groupRef.current.rotation.z += (targetZ - groupRef.current.rotation.z) * 0.12;
    groupRef.current.rotation.x += (idleTiltX - groupRef.current.rotation.x) * 0.08;
    groupRef.current.rotation.y += (idleTiltY - groupRef.current.rotation.y) * 0.08;
  });

  const ledCount = 10;
  const activeLeds = Math.round(rpmRatio * ledCount);

  return (
    <group ref={groupRef} scale={1.15}>
      {/* Central Carbon Chassis Plate */}
      <mesh position={[0, 0, 0]}>
        <boxGeometry args={[2.35, 1.35, 0.18]} />
        <meshStandardMaterial color="#15151d" metalness={0.65} roughness={0.32} />
      </mesh>

      {/* Top LED Shift Bar Housing */}
      <mesh position={[0, 0.74, 0.04]}>
        <boxGeometry args={[1.95, 0.18, 0.16]} />
        <meshStandardMaterial color="#0b0b10" metalness={0.8} roughness={0.25} />
      </mesh>

      {/* 10 Dynamic Shift LEDs */}
      {Array.from({ length: ledCount }).map((_, idx) => {
        const x = -0.76 + idx * (1.52 / (ledCount - 1));
        const isLit = pitLimiter ? idx % 2 === 0 : idx < activeLeds;
        const ledColor = pitLimiter
          ? '#f59e0b'
          : idx < 4
          ? '#22c55e'
          : idx < 7
          ? '#E10600'
          : '#a855f7';

        return (
          <mesh key={idx} position={[x, 0.74, 0.14]}>
            <sphereGeometry args={[0.045, 16, 16]} />
            <meshStandardMaterial
              color={isLit ? ledColor : '#23232f'}
              emissive={isLit ? ledColor : '#000000'}
              emissiveIntensity={isLit ? 1.8 : 0}
            />
          </mesh>
        );
      })}

      {/* Central Telemetry OLED Display Bezel */}
      <mesh position={[0, 0.22, 0.11]}>
        <boxGeometry args={[1.25, 0.62, 0.05]} />
        <meshStandardMaterial color="#050509" metalness={0.9} roughness={0.15} />
      </mesh>

      {/* Active Mode Accent Bar on OLED Screen */}
      <mesh position={[0, 0.42, 0.145]}>
        <boxGeometry args={[1.1, 0.06, 0.02]} />
        <meshStandardMaterial
          color={modeColor}
          emissive={modeColor}
          emissiveIntensity={1.3}
        />
      </mesh>

      {/* Gear Indicator Bar Blocks on OLED */}
      {Array.from({ length: 8 }).map((_, gIdx) => {
        const active = gIdx + 1 <= gear;
        return (
          <mesh key={gIdx} position={[-0.45 + gIdx * 0.13, 0.12, 0.145]}>
            <boxGeometry args={[0.09, 0.22, 0.02]} />
            <meshStandardMaterial
              color={active ? '#ffffff' : '#1f1f2b'}
              emissive={active ? modeColor : '#000000'}
              emissiveIntensity={active ? 0.8 : 0}
            />
          </mesh>
        );
      })}

      {/* Left & Right Ergonomic Sculpted Grips */}
      <mesh position={[-1.34, 0.02, 0.04]} rotation={[0, 0, 0.06]}>
        <cylinderGeometry args={[0.16, 0.18, 1.65, 24]} />
        <meshStandardMaterial color="#1f1f28" roughness={0.75} metalness={0.15} />
      </mesh>
      <mesh position={[1.34, 0.02, 0.04]} rotation={[0, 0, -0.06]}>
        <cylinderGeometry args={[0.16, 0.18, 1.65, 24]} />
        <meshStandardMaterial color="#1f1f28" roughness={0.75} metalness={0.15} />
      </mesh>

      {/* Grip Bridge Arms */}
      <mesh position={[-1.05, 0.56, 0]}>
        <boxGeometry args={[0.6, 0.22, 0.16]} />
        <meshStandardMaterial color="#181820" metalness={0.6} roughness={0.35} />
      </mesh>
      <mesh position={[1.05, 0.56, 0]}>
        <boxGeometry args={[0.6, 0.22, 0.16]} />
        <meshStandardMaterial color="#181820" metalness={0.6} roughness={0.35} />
      </mesh>
      <mesh position={[-1.05, -0.52, 0]}>
        <boxGeometry args={[0.6, 0.22, 0.16]} />
        <meshStandardMaterial color="#181820" metalness={0.6} roughness={0.35} />
      </mesh>
      <mesh position={[1.05, -0.52, 0]}>
        <boxGeometry args={[0.6, 0.22, 0.16]} />
        <meshStandardMaterial color="#181820" metalness={0.6} roughness={0.35} />
      </mesh>

      {/* Rear Carbon Shift Paddles */}
      <mesh position={[-0.95, 0.18, -0.18]} rotation={[0, 0.15, 0]}>
        <boxGeometry args={[0.42, 0.55, 0.05]} />
        <meshStandardMaterial color="#2a2a36" metalness={0.85} roughness={0.2} />
      </mesh>
      <mesh position={[0.95, 0.18, -0.18]} rotation={[0, -0.15, 0]}>
        <boxGeometry args={[0.42, 0.55, 0.05]} />
        <meshStandardMaterial color="#2a2a36" metalness={0.85} roughness={0.2} />
      </mesh>

      {/* Rotary Strategy Dials (Original APEX Layout) */}
      <mesh position={[-0.52, -0.34, 0.12]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.16, 0.16, 0.1, 24]} />
        <meshStandardMaterial color="#E10600" metalness={0.5} roughness={0.3} />
      </mesh>
      <mesh position={[0, -0.38, 0.12]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.18, 0.18, 0.11, 24]} />
        <meshStandardMaterial color={modeColor} metalness={0.55} roughness={0.25} />
      </mesh>
      <mesh position={[0.52, -0.34, 0.12]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.16, 0.16, 0.1, 24]} />
        <meshStandardMaterial color="#38bdf8" metalness={0.5} roughness={0.3} />
      </mesh>

      {/* Thumb Action Buttons (Aero Flap / Pit Limiter / Radio / Boost) */}
      {[
        { pos: [-0.88, 0.44, 0.12] as [number, number, number], color: aeroOpen ? '#22c55e' : '#3f3f46', lit: aeroOpen },
        { pos: [0.88, 0.44, 0.12] as [number, number, number], color: pitLimiter ? '#f59e0b' : '#E10600', lit: pitLimiter },
        { pos: [-0.88, -0.22, 0.12] as [number, number, number], color: '#38bdf8', lit: false },
        { pos: [0.88, -0.22, 0.12] as [number, number, number], color: '#facc15', lit: false },
      ].map((btn, i) => (
        <mesh key={i} position={btn.pos} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.085, 0.085, 0.08, 20]} />
          <meshStandardMaterial
            color={btn.color}
            emissive={btn.lit ? btn.color : '#000000'}
            emissiveIntensity={btn.lit ? 1.5 : 0}
          />
        </mesh>
      ))}

      {/* Quick-Release Steering Column Hub */}
      <mesh position={[0, 0, -0.24]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.32, 0.36, 0.32, 28]} />
        <meshStandardMaterial color="#272733" metalness={0.85} roughness={0.25} />
      </mesh>
    </group>
  );
}

export default function ApexSteeringWheel3D() {
  const [webglSupported, setWebglSupported] = useState(true);
  const [driveMode, setDriveMode] = useState<DriveMode>('QUALIFYING');
  const [gear, setGear] = useState<number>(6);
  const [steerAngleDeg, setSteerAngleDeg] = useState<number>(0);
  const [aeroOpen, setAeroOpen] = useState<boolean>(false);
  const [pitLimiter, setPitLimiter] = useState<boolean>(false);

  useEffect(() => {
    try {
      const canvas = document.createElement('canvas');
      const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
      if (!gl) setWebglSupported(false);
    } catch {
      setWebglSupported(false);
    }
  }, []);

  const cfg = MODE_CONFIG[driveMode];
  const baseSpeed = pitLimiter ? 80 : Math.round(gear * 38 + (aeroOpen ? 16 : 0) * (cfg.boostPct / 100));
  const currentRpm = pitLimiter
    ? 4800
    : Math.min(cfg.maxRpm, Math.round(5200 + gear * 820 + (aeroOpen ? 450 : 0)));
  const rpmRatio = Math.min(1, currentRpm / cfg.maxRpm);

  return (
    <div className="rounded-3xl bg-zinc-900/85 border border-white/10 p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
      {/* 3D Interactive Viewport */}
      <div className="lg:col-span-7 space-y-3">
        <div className="relative h-[340px] sm:h-[400px] rounded-2xl bg-gradient-to-b from-[#0b0b13] to-[#050508] border border-white/10 overflow-hidden">
          {/* Live Telemetry HUD Overlay */}
          <div className="absolute top-3 left-3 right-3 z-10 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
            <span className="px-2.5 py-1 rounded-lg bg-black/80 border border-white/10 font-mono text-[10px] uppercase text-racing-red font-bold">
              APEX CARBON YOKE • ORIGINAL 3D TELEMETRY MODEL
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-black/80 border border-white/10 font-mono text-[11px] text-white">
              GEAR <strong className="text-racing-red">N{gear}</strong> • {baseSpeed} KM/H • {currentRpm} RPM
            </span>
          </div>

          {webglSupported ? (
            <Canvas camera={{ position: [0, 0.1, 3.6], fov: 42 }}>
              <ambientLight intensity={0.75} />
              <directionalLight position={[4, 5, 6]} intensity={1.6} />
              <pointLight position={[-3, -2, 3]} intensity={0.8} color={cfg.accent} />
              <Suspense fallback={null}>
                <SteeringWheelAssembly
                  steerAngleDeg={steerAngleDeg}
                  gear={gear}
                  rpmRatio={rpmRatio}
                  aeroOpen={aeroOpen}
                  pitLimiter={pitLimiter}
                  modeColor={cfg.accent}
                />
              </Suspense>
            </Canvas>
          ) : (
            <div className="h-full flex flex-col items-center justify-center p-6 text-center space-y-2">
              <Gauge className="text-racing-red" size={40} />
              <p className="font-orbitron text-sm font-bold uppercase">
                APEX Interactive Telemetry Yoke
              </p>
              <p className="text-xs text-white/60">
                Steer Angle: {steerAngleDeg}° • Gear {gear} • {baseSpeed} km/h
              </p>
            </div>
          )}

          <div className="absolute bottom-3 left-3 right-3 z-10 flex items-center justify-between text-[10px] font-mono text-white/55 pointer-events-none">
            <span>STEER ANGLE: {steerAngleDeg > 0 ? `+${steerAngleDeg}` : steerAngleDeg}°</span>
            <span>BREW PAIRING: {cfg.brewPairing.toUpperCase()}</span>
          </div>
        </div>

        {/* Steering Angle Slider */}
        <div className="flex items-center gap-3 px-1">
          <label htmlFor="wheel-angle" className="font-mono text-xs text-white/65 shrink-0">
            Steer Rotation
          </label>
          <input
            id="wheel-angle"
            type="range"
            min={-135}
            max={135}
            value={steerAngleDeg}
            onChange={(e) => setSteerAngleDeg(Number(e.target.value))}
            className="flex-1 accent-[#E10600] cursor-pointer"
          />
          <button
            type="button"
            onClick={() => setSteerAngleDeg(0)}
            aria-label="Center steering wheel"
            className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] font-mono text-white/75 inline-flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw size={11} />
            Center
          </button>
        </div>
      </div>

      {/* Right Column: Interactive Steering Controls */}
      <div className="lg:col-span-5 space-y-5">
        <div>
          <div className="inline-flex items-center gap-1.5 font-mono text-xs uppercase text-racing-red">
            <Sliders size={14} />
            <span>INTERACTIVE 3D COCKPIT CONTROLS</span>
          </div>
          <h3 className="font-orbitron text-2xl font-black uppercase mt-1">
            APEX Telemetry Steering Wheel
          </h3>
          <p className="text-xs text-white/65 mt-1.5 leading-relaxed">
            Test our simulator rig&apos;s rotary harvest maps, paddle shifters, active aero flap, and pit-lane speed limiter in real time.
          </p>
        </div>

        {/* Rotary Strategy Mode */}
        <div className="space-y-2">
          <span className="block font-orbitron text-[11px] font-bold uppercase text-white/75">
            Rotary Engine &amp; Hybrid Harvest Map
          </span>
          <div className="grid grid-cols-2 gap-2">
            {(Object.keys(MODE_CONFIG) as DriveMode[]).map((mKey) => {
              const m = MODE_CONFIG[mKey];
              const active = driveMode === mKey;
              return (
                <button
                  key={mKey}
                  type="button"
                  onClick={() => setDriveMode(mKey)}
                  className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                    active
                      ? 'bg-racing-red/15 border-racing-red text-white'
                      : 'bg-black/50 border-white/10 text-white/65 hover:text-white'
                  }`}
                >
                  <div className="font-orbitron text-[11px] font-bold uppercase">{m.label}</div>
                  <div className="font-mono text-[10px] text-white/50 mt-0.5">
                    Boost {m.boostPct}% • {m.maxRpm} RPM
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Paddle Shifters */}
        <div className="p-4 rounded-2xl bg-black/50 border border-white/10 flex items-center justify-between gap-3">
          <button
            type="button"
            disabled={gear <= 1}
            onClick={() => setGear((g) => Math.max(1, g - 1))}
            className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 disabled:opacity-35 font-orbitron text-xs font-bold uppercase cursor-pointer"
          >
            − Downshift
          </button>
          <div className="text-center">
            <div className="font-mono text-[10px] text-white/45">GEARBOX</div>
            <div className="font-orbitron text-2xl font-black text-racing-red">GEAR {gear}</div>
          </div>
          <button
            type="button"
            disabled={gear >= 8}
            onClick={() => setGear((g) => Math.min(8, g + 1))}
            className="px-4 py-2.5 rounded-xl bg-racing-red hover:bg-red-700 disabled:opacity-35 font-orbitron text-xs font-bold uppercase cursor-pointer"
          >
            Upshift +
          </button>
        </div>

        {/* Thumb Switches: Active Aero & Pit Limiter */}
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            aria-pressed={aeroOpen}
            onClick={() => {
              setAeroOpen((v) => !v);
              if (!aeroOpen) setPitLimiter(false);
            }}
            className={`p-3.5 rounded-2xl border font-orbitron text-xs font-bold uppercase flex items-center justify-center gap-2 cursor-pointer transition-colors ${
              aeroOpen
                ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                : 'bg-black/45 border-white/10 text-white/70 hover:text-white'
            }`}
          >
            <Zap size={14} />
            <span>Aero Flap: {aeroOpen ? 'OPEN' : 'CLOSED'}</span>
          </button>

          <button
            type="button"
            aria-pressed={pitLimiter}
            onClick={() => {
              setPitLimiter((v) => !v);
              if (!pitLimiter) setAeroOpen(false);
            }}
            className={`p-3.5 rounded-2xl border font-orbitron text-xs font-bold uppercase flex items-center justify-center gap-2 cursor-pointer transition-colors ${
              pitLimiter
                ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                : 'bg-black/45 border-white/10 text-white/70 hover:text-white'
            }`}
          >
            <Gauge size={14} />
            <span>Pit Limiter: {pitLimiter ? '80 KM/H' : 'OFF'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
