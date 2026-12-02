import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  Activity, AlertTriangle, ArrowRight, Award, BadgeCheck, BarChart3, BookOpen,
  Check, CheckCircle2, ChevronLeft, ChevronRight, CircleHelp, Clock3, Download,
  FlaskConical, Gauge, Lightbulb, RotateCcw, Send, ShieldCheck, Sparkles,
  Target, Wrench, XCircle, Zap,
} from "lucide-react";
import {
  CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { departments, experimentsList, findExperiment } from "../data/labs.js";
import {
  calculatePercentError, challengeBank, faultScenarios, getChallenge,
  missions, normalizeAnswer, safetyScenarios, scoreRubricAnswer, vivaBanks,
} from "./advancedEngine.js";
import { EquipmentScene, equipmentModels, getEquipmentDescription, getEquipmentParts } from "./EquipmentScene.jsx";

const TABS = [
  { id: "challenges", label: "Challenge mode", icon: Target },
  { id: "faults", label: "Fault detection", icon: Wrench },
  { id: "what-if", label: "What-if lab", icon: Activity },
  { id: "examiner", label: "AI practical examiner", icon: CircleHelp },
  { id: "equipment", label: "3D equipment", icon: Gauge },
  { id: "comparison", label: "Compare runs", icon: BarChart3 },
  { id: "safety", label: "Lab safety", icon: ShieldCheck },
  { id: "missions", label: "Lab missions", icon: Zap },
  { id: "analytics", label: "Learning analytics", icon: Award },
];

const DEFAULT_PROGRESS = {
  challengeAttempts: [],
  faultAttempts: [],
  examinerAttempts: [],
  safetyAttempts: [],
  missionAttempts: [],
  missionStates: {},
  secondsSpent: 0,
};

function readProgress() {
  try {
    const stored = JSON.parse(localStorage.getItem("fieldwork-advanced-progress") ?? "null");
    return stored && typeof stored === "object" ? { ...DEFAULT_PROGRESS, ...stored } : DEFAULT_PROGRESS;
  } catch {
    return DEFAULT_PROGRESS;
  }
}

function writeProgress(progress) {
  try {
    localStorage.setItem("fieldwork-advanced-progress", JSON.stringify(progress));
  } catch {
    // Continue the current session if browser storage is unavailable.
  }
}

function createParams(challenge, getInitialParams) {
  const base = getInitialParams(challenge.experimentId);
  return { ...base, ...challenge.parameters };
}

function getSeriesKey(experiment, model) {
  const point = model?.points?.[0] ?? {};
  if (experiment.id === "projectile-motion") return "y";
  if (experiment.id === "rc-circuit") return "voltage";
  if (experiment.type === "circuit" || experiment.id === "ohms-law") return "current";
  if (experiment.department === "chemistry") return "ph";
  if (experiment.type === "sorting") return "value";
  return Object.keys(point).find((key) => key !== "t" && typeof point[key] === "number") ?? "displacement";
}

function makeOverlay(experiment, first, second) {
  const firstKey = getSeriesKey(experiment, first);
  const secondKey = getSeriesKey(experiment, second);
  const length = Math.min(first?.points?.length ?? 0, second?.points?.length ?? 0);
  return Array.from({ length }, (_, index) => ({
    sample: index,
    x: first.points[index].t ?? index,
    first: first.points[index][firstKey],
    second: second.points[index][secondKey],
  })).filter((row) => Number.isFinite(row.first) && Number.isFinite(row.second));
}

function seriesLabel(experiment, model) {
  const key = getSeriesKey(experiment, model);
  const units = key === "y" || key === "displacement" ? "displacement" : key;
  return units.charAt(0).toUpperCase() + units.slice(1);
}

function modelValue(model) {
  const [label, raw = ""] = model?.metrics?.[0] ?? ["Model output", ""];
  const number = Number.parseFloat(raw);
  return { label, raw, number: Number.isFinite(number) ? number : null };
}

function FeatureTitle({ eyebrow, title, description, icon: Icon = Sparkles, action }) {
  return (
    <div className="advanced-feature-title">
      <div className="advanced-feature-icon"><Icon size={19} /></div>
      <div className="advanced-feature-copy"><span className="eyebrow">{eyebrow}</span><h2>{title}</h2><p>{description}</p></div>
      {action}
    </div>
  );
}

function NumericField({ label, value, onChange, min, max, step = 0.1, suffix = "" }) {
  return (
    <label className="advanced-field">
      <span>{label}<strong>{Number.isFinite(Number(value)) ? `${Number(value).toFixed(step < 1 ? 2 : 0)}${suffix}` : value}</strong></span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(event) => onChange(Number(event.target.value))} />
      <span className="advanced-range-ends"><small>{min}{suffix}</small><small>{max}{suffix}</small></span>
    </label>
  );
}

function ParameterControls({ experimentId, params, onChange }) {
  const experiment = findExperiment(experimentId);
  const controls = experimentId === "projectile-motion"
    ? [
      ["velocity", "Initial velocity", 5, 45, 1, " m/s"],
      ["angle", "Launch angle", 10, 80, 1, "°"],
      ["gravity", "Gravity", 1.6, 20, 0.01, " m/s²"],
      ["height", "Initial height", 0, 30, 0.5, " m"],
    ]
    : experimentId.includes("pendulum") || experimentId === "spring-mass"
      ? [
        ["length", "Length", 0.3, 3, 0.05, " m"],
        ["angle", "Release angle", 5, 45, 1, "°"],
        ["gravity", "Gravity", 1.6, 20, 0.01, " m/s²"],
      ]
      : experimentId === "rc-circuit"
        ? [["voltage", "Supply voltage", 1, 24, 0.5, " V"], ["resistance", "Resistance", 100, 10000, 100, " Ω"], ["capacitance", "Capacitance", 0.0001, 0.005, 0.0001, " F"]]
        : experiment.type === "circuit" || experimentId === "ohms-law"
          ? [["voltage", "Supply voltage", 1, 24, 0.5, " V"], ["resistance", "Resistance", 100, 10000, 100, " Ω"]]
          : experiment.type === "sorting"
            ? [["size", "Number of items", 5, 24, 1, " items"], ["speed", "Playback speed", 0.5, 4, 0.1, "×"]]
            : [["amplitude", "Amplitude / level", 0.2, 2.5, 0.1, ""], ["frequency", "Frequency", 0.2, 4, 0.1, " Hz"]];
  return <div className="advanced-control-grid">{controls.map(([key, label, min, max, step, unit]) => params[key] !== undefined && <NumericField key={key} label={label} value={params[key]} min={min} max={max} step={step} suffix={unit} onChange={(value) => onChange(key, value)} />)}</div>;
}

function SimulationChart({ experiment, first, second, firstLabel = "Original", secondLabel = "Modified" }) {
  const data = useMemo(() => makeOverlay(experiment, first, second), [experiment, first, second]);
  if (!data.length) return <div className="advanced-chart-empty">This model does not emit plottable numeric points.</div>;
  const label = seriesLabel(experiment, first);
  return (
    <div className="advanced-chart">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 14, left: -12, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 5" stroke="#263941" vertical={false} />
          <XAxis dataKey="x" tick={{ fill: "#8da0a3", fontSize: 11 }} tickLine={false} axisLine={{ stroke: "#34464a" }} />
          <YAxis tick={{ fill: "#8da0a3", fontSize: 11 }} tickLine={false} axisLine={false} />
          <Tooltip contentStyle={{ background: "#101c22", border: "1px solid #31505a", borderRadius: 8, color: "#e4ece7" }} labelFormatter={(value) => `Model point: ${value}`} />
          <Legend />
          <Line type="monotone" dataKey="first" name={`${firstLabel} · ${label}`} stroke="#53c8d1" strokeWidth={2.4} dot={false} />
          <Line type="monotone" dataKey="second" name={`${secondLabel} · ${label}`} stroke="#a98beb" strokeWidth={2.4} dot={false} strokeDasharray="6 4" />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

function SingleSimulationChart({ experiment, model }) {
  const key = getSeriesKey(experiment, model);
  const rows = (model?.points ?? []).filter((point) => Number.isFinite(point[key]));
  if (!rows.length) return <div className="advanced-chart-empty">No numeric graph is emitted for this model.</div>;
  return <div className="advanced-chart"><ResponsiveContainer width="100%" height="100%"><LineChart data={rows} margin={{ top: 8, right: 14, left: -12, bottom: 4 }}><CartesianGrid strokeDasharray="3 5" stroke="#263941" vertical={false} /><XAxis dataKey="t" tick={{ fill: "#8da0a3", fontSize: 11 }} tickLine={false} axisLine={{ stroke: "#34464a" }} /><YAxis tick={{ fill: "#8da0a3", fontSize: 11 }} tickLine={false} axisLine={false} /><Tooltip contentStyle={{ background: "#101c22", border: "1px solid #31505a", borderRadius: 8, color: "#e4ece7" }} /><Line type="monotone" dataKey={key} name={seriesLabel(experiment, model)} stroke="#53c8d1" strokeWidth={2.4} dot={false} /></LineChart></ResponsiveContainer></div>;
}

function MetricList({ model, exclude = [] }) {
  return <div className="advanced-metrics">{(model?.metrics ?? []).filter(([label]) => !exclude.includes(label)).slice(0, 4).map(([label, value]) => <div key={label}><span>{label}</span><strong>{value}</strong></div>)}</div>;
}

function ExperimentSelect({ value, onChange, supportedOnly = false }) {
  const list = supportedOnly
    ? experimentsList.filter((experiment) => ["projectile-motion", "simple-pendulum", "ohms-law", "rc-circuit", "sorting", "molarity", "gear-mechanism"].includes(experiment.id))
    : experimentsList;
  return <label className="advanced-select-label"><span>Experiment</span><select value={value} onChange={(event) => onChange(event.target.value)}>{list.map((experiment) => <option key={experiment.id} value={experiment.id}>{experiment.title} · {departments.find((item) => item.id === experiment.department)?.name}</option>)}</select></label>;
}

function AskAssistantButton({ onClick, label = "Ask lab assistant" }) {
  return <button className="advanced-assistant-button" onClick={onClick}><Sparkles size={14} />{label}<ArrowRight size={13} /></button>;
}

function ChallengeMode({ getModel, getInitialParams, record, onAskAssistant }) {
  const [branch, setBranch] = useState("all");
  const [difficulty, setDifficulty] = useState("all");
  const [challengeId, setChallengeId] = useState(challengeBank[0].id);
  const [params, setParams] = useState(() => createParams(challengeBank[0], getInitialParams));
  const [answer, setAnswer] = useState("");
  const [hints, setHints] = useState(0);
  const [result, setResult] = useState(null);
  const [runResult, setRunResult] = useState(null);
  const challenge = getChallenge(challengeId);
  const experiment = findExperiment(challenge.experimentId);
  const model = runResult?.model ?? null;
  const target = runResult?.target ?? Number.NaN;
  const filtered = challengeBank.filter((item) => (branch === "all" || item.branch === branch) && (difficulty === "all" || item.difficulty.toLowerCase() === difficulty));

  const chooseChallenge = (id) => {
    const next = getChallenge(id);
    setChallengeId(id);
    setParams(createParams(next, getInitialParams));
    setAnswer("");
    setHints(0);
    setResult(null);
    setRunResult(null);
  };
  const updateParameter = (key, value) => {
    setParams((old) => ({ ...old, [key]: value }));
    setResult(null);
    setRunResult(null);
  };
  const runSimulation = () => {
    const calculatedModel = getModel(challenge.experimentId, params);
    const calculatedTarget = challenge.target({ model: calculatedModel, params });
    setRunResult({ model: calculatedModel, target: calculatedTarget });
    setResult(null);
  };
  const submit = (event) => {
    event.preventDefault();
    const entered = Number(answer);
    if (!runResult || !Number.isFinite(entered) || !Number.isFinite(target)) return;
    const error = calculatePercentError(entered, target);
    const tolerance = challenge.tolerance || 0.01;
    const correct = error !== null && error <= tolerance;
    const accuracy = error === 0 ? 100 : error === null ? 0 : Math.max(0, Math.round(100 - error * 4));
    const score = correct ? Math.max(50, 100 - hints * 8) : Math.max(0, Math.round(accuracy * 0.65) - hints * 5);
    const next = { correct, error, accuracy, score, target, entered, hints };
    setResult(next);
    record("challengeAttempts", { topic: experiment.title, experimentId: experiment.id, score, accuracy, correct });
  };
  const requestHint = () => setHints((count) => Math.min(challenge.hint.length, count + 1));

  return (
    <div className="advanced-mode-content">
      <FeatureTitle eyebrow="ENGINEERING PROBLEM SOLVING" title="Virtual Lab Challenge Mode" description="Choose a branch and difficulty, run a real model, then submit a calculated answer." icon={Target} />
      <div className="advanced-filter-bar">
        <label className="advanced-select-label"><span>Branch</span><select value={branch} onChange={(event) => setBranch(event.target.value)}><option value="all">All branches</option>{departments.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
        <label className="advanced-select-label"><span>Difficulty</span><select value={difficulty} onChange={(event) => setDifficulty(event.target.value)}><option value="all">All levels</option><option value="beginner">Beginner</option><option value="intermediate">Intermediate</option><option value="advanced">Advanced</option></select></label>
        <span className="advanced-inline-note"><Activity size={14} />{filtered.length} validated challenge{filtered.length === 1 ? "" : "s"}</span>
      </div>
      <div className="challenge-layout">
        <div className="challenge-list panel">
          <span className="eyebrow">CHALLENGE BOARD</span>
          {filtered.map((item) => <button key={item.id} className={`challenge-pick ${challengeId === item.id ? "selected" : ""}`} onClick={() => chooseChallenge(item.id)}><span className={`challenge-branch-dot branch-${item.branch}`} /><span><strong>{item.title}</strong><small>{departments.find((dept) => dept.id === item.branch)?.name} · {item.difficulty}</small></span><ChevronRight size={15} /></button>)}
        </div>
        <div className="challenge-workspace">
          <div className="panel challenge-brief">
            <div className="challenge-brief-top"><span className={`tag tag-${challenge.branch}`}>{challenge.branch.toUpperCase()}</span><span className="challenge-level">{challenge.difficulty}</span><AskAssistantButton onClick={() => onAskAssistant(experiment.id, params, model, `Challenge: ${challenge.title}. Objective: ${challenge.objective}. Student is working toward the displayed target; give a hint without revealing the answer.`)} label="Ask for a hint" /></div>
            <h3>{challenge.title}</h3><p>{challenge.objective}</p>
            <div className="challenge-formula"><small>VALIDATED RELATION</small><strong>{challenge.formula}</strong><span>Answer unit: {challenge.unit}</span></div>
            <div className="challenge-simulation-meta"><span><i className={runResult ? "advanced-status-live" : ""} />{runResult ? "SIMULATION COMPLETE" : "READY TO RUN"}</span><strong>{runResult ? challenge.value({ model, params }) : "Run the model to reveal observations."}</strong></div>
            <div className="advanced-run-controls"><button className="button button-play" onClick={runSimulation}><Activity size={14} />{runResult ? "Re-run simulation" : "Run simulation"}</button><button className="button button-reset" onClick={() => { setParams(createParams(challenge, getInitialParams)); setAnswer(""); setResult(null); setRunResult(null); }}><RotateCcw size={14} />Reset</button></div>
            {["simple-pendulum", "ohms-law", "projectile-motion", "rc-circuit", "sorting"].includes(challenge.experimentId) && <ParameterControls experimentId={challenge.experimentId} params={params} onChange={updateParameter} />}
            {challenge.id === "gear-ratio" && <div className="advanced-control-grid"><NumericField label="Driver teeth" value={params.driverTeeth} min={10} max={40} step={1} suffix=" teeth" onChange={(value) => updateParameter("driverTeeth", value)} /><NumericField label="Driven teeth" value={params.drivenTeeth} min={20} max={100} step={1} suffix=" teeth" onChange={(value) => updateParameter("drivenTeeth", value)} /></div>}
            {challenge.id === "molarity" && <div className="advanced-control-grid"><NumericField label="Amount of solute" value={params.moles} min={0.05} max={1} step={0.01} suffix=" mol" onChange={(value) => updateParameter("moles", value)} /><NumericField label="Total solution volume" value={params.volumeLiters} min={0.05} max={1} step={0.01} suffix=" L" onChange={(value) => updateParameter("volumeLiters", value)} /></div>}
          </div>
          <div className="panel advanced-model-panel"><div className="advanced-panel-heading"><div><span className="eyebrow">SIMULATION OUTPUT</span><h3>{experiment.title}</h3></div><span className="advanced-local-tag">LOCAL MODEL</span></div>{runResult ? <><SingleSimulationChart experiment={experiment} model={model} /><MetricList model={model} exclude={challenge.id === "ohms-resistance" ? ["Resistance", "Power"] : []} /></> : <div className="advanced-chart-empty">Adjust the parameters if needed, then run the model to generate its calculated observations.</div>}</div>
          <div className="panel challenge-answer-panel">
            <div className="advanced-panel-heading"><div><span className="eyebrow">SUBMIT YOUR RESULT</span><h3>What value did you calculate?</h3></div><span className="score-badge"><Award size={14} />Scored from model</span></div>
            <form className="advanced-answer-form" onSubmit={submit}><label className="advanced-answer-input"><span>Answer ({challenge.unit})</span><input type="number" value={answer} step="any" onChange={(event) => setAnswer(event.target.value)} placeholder="Enter your calculated value" required /></label><button className="button button-play" type="submit" disabled={!runResult || !answer.trim()}><Check size={15} />Check answer</button></form>
            <div className="challenge-feedback-row"><button className="text-button" onClick={requestHint} disabled={hints >= challenge.hint.length}><Lightbulb size={14} />{hints >= challenge.hint.length ? "All hints shown" : `Show hint ${hints + 1}`}</button><span>Hints reduce the maximum completion score.</span></div>
            {hints > 0 && <div className="advanced-hint-box"><Lightbulb size={15} /><span>{challenge.hint[hints - 1]}</span></div>}
            {result && <div className={`advanced-result-box ${result.correct ? "success" : "needs-work"}`}><div className="advanced-result-icon">{result.correct ? <CheckCircle2 size={20} /> : <AlertTriangle size={20} />}</div><div><strong>{result.correct ? "Challenge complete" : "Not within tolerance yet"}</strong><p>Model target: {result.target.toFixed(4)} {challenge.unit} · Your answer: {result.entered} · Relative error: {result.error?.toFixed(2) ?? "—"}%</p><small>Accuracy {result.accuracy}% · Awarded score {result.score}/100</small></div><span className="advanced-award-score">{result.score}</span></div>}
          </div>
        </div>
      </div>
    </div>
  );
}

function FaultDetection({ record, onAskAssistant }) {
  const [faultId, setFaultId] = useState(faultScenarios[0].id);
  const [tested, setTested] = useState(false);
  const [diagnosis, setDiagnosis] = useState("");
  const [fix, setFix] = useState("");
  const [hints, setHints] = useState(0);
  const [result, setResult] = useState(null);
  const scenario = faultScenarios.find((item) => item.id === faultId) ?? faultScenarios[0];

  const chooseFault = (id) => { setFaultId(id); setTested(false); setDiagnosis(""); setFix(""); setHints(0); setResult(null); };
  const submit = (event) => {
    event.preventDefault();
    if (!tested || !diagnosis || !fix) return;
    const diagnosisCorrect = diagnosis === scenario.diagnosis;
    const fixCorrect = fix === scenario.fix;
    const score = Math.max(0, (diagnosisCorrect ? 60 : 0) + (fixCorrect ? 40 : 0) - hints * 5);
    const correct = diagnosisCorrect && fixCorrect;
    setResult({ correct, diagnosisCorrect, fixCorrect, score });
    record("faultAttempts", { topic: scenario.title, experimentId: scenario.branch, score, correct });
  };

  return <div className="advanced-mode-content">
    <FeatureTitle eyebrow="CONTROLLED TROUBLESHOOTING" title="Fault Detection Lab" description="Diagnose predefined faults, run a check, then choose a safe and technically sound repair." icon={Wrench} />
    <div className="fault-layout">
      <div className="panel fault-picker"><span className="eyebrow">FAULT SCENARIOS</span>{faultScenarios.map((item) => <button key={item.id} className={`challenge-pick ${faultId === item.id ? "selected" : ""}`} onClick={() => chooseFault(item.id)}><span className={`challenge-branch-dot branch-${item.branch}`} /><span><strong>{item.title}</strong><small>{departments.find((dept) => dept.id === item.branch)?.name}</small></span><ChevronRight size={15} /></button>)}</div>
      <div className="fault-main">
        <div className="panel fault-brief"><div className="fault-label"><AlertTriangle size={15} />CONTROLLED FAULT · {scenario.branch.toUpperCase()}</div><h3>{scenario.title}</h3><p>{scenario.setup}</p><div className="fault-board"><div className="fault-node source-node">SOURCE</div><div className={`fault-wire ${tested ? "wire-tested" : ""}`} /><div className="fault-node component-node">{scenario.branch === "computer" ? "COMPARATOR" : scenario.branch === "chemistry" ? "DILUTION" : scenario.branch === "mechanical" ? "GEAR PAIR" : scenario.branch === "physics" ? "PENDULUM" : "LOAD"}</div><div className={`fault-wire ${tested ? "wire-broken" : ""}`} /><div className="fault-node meter-node">{tested ? "READING" : "METER"}</div></div><div className="fault-instrument"><span><Activity size={14} />{tested ? scenario.observation : "Run the diagnostic check to reveal the recorded symptom."}</span><button className="button button-secondary" onClick={() => setTested(true)}><Gauge size={14} />Run diagnostic check</button></div>
          <div className="fault-sim-meta"><span>SAFE CONTROLLED MODEL</span><strong>{scenario.simulation}</strong></div>
        </div>
        <div className="panel fault-diagnosis"><div className="advanced-panel-heading"><div><span className="eyebrow">DIAGNOSE AND REPAIR</span><h3>What failed, and what would you do?</h3></div><AskAssistantButton onClick={() => onAskAssistant(scenario.branch === "electrical" ? "ohms-law" : scenario.branch === "physics" ? "simple-pendulum" : scenario.branch === "mechanical" ? "gear-mechanism" : scenario.branch === "chemistry" ? "molarity" : "sorting", {}, null, `Fault scenario: ${scenario.title}. Evidence: ${scenario.observation}. Give diagnostic guidance without directly revealing the solution.`)} label="Ask for a clue" /></div>
          <form className="fault-form" onSubmit={submit}>
            <label className="advanced-select-label"><span>Diagnosis</span><select value={diagnosis} onChange={(event) => setDiagnosis(event.target.value)} disabled={!tested} required><option value="">Select the likely fault</option>{scenario.diagnosisOptions.map((option) => <option key={option}>{option}</option>)}</select></label>
            <label className="advanced-select-label"><span>Corrective action</span><select value={fix} onChange={(event) => setFix(event.target.value)} disabled={!tested} required><option value="">Select a repair</option>{scenario.fixOptions.map((option) => <option key={option}>{option}</option>)}</select></label>
            {!tested && <p className="advanced-inline-note"><CircleHelp size={14} />Run the diagnostic check before selecting a diagnosis.</p>}
            <div className="fault-form-footer"><button className="text-button" type="button" onClick={() => setHints((value) => Math.min(scenario.hints.length, value + 1))} disabled={hints >= scenario.hints.length}><Lightbulb size={14} />{hints >= scenario.hints.length ? "Hints complete" : `Hint ${hints + 1}`}</button><button className="button button-play" type="submit" disabled={!tested}><Check size={15} />Evaluate diagnosis</button></div>
          </form>
          {hints > 0 && <div className="advanced-hint-box"><Lightbulb size={15} /><span>{scenario.hints[hints - 1]}</span></div>}
          {result && <div className={`advanced-result-box ${result.correct ? "success" : "needs-work"}`}><div className="advanced-result-icon">{result.correct ? <CheckCircle2 size={20} /> : <AlertTriangle size={20} />}</div><div><strong>{result.correct ? "Fault resolved" : "Review the diagnosis"}</strong><p>{scenario.why}</p><small>Diagnosis {result.diagnosisCorrect ? "correct" : "incorrect"} · repair {result.fixCorrect ? "correct" : "incorrect"} · score {result.score}/100</small></div></div>}
          {result && <div className="fault-correct-procedure"><strong>Verified procedure</strong><p>{scenario.expected}</p></div>}
        </div>
      </div>
    </div>
  </div>;
}

function WhatIfMode({ getModel, getInitialParams, onAskAssistant }) {
  const [experimentId, setExperimentId] = useState("simple-pendulum");
  const initial = getInitialParams("simple-pendulum");
  const [baseParams, setBaseParams] = useState(initial);
  const [changedParams, setChangedParams] = useState(initial);
  const experiment = findExperiment(experimentId);
  const baseModel = getModel(experimentId, baseParams);
  const changedModel = getModel(experimentId, changedParams);

  const selectExperiment = (id) => {
    const next = getInitialParams(id);
    setExperimentId(id);
    setBaseParams(next);
    setChangedParams({ ...next });
  };
  const copyBase = () => setChangedParams({ ...baseParams });
  const explanation = experimentId.includes("pendulum")
    ? "For the ideal small-angle model, T = 2π√(L/g). Increasing length increases period with its square root; changing bob mass does not affect the ideal period."
    : experimentId === "projectile-motion"
      ? "The trajectory is recalculated from the selected launch speed, angle, gravity and height using constant-acceleration kinematics."
      : experimentId === "rc-circuit"
        ? "The model uses τ = RC and Vc(t) = V(1 − e^(−t/τ)); changing resistance or capacitance changes the time scale."
        : experiment.type === "circuit" || experimentId === "ohms-law"
          ? "For the ideal resistive model, I = V/R and P = VI. At fixed resistance, current varies linearly with voltage; at fixed voltage, it falls as resistance rises."
          : experiment.department === "chemistry"
            ? "This chemistry display is a conceptual educational model. The plotted curve is the local model output, not a prediction for handling a real substance."
            : experiment.type === "sorting"
              ? "The displayed sequence and operation counts are regenerated by the deterministic sorting simulation; item count changes the work performed."
              : "The experiment model is recalculated from its exposed parameters. Interpret the result within the stated idealized model assumptions.";

  return <div className="advanced-mode-content">
    <FeatureTitle eyebrow="CHANGE ONE VARIABLE, OBSERVE THE MODEL" title="What-If Experiment Mode" description="Compare an original parameter set with a modified one. Graphs and measurements recalculate from the existing model." icon={Activity} />
    <div className="panel whatif-toolbar"><ExperimentSelect value={experimentId} onChange={selectExperiment} supportedOnly /><button className="button button-secondary" onClick={copyBase}><RotateCcw size={14} />Copy original to modified</button><AskAssistantButton onClick={() => onAskAssistant(experimentId, changedParams, changedModel, `What-if analysis. Original parameters: ${JSON.stringify(baseParams)}. Changed parameters: ${JSON.stringify(changedParams)}. Original output: ${JSON.stringify(baseModel.metrics)}. Modified output: ${JSON.stringify(changedModel.metrics)}. Explain the modeled change and its scientific basis.`)} /></div>
    <div className="whatif-grid">
      <div className="panel whatif-parameter-panel"><div className="advanced-panel-heading"><div><span className="eyebrow">BASELINE · ORIGINAL</span><h3>Reference parameters</h3></div><span className="advanced-index-badge">A</span></div><ParameterControls experimentId={experimentId} params={baseParams} onChange={(key, value) => { const next = { ...baseParams, [key]: value }; setBaseParams(next); }} /><button className="text-button" onClick={() => setBaseParams(getInitialParams(experimentId))}><RotateCcw size={13} />Reset baseline values</button></div>
      <div className="panel whatif-parameter-panel modified-panel"><div className="advanced-panel-heading"><div><span className="eyebrow">WHAT-IF · MODIFIED</span><h3>Change model parameters</h3></div><span className="advanced-index-badge violet">B</span></div><ParameterControls experimentId={experimentId} params={changedParams} onChange={(key, value) => setChangedParams((old) => ({ ...old, [key]: value }))} /><button className="text-button" onClick={() => setChangedParams(getInitialParams(experimentId))}><RotateCcw size={13} />Reset modified values</button></div>
    </div>
    <div className="panel whatif-chart-panel"><div className="advanced-panel-heading"><div><span className="eyebrow">LIVE COMPARISON</span><h3>{experiment.title}: original vs modified</h3></div><span className="advanced-local-tag">CALCULATED LOCALLY</span></div><SimulationChart experiment={experiment} first={baseModel} second={changedModel} /><div className="whatif-result-columns"><div><span className="advanced-index-badge">A</span><strong>Original</strong><MetricList model={baseModel} /></div><div><span className="advanced-index-badge violet">B</span><strong>Modified</strong><MetricList model={changedModel} /></div></div></div>
    <div className="panel advanced-explanation"><Lightbulb size={17} /><div><strong>Why did the output change?</strong><p>{explanation}</p></div></div>
  </div>;
}

function safeJsonResponse(text) {
  const cleaned = String(text ?? "").replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  try { return JSON.parse(cleaned.slice(start, end + 1)); } catch { return null; }
}

function offlineVivaScore(answer, question) {
  const score = scoreRubricAnswer(answer, question.concepts);
  const feedback = score >= 80
    ? "Your response covers the main scientific ideas in the offline rubric."
    : score >= 50
      ? "Part of the idea is present. Compare your explanation with the reference and retry."
      : "The response misses several key concepts in this question's rubric. Review the reference, then try again.";
  return { score, feedback, idealAnswer: question.answer, source: "offline-rubric" };
}

function ExaminerMode({ record, onAskAssistant }) {
  const [experimentId, setExperimentId] = useState("simple-pendulum");
  const [level, setLevel] = useState("all");
  const [queue, setQueue] = useState([]);
  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState("");
  const [evaluation, setEvaluation] = useState(null);
  const [checking, setChecking] = useState(false);
  const [scores, setScores] = useState([]);
  const [retryCount, setRetryCount] = useState(0);
  const [savedReport, setSavedReport] = useState(false);
  const bank = vivaBanks[experimentId] ?? [];
  const current = queue[index];
  const finished = queue.length > 0 && index >= queue.length;

  const startExam = () => {
    const available = bank.filter((item) => level === "all" || item.level.toLowerCase() === level);
    const selected = [...available].sort(() => 0.5 - Math.random()).slice(0, Math.min(5, available.length));
    setQueue(selected);
    setIndex(0);
    setAnswer("");
    setEvaluation(null);
    setScores([]);
    setRetryCount(0);
    setSavedReport(false);
  };

  const submit = async (event) => {
    event.preventDefault();
    if (!current || !answer.trim() || checking) return;
    setChecking(true);
    const prompt = [
      "Evaluate the student's viva response using scientific meaning, not exact keyword matching.",
      `Experiment: ${findExperiment(experimentId).title}. Difficulty: ${current.level}.`,
      `Question: ${current.question}`,
      `Reference answer: ${current.answer}`,
      `Scoring concepts (for the rubric only): ${JSON.stringify(current.concepts)}`,
      `Student response: ${answer.trim()}`,
      "Return one JSON object only with keys score (integer 0-100), feedback (brief constructive sentence), idealAnswer (scientifically correct concise answer).",
    ].join("\n");
    try {
      const response = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: prompt, experiment: findExperiment(experimentId).title, department: findExperiment(experimentId).department, description: findExperiment(experimentId).description, objective: "Assess a viva answer against the supplied scientific reference.", learning_context: "Viva examiner. Use semantic scientific correctness, constructive feedback, and the supplied reference; do not invent experimental values." }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail ?? "AI examiner unavailable");
      const parsed = safeJsonResponse(data.answer);
      if (!parsed || !Number.isFinite(Number(parsed.score))) throw new Error("AI response could not be parsed as a grade.");
      setEvaluation({ score: Math.max(0, Math.min(100, Number(parsed.score))), feedback: String(parsed.feedback ?? ""), idealAnswer: String(parsed.idealAnswer ?? current.answer), source: "ai" });
    } catch {
      setEvaluation(offlineVivaScore(answer, current));
    } finally {
      setChecking(false);
    }
  };

  const saveCurrentScore = (grade) => {
    setScores((old) => {
      const next = [...old];
      next[index] = Math.max(next[index] ?? 0, grade.score);
      return next;
    });
  };
  const retry = () => { setRetryCount((value) => value + 1); setEvaluation(null); setAnswer(""); };
  const nextQuestion = () => {
    if (!evaluation) return;
    saveCurrentScore(evaluation);
    if (index + 1 < queue.length) {
      setIndex((value) => value + 1);
      setEvaluation(null);
      setAnswer("");
      return;
    }
    const finalScores = [...scores];
    finalScores[index] = Math.max(finalScores[index] ?? 0, evaluation.score);
    const average = Math.round(finalScores.reduce((sum, item) => sum + (item ?? 0), 0) / queue.length);
    record("examinerAttempts", { topic: findExperiment(experimentId).title, experimentId, score: average, correct: average >= 70, questionCount: queue.length });
    setSavedReport(true);
    setIndex(queue.length);
  };

  return <div className="advanced-mode-content">
    <FeatureTitle eyebrow="QUESTION · REASON · IMPROVE" title="AI Practical Examiner" description="Answer one experiment-specific viva question at a time. The AI evaluates meaning when available; a labeled concept rubric keeps practice available offline." icon={CircleHelp} />
    <div className="panel examiner-setup"><ExperimentSelect value={experimentId} onChange={(id) => { setExperimentId(id); setQueue([]); setIndex(0); setEvaluation(null); }} supportedOnly /><label className="advanced-select-label"><span>Question difficulty</span><select value={level} onChange={(event) => setLevel(event.target.value)}><option value="all">Mixed levels</option><option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Difficult</option></select></label><button className="button button-play" onClick={startExam}><Sparkles size={14} />{queue.length ? "Start a new viva" : "Generate viva questions"}</button></div>
    {queue.length === 0 && <div className="panel advanced-empty-panel"><div className="advanced-empty-icon"><BookOpen size={19} /></div><h3>Ready when you are</h3><p>Choose a supported experiment and difficulty, then generate a short question set from its curated, experiment-specific viva bank.</p></div>}
    {current && <div className="examiner-layout">
      <div className="panel examiner-question-panel"><div className="examiner-progress"><span>QUESTION {index + 1} / {queue.length}</span><div>{queue.map((_, itemIndex) => <i key={itemIndex} className={itemIndex < index ? "complete" : itemIndex === index ? "current" : ""} />)}</div><span className="difficulty-chip">{current.level}</span></div><span className="eyebrow">{findExperiment(experimentId).title.toUpperCase()}</span><h3>{current.question}</h3>
        <form onSubmit={submit}><label className="advanced-answer-input"><span>Your explanation</span><textarea rows="5" value={answer} onChange={(event) => setAnswer(event.target.value)} placeholder="Explain the idea in your own words…" required /></label><div className="examiner-submit-row"><span>Meaning and scientific reasoning matter more than exact wording.</span><button className="button button-play" disabled={checking || !answer.trim()}><Send size={14} />{checking ? "Evaluating…" : "Submit answer"}</button></div></form>
        {evaluation && <div className={`viva-evaluation ${evaluation.score >= 70 ? "good" : "review"}`}><div className="viva-score-ring" style={{ "--score": `${evaluation.score}%` }}><span>{evaluation.score}</span></div><div className="viva-feedback"><div className="viva-source-label">{evaluation.source === "ai" ? <><Sparkles size={13} />AI evaluation</> : <><BadgeCheck size={13} />Offline concept rubric</>}</div><strong>{evaluation.feedback}</strong><p><b>Reference answer:</b> {evaluation.idealAnswer}</p>{evaluation.source !== "ai" && <small>AI provider unavailable; this score uses the listed concept groups and is not an AI judgment.</small>}</div></div>}
        {evaluation && <div className="examiner-result-actions">{evaluation.score < 70 && <button className="button button-secondary" onClick={retry}><RotateCcw size={14} />Retry this question</button>}<button className="button button-play" onClick={nextQuestion}>{index + 1 === queue.length ? "Finish viva" : "Next question"}<ArrowRight size={14} /></button></div>}
      </div>
      <aside className="panel examiner-side-note"><div className="assistant-spark"><Lightbulb size={17} /></div><span className="eyebrow">EXAMINER NOTE</span><h3>Explain your reasoning</h3><p>State the relationship, define the quantities and connect the result to the experiment. You can retry any answer below the pass threshold.</p><AskAssistantButton onClick={() => onAskAssistant(experimentId, {}, null, `Viva question in progress: ${current.question}. Help the student reason toward an answer without directly giving the reference.`)} /></aside>
    </div>}
    {finished && <div className="panel viva-report"><div className="viva-report-top"><span className="eyebrow">VIVA PERFORMANCE REPORT</span><div className="viva-final-score"><strong>{Math.round(scores.reduce((sum, score) => sum + (score ?? 0), 0) / Math.max(1, queue.length))}</strong><span>/ 100 average</span></div></div><h3>{findExperiment(experimentId).title} · {savedReport ? "Saved locally" : "Complete"}</h3><p>Scores are stored in browser localStorage. Review any missed question and retry it to strengthen the result.</p><div className="viva-question-summary">{queue.map((item, itemIndex) => <div key={`${item.question}-${itemIndex}`}><span className={scores[itemIndex] >= 70 ? "score-pass" : "score-review"}>{scores[itemIndex] ?? 0}%</span><span>{item.level} · {item.question}</span></div>)}</div><button className="button button-secondary" onClick={startExam}><RotateCcw size={14} />Retry the viva</button></div>}
  </div>;
}

function EquipmentExplorer() {
  const [modelId, setModelId] = useState(equipmentModels[0].id);
  const [selectedPart, setSelectedPart] = useState("");
  const [resetToken, setResetToken] = useState(0);
  const model = equipmentModels.find((item) => item.id === modelId) ?? equipmentModels[0];
  const parts = getEquipmentParts(modelId);
  const activePart = parts.includes(selectedPart) ? selectedPart : parts[0];
  return <div className="advanced-mode-content">
    <FeatureTitle eyebrow="ROTATE · ZOOM · INSPECT" title="3D Equipment Explorer" description="Explore click-selectable schematic models. These educational shapes are not manufacturing drawings." icon={Gauge} />
    <div className="equipment-model-tabs">{equipmentModels.map((item) => <button key={item.id} className={modelId === item.id ? "selected" : ""} onClick={() => { setModelId(item.id); setSelectedPart(""); }}>{item.title}</button>)}</div>
    <div className="equipment-layout">
      <div className="panel equipment-view-panel"><div className="advanced-panel-heading"><div><span className="eyebrow">3D MODEL</span><h3>{model.title}</h3><p>{model.subtitle}</p></div><button className="export-button" onClick={() => { setSelectedPart(""); setResetToken((value) => value + 1); }}><RotateCcw size={13} />Reset model view</button></div><EquipmentScene modelId={modelId} selectedPart={activePart} onSelectPart={setSelectedPart} resetToken={resetToken} /></div>
      <aside className="panel equipment-parts-panel"><span className="eyebrow">COMPONENTS</span><h3>{activePart}</h3><p>{getEquipmentDescription(modelId, activePart)}</p><div className="equipment-part-list">{parts.map((part) => <button key={part} className={activePart === part ? "selected" : ""} onClick={() => setSelectedPart(part)}><span className="equipment-part-dot" />{part}<ChevronRight size={13} /></button>)}</div></aside>
    </div>
  </div>;
}

function ComparisonMode({ getModel, getInitialParams, onAskAssistant }) {
  const [experimentId, setExperimentId] = useState("simple-pendulum");
  const [paramsA, setParamsA] = useState(() => getInitialParams("simple-pendulum"));
  const [paramsB, setParamsB] = useState(() => ({ ...getInitialParams("simple-pendulum") }));
  const [observedA, setObservedA] = useState("");
  const [observedB, setObservedB] = useState("");
  const experiment = findExperiment(experimentId);
  const modelA = getModel(experimentId, paramsA);
  const modelB = getModel(experimentId, paramsB);
  const metricA = modelValue(modelA);
  const metricB = modelValue(modelB);
  const errorA = observedA === "" ? null : calculatePercentError(Number(observedA), metricA.number);
  const errorB = observedB === "" ? null : calculatePercentError(Number(observedB), metricB.number);
  const selectExperiment = (id) => { const next = getInitialParams(id); setExperimentId(id); setParamsA(next); setParamsB({ ...next }); setObservedA(""); setObservedB(""); };

  return <div className="advanced-mode-content">
    <FeatureTitle eyebrow="TWO RUNS · ONE COMPARISON" title="Experiment Comparison Mode" description="Compare two calculated model runs and optionally enter your own measured observations to calculate percentage error." icon={BarChart3} />
    <div className="panel comparison-toolbar"><ExperimentSelect value={experimentId} onChange={selectExperiment} supportedOnly /><AskAssistantButton onClick={() => onAskAssistant(experimentId, { runA: paramsA, runB: paramsB, observedA, observedB }, { metrics: modelA.metrics }, `Compare run A (${JSON.stringify(modelA.metrics)}) with run B (${JSON.stringify(modelB.metrics)}). Student-entered observations: A=${observedA || "not entered"}, B=${observedB || "not entered"}. Explain differences without treating model output as real measurement.`)} /></div>
    <div className="comparison-run-grid">
      <div className="panel comparison-run-card"><div className="comparison-run-heading"><span className="advanced-index-badge">A</span><div><span className="eyebrow">THEORETICAL RUN A</span><h3>Baseline parameters</h3></div></div><ParameterControls experimentId={experimentId} params={paramsA} onChange={(key, value) => setParamsA((old) => ({ ...old, [key]: value }))} /><div className="comparison-theory-value"><span>{metricA.label} · calculated</span><strong>{metricA.raw || "Not available"}</strong></div><label className="advanced-answer-input"><span>Observed value for A (optional)</span><input type="number" step="any" value={observedA} onChange={(event) => setObservedA(event.target.value)} placeholder="Enter your measured reading" /></label>{errorA !== null && <div className="error-result-line"><span>Percentage error</span><strong>{errorA.toFixed(2)}%</strong></div>}</div>
      <div className="panel comparison-run-card"><div className="comparison-run-heading"><span className="advanced-index-badge violet">B</span><div><span className="eyebrow">THEORETICAL RUN B</span><h3>Comparison parameters</h3></div></div><ParameterControls experimentId={experimentId} params={paramsB} onChange={(key, value) => setParamsB((old) => ({ ...old, [key]: value }))} /><div className="comparison-theory-value"><span>{metricB.label} · calculated</span><strong>{metricB.raw || "Not available"}</strong></div><label className="advanced-answer-input"><span>Observed value for B (optional)</span><input type="number" step="any" value={observedB} onChange={(event) => setObservedB(event.target.value)} placeholder="Enter your measured reading" /></label>{errorB !== null && <div className="error-result-line"><span>Percentage error</span><strong>{errorB.toFixed(2)}%</strong></div>}</div>
    </div>
    <div className="panel comparison-graph-panel"><div className="advanced-panel-heading"><div><span className="eyebrow">MODEL GRAPHS</span><h3>{experiment.title} · run A vs run B</h3></div><span className="advanced-local-tag">THEORY / SIMULATION</span></div><SimulationChart experiment={experiment} first={modelA} second={modelB} firstLabel="Run A" secondLabel="Run B" /><p className="advanced-data-note"><AlertTriangle size={14} />Observed readings are entered by you. They are not inferred or generated by this application; percentage error is shown only when a value is supplied.</p></div>
  </div>;
}

function SafetyMode({ record }) {
  const [scenarioIndex, setScenarioIndex] = useState(0);
  const [choice, setChoice] = useState("");
  const [result, setResult] = useState(null);
  const [score, setScore] = useState(0);
  const [answered, setAnswered] = useState(0);
  const scenario = safetyScenarios[scenarioIndex];

  const submit = (event) => {
    event.preventDefault();
    if (!choice || result) return;
    const correct = choice === scenario.correct;
    const nextScore = score + (correct ? 1 : 0);
    setScore(nextScore);
    setAnswered((value) => value + 1);
    setResult({ correct, consequence: scenario.consequence });
    record("safetyAttempts", { topic: `${scenario.branch} lab safety`, experimentId: scenario.branch, score: correct ? 100 : 0, correct });
  };
  const next = () => { setScenarioIndex((value) => (value + 1) % safetyScenarios.length); setChoice(""); setResult(null); };
  const reset = () => { setScenarioIndex(0); setChoice(""); setResult(null); setScore(0); setAnswered(0); };

  return <div className="advanced-mode-content">
    <FeatureTitle eyebrow="PRACTICE SAFER DECISIONS" title="Lab Safety Simulator" description="Choose a response in realistic educational scenarios, then review the consequences and safe procedure." icon={ShieldCheck} />
    <div className="safety-score-strip"><div><span>SCENARIO</span><strong>{scenarioIndex + 1} / {safetyScenarios.length}</strong></div><div><span>LOCAL SCORE</span><strong>{score} / {answered}</strong></div><div><span>LAB</span><strong>{departments.find((item) => item.id === scenario.branch)?.name}</strong></div><button className="button button-reset" onClick={reset}><RotateCcw size={14} />Reset quiz</button></div>
    <div className="safety-layout">
      <div className="panel safety-scene"><div className={`safety-scene-icon branch-${scenario.branch}`}><ShieldCheck size={25} /></div><span className="eyebrow">{scenario.branch.toUpperCase()} LABORATORY</span><h3>{scenario.title}</h3><p>{scenario.scene}</p><div className="safety-emphasis"><AlertTriangle size={15} /><span>Choose the safest next action. Follow your institution's procedures and instructor direction in real laboratories.</span></div></div>
      <div className="panel safety-options"><span className="eyebrow">WHAT SHOULD YOU DO?</span><form onSubmit={submit}><div className="safety-choice-list">{scenario.options.map((option) => <label key={option} className={`safety-choice ${choice === option ? "selected" : ""} ${result && option === scenario.correct ? "correct-choice" : ""}`}><input type="radio" name="safety-choice" value={option} checked={choice === option} onChange={() => setChoice(option)} disabled={Boolean(result)} /><span>{option}</span>{result && option === scenario.correct && <CheckCircle2 size={16} />}</label>)}</div>{!result ? <button className="button button-play" disabled={!choice}><Check size={14} />Check action</button> : <div className={`safety-feedback ${result.correct ? "success" : "needs-work"}`}><strong>{result.correct ? "Correct safe action" : "Review the safer choice"}</strong><p>{result.consequence}</p><button type="button" className="button button-secondary" onClick={next}>Next scenario <ArrowRight size={14} /></button></div>}</form></div>
    </div>
  </div>;
}

const missionSecondChecks = {
  "gravity-survey": { question: "Which model assumption keeps the simple-pendulum equation appropriate?", options: ["Small angular displacement", "Bob mass changes local gravity", "String length is measured to the bob's bottom"], correct: "Small angular displacement" },
  "sensor-repair": { question: "At constant supply voltage, what happens to current as resistance increases?", options: ["Current decreases", "Current increases", "Current stays proportional to resistance"], correct: "Current decreases" },
  "drive-design": { question: "For an external gear pair, how does the driven gear rotate?", options: ["Opposite direction to the driver", "Same direction with no idler", "It does not rotate"], correct: "Opposite direction to the driver" },
  "solution-check": { question: "In a dilution calculation, what happens to solute amount if no material is lost?", options: ["It stays constant", "It doubles automatically", "It becomes zero"], correct: "It stays constant" },
  "sort-audit": { question: "What is the comparison growth for this full bubble-sort implementation?", options: ["Quadratic in item count", "Constant for any input size", "Always logarithmic"], correct: "Quadratic in item count" },
};

function MissionMode({ getModel, getInitialParams, progress, updateProgress, record, onAskAssistant }) {
  const [missionId, setMissionId] = useState(missions[0].id);
  const [answer, setAnswer] = useState("");
  const [choice, setChoice] = useState("");
  const [feedback, setFeedback] = useState("");
  const [saved, setSaved] = useState(false);
  const mission = missions.find((item) => item.id === missionId) ?? missions[0];
  const challenge = getChallenge(mission.challengeId);
  const params = useMemo(() => createParams(challenge, getInitialParams), [challenge, getInitialParams]);
  const experiment = findExperiment(challenge.experimentId);
  const model = getModel(challenge.experimentId, params);
  const target = challenge.target({ model, params });
  const state = progress.missionStates?.[mission.id] ?? { step: 0, completed: false };
  const secondCheck = missionSecondChecks[mission.id];
  const selectMission = (id) => { setMissionId(id); setAnswer(""); setChoice(""); setFeedback(""); setSaved(false); };

  const submit = (event) => {
    event.preventDefault();
    if (state.completed) return;
    if (state.step === 0) {
      const entered = Number(answer);
      if (!Number.isFinite(entered)) return;
      const error = calculatePercentError(entered, target);
      const correct = error !== null && error <= (challenge.tolerance || 0.01);
      setFeedback(correct ? `Task complete. Calculated value ${target.toFixed(4)} ${challenge.unit} is within tolerance.` : `Not within tolerance yet. Model target is ${target.toFixed(4)} ${challenge.unit}; relative error ${error?.toFixed(2) ?? "—"}%.`);
      if (correct) updateProgress((old) => ({ ...old, missionStates: { ...old.missionStates, [mission.id]: { ...state, step: 1, completed: false, firstAnswer: entered } } }));
      return;
    }
    const correct = choice === secondCheck.correct;
    setFeedback(correct ? "Final task complete. Mission objective met." : "That does not match the model's scientific basis. Review the task and retry.");
    if (correct) {
      updateProgress((old) => ({ ...old, missionStates: { ...old.missionStates, [mission.id]: { ...state, step: 2, completed: true, secondAnswer: choice } } }));
      record("missionAttempts", { topic: mission.title, experimentId: challenge.experimentId, score: 100, correct: true });
      setSaved(true);
    } else {
      record("missionAttempts", { topic: mission.title, experimentId: challenge.experimentId, score: 0, correct: false });
    }
  };
  const restart = () => { updateProgress((old) => ({ ...old, missionStates: { ...old.missionStates, [mission.id]: { step: 0, completed: false } } })); setAnswer(""); setChoice(""); setFeedback(""); setSaved(false); };

  return <div className="advanced-mode-content">
    <FeatureTitle eyebrow="SEQUENTIAL ENGINEERING BRIEFS" title="Lab Mission Mode" description="Complete real-world inspired tasks in order. Mission values come from validated formulas and the local simulation model." icon={Zap} />
    <div className="mission-select-row">{missions.map((item) => <button key={item.id} className={`mission-card ${missionId === item.id ? "selected" : ""}`} onClick={() => selectMission(item.id)}><span className={`challenge-branch-dot branch-${item.branch}`} /><small>{departments.find((dept) => dept.id === item.branch)?.name}</small><strong>{item.title}</strong><span>{item.steps.length} tasks</span></button>)}</div>
    <div className="mission-layout">
      <div className="panel mission-brief"><span className={`tag tag-${mission.branch}`}>{mission.branch.toUpperCase()}</span><span className="eyebrow">MISSION OBJECTIVE</span><h3>{mission.title}</h3><p>{mission.success}</p><div className="mission-task-list">{mission.steps.map((step, index) => <div key={step} className={index < state.step ? "done" : index === state.step ? "active" : ""}><span>{index < state.step ? <Check size={14} /> : index + 1}</span><p>{step}</p></div>)}</div><div className="mission-readout"><span>{experiment.title} · calculated model value</span><strong>{challenge.value({ model, params })}</strong><small>Relevant relation: {challenge.formula}</small></div><AskAssistantButton onClick={() => onAskAssistant(experiment.id, params, model, `Lab mission: ${mission.title}. Current task: ${mission.steps[state.step] ?? "Mission complete"}. Success condition: ${mission.success}. Help the student understand the objective without supplying the answer.`)} label="Ask mission guide" /></div>
      <div className="panel mission-task-panel"><div className="advanced-panel-heading"><div><span className="eyebrow">TASK {Math.min(state.step + 1, mission.steps.length)} / {mission.steps.length}</span><h3>{state.completed ? "Mission complete" : state.step === 0 ? `Calculate ${challenge.title.toLowerCase()}` : secondCheck.question}</h3></div>{state.completed && <span className="mission-complete-pill"><CheckCircle2 size={14} />SUCCESS</span>}</div>
        {state.completed ? <div className="mission-report"><Award size={23} /><strong>Performance report saved</strong><p>{mission.title} completed. The calculation was checked against the model, and your report is stored locally.</p><button className="button button-secondary" onClick={restart}><RotateCcw size={14} />Restart mission</button></div> : state.step === 0 ? <form onSubmit={submit}><label className="advanced-answer-input"><span>Your calculated result ({challenge.unit})</span><input type="number" step="any" value={answer} onChange={(event) => setAnswer(event.target.value)} placeholder="Calculate from the displayed model" required /></label><div className="mission-model-tools"><MetricList model={model} /><AskAssistantButton onClick={() => onAskAssistant(experiment.id, params, model, `Mission task: calculate using ${challenge.formula}. Model context: ${challenge.value({ model, params })}. Give only a conceptual hint.`)} label="Get a hint" /></div><button className="button button-play"><Check size={14} />Verify task</button></form> : <form onSubmit={submit}><div className="safety-choice-list">{secondCheck.options.map((option) => <label key={option} className={`safety-choice ${choice === option ? "selected" : ""}`}><input type="radio" name="mission-option" checked={choice === option} onChange={() => setChoice(option)} /><span>{option}</span></label>)}</div><button className="button button-play" disabled={!choice}><Check size={14} />Complete final task</button></form>}
        {feedback && <div className={`mission-feedback ${feedback.includes("complete") || feedback.includes("met.") ? "success" : "needs-work"}`}>{feedback}</div>}
        {state.step > 0 && !state.completed && <button className="text-button" onClick={restart}><RotateCcw size={13} />Restart from task one</button>}
      </div>
    </div>
  </div>;
}

function AnalyticsMode({ progress, reports, completedRuns, customPracticals = [] }) {
  const completedExperiments = completedRuns.length;
  const scores = [...progress.challengeAttempts, ...progress.examinerAttempts, ...progress.safetyAttempts, ...progress.missionAttempts].map((item) => item.score).filter(Number.isFinite);
  const averageAccuracy = scores.length ? Math.round(scores.reduce((sum, value) => sum + value, 0) / scores.length) : null;
  const vivaScores = progress.examinerAttempts.map((item) => item.score).filter(Number.isFinite);
  const vivaAverage = vivaScores.length ? Math.round(vivaScores.reduce((sum, value) => sum + value, 0) / vivaScores.length) : null;
  const frequency = new Map();
  for (const item of [...completedRuns, ...progress.challengeAttempts, ...progress.examinerAttempts]) {
    const name = item.title ?? item.topic ?? findExperiment(item.experimentId ?? "").title;
    frequency.set(name, (frequency.get(name) ?? 0) + 1);
  }
  const frequent = [...frequency.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  const weak = [...progress.challengeAttempts, ...progress.examinerAttempts, ...progress.safetyAttempts, ...progress.missionAttempts]
    .filter((item) => item.score < 65)
    .reduce((map, item) => map.set(item.topic, Math.min(map.get(item.topic) ?? 100, item.score)), new Map());
  const hasData = completedExperiments || progress.challengeAttempts.length || progress.examinerAttempts.length || progress.safetyAttempts.length || progress.missionAttempts.length || progress.secondsSpent;
  const formattedTime = `${Math.floor(progress.secondsSpent / 60)}m ${progress.secondsSpent % 60}s`;

  return <div className="advanced-mode-content">
    <FeatureTitle eyebrow="LOCAL LEARNING RECORD" title="Learning Analytics Dashboard" description="Progress is calculated only from experiments, challenges and practice completed on this device. New learners start with an empty dashboard." icon={BarChart3} />
    {!hasData && <div className="panel analytics-empty"><div className="advanced-empty-icon"><BarChart3 size={20} /></div><span className="eyebrow">NO PROGRESS DATA YET</span><h3>Your dashboard starts with your first activity</h3><p>Complete an experiment, challenge, viva or safety scenario. Nothing is prefilled or estimated.</p></div>}
    {hasData && <>
      <div className="analytics-stat-grid"><div className="analytics-stat-card"><FlaskConical size={17} /><span>EXPERIMENT RUNS</span><strong>{completedExperiments}</strong><small>{customPracticals.filter((item) => item.status === "completed").length} custom practicals saved</small></div><div className="analytics-stat-card"><Target size={17} /><span>CHALLENGES</span><strong>{progress.challengeAttempts.filter((item) => item.correct).length}</strong><small>{progress.challengeAttempts.length} attempts recorded</small></div><div className="analytics-stat-card"><Activity size={17} /><span>AVERAGE SCORE</span><strong>{averageAccuracy === null ? "—" : `${averageAccuracy}%`}</strong><small>{scores.length ? `${scores.length} scored activities` : "No scored activities yet"}</small></div><div className="analytics-stat-card"><CircleHelp size={17} /><span>VIVA AVERAGE</span><strong>{vivaAverage === null ? "—" : `${vivaAverage}%`}</strong><small>{progress.examinerAttempts.length} viva sessions</small></div><div className="analytics-stat-card"><Clock3 size={17} /><span>ADVANCED LAB TIME</span><strong>{formattedTime}</strong><small>Time spent in this advanced learning area</small></div><div className="analytics-stat-card"><BookOpen size={17} /><span>SAVED REPORTS</span><strong>{reports.length}</strong><small>Experiment reports on this device</small></div></div>
      <div className="analytics-detail-grid"><div className="panel analytics-list-panel"><span className="eyebrow">FREQUENTLY ATTEMPTED</span><h3>Topics you return to</h3>{frequent.length ? frequent.map(([name, count]) => <div className="analytics-rank-row" key={name}><span>{name}</span><strong>{count} attempts</strong></div>) : <p className="advanced-muted">Complete more activities to build a frequency summary.</p>}</div><div className="panel analytics-list-panel weak-topics-panel"><span className="eyebrow">IMPROVEMENT AREAS</span><h3>Topics to revisit</h3>{weak.size ? [...weak.entries()].map(([topic, score]) => <div className="analytics-rank-row" key={topic}><span>{topic}</span><strong>{score}% · review</strong></div>) : <p className="advanced-muted">No low-scoring attempts recorded. Complete more scored activities to get topic-specific suggestions.</p>}</div></div>
      <div className="panel analytics-integrity-note"><ShieldCheck size={16} /><span>These analytics are local and based on recorded activity only. Time is tracked only while this page is open; no missing history is estimated.</span></div>
    </>}
  </div>;
}

export default function AdvancedLab({ getModel, getInitialParams, onAskAssistant, completedRuns = [], reports = [], customPracticals = [] }) {
  const [activeTab, setActiveTab] = useState("challenges");
  const [progress, setProgress] = useState(readProgress);
  const [showNav, setShowNav] = useState(false);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setProgress((current) => ({ ...current, secondsSpent: current.secondsSpent + 1 }));
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);
  useEffect(() => { writeProgress(progress); }, [progress]);

  const record = (key, entry) => setProgress((current) => {
    const next = { ...current, [key]: [...(current[key] ?? []), { ...entry, savedAt: new Date().toISOString() }].slice(-200) };
    writeProgress(next);
    return next;
  });
  const updateProgress = (updater) => setProgress((current) => {
    const next = updater(current);
    writeProgress(next);
    return next;
  });

  const ask = (experimentId, params, model, context) => onAskAssistant(experimentId, params, model, context);
  let content;
  if (activeTab === "challenges") content = <ChallengeMode getModel={getModel} getInitialParams={getInitialParams} record={record} onAskAssistant={ask} />;
  else if (activeTab === "faults") content = <FaultDetection record={record} onAskAssistant={ask} />;
  else if (activeTab === "what-if") content = <WhatIfMode getModel={getModel} getInitialParams={getInitialParams} onAskAssistant={ask} />;
  else if (activeTab === "examiner") content = <ExaminerMode record={record} onAskAssistant={ask} />;
  else if (activeTab === "equipment") content = <EquipmentExplorer />;
  else if (activeTab === "comparison") content = <ComparisonMode getModel={getModel} getInitialParams={getInitialParams} onAskAssistant={ask} />;
  else if (activeTab === "safety") content = <SafetyMode record={record} />;
  else if (activeTab === "missions") content = <MissionMode getModel={getModel} getInitialParams={getInitialParams} progress={progress} updateProgress={updateProgress} record={record} onAskAssistant={ask} />;
  else content = <AnalyticsMode progress={progress} reports={reports} completedRuns={completedRuns} customPracticals={customPracticals} />;

  const activeLabel = TABS.find((item) => item.id === activeTab)?.label ?? "Advanced Lab";
  const ActiveIcon = TABS.find((item) => item.id === activeTab)?.icon ?? FlaskConical;

  return (
    <motion.div className="page-content advanced-lab-page" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
      <div className="page-intro advanced-lab-intro"><div><span className="eyebrow"><span className="live-dot" /> FIELDWORK · ADVANCED SYSTEMS</span><h1>Advanced Lab</h1><p>Challenge yourself, investigate faults and compare scientific models.</p></div><button className="button button-secondary advanced-nav-toggle" onClick={() => setShowNav((value) => !value)}><ActiveIcon size={15} />{activeLabel}<ChevronRight size={14} /></button></div>
      <div className={`advanced-tab-strip ${showNav ? "expanded" : ""}`} role="tablist" aria-label="Advanced laboratory tools">{TABS.map((item) => { const Icon = item.icon; return <button key={item.id} role="tab" aria-selected={activeTab === item.id} className={activeTab === item.id ? "selected" : ""} onClick={() => { setActiveTab(item.id); setShowNav(false); }}><Icon size={15} /><span>{item.label}</span></button>; })}</div>
      <div className="advanced-page-content" key={activeTab}>{content}</div>
    </motion.div>
  );
}
