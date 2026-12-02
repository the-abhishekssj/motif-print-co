'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { ModelType } from '@/lib/data/types';
import {
  createFallbackStudioTexture,
  createPaperGrainTexture,
  fitCylinderWrap,
  fitWithinBounds,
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
 * Renders procedural 3D studio hardware models for all seven Motif inventory types
 * while strictly preserving each uploaded or studio sample image's natural aspect ratio.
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
  const [aspectRatio, setAspectRatio] = useState<number>(1);

  useEffect(() => {
    let activeLoaded: THREE.Texture | null = null;
    const cancel = loadSafeTexture(
      imageUrl,
      ({ texture, aspectRatio: naturalAspect }) => {
        activeLoaded = texture;
        setArtworkTexture(texture);
        setAspectRatio(naturalAspect);
      },
      () => {
        setArtworkTexture(fallbackTexture);
        setAspectRatio(1);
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

  // Aspect-preserved geometry calculations per model surface
  const mugWrap = useMemo(
    () => fitCylinderWrap(aspectRatio, 0.908, 1.88, Math.PI * 1.56),
    [aspectRatio],
  );
  const jarWrap = useMemo(
    () => fitCylinderWrap(aspectRatio, 0.875, 1.48, Math.PI * 1.52),
    [aspectRatio],
  );
  const bottleWrap = useMemo(
    () => fitCylinderWrap(aspectRatio, 0.728, 1.96, Math.PI * 1.82),
    [aspectRatio],
  );
  const canvasSize = useMemo(
    () => fitWithinBounds(aspectRatio, 2.55, 2.85),
    [aspectRatio],
  );
  const framedArtSize = useMemo(
    () => fitWithinBounds(aspectRatio, 1.95, 2.25),
    [aspectRatio],
  );
  const totePrintSize = useMemo(
    () => fitWithinBounds(aspectRatio, 1.55, 1.75),
    [aspectRatio],
  );
  const teePrintSize = useMemo(
    () => fitWithinBounds(aspectRatio, 1.24, 1.48),
    [aspectRatio],
  );
  const keychainPrintSize = useMemo(
    () => fitWithinBounds(aspectRatio, 1.75, 1.92),
    [aspectRatio],
  );

  const aspectKey = aspectRatio.toFixed(3);

  return (
    <group ref={groupRef} rotation={[0, Math.PI * 0.32, 0]}>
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
          {/* Aspect-Ratio-Preserved Print Band Centered Opposite Handle (-X = 1.5π) */}
          <mesh key={`mug-${aspectKey}`}>
            <cylinderGeometry
              args={[
                0.922,
                0.894,
                mugWrap.height,
                56,
                1,
                true,
                Math.PI * 1.5 - mugWrap.thetaLength / 2,
                mugWrap.thetaLength,
              ]}
            />
            <meshStandardMaterial
              map={artworkTexture}
              roughness={isMatteFinish ? 0.45 : 0.12}
              metalness={0.02}
            />
          </mesh>
          {/* Sculpted Handle on +X */}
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
          {/* Aspect-Ratio-Preserved Photo Transfer */}
          <mesh key={`jar-${aspectKey}`}>
            <cylinderGeometry
              args={[
                0.875,
                0.875,
                jarWrap.height,
                52,
                1,
                true,
                Math.PI * 1.5 - jarWrap.thetaLength / 2,
                jarWrap.thetaLength,
              ]}
            />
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
          {/* Solid Insulated Steel Flask Body */}
          <mesh position={[0, -0.05, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.72, 0.72, 2.04, 56]} />
            <meshStandardMaterial
              color={finishMaterial.color}
              metalness={0.62}
              roughness={0.32}
            />
          </mesh>
          <mesh position={[0, -1.16, 0]} castShadow>
            <cylinderGeometry args={[0.71, 0.68, 0.22, 48]} />
            <meshStandardMaterial
              color={finishMaterial.color}
              metalness={0.82}
              roughness={0.24}
            />
          </mesh>
          {/* Aspect-Ratio-Preserved Bottle Wrap */}
          <mesh key={`bottle-${aspectKey}`} position={[0, -0.05, 0]}>
            <cylinderGeometry
              args={[
                0.728,
                0.728,
                bottleWrap.height,
                56,
                1,
                true,
                Math.PI * 1.5 - bottleWrap.thetaLength / 2,
                bottleWrap.thetaLength,
              ]}
            />
            <meshStandardMaterial
              map={artworkTexture}
              roughness={0.26}
              metalness={0.08}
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
        <group key={`frame-${aspectKey}`} rotation={[0, -Math.PI * 0.32, 0]}>
          {finishMaterial.isCanvas ? (
            <group>
              <mesh castShadow receiveShadow>
                <boxGeometry args={[canvasSize[0] + 0.02, canvasSize[1] + 0.02, 0.24]} />
                <meshStandardMaterial
                  color={palette.paper}
                  bumpMap={paperBump}
                  bumpScale={0.015}
                  roughness={0.88}
                />
              </mesh>
              <mesh position={[0, 0, 0.122]}>
                <planeGeometry args={[canvasSize[0], canvasSize[1]]} />
                <meshStandardMaterial
                  map={artworkTexture}
                  bumpMap={paperBump}
                  bumpScale={0.016}
                  roughness={0.84}
                />
              </mesh>
            </group>
          ) : (
            (() => {
              const [artW, artH] = framedArtSize;
              const matPad = 0.5;
              const matW = artW + matPad;
              const matH = artH + matPad;
              const barThick = 0.12;
              const outerW = matW + barThick * 2;
              const outerH = matH + barThick * 2;

              return (
                <group>
                  <mesh position={[0, 0, -0.06]} castShadow receiveShadow>
                    <boxGeometry args={[outerW - 0.04, outerH - 0.04, 0.08]} />
                    <meshStandardMaterial color={palette.ink} roughness={0.82} />
                  </mesh>
                  <mesh position={[0, 0, 0.01]} receiveShadow>
                    <boxGeometry args={[matW, matH, 0.04]} />
                    <meshStandardMaterial
                      color={palette.pure}
                      bumpMap={paperBump}
                      bumpScale={0.008}
                      roughness={0.9}
                    />
                  </mesh>
                  <mesh position={[0, 0, 0.035]}>
                    <planeGeometry args={[artW, artH]} />
                    <meshStandardMaterial
                      map={artworkTexture}
                      bumpMap={paperBump}
                      bumpScale={0.005}
                      roughness={0.74}
                    />
                  </mesh>
                  <mesh position={[0, (matH + barThick) / 2, 0.06]} castShadow>
                    <boxGeometry args={[outerW, barThick, 0.22]} />
                    <meshStandardMaterial
                      color={finishMaterial.color}
                      metalness={finishMaterial.metalness}
                      roughness={finishMaterial.roughness}
                    />
                  </mesh>
                  <mesh position={[0, -(matH + barThick) / 2, 0.06]} castShadow>
                    <boxGeometry args={[outerW, barThick, 0.22]} />
                    <meshStandardMaterial
                      color={finishMaterial.color}
                      metalness={finishMaterial.metalness}
                      roughness={finishMaterial.roughness}
                    />
                  </mesh>
                  <mesh position={[-(matW + barThick) / 2, 0, 0.06]} castShadow>
                    <boxGeometry args={[barThick, outerH, 0.22]} />
                    <meshStandardMaterial
                      color={finishMaterial.color}
                      metalness={finishMaterial.metalness}
                      roughness={finishMaterial.roughness}
                    />
                  </mesh>
                  <mesh position={[(matW + barThick) / 2, 0, 0.06]} castShadow>
                    <boxGeometry args={[barThick, outerH, 0.22]} />
                    <meshStandardMaterial
                      color={finishMaterial.color}
                      metalness={finishMaterial.metalness}
                      roughness={finishMaterial.roughness}
                    />
                  </mesh>
                  <mesh position={[0, 0, 0.11]}>
                    <planeGeometry args={[matW - 0.02, matH - 0.02]} />
                    <meshPhysicalMaterial
                      color={palette.pure}
                      transparent
                      opacity={0.06}
                      roughness={0.04}
                      clearcoat={1}
                    />
                  </mesh>
                </group>
              );
            })()
          )}
        </group>
      ) : null}

      {modelType === 'tote-bag' ? (
        <group position={[0, -0.22, 0]} rotation={[0, -Math.PI * 0.32, 0]}>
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
          <mesh key={`tote-f-${aspectKey}`} position={[0, -0.05, 0.174]}>
            <planeGeometry args={totePrintSize} />
            <meshStandardMaterial
              map={artworkTexture}
              bumpMap={paperBump}
              bumpScale={0.01}
              roughness={0.86}
            />
          </mesh>
          <mesh
            key={`tote-b-${aspectKey}`}
            position={[0, -0.05, -0.174]}
            rotation={[0, Math.PI, 0]}
          >
            <planeGeometry args={totePrintSize} />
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
        <group position={[0, 0.05, 0]} rotation={[0, -Math.PI * 0.32, 0]}>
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
                <mesh key={`tee-${aspectKey}`} position={[0, 0.18, 0.388]}>
                  <planeGeometry args={teePrintSize} />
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
        <group key={`keychain-${aspectKey}`} position={[0, -0.25, 0]} rotation={[0, -Math.PI * 0.32, 0]}>
          {(() => {
            const [kW, kH] = keychainPrintSize;
            const slabW = kW + 0.18;
            const slabH = kH + 0.24;
            const grommetY = slabH / 2 - 0.12;
            const hardwareColor = finishLower.includes('steel')
              ? palette.inkMuted
              : palette.inkSecondary;

            return (
              <>
                <mesh castShadow receiveShadow>
                  <boxGeometry args={[slabW, slabH, 0.18]} />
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
                  <planeGeometry args={[kW, kH]} />
                  <meshStandardMaterial map={artworkTexture} roughness={0.18} />
                </mesh>
                <mesh position={[0, -0.04, -0.02]} rotation={[0, Math.PI, 0]}>
                  <planeGeometry args={[kW, kH]} />
                  <meshStandardMaterial map={artworkTexture} roughness={0.18} />
                </mesh>
                <mesh position={[0, grommetY, 0]}>
                  <cylinderGeometry args={[0.09, 0.09, 0.2, 24]} />
                  <meshStandardMaterial
                    color={hardwareColor}
                    metalness={0.88}
                    roughness={0.2}
                  />
                </mesh>
                <mesh position={[0, grommetY + 0.24, 0]} rotation={[0, Math.PI / 2, 0]}>
                  <torusGeometry args={[0.16, 0.032, 12, 28]} />
                  <meshStandardMaterial
                    color={hardwareColor}
                    metalness={0.9}
                    roughness={0.18}
                  />
                </mesh>
                <mesh position={[0, grommetY + 0.62, 0]}>
                  <torusGeometry args={[0.32, 0.042, 16, 40]} />
                  <meshStandardMaterial
                    color={hardwareColor}
                    metalness={0.9}
                    roughness={0.18}
                  />
                </mesh>
              </>
            );
          })()}
        </group>
      ) : null}
    </group>
  );
}
