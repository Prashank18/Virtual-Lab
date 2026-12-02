export const departments = [
  { id: "physics", name: "Physics", count: 8, color: "#55d6c2", icon: "Atom", blurb: "Motion, matter & energy" },
  { id: "electrical", name: "Electrical", count: 7, color: "#87aaff", icon: "CircuitBoard", blurb: "Circuits & systems" },
  { id: "mechanical", name: "Mechanical", count: 7, color: "#f0bb75", icon: "Cog", blurb: "Machines in motion" },
  { id: "chemistry", name: "Chemistry", count: 6, color: "#bd9bf8", icon: "FlaskConical", blurb: "Reactions & materials" },
  { id: "computer", name: "Computer science", count: 7, color: "#ee8caa", icon: "Braces", blurb: "Algorithms & architecture" },
];

const experiments = [
  ["projectile-motion", "Projectile Motion", "physics", "Explore how launch angle and initial velocity shape a trajectory.", "12 min", "Intermediate", "motion"],
  ["simple-pendulum", "Simple Pendulum", "physics", "Investigate periodic motion and the factors that set its period.", "10 min", "Beginner", "motion"],
  ["newtons-laws", "Newton's Laws of Motion", "physics", "Connect net force, mass, and acceleration in a friction-aware model.", "14 min", "Beginner", "motion"],
  ["ohms-law-physics", "Ohm's Law", "physics", "Relate potential difference, current, and resistance in an ideal conductor.", "8 min", "Beginner", "circuit"],
  ["ohms-law", "Ohm's Law", "electrical", "Measure the relationship between voltage, current, and resistance.", "8 min", "Beginner", "circuit"],
  ["hookes-law", "Hooke's Law", "physics", "Measure elastic response and identify a spring's linear region.", "10 min", "Beginner", "motion"],
  ["work-energy-power", "Work, Energy and Power", "physics", "Track energy transfer as a force moves an object through a distance.", "12 min", "Intermediate", "motion"],
  ["wave-motion", "Wave Motion", "physics", "See how amplitude, frequency, and wavelength define a traveling wave.", "11 min", "Intermediate", "wave"],
  ["free-fall", "Free Fall", "physics", "Model vertical motion under gravity from a selectable initial height.", "7 min", "Beginner", "motion"],
  ["series-circuit", "Series Circuit", "electrical", "Trace current through components arranged in a single path.", "10 min", "Beginner", "circuit"],
  ["parallel-circuit", "Parallel Circuit", "electrical", "Compare branch currents and equivalent resistance.", "12 min", "Intermediate", "circuit"],
  ["kvl", "Kirchhoff's Voltage Law", "electrical", "Verify that voltage rises and drops balance around a closed loop.", "12 min", "Intermediate", "circuit"],
  ["kcl", "Kirchhoff's Current Law", "electrical", "Test current conservation at a circuit junction.", "12 min", "Intermediate", "circuit"],
  ["rc-circuit", "RC Circuit Charging", "electrical", "Observe capacitor voltage as a first-order circuit responds over time.", "15 min", "Intermediate", "rc"],
  ["ac-dc", "Basic AC and DC Circuit", "electrical", "Compare steady direct current with a sinusoidal source.", "12 min", "Beginner", "circuit"],
  ["cam-follower", "Cam and Follower", "mechanical", "Compare follower displacement for distinct cam profiles.", "14 min", "Intermediate", "mechanism"],
  ["gear-mechanism", "Gear Mechanism", "mechanical", "Relate gear size, speed ratio, and direction of rotation.", "11 min", "Beginner", "mechanism"],
  ["four-bar-linkage", "Four-Bar Linkage", "mechanical", "Explore how link lengths shape a planar mechanism's motion.", "16 min", "Advanced", "mechanism"],
  ["mech-pendulum", "Simple Pendulum", "mechanical", "Inspect position and acceleration through a pendulum's cycle.", "10 min", "Beginner", "motion"],
  ["pulley-system", "Pulley System", "mechanical", "Compare ideal mechanical advantage with input and output force.", "9 min", "Beginner", "mechanism"],
  ["spring-mass", "Spring-Mass System", "mechanical", "Study oscillation as mass and spring stiffness change.", "13 min", "Intermediate", "motion"],
  ["centrifugal-force", "Centrifugal Force", "mechanical", "Examine apparent radial force in a rotating reference frame.", "12 min", "Intermediate", "mechanism"],
  ["titration", "Acid-Base Titration", "chemistry", "Follow a safe, conceptual neutralization curve with a virtual indicator.", "14 min", "Intermediate", "chemistry"],
  ["ph-measurement", "pH Measurement", "chemistry", "Compare pH values and the logarithmic scale of acidity.", "9 min", "Beginner", "chemistry"],
  ["equation-balancing", "Chemical Equation Balancing", "chemistry", "Conserve atoms while balancing symbolic reaction equations.", "12 min", "Beginner", "chemistry"],
  ["reaction-rate", "Reaction Rate Simulation", "chemistry", "Explore how concentration and temperature affect a model reaction.", "13 min", "Intermediate", "chemistry"],
  ["molarity", "Molarity Calculation", "chemistry", "Relate dissolved amount, solution volume, and concentration.", "8 min", "Beginner", "chemistry"],
  ["gas-laws", "Gas Laws Simulation", "chemistry", "Observe pressure, volume, and temperature in an ideal-gas model.", "13 min", "Intermediate", "chemistry"],
  ["sorting", "Sorting Algorithm Visualizer", "computer", "Watch comparison and swap operations build an ordered sequence.", "10 min", "Beginner", "sorting"],
  ["searching", "Searching Algorithm Visualizer", "computer", "Compare linear and binary search step by step.", "8 min", "Beginner", "sorting"],
  ["cpu-scheduling", "CPU Scheduling Simulator", "computer", "Compare scheduling policies using a timeline and waiting times.", "14 min", "Intermediate", "sorting"],
  ["memory-management", "Memory Management Simulator", "computer", "Visualize allocation, fragmentation, and deallocation.", "13 min", "Intermediate", "sorting"],
  ["network-packets", "Network Packet Visualization", "computer", "Follow packets through a simplified network path.", "10 min", "Beginner", "sorting"],
  ["sql-playground", "SQL Query Playground", "computer", "Explore a small read-only dataset with guided SQL examples.", "12 min", "Intermediate", "sorting"],
  ["data-structures", "Data Structure Visualizer", "computer", "Inspect stack, queue, and linked-list operations.", "11 min", "Beginner", "sorting"],
];

export const experimentsList = experiments.map(([id, title, department, description, duration, level, type]) => ({
  id, title, department, description, duration, level, type,
}));

export const findExperiment = (id) => experimentsList.find((item) => item.id === id) ?? experimentsList[0];

export const experimentDetails = {
  "projectile-motion": {
    objective: "Predict and measure the two-dimensional path of a launched object.",
    theory: "Horizontal and vertical motion are independent. With no air resistance, horizontal velocity is constant while vertical velocity changes by g.",
    formula: "x = v₀ cos(θ)t     y = h₀ + v₀ sin(θ)t − ½gt²",
    instructions: ["Set launch speed, angle, and release height.", "Run the simulation and compare the measured path with the model.", "Record how changing one parameter affects range and flight time."],
  },
  "ohms-law": {
    objective: "Test how current responds to changes in voltage and resistance.",
    theory: "For an ideal ohmic component at constant physical conditions, current is proportional to potential difference and inversely proportional to resistance.",
    formula: "V = IR     P = VI",
    instructions: ["Choose a source voltage and resistor value.", "Close the switch to energize the ideal circuit.", "Compare the computed current with the voltage-resistance ratio."],
  },
  "simple-pendulum": {
    objective: "Explore the period of a small-angle simple pendulum.",
    theory: "For small angular displacements, the period depends on pendulum length and gravitational acceleration; bob mass cancels from the ideal expression.",
    formula: "T ≈ 2π√(L/g)",
    instructions: ["Set the pendulum length and initial angle.", "Run the model and observe repeated oscillations.", "Change length while holding other parameters constant."],
  },
  "mech-pendulum": {
    objective: "Explore the period and motion of an ideal pendulum.",
    theory: "At small angles, gravity provides a restoring acceleration and the period is approximately independent of mass.",
    formula: "T ≈ 2π√(L/g)",
    instructions: ["Choose the pendulum length.", "Run the model and observe its motion.", "Compare the theoretical period with the simulated cycle."],
  },
  "rc-circuit": {
    objective: "Measure the transient response of a capacitor in a series RC circuit.",
    theory: "In an ideal charging circuit, capacitor voltage approaches the source exponentially with time constant τ = RC.",
    formula: "V꜀(t) = Vₛ(1 − e⁻ᵗ⁄ᴿᶜ)     τ = RC",
    instructions: ["Set source voltage, resistance, and capacitance.", "Start the charge model and track capacitor voltage.", "Change R or C and compare the response time."],
  },
  sorting: {
    objective: "Understand how an algorithm transforms an unsorted sequence.",
    theory: "Comparison sorts repeatedly compare items and use swaps or shifts to establish an ordering. The visualizer reports operations from the selected run.",
    formula: "Bubble sort average/worst time: O(n²)",
    instructions: ["Choose a sequence size and algorithm.", "Step through comparisons or play the run.", "Compare operation counts across algorithms."],
  },
};

export const getDetails = (experiment) => experimentDetails[experiment.id] ?? {
  objective: `Investigate the core principles behind ${experiment.title.toLowerCase()}.`,
  theory: experiment.department === "chemistry"
    ? "This is a simplified, educational model. It omits real-world hazards and is not a substitute for supervised laboratory work."
    : `Use the interactive model to vary one parameter at a time and observe its effect on ${experiment.title.toLowerCase()}.`,
  formula: experiment.type === "circuit" ? "V = IR     P = VI" : "Model-specific relationships are shown with the live measurements.",
  instructions: ["Review the model assumptions and units.", "Adjust the available controls and run the simulation.", "Record observations and compare them with the predicted trend."],
};
