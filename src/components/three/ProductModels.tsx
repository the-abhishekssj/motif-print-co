'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { ModelType } from '@/lib/data/types';
import {
  createFallbackStudioTexture,
  createPaperGrainTexture,
  getPaletteSafe,
  loadSafeTexture,
  resolveFinishTone,
} from '@/components/three/textureUtils';

interface Product3DMeshProps {
  modelType: ModelType;
  imageUrl: string;
  selectedFinish?: string;
  autoRotate?: boolean;
}

/**
 * Renders procedural, GPU-friendly 3D studio hardware models for all seven Motif inventory types
 * with live texture wrapping for studio placeholders or visitor-selected local photos.
 */
export function Product3DMesh({
  modelType,
  imageUrl,
  selectedFinish,
  autoRotate = true,
}: Product3DMeshProps) {
  const groupRef = useRef<THREE.Group>(null);
  const palette = useMemo(() => getPaletteSafe(), []);
  const paperBump = useMemo(() => createPaperGrainTexture(), []);
  const fallbackTexture = useMemo(
    () => createFallbackStudioTexture(palette),
    [palette],
  );
  const [artworkTexture, setArtworkTexture] = useState<THREE.Texture | null>(
    fallbackTexture,
  );

  useEffect(() => {
    let activeLoaded: THREE.Texture | null = null;
    const cancel = loadSafeTexture(
      imageUrl,
      (tex) => {
        activeLoaded = tex;
        setArtworkTexture(tex);
      },
      () => {
        setArtworkTexture(fallbackTexture);
      },
    );

    return () => {
      cancel();
      if (activeLoaded) {
        activeLoaded.dispose();
      }
    };
  }, [imageUrl, fallbackTexture]);

  useEffect(() => {
    return () => {
      paperBump?.dispose();
      fallbackTexture?.dispose();
    };
  }, [paperBump, fallbackTexture]);

  useFrame((_, delta) => {
    if (autoRotate && groupRef.current) {
      groupRef.current.rotation.y += delta * 0.35;
    }
  });

  const finishMaterial = useMemo(
    () => resolveFinishTone(selectedFinish, palette),
    [selectedFinish, palette],
  );

  const finishLower = (selectedFinish || '').toLowerCase();
  const isMatteFinish = finishLower.includes('matte');
  const isDarkRim = finishLower.includes('slate') || finishLower.includes('black');

  return (
    <group ref={groupRef}>
      {modelType === 'mug' ? (
        <group position={[0, -0.05, 0]}>
          {/* Porcelain Mug Body */}
          <mesh castShadow receiveShadow>
            <cylinderGeometry args={[0.91, 0.88, 2.25, 48]} />
            <meshStandardMaterial
              color={palette.pure}
              roughness={isMatteFinish ? 0.52 : 0.14}
              metalness={0.03}
            />
          </mesh>
          {/* Interior Cavity */}
          <mesh position={[0, 1.07, 0]}>
            <cylinderGeometry args={[0.8, 0.78, 0.14, 48]} />
            <meshStandardMaterial
              color={isDarkRim ? palette.ink : palette.surface}
              roughness={0.28}
            />
          </mesh>
          {/* Rim Lip */}
          <mesh position={[0, 1.12, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.855, 0.055, 16, 48]} />
            <meshStandardMaterial
              color={isDarkRim ? palette.ink : palette.pure}
              roughness={0.2}
            />
          </mesh>
          {/* 360° Photo Wrap */}
          <mesh rotation={[0, Math.PI * 0.5, 0]}>
            <cylinderGeometry args={[0.922, 0.892, 1.88, 56, 1, true]} />
            <meshStandardMaterial
              map={artworkTexture}
              roughness={isMatteFinish ? 0.45 : 0.12}
              metalness={0.02}
            />
          </mesh>
          {/* Sculpted Handle */}
          <mesh position={[0.88, 0, 0]} rotation={[0, 0, -Math.PI / 2]} castShadow>
            <torusGeometry args={[0.56, 0.11, 20, 40, Math.PI]} />
            <meshStandardMaterial
              color={isDarkRim ? palette.ink : palette.pure}
              roughness={isMatteFinish ? 0.48 : 0.16}
            />
          </mesh>
        </group>
      ) : null}

      {modelType === 'mason-jar' ? (
        <group position={[0, -0.1, 0]}>
          {/* Glass Jar Cylinder */}
          <mesh castShadow receiveShadow>
            <cylinderGeometry args={[0.86, 0.86, 2.25, 48]} />
            <meshPhysicalMaterial
              color={palette.pure}
              transparent
              opacity={isMatteFinish ? 0.56 : 0.32}
              roughness={isMatteFinish ? 0.48 : 0.06}
              metalness={0.05}
              clearcoat={1}
              clearcoatRoughness={0.1}
            />
          </mesh>
          <mesh position={[0, -1.04, 0]}>
            <cylinderGeometry args={[0.84, 0.82, 0.18, 48]} />
            <meshPhysicalMaterial
              color={palette.surface}
              transparent
              opacity={0.62}
              roughness={0.15}
            />
          </mesh>
          {/* Wrapped Photo Transfer */}
          <mesh rotation={[0, Math.PI * 0.5, 0]}>
            <cylinderGeometry args={[0.875, 0.875, 1.48, 48, 1, true]} />
            <meshStandardMaterial
              map={artworkTexture}
              roughness={0.22}
              transparent
              opacity={0.95}
            />
          </mesh>
          {/* Threaded Jar Neck */}
          <mesh position={[0, 1.15, 0]}>
            <cylinderGeometry args={[0.74, 0.84, 0.18, 40]} />
            <meshPhysicalMaterial
              color={palette.pure}
              transparent
              opacity={0.48}
              roughness={0.12}
            />
          </mesh>
          {/* Brushed Metal Screw Lid */}
          <mesh position={[0, 1.32, 0]} castShadow>
            <cylinderGeometry args={[0.78, 0.78, 0.24, 48]} />
            <meshStandardMaterial
              color={palette.inkSecondary}
              metalness={0.85}
              roughness={0.24}
            />
          </mesh>
          {/* Glass Side Handle */}
          <mesh position={[0.84, -0.08, 0]} rotation={[0, 0, -Math.PI / 2]} castShadow>
            <torusGeometry args={[0.52, 0.1, 18, 36, Math.PI]} />
            <meshPhysicalMaterial
              color={palette.pure}
              transparent
              opacity={0.45}
              roughness={0.16}
              clearcoat={1}
            />
          </mesh>
        </group>
      ) : null}

      {modelType === 'bottle' ? (
        <group position={[0, -0.15, 0]}>
          <mesh position={[0, -1.16, 0]} castShadow>
            <cylinderGeometry args={[0.71, 0.68, 0.22, 48]} />
            <meshStandardMaterial
              color={finishMaterial.color}
              metalness={0.82}
              roughness={0.24}
            />
          </mesh>
          <mesh position={[0, -0.05, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.72, 0.72, 2.02, 56]} />
            <meshStandardMaterial
              map={artworkTexture}
              roughness={0.26}
              metalness={0.1}
            />
          </mesh>
          <mesh position={[0, 1.22, 0]} castShadow>
            <cylinderGeometry args={[0.38, 0.72, 0.54, 48]} />
            <meshStandardMaterial
              color={finishMaterial.color}
              metalness={0.82}
              roughness={0.22}
            />
          </mesh>
          <mesh position={[0, 1.62, 0]} castShadow>
            <cylinderGeometry args={[0.41, 0.41, 0.34, 40]} />
            <meshStandardMaterial
              color={finishMaterial.color}
              metalness={0.86}
              roughness={0.2}
            />
          </mesh>
          <mesh position={[0, 1.88, 0]} castShadow>
            <torusGeometry args={[0.2, 0.045, 14, 32]} />
            <meshStandardMaterial
              color={palette.ink}
              metalness={0.75}
              roughness={0.25}
            />
          </mesh>
        </group>
      ) : null}

      {modelType === 'framed-print' ? (
        <group>
          {finishMaterial.isCanvas ? (
            <group>
              <mesh castShadow receiveShadow>
                <boxGeometry args={[2.3, 2.95, 0.24]} />
                <meshStandardMaterial
                  color={palette.paper}
                  bumpMap={paperBump}
                  bumpScale={0.015}
                  roughness={0.88}
                />
              </mesh>
              <mesh position={[0, 0, 0.122]}>
                <planeGeometry args={[2.28, 2.93]} />
                <meshStandardMaterial
                  map={artworkTexture}
                  bumpMap={paperBump}
                  bumpScale={0.016}
                  roughness={0.84}
                />
              </mesh>
            </group>
          ) : (
            <group>
              <mesh position={[0, 0, -0.06]} castShadow receiveShadow>
                <boxGeometry args={[2.35, 3.0, 0.08]} />
                <meshStandardMaterial color={palette.ink} roughness={0.82} />
              </mesh>
              <mesh position={[0, 0, 0.01]} receiveShadow>
                <boxGeometry args={[2.18, 2.83, 0.04]} />
                <meshStandardMaterial
                  color={palette.pure}
                  bumpMap={paperBump}
                  bumpScale={0.008}
                  roughness={0.9}
                />
              </mesh>
              <mesh position={[0, 0, 0.035]}>
                <planeGeometry args={[1.66, 2.22]} />
                <meshStandardMaterial
                  map={artworkTexture}
                  bumpMap={paperBump}
                  bumpScale={0.005}
                  roughness={0.74}
                />
              </mesh>
              <mesh position={[0, 1.46, 0.06]} castShadow>
                <boxGeometry args={[2.4, 0.12, 0.22]} />
                <meshStandardMaterial
                  color={finishMaterial.color}
                  metalness={finishMaterial.metalness}
                  roughness={finishMaterial.roughness}
                />
              </mesh>
              <mesh position={[0, -1.46, 0.06]} castShadow>
                <boxGeometry args={[2.4, 0.12, 0.22]} />
                <meshStandardMaterial
                  color={finishMaterial.color}
                  metalness={finishMaterial.metalness}
                  roughness={finishMaterial.roughness}
                />
              </mesh>
              <mesh position={[-1.14, 0, 0.06]} castShadow>
                <boxGeometry args={[0.12, 3.04, 0.22]} />
                <meshStandardMaterial
                  color={finishMaterial.color}
                  metalness={finishMaterial.metalness}
                  roughness={finishMaterial.roughness}
                />
              </mesh>
              <mesh position={[1.14, 0, 0.06]} castShadow>
                <boxGeometry args={[0.12, 3.04, 0.22]} />
                <meshStandardMaterial
                  color={finishMaterial.color}
                  metalness={finishMaterial.metalness}
                  roughness={finishMaterial.roughness}
                />
              </mesh>
              <mesh position={[0, 0, 0.11]}>
                <planeGeometry args={[2.16, 2.8]} />
                <meshPhysicalMaterial
                  color={palette.pure}
                  transparent
                  opacity={0.06}
                  roughness={0.04}
                  clearcoat={1}
                />
              </mesh>
            </group>
          )}
        </group>
      ) : null}

      {modelType === 'tote-bag' ? (
        <group position={[0, -0.22, 0]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[2.1, 2.38, 0.34]} />
            <meshStandardMaterial
              color={
                finishLower.includes('slate') || finishLower.includes('charcoal')
                  ? palette.ink
                  : palette.paper
              }
              bumpMap={paperBump}
              bumpScale={0.015}
              roughness={0.92}
            />
          </mesh>
          <mesh position={[0, -0.05, 0.174]}>
            <planeGeometry args={[1.45, 1.72]} />
            <meshStandardMaterial
              map={artworkTexture}
              bumpMap={paperBump}
              bumpScale={0.01}
              roughness={0.86}
            />
          </mesh>
          <mesh position={[0, -0.05, -0.174]} rotation={[0, Math.PI, 0]}>
            <planeGeometry args={[1.45, 1.72]} />
            <meshStandardMaterial
              map={artworkTexture}
              bumpMap={paperBump}
              bumpScale={0.01}
              roughness={0.86}
            />
          </mesh>
          <mesh position={[0, 1.18, 0.13]} castShadow>
            <torusGeometry args={[0.52, 0.055, 12, 36, Math.PI]} />
            <meshStandardMaterial
              color={
                finishLower.includes('slate') || finishLower.includes('charcoal')
                  ? palette.inkSecondary
                  : palette.hairline
              }
              roughness={0.85}
            />
          </mesh>
          <mesh position={[0, 1.18, -0.13]} castShadow>
            <torusGeometry args={[0.52, 0.055, 12, 36, Math.PI]} />
            <meshStandardMaterial
              color={
                finishLower.includes('slate') || finishLower.includes('charcoal')
                  ? palette.inkSecondary
                  : palette.hairline
              }
              roughness={0.85}
            />
          </mesh>
        </group>
      ) : null}

      {modelType === 't-shirt' ? (
        <group position={[0, 0.05, 0]}>
          {(() => {
            const fabricColor =
              finishLower.includes('cream') || finishLower.includes('white')
                ? palette.paper
                : finishLower.includes('obsidian') || finishLower.includes('charcoal')
                  ? palette.ink
                  : palette.inkSecondary;

            return (
              <>
                <mesh scale={[1.18, 1, 0.42]} castShadow receiveShadow>
                  <cylinderGeometry args={[0.88, 0.9, 2.52, 36]} />
                  <meshStandardMaterial
                    color={fabricColor}
                    bumpMap={paperBump}
                    bumpScale={0.012}
                    roughness={0.9}
                  />
                </mesh>
                <mesh
                  position={[0, 1.24, 0]}
                  rotation={[Math.PI / 2, 0, 0]}
                  scale={[1.05, 0.56, 1]}
                >
                  <torusGeometry args={[0.38, 0.075, 14, 32]} />
                  <meshStandardMaterial color={fabricColor} roughness={0.85} />
                </mesh>
                <mesh
                  position={[-1.18, 0.72, 0]}
                  rotation={[0, 0, 0.68]}
                  scale={[1, 1, 0.52]}
                  castShadow
                >
                  <cylinderGeometry args={[0.38, 0.34, 0.92, 24]} />
                  <meshStandardMaterial
                    color={fabricColor}
                    bumpMap={paperBump}
                    bumpScale={0.012}
                    roughness={0.9}
                  />
                </mesh>
                <mesh
                  position={[1.18, 0.72, 0]}
                  rotation={[0, 0, -0.68]}
                  scale={[1, 1, 0.52]}
                  castShadow
                >
                  <cylinderGeometry args={[0.38, 0.34, 0.92, 24]} />
                  <meshStandardMaterial
                    color={fabricColor}
                    bumpMap={paperBump}
                    bumpScale={0.012}
                    roughness={0.9}
                  />
                </mesh>
                <mesh position={[0, 0.18, 0.388]}>
                  <planeGeometry args={[1.18, 1.48]} />
                  <meshStandardMaterial
                    map={artworkTexture}
                    bumpMap={paperBump}
                    bumpScale={0.008}
                    roughness={0.82}
                  />
                </mesh>
              </>
            );
          })()}
        </group>
      ) : null}

      {modelType === 'keychain' ? (
        <group position={[0, -0.25, 0]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[1.56, 2.08, 0.18]} />
            <meshPhysicalMaterial
              color={palette.pure}
              transparent
              opacity={0.38}
              roughness={0.04}
              metalness={0.04}
              clearcoat={1}
              clearcoatRoughness={0.04}
            />
          </mesh>
          <mesh position={[0, -0.04, 0.02]}>
            <planeGeometry args={[1.38, 1.84]} />
            <meshStandardMaterial map={artworkTexture} roughness={0.18} />
          </mesh>
          <mesh position={[0, -0.04, -0.02]} rotation={[0, Math.PI, 0]}>
            <planeGeometry args={[1.38, 1.84]} />
            <meshStandardMaterial map={artworkTexture} roughness={0.18} />
          </mesh>
          <mesh position={[0, 0.9, 0]}>
            <cylinderGeometry args={[0.09, 0.09, 0.2, 24]} />
            <meshStandardMaterial
              color={
                finishLower.includes('steel')
                  ? palette.inkMuted
                  : palette.inkSecondary
              }
              metalness={0.88}
              roughness={0.2}
            />
          </mesh>
          <mesh position={[0, 1.15, 0]} rotation={[0, Math.PI / 2, 0]}>
            <torusGeometry args={[0.16, 0.032, 12, 28]} />
            <meshStandardMaterial
              color={
                finishLower.includes('steel')
                  ? palette.inkMuted
                  : palette.inkSecondary
              }
              metalness={0.9}
              roughness={0.18}
            />
          </mesh>
          <mesh position={[0, 1.54, 0]}>
            <torusGeometry args={[0.32, 0.042, 16, 40]} />
            <meshStandardMaterial
              color={
                finishLower.includes('steel')
                  ? palette.inkMuted
                  : palette.inkSecondary
              }
              metalness={0.9}
              roughness={0.18}
            />
          </mesh>
        </group>
      ) : null}
    </group>
  );
}
