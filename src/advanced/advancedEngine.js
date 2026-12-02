import { findExperiment } from "../data/labs.js";

export const SUPPORTED_CHALLENGE_IDS = [
  "simple-pendulum",
  "ohms-law",
  "gear-mechanism",
  "molarity",
  "sorting",
];

export const challengeBank = [
  {
    id: "pendulum-gravity",
    branch: "physics",
    difficulty: "Beginner",
    experimentId: "simple-pendulum",
    title: "Calibrate local gravity",
    objective: "Use the simulated pendulum period and its length to estimate gravitational acceleration.",
    formula: "g = 4π²L / T²",
    unit: "m/s²",
    tolerance: 5,
    parameters: { length: 1, angle: 10, gravity: 9.81, mass: 0.5 },
    target: ({ model, params }) => (4 * Math.PI ** 2 * params.length) / model.period ** 2,
    value: ({ model }) => `Simulated period: ${model.period.toFixed(3)} s`,
    hint: ["Read the period from the model output.", "Square the period, then divide 4π²L by that value."],
  },
  {
    id: "ohms-resistance",
    branch: "electrical",
    difficulty: "Beginner",
    experimentId: "ohms-law",
    title: "Identify the hidden resistance",
    objective: "Infer the unknown resistor from the simulated supply voltage and current.",
    formula: "R = V / I",
    unit: "Ω",
    tolerance: 3,
    parameters: { voltage: 12, resistance: 1500 },
    target: ({ model, params }) => {
      const currentMilliamp = Number.parseFloat(model.metrics.find(([label]) => label === "Current")?.[1] ?? "0");
      const currentAmp = currentMilliamp / 1000;
      return currentAmp > 0 ? params.voltage / currentAmp : Number.NaN;
    },
    value: ({ model }) => `Supply: ${model.metrics.find(([label]) => label === "Voltage")?.[1]} · Simulated current: ${model.metrics.find(([label]) => label === "Current")?.[1]}`,
    hint: ["Convert milliamps to amps before substituting.", "Divide the supply voltage by the simulated current."],
  },
  {
    id: "gear-ratio",
    branch: "mechanical",
    difficulty: "Intermediate",
    experimentId: "gear-mechanism",
    title: "Set the required speed reduction",
    objective: "A 20-tooth driver turns a 60-tooth driven gear. Find the magnitude of the speed ratio.",
    formula: "speed ratio = driven teeth / driver teeth",
    unit: " : 1",
    tolerance: 0,
    parameters: { driverTeeth: 20, drivenTeeth: 60 },
    target: ({ params }) => params.drivenTeeth / params.driverTeeth,
    value: ({ params }) => `Driver: ${params.driverTeeth} teeth · Driven gear: ${params.drivenTeeth} teeth`,
    hint: ["Use the driven-to-driver tooth-count ratio.", "The larger driven gear rotates more slowly."],
  },
  {
    id: "molarity",
    branch: "chemistry",
    difficulty: "Intermediate",
    experimentId: "molarity",
    title: "Prepare a standard solution",
    objective: "A solution contains 0.30 mol of solute in 0.15 L total solution. Calculate its molarity.",
    formula: "M = n / V",
    unit: "mol/L",
    tolerance: 0,
    parameters: { moles: 0.3, volumeLiters: 0.15 },
    target: ({ params }) => params.moles / params.volumeLiters,
    value: ({ params }) => `Amount: ${params.moles.toFixed(2)} mol · Total volume: ${params.volumeLiters.toFixed(2)} L`,
    hint: ["Molarity uses total solution volume in litres.", "Divide moles of solute by solution volume."],
  },
  {
    id: "sorting-work",
    branch: "computer",
    difficulty: "Beginner",
    experimentId: "sorting",
    title: "Predict the comparison count",
    objective: "Run the bubble-sort model with 6 items and report the comparisons in its completed run.",
    formula: "comparisons = n(n − 1) / 2 for this implementation",
    unit: "comparisons",
    tolerance: 0,
    parameters: { size: 6, speed: 1 },
    target: ({ model }) => model.frames.at(-1)?.comparisons ?? Number.NaN,
    value: ({ model }) => `Completed model run: ${model.frames.at(-1)?.comparisons ?? "not available"} comparisons`,
    hint: ["Inspect the final frame, not the first frame.", "This bubble-sort implementation compares each adjacent pair once per active pass."],
  },
];

export const faultScenarios = [
  {
    id: "open-wire",
    branch: "electrical",
    title: "The dark indicator",
    setup: "A 9 V source and 1 kΩ indicator circuit should draw 9 mA, but the simulated meter reads 0 mA.",
    observation: "Source voltage is present; current is zero.",
    diagnosisOptions: ["Open connection", "Resistance is too low", "Source polarity is reversed"],
    diagnosis: "Open connection",
    fixOptions: ["Reconnect the broken wire with power isolated", "Increase source voltage", "Short the resistor"],
    fix: "Reconnect the broken wire with power isolated",
    expected: "I = V/R = 9 V / 1000 Ω = 9 mA. A break makes the loop discontinuous, so the model current is zero.",
    why: "A series circuit needs a closed conducting path. An open connection interrupts that path.",
    hints: ["Check whether the circuit forms a complete loop.", "With an open path, the series current is zero."],
    simulation: "Controlled open-circuit model · 9 V source · 1 kΩ load · simulated current 0 mA",
  },
  {
    id: "wrong-resistor",
    branch: "electrical",
    title: "Sensor current is too small",
    setup: "A 9 V sensor circuit is designed for 1 kΩ, but the simulated current is 0.9 mA.",
    observation: "The circuit is closed; measured current is one tenth of the 9 mA design value.",
    diagnosisOptions: ["Installed resistance is 10 kΩ instead of 1 kΩ", "Open connection", "Supply voltage is ten times too high"],
    diagnosis: "Installed resistance is 10 kΩ instead of 1 kΩ",
    fixOptions: ["Isolate the source and replace with the specified 1 kΩ resistor", "Bridge the resistor with wire", "Increase source voltage tenfold"],
    fix: "Isolate the source and replace with the specified 1 kΩ resistor",
    expected: "The observed 0.9 mA follows I = V/R = 9 V / 10 kΩ. Replacing the incorrect part restores the modeled 9 mA.",
    why: "At fixed voltage, current is inversely proportional to resistance.",
    hints: ["Compare the actual and specified resistance.", "A tenfold increase in resistance produces one-tenth the current at fixed voltage."],
    simulation: "Current-limited educational DC model · 9 V source · observed 0.9 mA",
  },
  {
    id: "pendulum-scale",
    branch: "physics",
    title: "Gravity estimate is inconsistent",
    setup: "The bob swings with the period expected for a 1.20 m pendulum, but the lab sheet records 0.80 m.",
    observation: "Period and recorded length do not produce the expected gravity estimate.",
    diagnosisOptions: ["Length was read from the support to the bob's bottom, not to its centre", "The bob mass changed gravity", "Air resistance made the period exactly 50% shorter"],
    diagnosis: "Length was read from the support to the bob's bottom, not to its centre",
    fixOptions: ["Measure pivot-to-bob-centre length and repeat the timing", "Change the bob mass in the calculation", "Record the length in centimetres as metres"],
    fix: "Measure pivot-to-bob-centre length and repeat the timing",
    expected: "For a simple pendulum, the effective length runs from pivot to the bob's centre of mass. Re-measure that length, then repeat the timing.",
    why: "Using a length that is too short in g = 4π²L/T² biases the inferred gravitational acceleration low.",
    hints: ["The effective length is not just the visible string segment.", "Measure from the pivot to the centre of the bob."],
    simulation: "Ideal pendulum model · timing is consistent with 1.20 m effective length",
  },
  {
    id: "gear-mismatch",
    branch: "mechanical",
    title: "Output speed misses the target",
    setup: "A 20-tooth driver should drive a 60-tooth gear for a 3:1 reduction, but the installed driven gear has 40 teeth.",
    observation: "The output rotates at half the input speed rather than one third.",
    diagnosisOptions: ["Incorrect driven gear installed", "Both gears have the same tooth count", "The output shaft is rotating faster because of friction"],
    diagnosis: "Incorrect driven gear installed",
    fixOptions: ["Install the specified 60-tooth driven gear and verify mesh", "Lubricate until the ratio changes", "Reverse the motor wires"],
    fix: "Install the specified 60-tooth driven gear and verify mesh",
    expected: "The installed ratio is 40/20 = 2:1. The specified pair is 60/20 = 3:1, so fit the correct driven gear.",
    why: "For an ideal external gear pair, speed ratio magnitude is the driven tooth count divided by the driver tooth count; direction reverses.",
    hints: ["Count teeth on the driven gear, then compare against the specification.", "A 40-tooth driven gear gives a 2:1 ratio with a 20-tooth driver."],
    simulation: "Guarded low-speed gear model · 20-tooth driver · installed 40-tooth driven gear",
  },
  {
    id: "dilution-volume",
    branch: "chemistry",
    title: "Diluted solution is weaker than predicted",
    setup: "A conceptual dilution uses 10 mL of 0.50 mol/L stock. The final volume is 100 mL, but the worksheet used 110 mL.",
    observation: "The reported concentration is lower than the correct dilution calculation.",
    diagnosisOptions: ["Stock volume was added twice to the final volume", "Solute amount increased during dilution", "The balance changed the stock concentration"],
    diagnosis: "Stock volume was added twice to the final volume",
    fixOptions: ["Use the measured final solution volume once in C₁V₁ = C₂V₂", "Add more water until the worksheet value matches", "Change the stock concentration without remeasurement"],
    fix: "Use the measured final solution volume once in C₁V₁ = C₂V₂",
    expected: "C₂ = 0.50 × 10 / 100 = 0.050 mol/L. Use final solution volume once; this is a paper-only educational scenario.",
    why: "Dilution conserves the amount of solute while changing total solution volume. This is a conceptual calculation, not a chemical handling procedure.",
    hints: ["Keep the final solution volume separate from the volume of solvent added.", "Apply C₁V₁ = C₂V₂ with the measured final volume."],
    simulation: "Paper-only dilution calculation · no chemical handling or mixing instructions",
  },
  {
    id: "sort-direction",
    branch: "computer",
    title: "Leaderboard is sorted backwards",
    setup: "The output must be ascending, but the visualized adjacent-swap routine ends in descending order.",
    observation: "The comparator swaps when left value is less than right value.",
    diagnosisOptions: ["Comparator condition is reversed", "The input array is too short", "The algorithm ran too quickly"],
    diagnosis: "Comparator condition is reversed",
    fixOptions: ["For ascending order, swap when left value is greater than right value", "Randomize the input again", "Increase playback speed"],
    fix: "For ascending order, swap when left value is greater than right value",
    expected: "The comparison predicate defines ordering. Swapping on left < right moves larger values forward, producing descending order.",
    why: "Changing the comparator to left > right yields ascending order for this adjacent-swap implementation.",
    hints: ["Inspect the comparator, not the animation speed.", "For ascending order, larger left-hand values should move right."],
    simulation: "Deterministic bubble-sort comparator scenario · output order is checked locally",
  },
];

export const vivaBanks = {
  "simple-pendulum": [
    { level: "Easy", question: "What does the period of a pendulum represent?", answer: "The period is the time taken for one complete oscillation.", concepts: [["time"], ["complete", "full"], ["oscillation", "cycle"]] },
    { level: "Easy", question: "Which length is used in the simple-pendulum model?", answer: "The effective length is measured from the pivot to the bob's centre of mass.", concepts: [["pivot", "support"], ["centre", "center"], ["bob", "mass"]] },
    { level: "Medium", question: "How does the ideal period change when pendulum length is quadrupled?", answer: "Since T is proportional to the square root of length, quadrupling length doubles the period.", concepts: [["square root", "sqrt"], ["double", "twice"], ["length"]] },
    { level: "Medium", question: "Why should the release angle be small for the simple formula?", answer: "The small-angle approximation sin θ ≈ θ makes the motion approximately simple harmonic.", concepts: [["small angle", "small-angle"], ["approximation", "sin"], ["simple harmonic", "linear"]] },
    { level: "Hard", question: "How can period measurements be used to estimate g?", answer: "Rearrange T = 2π√(L/g) to g = 4π²L/T², using measured effective length and period.", concepts: [["4", "four"], ["length", "l"], ["period", "time"], ["squared", "square"]] },
  ],
  "ohms-law": [
    { level: "Easy", question: "State Ohm's law for an ohmic conductor at constant physical conditions.", answer: "The potential difference across it equals current through it multiplied by resistance: V = IR.", concepts: [["voltage", "potential difference"], ["current"], ["resistance"], ["v = ir", "v=ir"]] },
    { level: "Easy", question: "What happens to current if resistance doubles at fixed voltage?", answer: "Current halves because I = V/R.", concepts: [["half", "halves", "one-half"], ["resistance"], ["voltage", "fixed"]] },
    { level: "Medium", question: "What is electrical power in a DC resistor?", answer: "P = VI; using Ohm's law it can also be written as I²R or V²/R.", concepts: [["power"], ["v", "voltage"], ["i", "current"], ["vi", "i²r", "v²/r"]] },
    { level: "Medium", question: "Why should an ammeter be connected in series?", answer: "It measures the same current as the circuit branch and has low internal resistance.", concepts: [["series"], ["same current", "branch current"], ["low resistance"]] },
    { level: "Hard", question: "What does the slope of a voltage-versus-current graph represent for an ohmic resistor?", answer: "The slope ΔV/ΔI is the resistance.", concepts: [["slope"], ["voltage", "v"], ["current", "i"], ["resistance", "Δv/Δi", "v/i"]] },
  ],
  "gear-mechanism": [
    { level: "Easy", question: "What is the direction relationship for two external gears in mesh?", answer: "They rotate in opposite directions.", concepts: [["opposite", "reverse"], ["direction", "rotate"]] },
    { level: "Easy", question: "How do tooth counts determine the magnitude of a gear speed ratio?", answer: "For a driver and driven gear, the magnitude is driven teeth divided by driver teeth.", concepts: [["driven"], ["driver"], ["teeth", "tooth"], ["ratio", "divide"]] },
    { level: "Medium", question: "A 20-tooth gear drives a 60-tooth gear. What is the output speed relative to input?", answer: "The output speed magnitude is one third of input speed, with opposite direction for external gears.", concepts: [["one third", "1/3", "third"], ["slower", "speed"], ["opposite", "direction"]] },
    { level: "Medium", question: "What is the purpose of lubrication in a gear train?", answer: "It reduces friction and wear; it does not change the tooth-count ratio.", concepts: [["friction", "wear"], ["reduce", "minimize"], ["ratio", "tooth count", "teeth"]] },
    { level: "Hard", question: "Why does an idler gear not change the overall ideal ratio between first and last gears?", answer: "Its tooth count appears in both adjacent ratios and cancels; it changes direction/path, not the overall magnitude ratio.", concepts: [["cancel"], ["idler"], ["direction"], ["ratio", "magnitude"]] },
  ],
  molarity: [
    { level: "Easy", question: "Define molarity.", answer: "Molarity is the amount of solute in moles divided by total solution volume in litres.", concepts: [["moles", "amount"], ["volume"], ["litre", "liter", "l"], ["solute"]] },
    { level: "Easy", question: "What is the molarity of 0.2 mol in 0.1 L of solution?", answer: "2 mol/L.", concepts: [["2"], ["mol/l", "mol per litre", "mol per liter"]] },
    { level: "Medium", question: "During ideal dilution, what happens to the amount of dissolved solute?", answer: "It remains constant while solvent is added and total solution volume increases.", concepts: [["constant", "unchanged", "same"], ["solute", "moles"], ["volume", "dilution"]] },
    { level: "Medium", question: "Why must volume be in litres when using molarity in mol/L?", answer: "The unit mol/L is defined per litre, so volume must be expressed in litres for unit consistency.", concepts: [["unit", "units"], ["litre", "liter"], ["mol/l", "per litre", "per liter"]] },
    { level: "Hard", question: "A stock solution is diluted. Which relation connects initial and final concentration and volume?", answer: "C₁V₁ = C₂V₂, assuming the amount of solute is conserved.", concepts: [["c1v1", "c₁v₁", "initial concentration"], ["c2v2", "c₂v₂", "final concentration"], ["solute", "conserved"]] },
  ],
  sorting: [
    { level: "Easy", question: "What is the purpose of a sorting algorithm?", answer: "It rearranges items into an order defined by a comparison rule.", concepts: [["rearrange", "arrange", "order"], ["items", "elements", "values"], ["comparison", "rule"]] },
    { level: "Easy", question: "What does one bubble-sort pass do?", answer: "It compares adjacent items and swaps out-of-order pairs, moving an extreme item toward an end.", concepts: [["adjacent", "neighbour", "neighbor"], ["compare"], ["swap", "exchange"]] },
    { level: "Medium", question: "What is the worst-case comparison growth of the bubble-sort implementation shown?", answer: "Quadratic, O(n²); the implementation performs n(n−1)/2 comparisons.", concepts: [["quadratic", "n²", "o(n"], ["comparisons"], ["n(n", "n squared", "proportional"]] },
    { level: "Medium", question: "Why does a comparator matter?", answer: "It defines the required order and determines which adjacent values are swapped.", concepts: [["order"], ["compare", "comparator"], ["swap", "exchange"]] },
    { level: "Hard", question: "What is the stable-sort property?", answer: "Equal-key elements retain their relative input order after sorting.", concepts: [["equal"], ["relative"], ["input order", "original order"], ["retain", "preserve", "same"]] },
  ],
};

export const safetyScenarios = [
  {
    branch: "electrical",
    title: "A damaged test lead",
    scene: "A bench supply is on. One test lead has cracked insulation near its connector.",
    options: ["Switch off and isolate the supply, then replace the lead", "Cover the crack with a finger while measuring", "Increase current limit and continue"],
    correct: "Switch off and isolate the supply, then replace the lead",
    consequence: "Damaged insulation can expose conductive parts. Isolate power and follow the laboratory's inspection procedure before replacing equipment.",
  },
  {
    branch: "chemistry",
    title: "Unknown liquid on the bench",
    scene: "A small spill of an unidentified solution is found beside a beaker.",
    options: ["Avoid contact, alert the instructor, and follow the local spill procedure", "Wipe it with a bare hand", "Smell it to identify the chemical"],
    correct: "Avoid contact, alert the instructor, and follow the local spill procedure",
    consequence: "Do not identify unknown substances by touch or smell. The instructor and the site's documented spill procedure determine the response.",
  },
  {
    branch: "mechanical",
    title: "Guard removed from a drive",
    scene: "A rotating gear rig is ready, but its coupling guard is not installed.",
    options: ["Do not start; isolate the drive and restore the guard", "Keep sleeves clear and start anyway", "Push the guard near the moving gear by hand"],
    correct: "Do not start; isolate the drive and restore the guard",
    consequence: "Rotating parts can catch clothing or fingers. Keep guards in place and isolate equipment before adjustment.",
  },
  {
    branch: "physics",
    title: "A swinging pendulum enters the aisle",
    scene: "A pendulum bob swings beyond the marked bench area while someone reaches across it.",
    options: ["Pause the demonstration and clear the swing path before restarting", "Catch the bob while it is moving", "Increase amplitude to finish faster"],
    correct: "Pause the demonstration and clear the swing path before restarting",
    consequence: "Keep people and fragile items outside the motion path; stop the model or apparatus before repositioning it.",
  },
  {
    branch: "computer",
    title: "Hot workstation and blocked vent",
    scene: "A workstation fan exhaust is blocked by papers and the case feels unusually warm.",
    options: ["Save work if safe, clear airflow, and report persistent overheating", "Cover the other vents to balance airflow", "Pour liquid on the case"],
    correct: "Save work if safe, clear airflow, and report persistent overheating",
    consequence: "Maintain clear ventilation and follow local procedures for overheating electronics. Never apply liquid to energized equipment.",
  },
];

export const missions = [
  { id: "gravity-survey", branch: "physics", title: "Gravity survey", challengeId: "pendulum-gravity", steps: ["Set a measurable pendulum length and read its simulated period.", "Estimate g from the displayed period and report the result."], success: "Calculated gravity is within 5% of the model value." },
  { id: "sensor-repair", branch: "electrical", title: "Sensor circuit verification", challengeId: "ohms-resistance", steps: ["Read the simulated supply and current for the sensor.", "Infer its resistance using Ohm's law."], success: "Inferred resistance is within 3% of the model value." },
  { id: "drive-design", branch: "mechanical", title: "Drive ratio design", challengeId: "gear-ratio", steps: ["Inspect the driver and driven tooth counts.", "Calculate the resulting reduction ratio."], success: "The calculated ratio matches the tooth-count model." },
  { id: "solution-check", branch: "chemistry", title: "Solution concentration check", challengeId: "molarity", steps: ["Identify the solute amount and total solution volume.", "Calculate molarity with consistent units."], success: "The concentration matches the formula-based result." },
  { id: "sort-audit", branch: "computer", title: "Sorting performance audit", challengeId: "sorting-work", steps: ["Run the deterministic six-item sorting model.", "Report its final comparison count."], success: "The reported count matches the final simulation frame." },
];

export function getChallenge(challengeId) {
  return challengeBank.find((item) => item.id === challengeId) ?? challengeBank[0];
}

export function getExperimentLabel(experimentId) {
  return findExperiment(experimentId).title;
}

export function calculatePercentError(observed, theoretical) {
  if (!Number.isFinite(observed) || !Number.isFinite(theoretical) || theoretical === 0) return null;
  return (Math.abs(observed - theoretical) / Math.abs(theoretical)) * 100;
}

export function normalizeAnswer(value) {
  return String(value ?? "").toLowerCase().replaceAll("π", "pi").replaceAll("²", "2").replaceAll("−", "-").replace(/[^a-z0-9.+-]+/g, " ").trim();
}

export function scoreRubricAnswer(answer, concepts) {
  const normalized = normalizeAnswer(answer);
  if (!normalized) return 0;
  const covered = concepts.filter((alternatives) =>
    alternatives.some((term) => normalized.includes(normalizeAnswer(term))),
  ).length;
  return Math.round((covered / Math.max(1, concepts.length)) * 100);
}
