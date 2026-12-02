const ink = "#284d63";
const teal = "#3c8a7a";
const amber = "#cf9955";
const muted = "#6f858b";

function Text({ x, y, children, anchor = "middle", size = 12, fill = ink }) {
  return <text x={x} y={y} textAnchor={anchor} fontSize={Math.max(12, size + 2)} fill={fill}>{children}</text>;
}

function Projectile({ params = {} }) {
  const angle = Number(params.angle ?? 45);
  const velocity = Number(params.velocity ?? 20);
  const points = Array.from({ length: 29 }, (_, i) => {
    const t = i / 28;
    return `${90 + t * 485},${215 - Math.sin(Math.PI * t) * (80 + angle * 1.25)}`;
  }).join(" ");
  return <svg viewBox="0 0 720 300" role="img" aria-label="Projectile trajectory with launch vector, axes, and apex labels">
    <path d="M65 246H655M90 266V34" stroke={muted} strokeWidth="1.5" />
    <path d="M650 241l8 5-8 5M85 40l5-8 5 8" fill="none" stroke={muted} strokeWidth="1.5" />
    <polyline points={points} fill="none" stroke={teal} strokeWidth="4" />
    <circle cx="90" cy="215" r="7" fill={amber} /><circle cx="379" cy={215 - Math.sin(Math.PI / 2) * (80 + angle * 1.25)} r="5" fill={teal} />
    <path d="M91 214l78-64M91 214h81M91 214v-62" stroke={amber} strokeWidth="2" />
    <path d="M91 214a37 37 0 0 1 29-35" fill="none" stroke={ink} strokeDasharray="4 3" />
    <Text x="150" y="135" anchor="start">v₀ = {velocity.toFixed(1)} m/s</Text><Text x="125" y="197">θ = {angle}°</Text>
    <Text x="383" y="105">apex</Text><Text x="641" y="266" anchor="end">horizontal range x</Text><Text x="45" y="42">y</Text>
  </svg>;
}

function Pendulum({ params = {}, title }) {
  const length = Number(params.length ?? 1.2);
  const angle = Number(params.angle ?? 24);
  const rad = (angle * Math.PI) / 180;
  const x = 350 + Math.sin(rad) * 142;
  const y = 65 + Math.cos(rad) * 142;
  return <svg viewBox="0 0 720 300" role="img" aria-label={`${title} setup with pivot, string length, angle, and bob`}>
    <path d="M245 50H455M350 50V38" stroke={ink} strokeWidth="6" strokeLinecap="round" />
    <circle cx="350" cy="65" r="6" fill={amber} /><path d={`M350 65L${x} ${y}`} stroke={teal} strokeWidth="3" />
    <path d="M350 65V225" stroke={muted} strokeDasharray="5 5" />
    <circle cx={x} cy={y} r="20" fill="#dce9e4" stroke={ink} strokeWidth="3" />
    <path d="M350 102a38 38 0 0 1 15 3" fill="none" stroke={amber} strokeWidth="2" />
    <Text x="365" y="113">θ₀ = {angle}°</Text><Text x={(350 + x) / 2 + 12} y={(65 + y) / 2}>L = {length.toFixed(2)} m</Text>
    <Text x="350" y="270">pivot</Text><Text x={x + 43} y={y + 5}>bob</Text><Text x="359" y="235" anchor="start">equilibrium</Text>
  </svg>;
}

function WaveDiagram({ observations = [], params = {} }) {
  const points = observations.filter((row) => typeof row.displacement === "number").slice(0, 50);
  const max = Math.max(1, ...points.map((row) => Math.abs(row.displacement)));
  const path = points.length > 1
    ? points.map((row, i) => `${i ? "L" : "M"} ${62 + (i / (points.length - 1)) * 596} ${150 - (row.displacement / max) * 91}`).join(" ")
    : Array.from({ length: 49 }, (_, i) => `${i ? "L" : "M"} ${62 + i * 12.4} ${150 - Math.sin((i / 48) * Math.PI * 4) * 72}`).join(" ");
  return <svg viewBox="0 0 720 300" role="img" aria-label="Wave diagram showing crest, trough, amplitude, and wavelength">
    <path d="M54 150H670M62 37V260" stroke={muted} strokeWidth="1.5" />
    <path d={path} fill="none" stroke={teal} strokeWidth="4" />
    <path d="M180 150V78M180 78h-8m8 0h8M181 228H478M181 228v-8m0 8v8M478 228v-8m0 8v8" stroke={amber} strokeWidth="2" />
    <Text x="193" y="95" anchor="start">A = {Number(params.amplitude ?? 1.2).toFixed(2)}</Text>
    <Text x="329" y="250">λ (wavelength)</Text><Text x="607" y="143" anchor="end">equilibrium</Text>
    <Text x="478" y="73">crest</Text><Text x="330" y="223">trough</Text>
  </svg>;
}

function FreeFall({ params = {} }) {
  const height = Number(params.height ?? 0);
  return <svg viewBox="0 0 720 300" role="img" aria-label="Free-fall diagram with initial height, falling object, and gravity direction">
    <path d="M145 247H575M195 245V70M525 245V70" stroke={muted} strokeWidth="2" />
    <path d="M195 72H525" stroke={ink} strokeWidth="5" />
    <rect x="335" y="88" width="48" height="42" rx="7" fill="#dce9e4" stroke={ink} strokeWidth="3" />
    <path d="M359 141V214m-10-11 10 12 10-12" fill="none" stroke={amber} strokeWidth="3" />
    <path d="M225 100V238m-7-8 7 9 7-9" fill="none" stroke={teal} strokeWidth="2" />
    <Text x="233" y="172" anchor="start">h₀ = {height.toFixed(1)} m</Text><Text x="382" y="190" anchor="start">g downward</Text>
    <Text x="360" y="274">vertical motion axis</Text><Text x="360" y="55">release level</Text>
  </svg>;
}

function NewtonMotion() {
  return <svg viewBox="0 0 720 300" role="img" aria-label="Newton's second law free-body diagram showing applied force, friction, and acceleration on a block">
    <path d="M120 224H600" stroke={muted} strokeWidth="3" />
    <rect x="282" y="145" width="145" height="78" rx="6" fill="#e5eee8" stroke={ink} strokeWidth="3" />
    <path d="M355 143V79m-8 12 8-12 8 12M429 184h124m-12-8 12 8-12 8M282 184h-95m12-8-12 8 12 8M355 224v42m-8-12 8 12 8-12" fill="none" stroke={amber} strokeWidth="3" />
    <Text x="355" y="66">N</Text><Text x="492" y="172">applied force</Text><Text x="234" y="172">friction</Text><Text x="355" y="286">mg</Text>
    <Text x="355" y="190">block</Text><Text x="555" y="222" anchor="end">surface</Text>
    <path d="M300 111h92m-10-8 10 8-10 8" fill="none" stroke={teal} strokeWidth="3" /><Text x="346" y="101">acceleration</Text>
  </svg>;
}

function SpringMass({ params = {}, title }) {
  const amplitude = Number(params.amplitude ?? 1);
  return <svg viewBox="0 0 720 300" role="img" aria-label={`${title} spring mass arrangement showing fixed support, spring, mass, and displacement axis`}>
    <path d="M285 42H435M300 42l-12 14 24 14-24 14 24 14-24 14 24 14-12 14" fill="none" stroke={teal} strokeWidth="4" strokeLinejoin="round" />
    <rect x="300" y="142" width="120" height="70" rx="5" fill="#e6eee9" stroke={ink} strokeWidth="3" />
    <path d="M260 142H460M260 212H460M360 220V264m-8-11 8 11 8-11" stroke={muted} strokeWidth="2" />
    <path d="M460 143V211m-7-9 7 9 7-9" stroke={amber} strokeWidth="2" />
    <Text x="360" y="183">mass m</Text><Text x="360" y="126">spring k</Text>
    <Text x="478" y="184" anchor="start">x = {amplitude.toFixed(2)} (model control)</Text>
    <Text x="360" y="286">equilibrium and displacement direction</Text>
  </svg>;
}

function HookesLaw() {
  return <svg viewBox="0 0 720 300" role="img" aria-label="Hooke's law apparatus with a suspended spring, ruler, load, and extension reference">
    <path d="M230 42H463M250 42V258M442 42V258" stroke={ink} strokeWidth="5" />
    <path d="M290 43v20l-12 10 24 10-24 10 24 10-24 10 24 10-12 10" fill="none" stroke={teal} strokeWidth="3" />
    <rect x="276" y="143" width="28" height="42" rx="3" fill="#f3e7d5" stroke={ink} strokeWidth="2" />
    <path d="M375 65V235M368 85h14m-14 25h14m-14 25h14m-14 25h14m-14 25h14m-14 25h14" stroke={muted} strokeWidth="2" />
    <path d="M312 164H365m-9-7 9 7-9 7" stroke={amber} strokeWidth="2" />
    <Text x="290" y="207">load</Text><Text x="398" y="56">ruler</Text><Text x="338" y="151">extension x</Text>
    <Text x="360" y="279">measure extension within the elastic range</Text>
  </svg>;
}

function WorkEnergy() {
  return <svg viewBox="0 0 720 300" role="img" aria-label="Block on an inclined plane with height, displacement, weight, normal force, and applied force">
    <path d="M160 235H565L300 88Z" fill="#f4f6f2" stroke={ink} strokeWidth="3" />
    <rect x="322" y="139" width="72" height="49" rx="5" transform="rotate(-30 358 163)" fill="#dce9e4" stroke={teal} strokeWidth="3" />
    <path d="M356 162l-38-67m5 14-5-14 13 7M356 162l54-31m-13 2 13-2-6 12M356 162v75m-7-10 7 10 7-10" fill="none" stroke={amber} strokeWidth="2.5" />
    <path d="M244 204L437 204m-12-7 12 7-12 7" fill="none" stroke={teal} strokeWidth="2" />
    <Text x="289" y="124">normal N</Text><Text x="422" y="120">applied force</Text><Text x="370" y="226">weight mg</Text>
    <Text x="335" y="220">displacement s</Text><Text x="267" y="175">height h</Text>
    <Text x="368" y="276">work transfers energy to or from the system</Text>
  </svg>;
}

function CentrifugalForce() {
  return <svg viewBox="0 0 720 300" role="img" aria-label="Circular motion diagram showing radius, tangential velocity, inward centripetal acceleration, and outward centrifugal apparent force in rotating frame">
    <circle cx="350" cy="155" r="92" fill="none" stroke={muted} strokeDasharray="6 5" strokeWidth="2" />
    <circle cx="350" cy="155" r="7" fill={ink} /><circle cx="430" cy="109" r="15" fill="#dce9e4" stroke={teal} strokeWidth="3" />
    <path d="M350 155L420 115m-12 0 12 0-3 12" stroke={muted} strokeWidth="2" />
    <path d="M430 109l-53 31m13 0-13 0 4-12" stroke={teal} strokeWidth="3" />
    <path d="M430 109l56-33m-13 2 13-2-5 12" stroke={amber} strokeWidth="3" />
    <path d="M430 109l40 68m-1-13 1 13-12-6" stroke={ink} strokeWidth="2" />
    <Text x="381" y="129">r</Text><Text x="392" y="155">aᶜ toward centre</Text><Text x="500" y="70" anchor="start">apparent outward force</Text>
    <Text x="489" y="193" anchor="start">tangential velocity v</Text><Text x="350" y="275">centrifugal force is described in a rotating frame</Text>
  </svg>;
}

function CircuitDiagram({ experimentId, params = {} }) {
  if (experimentId === "kcl") return <svg viewBox="0 0 720 300" role="img" aria-label="Circuit node with incoming and outgoing branch currents">
    <circle cx="354" cy="150" r="13" fill={amber} stroke={ink} strokeWidth="2" />
    <path d="M85 150H341M367 150H635M354 65V137M354 163V250" stroke={teal} strokeWidth="4" />
    <path d="M214 141l12 9-12 9M485 141l12 9-12 9M345 92l9-12 9 12M345 224l9 12 9-12" fill="none" stroke={ink} strokeWidth="2" />
    <Text x="185" y="128">I₁ entering</Text><Text x="530" y="128">I₂ leaving</Text><Text x="383" y="83" anchor="start">I₃</Text><Text x="382" y="235" anchor="start">I₄</Text><Text x="355" y="280">junction / node</Text>
  </svg>;
  if (experimentId === "kvl") return <svg viewBox="0 0 720 300" role="img" aria-label="Closed circuit loop with source and voltage-drop labels">
    <path d="M210 65H505V235H210Z" fill="none" stroke={teal} strokeWidth="4" />
    <path d="M210 117v66M195 130h30M200 163h20" stroke={ink} strokeWidth="3" />
    <rect x="335" y="51" width="72" height="28" rx="4" fill="#f3f6f2" stroke={ink} strokeWidth="2" />
    <rect x="492" y="137" width="26" height="66" rx="4" fill="#f3f6f2" stroke={ink} strokeWidth="2" />
    <path d="M275 57l10 8-10 8M475 196l8 10-8 10" fill="none" stroke={amber} strokeWidth="2" />
    <Text x="210" y="210" anchor="start">source</Text><Text x="370" y="45">voltage rise</Text><Text x="547" y="175" anchor="start">load drop</Text><Text x="360" y="278">closed loop traversal</Text>
  </svg>;
  const parallel = experimentId === "parallel-circuit";
  const rc = experimentId === "rc-circuit";
  const label = rc ? "R" : "R₁";
  return <svg viewBox="0 0 720 300" role="img" aria-label={parallel ? "Parallel resistor circuit with two branches" : rc ? "Series RC charging circuit with resistor and capacitor" : "Series circuit with source and resistor"}>
    <path d="M135 78H585V225H135Z" fill="none" stroke={teal} strokeWidth="4" />
    <path d="M135 128h35m0 0 10-13 17 26 17-26 17 26 17-26 17 13h30" fill="none" stroke={ink} strokeWidth="3" />
    {parallel
      ? <><path d="M365 78V108m0 0 10 12-20 18 20 18-20 18 10 12V225M480 78V108m0 0 10 12-20 18 20 18-20 18 10 12V225" fill="none" stroke={ink} strokeWidth="3" /><Text x="365" y="168">R₁</Text><Text x="480" y="168">R₂</Text><Text x="425" y="258">parallel branches</Text></>
      : rc
        ? <><path d="M365 78V110m-14 0h28m-28 9h28m-14 0v106" stroke={ink} strokeWidth="3" /><Text x="365" y="166">C</Text><Text x="235" y="111">{label} = {Number(params.resistance ?? 1000).toLocaleString()} Ω</Text><Text x="443" y="194">Vᶜ(t)</Text></>
        : <><Text x="365" y="167">R₂</Text><Text x="231" y="111">R₁</Text><Text x="425" y="258">single current path</Text></>}
    <path d="M135 126v46m-12-34h24m-18 22h12" stroke={ink} strokeWidth="3" />
    <Text x="135" y="200" anchor="start">Vₛ = {Number(params.voltage ?? 9).toFixed(1)} V</Text>
  </svg>;
}

function GearDiagram({ experimentId }) {
  if (experimentId === "cam-follower") return <svg viewBox="0 0 720 300" role="img" aria-label="Cam and translating follower with labelled contact and direction">
    <circle cx="315" cy="182" r="76" fill="#eaf0eb" stroke={teal} strokeWidth="4" />
    <circle cx="315" cy="182" r="9" fill={amber} stroke={ink} strokeWidth="2" />
    <circle cx="343" cy="153" r="22" fill="#d9e5df" stroke={ink} strokeWidth="3" />
    <path d="M343 131V64h-35V52h80v12h-33v74M300 52h84" fill="none" stroke={ink} strokeWidth="4" />
    <path d="M230 143a92 92 0 0 1 55-51m-10 0 12-1-5 11" fill="none" stroke={amber} strokeWidth="3" />
    <Text x="235" y="250">cam profile</Text><Text x="420" y="79" anchor="start">translating follower</Text><Text x="417" y="159" anchor="start">contact point</Text><Text x="315" y="196">shaft</Text>
  </svg>;
  return <svg viewBox="0 0 720 300" role="img" aria-label="Two meshing gears with labelled driver, driven gear, and rotation directions">
    <circle cx="275" cy="155" r="78" fill="#edf2ed" stroke={teal} strokeWidth="4" />
    <circle cx="445" cy="155" r="52" fill="#f7eee0" stroke={amber} strokeWidth="4" />
    {Array.from({ length: 12 }, (_, i) => <line key={`a-${i}`} x1="275" y1="74" x2="275" y2="88" transform={`rotate(${i * 30} 275 155)`} stroke={ink} strokeWidth="6" />)}
    {Array.from({ length: 10 }, (_, i) => <line key={`b-${i}`} x1="445" y1="99" x2="445" y2="112" transform={`rotate(${i * 36} 445 155)`} stroke={ink} strokeWidth="6" />)}
    <circle cx="275" cy="155" r="12" fill={ink} /><circle cx="445" cy="155" r="9" fill={ink} />
    <path d="M235 91a72 72 0 0 1 75-5m-12-7 13 8-14 5M480 112a49 49 0 0 0-59-2m11-10-13 8 14 6" fill="none" stroke={amber} strokeWidth="3" />
    <Text x="275" y="263">driver gear</Text><Text x="445" y="234">driven gear</Text><Text x="359" y="126">mesh</Text>
  </svg>;
}

function LinkageDiagram() {
  return <svg viewBox="0 0 720 300" role="img" aria-label="Four-bar linkage with ground, crank, coupler, and rocker labels">
    <path d="M170 220H550" stroke={ink} strokeWidth="8" strokeLinecap="round" />
    <path d="M190 210L260 95L445 105L525 210" fill="none" stroke={teal} strokeWidth="8" strokeLinejoin="round" />
    {[["190", "210"], ["260", "95"], ["445", "105"], ["525", "210"]].map(([cx, cy]) => <circle key={cx} cx={cx} cy={cy} r="10" fill={amber} stroke={ink} strokeWidth="2" />)}
    <Text x="190" y="252">ground pivot</Text><Text x="260" y="76">input crank</Text><Text x="352" y="92">coupler</Text><Text x="553" y="147" anchor="start">output rocker</Text><Text x="362" y="276">fixed ground link</Text>
  </svg>;
}

function PulleyDiagram() {
  return <svg viewBox="0 0 720 300" role="img" aria-label="Ideal one-fixed one-movable pulley arrangement with load and rope path labelled">
    <path d="M120 45H600" stroke={ink} strokeWidth="6" />
    <circle cx="500" cy="91" r="35" fill="#edf2ed" stroke={teal} strokeWidth="4" /><circle cx="350" cy="192" r="35" fill="#edf2ed" stroke={teal} strokeWidth="4" />
    <path d="M315 192V91A35 35 0 0 1 385 91V192A35 35 0 0 0 420 227H500A35 35 0 0 0 535 192V91V35" fill="none" stroke={amber} strokeWidth="4" />
    <rect x="315" y="227" width="70" height="40" rx="5" fill="#f3e7d5" stroke={ink} strokeWidth="3" />
    <path d="M580 76v88m-9-12 9 12 9-12" stroke={ink} strokeWidth="2" />
    <Text x="500" y="145">fixed pulley</Text><Text x="350" y="155">moving pulley</Text><Text x="350" y="289">load</Text><Text x="589" y="181" anchor="start">input pull</Text>
  </svg>;
}

function ChemistryDiagram({ experimentId }) {
  if (experimentId === "titration") return <svg viewBox="0 0 720 300" role="img" aria-label="Conceptual titration apparatus with virtual burette, flask, and pH response label">
    <path d="M320 40V173m-28-122h56m-56 13h56m-31 0v99" stroke={ink} strokeWidth="4" />
    <path d="M305 114h30v52h-30z" fill="#dcece5" stroke={teal} strokeWidth="2" /><path d="M315 174v18" stroke={amber} strokeWidth="3" />
    <path d="M279 200h82l-12 59h-58z" fill="#edf2ed" stroke={ink} strokeWidth="3" /><path d="M297 233h46l-5 20h-36z" fill="#d7e9e2" />
    <path d="M315 203v12" stroke={amber} strokeWidth="3" /><circle cx="315" cy="216" r="4" fill={amber} />
    <Text x="385" y="77" anchor="start">virtual burette</Text><Text x="385" y="108" anchor="start">modelled titrant</Text><Text x="380" y="230" anchor="start">conceptual sample flask</Text>
    <Text x="315" y="281">simulated pH response · no real chemicals</Text>
  </svg>;
  if (experimentId === "gas-laws") return <svg viewBox="0 0 720 300" role="img" aria-label="Gas law model with a movable piston, gas particles, pressure, volume, and temperature labels">
    <path d="M255 72H465V244H255Z" fill="#f5f8f5" stroke={ink} strokeWidth="4" />
    <path d="M260 146H460" stroke={teal} strokeWidth="7" />
    <path d="M360 44V135m-9-12 9 12 9-12" stroke={amber} strokeWidth="3" />
    {[[295, 181], [340, 207], [382, 175], [424, 218], [315, 231], [407, 190]].map(([cx, cy], i) => <circle key={i} cx={cx} cy={cy} r="6" fill={i % 2 ? teal : amber} />)}
    <Text x="360" y="34">external pressure</Text><Text x="360" y="169">gas sample</Text>
    <Text x="220" y="250" anchor="end">sealed cylinder</Text><Text x="501" y="186" anchor="start">V · P · T</Text>
    <Text x="360" y="278">ideal-gas state model · no experimental measurements implied</Text>
  </svg>;
  if (experimentId === "molarity") return <svg viewBox="0 0 720 300" role="img" aria-label="Solution preparation flask with solute particles and labelled solution volume and concentration">
    <path d="M330 52h60v72l74 109q9 16-12 16H268q-21 0-12-16l74-109z" fill="#f5f8f5" stroke={ink} strokeWidth="4" />
    <path d="M293 188h134l26 43q5 10-10 10H277q-15 0-10-10z" fill="#dcece5" stroke={teal} strokeWidth="2" />
    {[ [316,198], [350,218], [387,191], [410,218], [340,235], [379,229] ].map(([cx, cy], i) => <circle key={i} cx={cx} cy={cy} r="5" fill={i % 2 ? amber : teal} />)}
    <path d="M320 155H400" stroke={amber} strokeWidth="2" strokeDasharray="5 4" />
    <Text x="360" y="43">volumetric flask</Text><Text x="470" y="177" anchor="start">solution mark</Text>
    <Text x="482" y="211" anchor="start">solute particles</Text><Text x="360" y="278">c = n / V (conceptual preparation)</Text>
  </svg>;
  if (experimentId === "equation-balancing") return <svg viewBox="0 0 720 300" role="img" aria-label="Chemical equation balancing diagram comparing conserved atom counts on reactant and product sides">
    <rect x="88" y="58" width="230" height="170" rx="8" fill="#f5f8f5" stroke={teal} strokeWidth="2" />
    <rect x="402" y="58" width="230" height="170" rx="8" fill="#f5f8f5" stroke={amber} strokeWidth="2" />
    <Text x="203" y="88">reactants</Text><Text x="517" y="88">products</Text>
    {[["A", 138], ["B", 182]].map(([atom, y]) => <g key={`r-${atom}`}><circle cx="135" cy={Number(y)} r="13" fill="#dce9e4" stroke={teal} /><Text x="135" y={Number(y) + 4}>{atom}</Text><path d={`M158 ${y}H274`} stroke={muted} strokeWidth="2" /><Text x="295" y={Number(y) + 4}>count</Text></g>)}
    {[["A", 138], ["B", 182]].map(([atom, y]) => <g key={`p-${atom}`}><circle cx="449" cy={Number(y)} r="13" fill="#f3e7d5" stroke={amber} /><Text x="449" y={Number(y) + 4}>{atom}</Text><path d={`M472 ${y}H588`} stroke={muted} strokeWidth="2" /><Text x="610" y={Number(y) + 4}>count</Text></g>)}
    <path d="M322 145H398m-10-8 10 8-10 8" stroke={ink} strokeWidth="2" />
    <Text x="360" y="270">adjust coefficients; preserve each element's atom count</Text>
  </svg>;
  if (experimentId === "reaction-rate") return <svg viewBox="0 0 720 300" role="img" aria-label="Reaction rate collision model showing reactant particles, successful collision, and products">
    <circle cx="208" cy="147" r="24" fill="#dce9e4" stroke={teal} strokeWidth="3" /><circle cx="265" cy="147" r="24" fill="#f3e7d5" stroke={amber} strokeWidth="3" />
    <Text x="208" y="152">A</Text><Text x="265" y="152">B</Text><Text x="237" y="203">reactants</Text>
    <path d="M314 147H400m-12-8 12 8-12 8" stroke={ink} strokeWidth="3" />
    <circle cx="480" cy="147" r="24" fill="#dce9e4" stroke={teal} strokeWidth="3" /><circle cx="528" cy="147" r="24" fill="#f3e7d5" stroke={amber} strokeWidth="3" />
    <Text x="504" y="152">AB</Text><Text x="504" y="203">product model</Text>
    <path d="M190 98l-17-20m17 20 23-14M283 99l15-20m-15 20-21-13" stroke={amber} strokeWidth="2" />
    <Text x="360" y="56">effective collision · schematic</Text><Text x="360" y="255">rate depends on successful collision frequency</Text>
  </svg>;
  const label = experimentId === "ph-measurement" ? "virtual pH sample" : experimentId === "gas-laws" ? "ideal-gas state" : experimentId === "molarity" ? "solution concentration" : experimentId === "equation-balancing" ? "reactants → products" : "conceptual reaction";
  return <svg viewBox="0 0 720 300" role="img" aria-label={`${label} conceptual laboratory diagram`}>
    <path d="M276 76h168l-18 166H294z" fill="#f3f6f2" stroke={ink} strokeWidth="4" />
    <path d="M292 178h136l-8 55H300z" fill="#d9e9e2" stroke={teal} strokeWidth="2" />
    <path d="M266 75h188M294 103h132" stroke={ink} strokeWidth="4" />
    <circle cx="332" cy="195" r="6" fill={amber} /><circle cx="365" cy="207" r="6" fill={teal} /><circle cx="393" cy="186" r="6" fill={amber} />
    <Text x="360" y="54">{label}</Text><Text x="360" y="267">virtual model · conceptual output only</Text>
    {experimentId === "ph-measurement" && <><path d="M497 80v155" stroke={muted} strokeWidth="14" strokeLinecap="round" /><path d="M497 80v155" stroke="url(#ph-gradient)" strokeWidth="10" strokeLinecap="round" /><defs><linearGradient id="ph-gradient" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#d87972" /><stop offset=".5" stopColor="#e2c57c" /><stop offset="1" stopColor="#6f9fd1" /></linearGradient></defs><Text x="540" y="160" anchor="start">pH scale</Text></>}
  </svg>;
}

function ComputerDiagram({ experimentId, observations = [] }) {
  if (experimentId === "sorting") {
    const data = observations.slice(0, 14).map((row) => Number(row.value)).filter(Number.isFinite);
    const values = data.length ? data : [24, 12, 33, 18, 29, 15, 37, 20];
    const max = Math.max(...values, 1);
    return <svg viewBox="0 0 720 300" role="img" aria-label="Sorting input sequence represented as labelled indexed bars">
      <path d="M65 240H665M65 65V240" stroke={muted} strokeWidth="1.5" />
      {values.map((value, i) => <g key={`${i}-${value}`}><rect x={84 + i * (570 / values.length)} y={230 - (value / max) * 130} width={Math.max(12, 34 - values.length)} height={(value / max) * 130} rx="3" fill={i % 2 ? "#d8e8e1" : "#b9d8cf"} stroke={teal} /><Text x={100 + i * (570 / values.length)} y={220 - (value / max) * 130} size={10}>{value}</Text><Text x={100 + i * (570 / values.length)} y="260" size={10}>{i}</Text></g>)}
      <Text x="360" y="287">array index</Text><Text x="74" y="53" anchor="start">input sequence from saved simulation</Text>
    </svg>;
  }
  if (experimentId === "searching") return <svg viewBox="0 0 720 300" role="img" aria-label="Search process diagram showing ordered sequence, midpoint inspection, and interval reduction">
    {["low", "mid", "high"].map((label, i) => <g key={label}><rect x={82 + i * 210} y="94" width="150" height="68" rx="9" fill="#edf2ed" stroke={teal} strokeWidth="2" /><Text x={157 + i * 210} y="123">{label === "mid" ? "inspect midpoint" : label === "low" ? "ordered sequence" : "reduce interval"}</Text><Text x={157 + i * 210} y="146" size={10}>{["compare target", "compare key", "continue search"][i]}</Text></g>)}
    <path d="M234 128H285m-9-7 9 7-9 7M444 128h51m-9-7 9 7-9 7" stroke={amber} strokeWidth="3" />
    <Text x="360" y="225">Binary search illustration · requires sorted input</Text><Text x="360" y="252" size={10} fill={muted}>schematic only; run observations remain in the table</Text>
  </svg>;
  if (experimentId === "cpu-scheduling") return <svg viewBox="0 0 720 300" role="img" aria-label="CPU scheduling timeline with process execution segments">
    <Text x="65" y="100" anchor="start">CPU</Text><path d="M112 100H645" stroke={muted} strokeWidth="2" />
    {[["P1", 0, 115], ["P2", 115, 95], ["P3", 210, 150], ["P1", 360, 135]].map(([name, x, width], i) => <g key={`${name}-${x}`}><rect x={120 + Number(x)} y="72" width={Number(width)} height="56" fill={i % 2 ? "#f3e7d5" : "#d8e8e1"} stroke={teal} strokeWidth="2" /><Text x={177 + Number(x)} y="105">{name}</Text><Text x={120 + Number(x)} y="151" size={10}>{x}</Text></g>)}
    <Text x="645" y="151" size={10}>time →</Text><Text x="360" y="215">Gantt-style schedule</Text><Text x="360" y="240" size={10} fill={muted}>use only the policy and processes recorded in this run</Text>
  </svg>;
  if (experimentId === "memory-management") return <svg viewBox="0 0 720 300" role="img" aria-label="Memory map showing allocated and free blocks">
    <rect x="170" y="55" width="180" height="210" fill="#f3f6f2" stroke={ink} strokeWidth="3" />
    {[["OS", 60, 38, "#dce8df"], ["P1", 98, 55, "#bedbd0"], ["free", 153, 48, "#f7eee0"], ["P2", 201, 36, "#cdd8e8"], ["free", 237, 28, "#f7eee0"]].map(([label, y, h, fill]) => <g key={label + y}><rect x="173" y={y} width="174" height={h} fill={fill} stroke={ink} /><Text x="260" y={Number(y) + Number(h) / 2 + 4}>{label}</Text></g>)}
    <Text x="420" y="91" anchor="start">allocated regions</Text><path d="M351 91h45" stroke={teal} strokeWidth="2" />
    <Text x="420" y="184" anchor="start">available free blocks</Text><path d="M351 184h45" stroke={amber} strokeWidth="2" /><Text x="260" y="285">schematic memory map</Text>
  </svg>;
  if (experimentId === "network-packets") return <svg viewBox="0 0 720 300" role="img" aria-label="Packet route across source, routers, and destination">
    {[[100, "source"], [275, "router 1"], [450, "router 2"], [620, "destination"]].map(([x, label], i) => <g key={label}><circle cx={Number(x)} cy="145" r="27" fill={i === 0 || i === 3 ? "#dce8df" : "#f3e7d5"} stroke={teal} strokeWidth="3" /><Text x={Number(x)} y="198">{label}</Text></g>)}
    <path d="M128 145h116m-9-8 9 8-9 8m68-8h116m-9-8 9 8-9 8m68-8h116m-9-8 9 8-9 8" fill="none" stroke={ink} strokeWidth="2" />
    <rect x="335" y="118" width="38" height="22" rx="5" fill={amber} /><Text x="354" y="134" size={9} fill="#fff">pkt</Text>
    <Text x="360" y="76">simplified forwarding path</Text>
  </svg>;
  if (experimentId === "sql-playground") return <svg viewBox="0 0 720 300" role="img" aria-label="Relational table with selected columns and filtered rows">
    <rect x="110" y="65" width="500" height="170" rx="5" fill="#f8faf7" stroke={ink} strokeWidth="2" />
    <path d="M110 105H610M110 150H610M110 195H610M260 65V235M425 65V235" stroke="#9dafaa" strokeWidth="1.5" />
    {["id", "name", "value"].map((name, i) => <Text key={name} x={[185, 342, 517][i]} y="92">{name}</Text>)}
    {[[1, "row A", "…"], [2, "row B", "…"], [3, "row C", "…"]].map((row, r) => row.map((cell, c) => <Text key={`${r}-${c}`} x={[185, 342, 517][c]} y={135 + r * 45} size={11}>{cell}</Text>))}
    <Text x="360" y="270">SELECT / filter result grid</Text>
  </svg>;
  return <svg viewBox="0 0 720 300" role="img" aria-label="Stack, queue, and linked-node structure schematic">
    <path d="M173 77V226M133 226H213M133 186H213M133 146H213M133 106H213" stroke={ink} strokeWidth="3" />
    {[["A", 106], ["B", 146], ["C", 186]].map(([label, y]) => <g key={label}><rect x="137" y={Number(y)} width="72" height="36" rx="4" fill="#dce8df" stroke={teal} strokeWidth="2" /><Text x="173" y={Number(y) + 23}>{label}</Text></g>)}
    {[["A", 343], ["B", 423], ["C", 503]].map(([label, x], i) => <g key={label}><rect x={Number(x)} y="129" width="66" height="44" rx="5" fill="#f3e7d5" stroke={teal} strokeWidth="2" /><Text x={Number(x) + 33} y="157">{label}</Text>{i < 2 && <path d={`M${Number(x) + 68} 151h10m-6-5 6 5-6 5`} stroke={ink} strokeWidth="2" fill="none" />}</g>)}
    <Text x="173" y="266">stack · LIFO</Text><Text x="450" y="266">linked nodes</Text>
  </svg>;
}

function GenericTheoryDiagram({ notebook }) {
  const labels = notebook.department === "computer"
    ? ["Problem", "Verified model", "Reasoned output"]
    : notebook.department === "electrical"
      ? ["Source", "System", "Response"]
      : notebook.department === "chemistry"
        ? ["Species", "Principle", "Explanation"]
        : ["Input", "Engineering system", "Output"];
  return <svg viewBox="0 0 720 300" role="img" aria-label={`Theory-only concept flow diagram for ${notebook.title}; no simulation is available`}>
    {labels.map((label, index) => <g key={label}>
      <rect x={58 + index * 220} y="93" width="164" height="90" rx="10" fill={index === 1 ? "#e8f0ed" : "#f4f6f2"} stroke={index === 1 ? teal : ink} strokeWidth="2.5" />
      <Text x={140 + index * 220} y="127" size={11}>{label}</Text>
      <Text x={140 + index * 220} y="151" size={9}>{index === 0 ? "student-defined" : index === 1 ? "verify in references" : "no values generated"}</Text>
      {index < labels.length - 1 && <path d={`M${222 + index * 220} 138h48m-9-7 9 7-9 7`} fill="none" stroke={amber} strokeWidth="2.5" />}
    </g>)}
    <Text x="360" y="226" size={11}>{notebook.category ?? "Guided theoretical activity"}</Text>
    <Text x="360" y="252" size={9} fill={muted}>Concept map only · no interactive simulation or observations</Text>
  </svg>;
}

export default function NotebookDiagram({ notebook }) {
  const experimentId = notebook.diagramId ?? notebook.experimentId;
  const { parameters = [], observations = [] } = notebook;
  const params = notebook.simulationParameters ?? Object.fromEntries(parameters.map((entry) => {
    const [label, value] = entry.split(": ");
    const numeric = Number.parseFloat(value);
    const key = ({ "Initial velocity": "velocity", "Launch angle": "angle", Gravity: "gravity", "Initial height": "height", "Pendulum length": "length", "Source voltage": "voltage", Resistance: "resistance", Capacitance: "capacitance", Amplitude: "amplitude" })[label];
    return [key ?? label, Number.isFinite(numeric) ? numeric : value];
  }));
  let diagram;
  if (experimentId === "generic-theory") diagram = <GenericTheoryDiagram notebook={notebook} />;
  else if (experimentId === "projectile-motion") diagram = <Projectile params={params} />;
  else if (experimentId === "spring-mass") diagram = <SpringMass params={params} title={notebook.title} />;
  else if (experimentId === "hookes-law") diagram = <HookesLaw />;
  else if (experimentId === "newtons-laws") diagram = <NewtonMotion />;
  else if (experimentId === "work-energy-power") diagram = <WorkEnergy />;
  else if (experimentId === "centrifugal-force") diagram = <CentrifugalForce />;
  else if (experimentId.includes("pendulum")) diagram = <Pendulum params={params} title={notebook.title} />;
  else if (experimentId === "wave-motion") diagram = <WaveDiagram observations={observations} params={params} />;
  else if (experimentId === "free-fall") diagram = <FreeFall params={params} />;
  else if (["ohms-law", "ohms-law-physics", "series-circuit", "parallel-circuit", "kvl", "kcl", "rc-circuit", "ac-dc"].includes(experimentId)) diagram = <CircuitDiagram experimentId={experimentId} params={params} />;
  else if (["cam-follower", "gear-mechanism"].includes(experimentId)) diagram = <GearDiagram experimentId={experimentId} />;
  else if (experimentId === "four-bar-linkage") diagram = <LinkageDiagram />;
  else if (experimentId === "pulley-system") diagram = <PulleyDiagram />;
  else if (notebook.department === "chemistry") diagram = <ChemistryDiagram experimentId={experimentId} />;
  else if (notebook.department === "computer") diagram = <ComputerDiagram experimentId={experimentId} observations={observations} />;
  else diagram = <FreeFall params={params} />;
  return <div className="notebook-diagram">
    <div className="diagram-label"><span>SCHEMATIC</span><span>Model illustration · not a physical measurement</span></div>
    {diagram}
  </div>;
}
