import { useEffect, useMemo, useState } from "react";
import { ArrowRight, BookMarked, BookOpen, Check, FileText, FlaskConical, Gauge, Play, Plus, Search, Sparkles, Trash2, Upload, Workflow } from "lucide-react";
import { departments, experimentsList } from "../data/labs.js";
import { analyzeCustomExperiment, BRANCHES } from "../customPracticalEngine.js";
import { extractPracticalDocument } from "../documentImport.js";

const levelMatches = (experiment, difficulty) => difficulty === "all" || experiment.level.toLowerCase() === difficulty;
const BRANCH_CONFIG_KEY = "fieldwork-practical-branches";

function readBranchConfig() {
  try {
    const saved = JSON.parse(localStorage.getItem(BRANCH_CONFIG_KEY) ?? "{}");
    const subjectAdditions = saved.subjectAdditions && typeof saved.subjectAdditions === "object"
      ? Object.fromEntries(Object.entries(saved.subjectAdditions)
        .filter(([, subjects]) => Array.isArray(subjects))
        .map(([id, subjects]) => [id, subjects.filter((subject) => typeof subject === "string")]))
      : {};
    return {
      customBranches: Array.isArray(saved.customBranches)
        ? saved.customBranches
          .filter((item) => item && typeof item.id === "string" && item.id.startsWith("custom-") && typeof item.label === "string" && Array.isArray(item.subjects))
          .map((item) => ({ ...item, subjects: item.subjects.filter((subject) => typeof subject === "string") }))
        : [],
      subjectAdditions,
    };
  } catch {
    return { customBranches: [], subjectAdditions: {} };
  }
}

function getTitleCandidates(text) {
  const lines = text.split(/\r?\n/).map((line) => line.replace(/\s+/g, " ").trim()).filter((line) => line.length >= 8 && line.length <= 110);
  const filtered = lines.filter((line) => !/^(aim|objective|theory|apparatus|required apparatus|procedure|precautions|result|conclusion|observation|formula|experiment\s*(no\.?|number)?\s*:?|index|page\s+\d+)/i.test(line));
  const likely = filtered.filter((line) => /\b(experiment|study|analysis|measurement|design|simulation|determination|investigation|law|theorem|method|system|circuit|algorithm)\b/i.test(line));
  return [...new Set((likely.length ? likely : filtered).slice(0, 8))];
}

function AnalysisPreview({ analysis, onSave }) {
  return <div className="builder-analysis panel">
    <div className="builder-analysis-head"><div><span className="eyebrow">LOCAL ANALYSIS COMPLETE</span><h2>{analysis.title}</h2></div><span className={`custom-model-badge ${analysis.simulationAvailable ? "is-supported" : "is-guided"}`}>{analysis.simulationAvailable ? "SIMULATION READY" : "THEORY ONLY"}</span></div>
    <p className="builder-analysis-disclosure">Curated analysis rules selected a validated template. No external language model or generated executable code is used.</p>
    <div className="builder-analysis-grid">
      <div><small>BRANCH / SUBJECT</small><strong>{analysis.branchLabel} · {analysis.subject}</strong></div>
      <div><small>CATEGORY</small><strong>{analysis.category}</strong></div>
      <div><small>SIMULATION TYPE</small><strong>{analysis.simulationLabel}</strong></div>
      <div><small>OBSERVATIONS</small><strong>{analysis.simulationAvailable ? "Calculated from selected parameters when run" : "Student-recorded only; no values invented"}</strong></div>
    </div>
    <section><h3>Objective</h3><p>{analysis.objective}</p></section>
    <section><h3>Scientific principles and theory</h3><p>{analysis.theory}</p></section>
    <section><h3>Apparatus</h3><p>{analysis.apparatus}</p></section>
    <section><h3>{analysis.extractedFormula && !analysis.simulationAvailable ? "Extracted formula (unverified)" : "Validated formula"}</h3><p className="builder-formula">{analysis.formula}</p></section>
    <section><h3>Procedure</h3><ol>{analysis.procedure.map((step, index) => <li key={index}>{step}</li>)}</ol></section>
    <div className="builder-analysis-grid">
      <div><small>PARAMETERS</small><strong>{analysis.parameterCandidates.length ? analysis.parameterCandidates.join(", ") : "None identified"}</strong></div>
      <div><small>EXPECTED OBSERVATIONS</small><strong>{analysis.expectedObservations.join(", ")}</strong></div>
      <div><small>GRAPH REQUIREMENTS</small><strong>{analysis.graphRequirements}</strong></div>
      <div><small>DIAGRAM REQUIREMENTS</small><strong>{analysis.diagramRequirements}</strong></div>
      {analysis.extractedFormula && <div className="builder-unverified"><small>DOCUMENT FORMULA CHECK</small><strong>Extracted text only; not validated by a calculation template. Verify against course material before use.</strong></div>}
    </div>
    <button className="button button-play builder-save-button" onClick={onSave}><Play size={14} /> Save and open practical</button>
  </div>;
}

export function PracticalBuilder({ onCreate, onOpenExperiment, onOpenEquipmentBuilder }) {
  const [tab, setTab] = useState("create");
  const [branch, setBranch] = useState("physics");
  const [subject, setSubject] = useState("Mechanics");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [analysis, setAnalysis] = useState(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [fileName, setFileName] = useState("");
  const [sourceText, setSourceText] = useState("");
  const [candidates, setCandidates] = useState([]);
  const [candidate, setCandidate] = useState("");
  const [catalogQuery, setCatalogQuery] = useState("");
  const [catalogDepartment, setCatalogDepartment] = useState("all");
  const [catalogDifficulty, setCatalogDifficulty] = useState("all");
  const [catalogType, setCatalogType] = useState("all");
  const [branchConfig, setBranchConfig] = useState(readBranchConfig);
  const [manageBranches, setManageBranches] = useState(false);
  const [newBranchName, setNewBranchName] = useState("");
  const [newBranchSubject, setNewBranchSubject] = useState("");
  const [newSubjectName, setNewSubjectName] = useState("");
  const [branchMessage, setBranchMessage] = useState("");
  const activeBranch = departments.find((item) => item.id === branch);
  const branchData = useMemo(() => [
    ...BRANCHES.map((item) => ({
      ...item,
      subjects: [...new Set([...item.subjects, ...(branchConfig.subjectAdditions[item.id] ?? [])])],
    })),
    ...branchConfig.customBranches,
  ], [branchConfig]);
  const selectedBranch = branchData.find((item) => item.id === branch);
  useEffect(() => {
    localStorage.setItem(BRANCH_CONFIG_KEY, JSON.stringify(branchConfig));
  }, [branchConfig]);
  const filteredExperiments = useMemo(() => experimentsList.filter((experiment) => {
    const query = catalogQuery.trim().toLowerCase();
    return (catalogDepartment === "all" || experiment.department === catalogDepartment)
      && levelMatches(experiment, catalogDifficulty)
      && (catalogType === "all" || experiment.type === catalogType)
      && (!query || `${experiment.title} ${experiment.description} ${experiment.department} ${experiment.type}`.toLowerCase().includes(query));
  }), [catalogQuery, catalogDepartment, catalogDifficulty, catalogType]);

  const runAnalysis = async (inputTitle, inputDescription, inputText = "") => {
    if (!subject.trim()) {
      setError("Choose or add a subject for this branch before analyzing the practical.");
      return;
    }
    if (!inputTitle.trim() && !inputDescription.trim()) {
      setError("Enter an experiment name or describe what you want to investigate.");
      return;
    }
    setError("");
    setAnalysis(null);
    setBusy(true);
    setStatus("Checking experiment concepts and matching a safe simulation template…");
    await new Promise((resolve) => window.setTimeout(resolve, 350));
    const result = analyzeCustomExperiment({
      title: inputTitle,
      description: inputDescription,
      branch,
      branchLabel: selectedBranch?.label ?? activeBranch?.name ?? branch,
      subject,
      sourceText: inputText,
    });
    setAnalysis({ ...result, branchLabel: selectedBranch?.label ?? activeBranch?.name ?? branch });
    setStatus(result.simulationAvailable
      ? `Matched a controlled ${result.simulationLabel} template.`
      : "No validated simulation template matched; a theory-only activity is available.");
    setBusy(false);
  };
  const saveAnalysis = () => {
    if (analysis) onCreate(analysis);
  };
  const addBranch = (event) => {
    event.preventDefault();
    const label = newBranchName.trim();
    const initialSubject = newBranchSubject.trim();
    if (!label) {
      setBranchMessage("Enter a branch name first.");
      return;
    }
    if (branchData.some((item) => item.label.toLowerCase() === label.toLowerCase())) {
      setBranchMessage("A branch with that name already exists.");
      return;
    }
    const id = `custom-${globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`}`;
    const customBranch = { id, label, subjects: initialSubject ? [initialSubject] : [] };
    setBranchConfig((current) => ({ ...current, customBranches: [...current.customBranches, customBranch] }));
    setBranch(id);
    setSubject(initialSubject);
    setNewBranchName("");
    setNewBranchSubject("");
    setAnalysis(null);
    setBranchMessage(`Added ${label}${initialSubject ? ` with ${initialSubject}` : ""}.`);
  };
  const addSubject = (event) => {
    event.preventDefault();
    const name = newSubjectName.trim();
    if (!name) {
      setBranchMessage("Enter a subject name first.");
      return;
    }
    if (selectedBranch?.subjects.some((item) => item.toLowerCase() === name.toLowerCase())) {
      setBranchMessage(`${name} is already listed under ${selectedBranch.label}.`);
      return;
    }
    setBranchConfig((current) => {
      if (branch.startsWith("custom-")) {
        return {
          ...current,
          customBranches: current.customBranches.map((item) => item.id === branch
            ? { ...item, subjects: [...item.subjects, name] }
            : item),
        };
      }
      return {
        ...current,
        subjectAdditions: {
          ...current.subjectAdditions,
          [branch]: [...(current.subjectAdditions[branch] ?? []), name],
        },
      };
    });
    setSubject(name);
    setNewSubjectName("");
    setAnalysis(null);
    setBranchMessage(`Added ${name} to ${selectedBranch.label}.`);
  };
  const handleFile = async (file) => {
    if (!file) return;
    setError("");
    setAnalysis(null);
    setFileName(file.name);
    setStatus("Extracting selectable document text…");
    setBusy(true);
    try {
      const text = await extractPracticalDocument(file);
      setSourceText(text);
      const found = getTitleCandidates(text);
      setCandidates(found);
      setCandidate(found[0] ?? "");
      setDescription(text.slice(0, 2400));
      setTitle(found[0] ?? "");
      setStatus(`Extracted ${text.length.toLocaleString()} characters from ${file.name}. Select a title or enter one manually.`);
    } catch (cause) {
      setSourceText("");
      setCandidates([]);
      setStatus("");
      setError(cause instanceof Error ? cause.message : "Could not read this document.");
    } finally {
      setBusy(false);
    }
  };
  const analyzeUpload = () => {
    const selectedTitle = candidate || title || fileName.replace(/\.[^.]+$/, "");
    runAnalysis(selectedTitle, description, sourceText);
  };
  const createFromCatalog = (experiment) => {
    const inferred = analyzeCustomExperiment({
      title: experiment.title,
      description: experiment.description,
      branch: experiment.department,
      branchLabel: departments.find((item) => item.id === experiment.department)?.name ?? experiment.department,
      subject: experiment.type,
      sourceText: "",
    });
    onCreate({ ...inferred, source: "catalog", sourceExperimentId: experiment.id });
  };

  return <div className="page-content practical-builder-page">
    <div className="page-intro builder-page-intro"><div><span className="eyebrow">DESIGN YOUR OWN LAB</span><h1>AI Practical Lab Builder</h1><p>Create a practical from an idea, an uploaded handout, or explore the full experiment catalog.</p></div><div className="builder-intro-actions"><span className="builder-shield"><Workflow size={18} /> SAFE TEMPLATE ENGINE</span>{onOpenEquipmentBuilder && <button className="button button-secondary" onClick={onOpenEquipmentBuilder}><FlaskConical size={14} /> Build with apparatus</button>}</div></div>
    <div className="builder-local-note"><Sparkles size={15} /><span><strong>Local analysis mode.</strong> There is no LLM provider configured in this app, so experiment analysis uses curated rules and validated templates. It never executes generated code.</span></div>
    <div className="builder-tabs" role="tablist" aria-label="Practical creation methods">
      <button className={tab === "create" ? "selected" : ""} onClick={() => setTab("create")}><Sparkles size={14} /> Create Using AI</button>
      <button className={tab === "upload" ? "selected" : ""} onClick={() => setTab("upload")}><Upload size={14} /> Upload Practical</button>
      <button className={tab === "explore" ? "selected" : ""} onClick={() => setTab("explore")}><BookOpen size={14} /> Explore Experiments</button>
    </div>
    {(tab === "create" || tab === "upload") && <div className="builder-form-grid">
      <section className="panel builder-form-panel">
        <div className="builder-section-heading"><span className="eyebrow">{tab === "create" ? "START WITH AN IDEA" : "EXTRACT FROM A HANDOUT"}</span><h2>{tab === "create" ? "Describe your practical" : "Upload a practical document"}</h2></div>
        <div className="builder-select-row">
          <label>Engineering branch<select value={branch} onChange={(event) => { const next = event.target.value; setBranch(next); setSubject(branchData.find((item) => item.id === next)?.subjects[0] ?? ""); setAnalysis(null); setBranchMessage(""); }}>{
            branchData.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)
          }</select></label>
          <label>Subject<select value={subject} onChange={(event) => setSubject(event.target.value)}><option value="">Select or add a subject</option>{(selectedBranch?.subjects ?? []).map((item) => <option key={item}>{item}</option>)}</select></label>
        </div>
        <div className="builder-branch-tools">
          <button type="button" className="builder-manage-branches" aria-expanded={manageBranches} onClick={() => { setManageBranches((open) => !open); setBranchMessage(""); }}><Plus size={13} /> {manageBranches ? "Close branch manager" : "Add branch or subject"}</button>
          {manageBranches && <div className="builder-branch-manager">
            <div><span className="eyebrow">PERSONALIZE YOUR BRANCHES</span><p>Custom branches and subjects are saved in this browser and remain available when you return.</p></div>
            <form className="builder-branch-form" onSubmit={addBranch}>
              <label>New branch<input value={newBranchName} maxLength={60} onChange={(event) => setNewBranchName(event.target.value)} placeholder="e.g. Biomedical Engineering" /></label>
              <label>First subject <span>(optional)</span><input value={newBranchSubject} maxLength={60} onChange={(event) => setNewBranchSubject(event.target.value)} placeholder="e.g. Biomechanics" /></label>
              <button type="submit" className="button button-secondary"><Plus size={13} /> Add branch</button>
            </form>
            <form className="builder-branch-form builder-subject-form" onSubmit={addSubject}>
              <label>Add subject to <strong>{selectedBranch?.label ?? "selected branch"}</strong><input value={newSubjectName} maxLength={60} onChange={(event) => setNewSubjectName(event.target.value)} placeholder="e.g. Control Systems" /></label>
              <button type="submit" className="button button-secondary" disabled={!branch}><Plus size={13} /> Add subject</button>
            </form>
            {branchMessage && <p className="builder-branch-message" role="status">{branchMessage}</p>}
          </div>}
        </div>
        {tab === "create" ? <>
          <label className="builder-field">Experiment name<input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="e.g. Projectile range at different launch angles" /></label>
          <label className="builder-field">Describe what you want to investigate<textarea value={description} onChange={(event) => setDescription(event.target.value)} rows={6} placeholder="Include the question, variables, apparatus or method if known. For example: Compare the trajectory and range of a projectile as its launch angle changes while speed and gravity stay fixed." /></label>
          <button className="button button-play builder-primary-action" disabled={busy} onClick={() => runAnalysis(title, description)}><Sparkles size={14} /> {busy ? "Analyzing…" : "Analyze practical"}</button>
        </> : <>
          <label className="builder-upload-zone"><input type="file" accept=".pdf,.docx,.txt,.md,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain,text/markdown" onChange={(event) => handleFile(event.target.files?.[0])} /><FileText size={24} /><strong>{fileName || "Choose PDF, DOCX, TXT, or Markdown"}</strong><span>Text extraction only · 15 MB max · scanned PDF OCR is not supported</span></label>
          {candidates.length > 0 && <div className="builder-candidate-list"><span className="eyebrow">POSSIBLE EXPERIMENT TITLES</span>{candidates.map((item) => <label key={item}><input type="radio" name="document-candidate" checked={candidate === item} onChange={() => { setCandidate(item); setTitle(item); }} /><span>{item}</span></label>)}</div>}
          {sourceText && <><label className="builder-field">Selected title<input value={title} onChange={(event) => { setTitle(event.target.value); setCandidate(""); }} /></label><label className="builder-field">Extracted instructions / context<textarea value={description} onChange={(event) => setDescription(event.target.value)} rows={6} /></label><button className="button button-play builder-primary-action" disabled={busy} onClick={analyzeUpload}><Sparkles size={14} /> Analyze selected practical</button></>}
        </>}
        {status && <p className="builder-status" role="status"><Check size={13} /> {status}</p>}
        {error && <p className="builder-error" role="alert">{error}</p>}
      </section>
      <aside className="panel builder-analysis-guide"><div className="builder-guide-icon"><Gauge size={18} /></div><span className="eyebrow">ANALYSIS CHECKLIST</span><h3>From question to practical</h3><p>The analyzer identifies branch, subject, scientific principles, candidate formulas, adjustable inputs, expected model outputs, and graph/diagram needs.</p><div className="builder-checklist">{["Objective and theory", "Apparatus and procedure", "Validated formula set", "Safe simulation template", "Parameter-backed observations"].map((item) => <span key={item}><Check size={12} />{item}</span>)}</div><small>If a validated calculation is not available, the practical is marked theory-only.</small></aside>
    </div>}
    {analysis && <AnalysisPreview analysis={analysis} onSave={saveAnalysis} />}
    {tab === "explore" && <section className="builder-catalog">
      <div className="builder-catalog-heading"><div><span className="eyebrow">35 PREDEFINED PRACTICALS</span><h2>Explore existing experiments</h2></div><span>{filteredExperiments.length} results</span></div>
      <div className="builder-filters">
        <label className="builder-search"><Search size={14} /><input value={catalogQuery} onChange={(event) => setCatalogQuery(event.target.value)} placeholder="Search title, subject, category…" /></label>
        <select aria-label="Filter by department" value={catalogDepartment} onChange={(event) => setCatalogDepartment(event.target.value)}><option value="all">All branches</option>{departments.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}</select>
        <select aria-label="Filter by category" value={catalogType} onChange={(event) => setCatalogType(event.target.value)}><option value="all">All categories</option>{[...new Set(experimentsList.map((item) => item.type))].map((item) => <option value={item} key={item}>{item}</option>)}</select>
        <select aria-label="Filter by difficulty" value={catalogDifficulty} onChange={(event) => setCatalogDifficulty(event.target.value)}><option value="all">All levels</option>{["beginner", "intermediate", "advanced"].map((item) => <option value={item} key={item}>{item}</option>)}</select>
      </div>
      {filteredExperiments.length ? <div className="builder-catalog-grid">{filteredExperiments.map((experiment) => <article className="panel builder-catalog-card" key={experiment.id}>
        <div><span className={`paper-category category-${experiment.department}`}>{experiment.department.replace("-", " ")}</span><span className="builder-level">{experiment.level}</span></div>
        <h3>{experiment.title}</h3><p>{experiment.description}</p>
        <footer><span><FlaskConical size={12} /> {experiment.type}</span><div><button className="button button-secondary" onClick={() => createFromCatalog(experiment)}>Use as custom practical</button><button className="button button-secondary" onClick={() => onOpenExperiment(experiment.id)}>Open experiment <ArrowRight size={13} /></button></div></footer>
      </article>)}</div> : <div className="panel builder-no-results">No experiments match these filters.</div>}
    </section>}
  </div>;
}

export function MyCustomPracticals({ practicals, onContinue, onGenerateNotebook, onDelete, onBuild }) {
  return <div className="page-content custom-practicals-page">
    <div className="page-intro"><div><span className="eyebrow">YOUR ENGINEERING WORKBENCH</span><h1>My Custom Practicals</h1><p>{practicals.length} practical{practicals.length === 1 ? "" : "s"} saved locally in this browser.</p></div><button className="button button-play" onClick={onBuild}><Sparkles size={14} /> Build a practical</button></div>
    {practicals.length ? <div className="custom-practical-grid">{practicals.map((practical) => <article className="panel custom-practical-card" key={practical.id}>
      <div className="custom-practical-card-top"><span className={`paper-category category-${practical.branch}`}>{practical.branchLabel}</span><span className={`custom-model-badge ${practical.simulationAvailable ? "is-supported" : "is-guided"}`}>{practical.simulationAvailable ? "SIMULATION" : "THEORY ONLY"}</span></div>
      <h2>{practical.title}</h2><p>{practical.subject} · {practical.category}</p><p className="custom-practical-date">Created {new Date(practical.createdAt).toLocaleDateString()}</p>
      <div className="custom-practical-card-footer"><button className="button button-secondary" onClick={() => onContinue(practical.id)}><Play size={13} /> {practical.run ? "Continue / rerun" : "Continue experiment"}</button><button className="button button-secondary" disabled={!practical.run} onClick={() => onGenerateNotebook(practical.run)}><BookMarked size={13} /> Notebook</button><button className="custom-delete-button" onClick={() => onDelete(practical.id)} aria-label={`Delete ${practical.title}`}><Trash2 size={15} /></button></div>
    </article>)}</div> : <div className="panel custom-practicals-empty"><div className="builder-guide-icon"><Workflow size={18} /></div><span className="eyebrow">NO CUSTOM PRACTICALS YET</span><h2>Start with a question</h2><p>Describe an engineering experiment or upload a practical handout. Supported ideas open in a controlled simulation workspace.</p><button className="button button-play" onClick={onBuild}><Sparkles size={14} /> Open Practical Lab Builder</button></div>}
  </div>;
}
