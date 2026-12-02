import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, BookMarked, Check, Download, Pause, Play, RotateCcw, ShieldCheck, Square } from "lucide-react";
import NotebookDiagram from "./NotebookDiagram.jsx";
import { initialCustomParameters, simulateCustomPractical } from "../customPracticalEngine.js";

const fmt = (value) => typeof value === "number" ? Number(value.toPrecision(5)).toString() : String(value ?? "");

function CustomGraph({ points, graphKey, label }) {
  const numeric = points.map((row, index) => ({ x: Number(row.t ?? row.volume ?? row.voltage ?? row.pH ?? index), y: Number(row[graphKey]) })).filter((point) => Number.isFinite(point.x) && Number.isFinite(point.y));
  if (numeric.length < 2) return <div className="custom-graph-empty">No numeric graph data was generated for this activity.</div>;
  const minX = Math.min(...numeric.map((point) => point.x));
  const maxX = Math.max(...numeric.map((point) => point.x));
  const minY = Math.min(...numeric.map((point) => point.y));
  const maxY = Math.max(...numeric.map((point) => point.y));
  const spanX = maxX - minX || 1;
  const spanY = maxY - minY || 1;
  const path = numeric.map((point, index) => `${index ? "L" : "M"} ${50 + (point.x - minX) / spanX * 600} ${220 - (point.y - minY) / spanY * 170}`).join(" ");
  return <div className="custom-graph">
    <svg viewBox="0 0 700 270" role="img" aria-label={`${label} plotted from the generated model observations`}>
      {[50, 135, 220].map((y) => <path key={y} d={`M50 ${y}H650`} stroke="#d7e1dc" strokeDasharray="4 5" />)}
      <path d="M50 50V220H650" fill="none" stroke="#73878a" />
      <path d={path} fill="none" stroke="#3c8a7a" strokeWidth="3" />
      <text x="54" y="246" fill="#60757a" fontSize="12">{fmt(minX)}</text><text x="650" y="246" textAnchor="end" fill="#60757a" fontSize="12">{fmt(maxX)}</text>
      <text x="650" y="37" textAnchor="end" fill="#365b64" fontSize="13">{label}</text>
    </svg>
    <small>Calculated from {numeric.length} parameter-backed model samples.</small>
  </div>;
}

function downloadCsv(practical, points) {
  if (!points.length) return;
  const headers = Object.keys(points[0]);
  const rows = [headers, ...points.map((row) => headers.map((key) => row[key]))];
  const csv = rows.map((row) => row.map((value) => `"${String(value ?? "").replaceAll('"', '""')}"`).join(",")).join("\r\n");
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  link.download = `${practical.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-observations.csv`;
  link.click();
  URL.revokeObjectURL(link.href);
}

export default function CustomPracticalWorkspace({ practical, onBack, onComplete, onGenerateNotebook }) {
  const initialParams = useMemo(() => initialCustomParameters(practical), [practical.id]);
  const [params, setParams] = useState(initialParams);
  const [elapsed, setElapsed] = useState(0);
  const [running, setRunning] = useState(false);
  const [hasRun, setHasRun] = useState(Boolean(practical.run));
  const [reflection, setReflection] = useState(practical.run?.reflection ?? "");
  const [dirty, setDirty] = useState(false);
  const model = useMemo(() => simulateCustomPractical(practical, params), [practical, params]);
  const isSupported = practical.simulationAvailable;
  const finished = isSupported ? hasRun : reflection.trim().length >= 20;
  const currentRun = practical.run;

  useEffect(() => {
    if (!running || !model) return undefined;
    const timer = window.setInterval(() => {
      setElapsed((value) => {
        const next = Math.min(model.duration, value + 0.05);
        if (next >= model.duration) {
          setRunning(false);
          setHasRun(true);
        }
        return next;
      });
    }, 50);
    return () => window.clearInterval(timer);
  }, [running, model?.duration]);

  useEffect(() => {
    setParams(initialCustomParameters(practical));
    setElapsed(0);
    setRunning(false);
    setHasRun(Boolean(practical.run));
    setReflection(practical.run?.reflection ?? "");
    setDirty(false);
  }, [practical.id]);

  const updateParam = (key, value) => {
    setRunning(false);
    setHasRun(false);
    setElapsed(0);
    setDirty(true);
    setParams((old) => ({ ...old, [key]: value }));
  };
  const reset = () => {
    setRunning(false);
    setHasRun(false);
    setElapsed(0);
    setDirty(true);
    setParams(initialCustomParameters(practical));
  };
  const complete = () => {
    if (!finished) return;
    const run = {
      id: `${practical.id}-run-${Date.now()}`,
      experimentId: practical.id,
      title: practical.title,
      department: practical.branch,
      subject: practical.subject,
      formula: practical.formula,
      customBrief: {
        objective: practical.objective,
        apparatus: practical.apparatus,
        theory: practical.theory,
        procedure: practical.procedure,
        precautions: practical.precautions,
        category: practical.category,
        viva: practical.viva,
      },
      diagramId: practical.diagramId,
      simulationParameters: params,
      parameters: params,
      metrics: model?.metrics ?? [],
      observations: model?.points ?? [],
      graphYKey: model?.graphKey ?? "",
      graphLabel: model?.graphLabel ?? "No simulation graph",
      modelSource: isSupported ? `Validated local template: ${practical.simulationLabel}` : "Guided theory activity; no simulation executed",
      completedAt: new Date().toISOString(),
      isGuided: !isSupported,
      reflection: isSupported ? "" : reflection.trim(),
    };
    onComplete(practical.id, run);
    setDirty(false);
  };

  return <div className="page-content custom-workspace-page">
    <button className="back-link" onClick={onBack}><ArrowLeft size={14} /> My Custom Practicals</button>
    <div className="custom-workspace-heading">
      <div><div className="workspace-tags"><span className={`tag tag-${practical.branch}`}>{practical.branchLabel}</span><span className="tiny-dot" />{practical.subject}<span className="tiny-dot" />{practical.category}</div><h1>{practical.title}</h1><p>{practical.objective}</p></div>
      <span className={`custom-model-badge ${isSupported ? "is-supported" : "is-guided"}`}>{isSupported ? "VALIDATED TEMPLATE" : "THEORY GUIDED"}</span>
    </div>
    {!isSupported && <div className="custom-safety-note"><ShieldCheck size={17} /><span><strong>No compatible simulation was identified.</strong> This is a guided theory activity. It does not generate numerical observations, formulas, or apparatus claims.</span></div>}
    <div className="custom-workspace-grid">
      <aside className="panel custom-brief">
        <span className="eyebrow">EXPERIMENT ANALYSIS</span><h2>Objective</h2><p>{practical.objective}</p>
        <h2>Scientific theory</h2><p>{practical.theory}</p>
        <div className="custom-formula"><small>FORMULA</small><strong>{practical.formula}</strong></div>
        <h2>Apparatus</h2><p>{practical.apparatus}</p>
        <h2>Procedure</h2><ol>{practical.procedure.map((step, index) => <li key={index}>{step}</li>)}</ol>
        <h2>Precautions</h2><p>{practical.precautions}</p>
      </aside>
      <main className="custom-run-column">
        <section className="panel custom-simulation-panel">
          <div className="custom-panel-heading"><div><span className="eyebrow">{isSupported ? "INTERACTIVE SIMULATION" : "GUIDED PRACTICAL"}</span><h2>{practical.simulationLabel}</h2></div><span className={`custom-run-status ${running ? "running" : hasRun ? "complete" : ""}`}>{running ? "RUNNING" : hasRun ? "RUN COMPLETE" : isSupported ? "READY" : "NO SIMULATION"}</span></div>
          <div className="custom-diagram-preview"><NotebookDiagram notebook={{ experimentId: practical.id, diagramId: practical.diagramId, title: practical.title, department: practical.branch, parameters: Object.entries(params).map(([key, value]) => `${key}: ${value}`), simulationParameters: params, observations: model?.points ?? [] }} /></div>
          {isSupported ? <>
            <div className="custom-transport">
              <button className="button button-play" onClick={() => { if (elapsed >= model.duration) { setElapsed(0); setHasRun(false); } setRunning(true); }} disabled={running}><Play size={13} fill="currentColor" /> {elapsed ? "Resume" : "Start"}</button>
              <button className="button button-stop" onClick={() => setRunning(false)} disabled={!running}><Pause size={13} /> Pause</button>
              <button className="button button-reset" onClick={reset}><RotateCcw size={13} /> Reset</button>
              <div className="custom-progress"><i style={{ width: `${Math.min(100, elapsed / model.duration * 100)}%` }} /></div>
              <span>{Math.round(elapsed / model.duration * 100)}%</span>
            </div>
            <div className="custom-parameter-grid">{practical.params.map((parameter) => <label className="custom-param-control" key={parameter.key}><span>{parameter.label}<strong>{fmt(params[parameter.key])} {parameter.unit}</strong></span><input type="range" min={parameter.min} max={parameter.max} step={parameter.step} value={params[parameter.key]} onChange={(event) => updateParam(parameter.key, Number(event.target.value))} /></label>)}</div>
          </> : <label className="custom-reflection"><span>Your guided reflection (minimum 20 characters)</span><textarea value={reflection} onChange={(event) => { setReflection(event.target.value); setDirty(true); }} placeholder="Describe what you learned or which verified equation you plan to investigate." rows={4} /></label>}
        </section>
        {isSupported && <section className="panel custom-results-panel">
          <div className="custom-panel-heading"><div><span className="eyebrow">CALCULATED OUTPUT</span><h2>Results and graph</h2></div><button className="export-button" onClick={() => downloadCsv(practical, model.points)}><Download size={13} /> CSV</button></div>
          <div className="custom-metric-grid">{model.metrics.map(([label, value]) => <div key={label}><small>{label}</small><strong>{value}</strong></div>)}</div>
          <CustomGraph points={model.points} graphKey={model.graphKey} label={model.graphLabel} />
          <div className="custom-observation-wrap"><table><thead><tr>{Object.keys(model.points[0] ?? {}).map((key) => <th key={key}>{key.replaceAll("_", " ")}</th>)}</tr></thead><tbody>{model.points.slice(0, 12).map((row, index) => <tr key={index}>{Object.values(row).map((value, cell) => <td key={cell}>{fmt(value)}</td>)}</tr>)}</tbody></table><small>Showing first 12 of {model.points.length} calculated samples. CSV exports every sample.</small></div>
        </section>}
        <section className="panel custom-complete-panel">
          <div><span className="eyebrow">PRACTICAL RECORD</span><h2>{currentRun ? "Run saved" : isSupported ? "Complete this practical" : "Finish the guided activity"}</h2><p>{currentRun ? `Last completed ${new Date(currentRun.completedAt).toLocaleString()}.` : isSupported ? "Run the model to completion to save its parameters, calculated results, observations, and graph." : "Add a reflection to save a theory-only activity. No measurements will be generated."}</p></div>
          {currentRun && !dirty && <button className="button button-secondary" onClick={() => onGenerateNotebook(currentRun)}><BookMarked size={14} /> Generate notebook</button>}
          {currentRun && !dirty && <button className="button button-secondary" onClick={() => { reset(); setReflection(""); setDirty(true); }}><RotateCcw size={13} /> Start new run</button>}
          {(!currentRun || dirty) && <button className="button button-play" onClick={complete} disabled={!finished}><Check size={14} /> Complete practical</button>}
        </section>
      </main>
    </div>
  </div>;
}
