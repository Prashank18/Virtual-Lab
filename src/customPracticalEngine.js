export const BRANCHES = [
  { id: "physics", label: "Physics", subjects: ["Mechanics", "Waves", "Thermodynamics"] },
  { id: "electrical", label: "Electrical Engineering", subjects: ["Circuit Theory", "Electronics", "Power Systems"] },
  { id: "mechanical", label: "Mechanical Engineering", subjects: ["Mechanics", "Machine Design", "Thermodynamics"] },
  { id: "chemistry", label: "Chemistry", subjects: ["Physical Chemistry", "Materials", "Process Engineering"] },
  { id: "computer", label: "Computer Science", subjects: ["Algorithms", "Data Structures", "Computer Systems"] },
];

const TEMPLATES = {
  projectile: {
    label: "Projectile motion", category: "Kinematics", diagramId: "projectile-motion",
    formula: "x = v₀ cos(θ)t; y = h₀ + v₀ sin(θ)t − ½gt²",
    apparatus: "Virtual launcher, adjustable launch speed and angle, gravity control, trajectory plot, and digital observation table.",
    theory: "The validated ideal projectile template resolves initial velocity into horizontal and vertical components. It neglects aerodynamic drag; observations are calculated model samples.",
    observationPlan: ["Time", "Horizontal position", "Vertical position"],
    objective: "Investigate how launch speed, launch angle, and release height affect a projectile trajectory in the ideal model.",
    procedure: ["Record the selected launch speed, angle, gravity, and release height.", "Run the trajectory model to its calculated landing point.", "Use the generated position samples and graph as simulated observations.", "Change one input at a time and compare the calculated range and peak height."],
    precautions: "Keep SI units consistent. The model neglects air resistance and is not a physical measurement.",
    viva: [["Which velocity component stays constant in this model?", "The horizontal component, because aerodynamic drag is omitted."], ["What affects vertical velocity?", "The selected gravitational acceleration."], ["What does the trajectory graph show?", "Position samples calculated by the selected model and parameters."], ["Why may a real trajectory differ?", "Drag, spin, wind, and launch variation are omitted."], ["How is initial velocity resolved?", "Into horizontal and vertical components using the launch angle."]],
    params: [
      { key: "velocity", label: "Initial velocity", min: 5, max: 45, step: 1, value: 20, unit: "m/s" },
      { key: "angle", label: "Launch angle", min: 10, max: 80, step: 1, value: 45, unit: "°" },
      { key: "gravity", label: "Gravity", min: 1.6, max: 20, step: 0.01, value: 9.81, unit: "m/s²" },
      { key: "height", label: "Initial height", min: 0, max: 30, step: 0.5, value: 0, unit: "m" },
    ],
  },
  circuit: {
    label: "Ohm's law circuit", category: "Electrical circuits", diagramId: "ohms-law",
    formula: "V = IR; P = VI",
    apparatus: "Ideal DC source, ideal resistor, virtual connecting leads, current-voltage graph, and observation table.",
    theory: "The ideal resistive template calculates current from source voltage and resistance. Its calculated samples are model outputs, not measurements from physical components.",
    observationPlan: ["Voltage", "Current"],
    objective: "Study the voltage-current relationship of an ideal resistor while varying source voltage or resistance.",
    procedure: ["Set the source voltage and resistance.", "Run the ideal circuit calculation.", "Inspect the voltage-current observation samples and graph.", "Vary one input and compare the calculated current and power."],
    precautions: "Use positive resistance values and consistent units. The model omits component tolerance, heating, and source impedance.",
    viva: [["State Ohm's law.", "For an ideal ohmic component, voltage equals current multiplied by resistance."], ["How is current calculated?", "By dividing source voltage by resistance."], ["What is the unit of resistance?", "The ohm."], ["How is electrical power calculated here?", "As voltage multiplied by current."], ["Are these physical measurements?", "No, they are calculated outputs from an ideal model."]],
    params: [
      { key: "voltage", label: "Source voltage", min: 1, max: 24, step: 0.5, value: 9, unit: "V" },
      { key: "resistance", label: "Resistance", min: 100, max: 10000, step: 100, value: 1000, unit: "Ω" },
    ],
  },
  pendulum: {
    label: "Simple pendulum", category: "Oscillations", diagramId: "simple-pendulum",
    formula: "T ≈ 2π√(L/g); x(t) = Lθ₀ cos(2πt/T)",
    apparatus: "Virtual pivot, light string, bob, length and release-angle controls, period calculation, and displacement graph.",
    theory: "The small-angle ideal pendulum template calculates period from length and gravitational acceleration, then samples a harmonic displacement approximation.",
    observationPlan: ["Time", "Displacement"],
    objective: "Investigate the effect of pendulum length on the calculated period and displacement.",
    procedure: ["Record length, release angle, and gravitational acceleration.", "Run the oscillation model for two cycles.", "Record the generated displacement samples and calculated period.", "Change length while holding other settings fixed."],
    precautions: "The period relationship is a small-angle approximation. The ideal model omits pivot friction and air resistance.",
    viva: [["What determines the ideal small-angle period?", "Pendulum length and gravitational acceleration."], ["Does bob mass affect the ideal period?", "No, mass does not appear in the ideal relationship."], ["What is one complete oscillation?", "A return to the same position and direction of motion."], ["Why is the small-angle condition used?", "It supports the harmonic approximation to the restoring motion."], ["What does the graph show?", "Calculated displacement samples over time."]],
    params: [
      { key: "length", label: "Pendulum length", min: 0.3, max: 3, step: 0.05, value: 1.2, unit: "m" },
      { key: "angle", label: "Release angle", min: 5, max: 35, step: 1, value: 15, unit: "°" },
      { key: "gravity", label: "Gravity", min: 1.6, max: 20, step: 0.01, value: 9.81, unit: "m/s²" },
    ],
  },
  wave: {
    label: "Sinusoidal wave", category: "Waves", diagramId: "wave-motion",
    formula: "y(t) = A sin(2πft)",
    apparatus: "Waveform visualizer, amplitude and frequency controls, time axis, and digital observation table.",
    theory: "This validated single-point harmonic template calculates sinusoidal displacement from selected amplitude and frequency. It does not infer a propagation speed or wavelength.",
    observationPlan: ["Time", "Displacement at one point"],
    objective: "Observe how amplitude and frequency change a calculated sinusoidal displacement signal.",
    procedure: ["Set amplitude and frequency.", "Run the waveform model.", "Record displacement samples against time.", "Change one setting and compare the resulting trace."],
    precautions: "This template models oscillation at one point. Do not infer wavelength or wave speed because no propagation model is active.",
    viva: [["What does amplitude represent?", "The maximum displacement from equilibrium in the model."], ["What is frequency?", "The number of cycles per unit time."], ["What is the period-frequency relationship?", "Period is the reciprocal of frequency."], ["Is this a spatial wave profile?", "No, this template shows time variation at one point."], ["Are the samples measured?", "No, they are calculated model outputs."]],
    params: [
      { key: "amplitude", label: "Amplitude", min: 0.2, max: 2.5, step: 0.1, value: 1.2, unit: "units" },
      { key: "frequency", label: "Frequency", min: 0.2, max: 5, step: 0.1, value: 1, unit: "Hz" },
    ],
  },
  gas: {
    label: "Ideal gas state", category: "Thermodynamics", diagramId: "gas-laws",
    formula: "PV = nRT; P = nRT/V",
    apparatus: "Virtual sealed cylinder with a movable piston, temperature and volume controls, ideal-gas state calculator, and graph.",
    theory: "The controlled ideal-gas template calculates pressure for a fixed amount of gas using the ideal-gas equation. It omits non-ideal molecular effects.",
    observationPlan: ["Volume", "Calculated pressure"],
    objective: "Explore the calculated pressure-volume relationship for a fixed amount of ideal gas at selected temperature.",
    procedure: ["Set temperature, gas amount, and sample volume.", "Run the ideal-gas state calculation.", "Inspect calculated pressure samples across the displayed volume range.", "Change temperature and compare the calculated curve."],
    precautions: "Use absolute temperature and SI volume. The template assumes ideal behavior and a fixed amount of gas.",
    viva: [["What relationship is used?", "The ideal-gas state equation PV = nRT."], ["What does n represent?", "Amount of substance in moles."], ["Why use kelvin?", "The gas-law temperature is absolute temperature."], ["What is held constant when plotting this run?", "The selected temperature and amount of gas."], ["Does the model include real-gas effects?", "No, it is an ideal-gas approximation."]],
    params: [
      { key: "temperature", label: "Temperature", min: 250, max: 400, step: 1, value: 300, unit: "K" },
      { key: "volume", label: "Sample volume", min: 1, max: 10, step: 0.1, value: 5, unit: "L" },
      { key: "moles", label: "Amount of gas", min: 0.001, max: 0.05, step: 0.001, value: 0.01, unit: "mol" },
    ],
  },
  ph: {
    label: "pH and hydrogen-ion concentration", category: "Chemistry", diagramId: "ph-measurement",
    formula: "pH = −log₁₀[H⁺]; [H⁺] = 10⁻ᵖᴴ mol/L",
    apparatus: "Virtual pH scale, adjustable pH input, concentration calculator, and pH-to-concentration graph.",
    theory: "This safe conceptual model converts a selected pH value to hydrogen-ion concentration using the logarithmic pH definition. It does not represent a physical sample.",
    observationPlan: ["Selected pH", "Calculated hydrogen-ion concentration"],
    objective: "Relate selected pH values to calculated hydrogen-ion concentration on a logarithmic scale.",
    procedure: ["Select a pH value.", "Run the concentration calculation.", "Compare the calculated concentration with the graph.", "Change pH and note the order-of-magnitude change."],
    precautions: "The output is a conceptual calculation, not a pH measurement or chemical-handling procedure.",
    viva: [["What does pH describe?", "A logarithmic measure related to hydrogen-ion activity; this idealized template uses concentration."], ["What is the simplified concentration relation used here?", "Hydrogen-ion concentration is calculated as 10 to the power of negative pH mol/L."], ["What happens to concentration when pH rises by one?", "In this simplified relation, concentration becomes one tenth."], ["Is a real sample measured?", "No, the value is selected by the student."], ["What does the graph represent?", "Calculated concentration across the pH range."]],
    params: [
      { key: "pH", label: "Selected pH", min: 0, max: 14, step: 0.1, value: 7, unit: "pH" },
    ],
  },
  sorting: {
    label: "Bubble-sort algorithm", category: "Algorithms", diagramId: "sorting",
    formula: "Worst-case comparisons: n(n − 1)/2",
    apparatus: "Interactive array visualizer, deterministic input sequence, comparison counter, and observation table.",
    theory: "The validated bubble-sort template compares adjacent array values and swaps out-of-order pairs. The recorded counts come from the current input sequence.",
    observationPlan: ["Sorted index", "Sorted item value"],
    objective: "Trace adjacent comparisons and swaps as bubble sort orders a generated integer sequence.",
    procedure: ["Choose the input size.", "Run the sorting visualizer.", "Record the initial/final sequence and operation counts.", "Change input size and compare the observed counts."],
    precautions: "The input is generated by a deterministic local rule. Counts apply only to the displayed sequence and implementation.",
    viva: [["What does bubble sort compare?", "Adjacent elements in the sequence."], ["When does a swap occur?", "When the adjacent pair is out of order."], ["What does a pass do?", "It moves a largest remaining value toward the end."], ["Are operation counts generated from this run?", "Yes, the template counts comparisons and swaps while sorting its current sequence."], ["What is the algorithm's typical worst-case order?", "Quadratic in the number of items."]],
    params: [
      { key: "size", label: "Sequence size", min: 5, max: 24, step: 1, value: 12, unit: "items" },
    ],
  },
  gear: {
    label: "Gear ratio", category: "Machine design", diagramId: "gear-mechanism",
    formula: "ω₂/ω₁ = N₁/N₂ (ideal external gear pair)",
    apparatus: "Two meshing ideal gears, driver/driven tooth-count controls, rotational-speed input, and speed-ratio display.",
    theory: "For an ideal external gear pair, the speed ratio is inversely related to tooth count and the output rotation direction is opposite the driver.",
    observationPlan: ["Time", "Driver angle", "Driven angle"],
    objective: "Calculate the speed ratio and output speed for an ideal pair of meshing gears.",
    procedure: ["Set driver and driven tooth counts.", "Set input rotational speed.", "Run the ideal ratio calculation.", "Vary one tooth count and compare output speed."],
    precautions: "The model omits backlash, friction, elastic deformation, and tooth failure. Tooth counts must be positive.",
    viva: [["How does output speed relate to tooth counts?", "It is inversely proportional to the driven-to-driver tooth-count ratio."], ["What happens to direction in an external gear pair?", "The gears rotate in opposite directions."], ["What does the ratio model omit?", "Losses, backlash, and deformation."], ["What is the driver gear?", "The gear receiving the input rotation."], ["Are gear speeds measured?", "No, they are calculated from the selected ideal tooth counts."]],
    params: [
      { key: "driverTeeth", label: "Driver teeth", min: 10, max: 80, step: 1, value: 20, unit: "teeth" },
      { key: "drivenTeeth", label: "Driven teeth", min: 10, max: 120, step: 1, value: 40, unit: "teeth" },
      { key: "inputRPM", label: "Input speed", min: 10, max: 300, step: 5, value: 60, unit: "rpm" },
    ],
  },
};

const normalize = (text) => String(text ?? "").normalize("NFKD").toLowerCase();

function chooseTemplate(text) {
  if (/\b(titration|kirchhoff|hooke'?s law|stress.?strain|newton'?s laws?)\b/.test(text)) return null;
  const rules = [
    ["projectile", /\b(projectile|trajectory|launch angle|launched object|ballistic)\b/],
    ["circuit", /\b(ohm'?s law|ohmic resistor|resistor circuit|resistance.?voltage|voltage.?current relationship)\b/],
    ["pendulum", /\b(pendulum|simple harmonic oscillator)\b/],
    ["wave", /\b(wave motion|sinusoidal wave|sinusoid(?:al)? signal)\b/],
    ["gas", /\b(ideal gas|gas law|pressure.?volume|boyle|charles law)\b/],
    ["ph", /\b(ph\b|acidity|hydrogen.?ion|titration)\b/],
    ["sorting", /\b(sort|sorting|bubble sort|array order)\b/],
    ["gear", /\b(gear|gearbox|tooth ratio|speed ratio)\b/],
  ];
  return rules.find(([, pattern]) => pattern.test(text))?.[0] ?? null;
}

function extractSection(text, labelPattern) {
  const lines = String(text ?? "").split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const start = lines.findIndex((line) => labelPattern.test(line));
  if (start < 0) return "";
  const first = lines[start].replace(labelPattern, "").replace(/^[:\s-]+/, "").trim();
  const sectionLines = first ? [first] : [];
  const endPattern = /^\s*(aim|objective|apparatus|materials|equipment|theory|principle|formula|equation|procedure|steps|observations?|result|conclusion|precautions|viva)\b\s*[:.-]?/i;
  for (let i = start + 1; i < lines.length && sectionLines.length < 8; i += 1) {
    if (endPattern.test(lines[i])) break;
    sectionLines.push(lines[i]);
  }
  return sectionLines.join(" ").slice(0, 700);
}

export function analyzeCustomExperiment({ title, description, branch, subject, sourceText = "" }) {
  const combined = normalize(`${title}\n${description}\n${sourceText}`);
  const templateId = chooseTemplate(combined);
  const template = templateId ? TEMPLATES[templateId] : null;
  const extractedApparatus = extractSection(sourceText, /^\s*(?:apparatus|required apparatus|materials|equipment)\b\s*[:.-]?/i);
  const extractedFormula = extractSection(sourceText, /^\s*(?:formula|equation|governing equation|relationship)\b\s*[:.-]?/i);
  const extractedProcedure = extractSection(sourceText, /^\s*(?:procedure|steps|method)\b\s*[:.-]?/i);
  const detectedParameters = [...new Set((normalize(sourceText).match(/\b(velocity|speed|angle|height|gravity|voltage|current|resistance|capacitance|length|frequency|amplitude|temperature|pressure|volume|mass|concentration|pH|teeth|rpm|sequence size)\b/g) ?? []))];
  const inferredCategory = template?.category
    ?? (branch === "computer" ? "Computer systems" : branch === "chemistry" ? "Materials and processes" : "Engineering study");
  const experimentTitle = String(title ?? "").trim() || String(description ?? "").trim().split(/[.!?\n]/)[0].slice(0, 90) || "Custom practical";
  const unsupportedAim = `Develop a guided theoretical study of ${experimentTitle.toLowerCase()} using the source description and instructor-approved references.`;
  return {
    title: experimentTitle,
    branch,
    subject,
    category: inferredCategory,
    templateId,
    simulationAvailable: Boolean(template),
    simulationLabel: template?.label ?? "Guided theory only",
    diagramId: template?.diagramId ?? "generic-theory",
    objective: template?.objective ?? unsupportedAim,
    theory: template?.theory ?? "No compatible validated calculation template was identified. This activity is limited to reviewing the supplied theory and recording student-authored notes; no simulation or numerical result will be generated.",
    apparatus: extractedApparatus || template?.apparatus || "Student-selected references, engineering notebook, and any instructor-approved non-hazardous teaching materials. No apparatus list is inferred from incomplete source text.",
    formula: template?.formula ?? (extractedFormula ? `Source formula (unverified): ${extractedFormula}` : "No formula inferred. Add only an equation verified against the course reference or source document."),
    procedure: template?.procedure ?? (extractedProcedure ? [extractedProcedure] : [
      "Review the supplied description and consult the relevant course reference.",
      "Identify variables, assumptions, units, and any missing information.",
      "Draw a labelled theoretical schematic and write down the governing relationship only after verifying it.",
      "Record instructor-approved observations or calculations in the notebook; this page generates no simulated measurements.",
    ]),
    precautions: template?.precautions ?? "No physical procedure or numerical result is generated for this unsupported activity. Verify all formulas and safety requirements with an instructor before any laboratory work.",
    viva: template?.viva ?? [
      ["What should be checked before using a formula?", "Verify the equation, assumptions, units, and applicability against an authoritative course reference."],
      ["Does this activity provide a working simulation?", "No validated simulation template was identified for this description."],
      ["Can the guided page create observations?", "No; it does not invent experimental or simulated observations."],
      ["How should apparatus be selected?", "Use the apparatus specified by an instructor-approved practical manual."],
      ["What is the next step?", "Refine the description or select a supported template from the builder."],
    ],
    params: template?.params ?? [],
    parameterCandidates: template?.params?.map((item) => item.label) ?? detectedParameters,
    expectedObservations: template?.observationPlan ?? ["No observations inferred; record only verified student or instructor-provided data."],
    graphRequirements: template ? `Plot ${template.observationPlan.slice(0, 2).join(" against ")} using generated model samples.` : "No graph generated without a validated numerical model.",
    diagramRequirements: template ? `Labelled ${template.label} schematic.` : "Concept map only; no physical apparatus schematic is inferred.",
    extractedFormula: extractedFormula || "",
    sourceText: String(sourceText).slice(0, 18000),
    analysisMode: "curated-local",
  };
}

export function createCustomPractical(analysis, source = "prompt") {
  const now = new Date().toISOString();
  return {
    id: `custom-${globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`}`,
    ...analysis,
    source,
    createdAt: now,
    updatedAt: now,
    status: "ready",
    completedAt: null,
    run: null,
  };
}

const round = (number, digits = 4) => Number(number.toFixed(digits));

export function simulateCustomPractical(practical, values) {
  const p = values;
  if (practical.templateId === "projectile") {
    const theta = p.angle * Math.PI / 180;
    const vx = p.velocity * Math.cos(theta);
    const vy = p.velocity * Math.sin(theta);
    const time = (vy + Math.sqrt(vy ** 2 + 2 * p.gravity * p.height)) / p.gravity;
    const points = Array.from({ length: 41 }, (_, index) => {
      const t = time * index / 40;
      return { t: round(t, 3), x: round(vx * t, 3), y: round(Math.max(0, p.height + vy * t - 0.5 * p.gravity * t ** 2), 3) };
    });
    return { points, graphKey: "y", graphLabel: "Height (m)", duration: 4, metrics: [["Range", `${round(vx * time, 2)} m`], ["Peak height", `${round(p.height + vy ** 2 / (2 * p.gravity), 2)} m`], ["Flight time", `${round(time, 2)} s`]], formula: practical.formula };
  }
  if (practical.templateId === "circuit") {
    const points = Array.from({ length: 21 }, (_, index) => {
      const voltage = p.voltage * index / 20;
      return { voltage: round(voltage, 3), current: round(voltage / p.resistance, 6) };
    });
    return { points, graphKey: "current", graphLabel: "Current (A)", duration: 3, metrics: [["Current", `${round(p.voltage / p.resistance * 1000, 3)} mA`], ["Power", `${round(p.voltage ** 2 / p.resistance * 1000, 3)} mW`], ["Resistance", `${p.resistance} Ω`]], formula: practical.formula };
  }
  if (practical.templateId === "pendulum") {
    const period = 2 * Math.PI * Math.sqrt(p.length / p.gravity);
    const theta = p.angle * Math.PI / 180;
    const points = Array.from({ length: 41 }, (_, index) => {
      const t = period * 2 * index / 40;
      return { t: round(t, 3), displacement: round(p.length * theta * Math.cos(2 * Math.PI * t / period), 4) };
    });
    return { points, graphKey: "displacement", graphLabel: "Angular-equivalent displacement", duration: 4, metrics: [["Period", `${round(period, 3)} s`], ["Length", `${p.length} m`], ["Release angle", `${p.angle}°`]], formula: practical.formula };
  }
  if (practical.templateId === "wave") {
    const duration = 2 / p.frequency;
    const points = Array.from({ length: 41 }, (_, index) => {
      const t = duration * index / 40;
      return { t: round(t, 3), displacement: round(p.amplitude * Math.sin(2 * Math.PI * p.frequency * t), 4) };
    });
    return { points, graphKey: "displacement", graphLabel: "Displacement (units)", duration: 4, metrics: [["Amplitude", `${p.amplitude} units`], ["Frequency", `${p.frequency} Hz`], ["Period", `${round(1 / p.frequency, 3)} s`]], formula: practical.formula };
  }
  if (practical.templateId === "gas") {
    const R = 8.314462618;
    const pressureKpa = p.moles * R * p.temperature / (p.volume / 1000) / 1000;
    const points = Array.from({ length: 31 }, (_, index) => {
      const volumeL = 1 + index * 0.3;
      const pressure = p.moles * R * p.temperature / (volumeL / 1000) / 1000;
      return { volume: round(volumeL, 2), pressure: round(pressure, 3) };
    });
    return { points, graphKey: "pressure", graphLabel: "Pressure (kPa)", duration: 3, metrics: [["Pressure at selected volume", `${round(pressureKpa, 2)} kPa`], ["Temperature", `${p.temperature} K`], ["Amount", `${p.moles} mol`]], formula: practical.formula };
  }
  if (practical.templateId === "ph") {
    const concentration = 10 ** -p.pH;
    const points = Array.from({ length: 29 }, (_, index) => {
      const ph = index * 0.5;
      return { pH: round(ph, 1), hydrogenIonConcentration: Number((10 ** -ph).toExponential(3)) };
    });
    return { points, graphKey: "hydrogenIonConcentration", graphLabel: "[H⁺] (mol/L)", duration: 3, metrics: [["Selected pH", `${p.pH}`], ["Calculated [H⁺]", `${concentration.toExponential(3)} mol/L`]], formula: practical.formula };
  }
  if (practical.templateId === "sorting") {
    const values = Array.from({ length: p.size }, (_, index) => ((index * 17 + 29) % 41) + 8);
    const result = [...values];
    let comparisons = 0;
    let swaps = 0;
    for (let end = result.length - 1; end > 0; end -= 1) {
      for (let i = 0; i < end; i += 1) {
        comparisons += 1;
        if (result[i] > result[i + 1]) {
          [result[i], result[i + 1]] = [result[i + 1], result[i]];
          swaps += 1;
        }
      }
    }
    const points = result.map((value, index) => ({ t: index, value }));
    return { points, graphKey: "value", graphLabel: "Sorted item value", duration: 3, metrics: [["Input sequence", values.join(", ")], ["Sorted sequence", result.join(", ")], ["Comparisons", `${comparisons}`], ["Swaps", `${swaps}`]], formula: practical.formula, initialValues: values };
  }
  if (practical.templateId === "gear") {
    const outputRPM = p.inputRPM * p.driverTeeth / p.drivenTeeth;
    const points = Array.from({ length: 21 }, (_, index) => {
      const t = index / 20;
      return { t: round(t, 2), driverAngle: round(360 * p.inputRPM / 60 * t, 2), drivenAngle: round(-360 * outputRPM / 60 * t, 2) };
    });
    return { points, graphKey: "drivenAngle", graphLabel: "Driven rotation (degrees)", duration: 3, metrics: [["Ideal speed ratio", `${round(p.driverTeeth / p.drivenTeeth, 4)}`], ["Output speed", `${round(outputRPM, 2)} rpm`], ["Direction", "Opposite to driver"]], formula: practical.formula };
  }
  return null;
}

export function initialCustomParameters(practical) {
  return Object.fromEntries((practical.params ?? []).map((parameter) => [parameter.key, parameter.value]));
}
