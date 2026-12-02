import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Activity, ArrowDownRight, ArrowRight, Atom, Award, BarChart3, Bell, BookMarked, BookOpen,
  Braces, Check, ChevronDown, ChevronRight, CircuitBoard, Clock3, Cog, Copy,
  Download, FlaskConical, Gauge, GraduationCap, HelpCircle, Home, Lightbulb, LogOut,
  Menu, MoreHorizontal, Play, Plus, Radio, RotateCcw, Search, Send, Settings,
  ShieldCheck, Sparkles, Square, Table2, Target, TrendingUp, Trophy, UserRound,
  Workflow, X, Zap, Moon, Sun,
} from "lucide-react";
import { departments, experimentsList, findExperiment, getDetails } from "./data/labs.js";
import AuthPages from "./components/AuthPages.jsx";
import PracticalNotebook, { PrintableNotebookDocument } from "./components/PracticalNotebook.jsx";
import { MyCustomPracticals, PracticalBuilder } from "./components/PracticalBuilder.jsx";
import CustomPracticalWorkspace from "./components/CustomPracticalWorkspace.jsx";
import InteractiveLabs from "./components/InteractiveLabs.jsx";
import { authRequest, getInitials } from "./auth.js";
import { buildPracticalNotebook } from "./notebookData.js";
import { createCustomPractical } from "./customPracticalEngine.js";

const ThreeScene = lazy(() => import("./components/ThreeScene.jsx"));
const ExperimentChart = lazy(() => import("./components/ExperimentChart.jsx"));
const AdvancedLab = lazy(() => import("./advanced/AdvancedLab.jsx"));
const iconMap = { Atom, CircuitBoard, Cog, FlaskConical, Braces };
const NAV = [
  { id: "dashboard", label: "Dashboard", icon: Home },
  { id: "explore", label: "Explore laboratories", icon: Search },
  { id: "advanced-lab", label: "Advanced Lab", icon: FlaskConical },
  { id: "my-experiments", label: "My experiments", icon: BookOpen },
  { id: "assistant", label: "AI lab assistant", icon: Sparkles },
  { id: "interactive-labs", label: "Interactive Labs", icon: Workflow },
  { id: "reports", label: "Experiment reports", icon: BarChart3 },
  { id: "practical-builder", label: "AI Practical Lab Builder", icon: FlaskConical },
  { id: "custom-practicals", label: "My Custom Practicals", icon: Workflow },
  { id: "practical-notebook", label: "Practical Notebook", icon: BookMarked },
];
const BOTTOM_NAV = [
  { id: "leaderboard", label: "Leaderboard", icon: Trophy },
  { id: "profile", label: "Profile", icon: UserRound },
  { id: "settings", label: "Settings", icon: Settings },
];
const DEFAULTS = {
  projectile: { velocity: 20, angle: 45, gravity: 9.81, height: 0 },
  pendulum: { length: 1.2, angle: 24, gravity: 9.81, mass: 0.5 },
  ohm: { voltage: 9, resistance: 1000 },
  rc: { voltage: 9, resistance: 1000, capacitance: 0.001 },
  sorting: { size: 12, speed: 1 },
  generic: { speed: 1.4, amplitude: 1.2, frequency: 1 },
};
const CHAT_GREETING = "Welcome to your lab guide. I can help you reason through a formula, interpret a graph, or offer a hint without giving away the answer. What are you exploring?";

function ThemeToggle({ theme, onToggle }) {
  const isLight = theme === "light";
  return (
    <button
      className="theme-toggle"
      type="button"
      onClick={onToggle}
      aria-label={`Switch to ${isLight ? "dark" : "light"} theme`}
      aria-pressed={isLight}
      title={`Switch to ${isLight ? "dark" : "light"} theme`}
    >
      {isLight ? <Moon size={16} /> : <Sun size={16} />}
      <span>{isLight ? "Dark" : "Light"} theme</span>
    </button>
  );
}

function countRecentSessions(reports, days = 7) {
  const cutoff = new Date();
  cutoff.setHours(0, 0, 0, 0);
  cutoff.setDate(cutoff.getDate() - (days - 1));
  return reports.filter((report) => {
    const date = report.savedAt ? new Date(report.savedAt) : new Date(report.date);
    return !Number.isNaN(date.getTime()) && date >= cutoff;
  }).length;
}

function modelFor(experiment, p) {
  const points = [];
  if (experiment.id === "projectile-motion") {
    const theta = (p.angle * Math.PI) / 180;
    const vx = p.velocity * Math.cos(theta);
    const vy = p.velocity * Math.sin(theta);
    const flightTime = (vy + Math.sqrt(vy ** 2 + 2 * p.gravity * p.height)) / p.gravity;
    for (let i = 0; i <= 40; i += 1) {
      const time = (flightTime * i) / 40;
      points.push({
        t: Number(time.toFixed(2)),
        x: Number((vx * time).toFixed(2)),
        y: Number(Math.max(0, p.height + vy * time - 0.5 * p.gravity * time ** 2).toFixed(2)),
        vx: Number(vx.toFixed(2)),
        vy: Number((vy - p.gravity * time).toFixed(2)),
      });
    }
    return {
      points,
      metrics: [
        ["Range", `${(vx * flightTime).toFixed(2)} m`],
        ["Peak height", `${(p.height + vy ** 2 / (2 * p.gravity)).toFixed(2)} m`],
        ["Flight time", `${flightTime.toFixed(2)} s`],
        ["Horizontal velocity", `${vx.toFixed(2)} m/s`],
      ],
      flightTime,
      period: flightTime,
    };
  }
  if (experiment.id === "ohms-law" || experiment.type === "circuit") {
    const current = p.voltage / p.resistance;
    for (let i = 0; i <= 20; i += 1) {
      const voltage = (p.voltage * i) / 20;
      points.push({ t: Number(voltage.toFixed(2)), voltage: Number(voltage.toFixed(2)), current: Number((voltage / p.resistance).toFixed(5)) });
    }
    return {
      points,
      metrics: [
        ["Current", `${(current * 1000).toFixed(2)} mA`],
        ["Voltage", `${p.voltage.toFixed(2)} V`],
        ["Resistance", `${p.resistance.toFixed(0)} Ω`],
        ["Power", `${(p.voltage * current * 1000).toFixed(2)} mW`],
      ],
    };
  }
  if (experiment.id === "rc-circuit") {
    const tau = p.resistance * p.capacitance;
    const end = Math.max(tau * 5, 0.01);
    for (let i = 0; i <= 40; i += 1) {
      const time = (end * i) / 40;
      points.push({ t: Number(time.toFixed(3)), voltage: Number((p.voltage * (1 - Math.exp(-time / tau))).toFixed(3)) });
    }
    return {
      points,
      metrics: [
        ["Time constant", `${tau.toFixed(3)} s`],
        ["Supply", `${p.voltage.toFixed(2)} V`],
        ["V at 1τ", `${(p.voltage * (1 - Math.exp(-1))).toFixed(2)} V`],
        ["Final value", `${p.voltage.toFixed(2)} V`],
      ],
      flightTime: end,
    };
  }
  if (experiment.id.includes("pendulum") || experiment.id === "spring-mass") {
    const period = 2 * Math.PI * Math.sqrt(p.length / p.gravity);
    const amplitude = (p.angle * Math.PI) / 180;
    for (let i = 0; i <= 40; i += 1) {
      const time = (period * 2 * i) / 40;
      const displacement = amplitude * Math.cos((2 * Math.PI * time) / period);
      points.push({
        t: Number(time.toFixed(2)),
        displacement: Number((displacement * p.length).toFixed(3)),
        acceleration: Number((-(((2 * Math.PI) / period) ** 2) * displacement * p.length).toFixed(3)),
      });
    }
    return {
      points,
      metrics: [
        ["Period", `${period.toFixed(3)} s`],
        ["Length", `${p.length.toFixed(2)} m`],
        ["Initial angle", `${p.angle.toFixed(1)}°`],
        ["Bob mass", `${p.mass.toFixed(2)} kg`],
      ],
      period,
    };
  }
  if (experiment.type === "sorting") {
    const values = Array.from({ length: p.size }, (_, i) => ((i * 17 + 29) % 41) + 8);
    const frames = [{ values: [...values], comparisons: 0, swaps: 0, active: [] }];
    let comparisons = 0;
    let swaps = 0;
    for (let end = values.length - 1; end > 0; end -= 1) {
      for (let index = 0; index < end; index += 1) {
        comparisons += 1;
        if (values[index] > values[index + 1]) {
          [values[index], values[index + 1]] = [values[index + 1], values[index]];
          swaps += 1;
        }
        frames.push({ values: [...values], comparisons, swaps, active: [index, index + 1] });
      }
    }
    const duration = Math.max(0.5, (frames.length - 1) / (12 * p.speed));
    return {
      points: frames[0].values.map((value, index) => ({ t: index + 1, value })),
      frames,
      metrics: [
        ["Items", `${p.size}`],
        ["Algorithm", "Bubble sort"],
        ["Comparisons", "0"],
        ["Swaps", "0"],
        ["State", "Ready"],
      ],
      flightTime: duration,
    };
  }
  if (experiment.type === "wave") {
    for (let i = 0; i <= 40; i += 1) {
      const x = (i / 40) * 4;
      points.push({ t: Number(x.toFixed(2)), displacement: Number((p.amplitude * Math.sin(2 * Math.PI * p.frequency * x)).toFixed(3)) });
    }
    return { points, metrics: [["Amplitude", `${p.amplitude.toFixed(2)} m`], ["Frequency", `${p.frequency.toFixed(2)} Hz`], ["Wavelength", `${(1 / p.frequency).toFixed(2)} m`], ["Wave speed", `${(p.amplitude * p.frequency).toFixed(2)} m/s`]] };
  }
  if (experiment.department === "chemistry") {
    for (let i = 0; i <= 30; i += 1) {
      const volume = i / 3;
      const ph = experiment.id === "ph-measurement"
        ? 7 - (p.amplitude * 2)
        : 2 + 11 / (1 + Math.exp(-(volume - 5) * p.frequency));
      points.push({ t: Number(volume.toFixed(1)), ph: Number(ph.toFixed(2)) });
    }
    return { points, metrics: [["Model pH", `${(points[15]?.ph ?? 7).toFixed(2)}`], ["Sample volume", "5.0 mL"], ["Model", "Conceptual"], ["Safety", "Virtual only"]] };
  }
  const omega = p.speed * 2 * Math.PI;
  for (let i = 0; i <= 40; i += 1) {
    const time = i / 10;
    points.push({ t: Number(time.toFixed(1)), displacement: Number((p.amplitude * Math.sin(omega * time)).toFixed(3)), acceleration: Number((-p.amplitude * omega ** 2 * Math.sin(omega * time)).toFixed(3)) });
  }
  return { points, metrics: [["Angular speed", `${p.speed.toFixed(2)} rad/s`], ["Amplitude", `${p.amplitude.toFixed(2)} units`], ["Frequency", `${(p.speed).toFixed(2)} Hz`], ["Model status", "Idealized"]] };
}

function initialParams(experiment) {
  if (experiment.id === "projectile-motion") return { ...DEFAULTS.projectile };
  if (experiment.id.includes("pendulum") || experiment.id === "spring-mass") return { ...DEFAULTS.pendulum };
  if (experiment.id === "ohms-law" || experiment.type === "circuit") return { ...DEFAULTS.ohm };
  if (experiment.id === "rc-circuit") return { ...DEFAULTS.rc };
  if (experiment.type === "sorting") return { ...DEFAULTS.sorting };
  return { ...DEFAULTS.generic };
}

function Sidebar({ page, setPage, selectedDepartment, onSelectDepartment, weeklySessions, student, mobileOpen, closeMobile }) {
  const renderNav = (item) => {
    const Icon = item.icon;
    return (
      <button className={`nav-item ${page === item.id ? "active" : ""}`} key={item.id} onClick={() => { setPage(item.id); closeMobile(); }}>
        <Icon size={17} strokeWidth={1.8} /><span>{item.label}</span>
        {item.id === "assistant" && <span className="nav-new">NEW</span>}
      </button>
    );
  };
  return (
    <>
      {mobileOpen && <button className="mobile-scrim" aria-label="Close navigation" onClick={closeMobile} />}
      <aside className={`sidebar ${mobileOpen ? "sidebar-open" : ""}`}>
        <div className="brand">
          <div className="brand-mark"><span /><span /><span /></div>
          <div><strong>fieldwork<span>.</span></strong><small>VIRTUAL LABORATORY</small></div>
          <button className="mobile-close icon-button" onClick={closeMobile} aria-label="Close menu"><X size={18} /></button>
        </div>
        <div className="workspace-label">LEARNING SPACE <ChevronDown size={12} /></div>
        <nav className="main-nav">{NAV.map(renderNav)}</nav>
        <div className="nav-divider" />
        <div className="workspace-label">LABORATORIES <button aria-label="Browse all laboratories" onClick={() => { onSelectDepartment("all"); closeMobile(); }}><Plus size={13} /></button></div>
        <div className="lab-nav">
          {departments.map((department) => {
            const Icon = iconMap[department.icon];
            return (
              <button className={`nav-item ${page === "explore" && selectedDepartment === department.id ? "active" : ""}`} key={department.id} aria-pressed={page === "explore" && selectedDepartment === department.id} onClick={() => { onSelectDepartment(department.id); closeMobile(); }}>
                <span className="lab-dot" style={{ "--lab-color": department.color }}><Icon size={14} /></span>
                <span>{department.name}</span><span className="lab-count">{department.count}</span>
              </button>
            );
          })}
        </div>
        <div className="sidebar-bottom">
          {BOTTOM_NAV.map(renderNav)}
          <div className="weekly-card">
            <div className="weekly-head"><span>WEEKLY GOAL</span><Target size={15} /></div>
            <div className="weekly-value">{Math.min(weeklySessions, 5)} <span>/ 5 sessions</span></div>
            <div className="mini-progress"><i style={{ width: `${Math.min(weeklySessions / 5 * 100, 100)}%` }} /></div>
            <small>{weeklySessions >= 5 ? "Weekly goal reached. Keep exploring." : `${5 - weeklySessions} more to hit your target.`}</small>
          </div>
          <button className="user-mini" onClick={() => { setPage("profile"); closeMobile(); }} aria-label="Open student profile">
            <div className="avatar">{getInitials(student.name)}</div>
            <div className="user-mini-name"><strong>{student.name}</strong><small>Engineering student</small></div>
            <MoreHorizontal size={18} />
          </button>
        </div>
      </aside>
    </>
  );
}

function Header({ page, search, setSearch, onSearchSelect, onNavigate, onMobileMenu, student, theme, onToggleTheme }) {
  const [showSearch, setShowSearch] = useState(false);
  const results = useMemo(() => search.trim().length > 1
    ? experimentsList.filter((item) => item.title.toLowerCase().includes(search.toLowerCase())).slice(0, 5)
    : [], [search]);
  const title = NAV.concat(BOTTOM_NAV).find((item) => item.id === page)?.label ?? "Laboratory workspace";
  return (
    <header className="topbar">
      <div className="breadcrumb"><button className="mobile-menu icon-button" onClick={onMobileMenu} aria-label="Open menu"><Menu size={20} /></button><span>Learning space</span><ChevronRight size={13} /><strong>{title}</strong></div>
      <div className="topbar-actions">
        <ThemeToggle theme={theme} onToggle={onToggleTheme} />
        <div className={`search-wrap ${showSearch ? "search-active" : ""}`}>
          <Search size={16} />
          <input value={search} onFocus={() => setShowSearch(true)} onChange={(event) => setSearch(event.target.value)} onKeyDown={(event) => { if (event.key === "Escape") { setSearch(""); setShowSearch(false); } }} placeholder="Search experiments..." aria-label="Search experiments" />
          {search && <button className="clear-search" onClick={() => setSearch("")}><X size={14} /></button>}
          {results.length > 0 && <div className="search-results">{results.map((item) => <button key={item.id} onClick={() => { onSearchSelect(item.id); setSearch(""); setShowSearch(false); }}><span>{item.title}</span><small>{item.department}</small></button>)}</div>}
        </div>
        <button className="icon-button notification-button" onClick={() => onNavigate("reports")} aria-label="Open experiment notifications"><Bell size={17} /><i /></button>
        <button className="avatar top-avatar" onClick={() => onNavigate("profile")} aria-label="Your profile">{getInitials(student.name)}</button>
      </div>
    </header>
  );
}

function Dashboard({ setPage, setDepartment, openExperiment, completed, reports, student, labActivityLog }) {
  const continueExperiment = findExperiment("projectile-motion");
  const recent = reports.slice(0, 3);
  const activity = Array.from({ length: 7 }, (_, index) => {
    const day = new Date();
    day.setHours(0, 0, 0, 0);
    day.setDate(day.getDate() - (6 - index));
    const key = `${day.getFullYear()}-${day.getMonth()}-${day.getDate()}`;
    const sessions = reports.filter((report) => {
      const date = report.savedAt ? new Date(report.savedAt) : new Date(report.date);
      return !Number.isNaN(date.getTime()) && `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}` === key;
    }).length;
    return { day: new Intl.DateTimeFormat("en-US", { weekday: "narrow" }).format(day), sessions };
  });
  const activityTotal = activity.reduce((sum, item) => sum + item.sessions, 0);
  const activityMax = Math.max(1, ...activity.map((item) => item.sessions));
  const labCount = (key, predicate = () => true) => labActivityLog.filter((item) => item.key === key && predicate(item)).length;
  const examRuns = labActivityLog.filter((item) => item.key === "examsCompleted");
  const examAverage = examRuns.length
    ? Math.round(examRuns.reduce((sum, item) => sum + (Number(item.total) || 0), 0) / examRuns.length)
    : 0;
  return (
    <motion.div className="page-content" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.28 }}>
      <div className="welcome-row">
        <div><div className="eyebrow"><span className="live-dot" /> {new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric" }).format(new Date()).toUpperCase()}</div><h1>Welcome, {student.name.split(" ")[0]} <span className="wave-emoji">✳</span></h1><p>Your lab is ready. Pick up where curiosity left off.</p></div>
        <button className="button button-secondary" onClick={() => setPage("explore")}><Search size={15} /> Explore experiments</button>
      </div>

      <div className="stats-row">
        <div className="stat-card"><div className="stat-icon cyan"><FlaskConical size={17} /></div><div><small>AVAILABLE EXPERIMENTS</small><strong>35</strong><span>Across 5 departments</span></div><span className="stat-aside">+4 <ArrowDownRight size={13} /></span></div>
        <div className="stat-card"><div className="stat-icon amber"><Check size={17} /></div><div><small>COMPLETED</small><strong>{String(completed.length).padStart(2, "0")}<em> / 35</em></strong><span>Keep building momentum</span></div><span className="stat-aside neutral">This month</span></div>
        <div className="stat-card"><div className="stat-icon violet"><TrendingUp size={17} /></div><div><small>LEARNING PROGRESS</small><strong>{Math.min(100, Math.round((completed.length / 35) * 100))}<em>%</em></strong><span>Across all departments</span></div><div className="ring-progress" style={{ "--progress": `${Math.min(100, (completed.length / 35) * 100)}%` }}><span>{completed.length}</span></div></div>
      </div>

      <section className="interactive-lab-teaser">
        <div className="interactive-lab-teaser-copy"><span className="eyebrow">BUILD · TROUBLESHOOT · COMPARE</span><h2>Your practical workbench</h2><p>Use supported simulation templates, investigate fixed scenarios, and keep your learning activity on this device.</p><button className="button button-play" onClick={() => setPage("interactive-labs")}><Workflow size={15} /> Open Interactive Labs <ArrowRight size={14} /></button></div>
        <div className="interactive-lab-teaser-stats">
          <div><strong>{labCount("setupsRun")}</strong><span>model runs</span></div>
          <div><strong>{labCount("mistakesSolved", (item) => item.correct)}</strong><span>mistakes corrected</span></div>
          <div><strong>{examAverage}<small>{examRuns.length ? " / 100" : ""}</small></strong><span>exam average</span></div>
        </div>
      </section>

      <div className="dashboard-grid">
        <section className="main-column">
          <div className="section-heading"><div><span className="eyebrow">PICK UP WHERE YOU LEFT OFF</span><h2>Continue exploring</h2></div><button className="text-button" onClick={() => setPage("my-experiments")}>View activity <ArrowRight size={14} /></button></div>
          <button className="continue-card" onClick={() => openExperiment(continueExperiment.id)}>
            <div className="continue-copy"><div className="continue-tags"><span className="tag tag-cyan">PHYSICS</span><span className="tiny-dot" /> <span>12 min</span><span className="tiny-dot" /><span>Intermediate</span></div><h3>Projectile<br />motion</h3><p>Trace a parabolic path. See how angle, speed, and gravity work together.</p><div className="continue-bottom"><span className="progress-label"><span className="mini-progress large"><i style={{ width: completed.includes(continueExperiment.id) ? "100%" : "0%" }} /></span> {completed.includes(continueExperiment.id) ? "Completed" : "Ready to start"}</span><span className="round-arrow"><ArrowRight size={17} /></span></div></div>
            <div className="trajectory-art" aria-hidden="true"><div className="art-grid" /><svg viewBox="0 0 430 240"><path className="trajectory-path" d="M32 212 C110 199 134 70 234 55 C302 45 326 105 394 212" /><path className="trajectory-path faint-path" d="M32 212 C95 161 168 120 394 212" /><circle cx="234" cy="55" r="5" className="trajectory-node" /><circle cx="32" cy="212" r="4" className="trajectory-start" /><circle cx="394" cy="212" r="4" className="trajectory-end" /><text x="243" y="48">apex</text><text x="28" y="232">launch</text><text x="365" y="232">range</text></svg><span className="art-orbit orbit-one" /><span className="art-orbit orbit-two" /></div>
          </button>

          <div className="section-heading department-heading"><div><span className="eyebrow">FIND YOUR NEXT QUESTION</span><h2>Laboratory departments</h2></div><button className="text-button" onClick={() => setDepartment("all")}>All labs <ArrowRight size={14} /></button></div>
          <div className="department-grid">
            {departments.map((dept, index) => {
              const Icon = iconMap[dept.icon];
              return <button className={`department-card department-${dept.id}`} key={dept.id} onClick={() => setDepartment(dept.id)} style={{ "--department-color": dept.color, "--delay": `${index * 55}ms` }}><div className="department-top"><span className="department-icon"><Icon size={18} /></span><span className="department-count">{dept.count} EXPERIMENTS</span></div><strong>{dept.name}</strong><small>{dept.blurb}</small><span className="department-arrow"><ArrowRight size={15} /></span></button>;
            })}
          </div>
        </section>

        <aside className="right-column">
          <div className="panel weekly-panel">
            <div className="panel-title"><div><span className="eyebrow">YOUR RHYTHM</span><h3>Weekly activity</h3></div><button className="icon-button tiny-more" onClick={() => setPage("my-experiments")} aria-label="Open your experiment activity"><MoreHorizontal size={17} /></button></div>
            <div className="activity-chart"><div className="activity-ylabels"><span>{activityMax}</span><span>{Math.ceil(activityMax / 2)}</span><span>0</span></div><div className="activity-graph"><div className="chart-lines"><i /><i /><i /></div><div className="activity-bars">{activity.map(({ sessions, day }, i) => <div className="activity-day" key={`${day}-${i}`} title={`${sessions} saved sessions`}><span style={{ height: `${sessions ? Math.max(5, sessions / activityMax * 60) : 2}px` }} className={i === 6 ? "today-bar" : ""} /><small>{day}</small></div>)}</div></div></div>
            <div className="activity-footer"><span><i className="legend-dot" /> Saved sessions</span><strong>{activityTotal} sessions <small>this week</small></strong></div>
          </div>
          <div className="assistant-card"><div className="assistant-spark"><Sparkles size={18} /></div><span className="eyebrow">YOUR AI LAB GUIDE</span><h3>Curiosity is a<br />good place to start.</h3><p>Ask a question, unpack a formula, or get a hint for your next step.</p><button className="button button-guide" onClick={() => setPage("assistant")}>Open lab assistant <ArrowRight size={15} /></button><div className="guide-decoration"><span /><span /><span /></div></div>
          <div className="panel recent-panel"><div className="panel-title"><div><span className="eyebrow">YOUR WORK</span><h3>Recent reports</h3></div><button className="text-button compact" onClick={() => setPage("reports")}>All <ArrowRight size={13} /></button></div>{recent.length ? recent.map((report) => <button className="recent-report" key={report.id} onClick={() => setPage("reports")}><span className="report-icon"><Table2 size={15} /></span><span><strong>{report.title}</strong><small>{report.date}</small></span><ChevronRight size={15} /></button>) : <div className="empty-reports"><span className="empty-icon"><FileIcon /></span><strong>No reports yet</strong><small>Finish a session to save your first report.</small></div>}</div>
        </aside>
      </div>
    </motion.div>
  );
}

function FileIcon() { return <Download size={16} />; }

function ExperimentCard({ experiment, completed, onClick }) {
  const dept = departments.find((item) => item.id === experiment.department);
  const Icon = iconMap[dept?.icon] ?? Atom;
  return <button className="experiment-card" onClick={() => onClick(experiment.id)} style={{ "--department-color": dept?.color ?? "#55d6c2" }}><div className="experiment-card-top"><span className="experiment-card-icon"><Icon size={18} /></span>{completed && <span className="completed-mark"><Check size={13} /></span>}<span className="card-duration"><Clock3 size={12} />{experiment.duration}</span></div><span className="experiment-department">{dept?.name}</span><strong>{experiment.title}</strong><p>{experiment.description}</p><div className="experiment-card-footer"><span>{experiment.level}</span><ArrowRight size={15} /></div></button>;
}

function ExplorePage({ openExperiment, completed, department, setDepartment }) {
  const [query, setQuery] = useState("");
  const filtered = experimentsList.filter((item) => (department === "all" || item.department === department) && `${item.title} ${item.description}`.toLowerCase().includes(query.toLowerCase()));
  return <motion.div className="page-content" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}><div className="page-intro"><div><span className="eyebrow">35 WAYS TO LEARN BY DOING</span><h1>Explore laboratories</h1><p>Choose a question. Change a variable. See what happens.</p></div><div className="catalog-search"><Search size={16} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Find an experiment" /></div></div><div className="filter-row"><button onClick={() => setDepartment("all")} className={`filter-chip ${department === "all" ? "selected" : ""}`}>All experiments <span>35</span></button>{departments.map((item) => <button key={item.id} onClick={() => setDepartment(item.id)} className={`filter-chip ${department === item.id ? "selected" : ""}`}><i style={{ background: item.color }} />{item.name}<span>{item.count}</span></button>)}</div><div className="experiment-grid">{filtered.map((item) => <ExperimentCard key={item.id} experiment={item} completed={completed.includes(item.id)} onClick={openExperiment} />)}{filtered.length === 0 && <div className="no-results">No experiments match that search. Try a different term.</div>}</div></motion.div>;
}

function ControlSlider({ label, value, min, max, step, unit, onChange, format }) {
  return <label className="control-slider"><span className="control-label">{label}<strong>{format ? format(value) : `${value}${unit ?? ""}`}</strong></span><input type="range" min={min} max={max} step={step} value={value} onChange={(event) => onChange(Number(event.target.value))} /><span className="slider-scale"><small>{min}{unit ?? ""}</small><small>{max}{unit ?? ""}</small></span></label>;
}

function SimulatorVisual({ experiment, params, model, elapsed, running, onSpeed }) {
  const type = experiment.type;
  const progress = model.flightTime ? Math.min(1, elapsed / model.flightTime) : (elapsed % 6) / 6;
  if (experiment.id === "projectile-motion") {
    const maxX = Math.max(...model.points.map((p) => p.x), 1);
    const maxY = Math.max(...model.points.map((p) => p.y), 1);
    const cx = progress * 400;
    const cy = 215 - ((Math.max(0, params.height + params.velocity * Math.sin((params.angle * Math.PI) / 180) * (progress * model.flightTime) - 0.5 * params.gravity * (progress * model.flightTime) ** 2) / maxY) * 170);
    return <div className="sim-visual projectile-visual"><div className="visual-topline"><span><i className="status-dot" /> LIVE SIMULATION</span><span>MODEL: IDEAL · NO AIR RESISTANCE</span></div><svg className="projectile-svg" viewBox="0 0 460 260" role="img" aria-label="Animated projectile trajectory"><defs><pattern id="grid" width="42" height="34" patternUnits="userSpaceOnUse"><path d="M42 0H0V34" fill="none" stroke="rgba(166,196,196,.08)" strokeWidth="1" /></pattern><linearGradient id="pathGradient" x1="0" x2="1"><stop stopColor="#55d6c2" stopOpacity=".28" /><stop offset="1" stopColor="#55d6c2" /></linearGradient></defs><rect width="460" height="260" fill="url(#grid)" /><path d="M30 224H442" stroke="#63777d" strokeWidth="1" /><path d="M30 224V25" stroke="#63777d" strokeWidth="1" /><text x="394" y="246" className="axis-label">range (m)</text><text x="11" y="30" className="axis-label" transform="rotate(-90 11 30)">height (m)</text><path d={model.points.map((point, i) => `${i ? "L" : "M"} ${30 + (point.x / maxX) * 400} ${224 - (point.y / maxY) * 170}`).join(" ")} fill="none" stroke="url(#pathGradient)" strokeWidth="2.5" strokeDasharray={running ? "5 0" : "5 4"} /><circle cx={30 + (cx / 400) * (maxX / maxX) * 400} cy={Math.max(35, cy)} r="7" fill="#f1bc7c" stroke="#fff0d7" strokeWidth="2"><animate attributeName="r" values="6;7;6" dur="1.2s" repeatCount="indefinite" /></circle><circle cx="30" cy="224" r="3" fill="#55d6c2" /><text x="40" y="215" className="axis-label">launch</text></svg><div className="visual-legend"><span><i className="legend-line" /> trajectory</span><span><i className="legend-ball" /> object</span><span className="visual-speed">t = {(progress * (model.flightTime ?? 0)).toFixed(2)} s</span></div></div>;
  }
  if (experiment.id.includes("pendulum") || experiment.id === "spring-mass") {
    const angle = (params.angle * Math.PI) / 180 * Math.cos((2 * Math.PI * elapsed) / (model.period || 1));
    const x = 210 + Math.sin(angle) * 125;
    const y = 38 + Math.cos(angle) * 148;
    return <div className="sim-visual"><div className="visual-topline"><span><i className="status-dot" /> IDEALIZED MODEL</span><span>SMALL-ANGLE APPROXIMATION</span></div><svg className="mechanism-svg" viewBox="0 0 420 260"><path d="M158 40H262" stroke="#53656b" strokeWidth="5" strokeLinecap="round" /><circle cx="210" cy="40" r="6" fill="#79cdbb" /><line x1="210" y1="40" x2={x} y2={y} stroke="#93a3a4" strokeWidth="2" /><circle cx={x} cy={y} r="17" fill="#dda96f" stroke="#f5d4a7" strokeWidth="2" /><path d="M210 88A48 48 0 0 1 244 102" fill="none" stroke="#55d6c2" strokeDasharray="3 4" /><text x="265" y="111" className="axis-label">θ = {params.angle}°</text><path d="M110 220H310" stroke="#44565c" strokeWidth="1" strokeDasharray="4 5" /></svg><div className="visual-legend"><span><i className="legend-ball" /> bob mass</span><span>Length {params.length.toFixed(2)} m</span><span className="visual-speed">ω = {(2 * Math.PI / (model.period || 1)).toFixed(2)} rad/s</span></div></div>;
  }
  if (type === "circuit" || experiment.id === "rc-circuit") {
    const current = params.voltage / params.resistance;
    return <div className="sim-visual circuit-visual"><div className="visual-topline"><span><i className={`status-dot ${running ? "" : "paused-dot"}`} /> {running ? "CIRCUIT ENERGIZED" : "CIRCUIT READY"}</span><span>IDEAL COMPONENTS</span></div><svg className="circuit-svg" viewBox="0 0 460 235"><path className={`wire-path ${running ? "wire-active" : ""}`} d="M105 62H350V174H105V62M105 62V92M105 144V174" /><path d="M91 102H119M96 112H114M91 124H119M96 134H114" stroke="#d9ad77" strokeWidth="3" /><text x="61" y="120" className="circuit-label">{params.voltage} V</text><path d="M214 62l10-12 12 24 12-24 12 24 12-24 12 24 12-12" fill="none" stroke="#79cdbb" strokeWidth="3" /><text x="224" y="39" className="circuit-label">{params.resistance} Ω</text><circle cx="350" cy="118" r="28" fill="#16272d" stroke="#556970" strokeWidth="2" /><text x="350" y="124" textAnchor="middle" className="circuit-meter">A</text><text x="330" y="164" className="circuit-label">{(current * 1000).toFixed(2)} mA</text>{running && <circle r="4" fill="#55d6c2"><animateMotion dur="2.4s" repeatCount="indefinite" path="M105 62H350V174H105V62" /></circle>}<text x="184" y="214" className="axis-label">CLOSED SERIES CIRCUIT</text></svg><div className="visual-legend"><span><i className="legend-line" /> current direction</span><span>Current = V / R</span><span className="visual-speed">P = {(params.voltage * current * 1000).toFixed(2)} mW</span></div></div>;
  }
  if (experiment.department === "mechanical") {
    return <div className="sim-visual three-visual"><div className="visual-topline"><span><i className={`status-dot ${running ? "" : "paused-dot"}`} /> {running ? "MECHANISM RUNNING" : "MODEL READY"}</span><span>3D INTERACTIVE MODEL</span></div><Suspense fallback={<div className="three-loading">Loading 3D model…</div>}><ThreeScene running={running} speed={params.speed ?? 1.4} /></Suspense><div className="visual-legend"><span><i className="legend-ball" /> gear A</span><span><i className="legend-line" /> gear B · opposite direction</span><label className="speed-inline">Speed <input type="range" min="0.2" max="4" step="0.1" value={params.speed ?? 1.4} onChange={(e) => onSpeed(Number(e.target.value))} /></label></div></div>;
  }
  if (type === "sorting") {
    const frameIndex = Math.min(model.frames.length - 1, Math.floor(progress * (model.frames.length - 1)));
    const frame = model.frames[frameIndex];
    const maxValue = Math.max(...frame.values);
    return <div className="sim-visual sorting-visual"><div className="visual-topline"><span><i className={`status-dot ${running ? "" : "paused-dot"}`} /> {running ? "EXECUTING" : frameIndex === model.frames.length - 1 ? "SORTED" : "READY TO RUN"}</span><span>BUBBLE SORT · {frame.comparisons} COMPARISONS</span></div><div className="sort-bars">{frame.values.map((value, i) => <div key={i} className={`sort-bar ${frame.active.includes(i) ? "bar-active" : ""}`} style={{ height: `${Math.max(14, value / maxValue * 125)}px` }}><span>{value}</span></div>)}</div><div className="sort-axis"><span>INDEX 0</span><span>ARRAY · {frame.values.length} ELEMENTS</span><span>INDEX {frame.values.length - 1}</span></div></div>;
  }
  if (experiment.department === "chemistry") {
    const ph = model.points[15]?.ph ?? 7;
    return <div className="sim-visual chemistry-visual"><div className="visual-topline"><span><i className="status-dot" /> CONCEPTUAL MODEL</span><span>VIRTUAL EQUIPMENT · NOT FOR LAB PROCEDURE</span></div><div className="chem-bench"><div className="ph-meter"><small>MODEL pH</small><strong>{ph.toFixed(2)}</strong><div className="ph-scale"><i style={{ left: `${(ph / 14) * 100}%` }} /></div><div className="ph-labels"><span>acidic</span><span>neutral</span><span>basic</span></div></div><div className="beaker"><div className="beaker-liquid" style={{ height: `${30 + ph * 3}%`, background: `hsl(${Math.max(0, Math.min(270, 350 - ph * 18))} 64% 55% / .78)` }} /><span className="beaker-mark mark-one">100 ml</span><span className="beaker-mark mark-two">50 ml</span><span className="beaker-rim" /></div><div className="chem-copy"><span>SIMULATED SAMPLE</span><strong>{experiment.id === "titration" ? "Indicator response" : experiment.title}</strong><small>Model quantities only. No physical substances are used.</small></div></div><div className="visual-legend"><span><i className="legend-ball" /> modeled value</span><span>pH is logarithmic</span><span className="visual-speed">Safety-first simulation</span></div></div>;
  }
  return <div className="sim-visual"><div className="visual-topline"><span><i className={`status-dot ${running ? "" : "paused-dot"}`} /> {running ? "MODEL RUNNING" : "MODEL READY"}</span><span>EDUCATIONAL SIMULATION</span></div><div className="wave-display"><svg viewBox="0 0 460 210"><path d="M24 105H440M40 24V187" stroke="#52646a" strokeWidth="1" /><path d={model.points.map((point, i) => `${i ? "L" : "M"} ${40 + (i / 40) * 390} ${105 - (point.displacement ?? 0) * 50}`).join(" ")} fill="none" stroke="#55d6c2" strokeWidth="2.5" /><circle cx={40 + progress * 390} cy="105" r="6" fill="#f1bc7c"><animate attributeName="r" values="5;7;5" dur="1s" repeatCount="indefinite" /></circle></svg></div><div className="visual-legend"><span><i className="legend-line" /> modeled output</span><span>Parameters are adjustable</span></div></div>;
}

function ExperimentWorkspace({ experiment, onBack, markComplete, onAskAssistant, onSaveReport, completionRun, completed, onGenerateNotebook }) {
  const [params, setParams] = useState(() => initialParams(experiment));
  const [running, setRunning] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [apiState, setApiState] = useState("Local model");
  const [serverResult, setServerResult] = useState(null);
  const model = modelFor(experiment, params);
  const details = getDetails(experiment);
  const isProjectile = experiment.id === "projectile-motion";
  const isPendulum = experiment.id.includes("pendulum") || experiment.id === "spring-mass";
  const isCircuit = experiment.type === "circuit" || experiment.id === "rc-circuit";
  const isSorting = experiment.type === "sorting";
  const update = (key, value) => setParams((old) => ({ ...old, [key]: value }));

  useEffect(() => { setParams(initialParams(experiment)); setElapsed(0); setRunning(false); setServerResult(null); setApiState("Local model"); }, [experiment.id]);
  useEffect(() => {
    localStorage.setItem("fieldwork-active-context", JSON.stringify({
      experimentId: experiment.id,
      parameters: params,
      measurements: modelFor(experiment, params).metrics,
    }));
  }, [experiment.id, params]);
  useEffect(() => {
    if (!running) return undefined;
    const timer = window.setInterval(() => {
      setElapsed((time) => {
        const end = model.flightTime ?? 6;
        if (time + 0.05 >= end) {
          setRunning(false);
          return end;
        }
        return time + 0.05;
      });
    }, 50);
    return () => window.clearInterval(timer);
  }, [running, model.flightTime]);
  useEffect(() => {
    let alive = true;
    const controller = new AbortController();
    setServerResult(null);
    setApiState("Local model");
    const timer = window.setTimeout(async () => {
      let endpoint;
      let payload;
      if (isProjectile) {
        endpoint = "/api/simulations/projectile";
        payload = params;
      } else if (experiment.id === "ohms-law") {
        endpoint = "/api/simulations/ohms-law";
        payload = params;
      } else if (experiment.id === "rc-circuit") {
        endpoint = "/api/simulations/rc-circuit";
        payload = params;
      }
      if (!endpoint) return;
      try {
        const response = await fetch(endpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload), signal: controller.signal });
        if (!response.ok) throw new Error("API unavailable");
        const result = await response.json();
        if (alive) { setServerResult(result); setApiState("API verified"); }
      } catch {
        if (alive) { setServerResult(null); setApiState("Local model"); }
      }
    }, 250);
    return () => { alive = false; controller.abort(); window.clearTimeout(timer); };
  }, [experiment.id, isProjectile, params]);

  const sortFrameIndex = isSorting
    ? Math.min(model.frames.length - 1, Math.floor(Math.min(1, elapsed / model.flightTime) * (model.frames.length - 1)))
    : 0;
  const sortFrame = isSorting ? model.frames[sortFrameIndex] : null;
  const activeMetrics = model.metrics.map(([label, value]) => {
    if (isSorting && sortFrame) {
      if (label === "Comparisons") return [label, `${sortFrame.comparisons}`];
      if (label === "Swaps") return [label, `${sortFrame.swaps}`];
      if (label === "State") return [label, sortFrameIndex === model.frames.length - 1 ? "Sorted" : running ? "Running" : sortFrameIndex > 0 ? "Paused" : "Ready"];
    }
    if (serverResult && isProjectile) {
      const map = { Range: `${serverResult.range.toFixed(2)} m`, "Peak height": `${serverResult.max_height.toFixed(2)} m`, "Flight time": `${serverResult.flight_time.toFixed(2)} s`, "Horizontal velocity": `${serverResult.horizontal_velocity.toFixed(2)} m/s` };
      if (map[label]) return [label, map[label]];
    }
    if (serverResult && experiment.id === "ohms-law") {
      const map = { Current: `${(serverResult.current * 1000).toFixed(2)} mA`, Power: `${(serverResult.power * 1000).toFixed(2)} mW` };
      if (map[label]) return [label, map[label]];
    }
    return [label, value];
  });

  const start = () => {
    if (model.flightTime && elapsed >= model.flightTime) setElapsed(0);
    setRunning(true);
  };
  const stepOnce = () => {
    setRunning(false);
    setElapsed((time) => Math.min(model.flightTime, time + model.flightTime / Math.max(1, model.frames.length - 1)));
  };
  const saveCsv = () => {
    const headers = Object.keys(model.points[0] ?? {});
    const csv = [headers.join(","), ...model.points.map((row) => headers.map((key) => row[key]).join(","))].join("\n");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    link.download = `${experiment.id}-observations.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  };
  const makeReport = () => ({
    title: experiment.title,
    experimentId: experiment.id,
    department: experiment.department,
    objective: details.objective,
    metrics: activeMetrics,
    parameters: params,
    date: new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
    completedAt: new Date().toISOString(),
    theory: details.theory,
    formula: details.formula,
    observations: model.points,
    modelSource: apiState === "API verified" ? "Backend-verified simulation calculation" : "Local simulation model",
    graphYKey: experiment.id === "projectile-motion" ? "y"
      : experiment.id === "ohms-law" || experiment.id === "ohms-law-physics" ? "current"
        : experiment.id === "rc-circuit" ? "voltage"
          : experiment.department === "chemistry" ? "ph"
            : experiment.type === "sorting" ? "value" : "displacement",
  });
  const complete = () => {
    setRunning(false);
    const report = makeReport();
    markComplete(experiment.id, report);
    onSaveReport(report);
  };

  return <motion.div className="page-content workspace-page" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} key={experiment.id}>
    <button className="back-link" onClick={onBack}><ArrowRight size={14} /> All experiments</button>
    <div className="workspace-heading"><div><div className="workspace-tags"><span className={`tag tag-${experiment.department}`}>{experiment.department.replace("-", " ").toUpperCase()}</span><span className="tiny-dot" />{experiment.level}<span className="tiny-dot" />{experiment.duration}</div><h1>{experiment.title}</h1><p>{experiment.description}</p></div><button className="button button-secondary save-button" onClick={() => onSaveReport(makeReport())}><Download size={15} /> Save report</button></div>
    {experiment.department === "chemistry" && <div className="safety-note"><ShieldCheck size={16} /><span><strong>Virtual-only chemistry model.</strong> For learning and visualization; not instructions for handling chemicals or a substitute for supervised lab work.</span></div>}
    <div className="workspace-grid">
      <aside className="workspace-left">
        <div className="panel theory-panel"><div className="panel-kicker"><BookOpen size={15} /> EXPERIMENT BRIEF</div><h3>Objective</h3><p>{details.objective}</p><div className="brief-rule" /><h3>Scientific theory</h3><p>{details.theory}</p><div className="formula-block"><small>MODEL / FORMULA</small><strong>{details.formula}</strong></div><h3>Procedure</h3><ol className="instructions">{details.instructions.map((item, i) => <li key={i}><span>{String(i + 1).padStart(2, "0")}</span>{item}</li>)}</ol></div>
      </aside>
      <main className="workspace-center">
        <div className="panel simulation-panel"><div className="simulation-header"><div><span className="eyebrow">INTERACTIVE MODEL</span><h2>Simulation</h2></div><span className={`api-pill ${apiState === "API verified" ? "api-connected" : ""}`}><i />{apiState}</span></div>
          <SimulatorVisual experiment={experiment} params={params} model={model} elapsed={elapsed} running={running} onSpeed={(value) => update("speed", value)} />
          <div className="simulation-toolbar"><div className="transport-controls"><button className="button button-play" onClick={start} disabled={running}><Play size={14} fill="currentColor" /> {running ? "Running" : elapsed > 0 ? "Resume" : "Start run"}</button>{isSorting && <button className="button button-stop" onClick={stepOnce}><ChevronRight size={13} /> Step</button>}<button className="button button-stop" onClick={() => setRunning(false)} disabled={!running}><Square size={12} fill="currentColor" /> Pause</button><button className="button button-reset" onClick={() => { setRunning(false); setElapsed(0); }}><RotateCcw size={14} /> Reset</button></div><span className="run-clock"><i className={running ? "clock-live" : ""} />{running ? "RUNNING" : "READY"}</span></div>
          <div className="control-area"><div className="control-area-title"><span><Gauge size={15} /> MODEL PARAMETERS</span><button onClick={() => { setRunning(false); setParams(initialParams(experiment)); setElapsed(0); }}>Reset values <RotateCcw size={12} /></button></div><div className="control-grid">
            {isProjectile && <><ControlSlider label="Initial velocity" value={params.velocity} min={5} max={45} step={1} unit=" m/s" onChange={(v) => update("velocity", v)} /><ControlSlider label="Launch angle" value={params.angle} min={10} max={80} step={1} unit="°" onChange={(v) => update("angle", v)} /><ControlSlider label="Gravity" value={params.gravity} min={1.6} max={20} step={0.01} unit=" m/s²" format={(v) => `${v.toFixed(2)} m/s²`} onChange={(v) => update("gravity", v)} /><ControlSlider label="Initial height" value={params.height} min={0} max={30} step={0.5} unit=" m" onChange={(v) => update("height", v)} /></>}
            {isPendulum && <><ControlSlider label="Pendulum length" value={params.length} min={0.3} max={3} step={0.05} unit=" m" format={(v) => `${v.toFixed(2)} m`} onChange={(v) => update("length", v)} /><ControlSlider label="Release angle" value={params.angle} min={5} max={45} step={1} unit="°" onChange={(v) => update("angle", v)} /></>}
            {(isCircuit || experiment.id === "rc-circuit") && <><ControlSlider label="Source voltage" value={params.voltage} min={1} max={24} step={0.5} unit=" V" onChange={(v) => update("voltage", v)} /><ControlSlider label="Resistance" value={params.resistance} min={100} max={10000} step={100} unit=" Ω" format={(v) => `${v.toLocaleString()} Ω`} onChange={(v) => update("resistance", v)} />{experiment.id === "rc-circuit" && <ControlSlider label="Capacitance" value={params.capacitance} min={0.0001} max={0.005} step={0.0001} format={(v) => `${(v * 1000).toFixed(1)} mF`} onChange={(v) => update("capacitance", v)} />}</>}
            {isSorting && <><ControlSlider label="Sequence size" value={params.size} min={5} max={24} step={1} unit=" items" onChange={(v) => update("size", v)} /><ControlSlider label="Playback speed" value={params.speed} min={0.5} max={4} step={0.1} unit="×" onChange={(v) => update("speed", v)} /></>}
            {!isProjectile && !isPendulum && !isCircuit && !isSorting && <><ControlSlider label="Model speed" value={params.speed} min={0.2} max={4} step={0.1} unit="×" onChange={(v) => update("speed", v)} /><ControlSlider label="Amplitude / level" value={params.amplitude} min={0.2} max={2.5} step={0.1} onChange={(v) => update("amplitude", v)} /></>}
          </div></div>
        </div>
        <div className="panel graph-panel"><div className="panel-title"><div><span className="eyebrow">MODEL OUTPUT</span><h3>{isProjectile ? "Position over time" : isCircuit ? experiment.id === "rc-circuit" ? "Capacitor voltage over time" : "Current vs. voltage" : isPendulum ? "Displacement over time" : experiment.department === "chemistry" ? "Modeled pH response" : "Simulation observations"}</h3></div><button className="export-button" onClick={saveCsv}><Download size={13} /> CSV</button></div><Suspense fallback={<div className="graph-wrap graph-loading">Preparing chart…</div>}><div className="graph-wrap"><ExperimentChart data={model.points} experiment={experiment} /></div></Suspense><div className="graph-footnote"><span><i className="legend-line" /> Calculated from current parameters</span><span>41 data points <span className="tiny-dot" /> SI units</span></div></div>
      </main>
      <aside className="workspace-right">
        <div className="panel measurements-panel"><div className="panel-title"><div><span className="eyebrow">LIVE READINGS</span><h3>Measurements</h3></div><Activity size={16} className="measurement-icon" /></div><div className="measurement-list">{activeMetrics.map(([label, value], i) => <div className={`measurement-row ${i === 0 ? "measurement-primary" : ""}`} key={label}><span>{label}</span><strong>{value}</strong></div>)}</div><div className="verified-note"><ShieldCheck size={13} /><span>Computed from the current model<br />{apiState === "API verified" ? "Backend calculation verified" : "Local model · API fallback active"}</span></div></div>
        <div className="panel insight-panel"><div className="panel-kicker"><Lightbulb size={15} /> LAB GUIDE</div><h3>Think it through</h3><p>{isProjectile ? "What happens to flight time when you increase the launch angle but keep speed constant?" : isCircuit ? "If you double resistance while holding voltage constant, what do you predict will happen to current?" : "Change one parameter at a time. Can you predict the direction of change before you run the model?"}</p><button className="text-button" onClick={() => onAskAssistant(experiment)}>Ask for a hint <ArrowRight size={14} /></button></div>
        <div className="panel results-panel"><div className="panel-title"><div><span className="eyebrow">SESSION</span><h3>Record results</h3></div><Award size={17} className="result-award" /></div><p>Save this run to your experiment journal and mark the session complete.</p><button className="button button-complete" onClick={complete}><Check size={15} /> Complete experiment</button><button className="button button-report" onClick={() => onSaveReport(makeReport())}><Download size={14} /> Save report</button>{completionRun ? <button className="button button-notebook-generate" onClick={() => onGenerateNotebook(completionRun)}><BookMarked size={15} /> Generate Practical Notebook</button> : completed ? <div className="notebook-run-required">This experiment is marked complete, but no saved run data is available. Complete it again to generate a data-backed practical.</div> : null}</div>
      </aside>
    </div>
    <div className="panel observation-panel"><div className="panel-title"><div><span className="eyebrow">SESSION NOTEBOOK</span><h3>Observation table</h3></div><button className="export-button" onClick={saveCsv}><Download size={13} /> Export data</button></div><div className="table-wrap"><table><thead><tr>{Object.keys(model.points[0] ?? {}).map((header) => <th key={header}>{header === "t" ? "Time / index" : header === "x" ? "Horizontal position (m)" : header === "y" ? "Vertical position (m)" : header === "vx" ? "Vₓ (m/s)" : header === "vy" ? "Vᵧ (m/s)" : header === "displacement" ? "Displacement" : header === "acceleration" ? "Acceleration" : header === "voltage" ? "Voltage (V)" : header === "current" ? "Current (A)" : header === "ph" ? "pH" : header}</th>)}</tr></thead><tbody>{model.points.slice(0, 8).map((row, i) => <tr key={i}>{Object.values(row).map((value, j) => <td key={j}>{typeof value === "number" ? value.toFixed(3) : value}</td>)}</tr>)}</tbody></table></div><div className="conclusion-row"><div><span className="eyebrow">MODEL CONCLUSION</span><p>{isProjectile ? `At ${params.velocity} m/s and ${params.angle}°, the ideal model predicts a range of ${model.metrics[0][1]} and a peak height of ${model.metrics[1][1]}.` : isCircuit ? `With ${params.voltage} V across ${params.resistance.toLocaleString()} Ω, the ideal model predicts a current of ${model.metrics[0][1]}.` : `${details.objective} The displayed values are calculated from the current model parameters.`}</p></div><span className="conclusion-badge"><Check size={13} /> Model calculated</span></div></div>
  </motion.div>;
}

function AssistantPage({ experiment, onExperimentChange }) {
  const [assistantStatus, setAssistantStatus] = useState("checking");
  const [messages, setMessages] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(`fieldwork-chat-${experiment.id}`) ?? "null");
      if (Array.isArray(saved)) return saved;
    } catch { /* Start a clean conversation if local history is invalid. */ }
    return [{ role: "assistant", text: CHAT_GREETING }];
  });
  const [question, setQuestion] = useState("");
  const [busy, setBusy] = useState(false);
  const details = getDetails(experiment);
  useEffect(() => {
    let active = true;
    fetch("/api/assistant/status")
      .then((response) => response.json())
      .then((status) => { if (active) setAssistantStatus(status.configured ? "ready" : "setup"); })
      .catch(() => { if (active) setAssistantStatus("offline"); });
    return () => { active = false; };
  }, []);
  useEffect(() => {
    localStorage.setItem(`fieldwork-chat-${experiment.id}`, JSON.stringify(messages));
  }, [experiment.id, messages]);
  const submit = async (text = question) => {
    if (!text.trim() || busy) return;
    setMessages((old) => [...old, { role: "user", text: text.trim() }]);
    setQuestion("");
    setBusy(true);
    const readContext = (key) => {
      try {
        const value = JSON.parse(localStorage.getItem(key) ?? "null");
        return value && typeof value === "object" ? value : null;
      } catch {
        return null;
      }
    };
    const context = readContext("fieldwork-active-context");
    const interactiveContext = readContext("fieldwork-interactive-context");
    const measurements = context?.experimentId === experiment.id && Array.isArray(context.measurements)
      ? Object.fromEntries(context.measurements)
      : {};
    const interactiveMeasurements = Array.isArray(interactiveContext?.readings)
      ? Object.fromEntries(interactiveContext.readings)
      : {};
    try {
      const response = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: text.trim(),
          experiment: interactiveContext?.experiment ?? experiment.title,
          department: interactiveContext?.branch ?? experiment.department ?? "",
          description: experiment.description ?? "",
          objective: details.objective ?? "",
          parameters: { ...(context?.experimentId === experiment.id ? context.parameters ?? {} : {}), ...(interactiveContext?.parameters ?? {}) },
          measurements: { ...measurements, ...interactiveMeasurements },
          learning_context: (() => {
            try {
              const advanced = JSON.parse(localStorage.getItem("fieldwork-advanced-context") ?? "null");
              const contexts = [advanced?.experimentId === experiment.id ? advanced : null, interactiveContext].filter(Boolean);
              return contexts.length ? JSON.stringify(contexts) : "";
            } catch { return ""; }
          })(),
          history: messages.slice(-12).map(({ role, text: content }) => ({ role, content })),
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail ?? "The AI assistant request failed.");
      setAssistantStatus("ready");
      setMessages((old) => [...old, { role: "assistant", text: data.answer, sources: data.sources ?? [] }]);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "The AI assistant is unavailable.";
      if (errorMessage.includes("Failed to fetch")) setAssistantStatus("offline");
      setMessages((old) => [...old, { role: "assistant", text: errorMessage, error: true }]);
    } finally { setBusy(false); }
  };
  const copy = async (text) => { try { await navigator.clipboard.writeText(text); } catch { /* Clipboard may be unavailable in an insecure context. */ } };
  const statusLabel = assistantStatus === "ready" ? "AI READY" : assistantStatus === "setup" ? "SETUP REQUIRED" : assistantStatus === "offline" ? "API OFFLINE" : "CONNECTING";
  return <motion.div className="page-content assistant-page" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}><div className="page-intro"><div><span className="eyebrow">AI TUTOR WITH WEB SOURCES</span><h1>AI lab assistant</h1><p>Ask about your experiment or any topic. Current factual answers can include web sources.</p></div><div className={`assistant-status ${assistantStatus}`}><span className="live-dot" /> {statusLabel}</div></div><div className="assistant-layout"><div className="assistant-conversation panel"><div className="conversation-head"><div className="assistant-avatar"><Sparkles size={18} /></div><div><strong>Fieldwork AI tutor</strong><small>Experiment context and recent conversation included</small></div><button className="text-button clear-chat" onClick={() => setMessages([])}>Clear conversation</button></div><div className="chat-messages">{messages.map((item, index) => <div className={`chat-message ${item.role}`} key={`${index}-${item.role}`}><div className="chat-avatar">{item.role === "assistant" ? <Sparkles size={14} /> : "AS"}</div><div className="chat-bubble"><p>{item.text}</p>{item.sources?.length > 0 && <div className="assistant-sources"><strong>Sources</strong>{item.sources.map((source) => <a key={source.url} href={source.url} target="_blank" rel="noreferrer">{source.title}<ArrowRight size={12} /></a>)}</div>}{item.role === "assistant" && <button className="copy-button" onClick={() => copy(item.text)}><Copy size={12} /> Copy response</button>}</div></div>)}{busy && <div className="chat-message assistant"><div className="chat-avatar"><Sparkles size={14} /></div><div className="chat-bubble typing"><i /><i /><i /></div></div>}</div><form className="chat-input-row" onSubmit={(event) => { event.preventDefault(); submit(); }}><input value={question} onChange={(event) => setQuestion(event.target.value)} placeholder="Ask anything about your lab or studies…" /><button className="send-button" disabled={!question.trim() || busy} aria-label="Send message"><Send size={16} /></button></form><div className="assistant-disclaimer"><ShieldCheck size={13} /> Simulation measurements are computed locally. The AI explains them and cites web sources when used; verify critical decisions with a qualified instructor.</div></div><aside className="assistant-side"><div className="panel context-panel"><span className="eyebrow">CURRENT CONTEXT</span><h3>{experiment.title}</h3><p>{experiment.description}</p><button className="text-button" onClick={() => onExperimentChange(experiment.id)}>Open workspace <ArrowRight size={14} /></button></div><div className="panel suggested-panel"><span className="eyebrow">TRY ASKING</span><h3>Suggested questions</h3>{["Can you explain the key formula step by step?", "Give me a hint, not the answer.", "Why might a measured result differ from theory?", "What should I look for in this graph?"].map((item) => <button key={item} onClick={() => submit(item)}><span><Lightbulb size={14} /></span>{item}<ArrowRight size={13} /></button>)}</div><div className="transparency-note"><ShieldCheck size={16} /><div><strong>Transparent by design</strong><p>AI can make mistakes. Check citations and verify important scientific results against your course materials.</p></div></div></aside></div></motion.div>;
}

function ProfilePage({ student, completed, reports, onSave, onLogout }) {
  const [name, setName] = useState(student.name);
  const [email, setEmail] = useState(student.email);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  useEffect(() => {
    setName(student.name);
    setEmail(student.email);
  }, [student.name, student.email]);

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    setError("");
    try {
      await onSave({ name, email });
      setMessage("Your profile has been updated.");
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setBusy(false);
    }
  };

  return <motion.div className="page-content profile-page" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
    <div className="page-intro"><div><span className="eyebrow">YOUR LEARNING SPACE</span><h1>Student profile</h1><p>Manage your account details and learning progress.</p></div></div>
    <div className="profile-panel panel"><div className="avatar profile-avatar">{getInitials(student.name)}</div><div><h3>{student.name}</h3><p>Engineering student · Fieldwork learner</p></div><span className="profile-xp"><Zap size={15} /> {completed.length * 120} XP</span></div>
    <div className="profile-page-grid">
      <form className="panel profile-edit-panel" onSubmit={submit}>
        <span className="eyebrow">ACCOUNT DETAILS</span><h2>Personal information</h2><p>These details are stored with your student account.</p>
        {message && <div className="profile-message" role="status">{message}</div>}
        {error && <div className="auth-error" role="alert">{error}</div>}
        <label>Full name<input value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" required minLength={2} maxLength={80} /></label>
        <label>Email address<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" required maxLength={254} /></label>
        <button className="button button-play profile-save" disabled={busy}>{busy ? "Saving…" : "Save profile"} <Check size={14} /></button>
      </form>
      <aside className="panel profile-account-panel">
        <span className="eyebrow">LEARNING PROGRESS</span><h2>Your lab record</h2>
        <div className="profile-stats">{[["Completed experiments", completed.length], ["Reports saved", reports.length], ["Available experiments", 35]].map(([label, value]) => <div className="panel" key={label}><span className="eyebrow">{label}</span><strong>{value}</strong></div>)}</div>
        <div className="profile-signout"><div><strong>Leaving the lab?</strong><small>Your reports remain saved in this browser.</small></div><button className="button button-report" onClick={onLogout}><LogOut size={14} /> Sign out</button></div>
      </aside>
    </div>
  </motion.div>;
}

function RecordsPage({ page, reports, completed, openExperiment, onDownload, onPrint, student, onSaveProfile, onLogout }) {
  if (page === "reports") return <motion.div className="page-content" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}><div className="page-intro"><div><span className="eyebrow">YOUR LAB NOTEBOOK</span><h1>Experiment reports</h1><p>Session data and observations saved on this device.</p></div></div>{reports.length ? <div className="reports-list">{reports.map((report) => <div className="report-row panel" key={report.id}><div className="report-icon"><Table2 size={16} /></div><div className="report-row-info"><strong>{report.title}</strong><small>{report.date} · {report.metrics?.length ?? 0} recorded measurements</small></div><div className="report-row-actions"><button className="export-button" onClick={() => onDownload(report)}><Download size={13} /> CSV</button><button className="export-button" onClick={() => onPrint(report)}>PDF / Print</button></div><ChevronRight size={16} /></div>)}</div> : <div className="empty-page panel"><div className="empty-icon"><FileIcon /></div><h3>Your notebook is waiting</h3><p>Complete an experiment and save a report to see it here.</p><button className="button button-play" onClick={() => openExperiment("projectile-motion")}>Start an experiment <ArrowRight size={14} /></button></div>}</motion.div>;
  if (page === "my-experiments") return <motion.div className="page-content" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}><div className="page-intro"><div><span className="eyebrow">YOUR LEARNING JOURNEY</span><h1>My experiments</h1><p>{completed.length} completed sessions. Every result starts with a question.</p></div><button className="button button-secondary" onClick={() => openExperiment("projectile-motion")}><Plus size={15} /> New experiment</button></div><div className="my-progress-panel panel"><div><span className="eyebrow">OVERALL COMPLETION</span><strong>{Math.round(completed.length / 35 * 100)}%</strong><p>{completed.length} of 35 experiments completed</p></div><div className="progress-track"><i style={{ width: `${Math.max(completed.length / 35 * 100, 1)}%` }} /></div><span className="progress-trophy"><Trophy size={19} /></span></div><div className="section-heading"><div><span className="eyebrow">COMPLETED & IN PROGRESS</span><h2>Your lab log</h2></div></div>{completed.length ? <div className="experiment-grid">{completed.map((id) => <ExperimentCard key={id} experiment={findExperiment(id)} completed onClick={openExperiment} />)}</div> : <div className="empty-page panel"><div className="empty-icon"><BookOpen size={18} /></div><h3>Your first experiment is one click away</h3><p>Start a simulation, record your observations, and mark it complete to build your lab log.</p><button className="button button-play" onClick={() => openExperiment("projectile-motion")}>Explore a recommended lab <ArrowRight size={14} /></button></div>}</motion.div>;
  if (page === "leaderboard") return <LeaderboardPage />;
  if (page === "profile") return <ProfilePage student={student} completed={completed} reports={reports} onSave={onSaveProfile} onLogout={onLogout} />;
  return <motion.div className="page-content" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}><div className="page-intro"><div><span className="eyebrow">YOUR LEARNING SPACE</span><h1>Settings</h1><p>Manage your local learning preferences.</p></div></div><div className="empty-page panel"><div className="empty-icon"><Settings size={18} /></div><h3>Learning preferences</h3><p>Your experiment reports and completion history are stored in this browser.</p></div></motion.div>;
}

function LeaderboardPage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let active = true;
    setError("");
    authRequest("leaderboard")
      .then((result) => { if (active) setData(result); })
      .catch((loadError) => { if (active) setError(loadError.message); });
    return () => { active = false; };
  }, [refreshKey]);

  return <motion.div className="page-content leaderboard-page" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
    <div className="page-intro">
      <div><span className="eyebrow">LEARN TOGETHER</span><h1>Leaderboard</h1><p>Ranked by completed experiments across accounts on this Fieldwork server.</p></div>
      <button className="button button-secondary" onClick={() => setRefreshKey((key) => key + 1)}>Refresh rankings</button>
    </div>
    <section className="panel leaderboard-panel">
      <div className="leaderboard-heading"><div><span className="eyebrow">EXPERIMENT MILESTONES</span><h2>Student rankings</h2></div><span>{data ? `${data.total_ranked} ranked` : "Loading…"}</span></div>
      {error ? <div className="leaderboard-empty" role="alert"><Trophy size={20} /><strong>Rankings unavailable</strong><p>{error}</p></div>
        : !data ? <div className="leaderboard-empty" role="status">Loading rankings…</div>
          : data.entries.length === 0 ? <div className="leaderboard-empty"><Trophy size={20} /><strong>No rankings yet</strong><p>Complete a catalog experiment to appear on the leaderboard.</p></div>
            : <div className="leaderboard-table-wrap"><table className="leaderboard-table">
              <thead><tr><th scope="col">Rank</th><th scope="col">Student</th><th scope="col">Experiments</th><th scope="col">XP</th></tr></thead>
              <tbody>{data.entries.map((entry) => <tr key={`${entry.rank}-${entry.display_name}`} className={entry.is_current_user ? "current-student" : ""}>
                <td><span className={`leaderboard-rank ${entry.rank <= 3 ? "top-rank" : ""}`}>#{entry.rank}</span></td>
                <td>{entry.display_name}{entry.is_current_user && <span className="leaderboard-you">YOU</span>}</td>
                <td>{entry.completed_experiments}</td>
                <td><strong>{entry.xp.toLocaleString()}</strong></td>
              </tr>)}</tbody>
            </table></div>}
      <p className="leaderboard-note">One-time credit per catalog experiment · 120 XP each · Names are shown with last initial only.</p>
    </section>
    {data?.current_user && data.current_user.rank > data.entries.length && <div className="leaderboard-your-rank panel"><span>Your current rank</span><strong>#{data.current_user.rank}</strong><span>{data.current_user.completed_experiments} experiments · {data.current_user.xp.toLocaleString()} XP</span></div>}
  </motion.div>;
}

function PrintableGraph({ report }) {
  const values = (report.observations ?? []).map((point) => point[report.graphYKey]).filter((value) => typeof value === "number");
  if (values.length < 2) return null;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const path = values.map((value, index) => {
    const x = 36 + (index / (values.length - 1)) * 620;
    const y = 180 - ((value - min) / range) * 145;
    return `${index === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`;
  }).join(" ");
  return <svg className="print-chart" viewBox="0 0 700 220" role="img" aria-label="Experiment graph"><path d="M36 35H656M36 108H656M36 180H656" stroke="#d9e1dd" strokeDasharray="4 5" /><path d={path} fill="none" stroke="#287a68" strokeWidth="3" />{[0, values.length - 1].map((index) => <circle key={index} cx={36 + (index / (values.length - 1)) * 620} cy={180 - ((values[index] - min) / range) * 145} r="4" fill="#d2a05d" />)}<text x="38" y="208" fill="#53625d" fontSize="10">Sample index</text><text x="575" y="208" fill="#53625d" fontSize="10">{report.graphYKey}</text></svg>;
}

function PrintableReport({ report, student }) {
  if (!report) return null;
  return <div className="print-report"><div className="print-brand">FIELDWORK <span>· VIRTUAL LABORATORY</span></div><h1>{report.title}</h1><p className="print-subtitle">Experiment report · {report.date}</p><div className="print-student"><strong>Student</strong><span>{student.name}</span><strong>Experiment</strong><span>{report.title}</span></div><h2>Objective</h2><p>{report.objective}</p><h2>Theory</h2><p>{report.theory}</p><h2>Model / formula</h2><p className="print-formula">{report.formula}</p><h2>Parameters used</h2><table><thead><tr><th>Parameter</th><th>Value</th></tr></thead><tbody>{Object.entries(report.parameters ?? {}).map(([key, value]) => <tr key={key}><td>{key}</td><td>{value}</td></tr>)}</tbody></table><h2>Recorded measurements</h2><table><thead><tr><th>Quantity</th><th>Value</th></tr></thead><tbody>{(report.metrics ?? []).map(([label, value]) => <tr key={label}><td>{label}</td><td>{value}</td></tr>)}</tbody></table><h2>Graph · {report.graphYKey}</h2><PrintableGraph report={report} /><h2>Observation data</h2><table><thead><tr>{Object.keys(report.observations?.[0] ?? {}).map((key) => <th key={key}>{key}</th>)}</tr></thead><tbody>{(report.observations ?? []).map((row, i) => <tr key={i}>{Object.values(row).map((value, j) => <td key={j}>{value}</td>)}</tr>)}</tbody></table><h2>Result & conclusion</h2><p>Values in this report are calculated from the educational simulation model and the parameters used in the session. Real-world measurements may differ due to assumptions, tolerances, and measurement uncertainty.</p><footer>Fieldwork Virtual Laboratory · Educational model only · {report.date}</footer></div>;
}

function PrintableNotebooks({ notebooks }) {
  if (!notebooks?.length) return null;
  return <div className="print-notebooks">{notebooks.map((notebook) => <div className="print-notebook-page" key={notebook.id}><PrintableNotebookDocument notebook={notebook} /></div>)}</div>;
}

function readLocalArray(key) {
  try {
    const parsed = JSON.parse(localStorage.getItem(key) ?? "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const initialResetToken = new URLSearchParams(window.location.search).get("reset_token") ?? "";
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem("fieldwork-theme") === "light" ? "light" : "dark";
    } catch {
      return "dark";
    }
  });
  const [authStatus, setAuthStatus] = useState("checking");
  const [authMode, setAuthMode] = useState(initialResetToken ? "reset" : "landing");
  const [resetToken, setResetToken] = useState(initialResetToken);
  const [student, setStudent] = useState(null);
  const [page, setPage] = useState("dashboard");
  const [selectedDepartment, setSelectedDepartment] = useState("all");
  const [activeId, setActiveId] = useState("projectile-motion");
  const [search, setSearch] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [completed, setCompleted] = useState(() => readLocalArray("fieldwork-completed"));
  const [reports, setReports] = useState(() => readLocalArray("fieldwork-reports"));
  const [completedRuns, setCompletedRuns] = useState(() => readLocalArray("fieldwork-completed-runs"));
  const [notebooks, setNotebooks] = useState(() => readLocalArray("fieldwork-practical-notebooks"));
  const [customPracticals, setCustomPracticals] = useState(() => readLocalArray("fieldwork-custom-practicals"));
  const [labActivityLog, setLabActivityLog] = useState(() => readLocalArray("fieldwork-learning-analytics"));
  const [activeCustomId, setActiveCustomId] = useState(null);
  const [selectedNotebookId, setSelectedNotebookId] = useState(null);
  const [guestNotebook, setGuestNotebook] = useState(false);
  const [guestBuilder, setGuestBuilder] = useState(false);
  const [guestLabs, setGuestLabs] = useState(false);
  const [printReport, setPrintReport] = useState(null);
  const [printNotebooks, setPrintNotebooks] = useState(null);
  const experiment = findExperiment(activeId);
  const latestCompletedRun = completed.includes(activeId)
    ? completedRuns.find((run) => run.experimentId === activeId) ?? reports.find((run) => run.experimentId === activeId) ?? null
    : null;

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem("fieldwork-theme", theme);
    } catch {
      // Keep the selected theme for this session if storage is unavailable.
    }
  }, [theme]);

  const toggleTheme = () => setTheme((current) => current === "dark" ? "light" : "dark");

  useEffect(() => {
    let alive = true;
    authRequest("me")
      .then(({ user }) => {
        if (alive) {
          setStudent(user);
          setAuthStatus("authenticated");
        }
      })
      .catch(() => {
        if (alive) setAuthStatus("anonymous");
      });
    return () => { alive = false; };
  }, []);
  useEffect(() => { localStorage.setItem("fieldwork-completed", JSON.stringify(completed)); }, [completed]);
  useEffect(() => { localStorage.setItem("fieldwork-reports", JSON.stringify(reports)); }, [reports]);
  useEffect(() => { localStorage.setItem("fieldwork-completed-runs", JSON.stringify(completedRuns)); }, [completedRuns]);
  useEffect(() => { localStorage.setItem("fieldwork-practical-notebooks", JSON.stringify(notebooks)); }, [notebooks]);
  useEffect(() => { localStorage.setItem("fieldwork-custom-practicals", JSON.stringify(customPracticals)); }, [customPracticals]);
  useEffect(() => {
    if (!printReport && !printNotebooks) return undefined;
    const timer = window.setTimeout(() => window.print(), 150);
    const done = () => { setPrintReport(null); setPrintNotebooks(null); };
    window.addEventListener("afterprint", done);
    return () => { clearTimeout(timer); window.removeEventListener("afterprint", done); };
  }, [printReport, printNotebooks]);

  const openExperiment = (id) => { setActiveId(id); setPage("workspace"); setMobileOpen(false); };
  const addCustomPractical = (analysis) => {
    const practical = createCustomPractical(analysis, analysis.source ?? "prompt");
    setCustomPracticals((items) => [practical, ...items]);
    setActiveCustomId(practical.id);
    setPage("custom-workspace");
  };
  const continueCustomPractical = (id) => { setActiveCustomId(id); setPage("custom-workspace"); };
  const saveCustomRun = (id, run) => setCustomPracticals((items) => items.map((item) => item.id === id
    ? { ...item, run, status: "completed", completedAt: run.completedAt, updatedAt: new Date().toISOString() }
    : item));
  const deleteCustomPractical = (id) => {
    const practical = customPracticals.find((item) => item.id === id);
    if (!practical || !window.confirm(`Delete "${practical.title}" and its saved run? This cannot be undone.`)) return;
    setCustomPracticals((items) => items.filter((item) => item.id !== id));
    if (activeCustomId === id) { setActiveCustomId(null); setPage("custom-practicals"); }
  };
  const handleAuthenticated = (user) => {
    setStudent(user);
    setAuthStatus("authenticated");
    setPage("dashboard");
    setResetToken("");
  };
  const logout = async () => {
    await authRequest("logout", { method: "POST" });
    setStudent(null);
    setAuthStatus("anonymous");
    setAuthMode("landing");
    setPage("dashboard");
    setResetToken("");
    window.history.replaceState({}, "", window.location.pathname);
  };
  const saveProfile = async (profile) => {
    const result = await authRequest("profile", {
      method: "PATCH",
      body: JSON.stringify(profile),
    });
    setStudent(result.user);
  };
  const selectDepartment = (department) => {
    setSelectedDepartment(department);
    setPage("explore");
    setMobileOpen(false);
  };
  const markComplete = (id, run) => {
    setCompleted((items) => items.includes(id) ? items : [...items, id]);
    setCompletedRuns((items) => [{ ...run, id: `${id}-${Date.now()}`, completedAt: new Date().toISOString() }, ...items].slice(0, 100));
    if (authStatus === "authenticated") {
      authRequest("completions", {
        method: "POST",
        body: JSON.stringify({ experiment_id: id }),
      }).catch((error) => console.warn("Could not update shared leaderboard:", error.message));
    }
  };
  const saveReport = (report) => {
    setReports((items) => {
      const next = [{ ...report, id: `${report.experimentId}-${Date.now()}`, savedAt: new Date().toISOString() }, ...items].slice(0, 30);
      localStorage.setItem("fieldwork-reports", JSON.stringify(next));
      return next;
    });
  };
  const downloadReport = (report) => {
    const observationRows = report.observations ?? [];
    const rows = [
      ["Experiment", report.title],
      ["Date", report.date],
      ["Objective", report.objective],
      ["Model / formula", report.formula],
      [],
      ["Parameters", "Value"],
      ...Object.entries(report.parameters ?? {}),
      [],
      ["Measurements", "Value"],
      ...report.metrics.map(([label, value]) => [label, value]),
      [],
      Object.keys(observationRows[0] ?? {}),
      ...observationRows.map((row) => Object.values(row)),
    ];
    const csv = rows.map((row) => row.map((value) => `"${String(value).replaceAll('"', '""')}"`).join(",")).join("\n");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    link.download = `${report.experimentId}-report.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  };
  const openAssistantFor = (item) => {
    localStorage.removeItem("fieldwork-advanced-context");
    setActiveId(item.id);
    setPage("assistant");
  };
  const openAdvancedAssistant = (experimentId, parameters = {}, model = null, learningContext = "") => {
    const selected = findExperiment(experimentId);
    const activeModel = model ?? modelFor(selected, { ...initialParams(selected), ...parameters });
    localStorage.setItem("fieldwork-active-context", JSON.stringify({
      experimentId: selected.id,
      parameters,
      measurements: activeModel.metrics,
    }));
    localStorage.setItem("fieldwork-advanced-context", JSON.stringify({
      experimentId: selected.id,
      mode: "Advanced Lab",
      scenario: learningContext,
      parameters,
      calculatedMeasurements: activeModel.metrics,
    }));
    setActiveId(selected.id);
    setPage("assistant");
    setMobileOpen(false);
  };
  const openInteractiveAssistant = (context) => {
    const matching = experimentsList.find((item) => item.title.toLowerCase() === String(context.experiment ?? "").toLowerCase());
    if (matching) setActiveId(matching.id);
    try {
      localStorage.setItem("fieldwork-interactive-context", JSON.stringify(context));
    } catch {
      // Continue to the assistant with the in-memory selection if storage is unavailable.
    }
    setPage("assistant");
    setMobileOpen(false);
  };
  const recordLabActivity = (entry) => setLabActivityLog((items) => {
    const next = [{ ...entry, savedAt: new Date().toISOString() }, ...items].slice(0, 500);
    localStorage.setItem("fieldwork-learning-analytics", JSON.stringify(next));
    return next;
  });
  const generateNotebook = (run) => {
    if (!run || (!run.observations?.length && !run.isGuided && !run.customBrief)) {
      window.alert("This completed run has no saved observation data. Complete it again after the simulation produces observations.");
      return;
    }
    const practicalNumber = notebooks.reduce((highest, item) => Math.max(highest, Number(item.practicalNumber) || 0), 0) + 1;
    const notebook = buildPracticalNotebook(run, practicalNumber);
    setNotebooks((items) => [notebook, ...items]);
    setSelectedNotebookId(notebook.id);
    setPage("practical-notebook");
    setMobileOpen(false);
  };
  const updateNotebook = (id, patch) => setNotebooks((items) => items.map((item) => item.id === id ? { ...item, ...patch } : item));
  const deleteNotebook = (id) => {
    const notebook = notebooks.find((item) => item.id === id);
    if (!notebook || !window.confirm(`Delete Practical ${String(notebook.practicalNumber).padStart(2, "0")} · ${notebook.title}? This cannot be undone.`)) return;
    setNotebooks((items) => items.filter((item) => item.id !== id));
    if (selectedNotebookId === id) setSelectedNotebookId(null);
  };
  const printNotebook = (id) => {
    const notebook = notebooks.find((item) => item.id === id);
    if (notebook) setPrintNotebooks([notebook]);
  };
  const printAllNotebooks = () => { if (notebooks.length) setPrintNotebooks(notebooks); };
  const downloadNotebookCsv = (id) => {
    const notebook = notebooks.find((item) => item.id === id);
    if (!notebook) return;
    const observations = notebook.observations ?? [];
    const rows = [
      ["Experiment", notebook.title],
      ["Practical number", notebook.practicalNumber],
      ["Date", new Date(notebook.experimentDate).toLocaleDateString()],
      ["Data source", "Completed virtual simulation"],
      [],
      Object.keys(observations[0] ?? {}),
      ...observations.map((row) => Object.values(row)),
    ];
    const csv = rows.map((row) => row.map((value) => `"${String(value ?? "").replaceAll('"', '""')}"`).join(",")).join("\r\n");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    link.download = `practical-${String(notebook.practicalNumber).padStart(2, "0")}-${notebook.experimentId}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  if (authStatus === "checking") return <div className="auth-loading"><span className="brand-mark"><span /><span /><span /></span><p>Opening your lab workspace…</p></div>;
  if ((authStatus !== "authenticated" || !student) && !guestNotebook && !guestBuilder && !guestLabs) return <AuthPages mode={authMode} onMode={setAuthMode} onAuthenticated={handleAuthenticated} onGuestAccess={() => { setGuestNotebook(true); setPage("practical-notebook"); }} onGuestBuilderAccess={() => { setGuestBuilder(true); setPage("practical-builder"); }} onGuestLabsAccess={() => { setGuestLabs(true); setPage("interactive-labs"); }} resetToken={resetToken} theme={theme} onToggleTheme={toggleTheme} />;

  if (guestLabs && (authStatus !== "authenticated" || !student)) return <>
    <div className="guest-labs-shell">
      <header className="guest-notebook-header"><div className="brand"><div className="brand-mark"><span /><span /><span /></div><div><strong>fieldwork<span>.</span></strong><small>INTERACTIVE LABS · LOCAL PRACTICE</small></div></div><div className="guest-header-actions"><ThemeToggle theme={theme} onToggle={toggleTheme} /><button className="button button-secondary" onClick={() => { setGuestLabs(false); setPage("dashboard"); setAuthMode("landing"); }}>Return to sign-in</button></div></header>
      <InteractiveLabs getModel={(id, params) => modelFor(findExperiment(id), { ...initialParams(findExperiment(id)), ...params })} onGenerateNotebook={generateNotebook} onAskAssistant={(context) => window.alert(`Sign in to use the AI assistant with this context: ${context.experiment ?? context.currentTask}.`)} onRecordActivity={recordLabActivity} onOpenPracticalBuilder={() => { setGuestLabs(false); setGuestBuilder(true); setPage("practical-builder"); }} />
    </div>
    <PrintableNotebooks notebooks={printNotebooks} />
  </>;

  if (guestBuilder && (authStatus !== "authenticated" || !student)) {
    const guestCustom = customPracticals.find((item) => item.id === activeCustomId);
    return <>
      <div className="guest-builder-shell">
        <header className="guest-builder-header"><div className="brand"><div className="brand-mark"><span /><span /><span /></div><div><strong>fieldwork<span>.</span></strong><small>LOCAL PRACTICAL BUILDER</small></div></div><nav><button onClick={() => setPage("practical-builder")}>Builder</button><button onClick={() => setPage("custom-practicals")}>My Practicals <span>{customPracticals.length}</span></button><button onClick={() => setPage("practical-notebook")}>Notebook <span>{notebooks.length}</span></button></nav><div className="guest-header-actions"><ThemeToggle theme={theme} onToggle={toggleTheme} /><button className="button button-secondary" onClick={() => { setGuestBuilder(false); setPage("dashboard"); setAuthMode("landing"); }}>Return to sign-in</button></div></header>
        {page === "practical-builder" && <PracticalBuilder onCreate={addCustomPractical} onOpenExperiment={(id) => { setActiveId(id); setPage("workspace"); }} onOpenEquipmentBuilder={() => { setGuestBuilder(false); setGuestLabs(true); setPage("interactive-labs"); }} />}
        {page === "custom-practicals" && <MyCustomPracticals practicals={customPracticals} onContinue={continueCustomPractical} onGenerateNotebook={generateNotebook} onDelete={deleteCustomPractical} onBuild={() => setPage("practical-builder")} />}
        {page === "custom-workspace" && guestCustom && <CustomPracticalWorkspace practical={guestCustom} onBack={() => setPage("custom-practicals")} onComplete={saveCustomRun} onGenerateNotebook={generateNotebook} />}
        {page === "practical-notebook" && <PracticalNotebook notebooks={notebooks} selectedId={selectedNotebookId} onSelect={setSelectedNotebookId} onUpdate={updateNotebook} onDelete={deleteNotebook} onPrint={printNotebook} onPrintAll={printAllNotebooks} onDownloadCsv={downloadNotebookCsv} onBackToWorkspace={() => setPage("practical-builder")} />}
        {page === "workspace" && <ExperimentWorkspace key={`guest-workspace-${activeId}`} experiment={experiment} onBack={() => setPage("practical-builder")} markComplete={markComplete} onAskAssistant={() => setPage("practical-builder")} onSaveReport={saveReport} completionRun={latestCompletedRun} completed={completed.includes(activeId)} onGenerateNotebook={generateNotebook} />}
      </div>
      <PrintableNotebooks notebooks={printNotebooks} />
    </>;
  }

  if (guestNotebook && (authStatus !== "authenticated" || !student)) return <>
    <div className="guest-notebook-shell">
      <header className="guest-notebook-header"><div className="brand"><div className="brand-mark"><span /><span /><span /></div><div><strong>fieldwork<span>.</span></strong><small>LOCAL PRACTICAL NOTEBOOK</small></div></div><div className="guest-header-actions"><ThemeToggle theme={theme} onToggle={toggleTheme} /><button className="button button-secondary" onClick={() => { setGuestNotebook(false); setPage("dashboard"); setAuthMode("landing"); }}>Return to sign-in</button></div></header>
      <PracticalNotebook notebooks={notebooks} selectedId={selectedNotebookId} onSelect={setSelectedNotebookId} onUpdate={updateNotebook} onDelete={deleteNotebook} onPrint={printNotebook} onPrintAll={printAllNotebooks} onDownloadCsv={downloadNotebookCsv} onBackToWorkspace={() => { setGuestNotebook(false); setPage("dashboard"); setAuthMode("landing"); }} />
    </div>
    <PrintableNotebooks notebooks={printNotebooks} />
  </>;

  return <>
  <div className="app-shell">
    <Sidebar page={page} setPage={setPage} selectedDepartment={selectedDepartment} onSelectDepartment={selectDepartment} weeklySessions={countRecentSessions(reports)} student={student} mobileOpen={mobileOpen} closeMobile={() => setMobileOpen(false)} />
    <div className="app-main"><Header page={page} search={search} setSearch={setSearch} onSearchSelect={openExperiment} onNavigate={setPage} onMobileMenu={() => setMobileOpen(true)} student={student} theme={theme} onToggleTheme={toggleTheme} />
      <AnimatePresence mode="wait">
        {page === "dashboard" && <Dashboard key="dashboard" setPage={setPage} setDepartment={selectDepartment} openExperiment={openExperiment} completed={completed} reports={reports} student={student} labActivityLog={labActivityLog} />}
        {page === "explore" && <ExplorePage key="explore" openExperiment={openExperiment} completed={completed} department={selectedDepartment} setDepartment={setSelectedDepartment} />}
        {page === "advanced-lab" && <Suspense fallback={<div className="advanced-loading panel"><span className="live-dot" />Loading advanced lab tools…</div>}><AdvancedLab key="advanced-lab" getModel={(id, params) => modelFor(findExperiment(id), params)} getInitialParams={(id) => initialParams(findExperiment(id))} onAskAssistant={openAdvancedAssistant} completedRuns={completedRuns} reports={reports} customPracticals={customPracticals} /></Suspense>}
        {page === "interactive-labs" && <InteractiveLabs key="interactive-labs" getModel={(id, params) => modelFor(findExperiment(id), { ...initialParams(findExperiment(id)), ...params })} onGenerateNotebook={generateNotebook} onAskAssistant={openInteractiveAssistant} onRecordActivity={recordLabActivity} onOpenPracticalBuilder={() => setPage("practical-builder")} />}
        {page === "workspace" && <ExperimentWorkspace key={`workspace-${activeId}`} experiment={experiment} onBack={() => setPage("explore")} markComplete={markComplete} onAskAssistant={openAssistantFor} onSaveReport={saveReport} completionRun={latestCompletedRun} completed={completed.includes(activeId)} onGenerateNotebook={generateNotebook} />}
        {page === "assistant" && <AssistantPage key="assistant" experiment={experiment} onExperimentChange={openExperiment} />}
        {page === "practical-builder" && <PracticalBuilder key="practical-builder" onCreate={addCustomPractical} onOpenExperiment={openExperiment} onOpenEquipmentBuilder={() => setPage("interactive-labs")} />}
        {page === "custom-practicals" && <MyCustomPracticals practicals={customPracticals} onContinue={continueCustomPractical} onGenerateNotebook={generateNotebook} onDelete={deleteCustomPractical} onBuild={() => setPage("practical-builder")} />}
        {page === "custom-workspace" && customPracticals.find((item) => item.id === activeCustomId) && <CustomPracticalWorkspace key={`custom-${activeCustomId}`} practical={customPracticals.find((item) => item.id === activeCustomId)} onBack={() => setPage("custom-practicals")} onComplete={saveCustomRun} onGenerateNotebook={generateNotebook} />}
        {page === "practical-notebook" && <PracticalNotebook notebooks={notebooks} selectedId={selectedNotebookId} onSelect={setSelectedNotebookId} onUpdate={updateNotebook} onDelete={deleteNotebook} onPrint={printNotebook} onPrintAll={printAllNotebooks} onDownloadCsv={downloadNotebookCsv} onBackToWorkspace={() => openExperiment("projectile-motion")} />}
        {["my-experiments", "reports", "leaderboard", "profile", "settings"].includes(page) && <RecordsPage key={page} page={page} reports={reports} completed={completed} openExperiment={openExperiment} onDownload={downloadReport} onPrint={setPrintReport} student={student} onSaveProfile={saveProfile} onLogout={logout} />}
      </AnimatePresence>
      <footer className="app-footer"><span>FIELDWORK <i>·</i> VIRTUAL LABORATORY</span><span>Curiosity, with a method. <span className="footer-dot">●</span></span></footer>
    </div>
  </div>
  {printReport && <PrintableReport report={printReport} student={student} />}
  <PrintableNotebooks notebooks={printNotebooks} />
  </>;
}
