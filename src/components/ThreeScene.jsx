import { Canvas, useFrame } from "@react-three/fiber";
import { Suspense, useRef } from "react";

function Mechanism({ running, speed }) {
  const firstGear = useRef();
  const secondGear = useRef();
  useFrame((_, delta) => {
    if (running) {
      if (firstGear.current) firstGear.current.rotation.z += delta * speed * 0.7;
      if (secondGear.current) secondGear.current.rotation.z -= delta * speed * 0.525;
    }
  });

  return (
    <group rotation={[0.35, 0.2, 0]}>
      <group ref={firstGear} position={[-0.72, 0, 0]}>
        <mesh castShadow rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.58, 0.58, 0.16, 12]} />
          <meshStandardMaterial color="#d9a56d" metalness={0.65} roughness={0.3} />
        </mesh>
        {Array.from({ length: 12 }, (_, i) => {
          const angle = (i / 12) * Math.PI * 2;
          return <mesh key={i} position={[Math.cos(angle) * 0.59, Math.sin(angle) * 0.59, 0]} rotation={[0, 0, angle]}><boxGeometry args={[0.17, 0.16, 0.16]} /><meshStandardMaterial color="#d9a56d" metalness={0.65} roughness={0.3} /></mesh>;
        })}
        <mesh position={[0, 0, 0.1]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.2, 0.2, 0.17, 32]} />
          <meshStandardMaterial color="#142a33" metalness={0.65} roughness={0.25} />
        </mesh>
      </group>
      <group ref={secondGear} position={[0.62, 0, 0]}>
        <mesh castShadow rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.84, 0.84, 0.16, 16]} />
          <meshStandardMaterial color="#6fc8b6" metalness={0.62} roughness={0.28} />
        </mesh>
        {Array.from({ length: 16 }, (_, i) => {
          const angle = (i / 16) * Math.PI * 2;
          return <mesh key={i} position={[Math.cos(angle) * 0.84, Math.sin(angle) * 0.84, 0]} rotation={[0, 0, angle]}><boxGeometry args={[0.16, 0.14, 0.16]} /><meshStandardMaterial color="#6fc8b6" metalness={0.62} roughness={0.28} /></mesh>;
        })}
        <mesh position={[0, 0, 0.1]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.24, 0.24, 0.17, 32]} />
          <meshStandardMaterial color="#142a33" metalness={0.65} roughness={0.25} />
        </mesh>
      </group>
      <mesh position={[0, -0.02, -0.35]}>
        <boxGeometry args={[2.65, 0.12, 0.18]} />
        <meshStandardMaterial color="#43535a" metalness={0.45} roughness={0.42} />
      </mesh>
    </group>
  );
}

export default function ThreeScene({ running, speed }) {
  return (
    <Canvas camera={{ position: [0, 0.5, 4.3], fov: 42 }} dpr={[1, 1.5]} shadows>
      <color attach="background" args={["#101a20"]} />
      <ambientLight intensity={1.6} />
      <directionalLight position={[3, 4, 5]} intensity={3} castShadow />
      <Suspense fallback={null}>
        <Mechanism running={running} speed={speed} />
      </Suspense>
    </Canvas>
  );
}
