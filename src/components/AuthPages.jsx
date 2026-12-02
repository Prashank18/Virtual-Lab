import { useState } from "react";
import { Activity, ArrowLeft, ArrowRight, Atom, BookMarked, Check, FlaskConical, LockKeyhole, Mail, Moon, ShieldCheck, Sparkles, Sun, Workflow } from "lucide-react";
import { authRequest } from "../auth.js";

function Brand({ compact = false }) {
  return <div className={`auth-brand ${compact ? "auth-brand-compact" : ""}`}>
    <span className="auth-brand-mark"><i /><i /><i /></span>
    <span><strong>fieldwork<span>.</span></strong><small>VIRTUAL LABORATORY</small></span>
  </div>;
}

function ThemeToggle({ theme, onToggleTheme }) {
  const isLight = theme === "light";
  return <button className="theme-toggle auth-theme-toggle" type="button" onClick={onToggleTheme} aria-label={`Switch to ${isLight ? "dark" : "light"} theme`} aria-pressed={isLight} title={`Switch to ${isLight ? "dark" : "light"} theme`}>
    {isLight ? <Moon size={16} /> : <Sun size={16} />}<span>{isLight ? "Dark" : "Light"} theme</span>
  </button>;
}

function LandingPage({ onMode, onGuestAccess, onGuestBuilderAccess, onGuestLabsAccess, theme, onToggleTheme }) {
  return <div className="auth-landing">
    <header className="auth-landing-header">
      <Brand />
      <div className="auth-header-actions"><span className="auth-secure-label"><ShieldCheck size={14} /> STUDENT LEARNING SPACE</span><ThemeToggle theme={theme} onToggleTheme={onToggleTheme} /><button className="auth-text-link" onClick={() => onMode("login")}>Sign in <ArrowRight size={14} /></button></div>
    </header>
    <main className="auth-hero">
      <section className="auth-hero-copy">
        <span className="auth-eyebrow"><i /> A LAB BUILT FOR YOUR CURIOSITY</span>
        <h1>Make the invisible<br /><em>understandable.</em></h1>
        <p>Run experiments, change the variables, and see the science move. Your virtual lab notebook keeps every discovery in one place.</p>
        <div className="auth-hero-actions"><button className="auth-primary-button" onClick={() => onMode("register")}>Create student account <ArrowRight size={16} /></button><button className="auth-secondary-button" onClick={() => onMode("login")}>I already have an account</button>{onGuestBuilderAccess && <button className="auth-guest-link" onClick={onGuestBuilderAccess}>Build a practical without signing in <FlaskConical size={14} /></button>}{onGuestAccess && <button className="auth-guest-link" onClick={onGuestAccess}>Open Practical Notebook without signing in <BookMarked size={14} /></button>}{onGuestLabsAccess && <button className="auth-guest-link" onClick={onGuestLabsAccess}>Explore Interactive Labs without signing in <Workflow size={14} /></button>}</div>
        <div className="auth-proof"><span><Activity size={15} /> Interactive simulations</span><span><Atom size={15} /> 5 science departments</span><span><ShieldCheck size={15} /> Private student workspace</span></div>
      </section>
      <section className="auth-hero-art" aria-label="Virtual laboratory preview">
        <div className="auth-art-orbit orbit-a" /><div className="auth-art-orbit orbit-b" />
        <div className="auth-art-panel"><div className="auth-art-head"><span><i /> PROJECTILE MOTION</span><small>LIVE MODEL</small></div>
          <svg viewBox="0 0 560 360" role="img" aria-label="Projectile trajectory graph">
            <defs><pattern id="auth-grid" width="38" height="38" patternUnits="userSpaceOnUse"><path d="M38 0H0V38" fill="none" stroke="#8fc1b71a" strokeWidth="1" /></pattern><linearGradient id="auth-line" x1="0" x2="1"><stop stopColor="#65d8c3" stopOpacity=".28" /><stop offset="1" stopColor="#65d8c3" /></linearGradient></defs>
            <rect width="560" height="360" fill="url(#auth-grid)" /><path d="M50 302H520M50 302V34" stroke="#829b9d" strokeOpacity=".48" />
            <path d="M50 302C150 280 180 95 305 72S425 151 505 302" fill="none" stroke="url(#auth-line)" strokeWidth="3" />
            <path d="M50 302C145 265 215 195 505 302" fill="none" stroke="#73aaa01f" strokeWidth="2" strokeDasharray="5 7" />
            <circle cx="305" cy="72" r="6" fill="#e8ba7d" /><circle cx="50" cy="302" r="5" fill="#65d8c3" />
            <text x="321" y="67" fill="#e8ba7d">apex</text><text x="463" y="328" fill="#789392">range (m)</text><text x="24" y="65" fill="#789392" transform="rotate(-90 24 65)">height</text>
          </svg>
          <div className="auth-art-readings"><span><small>INITIAL SPEED</small><strong>20.0 <i>m/s</i></strong></span><span><small>LAUNCH ANGLE</small><strong>45.0 <i>deg</i></strong></span><span><small>MODEL STATUS</small><strong className="auth-live-status"><i /> READY</strong></span></div>
        </div>
        <div className="auth-float-card"><span><FlaskConical size={16} /></span><div><small>YOUR NEXT DISCOVERY</small><strong>35 experiments to explore</strong></div><ArrowRight size={15} /></div>
      </section>
    </main>
    <footer className="auth-landing-footer"><span>FIELDWORK <i>·</i> VIRTUAL LABORATORY</span><span>Simulations are educational models. Chemistry activities are virtual-only.</span></footer>
  </div>;
}

function AuthForm({ mode, onMode, onAuthenticated, resetToken, theme, onToggleTheme }) {
  const [form, setForm] = useState({ name: "", email: "", password: "", confirmPassword: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [resetUrl, setResetUrl] = useState("");

  const update = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }));
  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setNotice("");
    setBusy(true);
    try {
      if (mode === "register") {
        if (form.password !== form.confirmPassword) throw new Error("Your passwords do not match.");
        const result = await authRequest("register", {
          method: "POST",
          body: JSON.stringify({ name: form.name, email: form.email, password: form.password }),
        });
        onAuthenticated(result.user);
      } else if (mode === "login") {
        const result = await authRequest("login", {
          method: "POST",
          body: JSON.stringify({ email: form.email, password: form.password }),
        });
        onAuthenticated(result.user);
      } else if (mode === "forgot") {
        const result = await authRequest("forgot-password", {
          method: "POST",
          body: JSON.stringify({ email: form.email }),
        });
        setNotice(result.message);
        setResetUrl(result.development_reset_url ?? "");
      } else {
        if (form.password !== form.confirmPassword) throw new Error("Your passwords do not match.");
        const result = await authRequest("reset-password", {
          method: "POST",
          body: JSON.stringify({ token: resetToken, password: form.password }),
        });
        window.history.replaceState({}, "", window.location.pathname);
        onAuthenticated(result.user);
      }
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  };

  const titles = {
    login: ["Welcome back", "Sign in to continue your lab work."],
    register: ["Create your account", "Set up a personal space for your experiments."],
    forgot: ["Reset your password", "We’ll send a one-time reset link if the account exists."],
    reset: ["Choose a new password", "Use at least 10 characters for your new password."],
  };
  const [title, subtitle] = titles[mode];

  return <div className="auth-form-layout">
    <aside className="auth-form-aside"><Brand /><div className="auth-aside-copy"><span className="auth-eyebrow"><i /> YOUR WORKSPACE, YOUR PACE</span><h2>Every good result<br />starts with a <em>question.</em></h2><p>Pick up where you left off, record what you observe, and build understanding one experiment at a time.</p><div className="auth-aside-note"><Sparkles size={16} /><span>35 interactive experiments<br /><small>Across physics, engineering, chemistry, and computing</small></span></div></div><div className="auth-aside-footer">FIELDWORK <i>·</i> STUDENT LABORATORY</div></aside>
    <main className="auth-form-main">
      <div className="auth-form-top-actions"><button className="auth-back-link" onClick={() => onMode("landing")}><ArrowLeft size={15} /> Back to home</button><ThemeToggle theme={theme} onToggleTheme={onToggleTheme} /></div>
      <section className="auth-form-card">
        <div className="auth-form-icon">{mode === "forgot" || mode === "reset" ? <LockKeyhole size={19} /> : <Atom size={19} />}</div>
        <span className="auth-eyebrow">STUDENT ACCESS</span><h1>{title}</h1><p className="auth-form-subtitle">{subtitle}</p>
        {mode === "forgot" && notice && <div className="auth-notice"><Check size={16} /><span>{notice}{resetUrl && <a href={resetUrl}>Open development reset link <ArrowRight size={13} /></a>}</span></div>}
        {error && <div className="auth-error" role="alert">{error}</div>}
        {!(mode === "forgot" && notice && resetUrl) && <form onSubmit={submit} className="auth-form">
          {mode === "register" && <label>Full name<input value={form.name} onChange={update("name")} autoComplete="name" required minLength={2} maxLength={80} placeholder="e.g. Alex Morgan" /></label>}
          {mode !== "reset" && <label>Email address<span className="auth-input-wrap"><Mail size={15} /><input type="email" value={form.email} onChange={update("email")} autoComplete="email" required maxLength={254} placeholder="you@university.edu" /></span></label>}
          {(mode === "login" || mode === "register" || mode === "reset") && <label>Password<input type="password" value={form.password} onChange={update("password")} autoComplete={mode === "login" ? "current-password" : "new-password"} required minLength={mode === "login" ? 1 : 10} maxLength={128} placeholder={mode === "login" ? "Your password" : "At least 10 characters"} /></label>}
          {(mode === "register" || mode === "reset") && <label>Confirm password<input type="password" value={form.confirmPassword} onChange={update("confirmPassword")} autoComplete="new-password" required minLength={10} maxLength={128} placeholder="Enter your password again" /></label>}
          <button className="auth-primary-button auth-submit" disabled={busy}>{busy ? "Please wait…" : mode === "register" ? "Create student account" : mode === "login" ? "Sign in" : mode === "forgot" ? "Send reset link" : "Save new password"}<ArrowRight size={16} /></button>
        </form>}
        {mode === "login" && <div className="auth-form-links"><button onClick={() => { setError(""); setNotice(""); onMode("forgot"); }}>Forgot password?</button><span>New to Fieldwork? <button onClick={() => { setError(""); setNotice(""); onMode("register"); }}>Create account</button></span></div>}
        {mode === "register" && <p className="auth-switch-line">Already have an account? <button onClick={() => { setError(""); onMode("login"); }}>Sign in</button></p>}
        {(mode === "forgot" || mode === "reset") && <p className="auth-switch-line"><button onClick={() => { setError(""); setNotice(""); onMode("login"); }}>Return to sign in</button></p>}
        <div className="auth-privacy"><ShieldCheck size={13} /> Your account data stays in your private lab workspace.</div>
      </section>
    </main>
  </div>;
}

export default function AuthPages({ mode, onMode, onAuthenticated, onGuestAccess, onGuestBuilderAccess, onGuestLabsAccess, resetToken, theme, onToggleTheme }) {
  if (mode === "landing") return <LandingPage onMode={onMode} onGuestAccess={onGuestAccess} onGuestBuilderAccess={onGuestBuilderAccess} onGuestLabsAccess={onGuestLabsAccess} theme={theme} onToggleTheme={onToggleTheme} />;
  return <AuthForm key={mode} mode={mode} onMode={onMode} onAuthenticated={onAuthenticated} resetToken={resetToken} theme={theme} onToggleTheme={onToggleTheme} />;
}
