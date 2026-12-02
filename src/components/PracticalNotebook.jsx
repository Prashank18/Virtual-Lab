import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowLeft, BookMarked, Check, Download, Eye, FileDown, FilePlus2,
  Pencil, Printer, RefreshCw, Trash2,
} from "lucide-react";
import NotebookDiagram from "./NotebookDiagram.jsx";

const TEXT_KINDS = new Set(["text", "list", "formula", "calculations", "viva"]);
const ADDABLE_SECTIONS = [
  { id: "notes", title: "Personal Notes", kind: "text", content: "" },
  { id: "discussion", title: "Discussion", kind: "text", content: "" },
  { id: "sources", title: "References", kind: "text", content: "" },
];
const dateLabel = (value) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Date not recorded" : date.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
};
const displayCell = (value) => typeof value === "number" ? Number(value.toPrecision(5)).toString() : String(value ?? "");

function NotebookGraph({ notebook }) {
  const key = notebook.graphYKey;
  const rows = notebook.observations ?? [];
  const points = rows.map((row, index) => ({ x: Number(row.t ?? index), y: Number(row[key]) }))
    .filter((point) => Number.isFinite(point.x) && Number.isFinite(point.y));
  if (!key || points.length < 2) return <div className="notebook-empty-graph">This completed run did not provide enough numeric samples for a graph.</div>;
  const minX = Math.min(...points.map((point) => point.x));
  const maxX = Math.max(...points.map((point) => point.x));
  const minY = Math.min(...points.map((point) => point.y));
  const maxY = Math.max(...points.map((point) => point.y));
  const spanX = maxX - minX || 1;
  const spanY = maxY - minY || 1;
  const plot = points.map((point, index) =>
    `${index ? "L" : "M"} ${56 + ((point.x - minX) / spanX) * 600} ${220 - ((point.y - minY) / spanY) * 170}`,
  ).join(" ");
  return <div className="notebook-graph">
    <svg viewBox="0 0 700 275" role="img" aria-label={`${notebook.graphLabel} graph generated from saved simulation observations`}>
      {[50, 135, 220].map((y) => <path key={y} d={`M56 ${y}H656`} stroke="#d6dfdb" strokeDasharray="4 5" />)}
      <path d="M56 50V220H656" fill="none" stroke="#71858a" />
      <path d={plot} fill="none" stroke="#2e8b78" strokeWidth="3" />
      {[0, Math.floor(points.length / 2), points.length - 1].map((index) => {
        const point = points[index];
        return <circle key={index} cx={56 + ((point.x - minX) / spanX) * 600} cy={220 - ((point.y - minY) / spanY) * 170} r="4" fill="#d29a54"><title>{`x=${displayCell(point.x)}, ${key}=${displayCell(point.y)}`}</title></circle>;
      })}
      <text x="58" y="248" fontSize="11" fill="#536c73">{notebook.observations?.[0]?.t !== undefined ? "Time / index" : "Sample index"}</text>
      <text x="655" y="36" textAnchor="end" fontSize="11" fill="#536c73">{notebook.graphLabel || key}</text>
      <text x="55" y="238" fontSize="9" fill="#6f858b">{displayCell(minX)}</text>
      <text x="656" y="238" textAnchor="end" fontSize="9" fill="#6f858b">{displayCell(maxX)}</text>
    </svg>
    <small>Plotted directly from {points.length} saved simulation observations · Y: {key}</small>
  </div>;
}

function ObservationTable({ notebook, editable, onObservationsChange }) {
  const columns = Object.keys(notebook.observations?.[0] ?? {});
  if (!columns.length) return <p className="notebook-empty-table">No observation rows were emitted by this simulation run.</p>;
  const updateCell = (rowIndex, key, raw) => {
    const next = notebook.observations.map((row, index) => {
      if (index !== rowIndex) return row;
      const previous = row[key];
      const value = typeof previous === "number" && raw.trim() !== "" ? Number(raw) : raw;
      return { ...row, [key]: value };
    });
    onObservationsChange(next);
  };
  return <div className="notebook-table-wrap"><table className="notebook-observation-table">
    <thead><tr>{columns.map((key) => <th key={key}>{key === "t" ? "Time / index" : key.replaceAll("_", " ")}</th>)}</tr></thead>
    <tbody>{notebook.observations.map((row, rowIndex) => <tr key={rowIndex}>{columns.map((key) => <td key={key}>{editable
      ? <input aria-label={`Observation row ${rowIndex + 1}, ${key}`} value={displayCell(row[key])} onChange={(event) => updateCell(rowIndex, key, event.target.value)} />
      : displayCell(row[key])}</td>)}</tr>)}</tbody>
  </table></div>;
}

function VivaList({ content }) {
  const blocks = content.split(/\n\s*\n/).filter(Boolean);
  return <ol className="viva-list">{blocks.map((block, index) => {
    const [question, ...answer] = block.split("\n");
    return <li key={`${index}-${question}`}><strong>{question}</strong><p>{answer.join(" ")}</p></li>;
  })}</ol>;
}

function SectionBody({ notebook, section, editable, onChange, onObservationsChange }) {
  if (section.kind === "diagram") return <NotebookDiagram notebook={notebook} />;
  if (section.kind === "observations") return <ObservationTable notebook={notebook} editable={editable} onObservationsChange={onObservationsChange} />;
  if (section.kind === "graph") return <NotebookGraph notebook={notebook} />;
  if (editable && TEXT_KINDS.has(section.kind)) {
    return <textarea className="notebook-editor-field" aria-label={`Edit ${section.title}`} rows={section.kind === "formula" ? 3 : Math.min(12, Math.max(4, section.content.split("\n").length + 1))} value={section.content} onChange={(event) => onChange(section.id, { content: event.target.value })} />;
  }
  if (section.kind === "list") return <ol className="procedure-list">{section.content.split("\n").filter(Boolean).map((line, index) => <li key={`${index}-${line}`}>{line}</li>)}</ol>;
  if (section.kind === "formula") return <div className="formula-paper"><span>MODEL RELATIONSHIP FROM EXPERIMENT BRIEF</span><p>{section.content}</p><small>Numeric results below are copied from the completed simulation. The formula text is not presented as a separately revalidated calculation.</small></div>;
  if (section.kind === "calculations") return <div className="calculation-lines">{section.content.split("\n").filter(Boolean).map((line) => <p key={line}>{line}</p>)}</div>;
  if (section.kind === "viva") return <VivaList content={section.content} />;
  return <p className={`notebook-copy ${section.content ? "" : "notebook-empty-copy"}`}>{section.content || "Add your notes here."}</p>;
}

function PaperPreview({ notebook, editable, onSectionChange, onObservationsChange }) {
  return <article className={`notebook-paper ${notebook.style}`}>
    <header className="paper-heading">
      <div className="paper-college-line">FIELDWORK <span>· VIRTUAL LABORATORY</span></div>
      <div className="paper-meta"><span>Practical No. <strong>{String(notebook.practicalNumber).padStart(2, "0")}</strong></span><span>Date: <strong>{dateLabel(notebook.experimentDate)}</strong></span></div>
      <h1>{notebook.title}</h1><span className={`paper-category category-${notebook.department}`}>{notebook.department.replace("-", " ")}</span>
    </header>
    {(notebook.sections ?? []).map((section, index) => <section className="paper-section" key={section.id}>
      <div className="paper-section-title"><span>{String(index + 1).padStart(2, "0")}</span><h2>{section.title}</h2></div>
      <SectionBody notebook={notebook} section={section} editable={editable} onChange={onSectionChange} onObservationsChange={onObservationsChange} />
    </section>)}
    <section className="paper-section">
      <div className="paper-section-title"><span>DATA</span><h2>Run Record</h2></div>
      <div className="run-data-grid">
        <div><strong>Simulation source</strong><span>{notebook.modelSource}</span></div>
        {(notebook.parameters ?? []).map((entry) => { const [label, value] = entry.split(": "); return <div key={entry}><strong>{label}</strong><span>{value}</span></div>; })}
        {(notebook.metrics ?? []).map((entry) => { const [label, value] = entry.split(": "); return <div key={entry}><strong>{label}</strong><span>{value}</span></div>; })}
      </div>
    </section>
    <footer className="paper-footer">Educational virtual model · Simulated observations are not physical laboratory measurements.</footer>
  </article>;
}

export function PrintableNotebookDocument({ notebook }) {
  return <PaperPreview notebook={notebook} editable={false} onSectionChange={() => {}} onObservationsChange={() => {}} />;
}

export default function PracticalNotebook({ notebooks, selectedId, onSelect, onUpdate, onDelete, onPrint, onPrintAll, onDownloadCsv, onBackToWorkspace }) {
  const [view, setView] = useState("preview");
  const [addId, setAddId] = useState("");
  const selected = notebooks.find((item) => item.id === selectedId) ?? null;
  const availableSections = useMemo(() => {
    if (!selected) return [];
    const current = new Set(selected.sections.map((section) => section.id));
    const restorable = (selected.originalSections ?? []).filter((section) => !current.has(section.id));
    const custom = ADDABLE_SECTIONS.filter((section) => !current.has(section.id));
    return [...restorable, ...custom.filter((section) => !restorable.some((item) => item.id === section.id))];
  }, [selected]);
  const countLabel = `${notebooks.length} ${notebooks.length === 1 ? "practical" : "practicals"} generated`;
  const updateSection = (sectionId, patch) => onUpdate(selected.id, {
    sections: selected.sections.map((section) => section.id === sectionId ? { ...section, ...patch } : section),
  });
  const removeSection = (sectionId) => onUpdate(selected.id, { sections: selected.sections.filter((section) => section.id !== sectionId) });
  const addSection = () => {
    const section = selected?.originalSections?.find((item) => item.id === addId) ?? ADDABLE_SECTIONS.find((item) => item.id === addId);
    if (!section || !selected) return;
    onUpdate(selected.id, { sections: [...selected.sections, { ...section }] });
    setAddId("");
  };
  const changeStyle = (style) => onUpdate(selected.id, { style });

  if (!selected) return <motion.div className="page-content notebook-dashboard" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
    <div className="page-intro"><div><span className="eyebrow">YOUR PERSONAL RECORDS</span><h1>Practical Notebook</h1><p>Completed experiment runs, organized into editable practical records saved on this device.</p></div><div className="notebook-count-card"><BookMarked size={18} /><strong>{notebooks.length}</strong><span>{countLabel}</span></div></div>
    <div className="notebook-dashboard-toolbar"><div><span className="notebook-live-dot" /> LOCAL NOTEBOOK <small>Available without signing in</small></div><button className="button button-secondary" disabled={!notebooks.length} onClick={onPrintAll}><Printer size={14} /> Print complete notebook</button></div>
    {notebooks.length ? <div className="notebook-card-grid">{notebooks.map((notebook) => <article className="notebook-card panel" key={notebook.id}>
      <div className={`notebook-card-art category-${notebook.department}`}><BookMarked size={25} /><span>PR. {String(notebook.practicalNumber).padStart(2, "0")}</span></div>
      <div className="notebook-card-copy"><span className={`paper-category category-${notebook.department}`}>{notebook.department.replace("-", " ")}</span><h2>{notebook.title}</h2><p>Practical {String(notebook.practicalNumber).padStart(2, "0")} · Created {dateLabel(notebook.createdAt)}</p></div>
      <div className="notebook-card-actions">
        <button onClick={() => { onSelect(notebook.id); setView("preview"); }}><Eye size={14} /> Preview</button>
        <button onClick={() => { onSelect(notebook.id); setView("edit"); }}><Pencil size={14} /> Edit</button>
        <button onClick={() => onPrint(notebook.id)}><FileDown size={14} /> PDF</button>
        <button className="danger-action" onClick={() => onDelete(notebook.id)} aria-label={`Delete practical ${notebook.practicalNumber}`}><Trash2 size={14} /> Delete</button>
      </div>
    </article>)}</div> : <div className="notebook-empty-state panel"><div className="empty-icon"><BookMarked size={19} /></div><span className="eyebrow">NO PRACTICALS YET</span><h2>Complete a simulation to begin</h2><p>After completing an experiment, use <strong>Generate Practical Notebook</strong> in its workspace. The entry will include that exact run's settings, calculated readings, observations, and graph.</p><button className="button button-play" onClick={onBackToWorkspace}><FilePlus2 size={15} /> Open an experiment</button></div>}
  </motion.div>;

  return <motion.div className="page-content notebook-editor-page" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
    <div className="notebook-toolbar">
      <button className="notebook-back" onClick={() => onSelect(null)}><ArrowLeft size={15} /> All practicals</button>
      <div className="notebook-toolbar-actions">
        <div className="notebook-view-toggle"><button className={view === "edit" ? "selected" : ""} onClick={() => setView("edit")}><Pencil size={13} /> Edit</button><button className={view === "preview" ? "selected" : ""} onClick={() => setView("preview")}><Eye size={13} /> Preview</button></div>
        <div className="notebook-style-toggle"><button className={selected.style === "traditional" ? "selected" : ""} onClick={() => changeStyle("traditional")}>Traditional</button><button className={selected.style === "digital" ? "selected" : ""} onClick={() => changeStyle("digital")}>Digital</button></div>
        <button className="button button-secondary notebook-action-button" onClick={() => onDownloadCsv(selected.id)}><Download size={14} /> CSV</button>
        <button className="button button-play notebook-action-button" onClick={() => onPrint(selected.id)}><Printer size={14} /> PDF / Print</button>
      </div>
    </div>
    <div className="notebook-editor-heading"><div><span className="eyebrow">PRACTICAL {String(selected.practicalNumber).padStart(2, "0")} · {selected.department.toUpperCase()}</span><h1>{selected.title}</h1><p>Generated from the saved run on {dateLabel(selected.experimentDate)}. Simulation values are retained as model output.</p></div><button className="icon-button notebook-delete" onClick={() => onDelete(selected.id)} aria-label="Delete practical"><Trash2 size={16} /></button></div>
    {view === "edit" && <div className="notebook-edit-panel panel">
      <div className="notebook-edit-head"><div><span className="eyebrow">NOTEBOOK EDITOR</span><h2>Shape this practical record</h2></div><span><Check size={13} /> Changes save automatically</span></div>
      <div className="notebook-section-editors">{selected.sections.filter((section) => TEXT_KINDS.has(section.kind)).map((section) => <div className="notebook-section-editor" key={section.id}>
        <div><label htmlFor={`section-${selected.id}-${section.id}`}>{section.title}</label><button className="notebook-remove-section" onClick={() => removeSection(section.id)} aria-label={`Remove ${section.title} section`}><Trash2 size={13} /></button></div>
        <textarea id={`section-${selected.id}-${section.id}`} rows={section.kind === "viva" ? 10 : section.kind === "list" ? 6 : 4} value={section.content} onChange={(event) => updateSection(section.id, { content: event.target.value })} />
      </div>)}</div>
      <div className="notebook-generated-sections">{selected.sections.filter((section) => !TEXT_KINDS.has(section.kind)).map((section) => <div key={section.id}><span><strong>{section.title}</strong><small>{section.kind === "observations" ? "Simulation data · editable below" : "Generated from the completed run"}</small></span><button className="notebook-remove-section" onClick={() => removeSection(section.id)} aria-label={`Remove ${section.title} section`}><Trash2 size={13} /></button></div>)}</div>
      {selected.sections.some((section) => section.kind === "observations") && <div className="notebook-table-editor"><label>Observation Table · edit the saved run values</label><ObservationTable notebook={selected} editable onObservationsChange={(observations) => onUpdate(selected.id, { observations })} /></div>}
      <div className="notebook-add-section"><select value={addId} onChange={(event) => setAddId(event.target.value)} aria-label="Choose a section to add"><option value="">Add a section…</option>{availableSections.map((section) => <option value={section.id} key={section.id}>{section.title}</option>)}</select><button className="button button-secondary" disabled={!addId} onClick={addSection}><FilePlus2 size={14} /> Add section</button></div>
      <p className="notebook-editor-hint"><RefreshCw size={12} /> Drafts use experiment-specific guidance and the saved simulation run. No external AI provider is configured; regenerated text is deterministic and does not invent measurements.</p>
      <button className="button button-secondary regenerate-button" onClick={() => onUpdate(selected.id, { sections: selected.sections.map((section) => {
        const original = selected.originalSections?.find((item) => item.id === section.id);
        return original && ["aim", "theory", "procedure", "result", "conclusion", "precautions", "viva"].includes(section.id)
          ? { ...section, content: original.content }
          : section;
      }) })}><RefreshCw size={14} /> Regenerate explanations</button>
    </div>}
    <div className="notebook-paper-wrap"><PaperPreview notebook={selected} editable={false} onSectionChange={updateSection} onObservationsChange={(observations) => onUpdate(selected.id, { observations })} /></div>
  </motion.div>;
}
