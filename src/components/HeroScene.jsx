import { Suspense, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Environment, Float, ContactShadows } from '@react-three/drei';

function SculpturalCore() {
  const group = useRef();
  const ringA = useRef();
  const ringB = useRef();
  useFrame((state, delta) => {
    if (group.current) group.current.rotation.y += delta * 0.12;
    if (ringA.current) ringA.current.rotation.x += delta * 0.16;
    if (ringB.current) ringB.current.rotation.z -= delta * 0.11;
  });
  return <group ref={group}>
    <Float speed={1.15} rotationIntensity={0.12} floatIntensity={0.24}>
      <mesh>
        <icosahedronGeometry args={[1.12, 5]} />
        <meshPhysicalMaterial color="#9d9c7b" metalness={0.72} roughness={0.19} clearcoat={1} clearcoatRoughness={0.08} />
      </mesh>
      <mesh scale={1.015}>
        <icosahedronGeometry args={[1.12, 3]} />
        <meshBasicMaterial color="#e5d6b9" wireframe transparent opacity={0.16} />
      </mesh>
      <mesh ref={ringA} rotation={[1.15, 0.3, 0.2]}>
        <torusGeometry args={[1.48, 0.018, 16, 180]} />
        <meshStandardMaterial color="#d5c29d" metalness={0.92} roughness={0.2} />
      </mesh>
      <mesh ref={ringB} rotation={[0.2, 1.1, 0.8]}>
        <torusGeometry args={[1.7, 0.009, 12, 180]} />
        <meshStandardMaterial color="#e9e0cc" metalness={0.9} roughness={0.24} />
      </mesh>
      <mesh position={[0.9, 0.75, 0.65]}>
        <sphereGeometry args={[0.075, 32, 32]} />
        <meshStandardMaterial color="#f0dfbb" metalness={0.85} roughness={0.12} emissive="#8d7754" emissiveIntensity={0.28} />
      </mesh>
    </Float>
  </group>;
}

export default function HeroScene() {
  return <div className="hero-scene" aria-hidden="true">
    <Canvas dpr={[1, 1.5]} camera={{ position: [0, 0, 5.6], fov: 34 }} gl={{ alpha: true, antialias: true, powerPreference: 'low-power' }}>
      <Suspense fallback={null}>
        <ambientLight intensity={1.25} />
        <directionalLight position={[4, 5, 5]} intensity={2.1} color="#fff0d6" />
        <pointLight position={[-3, -1, 2]} intensity={1.4} color="#9daa8c" />
        <SculpturalCore />
        <Environment preset="studio" />
        <ContactShadows position={[0, -2, 0]} opacity={0.24} scale={5} blur={2.8} far={4} />
      </Suspense>
    </Canvas>
  </div>;
}