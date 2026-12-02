export const LAB_MODULES = [
  { id: "builder", label: "Build an experiment", category: "Create", icon: "Workflow" },
  { id: "mistakes", label: "Mistake simulator", category: "Practice", icon: "Wrench" },
  { id: "assembly", label: "Equipment assembly", category: "Practice", icon: "Cog" },
  { id: "comparison", label: "Real vs virtual", category: "Analyze", icon: "Scale" },
  { id: "microscope", label: "Virtual microscope", category: "Explore", icon: "Microscope" },
  { id: "exam", label: "Practical exam", category: "Practice", icon: "ClipboardCheck" },
  { id: "mystery", label: "Mystery lab", category: "Investigate", icon: "Fingerprint" },
  { id: "controls", label: "Instrument controls", category: "Operate", icon: "SlidersHorizontal" },
  { id: "procedure", label: "Procedure generator", category: "Create", icon: "FileText" },
  { id: "competition", label: "Lab competition", category: "Practice", icon: "Trophy" },
];

export const PHARMACY_SUBJECTS = [
  "Pharmaceutics",
  "Pharmaceutical Chemistry",
  "Pharmacognosy",
  "Pharmacology",
  "Pharmaceutical Analysis",
  "Pharmaceutical Microbiology",
  "Biochemistry",
];

export const LAB_BRANCHES = [
  { id: "electrical", label: "Electrical Engineering", subjects: ["Circuit Theory", "Electronics", "Power Systems"] },
  { id: "physics", label: "Physics", subjects: ["Mechanics", "Optics", "Measurement"] },
  { id: "mechanical", label: "Mechanical Engineering", subjects: ["Machine Design", "Mechanisms", "Dynamics"] },
  { id: "chemistry", label: "Chemistry", subjects: ["Analytical Chemistry", "Physical Chemistry", "Materials"] },
  { id: "pharmacy", label: "Pharmacy", subjects: PHARMACY_SUBJECTS },
  { id: "biology", label: "Biology", subjects: ["Plant Biology", "Cell Biology", "Microbiology"] },
];

export const APPARATUS = {
  electrical: [
    ["Battery", "DC source", "Provides the selected ideal DC potential difference.", "source"],
    ["Resistor", "1 kΩ resistor", "Limits current in the supported ideal resistive model.", "load"],
    ["Switch", "Single-pole switch", "Opens or closes one connection in the circuit model.", "switch"],
    ["Bulb", "Indicator lamp", "A conceptual load indicator; brightness is not photometric.", "load"],
    ["Voltmeter", "Digital voltmeter", "Displays the model-predicted potential difference.", "meter"],
    ["Ammeter", "Digital ammeter", "Displays the model-predicted series current.", "meter"],
    ["Positive lead", "Connecting lead", "Represents a conducting connection in the ideal circuit.", "wire"],
    ["Return lead", "Return lead", "Completes the idealized circuit path to the source.", "wire"],
  ],
  physics: [
    ["Support", "Retort stand", "Provides a fixed support for the pendulum assembly.", "support"],
    ["Pivot", "Pendulum pivot", "Defines the suspension point for the ideal pendulum.", "joint"],
    ["String", "Light string", "Connects the pivot to the bob; length is measured to bob centre.", "link"],
    ["Bob", "Pendulum bob", "Point-mass approximation used by the period model.", "mass"],
    ["Meter scale", "Length scale", "Records the selected effective pendulum length.", "instrument"],
    ["Stopwatch", "Digital stopwatch", "Can record manually entered timing; not an automatic measurement.", "instrument"],
    ["Optical bench", "Optical bench", "Supports aligned optical elements in a schematic setup.", "support"],
    ["Convex lens", "Converging lens", "Forms an image in a thin-lens educational model.", "optics"],
  ],
  mechanical: [
    ["Frame", "Support frame", "Supports the ideal pulley or gear assembly.", "support"],
    ["Fixed pulley", "Fixed pulley", "Changes force direction; does not multiply ideal force alone.", "pulley"],
    ["Moving pulley", "Moving pulley", "Moves with the load in a supported ideal block-and-tackle model.", "pulley"],
    ["Rope", "Inextensible rope", "Represents an ideal rope with no stretch or friction.", "link"],
    ["Load", "Test load", "The selected load used in the ideal force-ratio model.", "mass"],
    ["Driver gear", "20-tooth driver", "Input gear in the ideal external gear-pair model.", "gear"],
    ["Driven gear", "60-tooth driven", "Output gear; the ideal ratio uses the tooth-count ratio.", "gear"],
    ["Electric motor", "Motor assembly", "A conceptual motor; use the assembly viewer for the 3D educational model.", "machine"],
    ["Crank", "Input crank", "Provides input rotation for the schematic linkage activity.", "link"],
    ["Coupler", "Coupler link", "Connects input and output links in a planar four-bar model.", "link"],
    ["Input link", "Crank link", "Rotates about the fixed input pivot in the four-bar schematic.", "link"],
    ["Output link", "Rocker link", "Oscillates about the fixed output pivot in the four-bar schematic.", "link"],
    ["Fixed link", "Ground link", "Sets the distance between the two fixed pivots in the schematic.", "frame"],
  ],
  chemistry: [
    ["Burette", "Burette (schematic)", "Graduated delivery apparatus for a conceptual titration exercise.", "glassware"],
    ["Pipette", "Volumetric pipette (schematic)", "Represents transfer of a selected aliquot in the model.", "glassware"],
    ["Flask", "Conical flask (schematic)", "Represents the receiving vessel in a paper-only titration model.", "glassware"],
    ["pH meter", "Digital pH meter", "Displays a selected model value; it is not a calibrated physical instrument.", "instrument"],
    ["Indicator", "Supported indicator", "Chosen only for the supported conceptual acid-base scenario.", "reagent"],
    ["Balance", "Digital balance", "Provides a field for student-entered mass; no physical reading is simulated.", "instrument"],
  ],
  pharmacy: [
    ["Dissolution vessel", "Dissolution vessel (schematic)", "Vessel in a conceptual tablet-release model; no drug or treatment advice.", "vessel"],
    ["Paddle", "Paddle (schematic)", "Represents an idealized agitation element in the dissolution model.", "rotor"],
    ["Temperature control", "Temperature control", "Sets a model parameter; not a validated compendial setpoint.", "control"],
    ["Sampling port", "Sampling port", "Marks where conceptual time-point samples are taken.", "port"],
    ["Tablet sample", "Reference tablet (simulated)", "A simulated sample with an explicit assumed release-rate parameter.", "sample"],
    ["UV-visible spectrophotometer", "Spectrophotometer (schematic)", "Supports a simulated absorbance-to-concentration relationship.", "instrument"],
    ["Cuvette", "Cuvette (schematic)", "Sample holder in the educational Beer-Lambert model.", "glassware"],
    ["Disintegration basket", "Disintegration basket (schematic)", "Illustrates apparatus parts without claiming a compendial test.", "basket"],
    ["Microscope slide", "Microscope slide", "Supports educational crude-drug and powder-microscopy illustrations.", "slide"],
    ["Powder sample", "Reference powder (illustration)", "An educational reference specimen, not a patient or product sample.", "sample"],
    ["Disintegration tester", "Disintegration tester (schematic)", "Illustrates the principal parts of an educational apparatus model only.", "instrument"],
    ["Compression die", "Tablet compression die (schematic)", "Represents a die and punches in a non-operational educational model.", "tooling"],
    ["Upper punch", "Upper punch (schematic)", "Illustrates one part of a tablet compression assembly.", "tooling"],
    ["Lower punch", "Lower punch (schematic)", "Illustrates one part of a tablet compression assembly.", "tooling"],
    ["Optical bench", "Optical bench", "Supports aligned optical elements in a schematic setup.", "support"],
    ["Microscope", "Educational microscope", "Schematic optical instrument; the specimen view is an illustration.", "instrument"],
  ],
  biology: [
    ["Microscope", "Educational microscope", "Schematic optical instrument; the specimen view is an illustration.", "instrument"],
    ["Slide", "Prepared slide (illustration)", "Holds a labeled educational specimen illustration.", "slide"],
    ["Coverslip", "Coverslip (schematic)", "Protective cover represented in the educational diagram.", "glassware"],
    ["Specimen", "Reference specimen", "A fixed educational image/diagram, not a live microscope feed.", "sample"],
  ],
};

export const SETUP_TEMPLATES = {
  circuit: {
    label: "Closed DC indicator circuit",
    branch: "electrical",
    subject: "Circuit Theory",
    required: ["Battery", "Resistor", "Switch", "Bulb"],
    edges: [["Battery", "Resistor"], ["Resistor", "Switch"], ["Switch", "Bulb"], ["Bulb", "Battery"]],
    model: "circuit",
    formula: "I = V/R; P = VI",
    description: "Ideal single-loop DC circuit. Leads, meter loading, source resistance, and lamp thermal behavior are omitted.",
  },
  pendulum: {
    label: "Simple pendulum",
    branch: "physics",
    subject: "Mechanics",
    required: ["Support", "Pivot", "String", "Bob"],
    edges: [["Support", "Pivot"], ["Pivot", "String"], ["String", "Bob"]],
    model: "pendulum",
    formula: "T ≈ 2π√(L/g)",
    description: "Small-angle ideal pendulum. Air resistance, string mass, and pivot friction are omitted.",
  },
  pulley: {
    label: "Two-supporting-strand pulley",
    branch: "mechanical",
    subject: "Mechanisms",
    required: ["Frame", "Fixed pulley", "Moving pulley", "Rope", "Load"],
    edges: [["Frame", "Fixed pulley"], ["Frame", "Moving pulley"], ["Fixed pulley", "Rope"], ["Moving pulley", "Rope"], ["Moving pulley", "Load"]],
    model: "pulley",
    formula: "MAideal = number of supporting rope strands",
    description: "Ideal block-and-tackle force ratio; friction, rope mass, and dynamic effects are omitted.",
  },
  dissolution: {
    label: "Conceptual dissolution profile",
    branch: "pharmacy",
    subject: "Pharmaceutics",
    required: ["Dissolution vessel", "Paddle", "Temperature control", "Sampling port", "Tablet sample"],
    edges: [["Dissolution vessel", "Paddle"], ["Dissolution vessel", "Temperature control"], ["Dissolution vessel", "Sampling port"], ["Sampling port", "Tablet sample"]],
    model: "dissolution",
    formula: "Released fraction = 1 − e^(−kt) (illustrative first-order assumption)",
    description: "Educational curve only. The selected release constant is illustrative and is not a compendial method or product-quality result.",
  },
  titration: {
    label: "Conceptual acid-base titration",
    branch: "chemistry",
    subject: "Analytical Chemistry",
    required: ["Burette", "Pipette", "Flask", "Indicator"],
    edges: [["Burette", "Flask"], ["Pipette", "Flask"], ["Indicator", "Flask"]],
    model: "titration",
    formula: "C₁V₁ = C₂V₂ at the modeled equivalence point",
    description: "Conceptual curve for a strong acid/strong base with an idealized equivalence region; no wet-lab directions.",
  },
};

export const MISTAKE_SCENARIOS = [
  {
    id: "open-wire", branch: "electrical", level: "Beginner", title: "The dark indicator",
    setup: "A 9 V source and 1 kΩ indicator circuit should draw 9 mA, but the simulated meter reads 0 mA.",
    readings: [["Source", "9.0 V (simulated)"], ["Current", "0.0 mA (simulated)"], ["Continuity", "Open"]],
    diagnosis: "Open connection", fix: "Reconnect the broken wire with the source isolated",
    hints: ["Check whether the circuit forms a complete loop.", "An open path gives zero ideal series current."],
    explanation: "A series circuit needs a closed conducting path. The open connection interrupts current.",
    procedure: "Isolate the source, restore the specified connection, then verify continuity before energizing the educational model.",
    experimentId: "ohms-law",
  },
  {
    id: "wrong-resistor", branch: "electrical", level: "Intermediate", title: "Unexpectedly low current",
    setup: "A 9 V model uses 10 kΩ where the specified resistor is 1 kΩ. The displayed current is 0.9 mA.",
    readings: [["Voltage", "9.0 V (simulated)"], ["Installed resistance", "10 kΩ"], ["Current", "0.90 mA (simulated)"]],
    diagnosis: "Incorrect resistor value", fix: "Replace it in the model with the specified 1 kΩ resistor",
    hints: ["Compare the installed and specified resistance.", "At fixed voltage, current is inversely proportional to resistance."],
    explanation: "Ohm's law gives 9 V / 10 kΩ = 0.9 mA; the specified 1 kΩ model gives 9 mA.",
    procedure: "Turn off the modeled source, select the specified component, then recheck the calculated current.",
    experimentId: "ohms-law",
  },
  {
    id: "wrong-polarity", branch: "electrical", level: "Intermediate", title: "Reversed source polarity",
    setup: "The model's polarized indicator is connected opposite to the marked source polarity.",
    readings: [["Source", "5.0 V (simulated)"], ["Polarity", "Reversed at indicator"], ["Indicator", "Off"]],
    diagnosis: "Incorrect polarity", fix: "Reverse the modeled leads while the source is off",
    hints: ["Compare the component polarity marks with the source terminals.", "The magnitude can be correct while the sign is reversed."],
    explanation: "The polarity-sensitive indicator is oriented opposite to the model source.",
    procedure: "Switch off the model, check terminal markings, correct the connection, then re-enable the model.",
    experimentId: "ohms-law",
  },
  {
    id: "pendulum-length", branch: "physics", level: "Beginner", title: "The inconsistent pendulum result",
    setup: "The simulated period corresponds to a 1.20 m pendulum, but the recorded effective length is 0.80 m.",
    readings: [["Model length", "1.20 m"], ["Recorded length", "0.80 m"], ["Model period", "2.20 s"]],
    diagnosis: "Length was measured to the bob bottom, not its centre", fix: "Measure from the pivot to the bob centre",
    hints: ["Effective length ends at the bob's centre of mass.", "The period calculation uses effective length, not only visible string."],
    explanation: "Using a length shorter than pivot-to-centre biases a gravity estimate calculated from the period.",
    procedure: "Measure pivot-to-bob-centre length consistently, repeat the timing, and record the measurement uncertainty.",
    experimentId: "simple-pendulum",
  },
  {
    id: "gear-ratio", branch: "mechanical", level: "Intermediate", title: "The output speed misses its target",
    setup: "A 20-tooth driver uses a 40-tooth driven gear instead of the specified 60-tooth gear.",
    readings: [["Driver teeth", "20"], ["Installed driven teeth", "40"], ["Ideal reduction", "2:1"]],
    diagnosis: "Incorrect driven gear installed", fix: "Select the 60-tooth driven gear and verify the mesh",
    hints: ["Compare the driven tooth count with the specification.", "The ideal reduction magnitude is driven teeth divided by driver teeth."],
    explanation: "The installed ideal ratio is 40/20 = 2:1; the specified pair gives 60/20 = 3:1.",
    procedure: "Isolate the educational drive, install the specified gear in the model, then verify mesh and ratio.",
    experimentId: "gear-mechanism",
  },
  {
    id: "pulley-strands", branch: "mechanical", level: "Beginner", title: "Pulley advantage over-counted",
    setup: "A student counts the free rope end as a supporting strand in a two-strand ideal setup.",
    readings: [["Supporting strands", "2"], ["Free end", "1 (not supporting the moving block)"], ["Ideal MA", "2"]],
    diagnosis: "The free end was counted as a supporting strand", fix: "Count only rope strands supporting the moving block",
    hints: ["Trace which rope segments pull upward on the moving block.", "A free end is not automatically a supporting strand."],
    explanation: "For the ideal arrangement shown, two rope segments support the moving pulley, so ideal MA is 2.",
    procedure: "Trace the rope path, count only supporting strands, then distinguish ideal MA from real mechanical efficiency.",
    experimentId: "pulley-system",
  },
  {
    id: "indicator-choice", branch: "chemistry", level: "Intermediate", title: "Indicator range mismatch",
    setup: "A conceptual strong acid/strong base titration uses an indicator whose transition interval is far from the modeled steep region.",
    readings: [["Modeled equivalence region", "Near neutral (ideal strong/strong model)"], ["Selected indicator interval", "Outside steep region"], ["Endpoint confidence", "Low"]],
    diagnosis: "Indicator transition interval does not match the modeled endpoint region", fix: "Choose an indicator whose transition interval overlaps the steep region",
    hints: ["Compare the transition interval to the curve's steep region.", "An indicator endpoint is not identical to equivalence in every system."],
    explanation: "A suitable indicator changes color over an interval that overlaps the modeled sharp pH change.",
    procedure: "Use the curve and indicator transition range to justify selection; confirm with course protocol for real work.",
    experimentId: "titration",
  },
  {
    id: "pharmacy-apparatus", branch: "pharmacy", level: "Beginner", title: "Dissolution setup mismatch",
    setup: "A conceptual paddle dissolution task has a microscope slide selected instead of a vessel and paddle.",
    readings: [["Required parts present", "Vessel: no · Paddle: no"], ["Selected item", "Microscope slide"], ["Run status", "Blocked"]],
    diagnosis: "The selected apparatus does not support the modeled dissolution setup", fix: "Select the vessel and paddle schematic before running the educational model",
    hints: ["Identify which items contain the simulated medium and provide modeled agitation.", "A slide is a specimen support, not a dissolution vessel."],
    explanation: "The supported conceptual model requires a vessel and paddle; the microscope slide belongs to specimen microscopy.",
    procedure: "Select only the supported educational apparatus. Do not infer or reproduce a validated compendial procedure.",
    experimentId: "titration",
  },
  {
    id: "pharmacy-absorbance", branch: "pharmacy", level: "Advanced", title: "Calibration curve extrapolation",
    setup: "A simulated sample absorbance lies above the highest standard on a calibration curve.",
    readings: [["Highest standard", "0.80 AU (simulated)"], ["Sample", "1.05 AU (simulated)"], ["Status", "Outside calibration range"]],
    diagnosis: "The sample reading is outside the calibrated range", fix: "Use a justified dilution and rerun within a validated calibration range",
    hints: ["Check whether the sample response is bracketed by standards.", "Extrapolation beyond standards is not supported by this exercise."],
    explanation: "The result is not interpolated within the standard range; the exercise flags the sample as out of range.",
    procedure: "Do not report an extrapolated concentration. Follow an instructor-approved dilution and calibration procedure.",
    experimentId: "molarity",
  },
];

export const ASSEMBLIES = [
  { id: "motor", title: "Electric motor", modelId: "motor", branch: "mechanical", order: ["Motor casing", "Stator winding", "Armature", "Commutator", "Shaft"], function: "Converts electrical input to rotational mechanical output in a simplified brushed-motor model.", partFunctions: { "Motor casing": "Supports and protects the stationary model parts.", "Stator winding": "Represents the stationary magnetic field source.", Armature: "Represents the rotating current-carrying assembly.", Commutator: "Illustrates switching armature connections in a basic brushed motor.", Shaft: "Carries rotational output to an external load." } },
  { id: "generator", title: "Generator", modelId: "generator", branch: "electrical", order: ["Stator housing", "Field winding", "Rotor", "Brush contacts", "Shaft"], function: "Illustrates changing magnetic flux linkage as a rotor turns in a field.", partFunctions: { "Stator housing": "Supports stationary parts of the model.", "Field winding": "Represents the source of the magnetic field.", Rotor: "Rotates relative to the field in the induction illustration.", "Brush contacts": "Represent the electrical contact path in this simplified machine.", Shaft: "Supplies mechanical rotation to the rotor." } },
  { id: "gears", title: "Gear mechanism", modelId: "gears", branch: "mechanical", order: ["Frame", "Driver gear hub", "Driver gear", "Driven gear hub", "Driven gear"], function: "Transfers rotation between meshing gears; ideal speed ratio depends on tooth counts.", partFunctions: { Frame: "Maintains the schematic spacing between gear shafts.", "Driver gear hub": "Connects the input gear to its shaft.", "Driver gear": "Provides input rotation to the gear pair.", "Driven gear hub": "Connects the output gear to its shaft.", "Driven gear": "Receives motion from the driver gear." } },
  { id: "four-bar", title: "Four-bar linkage", branch: "mechanical", order: ["Fixed link", "Input link", "Coupler", "Output link"], function: "A planar linkage schematic showing how an input crank moves a coupler and output rocker.", partFunctions: { "Fixed link": "Holds the two ground pivots at a fixed separation.", "Input link": "Acts as the rotating crank in the schematic.", Coupler: "Transfers motion between the input and output links.", "Output link": "Acts as the moving rocker in the schematic." } },
  { id: "pulley", title: "Pulley system", branch: "mechanical", order: ["Frame", "Fixed pulley", "Moving pulley", "Rope", "Load"], function: "An ideal block-and-tackle schematic; supporting strands determine ideal mechanical advantage.", partFunctions: { Frame: "Supports the ideal pulley arrangement.", "Fixed pulley": "Changes the rope direction in the schematic.", "Moving pulley": "Moves with the modeled load.", Rope: "Represents an ideal inextensible connection.", Load: "Represents the mass acted on by the ideal system." } },
  { id: "pendulum", title: "Simple pendulum", modelId: "pendulum", branch: "physics", order: ["Support", "Pivot", "String", "Bob"], function: "An ideal oscillator whose small-angle period depends on effective length and gravity.", partFunctions: { Support: "Provides a fixed reference for the suspension point.", Pivot: "Defines the point about which the pendulum swings.", String: "Connects the pivot to the bob; effective length ends at its centre of mass.", Bob: "Represents the concentrated oscillating mass." } },
  { id: "circuit", title: "Educational circuit", modelId: "circuit", branch: "electrical", order: ["Circuit board", "Battery", "Resistor", "Lamp", "Positive lead", "Return lead"], function: "A conceptual closed DC path for discussing source, load, and connection continuity.", partFunctions: { "Circuit board": "Provides a visual base only; it is not a powered teaching board.", Battery: "Provides the idealized potential difference.", Resistor: "Limits current in the ideal circuit model.", Lamp: "Represents an electrical load.", "Positive lead": "Connects the supply-side components in the diagram.", "Return lead": "Completes the modeled path back to the source." } },
  { id: "microscope", title: "Microscope", modelId: "microscope", branch: "pharmacy", order: ["Base", "Arm", "Stage", "Objective lens", "Eyepiece"], function: "Magnifies an educational specimen image; the included specimen is not a live feed.", partFunctions: { Base: "Supports the model and represents the instrument base.", Arm: "Supports the optical assembly.", Stage: "Supports the slide or specimen.", "Objective lens": "Represents the primary magnifying lens.", Eyepiece: "Represents the viewing lens." } },
  { id: "optical-bench", title: "Optical bench", branch: "physics", order: ["Bench rail", "Light source", "Object", "Lens holder", "Screen"], function: "A 2D educational arrangement for aligning an object, lens, and screen.", partFunctions: { "Bench rail": "Keeps the schematic components on a shared alignment axis.", "Light source": "Provides the modeled illumination source.", Object: "Represents the item whose image is formed.", "Lens holder": "Positions the lens on the optical axis.", Screen: "Represents the image observation plane." } },
  { id: "measurement", title: "Measurement instruments", branch: "physics", order: ["Instrument body", "Scale", "Pointer", "Zero reference"], function: "A 2D schematic for learning instrument parts and reading sequence; it reports no physical measurement.", partFunctions: { "Instrument body": "Houses the schematic measurement mechanism.", Scale: "Provides the graduated reference.", Pointer: "Indicates a position on the scale.", "Zero reference": "Defines the origin used when interpreting the scale." } },
  { id: "dissolution", title: "Dissolution testing apparatus", branch: "pharmacy", order: ["Vessel", "Paddle", "Drive shaft", "Temperature control", "Sampling port"], function: "A conceptual educational assembly only; no compendial settings or product-quality conclusion are asserted.", partFunctions: { Vessel: "Represents the container for the simulated medium.", Paddle: "Represents the idealized agitation element.", "Drive shaft": "Connects the conceptual drive to the paddle.", "Temperature control": "Represents a modeled control subsystem, not a validated setpoint.", "Sampling port": "Marks a conceptual sample location." } },
  { id: "disintegration", title: "Disintegration testing apparatus", branch: "pharmacy", order: ["Base unit", "Basket rack", "Test basket", "Tube assembly", "Sample position"], function: "A 2D educational assembly of apparatus parts; it is not a validated test method.", partFunctions: { "Base unit": "Supports the schematic apparatus.", "Basket rack": "Holds the test basket in the model.", "Test basket": "Represents the basket component.", "Tube assembly": "Represents the tubes shown in the educational diagram.", "Sample position": "Marks where a conceptual sample would be represented." } },
  { id: "compression", title: "Tablet compression machine", branch: "pharmacy", order: ["Machine frame", "Die", "Lower punch", "Powder fill", "Upper punch"], function: "A non-operational educational schematic illustrating tooling order; it does not provide manufacturing instructions.", partFunctions: { "Machine frame": "Supports the schematic tooling.", Die: "Represents the cavity in the educational diagram.", "Lower punch": "Forms the lower boundary of the schematic cavity.", "Powder fill": "Represents a conceptual fill, not a formulation.", "Upper punch": "Completes the illustrated tooling arrangement." } },
  { id: "spectrophotometer", title: "UV-visible spectrophotometer", branch: "pharmacy", order: ["Light source", "Wavelength selector", "Cuvette", "Detector", "Display"], function: "A 2D schematic illustrating a light path and detector; it does not claim physical absorbance readings.", partFunctions: { "Light source": "Represents the light input.", "Wavelength selector": "Represents wavelength selection.", Cuvette: "Holds the schematic sample.", Detector: "Represents conversion of transmitted light to a signal.", Display: "Shows where an instrument would display a result." } },
];

export const SPECIMENS = [
  { id: "plant", title: "Plant epidermal cells", branch: "biology", description: "Educational schematic of polygonal plant cells with a cell wall, cytoplasm and nucleus.", structures: ["Cell wall", "Nucleus", "Cytoplasm", "Vacuole"], quiz: "Which labeled boundary gives the plant cell its rigid outline?", answer: "Cell wall", kind: "plant" },
  { id: "animal", title: "Animal cheek-cell schematic", branch: "biology", description: "Simplified reference illustration of an animal cell; not a microscope capture.", structures: ["Cell membrane", "Nucleus", "Cytoplasm"], quiz: "Which structure contains most of the cell's genetic material?", answer: "Nucleus", kind: "animal" },
  { id: "bacteria", title: "Bacterial morphology reference", branch: "microbiology", description: "Schematic cocci and bacilli for shape-recognition practice; not a cultured specimen or diagnostic image.", structures: ["Coccus", "Bacillus", "Spirillum"], quiz: "Which term describes a rod-shaped bacterial cell?", answer: "Bacillus", kind: "bacteria" },
  { id: "starch", title: "Starch granule reference", branch: "pharmacy", description: "Illustrative powder-microscopy reference showing granules and a hilum; appearance varies by source and preparation.", structures: ["Granule", "Hilum", "Growth rings"], quiz: "What is the central point or region of a starch granule commonly called?", answer: "Hilum", kind: "starch" },
];

export const MYSTERY_CASES = [
  { id: "density", branch: "physics", title: "Unknown solid density", difficulty: "Beginner", tests: [
    { id: "mass", label: "Read simulated mass", result: "Mass = 54.0 g (fixed dataset)" },
    { id: "volume", label: "Use simulated displacement", result: "Volume = 20.0 cm³ (fixed dataset)" },
  ], answer: "Material B", options: ["Material A", "Material B", "Material C"], rationale: "The fixed dataset gives density 54.0/20.0 = 2.70 g/cm³, matching the listed educational reference for Material B. It is not a physical measurement." },
  { id: "solution", branch: "chemistry", title: "Unknown educational solution", difficulty: "Intermediate", tests: [
    { id: "indicator", label: "Use the provided indicator dataset", result: "Indicator dataset: acidic range (fixed educational data)" },
    { id: "conductivity", label: "Read simulated conductivity", result: "Relative conductivity: high (fixed educational data)" },
  ], answer: "Acidic ionic solution", options: ["Neutral molecular solution", "Acidic ionic solution", "Basic non-electrolyte"], rationale: "Both the acidic-range indicator entry and high relative conductivity are from the predefined case dataset; neither is a real sample result." },
  { id: "resistor", branch: "electrical", title: "Unknown circuit component", difficulty: "Beginner", tests: [
    { id: "voltage", label: "Read modeled voltage", result: "3.00 V (simulated)" },
    { id: "current", label: "Read modeled current", result: "3.00 mA (simulated)" },
  ], answer: "1 kΩ resistor", options: ["1 kΩ resistor", "100 Ω resistor", "Open connection"], rationale: "The fixed simulated readings imply R = V/I = 3.00 V / 0.003 A = 1 kΩ." },
  { id: "pharmacy", branch: "pharmacy", title: "Reference tablet profile", difficulty: "Advanced", tests: [
    { id: "curve", label: "Inspect the fixed release profile", result: "Simulated profile: 52% at 20 min; scenario assumption only" },
    { id: "apparatus", label: "Inspect apparatus metadata", result: "Conceptual vessel + paddle; no compendial settings are asserted" },
  ], answer: "Reference profile P2", options: ["Reference profile P1", "Reference profile P2", "A real product failure"], rationale: "The fixed case identifies reference profile P2. It is an educational classification, not a product-quality or therapeutic conclusion." },
];

export function runSetupModel(templateId, params = {}) {
  if (templateId === "circuit") {
    const voltage = Math.max(0, Number(params.voltage ?? 9));
    const resistance = Math.max(1, Number(params.resistance ?? 1000));
    const current = voltage / resistance;
    const points = Array.from({ length: 9 }, (_, index) => {
      const v = voltage * index / 8;
      return { voltage: Number(v.toFixed(3)), current: Number((v / resistance).toFixed(6)) };
    });
    return { metrics: [["Current", `${(current * 1000).toFixed(3)} mA`], ["Power", `${(voltage * current * 1000).toFixed(3)} mW`], ["Voltage", `${voltage.toFixed(2)} V`], ["Resistance", `${resistance.toFixed(0)} Ω`]], observations: points, formula: "I = V/R; P = VI" };
  }
  if (templateId === "pendulum") {
    const length = Math.max(0.05, Number(params.length ?? 1.2));
    const gravity = Math.max(0.1, Number(params.gravity ?? 9.81));
    const period = 2 * Math.PI * Math.sqrt(length / gravity);
    const observations = Array.from({ length: 25 }, (_, index) => {
      const time = period * index / 24;
      return { time: Number(time.toFixed(3)), displacement: Number((length * Math.sin(0.2) * Math.cos(2 * Math.PI * time / period)).toFixed(4)) };
    });
    return { metrics: [["Period", `${period.toFixed(3)} s`], ["Effective length", `${length.toFixed(3)} m`], ["Gravity", `${gravity.toFixed(3)} m/s²`]], observations, formula: "T ≈ 2π√(L/g)" };
  }
  if (templateId === "pulley") {
    const load = Math.max(0, Number(params.load ?? 20));
    const efficiency = Math.min(1, Math.max(0.01, Number(params.efficiency ?? 0.82)));
    const idealMA = 2;
    const effort = load / (idealMA * efficiency);
    const observations = Array.from({ length: 5 }, (_, index) => {
      const force = load * (index + 1) / 5;
      return { load: Number(force.toFixed(2)), idealEffort: Number((force / idealMA).toFixed(2)), modeledEffort: Number((force / (idealMA * efficiency)).toFixed(2)) };
    });
    return { metrics: [["Ideal mechanical advantage", `${idealMA}:1`], ["Modeled effort", `${effort.toFixed(2)} N`], ["Assumed efficiency", `${(efficiency * 100).toFixed(0)}%`]], observations, formula: "MAideal = 2 supporting strands; modeled effort = load/(MAideal × assumed efficiency)" };
  }
  if (templateId === "dissolution") {
    const rate = Math.max(0.001, Number(params.rate ?? 0.035));
    const observations = Array.from({ length: 11 }, (_, index) => {
      const time = index * 5;
      return { time: `${time} min`, released: Number((100 * (1 - Math.exp(-rate * time))).toFixed(2)) };
    });
    return { metrics: [["Model at 20 min", `${(100 * (1 - Math.exp(-rate * 20))).toFixed(2)}%`], ["Assumed release constant", `${rate.toFixed(3)} min⁻¹`], ["Data source", "Illustrative educational model"]], observations, formula: "Released fraction = 1 − e^(−kt); k is an explicit model assumption" };
  }
  const equivalence = Math.max(1, Number(params.equivalence ?? 5));
  const observations = Array.from({ length: 21 }, (_, index) => {
    const volume = index * 0.5;
    const ph = 2 + 12 / (1 + Math.exp(-(volume - equivalence) * 2.8));
    return { volume: Number(volume.toFixed(1)), pH: Number(ph.toFixed(2)) };
  });
  return { metrics: [["Modeled equivalence volume", `${equivalence.toFixed(2)} mL`], ["Curve type", "Idealized strong acid/strong base"], ["Data source", "Educational simulation"]], observations, formula: "Idealized strong acid/strong base titration curve; assumptions shown in the lab brief" };
}

export function summarizeNumbers(values) {
  const numbers = values.filter((value) => Number.isFinite(value));
  if (!numbers.length) return null;
  const mean = numbers.reduce((sum, value) => sum + value, 0) / numbers.length;
  const variance = numbers.reduce((sum, value) => sum + (value - mean) ** 2, 0) / numbers.length;
  return { count: numbers.length, mean, standardDeviation: Math.sqrt(variance), min: Math.min(...numbers), max: Math.max(...numbers) };
}
