'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import {
  ContactShadows,
  Environment,
  Lightformer,
  OrbitControls,
} from '@react-three/drei';
import type { ModelType } from '@/lib/data/types';
import { getPaletteSafe } from '@/components/three/textureUtils';
import { Product3DMesh } from '@/components/three/ProductModels';

interface Product3DCanvasProps {
  modelType: ModelType;
  modelUrl?: string;
  modelPrintAspect?: number | null;
  imageUrl: string;
  selectedFinish?: string;
  selectedColorHex?: string;
  selectedVariantName?: string;
  autoRotate?: boolean;
  className?: string;
}

/**
 * Sunlit architectural photography studio WebGL stage with soft overhead softbox lighting
 * and grounded floor shadows against the warm light plinth.
 */
export function Product3DCanvas({
  modelType,
  modelUrl,
  modelPrintAspect,
  imageUrl,
  selectedFinish,
  selectedColorHex,
  selectedVariantName,
  autoRotate = true,
  className,
}: Product3DCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(true);
  const palette = useMemo(() => getPaletteSafe(), []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) {
          setIsVisible(entry.isIntersecting);
        }
      },
      { threshold: 0.05 },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={containerRef} className={className}>
      <Canvas
        shadows
        dpr={[1, 2]}
        frameloop={isVisible ? 'always' : 'demand'}
        camera={{ position: [0, 0.55, 5.1], fov: 36 }}
        gl={{ antialias: true, alpha: true }}
      >
        {/* Soft Daylight Photography Studio Rig */}
        <ambientLight intensity={0.9} color={palette.pure} />
        <directionalLight
          position={[4, 7, 5]}
          intensity={1.35}
          color={palette.pure}
          castShadow
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
        />
        <directionalLight
          position={[-5, 3, -3]}
          intensity={0.65}
          color={palette.paper}
        />

        {/* Clean White Softbox Reflection Dome (zero external HDR fetch) */}
        <Environment resolution={256}>
          <Lightformer
            form="rect"
            intensity={2.6}
            color={palette.pure}
            scale={[7, 4, 1]}
            position={[0, 5, 4]}
            target={[0, 0, 0]}
          />
          <Lightformer
            form="rect"
            intensity={1.5}
            color={palette.paper}
            scale={[5, 6, 1]}
            position={[5, 2, 0]}
            target={[0, 0, 0]}
          />
          <Lightformer
            form="rect"
            intensity={1.3}
            color={palette.surface}
            scale={[5, 6, 1]}
            position={[-5, 2, 0]}
            target={[0, 0, 0]}
          />
        </Environment>

        <Product3DMesh
          modelType={modelType}
          modelUrl={modelUrl}
          modelPrintAspect={modelPrintAspect}
          imageUrl={imageUrl}
          selectedFinish={selectedFinish}
          selectedColorHex={selectedColorHex}
          selectedVariantName={selectedVariantName}
          autoRotate={autoRotate}
        />

        <ContactShadows
          position={[0, -1.78, 0]}
          opacity={0.22}
          scale={7.2}
          blur={2.8}
          far={4}
          color={palette.ink}
        />

        <OrbitControls
          enablePan={false}
          minDistance={3.2}
          maxDistance={8.5}
          minPolarAngle={Math.PI / 5}
          maxPolarAngle={Math.PI * 0.72}
        />
      </Canvas>
    </div>
  );
}
