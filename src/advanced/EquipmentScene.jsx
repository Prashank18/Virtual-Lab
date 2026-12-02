import { Canvas, useThree } from "@react-three/fiber";
import { Suspense, useEffect } from "react";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

function OrbitRig({ resetToken }) {
  const { camera, gl } = useThree();
  useEffect(() => {
    const controls = new OrbitControls(camera, gl.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 3;
    controls.maxDistance = 9;
    controls.target.set(0, 0.2, 0);
    camera.position.set(3.2, 2.3, 4.5);
    controls.update();
    return () => controls.dispose();
  }, [camera, gl, resetToken]);
  return null;
}

function Part({ name, selected, onSelect, color, geometry, position = [0, 0, 0], rotation = [0, 0, 0], scale }) {
  return (
    <mesh
      position={position}
      rotation={rotation}
      scale={scale}
      castShadow
      receiveShadow
      onClick={(event) => { event.stopPropagation(); onSelect(name); }}
    >
      {geometry}
      <meshStandardMaterial color={selected ? "#f0bc75" : color} metalness={0.48} roughness={0.34} />
    </mesh>
  );
}

function MotorModel({ selected, onSelect, generator = false }) {
  const copper = generator ? "#cb8e61" : "#66c8b7";
  return (
    <group rotation={[0.04, 0.2, 0]}>
      <Part name={generator ? "Stator housing" : "Motor casing"} selected={selected === (generator ? "Stator housing" : "Motor casing")} onSelect={onSelect} color="#637782" geometry={<cylinderGeometry args={[0.78, 0.78, 1.55, 32, 1, true]} />} rotation={[Math.PI / 2, 0, 0]} />
      <Part name={generator ? "Field winding" : "Stator winding"} selected={selected === (generator ? "Field winding" : "Stator winding")} onSelect={onSelect} color={copper} geometry={<torusGeometry args={[0.58, 0.1, 12, 48]} />} position={[0, 0, 0.35]} />
      <Part name={generator ? "Rotor" : "Armature"} selected={selected === (generator ? "Rotor" : "Armature")} onSelect={onSelect} color="#d5a560" geometry={<cylinderGeometry args={[0.28, 0.28, 1.25, 24]} />} rotation={[Math.PI / 2, 0, 0]} />
      <Part name="Shaft" selected={selected === "Shaft"} onSelect={onSelect} color="#c8d6d4" geometry={<cylinderGeometry args={[0.075, 0.075, 2.2, 16]} />} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.45]} />
      <Part name={generator ? "Brush contacts" : "Commutator"} selected={selected === (generator ? "Brush contacts" : "Commutator")} onSelect={onSelect} color="#d38b5b" geometry={<cylinderGeometry args={[0.2, 0.2, 0.28, 20]} />} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -0.62]} />
    </group>
  );
}

function MicroscopeModel({ selected, onSelect }) {
  return (
    <group rotation={[0, 0, -0.12]}>
      <Part name="Base" selected={selected === "Base"} onSelect={onSelect} color="#61777e" geometry={<boxGeometry args={[1.65, 0.18, 1]} />} position={[0.12, -0.92, 0]} />
      <Part name="Arm" selected={selected === "Arm"} onSelect={onSelect} color="#91a6a6" geometry={<boxGeometry args={[0.2, 1.8, 0.28]} />} position={[0.58, -0.05, 0]} rotation={[0, 0, -0.2]} />
      <Part name="Stage" selected={selected === "Stage"} onSelect={onSelect} color="#4b656c" geometry={<boxGeometry args={[1.1, 0.12, 0.8]} />} position={[-0.05, -0.12, 0]} />
      <Part name="Objective lens" selected={selected === "Objective lens"} onSelect={onSelect} color="#79bfd2" geometry={<cylinderGeometry args={[0.12, 0.16, 0.48, 20]} />} position={[-0.17, 0.18, 0]} />
      <Part name="Eyepiece" selected={selected === "Eyepiece"} onSelect={onSelect} color="#63b9c7" geometry={<cylinderGeometry args={[0.15, 0.18, 0.58, 24]} />} position={[-0.48, 0.8, 0]} rotation={[0, 0, 0.23]} />
      <Part name="Coarse focus knob" selected={selected === "Coarse focus knob"} onSelect={onSelect} color="#d9a76c" geometry={<cylinderGeometry args={[0.25, 0.25, 0.12, 28]} />} position={[0.48, -0.22, 0.23]} rotation={[Math.PI / 2, 0, 0]} />
      <Part name="Illuminator" selected={selected === "Illuminator"} onSelect={onSelect} color="#eed18b" geometry={<cylinderGeometry args={[0.16, 0.2, 0.18, 20]} />} position={[-0.15, -0.42, 0]} />
    </group>
  );
}

function GearModel({ selected, onSelect }) {
  const gear = (name, x, radius, teeth, color) => (
    <group key={name} position={[x, 0, 0]}>
      <Part name={name} selected={selected === name} onSelect={onSelect} color={color} geometry={<cylinderGeometry args={[radius, radius, 0.18, teeth]} />} rotation={[Math.PI / 2, 0, 0]} />
      {Array.from({ length: teeth }, (_, index) => {
        const angle = (index / teeth) * Math.PI * 2;
        return <Part key={`${name}-${index}`} name={name} selected={selected === name} onSelect={onSelect} color={color} geometry={<boxGeometry args={[0.17, 0.14, 0.18]} />} position={[x + Math.cos(angle) * (radius + 0.025), Math.sin(angle) * (radius + 0.025), 0]} rotation={[0, 0, angle]} />;
      })}
      <Part name={`${name} hub`} selected={selected === `${name} hub`} onSelect={onSelect} color="#a9bdb8" geometry={<cylinderGeometry args={[0.16, 0.16, 0.24, 24]} />} rotation={[Math.PI / 2, 0, 0]} />
    </group>
  );
  return <group rotation={[0.25, 0.12, 0]}>{gear("Driver gear", -0.7, 0.48, 12, "#67c7b5")}{gear("Driven gear", 0.55, 0.73, 18, "#d7a366")}<Part name="Frame" selected={selected === "Frame"} onSelect={onSelect} color="#52666b" geometry={<boxGeometry args={[2.6, 0.12, 0.2]} />} position={[-0.05, -1, -0.15]} /></group>;
}

function PendulumModel({ selected, onSelect }) {
  return <group rotation={[0.1, 0, -0.32]}>
    <Part name="Support" selected={selected === "Support"} onSelect={onSelect} color="#657b7f" geometry={<boxGeometry args={[1.65, 0.16, 0.22]} />} position={[0, 1, 0]} />
    <Part name="Pivot" selected={selected === "Pivot"} onSelect={onSelect} color="#e0b16f" geometry={<sphereGeometry args={[0.12, 20, 20]} />} position={[0, 0.91, 0]} />
    <Part name="String" selected={selected === "String"} onSelect={onSelect} color="#c6d3cc" geometry={<cylinderGeometry args={[0.025, 0.025, 1.55, 10]} />} position={[0, 0.13, 0]} />
    <Part name="Bob" selected={selected === "Bob"} onSelect={onSelect} color="#65c8b7" geometry={<sphereGeometry args={[0.32, 28, 28]} />} position={[0, -0.68, 0]} />
  </group>;
}

function CircuitModel({ selected, onSelect }) {
  return <group>
    <Part name="Circuit board" selected={selected === "Circuit board"} onSelect={onSelect} color="#20473f" geometry={<boxGeometry args={[2.6, 0.12, 1.55]} />} position={[0, -0.65, 0]} />
    <Part name="Battery" selected={selected === "Battery"} onSelect={onSelect} color="#6ba4d0" geometry={<boxGeometry args={[0.42, 0.6, 0.34]} />} position={[-0.82, -0.25, 0]} />
    <Part name="Resistor" selected={selected === "Resistor"} onSelect={onSelect} color="#d9b27c" geometry={<boxGeometry args={[0.66, 0.23, 0.32]} />} position={[0.1, -0.25, 0]} />
    <Part name="Lamp" selected={selected === "Lamp"} onSelect={onSelect} color="#edc76d" geometry={<sphereGeometry args={[0.26, 22, 22]} />} position={[0.87, -0.24, 0]} />
    <Part name="Positive lead" selected={selected === "Positive lead"} onSelect={onSelect} color="#d87872" geometry={<boxGeometry args={[0.56, 0.045, 0.055]} />} position={[-0.3, -0.1, 0]} />
    <Part name="Return lead" selected={selected === "Return lead"} onSelect={onSelect} color="#70a2ce" geometry={<boxGeometry args={[0.56, 0.045, 0.055]} />} position={[0.43, -0.92, 0]} />
  </group>;
}

const MODEL_PARTS = {
  motor: ["Motor casing", "Stator winding", "Armature", "Commutator", "Shaft"],
  generator: ["Stator housing", "Field winding", "Rotor", "Brush contacts", "Shaft"],
  microscope: ["Eyepiece", "Objective lens", "Stage", "Arm", "Coarse focus knob", "Illuminator", "Base"],
  gears: ["Driver gear", "Driven gear", "Driver gear hub", "Driven gear hub", "Frame"],
  pendulum: ["Support", "Pivot", "String", "Bob"],
  circuit: ["Battery", "Resistor", "Lamp", "Positive lead", "Return lead", "Circuit board"],
};

const MODEL_COMPONENTS = {
  motor: {
    "Motor casing": "Supports and protects the stationary motor assembly.",
    "Stator winding": "Carries current and produces a magnetic field in the motor model.",
    Armature: "The current-carrying rotor assembly that experiences torque in this simplified DC motor.",
    Commutator: "Reverses armature connections each half-turn in a basic brushed DC motor.",
    Shaft: "Transfers rotational motion to an external load.",
  },
  generator: {
    "Stator housing": "Supports the stationary parts of this simplified generator model.",
    "Field winding": "Creates the magnetic field used in the induction demonstration.",
    Rotor: "Rotates relative to the field so magnetic flux linkage changes.",
    "Brush contacts": "Represent the electrical contact path in this simplified machine.",
    Shaft: "Supplies mechanical rotation to the rotor.",
  },
  microscope: {
    Eyepiece: "The viewing lens at the top of the optical tube.",
    "Objective lens": "Forms the primary magnified image near the specimen.",
    Stage: "Supports the slide or specimen under the objective.",
    Arm: "Supports the optical assembly and provides a safe carrying grip on many microscopes.",
    "Coarse focus knob": "Moves the stage or optical assembly substantially for initial focus.",
    Illuminator: "Provides light through or onto the specimen.",
    Base: "Supports the instrument and houses illumination on many designs.",
  },
  gears: {
    "Driver gear": "The input gear that transmits motion to the meshing gear.",
    "Driven gear": "The output gear; tooth counts determine the ideal speed-ratio magnitude.",
    "Driver gear hub": "Connects the input gear to its shaft.",
    "Driven gear hub": "Connects the output gear to its shaft.",
    Frame: "Supports the shafts and maintains gear centre spacing.",
  },
  pendulum: {
    Support: "Provides a fixed reference for the suspension point.",
    Pivot: "The point about which the pendulum swings.",
    String: "Connects the pivot to the bob; effective length ends at the bob's centre of mass.",
    Bob: "The concentrated mass whose oscillation is measured in the ideal model.",
  },
  circuit: {
    Battery: "Provides the electrical potential difference for the idealized circuit.",
    Resistor: "Limits current and dissipates electrical energy.",
    Lamp: "Represents a load that converts electrical energy to light and heat.",
    "Positive lead": "Connects components along the supply side of the model circuit.",
    "Return lead": "Completes the path back to the source in a closed circuit.",
    "Circuit board": "A visual base only; it is not a powered or safety-rated teaching board.",
  },
};

export const equipmentModels = [
  { id: "motor", title: "Electric motor", subtitle: "Simplified brushed DC motor assembly" },
  { id: "generator", title: "Generator", subtitle: "Rotor, field and contact-path concept model" },
  { id: "microscope", title: "Microscope", subtitle: "Optical and support components" },
  { id: "gears", title: "Gear mechanism", subtitle: "External gear pair and support frame" },
  { id: "pendulum", title: "Simple pendulum", subtitle: "Pivot, effective length and bob" },
  { id: "circuit", title: "Basic circuit", subtitle: "Source, resistor, lamp and connecting leads" },
];

export function EquipmentScene({ modelId, selectedPart, onSelectPart, resetToken = 0 }) {
  let model;
  if (modelId === "motor") model = <MotorModel selected={selectedPart} onSelect={onSelectPart} />;
  else if (modelId === "generator") model = <MotorModel selected={selectedPart} onSelect={onSelectPart} generator />;
  else if (modelId === "microscope") model = <MicroscopeModel selected={selectedPart} onSelect={onSelectPart} />;
  else if (modelId === "gears") model = <GearModel selected={selectedPart} onSelect={onSelectPart} />;
  else if (modelId === "pendulum") model = <PendulumModel selected={selectedPart} onSelect={onSelectPart} />;
  else model = <CircuitModel selected={selectedPart} onSelect={onSelectPart} />;

  return (
    <div className="equipment-canvas" aria-label="Interactive 3D equipment model">
      <Canvas camera={{ position: [3.2, 2.3, 4.5], fov: 42 }} dpr={[1, 1.5]} shadows fallback={<div className="equipment-fallback">3D preview is unavailable in this browser. Component descriptions remain available below.</div>}>
        <color attach="background" args={["#0b151c"]} />
        <ambientLight intensity={1.7} />
        <directionalLight position={[4, 5, 4]} intensity={2.5} castShadow />
        <pointLight position={[-3, 2, -3]} intensity={0.7} color="#52c5d1" />
        <Suspense fallback={null}>{model}</Suspense>
        <OrbitRig resetToken={resetToken} />
      </Canvas>
      <span className="equipment-hint">Drag to rotate · scroll to zoom · click a component</span>
    </div>
  );
}

export function getEquipmentParts(modelId) {
  return MODEL_PARTS[modelId] ?? MODEL_PARTS.circuit;
}

export function getEquipmentDescription(modelId, part) {
  return MODEL_COMPONENTS[modelId]?.[part] ?? "Select a component to see its purpose.";
}
