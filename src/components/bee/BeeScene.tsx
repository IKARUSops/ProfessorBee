'use client';

import React, { Suspense, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Environment } from '@react-three/drei';
import * as THREE from 'three';
import BeeAvatar, { type BeeAvatarProps, type AnimationState } from './BeeAvatar';

/* ------------------------------------------------------------------ */
/*  Props                                                              */
/* ------------------------------------------------------------------ */

export interface BeeSceneProps extends BeeAvatarProps {
  /** Optional className for the container div */
  className?: string;
  /** Whether dark mode is active - changes background gradient */
  isDarkMode?: boolean;
}

/* ------------------------------------------------------------------ */
/*  Gradient Background (inside Canvas) - theme aware                 */
/* ------------------------------------------------------------------ */

function GradientBackground({ isDarkMode = false }: { isDarkMode?: boolean }) {
  const materialRef = useRef<THREE.ShaderMaterial>(null!);

  // Light: lavender-white to honey-white
  // Dark: dark purple to dark amber
  const targetTop = isDarkMode
    ? new THREE.Color(0.12, 0.08, 0.22)  // dark purple
    : new THREE.Color(0.95, 0.9, 1.0);    // light lavender-white
  const targetBottom = isDarkMode
    ? new THREE.Color(0.18, 0.12, 0.05)   // dark amber
    : new THREE.Color(1.0, 0.96, 0.88);   // warm honey-white

  useFrame(() => {
    if (!materialRef.current) return;
    const uniforms = materialRef.current.uniforms;
    uniforms.colorTop.value.lerp(targetTop, 0.03);
    uniforms.colorBottom.value.lerp(targetBottom, 0.03);
  });

  return (
    <mesh position={[0, 0, -5]} scale={[30, 30, 1]}>
      <planeGeometry args={[1, 1]} />
      <shaderMaterial
        ref={materialRef}
        uniforms={{
          colorTop: { value: new THREE.Color(isDarkMode ? 0.12 : 0.95, isDarkMode ? 0.08 : 0.9, isDarkMode ? 0.22 : 1.0) },
          colorBottom: { value: new THREE.Color(isDarkMode ? 0.18 : 1.0, isDarkMode ? 0.12 : 0.96, isDarkMode ? 0.05 : 0.88) },
        }}
        vertexShader={`
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `}
        fragmentShader={`
          uniform vec3 colorTop;
          uniform vec3 colorBottom;
          varying vec2 vUv;
          void main() {
            vec3 color = mix(colorBottom, colorTop, vUv.y);
            gl_FragColor = vec4(color, 1.0);
          }
        `}
      />
    </mesh>
  );
}

/* ------------------------------------------------------------------ */
/*  Loading fallback                                                   */
/* ------------------------------------------------------------------ */

function LoadingFallback() {
  return (
    <mesh>
      <sphereGeometry args={[0.5, 16, 16]} />
      <meshStandardMaterial color="#FFB800" wireframe />
    </mesh>
  );
}

/* ------------------------------------------------------------------ */
/*  BeeScene component                                                 */
/* ------------------------------------------------------------------ */

export default function BeeScene({
  animationState = 'idle',
  mouthOpen = 0,
  mousePosition = { x: 0, y: 0 },
  className = '',
  isDarkMode = false,
}: BeeSceneProps) {
  return (
    <div className={`w-full h-full ${className}`} style={{ minHeight: '300px' }}>
      <Canvas
        camera={{
          position: [0, 0.5, 3.5],
          fov: 40,
          near: 0.1,
          far: 100,
        }}
        dpr={[1, 2]}
        gl={{ antialias: true, alpha: true }}
        style={{ background: 'transparent' }}
      >
        <Suspense fallback={<LoadingFallback />}>
          {/* Lighting - slightly adjusted for dark mode */}
          <ambientLight intensity={isDarkMode ? 0.4 : 0.5} color={isDarkMode ? '#e8d5b0' : '#fff5e6'} />
          <directionalLight
            position={[3, 5, 4]}
            intensity={isDarkMode ? 1.0 : 1.2}
            color="#fffaf0"
            castShadow
          />
          <pointLight
            position={[-2, 2, 3]}
            intensity={isDarkMode ? 0.5 : 0.6}
            color="#ffe0b2"
            distance={10}
            decay={2}
          />
          {/* Subtle rim light from behind */}
          <pointLight
            position={[0, 1, -3]}
            intensity={isDarkMode ? 0.2 : 0.3}
            color={isDarkMode ? '#9b7dcc' : '#e1bee7'}
            distance={8}
            decay={2}
          />

          {/* Background gradient - theme aware */}
          <GradientBackground isDarkMode={isDarkMode} />

          {/* The Bee! */}
          <BeeAvatar
            animationState={animationState}
            mouthOpen={mouthOpen}
            mousePosition={mousePosition}
          />

          {/* Soft environment for reflections on wings */}
          <Environment preset="city" environmentIntensity={isDarkMode ? 0.1 : 0.15} />
        </Suspense>
      </Canvas>
    </div>
  );
}

// Re-export types for convenience
export type { AnimationState, BeeAvatarProps };
