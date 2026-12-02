import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  Activity, AlertTriangle, ArrowDown, ArrowRight, BookMarked, Check, CheckCircle2,
  ChevronRight, ClipboardCheck, Clock3, Download, FileText, FlaskConical, Gauge,
  Lightbulb, Microscope, Play, Plus, RotateCcw, Save, Scale, Search, ShieldCheck,
  SlidersHorizontal, Sparkles, StopCircle, Trash2, Trophy, Workflow, Wrench, X,
  Cog, Fingerprint,
} from "lucide-react";
import { experimentsList, findExperiment } from "../data/labs.js";
import { analyzeCustomExperiment } from "../customPracticalEngine.js";
import {
  APPARATUS, ASSEMBLIES, LAB_BRANCHES, LAB_MODULES, MISTAKE_SCENARIOS,
  MYSTERY_CASES, PHARMACY_SUBJECTS, SETUP_TEMPLATES, SPECIMENS,
  runSetupModel, summarizeNumbers,
} from "../labModules.js";

const EquipmentScene = lazy(() => import("../advanced/EquipmentScene.jsx").then((module) => ({ default: module.EquipmentScene })));
const LIBRARY_KEY = "fieldwork-custom-setups-v2";
const PROCEDURE_KEY = "fieldwork-generated-procedures";
const ANALYTICS_KEY = "fieldwork-interactive-analytics";

const iconMap = {
  Workflow, Wrench, Cog, Scale, Microscope, ClipboardCheck, Fingerprint,
  SlidersHorizontal, FileText, Trophy,
};

function readStored(key, fallback) {
  try {
    const value = JSON.parse(localStorage.getItem(key) ?? "null");
    return value ?? fallback;
  } catch {
    return fallback;
  }
}

function writeStored(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Current-session interaction remains available if browser storage is full.
  }
}

function csvDownload(name, rows) {
  const body = rows.map((row) => row.map((cell) => `"${String(cell ?? "").replaceAll('"', '""')}"`).join(",")).join("\r\n");
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([body], { type: "text/csv;charset=utf-8" }));
  link.download = name;
  link.click();
  URL.revokeObjectURL(link.href);
}

function parseCsvNumbers(text) {
  const values = [];
  const invalid = [];
  text.split(/\r?\n/).forEach((line, index) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    const cells = trimmed.split(/[,\t;]/).map((cell) => cell.trim());
    const candidate = cells.length > 1 ? cells[1] : cells[0];
    if (!candidate) {
      invalid.push({ row: index + 1, value: "missing value" });
      return;
    }
    const number = Number(candidate);
    if (Number.isFinite(number)) values.push(number);
    else if (index > 0 || /[-+.\d]/.test(candidate)) invalid.push({ row: index + 1, value: candidate });
  });
  return { values, invalid };
}

function ModuleHeading({ module, description, action }) {
  const Icon = iconMap[module.icon] ?? Sparkles;
  return <div className="il-heading">
    <div className="il-heading-icon"><Icon size={19} /></div>
    <div><span className="eyebrow">{module.category.toUpperCase()} · INTERACTIVE LABS</span><h1>{module.label}</h1><p>{description}</p></div>
    {action && <div className="il-heading-action">{action}</div>}
  </div>;
}

function PanelTitle({ eyebrow, title, icon: Icon = Activity, action }) {
  return <div className="il-panel-title"><div><span className="eyebrow">{eyebrow}</span><h2>{title}</h2></div>{action ?? <Icon size={17} />}</div>;
}

function StatPill({ label, value }) {
  return <div className="il-stat"><small>{label}</small><strong>{value}</strong></div>;
}

function SelectField({ label, value, onChange, children }) {
  return <label className="il-field"><span>{label}</span><select value={value} onChange={onChange}>{children}</select></label>;
}

function InputField({ label, value, onChange, ...props }) {
  return <label className="il-field"><span>{label}</span><input value={value} onChange={onChange} {...props} /></label>;
}

function ModelResult({ result, source = "Calculated educational model output" }) {
  if (!result) return null;
  return <div className="il-result">
    <div className="il-result-top"><CheckCircle2 size={17} /><strong>Simulation result</strong><small>{source}</small></div>
    <div className="il-metric-grid">{result.metrics.map(([label, value]) => <div className="il-metric" key={label}><small>{label}</small><strong>{value}</strong></div>)}</div>
    {result.observations?.length > 0 && <div className="il-table-scroll"><table><thead><tr>{Object.keys(result.observations[0]).map((key) => <th key={key}>{key}</th>)}</tr></thead><tbody>{result.observations.slice(0, 8).map((row, index) => <tr key={index}>{Object.values(row).map((value, cell) => <td key={cell}>{typeof value === "number" ? Number(value.toPrecision(5)) : value}</td>)}</tr>)}</tbody></table></div>}
    {result.formula && <p className="il-formula"><span>MODEL</span>{result.formula}</p>}
  </div>;
}

function SetupBuilder({ onNotebook, onRecord, onAskAssistant }) {
  const [templateId, setTemplateId] = useState("circuit");
  const template = SETUP_TEMPLATES[templateId];
  const branchItems = APPARATUS[template.branch] ?? [];
  const [title, setTitle] = useState(template.label);
  const [placed, setPlaced] = useState([]);
  const [connections, setConnections] = useState([]);
  const [connectMode, setConnectMode] = useState(false);
  const [pendingConnection, setPendingConnection] = useState(null);
  const [params, setParams] = useState({ voltage: 9, resistance: 1000, length: 1.2, gravity: 9.81, load: 20, efficiency: 0.82, rate: 0.035, equivalence: 5 });
  const [status, setStatus] = useState("");
  const [result, setResult] = useState(null);
  const [running, setRunning] = useState(false);
  const [paused, setPaused] = useState(false);
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const [savedSetups, setSavedSetups] = useState(() => readStored(LIBRARY_KEY, []));
  const canvasRef = useRef(null);
  const valid = useMemo(() => {
    const names = new Set(placed.map((item) => item.name));
    const expectedEdges = new Set(template.edges.map(([from, to]) => `${from}|${to}`));
    const edges = new Set(connections.map((edge) => {
      const from = placed.find((item) => item.id === edge.from)?.name;
      const to = placed.find((item) => item.id === edge.to)?.name;
      return from && to ? `${from}|${to}` : "";
    }));
    const missingParts = template.required.filter((name) => !names.has(name));
    const missingEdges = template.edges.filter(([from, to]) => !edges.has(`${from}|${to}`));
    const incorrectEdges = [...edges].filter((edge) => edge && !expectedEdges.has(edge));
    return { valid: missingParts.length === 0 && missingEdges.length === 0 && incorrectEdges.length === 0, missingParts, missingEdges, incorrectEdges };
  }, [connections, placed, template]);
  useEffect(() => {
    if (!running) return undefined;
    const timer = window.setInterval(() => {
      setRemainingSeconds((seconds) => {
        if (seconds <= 1) {
          window.clearInterval(timer);
          setRunning(false);
          setPaused(false);
          setStatus("Simulation complete. Readings remain available for review.");
          return 0;
        }
        return seconds - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [running]);

  const setParam = (key, value) => setParams((current) => ({ ...current, [key]: Number(value) }));
  const addPart = (item, x = 48, y = 48) => {
    const [name, description, detail, type] = item;
    setPlaced((current) => [...current, { id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, name, description, detail, type, x, y }]);
    setResult(null);
  };
  const handleDrop = (event) => {
    event.preventDefault();
    const raw = event.dataTransfer.getData("application/x-lab-equipment");
    if (!raw || !canvasRef.current) return;
    const bounds = canvasRef.current.getBoundingClientRect();
    const x = Math.min(92, Math.max(8, ((event.clientX - bounds.left) / bounds.width) * 100));
    const y = Math.min(88, Math.max(12, ((event.clientY - bounds.top) / bounds.height) * 100));
    try {
      const item = JSON.parse(raw);
      if (item.id) setPlaced((current) => current.map((part) => part.id === item.id ? { ...part, x, y } : part));
      else addPart(item, x, y);
    } catch {
      setStatus("That equipment could not be added. Choose it from the library.");
    }
  };
  const choosePart = (id) => {
    if (!connectMode) return;
    if (!pendingConnection) {
      setPendingConnection(id);
      return;
    }
    if (pendingConnection !== id) {
      setConnections((current) => [...current, { from: pendingConnection, to: id }]);
      setResult(null);
    }
    setPendingConnection(null);
  };
  const changeTemplate = (id) => {
    setTemplateId(id);
    setTitle(SETUP_TEMPLATES[id].label);
    setPlaced([]);
    setConnections([]);
    setResult(null);
    setStatus("");
  };
  const reset = () => {
    setRunning(false);
    setPaused(false);
    setRemainingSeconds(0);
    setPlaced([]);
    setConnections([]);
    setResult(null);
    setStatus("Workspace reset. Add equipment from the library.");
  };
  const start = () => {
    if (paused && result) {
      setPaused(false);
      setRunning(true);
      setStatus("Simulation resumed.");
      return;
    }
    if (!valid.valid) {
      setStatus(`Setup incomplete. Add ${valid.missingParts.join(", ") || "the missing required connections"}.`);
      return;
    }
    const model = runSetupModel(template.model, params);
    setResult(model);
    setRunning(true);
    setPaused(false);
    setRemainingSeconds(5);
    setStatus("Validated setup running. Readings are calculated by the selected educational model.");
    onRecord("setupsRun", { title, template: templateId });
  };
  const save = () => {
    const setup = { id: `setup-${Date.now()}`, title: title.trim() || template.label, templateId, placed, connections, params, savedAt: new Date().toISOString() };
    const next = [setup, ...savedSetups.filter((item) => item.title !== setup.title)].slice(0, 30);
    setSavedSetups(next);
    writeStored(LIBRARY_KEY, next);
    setStatus(`Saved "${setup.title}" in this browser.`);
    onRecord("setupsSaved", { title: setup.title });
  };
  const restore = (setup) => {
    changeTemplate(setup.templateId);
    setTitle(setup.title);
    setPlaced(setup.placed);
    setConnections(setup.connections);
    setParams(setup.params);
    setStatus(`Loaded "${setup.title}".`);
  };
  const notebook = () => {
    if (!result) {
      setStatus("Run a validated setup before generating its notebook.");
      return;
    }
    const yKey = Object.keys(result.observations?.[0] ?? {}).find((key) => key !== "time" && typeof result.observations[0][key] === "number") ?? "";
    const run = {
      experimentId: template.model === "pendulum" ? "simple-pendulum" : template.model === "circuit" ? "ohms-law" : template.model === "pulley" ? "pulley-system" : "titration",
      title: title.trim() || template.label,
      department: template.branch,
      parameters: params,
      metrics: result.metrics,
      observations: result.observations,
      formula: result.formula,
      graphYKey: yKey,
      graphLabel: yKey || "Model output",
      modelSource: "Validated custom setup educational model",
      completedAt: new Date().toISOString(),
      customBrief: {
        objective: `Build and investigate ${title.trim() || template.label} using supported apparatus.`,
        apparatus: `${placed.map((item) => item.description).join(", ")}. ${template.description}`,
        theory: template.description,
        procedure: [`Arrange ${template.required.join(", ")}.`, "Connect each required pair shown in the setup checklist.", "Run the supported model and record its calculated output.", "Change one model parameter and compare the new output."],
        precautions: "This is an educational simulation. Model readings are not physical measurements; confirm real procedures and apparatus with an instructor.",
        category: template.subject,
        viva: [["What does the model calculate?", template.formula], ["Are these physical measurements?", "No. They are calculated outputs from the selected educational model."]],
      },
    };
    onNotebook(run);
  };
  const correctEdges = new Set(template.edges.map(([from, to]) => `${from}|${to}`));
  const actualEdges = connections.map((edge) => {
    const from = placed.find((item) => item.id === edge.from)?.name;
    const to = placed.find((item) => item.id === edge.to)?.name;
    return { ...edge, fromName: from, toName: to, correct: correctEdges.has(`${from}|${to}`) };
  });

  return <div className="il-module-content">
    <div className="il-two-col">
      <section className="panel il-panel">
        <PanelTitle eyebrow="START WITH A SUPPORTED TEMPLATE" title="Choose your experiment" icon={FlaskConical} />
        <div className="il-field-grid">
          <SelectField label="Experiment template" value={templateId} onChange={(event) => changeTemplate(event.target.value)}>
            {Object.entries(SETUP_TEMPLATES).map(([id, item]) => <option value={id} key={id}>{item.label}</option>)}
          </SelectField>
          <InputField label="Setup name" value={title} maxLength={70} onChange={(event) => setTitle(event.target.value)} />
        </div>
        <p className="il-disclosure"><ShieldCheck size={15} />{template.description}</p>
        <div className="il-parameter-row">
          {template.model === "circuit" && <><InputField label="Source voltage (V)" type="number" min="0" max="24" step="0.5" value={params.voltage} onChange={(event) => setParam("voltage", event.target.value)} /><InputField label="Resistance (Ω)" type="number" min="1" max="100000" value={params.resistance} onChange={(event) => setParam("resistance", event.target.value)} /></>}
          {template.model === "pendulum" && <><InputField label="Effective length (m)" type="number" min="0.05" max="5" step="0.05" value={params.length} onChange={(event) => setParam("length", event.target.value)} /><InputField label="Gravity (m/s²)" type="number" min="0.1" max="25" step="0.01" value={params.gravity} onChange={(event) => setParam("gravity", event.target.value)} /></>}
          {template.model === "pulley" && <><InputField label="Load (N)" type="number" min="0" max="1000" step="1" value={params.load} onChange={(event) => setParam("load", event.target.value)} /><InputField label="Assumed efficiency (%)" type="number" min="1" max="100" value={Math.round(params.efficiency * 100)} onChange={(event) => setParam("efficiency", Number(event.target.value) / 100)} /></>}
          {template.model === "dissolution" && <InputField label="Illustrative release constant (min⁻¹)" type="number" min="0.001" max="0.2" step="0.001" value={params.rate} onChange={(event) => setParam("rate", event.target.value)} />}
          {template.model === "titration" && <InputField label="Modeled equivalence volume (mL)" type="number" min="1" max="10" step="0.5" value={params.equivalence} onChange={(event) => setParam("equivalence", event.target.value)} />}
        </div>
      </section>
      <section className="panel il-panel">
        <PanelTitle eyebrow="EQUIPMENT LIBRARY" title={`${template.branch[0].toUpperCase()}${template.branch.slice(1)} · ${template.subject}`} icon={Search} />
        <div className="il-equipment-library">
          {branchItems.map((item) => <button key={item[0]} className="il-equipment-item" draggable onDragStart={(event) => event.dataTransfer.setData("application/x-lab-equipment", JSON.stringify(item))} onClick={() => addPart(item)}>
            <span className="il-item-glyph">{item[3].slice(0, 2).toUpperCase()}</span><span><strong>{item[0]}</strong><small>{item[1]} · {item[2]}</small></span><Plus size={14} />
          </button>)}
        </div>
      </section>
    </div>

    <section className="panel il-panel">
      <div className="il-workspace-heading"><PanelTitle eyebrow="DRAG, PLACE, CONNECT" title="Experimental setup workspace" icon={Workflow} /><div className="il-toolbar">
        <button className={`button button-secondary ${connectMode ? "is-selected" : ""}`} onClick={() => { setConnectMode((value) => !value); setPendingConnection(null); }}>{connectMode ? "Exit connect mode" : "Connect components"}</button>
        <button className="button button-secondary" onClick={save}><Save size={14} /> Save setup</button>
        <button className="button button-secondary" onClick={reset}><RotateCcw size={14} /> Reset</button>
      </div></div>
      <div className="il-setup-layout">
        <div ref={canvasRef} className={`il-setup-canvas ${connectMode ? "connect-active" : ""}`} onDragOver={(event) => event.preventDefault()} onDrop={handleDrop} aria-label="Experimental setup drop workspace">
          <div className="il-canvas-grid" />
          <div className="il-canvas-label"><span>SETUP CANVAS</span><small>{connectMode ? "Select two components to connect" : "Drag items here · select two components in connect mode"}</small></div>
          <svg className="il-connection-svg" aria-hidden="true">
            {actualEdges.map((edge, index) => {
              const from = placed.find((item) => item.id === edge.from);
              const to = placed.find((item) => item.id === edge.to);
              if (!from || !to) return null;
              return <line key={index} x1={`${from.x}%`} y1={`${from.y}%`} x2={`${to.x}%`} y2={`${to.y}%`} className={edge.correct ? "edge-valid" : "edge-invalid"} />;
            })}
          </svg>
          {placed.map((item) => <div key={item.id} draggable className={`il-placed-part ${pendingConnection === item.id ? "is-pending" : ""}`} style={{ left: `${item.x}%`, top: `${item.y}%` }} onDragStart={(event) => event.dataTransfer.setData("application/x-lab-equipment", JSON.stringify({ id: item.id }))} onClick={() => choosePart(item.id)}>
            <strong>{item.name}</strong>
            <small>{item.description}</small>
            <select aria-label={`Replace ${item.name}`} value="" onClick={(event) => event.stopPropagation()} onChange={(event) => {
              const replacement = branchItems.find((part) => part[0] === event.target.value);
              if (replacement) setPlaced((current) => current.map((part) => part.id === item.id ? { ...part, name: replacement[0], description: replacement[1], detail: replacement[2], type: replacement[3] } : part));
              setResult(null);
            }}><option value="">Replace…</option>{branchItems.filter((part) => part[0] !== item.name).map((part) => <option key={part[0]} value={part[0]}>{part[0]}</option>)}</select>
            <button type="button" className="il-remove-part" aria-label={`Remove ${item.name}`} onClick={(event) => { event.stopPropagation(); setPlaced((current) => current.filter((part) => part.id !== item.id)); setConnections((current) => current.filter((edge) => edge.from !== item.id && edge.to !== item.id)); setResult(null); }}><X size={12} /></button>
          </div>)}
          {!placed.length && <div className="il-canvas-empty"><Workflow size={24} /><strong>Drop apparatus here</strong><span>Or tap an item in the library to add it.</span></div>}
        </div>
        <aside className="il-validation">
          <span className="eyebrow">VALIDATION CHECKLIST</span>
          <h3>{valid.valid ? "Setup connections are valid" : "Complete the setup"}</h3>
          <div className="il-checklist">{template.edges.map(([from, to]) => {
            const found = actualEdges.some((edge) => edge.fromName === from && edge.toName === to);
            return <span key={`${from}-${to}`} className={found ? "is-done" : ""}>{found ? <Check size={13} /> : <ChevronRight size={13} />}{from} → {to}</span>;
          })}</div>
          {actualEdges.some((edge) => !edge.correct) && <p className="il-error"><AlertTriangle size={14} /> One or more connections do not match the validated graph. Remove incorrect links before running.</p>}
          {connections.length > 0 && <div className="il-edge-list" aria-label="Current component connections">{actualEdges.map((edge, index) => <button key={`${edge.from}-${edge.to}-${index}`} className={edge.correct ? "valid" : "invalid"} onClick={() => { setConnections((current) => current.filter((_, edgeIndex) => edgeIndex !== index)); setResult(null); }} title="Remove connection"><span>{edge.fromName} → {edge.toName}</span><X size={12} /></button>)}</div>}
          <div className="il-transport">
            <button className="button button-play" disabled={running && !paused} onClick={start}><Play size={14} />{paused ? "Resume" : "Start"}</button>
            <button className="button button-secondary" disabled={!running} onClick={() => { setPaused(true); setRunning(false); setStatus("Simulation paused. Current calculated readings are retained."); }}><Activity size={14} />Pause</button>
            <button className="button button-secondary" disabled={!running && !paused} onClick={() => { setRunning(false); setPaused(false); setRemainingSeconds(0); setStatus("Simulation stopped. Reset to clear the current run."); }}><StopCircle size={14} />Stop</button>
          </div>
          {running && <p className="il-subtle" aria-live="polite">Model session · {remainingSeconds}s remaining</p>}
          {status && <p className="il-status" role="status">{status}</p>}
        </aside>
      </div>
      <div className="il-inline-actions">
        <button className="text-button" onClick={() => onAskAssistant({ branch: template.branch, subject: template.subject, experiment: title, parameters: params, readings: result?.metrics ?? [], currentTask: "Build and validate an experimental setup" })}><Sparkles size={14} /> Ask AI assistant about this setup</button>
        {result && <button className="button button-play" onClick={notebook}><BookMarked size={14} /> Generate Practical Notebook</button>}
      </div>
      {result && <ModelResult result={result} />}
    </section>
    {savedSetups.length > 0 && <section className="panel il-panel"><PanelTitle eyebrow="SAVED IN THIS BROWSER" title="Your custom setups" icon={Save} /><div className="il-saved-grid">{savedSetups.map((setup) => <div className="il-saved-card" key={setup.id}><strong>{setup.title}</strong><small>{SETUP_TEMPLATES[setup.templateId]?.label ?? setup.templateId} · {new Date(setup.savedAt).toLocaleDateString()}</small><div><button className="text-button" onClick={() => restore(setup)}>Load setup</button><button className="il-icon-button" aria-label={`Delete ${setup.title}`} onClick={() => { const next = savedSetups.filter((item) => item.id !== setup.id); setSavedSetups(next); writeStored(LIBRARY_KEY, next); }}><Trash2 size={14} /></button></div></div>)}</div></section>}
  </div>;
}

function MistakeSimulator({ onRecord, onAskAssistant }) {
  const [branch, setBranch] = useState("all");
  const options = MISTAKE_SCENARIOS.filter((item) => branch === "all" || item.branch === branch);
  const [scenarioId, setScenarioId] = useState(options[0].id);
  const scenario = MISTAKE_SCENARIOS.find((item) => item.id === scenarioId) ?? options[0] ?? MISTAKE_SCENARIOS[0];
  const [inspected, setInspected] = useState(false);
  const [hintCount, setHintCount] = useState(0);
  const [diagnosis, setDiagnosis] = useState("");
  const [correction, setCorrection] = useState("");
  const [correctionApplied, setCorrectionApplied] = useState(false);
  const [result, setResult] = useState(null);
  const changeBranch = (value) => {
    setBranch(value);
    const next = MISTAKE_SCENARIOS.find((item) => value === "all" || item.branch === value);
    if (next) resetScenario(next.id);
  };
  const resetScenario = (id) => { setScenarioId(id); setInspected(false); setHintCount(0); setDiagnosis(""); setCorrection(""); setCorrectionApplied(false); setResult(null); };
  const evaluate = () => {
    const diagnosisCorrect = diagnosis === scenario.diagnosis;
    const correctionCorrect = correction === scenario.fix && correctionApplied;
    const procedureChecked = inspected;
    const score = Math.max(0, (diagnosisCorrect ? 45 : 0) + (correctionCorrect ? 45 : 0) + (procedureChecked ? 10 : 0) - hintCount * 5);
    setResult({ diagnosisCorrect, correctionCorrect, score });
    onRecord("mistakesSolved", { id: scenario.id, score, correct: diagnosisCorrect && correctionCorrect });
  };
  return <div className="il-module-content">
    <div className="il-filters"><SelectField label="Branch" value={branch} onChange={(event) => changeBranch(event.target.value)}><option value="all">All branches</option>{LAB_BRANCHES.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}</SelectField><SelectField label="Scenario" value={scenario.id} onChange={(event) => resetScenario(event.target.value)}>{options.map((item) => <option key={item.id} value={item.id}>{item.title} · {item.level}</option>)}</SelectField><span className="il-badge">Predefined case · {scenario.level}</span></div>
    <div className="il-two-col">
      <section className="panel il-panel"><PanelTitle eyebrow={`${scenario.branch.toUpperCase()} · CONTROLLED CASE`} title={scenario.title} icon={AlertTriangle} /><p className="il-lead">{scenario.setup}</p><button className="button button-secondary" onClick={() => setInspected(true)}><Search size={14} />Inspect equipment and readings</button>{inspected && <div className="il-reading-list">{scenario.readings.map(([label, value]) => <div key={label}><span>{label}</span><strong>{value}</strong></div>)}</div>}<p className="il-disclosure"><ShieldCheck size={14} />All readings are fixed educational scenario data, not actual instrument measurements.</p></section>
      <section className="panel il-panel"><PanelTitle eyebrow="DIAGNOSE · CORRECT · EXPLAIN" title="Your troubleshooting report" icon={Wrench} />
        <SelectField label="Identify the mistake" value={diagnosis} onChange={(event) => setDiagnosis(event.target.value)}><option value="">Choose a diagnosis</option>{[scenario.diagnosis, ...scenario.hints.map((_, index) => `Alternative diagnosis ${index + 1}`)].map((item) => <option key={item}>{item}</option>)}</SelectField>
        <SelectField label="Choose a correction" value={correction} onChange={(event) => { setCorrection(event.target.value); setCorrectionApplied(false); setResult(null); }}><option value="">Choose a corrective action</option>{[scenario.fix, "Repeat the same setup without checking", "Change an unrelated parameter"].map((item) => <option key={item}>{item}</option>)}</SelectField>
        <div className="il-button-row"><button className="text-button" disabled={hintCount >= scenario.hints.length} onClick={() => setHintCount((value) => value + 1)}><Lightbulb size={14} />{hintCount >= scenario.hints.length ? "All hints shown" : `Hint ${hintCount + 1}`}</button><button className="button button-secondary" disabled={!inspected || !correction || correctionApplied} onClick={() => setCorrectionApplied(true)}><Wrench size={14} />Apply correction to model</button><button className="button button-play" disabled={!inspected || !diagnosis || !correctionApplied || result !== null} onClick={evaluate}>Evaluate correction</button></div>
        {correctionApplied && <p className={`il-feedback-line ${correction === scenario.fix ? "good" : "review"}`}>{correction === scenario.fix ? `Correction applied: ${scenario.fix}.` : "That action has been applied; the simulated fault remains for evaluation."}</p>}
        {hintCount > 0 && <p className="il-hint"><Lightbulb size={15} />{scenario.hints[hintCount - 1]}</p>}
        {result && <div className={`il-feedback ${result.score >= 75 ? "good" : "review"}`}><strong>{result.score >= 75 ? "Correction evaluated" : "Review the case evidence"}</strong><p>Diagnosis: {result.diagnosisCorrect ? "correct" : "not correct"} · Correction: {result.correctionCorrect ? "correct" : "not correct"} · Procedure check: {inspected ? "complete" : "not complete"}</p><div className="il-score-line"><span>Rubric score</span><b>{result.score}/100</b></div><p><strong>Why:</strong> {scenario.explanation}</p><p><strong>Correct method:</strong> {scenario.procedure}</p><button className="text-button" onClick={() => onAskAssistant({ branch: scenario.branch, experiment: scenario.title, readings: scenario.readings, mistake: scenario.diagnosis, correction: scenario.fix, currentTask: "Explain my troubleshooting evaluation" })}><Sparkles size={14} /> Ask assistant about this case</button></div>}
      </section>
    </div>
  </div>;
}

function AssemblyLab({ onRecord }) {
  const [assemblyId, setAssemblyId] = useState("motor");
  const assembly = ASSEMBLIES.find((item) => item.id === assemblyId) ?? ASSEMBLIES[0];
  const [selectedPart, setSelectedPart] = useState("");
  const [placed, setPlaced] = useState([]);
  const [errors, setErrors] = useState([]);
  const [finished, setFinished] = useState(false);
  const [resetToken, setResetToken] = useState(0);
  const [hint, setHint] = useState(false);
  const [zoom, setZoom] = useState(1);
  const currentExpected = assembly.order[placed.length];
  const correctCount = placed.filter((part, index) => part === assembly.order[index]).length;
  const score = Math.max(0, Math.round((correctCount / assembly.order.length) * 100) - errors.length * 5);
  const selectAssembly = (id) => { setAssemblyId(id); setSelectedPart(""); setPlaced([]); setErrors([]); setFinished(false); setHint(false); };
  const placePart = (part = selectedPart) => {
    if (!part || finished) return;
    if (part === currentExpected) {
      setPlaced((items) => [...items, part]);
      setSelectedPart("");
      if (placed.length + 1 === assembly.order.length) {
        setFinished(true);
        onRecord("assembliesCompleted", { id: assembly.id, score: Math.max(0, Math.round(((placed.length + 1) / assembly.order.length) * 100) - errors.length * 5) });
      }
    } else {
      setErrors((items) => [...items, part]);
      setSelectedPart(part);
    }
  };
  const handlePartDrop = (event) => {
    event.preventDefault();
    const part = event.dataTransfer.getData("application/x-assembly-part");
    if (part) placePart(part);
  };
  return <div className="il-module-content">
    <div className="il-equipment-tabs">{ASSEMBLIES.map((item) => <button className={item.id === assemblyId ? "selected" : ""} key={item.id} onClick={() => selectAssembly(item.id)}>{item.title}<small>{item.branch}</small></button>)}</div>
    <div className="il-assembly-layout">
      <section className="panel il-panel"><PanelTitle eyebrow="ROTATE · ZOOM · INSPECT" title={assembly.title} icon={Cog} />
        {assembly.modelId ? <Suspense fallback={<div className="il-3d-fallback">Loading the 3D educational model…</div>}><div className="il-3d-view" style={{ transform: `scale(${zoom})` }}><EquipmentScene modelId={assembly.modelId} selectedPart={selectedPart} onSelectPart={setSelectedPart} resetToken={resetToken} /></div></Suspense>
          : <div className="il-2d-assembly"><div className="il-assembly-schematic"><span className="il-assembly-node">{assembly.title}</span><ArrowDown size={19} /><span className="il-assembly-node">{assembly.order.join("  ·  ")}</span></div><span>2D schematic alternative · no suitable 3D model is available for this assembly.</span></div>}
        <div className="il-zoom-controls"><label>Zoom <input type="range" min="0.8" max="1.25" step="0.05" value={zoom} onChange={(event) => setZoom(Number(event.target.value))} /></label><button className="button button-secondary" onClick={() => { setZoom(1); setResetToken((value) => value + 1); }}><RotateCcw size={13} />Reset view</button></div>
      </section>
      <section className="panel il-panel"><PanelTitle eyebrow="VALIDATED ASSEMBLY SEQUENCE" title="Parts and validation" icon={ClipboardCheck} /><p className="il-lead">{assembly.function}</p><div className="il-assembly-progress"><i style={{ width: `${(placed.length / assembly.order.length) * 100}%` }} /></div><small className="il-subtle">Part {Math.min(placed.length + 1, assembly.order.length)} of {assembly.order.length}</small>
        <div className="il-parts-list" onDragOver={(event) => event.preventDefault()} onDrop={handlePartDrop}>{assembly.order.map((part, index) => <button className={`il-part-choice ${placed[index] === part ? "done" : selectedPart === part ? "selected" : ""}`} key={part} draggable={!finished} onDragStart={(event) => event.dataTransfer.setData("application/x-assembly-part", part)} onClick={() => setSelectedPart(part)} disabled={finished}><span>{placed[index] === part ? <Check size={14} /> : index + 1}</span><strong>{part}</strong><small>{index < placed.length ? "Placed in sequence" : index === placed.length ? "Next required component" : "Not placed yet"}</small></button>)}</div>
        {selectedPart && <p className="il-component-function"><strong>{selectedPart}</strong> · {assembly.partFunctions?.[selectedPart] ?? "Educational component in this assembly sequence."}</p>}
        {!finished && <button className="button button-play il-place-selected" disabled={!selectedPart} onClick={() => placePart()}><Plus size={14} />Place inspected part{selectedPart ? `: ${selectedPart}` : ""}</button>}
        <button className="text-button" onClick={() => setHint(true)}><Lightbulb size={14} />Show assembly hint</button>{hint && <div className="il-hint">Next expected: <strong>{currentExpected ?? "assembly complete"}</strong>. Follow the order and inspect component function before placing.</div>}
        {errors.length > 0 && <p className="il-error"><AlertTriangle size={14} />Incorrect sequence attempts: {errors.length}. Place the highlighted next component to continue.</p>}
        {finished && <div className="il-feedback good"><strong>Assembly complete · Score {score}/100</strong><p>Correct order: {assembly.order.join(" → ")}</p><p>Each part: {assembly.function}</p></div>}
        <button className="button button-secondary" onClick={() => { setPlaced([]); setErrors([]); setFinished(false); setSelectedPart(""); setHint(false); }}><RotateCcw size={14} />Restart assembly</button>
      </section>
    </div>
  </div>;
}

function ComparisonLab({ getModel, onRecord, onAskAssistant }) {
  const supported = ["projectile-motion", "simple-pendulum", "ohms-law", "titration", "gas-laws"];
  const [experimentId, setExperimentId] = useState("simple-pendulum");
  const experiment = findExperiment(experimentId);
  const model = getModel(experimentId);
  const numericKeys = Object.keys(model.points?.[0] ?? {}).filter((key) => key !== "t" && typeof model.points?.[0]?.[key] === "number");
  const [seriesKey, setSeriesKey] = useState(numericKeys[0] ?? "");
  const [actualText, setActualText] = useState("");
  const [invalid, setInvalid] = useState([]);
  const [savedReport, setSavedReport] = useState(null);
  const onExperiment = (id) => {
    setExperimentId(id);
    const next = getModel(id);
    setSeriesKey(Object.keys(next.points?.[0] ?? {}).find((key) => key !== "t" && typeof next.points?.[0]?.[key] === "number") ?? "");
    setSavedReport(null);
  };
  const virtual = model.points.map((point) => point[seriesKey]).filter((value) => Number.isFinite(value));
  const parsed = parseCsvNumbers(actualText);
  const pairs = virtual.slice(0, parsed.values.length).map((expected, index) => {
    const actual = parsed.values[index];
    const absoluteError = Math.abs(actual - expected);
    return { index: index + 1, virtual: expected, actual, absoluteError, percentError: expected === 0 ? null : absoluteError / Math.abs(expected) * 100 };
  });
  const virtualStats = summarizeNumbers(pairs.map((row) => row.virtual));
  const actualStats = summarizeNumbers(pairs.map((row) => row.actual));
  const absStats = summarizeNumbers(pairs.map((row) => row.absoluteError));
  const maxY = Math.max(1, ...pairs.flatMap((row) => [row.virtual, row.actual]));
  const chartLine = (key) => pairs.map((row, index) => `${index ? "L" : "M"} ${36 + index * (560 / Math.max(1, pairs.length - 1))} ${190 - (row[key] / maxY) * 158}`).join(" ");
  const importCsv = async (file) => {
    if (!file) return;
    if (file.size > 1024 * 1024) { setInvalid([{ row: 0, value: "File exceeds the 1 MB limit." }]); return; }
    const text = await file.text();
    setActualText(text);
    const result = parseCsvNumbers(text);
    setInvalid(result.invalid);
    setSavedReport(null);
  };
  const saveReport = () => {
    if (!pairs.length) return;
    const report = { id: `comparison-${Date.now()}`, experiment: experiment.title, seriesKey, pairs, virtualStats, actualStats, absoluteErrorMean: absStats?.mean ?? null, savedAt: new Date().toISOString(), virtualSource: "Local educational simulation", actualSource: "Student-entered observations" };
    const saved = [report, ...readStored("fieldwork-comparison-reports", [])].slice(0, 50);
    writeStored("fieldwork-comparison-reports", saved);
    setSavedReport(report);
    onRecord("comparisonsSaved", { experimentId, rows: pairs.length });
  };
  return <div className="il-module-content">
    <section className="panel il-panel"><PanelTitle eyebrow="MODEL OUTPUT ≠ LAB MEASUREMENT" title="Choose a supported virtual experiment" icon={Scale} />
      <div className="il-field-grid"><SelectField label="Experiment" value={experimentId} onChange={(event) => onExperiment(event.target.value)}>{supported.map((id) => <option value={id} key={id}>{findExperiment(id).title}</option>)}</SelectField><SelectField label="Virtual series to compare" value={seriesKey} onChange={(event) => setSeriesKey(event.target.value)}>{numericKeys.map((key) => <option key={key}>{key}</option>)}</SelectField></div>
      <p className="il-disclosure"><ShieldCheck size={14} />Virtual readings below are generated by the selected model. Actual readings are blank until you enter or upload your own observations.</p>
      <div className="il-virtual-preview"><strong>Virtual readings · {model.points.length} model samples</strong><span>{seriesKey}: {virtual.slice(0, 5).map((value) => Number(value.toPrecision(5))).join(", ")}{virtual.length > 5 ? ", …" : ""}</span></div>
    </section>
    <div className="il-two-col">
      <section className="panel il-panel"><PanelTitle eyebrow="STUDENT DATA ONLY" title="Enter actual observations" icon={FileText} /><label className="il-field">Actual readings (one value per line, or CSV with readings in the second column)<textarea rows={9} value={actualText} onChange={(event) => { setActualText(event.target.value); setInvalid(parseCsvNumbers(event.target.value).invalid); setSavedReport(null); }} placeholder="Enter actual readings from your supervised experiment. Example:\n1.21\n1.24\n1.20" /></label><label className="il-upload-label"><Download size={14} />Upload CSV<input type="file" accept=".csv,text/csv" onChange={(event) => importCsv(event.target.files?.[0])} /></label>{invalid.length > 0 && <p className="il-error"><AlertTriangle size={14} />{invalid.length} invalid row(s): {invalid.slice(0, 3).map((item) => `row ${item.row} (“${item.value}”)`).join(", ")}. Non-numeric values are excluded.</p>}<p className="il-subtle">{parsed.values.length} valid actual values · {Math.max(0, virtual.length - parsed.values.length)} missing values are not imputed.</p></section>
      <section className="panel il-panel"><PanelTitle eyebrow="PAIRED VALUES" title="Comparison statistics" icon={Activity} />{pairs.length ? <><div className="il-stat-grid"><StatPill label="Paired rows" value={pairs.length} /><StatPill label="Mean virtual" value={virtualStats.mean.toPrecision(5)} /><StatPill label="Mean actual" value={actualStats.mean.toPrecision(5)} /><StatPill label="Mean absolute error" value={absStats.mean.toPrecision(5)} /><StatPill label="Actual SD (population)" value={actualStats.standardDeviation.toPrecision(5)} /></div><div className="il-chart"><svg viewBox="0 0 620 220" role="img" aria-label="Virtual and actual observation comparison chart"><path d="M36 190H596M36 20V190" stroke="currentColor" opacity=".35" /><path d={chartLine("virtual")} fill="none" stroke="#54d9d0" strokeWidth="3" /><path d={chartLine("actual")} fill="none" stroke="#ab8bf4" strokeWidth="3" strokeDasharray="7 5" />{pairs.map((row, index) => <circle key={row.index} cx={36 + index * (560 / Math.max(1, pairs.length - 1))} cy={190 - (row.actual / maxY) * 158} r="3.5" fill="#ab8bf4" />)}</svg><div className="il-chart-legend"><span>Virtual model</span><span>Actual student data</span></div></div><div className="il-table-scroll"><table><thead><tr><th>Sample</th><th>Virtual</th><th>Actual</th><th>Absolute error</th><th>Percentage error</th></tr></thead><tbody>{pairs.map((row) => <tr key={row.index}><td>{row.index}</td><td>{row.virtual.toPrecision(5)}</td><td>{row.actual.toPrecision(5)}</td><td>{row.absoluteError.toPrecision(5)}</td><td>{row.percentError === null ? "N/A (zero reference)" : `${row.percentError.toFixed(2)}%`}</td></tr>)}</tbody></table></div><div className="il-button-row"><button className="button button-play" onClick={saveReport}>Save comparison report</button><button className="button button-secondary" onClick={() => csvDownload("real-vs-virtual-report.csv", [["Source", "Value", "Absolute error", "Percentage error"], ...pairs.map((row) => ["Virtual / Actual pair", `${row.virtual} / ${row.actual}`, row.absoluteError, row.percentError ?? "N/A"])])}><Download size={14} />Export report</button></div>{savedReport && <p className="il-status">Comparison report saved locally at {new Date(savedReport.savedAt).toLocaleTimeString()}.</p>}<p className="il-disclosure">Possible differences include instrument resolution, calibration, environmental conditions, operator technique, model assumptions, and random error. Standard deviation shown is population SD (divide by n).</p></> : <div className="il-empty-state">Enter at least one valid actual reading to calculate a paired comparison. No actual values are generated.</div>}</section>
    </div>
    {pairs.length > 0 && <button className="text-button" onClick={() => onAskAssistant({ branch: experiment.department, experiment: experiment.title, parameters: {}, readings: [["Virtual series", seriesKey], ["Paired rows", pairs.length], ["Mean absolute error", absStats.mean]], currentTask: "Interpret my virtual-versus-actual comparison" })}><Sparkles size={14} />Ask AI assistant about the comparison</button>}
  </div>;
}

function SpecimenArtwork({ kind, label, zoom, focus, pan }) {
  const transform = `translate(${300 + pan.x} ${195 + pan.y}) scale(${zoom}) translate(-300 -195)`;
  return <svg className="il-specimen-art" viewBox="0 0 600 390" role="img" aria-label={`${label}, educational schematic illustration`} style={{ filter: `blur(${focus}px)` }}>
    <defs><pattern id="micro-grid" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M24 0H0V24" fill="none" stroke="#9fe6de" strokeOpacity=".08" /></pattern><radialGradient id="cell-fill"><stop stopColor="#70d3c2" stopOpacity=".24" /><stop offset="1" stopColor="#70d3c2" stopOpacity=".07" /></radialGradient></defs>
    <rect width="600" height="390" rx="16" fill="#0b171c" /><rect width="600" height="390" rx="16" fill="url(#micro-grid)" />
    <g transform={transform} stroke="#83d8ca" strokeWidth="3" fill="url(#cell-fill)">
      {kind === "plant" && <>{[[140,120],[300,125],[460,120],[145,270],[305,270],[460,265]].map(([x,y],i)=><g key={i}><path d={`M${x-68} ${y-55} Q${x} ${y-80} ${x+65} ${y-50} L${x+70} ${y+50} Q${x} ${y+77} ${x-67} ${y+48}Z`} /><circle cx={x+20} cy={y-4} r="15" fill="#d6a2e8" stroke="#d6a2e8" /><ellipse cx={x-22} cy={y+12} rx="28" ry="17" fill="#65b78f" stroke="#65b78f" /></g>)}</>}
      {kind === "animal" && <>{[[170,160],[320,220],[440,130]].map(([x,y],i)=><g key={i}><ellipse cx={x} cy={y} rx="84" ry="58" /><circle cx={x+16} cy={y-3} r="20" fill="#d6a2e8" stroke="#d6a2e8" /><circle cx={x-36} cy={y+17} r="5" fill="#9de1c7" stroke="none" /></g>)}</>}
      {kind === "bacteria" && <>{Array.from({length:8},(_,i)=>{const x=95+(i%4)*135;const y=100+Math.floor(i/4)*175; return i%2===0?<g key={i} transform={`translate(${x} ${y}) rotate(${i*17})`}><ellipse rx="48" ry="21" fill="#86d9be" stroke="#86d9be" /><path d="M-38 0q38-22 76 0" fill="none" stroke="#426c62" /></g>:<g key={i}><circle cx={x} cy={y} r="24" fill="#e6b578" stroke="#e6b578" /><circle cx={x+35} cy={y+12} r="18" fill="#e6b578" stroke="#e6b578" /></g>})}</>}
      {kind === "starch" && <>{[[160,135],[310,130],[450,140],[220,285],[400,280]].map(([x,y],i)=><g key={i}><ellipse cx={x} cy={y} rx="72" ry="52" fill="#d4c9aa" stroke="#d4c9aa" /><ellipse cx={x-14} cy={y-5} rx="13" ry="10" fill="#887d64" stroke="#887d64" />{[0,1,2].map((n)=><path key={n} d={`M${x-45+n*7} ${y-28+n*13} Q${x+10} ${y-40+n*18} ${x+50-n*6} ${y-17+n*13}`} stroke="#aa9d7d" fill="none" strokeWidth="1.5" />)}</g>)}</>}
    </g>
    <text x="18" y="365" fill="#8aaca6" fontSize="12">EDUCATIONAL SCHEMATIC · NOT A MICROSCOPY CAPTURE</text>
  </svg>;
}

function MicroscopeLab({ onRecord }) {
  const [specimenId, setSpecimenId] = useState("plant");
  const specimen = SPECIMENS.find((item) => item.id === specimenId) ?? SPECIMENS[0];
  const [zoom, setZoom] = useState(1);
  const [focus, setFocus] = useState(0);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const dragRef = useRef(null);
  const [placedLabels, setPlacedLabels] = useState([]);
  const [quiz, setQuiz] = useState("");
  const [evaluated, setEvaluated] = useState(false);
  const labelPosition = ["17%", "37%", "58%", "78%"];
  const placeLabel = (label) => { setPlacedLabels((items) => [...items, { label, left: labelPosition[items.length % labelPosition.length], top: items.length % 2 ? "62%" : "28%" }]); };
  const evaluate = () => { setEvaluated(true); onRecord("microscopeQuizzes", { specimenId, correct: quiz === specimen.answer }); };
  return <div className="il-module-content">
    <div className="il-field-grid"><SelectField label="Specimen library" value={specimenId} onChange={(event) => { setSpecimenId(event.target.value); setQuiz(""); setEvaluated(false); setPlacedLabels([]); setPan({ x: 0, y: 0 }); }}>{SPECIMENS.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}</SelectField><div className="il-specimen-note"><ShieldCheck size={15} />Reference illustration only. No live microscope feed or actual observation is claimed.</div></div>
    <div className="il-microscope-layout">
      <section className="panel il-panel"><PanelTitle eyebrow="EDUCATIONAL SPECIMEN LIBRARY" title={specimen.title} icon={Microscope} />
        <div className="il-specimen-stage" onPointerDown={(event) => { if (event.target.closest(".il-student-label")) return; event.currentTarget.setPointerCapture(event.pointerId); dragRef.current = { x: event.clientX, y: event.clientY, pan }; }} onPointerMove={(event) => { if (!dragRef.current) return; const bounds = event.currentTarget.getBoundingClientRect(); const scale = 600 / Math.max(bounds.width, 1); setPan({ x: Math.max(-180, Math.min(180, dragRef.current.pan.x + (event.clientX - dragRef.current.x) * scale)), y: Math.max(-120, Math.min(120, dragRef.current.pan.y + (event.clientY - dragRef.current.y) * scale)) }); }} onPointerUp={() => { dragRef.current = null; }} onPointerCancel={() => { dragRef.current = null; }}><SpecimenArtwork kind={specimen.kind} label={specimen.title} zoom={zoom} focus={focus} pan={pan} />{placedLabels.map((item,index)=><span className="il-student-label" key={`${item.label}-${index}`} style={{left:item.left,top:item.top}}>{item.label}</span>)}</div>
        <div className="il-microscope-controls"><label>Illustration zoom <input type="range" min="1" max="1.8" step="0.05" value={zoom} onChange={(event)=>setZoom(Number(event.target.value))}/><span>{zoom.toFixed(2)}×</span></label><label>Focus preview <input type="range" min="0" max="3" step="0.5" value={focus} onChange={(event)=>setFocus(Number(event.target.value))}/><span>{focus === 0 ? "sharp" : "illustrative blur"}</span></label><button className="button button-secondary" onClick={()=>{setPan({x:0,y:0});setZoom(1);setFocus(0);}}>Reset view</button></div>
        <p className="il-disclosure">{specimen.description}</p>
      </section>
      <section className="panel il-panel"><PanelTitle eyebrow="LABEL · IDENTIFY · CHECK" title="Specimen guide" icon={Search} /><p className="il-lead">Visible structures in this reference:</p><div className="il-label-library">{specimen.structures.map((item)=> <button key={item} onClick={()=>placeLabel(item)}><Plus size={13}/>{item}</button>)}</div><div className="il-your-labels"><strong>Your labels</strong>{placedLabels.length ? placedLabels.map((item,index)=><span key={`${item.label}-${index}`}>{item.label}<button aria-label={`Remove ${item.label}`} onClick={()=>setPlacedLabels((current)=>current.filter((_,itemIndex)=>itemIndex!==index))}><X size={11}/></button></span>) : <small>Choose a label to place it over the illustration.</small>}</div>
        <div className="il-quiz"><span className="eyebrow">IDENTIFICATION EXERCISE</span><p>{specimen.quiz}</p><SelectField label="Your identification" value={quiz} onChange={(event)=>{setQuiz(event.target.value);setEvaluated(false);}}><option value="">Choose a structure</option>{specimen.structures.map((item)=><option key={item}>{item}</option>)}</SelectField><button className="button button-play" disabled={!quiz} onClick={evaluate}>Check answer</button>{evaluated&&<p className={`il-feedback-line ${quiz===specimen.answer?"good":"review"}`}>{quiz===specimen.answer?"Correct.":"Not quite."} Answer: {specimen.answer}.{quiz===specimen.answer?" +20 points.":""}</p>}</div>
      </section>
    </div>
  </div>;
}

const EXAM_OPTIONS = {
  electrical: [{ id: "ohms-law", title: "Ohm's law circuit", difficulty: "beginner", apparatus: ["Battery", "Resistor", "Ammeter", "Voltmeter"], setupOptions: ["Ammeter in series; voltmeter across the resistor", "Both meters in series with the source"], setupAnswer: "Ammeter in series; voltmeter across the resistor", steps: ["Select a safe, de-energized model setup.", "Connect the resistor and meters in the correct modeled positions.", "Set source voltage and resistance.", "Run the model and record voltage and current."], model: "circuit" }],
  physics: [
    { id: "simple-pendulum", title: "Simple pendulum", difficulty: "beginner", apparatus: ["Support", "Pivot", "String", "Bob", "Stopwatch"], setupOptions: ["Suspend the bob from the pivot and measure to its centre", "Measure string length from the support base"], setupAnswer: "Suspend the bob from the pivot and measure to its centre", steps: ["Set effective length from pivot to bob centre.", "Set the selected gravitational acceleration.", "Run one ideal small-angle model cycle.", "Record the model period and state assumptions."], model: "pendulum" },
    { id: "projectile-motion", title: "Projectile trajectory", difficulty: "intermediate", apparatus: ["Launcher", "Angle scale", "Timer", "Trajectory display"], setupOptions: ["Set launch speed and angle in the ideal trajectory model", "Include air drag without selecting a drag model"], setupAnswer: "Set launch speed and angle in the ideal trajectory model", steps: ["Choose launch speed and angle.", "Confirm the ideal model assumptions.", "Run the trajectory calculation.", "Record range and peak height from model output."], model: "projectile" },
  ],
  mechanical: [{ id: "pulley-system", title: "Ideal pulley system", difficulty: "beginner", apparatus: ["Frame", "Fixed pulley", "Moving pulley", "Rope", "Load"], setupOptions: ["Two rope strands support the moving block", "Count the free end as a supporting strand"], setupAnswer: "Two rope strands support the moving block", steps: ["Identify moving and fixed pulleys.", "Trace the rope and count supporting strands.", "Set the modeled load and assumed efficiency.", "Run the model and distinguish ideal from modeled effort."], model: "pulley" }],
  chemistry: [{ id: "titration", title: "Conceptual acid-base titration", difficulty: "intermediate", apparatus: ["Burette", "Pipette", "Flask", "Indicator"], setupOptions: ["Deliverant schematic into flask; indicator range overlaps modeled steep region", "Select indicator with transition far from the modeled steep region"], setupAnswer: "Deliverant schematic into flask; indicator range overlaps modeled steep region", steps: ["Review the idealized strong acid/strong base model.", "Select the supported indicator for its transition interval.", "Run the educational titration curve.", "Record modeled equivalence volume and assumptions."], model: "titration" }],
  pharmacy: [{ id: "dissolution", title: "Conceptual dissolution profile", difficulty: "intermediate", apparatus: ["Dissolution vessel", "Paddle", "Temperature control", "Sampling port", "Tablet sample"], setupOptions: ["Use vessel and paddle schematic with the stated model assumptions", "Use a microscope slide as the dissolution vessel"], setupAnswer: "Use vessel and paddle schematic with the stated model assumptions", steps: ["Select only the supported schematic apparatus.", "Set an explicit illustrative release-rate assumption.", "Run the educational release-curve model.", "Record model time points without claiming a compendial test."], model: "dissolution" }],
};

function PracticalExam({ getModel, onRecord, onNotebook }) {
  const [branch, setBranch] = useState("physics");
  const [difficulty, setDifficulty] = useState("all");
  const [exam, setExam] = useState(null);
  const [selectedEquipment, setSelectedEquipment] = useState([]);
  const [steps, setSteps] = useState([]);
  const [calculation, setCalculation] = useState("");
  const [viva, setViva] = useState("");
  const [selectedSetup, setSelectedSetup] = useState("");
  const [safetyConfirmed, setSafetyConfirmed] = useState(false);
  const [observed, setObserved] = useState(false);
  const [examParameters, setExamParameters] = useState({});
  const [elapsed, setElapsed] = useState(0);
  const [evaluation, setEvaluation] = useState(null);
  useEffect(() => {
    if (!exam || evaluation || elapsed >= 12 * 60) return undefined;
    const timer = window.setInterval(() => setElapsed((value) => Math.min(12 * 60, value + 1)), 1000);
    return () => window.clearInterval(timer);
  }, [exam, evaluation, elapsed]);
  const simulation = useMemo(() => {
    if (!exam) return null;
    if (["circuit", "pendulum", "pulley", "dissolution", "titration"].includes(exam.model)) return runSetupModel(exam.model, examParameters);
    return getModel(exam.id, examParameters);
  }, [exam, examParameters, getModel]);
  const start = () => {
    const choices = (EXAM_OPTIONS[branch] ?? []).filter((item) => difficulty === "all" || item.difficulty === difficulty);
    if (!choices.length) {
      setExam(null);
      setEvaluation(null);
      return;
    }
    const selected = choices[Math.floor(Math.random() * choices.length)] ?? EXAM_OPTIONS.physics[0];
    const defaults = {
      circuit: { voltage: 9, resistance: 1000 },
      pendulum: { length: 1.2, gravity: 9.81 },
      pulley: { load: 20, efficiency: 0.82 },
      dissolution: { rate: 0.035 },
      titration: { equivalence: 5 },
      projectile: { velocity: 20, angle: 45, gravity: 9.81, height: 0 },
    };
    setExam(selected);
    setExamParameters(defaults[selected.model] ?? {});
    setSelectedEquipment([]);
    setSteps([]);
    setCalculation("");
    setViva("");
    setSelectedSetup("");
    setSafetyConfirmed(false);
    setObserved(false);
    setElapsed(0);
    setEvaluation(null);
  };
  const expectedValue = () => {
    if (!simulation) return null;
    const values = simulation.metrics?.map(([, value]) => Number.parseFloat(value)).filter(Number.isFinite) ?? [];
    return values[0] ?? null;
  };
  const toggleItem = (item) => setSelectedEquipment((current) => current.includes(item) ? current.filter((entry) => entry !== item) : [...current, item]);
  const toggleStep = (item) => setSteps((current) => current.includes(item) ? current.filter((entry) => entry !== item) : [...current, item]);
  const evaluate = () => {
    if (!exam || !simulation) return;
    const apparatusScore = Math.round((selectedEquipment.filter((item) => exam.apparatus.includes(item)).length / exam.apparatus.length) * 20);
    const setupScore = selectedSetup === exam.setupAnswer ? 15 : 0;
    const stepScore = Math.round((steps.filter((item, index) => item === exam.steps[index]).length / exam.steps.length) * 18);
    const observationScore = observed && simulation.observations?.length ? 14 : 0;
    const target = expectedValue();
    const entered = Number(calculation);
    const calculationScore = Number.isFinite(entered) && Number.isFinite(target) && Math.abs(entered - target) <= Math.max(Math.abs(target) * 0.05, 0.01) ? 14 : 0;
    const safetyScore = safetyConfirmed ? 5 : 0;
    const vivaScore = viva.trim().length >= 24 && /(model|simulat|assum|physical|measurement)/i.test(viva) ? 9 : 0;
    const timeScore = elapsed < 12 * 60 ? 5 : 0;
    const total = apparatusScore + setupScore + stepScore + observationScore + calculationScore + safetyScore + vivaScore + timeScore;
    const report = { total, apparatusScore, setupScore, stepScore, observationScore, calculationScore, safetyScore, vivaScore, timeScore, target, elapsed };
    setEvaluation(report);
    onRecord("examsCompleted", { branch, experiment: exam.id, ...report });
  };
  const expectedSteps = exam?.steps ?? [];
  const modelReady = Boolean(exam && simulation);
  const notebookRun = exam && simulation ? {
    experimentId: exam.id === "dissolution" ? "titration" : exam.id,
    title: exam.title,
    department: branch,
    parameters: {},
    metrics: simulation.metrics,
    observations: simulation.observations,
    formula: simulation.formula,
    graphYKey: Object.keys(simulation.observations?.[0] ?? {}).find((key) => typeof simulation.observations[0][key] === "number") ?? "",
    modelSource: "Practical exam educational simulation",
    completedAt: new Date().toISOString(),
    customBrief: { objective: `Examination task: ${exam.title}.`, apparatus: exam.apparatus.join(", "), theory: "The displayed values are outputs from the explicitly identified educational simulation, not actual laboratory measurements.", procedure: exam.steps, precautions: "Follow local supervision and safety requirements for real laboratory work.", concept: exam.title, viva: [["How should these readings be interpreted?", "As model outputs under the stated assumptions, not as physical measurements."]] },
  } : null;
  return <div className="il-module-content">
    <section className="panel il-panel"><PanelTitle eyebrow="TRANSPARENT RUBRIC · SUPPORTED PRACTICALS" title="Configure an examination" icon={ClipboardCheck} /><div className="il-field-grid"><SelectField label="Branch" value={branch} onChange={(event)=>{setBranch(event.target.value);setExam(null);setEvaluation(null);}}>{Object.keys(EXAM_OPTIONS).map((id)=><option key={id} value={id}>{LAB_BRANCHES.find((item)=>item.id===id)?.label??id}</option>)}</SelectField><SelectField label="Difficulty" value={difficulty} onChange={(event)=>setDifficulty(event.target.value)}><option value="all">Any supported level</option><option value="beginner">Beginner</option><option value="intermediate">Intermediate</option><option value="advanced">Advanced</option></SelectField></div><p className="il-disclosure"><Clock3 size={14}/>A 12-minute practice timer starts with the assignment. This locally generated exam draws from supported, deterministic models.</p><button className="button button-play" onClick={start}><Play size={14}/>{exam?"Generate another exam":"Start practical exam"}</button></section>
    {exam && <div className="il-two-col">
      <section className="panel il-panel"><div className="il-exam-title"><div><span className="eyebrow">ASSIGNED PRACTICAL · {branch.toUpperCase()}</span><h2>{exam.title}</h2></div><div className="il-timer"><Clock3 size={15}/>{Math.max(0,12*60-elapsed)} sec</div></div><PanelTitle eyebrow="SECTION 1 · APPARATUS" title="Select the required equipment" icon={FlaskConical}/><div className="il-check-options">{[...new Set([...exam.apparatus,...(APPARATUS[branch]??[]).slice(0,4).map((item)=>item[0])])].map((item)=><label key={item}><input type="checkbox" checked={selectedEquipment.includes(item)} onChange={()=>toggleItem(item)}/><span>{item}</span></label>)}</div>
        <PanelTitle eyebrow="SECTION 2 · PROCEDURE" title="Select the steps in the correct order" icon={Workflow}/><div className="il-exam-steps">{exam.steps.map((step,index)=><label key={step}><input type="checkbox" checked={steps.includes(step)} onChange={()=>toggleStep(step)}/><span className="il-step-number">{index+1}</span><span>{step}</span></label>)}</div>
        {modelReady&&<><PanelTitle eyebrow="SECTION 3 · SIMULATION" title="Run supported model and inspect observations" icon={Activity}/><ModelResult result={simulation} source="Exam model output · not physical measurements"/><PanelTitle eyebrow="SECTION 4 · CALCULATION AND VIVA" title="Submit your interpretation" icon={Lightbulb}/><InputField label={`Enter the first reported numeric metric (${simulation.metrics[0]?.[0]??"value"})`} type="number" value={calculation} onChange={(event)=>setCalculation(event.target.value)}/><label className="il-field">Viva response<textarea rows={3} value={viva} onChange={(event)=>setViva(event.target.value)} placeholder="Explain what the simulation reports and one important model assumption."/></label><div className="il-button-row"><button className="button button-play" onClick={evaluate} disabled={evaluation!==null}>Submit for rubric evaluation</button><button className="button button-secondary" onClick={()=>onNotebook(notebookRun)}><BookMarked size={14}/>Generate notebook</button></div></>}
      </section>
      <aside className="panel il-panel"><PanelTitle eyebrow="SCORING GUIDE" title="How marks are assigned" icon={CheckCircle2}/><div className="il-rubric">{[["Apparatus selection","25 marks","Correct selections / required count"],["Procedure accuracy","25 marks","Correct steps at matching positions"],["Observation accuracy","20 marks","Awarded for inspecting the supported model output"],["Calculation accuracy","20 marks","First reported metric, within 5% or 0.01"],["Viva and assumptions","10 marks","Response mentions model or simulation and an assumption"]].map(([name,marks,rule])=><div key={name}><strong>{name}<b>{marks}</b></strong><small>{rule}</small></div>)}</div>{evaluation&&<div className="il-feedback good"><strong>Final performance · {evaluation.total}/100</strong><div className="il-score-list"><span>Apparatus: {evaluation.apparatusScore}/25</span><span>Procedure: {evaluation.stepScore}/25</span><span>Observations: {evaluation.observationScore}/20</span><span>Calculation: {evaluation.calculationScore}/20 · expected {evaluation.target}</span><span>Viva: {evaluation.vivaScore}/10</span></div><p>Review incorrect apparatus choices and step order, then repeat with another assignment.</p></div>}<p className="il-subtle">Incorrect: {selectedEquipment.filter((item)=>!exam.apparatus.includes(item)).join(", ")||"none"} · Correct apparatus not selected: {exam.apparatus.filter((item)=>!selectedEquipment.includes(item)).join(", ")||"none"}</p></aside>
    </div>}
  </div>;
}

function MysteryLab({ onRecord, onAskAssistant }) {
  const [caseId, setCaseId] = useState("density");
  const current = MYSTERY_CASES.find((item)=>item.id===caseId)??MYSTERY_CASES[0];
  const [tests, setTests] = useState([]);
  const [observations, setObservations] = useState("");
  const [answer, setAnswer] = useState("");
  const [reasoning, setReasoning] = useState("");
  const [hints, setHints] = useState(0);
  const [result, setResult] = useState(null);
  const switchCase = (id)=>{setCaseId(id);setTests([]);setObservations("");setAnswer("");setReasoning("");setHints(0);setResult(null);};
  const evaluate = ()=>{
    const correct=answer===current.answer;
    const terms=current.rationale.toLowerCase().split(/\W+/).filter((word)=>word.length>4);
    const reasoningScore=terms.filter((word)=>reasoning.toLowerCase().includes(word)).length>=2;
    const score=(correct?70:0)+(reasoningScore?30:0)-hints*5;
    setResult({correct,reasoningScore,score});
    onRecord("mysteriesSolved",{id:current.id,score,correct});
  };
  return <div className="il-module-content">
    <section className="panel il-panel"><div className="il-field-grid"><SelectField label="Investigation" value={caseId} onChange={(event)=>switchCase(event.target.value)}>{MYSTERY_CASES.map((item)=><option key={item.id} value={item.id}>{item.title} · {item.difficulty}</option>)}</SelectField><span className="il-badge">Fixed dataset · {current.branch}</span></div><PanelTitle eyebrow="MISSION BRIEF" title={current.title} icon={Fingerprint}/><p className="il-lead">Investigate the provided unknown using only the available tests. Test outcomes are predefined for this case and do not represent a real sample.</p></section>
    <div className="il-two-col"><section className="panel il-panel"><PanelTitle eyebrow="TESTING APPARATUS" title="Choose tests to perform" icon={FlaskConical}/><div className="il-test-list">{current.tests.map((test)=><div key={test.id} className="il-test-card"><div><strong>{test.label}</strong>{tests.includes(test.id)&&<p>{test.result}</p>}</div><button className="button button-secondary" disabled={tests.includes(test.id)} onClick={()=>setTests((items)=>[...items,test.id])}>{tests.includes(test.id)?"Observed":"Run test"}</button></div>)}</div><label className="il-field">Record your observation<textarea rows={3} value={observations} onChange={(event)=>setObservations(event.target.value)} placeholder="Write what the selected fixed-data tests indicate."/></label><div className="il-hint-controls"><button className="text-button" disabled={hints>=2} onClick={()=>setHints((value)=>value+1)}><Lightbulb size={14}/>Hint {hints+1}</button>{hints>0&&<p className="il-hint">{hints===1?"Compare the outputs of the tests you have run.":"Use the displayed results and stated assumptions; do not infer properties that were not tested."}</p>}</div></section>
      <section className="panel il-panel"><PanelTitle eyebrow="SUBMIT YOUR FINDING" title="Identification and reasoning" icon={Search}/><SelectField label="Final identification" value={answer} onChange={(event)=>{setAnswer(event.target.value);setResult(null);}}><option value="">Choose a result</option>{current.options.map((item)=><option key={item}>{item}</option>)}</SelectField><label className="il-field">Explain which test results support your answer<textarea rows={5} value={reasoning} onChange={(event)=>{setReasoning(event.target.value);setResult(null);}} placeholder="Cite the tests performed and their result."/></label><button className="button button-play" disabled={tests.length===0||!answer||reasoning.trim().length<8} onClick={evaluate}>Evaluate investigation</button>{result&&<div className={`il-feedback ${result.correct&&result.reasoningScore?"good":"review"}`}><strong>{result.correct?"Identification correct":"Review the available evidence"} · {result.score}/100</strong><p>Identification: {result.correct?"correct":"incorrect"} · Reasoning rubric: {result.reasoningScore?"supported":"needs more case evidence"}</p><p>{current.rationale}</p><button className="text-button" onClick={()=>onAskAssistant({branch:current.branch,experiment:current.title,readings:current.tests.filter((item)=>tests.includes(item.id)).map((item)=>[item.label,item.result]),currentTask:"Explain my mystery-lab reasoning",studentObservation:observations})}><Sparkles size={14}/>Ask assistant to review reasoning</button></div>}</section>
    </div>
  </div>;
}

const INSTRUMENTS = [
  { id:"voltmeter", title:"Voltmeter", family:"Electrical", model:"circuit", description:"Displays ideal node-to-node voltage from the supported circuit model.", controls:[["voltage","Source voltage (V)",1,24,0.5,9],["resistance","Resistance (Ω)",100,10000,100,1000]] },
  { id:"ammeter", title:"Ammeter", family:"Electrical", model:"circuit", description:"Displays ideal series current; meter burden voltage is omitted.", controls:[["voltage","Source voltage (V)",1,24,0.5,9],["resistance","Resistance (Ω)",100,10000,100,1000]] },
  { id:"oscilloscope", title:"Oscilloscope", family:"Electrical", model:"wave", description:"Shows a deterministic educational waveform from selected amplitude and frequency.", controls:[["amplitude","Amplitude (V)",0.1,10,0.1,2],["frequency","Frequency (Hz)",0.2,10,0.1,1]] },
  { id:"ph-meter", title:"pH meter", family:"Chemistry", model:"titration", description:"Displays an idealized titration model value; no electrode calibration characteristics are implied.", controls:[["equivalence","Equivalence volume (mL)",1,10,0.5,5]] },
  { id:"spectrophotometer", title:"UV-visible spectrophotometer", family:"Pharmacy", model:"absorbance", description:"Illustrative Beer-Lambert relationship with explicit path length and absorptivity assumptions.", controls:[["concentration","Concentration (arbitrary units)",0,2,0.05,0.5],["absorptivity","Absorptivity (arbitrary)",0.1,3,0.1,1.2]] },
  { id:"balance", title:"Digital weighing balance", family:"Pharmacy", model:"manual", description:"Manual recording only. The page does not invent a balance reading.", controls:[["mass","Student-entered mass (g)",0,500,0.01,0]] },
  { id:"centrifuge", title:"Centrifuge (educational)", family:"Pharmacy", model:"centrifuge", description:"Calculates relative centrifugal force using selected speed and radius; no actual rotor operation is represented.", controls:[["rpm","Speed (rpm)",100,12000,100,3000],["radius","Radius (cm)",1,20,0.5,10]] },
  { id:"dissolution", title:"Dissolution tester (conceptual)", family:"Pharmacy", model:"dissolution", description:"Illustrative first-order release curve only; not a compendial procedure or quality result.", controls:[["rate","Assumed release constant (min⁻¹)",0.001,0.2,0.001,0.035]] },
];

function InstrumentPanel({ onRecord }) {
  const [instrumentId, setInstrumentId] = useState("voltmeter");
  const instrument=INSTRUMENTS.find((item)=>item.id===instrumentId)??INSTRUMENTS[0];
  const [values,setValues]=useState(Object.fromEntries(INSTRUMENTS.flatMap((item)=>item.controls.map(([key,,,,,initial])=>[`${item.id}.${key}`,initial]))));
  const [running,setRunning]=useState(false);
  const [calibrated,setCalibrated]=useState(false);
  const [readout,setReadout]=useState(null);
  const [log,setLog]=useState(()=>readStored("fieldwork-instrument-log",[]));
  const update=(key,value)=>{setValues((current)=>({...current,[`${instrument.id}.${key}`]:Number(value)}));setReadout(null);};
  const run=()=>{
    const p=Object.fromEntries(instrument.controls.map(([key])=>[key,values[`${instrument.id}.${key}`]]));
    let rows=[];
    if(instrument.model==="circuit") rows=runSetupModel("circuit",p).metrics;
    else if(instrument.model==="titration") rows=runSetupModel("titration",p).metrics;
    else if(instrument.model==="dissolution") rows=runSetupModel("dissolution",p).metrics;
    else if(instrument.model==="absorbance"){const result=p.concentration*p.absorptivity*1;rows=[["Absorbance","A = εlc"],["Calculated absorbance",result.toFixed(3)],["Path length assumption","1.00 cm"],["Data source","Educational Beer-Lambert model"]];}
    else if(instrument.model==="centrifuge"){const rcf=1.118e-5*p.rpm*p.rpm*p.radius;rows=[["Relative centrifugal force",`${rcf.toFixed(0)} × g`],["Speed",`${p.rpm} rpm`],["Radius",`${p.radius} cm`],["Data source","Calculated educational relationship"]];}
    else if(instrument.model==="wave"){rows=[["Amplitude",`${p.amplitude} V`],["Frequency",`${p.frequency} Hz`],["Peak-to-peak",`${(2*p.amplitude).toFixed(2)} V`],["Data source","Ideal sine-wave model"]];}
    else rows=[["Student entry",`${p.mass} g`],["Source","Manual entry · not measured by this interface"]];
    setReadout(rows);setRunning(true);window.setTimeout(()=>setRunning(false),3000);
    const entry={instrument:instrument.title,parameters:p,readings:rows,savedAt:new Date().toISOString(),calibrated};
    const next=[entry,...log].slice(0,100);setLog(next);writeStored("fieldwork-instrument-log",next);
    onRecord("instrumentRuns",{instrument:instrument.id});
  };
  const calibrate=()=>{setCalibrated(true);setReadout([["Calibration status","Educational zero/reference reset"],["Effect","Display offset reset to zero"],["Caution","This does not calibrate physical equipment"]]);};
  return <div className="il-module-content">
    <div className="il-equipment-tabs">{INSTRUMENTS.map((item)=><button key={item.id} className={item.id===instrument.id?"selected":""} onClick={()=>{setInstrumentId(item.id);setReadout(null);setRunning(false);setCalibrated(false);}}>{item.title}<small>{item.family}</small></button>)}</div>
    <div className="il-two-col"><section className="panel il-panel"><PanelTitle eyebrow={`${instrument.family.toUpperCase()} · CONTROL PANEL`} title={instrument.title} icon={SlidersHorizontal}/><p className="il-lead">{instrument.description}</p><div className="il-control-face">{instrument.controls.map(([key,label,min,max,step])=><label className="il-control" key={key}><span>{label}</span><input type="range" min={min} max={max} step={step} value={values[`${instrument.id}.${key}`]} onChange={(event)=>update(key,event.target.value)}/><strong>{values[`${instrument.id}.${key}`]}</strong></label>)}<div className={`il-digital-readout ${running?"live":""}`}><small>{running?"MODEL RUNNING":"MODEL READY"}</small>{readout?<div>{readout.slice(0,3).map(([label,value])=><span key={label}><b>{label}</b>{value}</span>)}</div>:<strong>--- · Select controls and run model</strong>}</div><div className="il-button-row"><button className="button button-play" onClick={run}><Play size={14}/>Run instrument model</button><button className="button button-secondary" onClick={calibrate}><RotateCcw size={14}/>Calibrate / reset</button></div></div>{readout&&<div className="il-reading-list">{readout.map(([label,value])=><div key={label}><span>{label}</span><strong>{value}</strong></div>)}</div>}<p className="il-disclosure">All displayed values are calculated or student-entered educational values. Calibration action affects this model display only.</p></section>
      <section className="panel il-panel"><PanelTitle eyebrow="STUDENT ACTION LOG" title="Recorded control changes" icon={Activity}/>{log.length?<div className="il-log-list">{log.slice(0,12).map((item,index)=><div key={`${item.savedAt}-${index}`}><strong>{item.instrument}</strong><small>{new Date(item.savedAt).toLocaleString()} · {Object.entries(item.parameters).map(([key,value])=>`${key}=${value}`).join(", ")}</small></div>)}</div>:<div className="il-empty-state">Run an instrument model to create a local action log.</div>}<button className="button button-secondary" onClick={()=>csvDownload("instrument-action-log.csv",[["Instrument","Time","Parameters","Readings"],...log.map((item)=>[item.instrument,item.savedAt,JSON.stringify(item.parameters),JSON.stringify(item.readings)])])}><Download size={14}/>Export action log</button></section>
    </div>
  </div>;
}

const PROCEDURE_SECTIONS = ["title","aim","apparatus","theory","principles","formulae","procedure","observations","calculations","precautions","errors","viva"];

function ProcedureGenerator({ onRecord, onNotebook }) {
  const [branch,setBranch]=useState("physics");
  const subjectOptions=LAB_BRANCHES.find((item)=>item.id===branch)?.subjects??[];
  const [subject,setSubject]=useState(subjectOptions[0]??"Mechanics");
  const [experiment,setExperiment]=useState("");
  const [objective,setObjective]=useState("");
  const [difficulty,setDifficulty]=useState("beginner");
  const [templateId,setTemplateId]=useState("pendulum");
  const [content,setContent]=useState(null);
  const [saved,setSaved]=useState(()=>readStored(PROCEDURE_KEY,[]));
  const [notice,setNotice]=useState("");
  const generate=()=>{
    const selectedTemplate=SETUP_TEMPLATES[templateId];
    const applies=selectedTemplate.branch===branch;
    const analysis=analyzeCustomExperiment({title:experiment||selectedTemplate.label,description:objective,branch,subject});
    const supported=applies;
    const next={
      title:experiment||selectedTemplate.label,
      aim:objective||`Study ${experiment||selectedTemplate.label} using a supported educational model.`,
      apparatus:supported?selectedTemplate.required.join(", "):"Select apparatus from an instructor-approved practical manual. No validated template is linked to this branch/subject yet.",
      theory:supported?selectedTemplate.description:"No compatible validated simulation template was identified. This is a theory-guided draft and does not assert a procedure or numerical result.",
      principles:supported?`Supported model: ${selectedTemplate.label}. ${selectedTemplate.description}`:`Curated analysis category: ${analysis.category}. Verify all principles against approved course material.`,
      formulae:supported?selectedTemplate.formula:"No validated formula selected.",
      procedure:supported?["Identify and inspect the required educational apparatus.",`Arrange ${selectedTemplate.required.join(", ")} in the displayed validated setup.`,`Set only the model parameters required for ${selectedTemplate.label}.`,"Run the educational model and record its calculated observations.","Change one variable at a time and compare outputs."]:["Confirm the experiment objective with an instructor.","Consult a course-approved laboratory manual for apparatus and procedure.","Do not perform an unsupervised wet-lab or hazardous activity.","Record only observations actually made in a supervised laboratory."],
      observations:supported?"Observation table template: record the model parameters, sample index/time, and displayed simulated output. Label all values as simulation results.":"Observation template: independent variable | actual observation | units | uncertainty. Leave blank until a supervised experiment is performed.",
      calculations:supported?`Use the displayed model relationship: ${selectedTemplate.formula}. Transcribe sample values from a completed run; no sample measurement is invented.`:"No sample calculation generated because no validated calculation template is available.",
      precautions:supported?"Educational model only. Confirm actual apparatus, safety controls, and wet-lab procedure with an instructor; do not treat virtual readings as measurements.":"This theory-only draft is not an approved laboratory protocol. Do not use it to conduct an experiment without instructor review.",
      errors:"Possible sources to consider: instrument resolution, calibration, environmental conditions, operator technique, alignment, and model assumptions. Identify only sources relevant to the actual method.",
      viva:supported?["What assumptions does the supported model use?","Which variable did you change and which did you hold constant?","Are model outputs physical measurements? Explain."].join("\n"):"Write viva questions only after the procedure and source material have been reviewed by an instructor.",
      validated:supported,
    };
    setContent(next);setNotice(supported?"Generated from a curated supported template. Edit before use.":"Generated a theory-only draft; no unverified procedure is presented as validated.");
  };
  const update=(key,value)=>setContent((current)=>({...current,[key]:value}));
  const save=()=>{
    if(!content)return;
    const entry={...content,id:`procedure-${Date.now()}`,branch,subject,difficulty,savedAt:new Date().toISOString()};
    const next=[entry,...saved].slice(0,30);setSaved(next);writeStored(PROCEDURE_KEY,next);setNotice("Procedure saved locally.");onRecord("proceduresSaved",{title:content.title,validated:content.validated});
  };
  const makeNotebook=()=>{
    if(!content)return;
    const template=SETUP_TEMPLATES[templateId];
    onNotebook({experimentId:template.model==="pendulum"?"simple-pendulum":template.model==="circuit"?"ohms-law":template.model==="pulley"?"pulley-system":"titration",title:content.title,department:branch,parameters:{},metrics:[],observations:[],formula:content.formulae,modelSource:content.validated?"Curated educational template":"Theory-only student-edited procedure",completedAt:new Date().toISOString(),isGuided:!content.validated,customBrief:{objective:content.aim,apparatus:content.apparatus,theory:content.theory,procedure:content.procedure.split("\n"),precautions:content.precautions,category:subject,viva:content.viva.split("\n").map((question)=>[question,"Add an instructor-verified answer."]) }});
  };
  return <div className="il-module-content">
    <section className="panel il-panel"><PanelTitle eyebrow="CURATED TEMPLATES · EDITABLE" title="Describe a practical" icon={FileText}/><div className="il-field-grid"><SelectField label="Branch" value={branch} onChange={(event)=>{const value=event.target.value;setBranch(value);setSubject(LAB_BRANCHES.find((item)=>item.id===value)?.subjects[0]??"");setContent(null);}}>{LAB_BRANCHES.map((item)=><option key={item.id} value={item.id}>{item.label}</option>)}</SelectField><SelectField label="Subject" value={subject} onChange={(event)=>setSubject(event.target.value)}>{subjectOptions.map((item)=><option key={item}>{item}</option>)}</SelectField><InputField label="Experiment name" value={experiment} onChange={(event)=>setExperiment(event.target.value)} placeholder="e.g. Determine the effect of length on period"/><SelectField label="Difficulty" value={difficulty} onChange={(event)=>setDifficulty(event.target.value)}><option value="beginner">Beginner</option><option value="intermediate">Intermediate</option><option value="advanced">Advanced</option></SelectField><SelectField label="Validated template" value={templateId} onChange={(event)=>setTemplateId(event.target.value)}>{Object.entries(SETUP_TEMPLATES).map(([id,item])=><option value={id} key={id}>{item.label} · {item.branch}</option>)}</SelectField><label className="il-field">Objective<input value={objective} onChange={(event)=>setObjective(event.target.value)} placeholder="What should the student investigate?"/></label></div><p className="il-disclosure"><ShieldCheck size={14}/>Generation uses local curated templates and rules. It does not call an LLM or execute generated code. Unsupported branch/template combinations are marked theory-only.</p><button className="button button-play" onClick={generate}><Sparkles size={14}/>Generate procedure draft</button></section>
    {content&&<section className="panel il-panel il-procedure-document"><div className="il-workspace-heading"><PanelTitle eyebrow={content.validated?"CURATED TEMPLATE · EDIT BEFORE USE":"THEORY ONLY · INSTRUCTOR REVIEW REQUIRED"} title="Generated procedure" icon={content.validated?CheckCircle2:AlertTriangle}/><span className={`il-badge ${content.validated?"good":"warning"}`}>{content.validated?"Supported template":"Unvalidated draft"}</span></div><div className="il-procedure-grid">{PROCEDURE_SECTIONS.map((key)=>{const value=content[key];return <label className="il-field" key={key}><span>{key[0].toUpperCase()+key.slice(1)}{key==="procedure"?" (one step per line)":""}</span><textarea rows={key==="procedure"||key==="viva"?6:3} value={Array.isArray(value)?value.join("\n"):value} onChange={(event)=>update(key,event.target.value)}/><button type="button" className="text-button" onClick={()=>{if(key==="procedure"&&content.validated)update(key,SETUP_TEMPLATES[templateId].required.map((part,index)=>`${index+1}. Inspect and arrange ${part}.`).join("\n"));else if(key==="precautions"&&!content.validated)update(key,"Instructor approval required. Consult the approved practical manual before laboratory use.");else setNotice(`${key} retained as edited; verify it before use.`);}}>Regenerate section from template</button></label>})}</div><div className="il-button-row"><button className="button button-play" onClick={save}><Save size={14}/>Save procedure</button><button className="button button-secondary" onClick={()=>window.print()}><Download size={14}/>Export / Print PDF</button><button className="button button-secondary" onClick={makeNotebook}><BookMarked size={14}/>Add to Practical Notebook</button></div>{notice&&<p className="il-status">{notice}</p>}</section>}
    {saved.length>0&&<section className="panel il-panel"><PanelTitle eyebrow="LOCAL PROCEDURE LIBRARY" title="Saved procedures" icon={Save}/><div className="il-saved-grid">{saved.map((item)=><button className="il-saved-card il-saved-load" key={item.id} onClick={()=>{setContent(item);setBranch(item.branch);setSubject(item.subject);setNotice(`Loaded ${item.title}.`);}}><strong>{item.title}</strong><small>{item.branch} · {item.subject} · {item.validated?"supported template":"theory-only"}</small></button>)}</div></section>}
  </div>;
}

const COMPETITION_MODES = [
  { id:"accuracy",title:"Accuracy Challenge",prompt:"Calculate the ideal current for a 9 V source and 1 kΩ resistor.",answer:9,unit:"mA",tolerance:0.05 },
  { id:"fastest",title:"Fastest Experiment",prompt:"Assemble the supported simple pendulum components in the correct order.",answer:"Support → Pivot → String → Bob",unit:"sequence",tolerance:0 },
  { id:"troubleshooting",title:"Troubleshooting Challenge",prompt:"A series circuit has 0 mA with a source voltage present. What is the likely fault?",answer:"Open connection",unit:"diagnosis",tolerance:0 },
  { id:"viva",title:"Practical Viva Challenge",prompt:"State one important limitation of an ideal pendulum simulation.",answer:"It assumes small angles and omits friction and air resistance.",unit:"short response",tolerance:0 },
  { id:"mystery",title:"Mystery Sample Challenge",prompt:"A fixed educational dataset gives mass 54.0 g and volume 20.0 cm³. What is its modeled density?",answer:2.7,unit:"g/cm³",tolerance:0.05 },
];

function LabCompetition({ onRecord }) {
  const [modeId,setModeId]=useState("accuracy");
  const mode=COMPETITION_MODES.find((item)=>item.id===modeId)??COMPETITION_MODES[0];
  const [started,setStarted]=useState(false);
  const [answer,setAnswer]=useState("");
  const [startedAt,setStartedAt]=useState(0);
  const [result,setResult]=useState(null);
  const [leaderboard,setLeaderboard]=useState(()=>readStored("fieldwork-solo-challenges",[]));
  const begin=()=>{setStarted(true);setAnswer("");setResult(null);setStartedAt(Date.now());};
  const submit=()=>{
    let correct=false;
    if(typeof mode.answer==="number"){const numeric=Number(answer);correct=Number.isFinite(numeric)&&Math.abs(numeric-mode.answer)<=mode.answer*mode.tolerance;}
    else if(mode.unit==="sequence")correct=answer.trim().toLowerCase().replaceAll("→","->").replace(/\s+/g,"")===mode.answer.toLowerCase().replaceAll("→","->").replace(/\s+/g,"");
    else if(mode.unit==="diagnosis")correct=answer===mode.answer;
    else correct=answer.trim().length>=20&&/(small angle|friction|air resistance|ideal)/i.test(answer);
    const seconds=Math.max(1,Math.round((Date.now()-startedAt)/1000));
    const score=correct?Math.max(50,Math.round(100-Math.min(seconds,100)*0.35)):0;
    const entry={id:`solo-${Date.now()}`,mode:mode.title,score,seconds,correct,completedAt:new Date().toISOString(),identity:"Local practice"};
    const next=[entry,...leaderboard].slice(0,20);setLeaderboard(next);writeStored("fieldwork-solo-challenges",next);setResult(entry);setStarted(false);onRecord("soloChallengesCompleted",entry);
  };
  return <div className="il-module-content">
    <div className="il-disclosure il-competition-note"><AlertTriangle size={16}/><span><strong>Multiplayer is unavailable.</strong> No real-time backend is configured. This is a local single-player practice mode; there are no room codes, other participants, or fake live synchronization.</span></div>
    <div className="il-two-col"><section className="panel il-panel"><PanelTitle eyebrow="SINGLE-PLAYER PRACTICE" title="Choose a challenge mode" icon={Trophy}/><div className="il-mode-list">{COMPETITION_MODES.map((item)=><button key={item.id} className={item.id===modeId?"selected":""} onClick={()=>{setModeId(item.id);setStarted(false);setResult(null);}}><strong>{item.title}</strong><small>{item.prompt}</small></button>)}</div>{started?<div className="il-active-challenge"><span className="eyebrow">CHALLENGE ACTIVE · TIMER STARTED</span><h3>{mode.prompt}</h3>{mode.unit==="diagnosis"?<SelectField label="Your answer" value={answer} onChange={(event)=>setAnswer(event.target.value)}><option value="">Choose</option><option>Open connection</option><option>Incorrect polarity</option><option>Excess resistance</option></SelectField>:<label className="il-field">Your answer<input value={answer} onChange={(event)=>setAnswer(event.target.value)} placeholder={mode.unit==="sequence"?"Support → Pivot → String → Bob":"Enter your result or explanation"}/></label>}<button className="button button-play" onClick={submit} disabled={!answer}>Submit challenge</button></div>:<button className="button button-play" onClick={begin}><Play size={14}/>Start solo challenge</button>}{result&&<div className={`il-feedback ${result.correct?"good":"review"}`}><strong>{result.correct?"Challenge complete":"Challenge submitted"} · {result.score}/100</strong><p>{result.correct?"Correct according to the predefined rubric.":"Review the prompt and the supported learning material before retrying."} Completed in {result.seconds} seconds.</p></div>}</section>
      <section className="panel il-panel"><PanelTitle eyebrow="LOCAL RESULTS · NOT MULTIPLAYER" title="Practice leaderboard" icon={Trophy}/>{leaderboard.length?<div className="il-score-list">{leaderboard.map((item,index)=><div className="il-leader-row" key={item.id}><span>#{index+1}</span><strong>{item.mode}</strong><small>{item.score} pts · {item.seconds}s · {new Date(item.completedAt).toLocaleDateString()}</small></div>)}</div>:<div className="il-empty-state">Complete a solo challenge to save a local result.</div>}<p className="il-subtle">Results are stored only in this browser and are not compared with other students.</p></section>
    </div>
  </div>;
}

export default function InteractiveLabs({ getModel, onGenerateNotebook, onAskAssistant, onRecordActivity }) {
  const [moduleId,setModuleId]=useState(()=>readStored("fieldwork-active-lab-module","builder"));
  const [analytics,setAnalytics]=useState(()=>readStored(ANALYTICS_KEY,{}));
  const [search,setSearch]=useState("");
  const selected=LAB_MODULES.find((item)=>item.id===moduleId)??LAB_MODULES[0];
  const categories=[...new Set(LAB_MODULES.map((item)=>item.category))];
  const visibleModules=LAB_MODULES.filter((item)=>`${item.label} ${item.category}`.toLowerCase().includes(search.toLowerCase()));
  const record=(key,entry)=>{
    setAnalytics((current)=>{
      const next={...current,[key]:[{...entry,savedAt:new Date().toISOString()},...(current[key]??[])].slice(0,200)};
      writeStored(ANALYTICS_KEY,next);
      onRecordActivity?.({key,...entry});
      return next;
    });
  };
  const navigate=(id)=>{setModuleId(id);writeStored("fieldwork-active-lab-module",id);setSearch("");};
  const ask=(context)=>{
    writeStored("fieldwork-interactive-context",context);
    onAskAssistant?.(context);
  };
  const description={
    builder:"Compose a supported apparatus setup, validate every connection, run its model, and save the result.",
    mistakes:"Diagnose fixed, inspectable faults, use progressive hints, and earn marks from a visible rubric.",
    assembly:"Inspect interactive 3D models where available, place parts in order, and review a sequence score.",
    comparison:"Compare model outputs with readings you enter yourself. Actual data is never generated or filled in.",
    microscope:"Explore educational specimen illustrations with labels and identification questions, not live microscopy.",
    exam:"Practice supported practicals with a timer, actual model outputs, section marks, and a transparent rubric.",
    mystery:"Investigate deterministic educational datasets by choosing tests and supporting your identification.",
    controls:"Operate instrument-specific educational controls and inspect deterministic model readings and action logs.",
    procedure:"Generate editable procedure drafts from curated templates; unsupported combinations remain theory-only.",
    competition:"Practice five challenge modes locally. Multiplayer stays unavailable until a real-time service exists.",
  }[moduleId];
  const renderModule=()=>{
    if(moduleId==="builder")return <SetupBuilder onNotebook={onGenerateNotebook} onRecord={record} onAskAssistant={ask}/>;
    if(moduleId==="mistakes")return <MistakeSimulator onRecord={record} onAskAssistant={ask}/>;
    if(moduleId==="assembly")return <AssemblyLab onRecord={record}/>;
    if(moduleId==="comparison")return <ComparisonLab getModel={getModel} onRecord={record} onAskAssistant={ask}/>;
    if(moduleId==="microscope")return <MicroscopeLab onRecord={record}/>;
    if(moduleId==="exam")return <PracticalExam getModel={getModel} onRecord={record} onNotebook={onGenerateNotebook}/>;
    if(moduleId==="mystery")return <MysteryLab onRecord={record} onAskAssistant={ask}/>;
    if(moduleId==="controls")return <InstrumentPanel onRecord={record}/>;
    if(moduleId==="procedure")return <ProcedureGenerator onRecord={record} onNotebook={onGenerateNotebook}/>;
    return <LabCompetition onRecord={record}/>;
  };
  const totalActivities=Object.values(analytics).reduce((sum,items)=>sum+(Array.isArray(items)?items.length:0),0);
  return <motion.div className="page-content il-page" initial={{opacity:0,y:8}} animate={{opacity:1,y:0}}>
    <div className="il-hero-row"><div><span className="eyebrow"><span className="live-dot"/> INTERACTIVE LAB SUITE · LOCAL-FIRST</span><h1>Practical workbench</h1><p>Build, investigate, compare, and document supported educational experiments.</p></div><div className="il-summary"><StatPill label="LOCAL ACTIVITIES" value={totalActivities}/><StatPill label="SAVED SETUPS" value={readStored(LIBRARY_KEY,[]).length}/><StatPill label="PROCEDURES" value={readStored(PROCEDURE_KEY,[]).length}/></div></div>
    <div className="il-hub-layout">
      <aside className="panel il-module-nav"><div className="il-module-nav-head"><span className="eyebrow">LAB MODULES</span><label className="il-module-search"><Search size={14}/><input value={search} onChange={(event)=>setSearch(event.target.value)} placeholder="Find a lab"/></label></div>{categories.map((category)=><div className="il-nav-category" key={category}><span>{category}</span>{visibleModules.filter((item)=>item.category===category).map((item)=>{const Icon=iconMap[item.icon]??Sparkles;return <button key={item.id} className={item.id===moduleId?"active":""} onClick={()=>navigate(item.id)}><Icon size={15}/><span>{item.label}</span><ChevronRight size={13}/></button>;})}</div>)}</aside>
      <main className="il-main"><ModuleHeading module={selected} description={description}/>{renderModule()}</main>
    </div>
  </motion.div>;
}
