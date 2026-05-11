'use client';

import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */

export type AnimationState = 'idle' | 'thinking' | 'talking' | 'happy' | 'serious';

export interface BeeAvatarProps {
  animationState?: AnimationState;
  mouthOpen?: number; // 0 – 1
  mousePosition?: { x: number; y: number }; // normalized -1 to 1
}

/* ------------------------------------------------------------------ */
/*  Color palette                                                      */
/* ------------------------------------------------------------------ */

const COLORS = {
  bodyYellow: '#FFB800',
  bodyYellowLight: '#FFD54F',
  stripes: '#1a1a2e',
  stripesDark: '#2d2d44',
  eyeWhite: '#FFFFFF',
  pupil: '#1a1a2e',
  glassesFrame: '#333333',
  wingColor: '#b4c8ff',
  antennae: '#4a3728',
  mouth: '#1a1a2e',
  stinger: '#2d2d44',
  legColor: '#2d2d44',
};

/* ------------------------------------------------------------------ */
/*  Helper: lerp                                                       */
/* ------------------------------------------------------------------ */

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/* ------------------------------------------------------------------ */
/*  Animation params per state                                         */
/* ------------------------------------------------------------------ */

interface AnimParams {
  floatAmp: number;
  floatSpeed: number;
  swayAmp: number;
  swaySpeed: number;
  flutterSpeed: number;
  flutterAmp: number;
  yBase: number;
  rotSpeed: number;
  headTiltZ: number;
  headTiltX: number;
  bodyBobMult: number;
}

function getAnimParams(state: AnimationState): AnimParams {
  switch (state) {
    case 'idle':
      return {
        floatAmp: 0.1, floatSpeed: 2.1, swayAmp: 0.03, swaySpeed: 1.5,
        flutterSpeed: 8, flutterAmp: 0.2, yBase: 0, rotSpeed: 0.3,
        headTiltZ: 0, headTiltX: 0, bodyBobMult: 1,
      };
    case 'thinking':
      return {
        floatAmp: 0.08, floatSpeed: 2.8, swayAmp: 0.02, swaySpeed: 2,
        flutterSpeed: 4, flutterAmp: 0.1, yBase: 0, rotSpeed: 0.2,
        headTiltZ: 0.2, headTiltX: -0.1, bodyBobMult: 1.5,
      };
    case 'talking':
      return {
        floatAmp: 0.06, floatSpeed: 2.5, swayAmp: 0.06, swaySpeed: 2,
        flutterSpeed: 12, flutterAmp: 0.25, yBase: 0, rotSpeed: 0.5,
        headTiltZ: 0, headTiltX: 0, bodyBobMult: 1.2,
      };
    case 'happy':
      return {
        floatAmp: 0.2, floatSpeed: 3.5, swayAmp: 0.08, swaySpeed: 3,
        flutterSpeed: 16, flutterAmp: 0.35, yBase: 0.15, rotSpeed: 1.2,
        headTiltZ: 0, headTiltX: 0, bodyBobMult: 2,
      };
    case 'serious':
      return {
        floatAmp: 0.03, floatSpeed: 1.5, swayAmp: 0.01, swaySpeed: 0.8,
        flutterSpeed: 2, flutterAmp: 0.05, yBase: -0.15, rotSpeed: 0.1,
        headTiltZ: 0, headTiltX: 0.12, bodyBobMult: 0.5,
      };
    default:
      return {
        floatAmp: 0.1, floatSpeed: 2.1, swayAmp: 0.03, swaySpeed: 1.5,
        flutterSpeed: 8, flutterAmp: 0.2, yBase: 0, rotSpeed: 0.3,
        headTiltZ: 0, headTiltX: 0, bodyBobMult: 1,
      };
  }
}

/* ------------------------------------------------------------------ */
/*  Sub-components                                                     */
/* ------------------------------------------------------------------ */

/** Abdomen with 3 black stripes and stinger */
function Abdomen() {
  return (
    <group position={[0, -0.35, 0]}>
      {/* Main abdomen sphere */}
      <mesh>
        <sphereGeometry args={[0.4, 32, 32]} />
        <meshStandardMaterial color={COLORS.bodyYellow} roughness={0.4} metalness={0.05} />
      </mesh>

      {/* Stripe rings – positioned along the abdomen */}
      {[0.08, -0.08, -0.24].map((y, i) => (
        <mesh key={i} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.39, 0.04, 8, 32]} />
          <meshStandardMaterial color={COLORS.stripes} roughness={0.5} />
        </mesh>
      ))}

      {/* Stinger */}
      <mesh position={[0, -0.45, 0]} rotation={[0, 0, Math.PI]}>
        <coneGeometry args={[0.06, 0.18, 8]} />
        <meshStandardMaterial color={COLORS.stinger} roughness={0.3} metalness={0.2} />
      </mesh>
    </group>
  );
}

/** Thorax – the middle body segment */
function Thorax() {
  return (
    <mesh position={[0, 0.18, 0]}>
      <sphereGeometry args={[0.28, 32, 32]} />
      <meshStandardMaterial color={COLORS.bodyYellowLight} roughness={0.35} metalness={0.05} />
    </mesh>
  );
}

/** Single Eye with pupil tracking + self-contained blink animation */
interface EyeProps {
  side: 'left' | 'right';
  mousePosition: { x: number; y: number };
}

function Eye({ side, mousePosition }: EyeProps) {
  const x = side === 'left' ? -0.11 : 0.11;
  const pupilRef = useRef<THREE.Mesh>(null!);
  const eyelidRef = useRef<THREE.Mesh>(null!);
  const smoothMouse = useRef({ x: 0, y: 0 });

  // Blink state managed internally
  const blinkTimer = useRef(2 + Math.random() * 3);
  const blinkState = useRef(0); // 0=open, 1=closing, 2=closed, 3=opening
  const blinkValue = useRef(0);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);

    // Smooth mouse tracking for pupil
    smoothMouse.current.x = lerp(smoothMouse.current.x, mousePosition.x, 0.06);
    smoothMouse.current.y = lerp(smoothMouse.current.y, mousePosition.y, 0.06);

    // Move pupil toward mouse
    if (pupilRef.current) {
      pupilRef.current.position.x = lerp(
        pupilRef.current.position.x,
        smoothMouse.current.x * 0.03,
        0.1
      );
      pupilRef.current.position.y = lerp(
        pupilRef.current.position.y,
        smoothMouse.current.y * 0.03,
        0.1
      );
    }

    // Blink logic
    blinkTimer.current -= dt;
    if (blinkTimer.current <= 0 && blinkState.current === 0) {
      blinkState.current = 1;
    }

    switch (blinkState.current) {
      case 1: // closing
        blinkValue.current = lerp(blinkValue.current, 1, 0.3);
        if (blinkValue.current > 0.95) {
          blinkState.current = 2;
          blinkTimer.current = 0.06;
        }
        break;
      case 2: // closed
        blinkTimer.current -= dt;
        if (blinkTimer.current <= 0) blinkState.current = 3;
        break;
      case 3: // opening
        blinkValue.current = lerp(blinkValue.current, 0, 0.3);
        if (blinkValue.current < 0.05) {
          blinkValue.current = 0;
          blinkState.current = 0;
          blinkTimer.current = 2 + Math.random() * 3;
        }
        break;
      default:
        break;
    }

    // Apply blink to eyelid
    if (eyelidRef.current) {
      eyelidRef.current.scale.y = lerp(eyelidRef.current.scale.y, blinkValue.current * 1.2, 0.3);
    }
  });

  return (
    <group position={[x, 0.05, 0.24]}>
      {/* White of eye */}
      <mesh>
        <sphereGeometry args={[0.085, 24, 24]} />
        <meshStandardMaterial color={COLORS.eyeWhite} roughness={0.2} />
      </mesh>
      {/* Pupil */}
      <mesh ref={pupilRef} position={[0, 0, 0.06]}>
        <sphereGeometry args={[0.045, 16, 16]} />
        <meshStandardMaterial color={COLORS.pupil} roughness={0.3} />
      </mesh>
      {/* Pupil highlight */}
      <mesh position={[0.015, 0.02, 0.09]}>
        <sphereGeometry args={[0.015, 8, 8]} />
        <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={0.5} />
      </mesh>
      {/* Blink eyelid – scale controlled via useFrame */}
      <mesh ref={eyelidRef} position={[0, 0, 0.07]} scale={[1, 0, 1]}>
        <sphereGeometry args={[0.09, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color={COLORS.bodyYellow} roughness={0.4} />
      </mesh>
    </group>
  );
}

/** Nerdy glasses – two circles + bridge + temple arms + lens glass */
function Glasses() {
  return (
    <group position={[0, 0.05, 0.27]}>
      {/* Left lens ring */}
      <mesh position={[-0.11, 0, 0]}>
        <torusGeometry args={[0.1, 0.012, 8, 32]} />
        <meshStandardMaterial color={COLORS.glassesFrame} roughness={0.2} metalness={0.6} />
      </mesh>
      {/* Right lens ring */}
      <mesh position={[0.11, 0, 0]}>
        <torusGeometry args={[0.1, 0.012, 8, 32]} />
        <meshStandardMaterial color={COLORS.glassesFrame} roughness={0.2} metalness={0.6} />
      </mesh>
      {/* Bridge */}
      <mesh position={[0, 0.01, 0.01]}>
        <boxGeometry args={[0.06, 0.015, 0.015]} />
        <meshStandardMaterial color={COLORS.glassesFrame} roughness={0.2} metalness={0.6} />
      </mesh>
      {/* Left temple arm */}
      <mesh position={[-0.21, 0.0, -0.05]} rotation={[0, Math.PI / 6, 0]}>
        <boxGeometry args={[0.015, 0.012, 0.12]} />
        <meshStandardMaterial color={COLORS.glassesFrame} roughness={0.2} metalness={0.6} />
      </mesh>
      {/* Right temple arm */}
      <mesh position={[0.21, 0.0, -0.05]} rotation={[0, -Math.PI / 6, 0]}>
        <boxGeometry args={[0.015, 0.012, 0.12]} />
        <meshStandardMaterial color={COLORS.glassesFrame} roughness={0.2} metalness={0.6} />
      </mesh>
      {/* Lens glass - left */}
      <mesh position={[-0.11, 0, 0]}>
        <circleGeometry args={[0.095, 32]} />
        <meshPhysicalMaterial
          color="#cce0ff"
          transparent
          opacity={0.15}
          roughness={0}
          metalness={0.1}
        />
      </mesh>
      {/* Lens glass - right */}
      <mesh position={[0.11, 0, 0]}>
        <circleGeometry args={[0.095, 32]} />
        <meshPhysicalMaterial
          color="#cce0ff"
          transparent
          opacity={0.15}
          roughness={0}
          metalness={0.1}
        />
      </mesh>
    </group>
  );
}

/** Single Antenna with self-contained twitch animation */
interface AntennaProps {
  side: 'left' | 'right';
  animationState: AnimationState;
}

function Antenna({ side, animationState }: AntennaProps) {
  const groupRef = useRef<THREE.Group>(null!);
  const isLeft = side === 'left';
  const baseX = isLeft ? -0.1 : 0.1;
  const baseAngle = isLeft ? 0.3 : -0.3;

  useFrame((state) => {
    if (groupRef.current) {
      const t = state.clock.elapsedTime;
      let twitch = 0;
      if (animationState === 'thinking') {
        twitch = Math.sin(t * 5) * 0.5 + 0.5;
      }
      const targetZ = baseAngle + twitch * (isLeft ? 0.15 : -0.1);
      groupRef.current.rotation.z = lerp(groupRef.current.rotation.z, targetZ, 0.08);
    }
  });

  return (
    <group ref={groupRef} position={[baseX, 0.2, 0]}>
      {/* Stem */}
      <mesh position={[0, 0.12, 0]}>
        <cylinderGeometry args={[0.012, 0.015, 0.24, 8]} />
        <meshStandardMaterial color={COLORS.antennae} roughness={0.5} />
      </mesh>
      {/* Tip ball */}
      <mesh position={[0, 0.25, 0]}>
        <sphereGeometry args={[0.025, 12, 12]} />
        <meshStandardMaterial color={COLORS.antennae} roughness={0.4} />
      </mesh>
    </group>
  );
}

/** Mouth – opens/closes based on mouthOpen prop */
function Mouth({ mouthOpen }: { mouthOpen: number }) {
  const groupRef = useRef<THREE.Group>(null!);
  const innerRef = useRef<THREE.Mesh>(null!);

  useFrame(() => {
    if (innerRef.current) {
      const openness = lerp(0.01, 0.06, mouthOpen);
      innerRef.current.scale.y = openness / 0.04;
    }
  });

  return (
    <group ref={groupRef} position={[0, -0.1, 0.26]}>
      <mesh>
        <sphereGeometry args={[0.04, 16, 16]} />
        <meshStandardMaterial color={COLORS.mouth} roughness={0.5} />
      </mesh>
      {/* Inner mouth (dark, visible when open) */}
      <mesh ref={innerRef} position={[0, -0.01, 0.01]} scale={[1, 0.25, 0.6]}>
        <sphereGeometry args={[0.035, 16, 16]} />
        <meshStandardMaterial color="#0a0a15" roughness={0.6} />
      </mesh>
    </group>
  );
}

/** Single wing – teardrop / oval shape with flutter */
interface WingProps {
  side: 'left' | 'right';
  flutterSpeed: number;
  flutterAmplitude: number;
}

function Wing({ side, flutterSpeed, flutterAmplitude }: WingProps) {
  const groupRef = useRef<THREE.Group>(null!);
  const isLeft = side === 'left';
  const baseAngleZ = isLeft ? 0.5 : -0.5;
  const baseAngleY = isLeft ? -0.3 : 0.3;

  useFrame((state) => {
    if (groupRef.current) {
      const t = state.clock.elapsedTime;
      const flutter = Math.sin(t * flutterSpeed) * flutterAmplitude;
      groupRef.current.rotation.z = lerp(
        groupRef.current.rotation.z,
        baseAngleZ + flutter,
        0.15
      );
      groupRef.current.rotation.y = baseAngleY;
    }
  });

  return (
    <group
      ref={groupRef}
      position={[isLeft ? -0.12 : 0.12, 0.32, -0.05]}
      rotation={[0.2, baseAngleY, baseAngleZ]}
    >
      <mesh scale={[0.32, 0.5, 0.02]}>
        <sphereGeometry args={[1, 24, 24]} />
        <meshPhysicalMaterial
          color={COLORS.wingColor}
          transmission={0.85}
          roughness={0.05}
          metalness={0.1}
          thickness={0.3}
          transparent
          opacity={0.45}
          side={THREE.DoubleSide}
          iridescence={1}
          iridescenceIOR={1.3}
          iridescenceThicknessRange={[100, 400]}
        />
      </mesh>
    </group>
  );
}

/** Single leg */
function Leg({ index }: { index: number }) {
  const side = index < 3 ? -1 : 1;
  const row = index % 3; // 0=front, 1=mid, 2=back
  const yPos = 0.18 - row * 0.18;
  const zOffset = row === 0 ? 0.1 : row === 1 ? 0 : -0.1;
  const spreadAngle = (row * 0.25 + 0.3) * side;

  return (
    <group position={[side * 0.2, yPos, zOffset]} rotation={[0, spreadAngle, side * 0.4]}>
      {/* Upper leg */}
      <mesh position={[side * 0.06, -0.06, 0]} rotation={[0, 0, side * 0.3]}>
        <cylinderGeometry args={[0.01, 0.008, 0.12, 6]} />
        <meshStandardMaterial color={COLORS.legColor} roughness={0.5} />
      </mesh>
      {/* Lower leg */}
      <mesh position={[side * 0.1, -0.14, 0]} rotation={[0, 0, side * -0.1]}>
        <cylinderGeometry args={[0.008, 0.006, 0.1, 6]} />
        <meshStandardMaterial color={COLORS.legColor} roughness={0.5} />
      </mesh>
    </group>
  );
}

/** Head group with mouse tracking */
interface HeadGroupProps {
  mousePosition: { x: number; y: number };
  animationState: AnimationState;
  mouthOpen: number;
}

function HeadGroup({ mousePosition, animationState, mouthOpen }: HeadGroupProps) {
  const headRef = useRef<THREE.Group>(null!);
  const smoothMouse = useRef({ x: 0, y: 0 });

  const animParams = useMemo(() => getAnimParams(animationState), [animationState]);

  useFrame(() => {
    if (!headRef.current) return;

    // Smooth mouse interpolation
    smoothMouse.current.x = lerp(smoothMouse.current.x, mousePosition.x, 0.06);
    smoothMouse.current.y = lerp(smoothMouse.current.y, mousePosition.y, 0.06);

    const targetHeadRotY = smoothMouse.current.x * 0.4;
    const targetHeadRotX = -smoothMouse.current.y * 0.25 + animParams.headTiltX;
    const targetHeadRotZ = animParams.headTiltZ;

    headRef.current.rotation.y = lerp(headRef.current.rotation.y, targetHeadRotY, 0.06);
    headRef.current.rotation.x = lerp(headRef.current.rotation.x, targetHeadRotX, 0.06);
    headRef.current.rotation.z = lerp(headRef.current.rotation.z, targetHeadRotZ, 0.06);
  });

  return (
    <group ref={headRef} position={[0, 0.6, 0]}>
      {/* Head sphere */}
      <mesh>
        <sphereGeometry args={[0.3, 32, 32]} />
        <meshStandardMaterial color={COLORS.bodyYellow} roughness={0.35} metalness={0.05} />
      </mesh>

      {/* Cheek blush (subtle rosy spots for cuteness) */}
      <mesh position={[-0.2, -0.04, 0.15]} scale={[0.1, 0.07, 0.05]}>
        <sphereGeometry args={[1, 12, 12]} />
        <meshStandardMaterial color="#ff9999" transparent opacity={0.35} roughness={0.8} />
      </mesh>
      <mesh position={[0.2, -0.04, 0.15]} scale={[0.1, 0.07, 0.05]}>
        <sphereGeometry args={[1, 12, 12]} />
        <meshStandardMaterial color="#ff9999" transparent opacity={0.35} roughness={0.8} />
      </mesh>

      {/* Eyes */}
      <Eye side="left" mousePosition={mousePosition} />
      <Eye side="right" mousePosition={mousePosition} />

      {/* Glasses */}
      <Glasses />

      {/* Antennae */}
      <Antenna side="left" animationState={animationState} />
      <Antenna side="right" animationState={animationState} />

      {/* Mouth */}
      <Mouth mouthOpen={mouthOpen} />
    </group>
  );
}

/* ------------------------------------------------------------------ */
/*  Main BeeAvatar component                                           */
/* ------------------------------------------------------------------ */

export default function BeeAvatar({
  animationState = 'idle',
  mouthOpen = 0,
  mousePosition = { x: 0, y: 0 },
}: BeeAvatarProps) {
  const groupRef = useRef<THREE.Group>(null!);

  const animParams = useMemo(() => getAnimParams(animationState), [animationState]);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const dt = Math.min(delta, 0.05);

    if (!groupRef.current) return;

    // ---- Body floating & sway ----
    const floatY = Math.sin(t * animParams.floatSpeed) * animParams.floatAmp;
    const swayX = Math.sin(t * animParams.swaySpeed) * animParams.swayAmp;
    const bodyBob = Math.sin(t * animParams.floatSpeed * animParams.bodyBobMult) * 0.02;

    groupRef.current.position.y = lerp(
      groupRef.current.position.y,
      animParams.yBase + floatY + bodyBob,
      0.08
    );
    groupRef.current.position.x = lerp(groupRef.current.position.x, swayX, 0.08);

    // Gentle rotation for happy state
    if (animationState === 'happy') {
      groupRef.current.rotation.y = lerp(
        groupRef.current.rotation.y,
        Math.sin(t * animParams.rotSpeed) * 0.3,
        0.05
      );
    } else {
      groupRef.current.rotation.y = lerp(groupRef.current.rotation.y, 0, 0.05);
    }

    // Avoid unused variable warning
    void dt;
  });

  return (
    <group ref={groupRef}>
      {/* Abdomen */}
      <Abdomen />

      {/* Thorax */}
      <Thorax />

      {/* Wings */}
      <Wing
        side="left"
        flutterSpeed={animParams.flutterSpeed}
        flutterAmplitude={animParams.flutterAmp}
      />
      <Wing
        side="right"
        flutterSpeed={animParams.flutterSpeed}
        flutterAmplitude={animParams.flutterAmp}
      />

      {/* Legs */}
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <Leg key={i} index={i} />
      ))}

      {/* Head group (tracks mouse, handles its own animation) */}
      <HeadGroup
        mousePosition={mousePosition}
        animationState={animationState}
        mouthOpen={mouthOpen}
      />
    </group>
  );
}
