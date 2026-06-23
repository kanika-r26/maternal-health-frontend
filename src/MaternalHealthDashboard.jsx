import { useState, useEffect } from "react";

// ── Colour tokens ──────────────────────────────────────────────────
const C = {
  rose:    "#E8526A",
  peach:   "#F4A47A",
  mint:    "#5BBFA3",
  sky:     "#4FA8D5",
  gold:    "#E8C347",
  cream:   "#FDF6EE",
  ink:     "#1E1A2E",
  muted:   "#8B7FA0",
  card:    "#FFFFFF",
  border:  "#EDE8F5",
  low:     "#5BBFA3",
  mod:     "#E8C347",
  high:    "#E8526A",
};

const RISK_CONFIG = {
  Low:      { color: C.low,  bg: "#EBF9F5", icon: "💚", label: "Low Risk",      msg: "You're doing great! Keep monitoring regularly." },
  Moderate: { color: C.mod,  bg: "#FEF9E7", icon: "⚠️",  label: "Moderate Risk", msg: "Please schedule a doctor visit within 1 week." },
  High:     { color: C.high, bg: "#FEF0F0", icon: "🚨",  label: "High Risk",     msg: "Contact your doctor IMMEDIATELY." },
};

// ── API helpers (rule-based, no server needed for demo) ────────────
function analyzeRisk(profile, vitals) {
  let score = 0;
  if (vitals.systolicBp >= 140 || vitals.diastolicBp >= 90) score += 3;
  else if (vitals.systolicBp >= 130 || vitals.diastolicBp >= 80) score += 1;
  if (vitals.bloodSugar >= 11) score += 3;
  else if (vitals.bloodSugar >= 7) score += 1;
  if (profile.age < 18 || profile.age > 40) score += 2;
  else if (profile.age < 20 || profile.age > 35) score += 1;
  if (vitals.bodyTemp >= 38.5 || vitals.bodyTemp <= 36) score += 2;
  if (vitals.heartRate >= 110 || vitals.heartRate <= 55) score += 1;
  if (vitals.hemoglobin < 8) score += 3;
  else if (vitals.hemoglobin < 11) score += 1;
  if (profile.diabetes) score += 2;
  if (profile.hypertension) score += 2;

  const level = score >= 6 ? "High" : score >= 3 ? "Moderate" : "Low";
  const highP  = score >= 6 ? 0.80 : score >= 3 ? 0.20 : 0.05;
  const modP   = score >= 6 ? 0.15 : score >= 3 ? 0.70 : 0.10;
  const lowP   = 1 - highP - modP;
  const recommendations = {
    Low:      ["Continue light walking 30 min/day", "Log vitals weekly", "Take prenatal vitamins daily", "Eat iron & folate-rich foods"],
    Moderate: ["⚠️ Doctor visit within 1 week", "Monitor BP daily", "Reduce salt and sugar intake", "Log vitals every 2-3 days"],
    High:     ["🚨 Contact doctor immediately", "Go to hospital if unwell", "Monitor BP every few hours", "Strict bed rest recommended"],
  };
  return { level, score, probabilities: { Low: lowP, Moderate: modP, High: highP }, recommendations: recommendations[level] };
}

// ── Reusable UI pieces ─────────────────────────────────────────────
const Input = ({ label, type = "number", value, onChange, placeholder, unit, min, max, step }) => (
  <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
    <label style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color: C.muted }}>
      {label}{unit && <span style={{ color: C.rose, marginLeft: 4 }}>({unit})</span>}
    </label>
    <input
      type={type} value={value} onChange={e => onChange(e.target.value)}
      placeholder={placeholder} min={min} max={max} step={step}
      style={{
        padding: "10px 14px", borderRadius: 10, border: `1.5px solid ${C.border}`,
        fontSize: 15, background: C.cream, color: C.ink, outline: "none",
        fontFamily: "inherit", transition: "border .2s",
      }}
      onFocus={e => e.target.style.border = `1.5px solid ${C.rose}`}
      onBlur={e => e.target.style.border = `1.5px solid ${C.border}`}
    />
  </div>
);

const Toggle = ({ label, checked, onChange }) => (
  <div style={{ display: "flex", alignItems: "center", gap: 10, cursor: "pointer" }} onClick={() => onChange(!checked)}>
    <div style={{
      width: 42, height: 24, borderRadius: 12,
      background: checked ? C.rose : C.border,
      position: "relative", transition: "background .25s",
    }}>
      <div style={{
        position: "absolute", top: 3, left: checked ? 21 : 3,
        width: 18, height: 18, borderRadius: "50%", background: "#fff",
        transition: "left .25s", boxShadow: "0 1px 4px rgba(0,0,0,.15)",
      }} />
    </div>
    <span style={{ fontSize: 14, color: C.ink, fontWeight: 500 }}>{label}</span>
  </div>
);

const Tag = ({ text, active }) => (
  <span style={{
    padding: "4px 10px", borderRadius: 20, fontSize: 12, fontWeight: 600,
    background: active ? C.rose : C.border,
    color: active ? "#fff" : C.muted, cursor: "default",
  }}>{text}</span>
);

const ProgressBar = ({ label, value, max = 1, color }) => (
  <div style={{ marginBottom: 8 }}>
    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
      <span style={{ fontSize: 12, color: C.muted, fontWeight: 600 }}>{label}</span>
      <span style={{ fontSize: 12, fontWeight: 700, color }}>{Math.round(value * 100)}%</span>
    </div>
    <div style={{ height: 8, borderRadius: 4, background: C.border }}>
      <div style={{ height: "100%", width: `${value * 100}%`, borderRadius: 4, background: color, transition: "width .8s ease" }} />
    </div>
  </div>
);

// ── Mini trend sparkline ───────────────────────────────────────────
const Spark = ({ history }) => {
  if (history.length < 2) return null;
  const levels = { Low: 1, Moderate: 2, High: 3 };
  const vals = history.map(h => levels[h.level] || 1);
  const max = 3, min = 1, w = 80, h = 30;
  const pts = vals.map((v, i) => {
    const x = (i / (vals.length - 1)) * w;
    const y = h - ((v - min) / (max - min)) * h;
    return `${x},${y}`;
  }).join(" ");
  return (
    <svg width={w} height={h} style={{ display: "block" }}>
      <polyline points={pts} fill="none" stroke={C.rose} strokeWidth={2} strokeLinejoin="round" />
      {vals.map((v, i) => {
        const x = (i / (vals.length - 1)) * w;
        const y = h - ((v - min) / (max - min)) * h;
        return <circle key={i} cx={x} cy={y} r={3} fill={C.rose} />;
      })}
    </svg>
  );
};

// ── SCREENS ────────────────────────────────────────────────────────

function WelcomeScreen({ onStart }) {
  return (
    <div style={{ textAlign: "center", maxWidth: 480, margin: "0 auto", padding: "60px 24px" }}>
      <div style={{ fontSize: 64, marginBottom: 16 }}>🤱</div>
      <h1 style={{ fontSize: 32, fontWeight: 900, color: C.ink, margin: "0 0 8px", fontFamily: "'Georgia', serif", lineHeight: 1.2 }}>
        Maternal Health<br />
        <span style={{ color: C.rose }}>Risk Predictor</span>
      </h1>
      <p style={{ color: C.muted, fontSize: 15, lineHeight: 1.7, margin: "0 0 32px" }}>
        AI-powered health monitoring for expecting mothers. Enter your vitals daily to receive personalized risk assessments and care recommendations.
      </p>
      <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap", marginBottom: 40 }}>
        {["🔒 Private & Secure", "🤖 AI Powered", "📋 Doctor-Ready Reports"].map(f => (
          <span key={f} style={{ padding: "6px 14px", borderRadius: 20, background: C.cream, border: `1px solid ${C.border}`, fontSize: 13, color: C.ink, fontWeight: 600 }}>{f}</span>
        ))}
      </div>
      <button onClick={onStart} style={{
        padding: "16px 48px", background: `linear-gradient(135deg, ${C.rose}, ${C.peach})`,
        border: "none", borderRadius: 16, color: "#fff", fontSize: 16, fontWeight: 800,
        cursor: "pointer", boxShadow: `0 8px 24px ${C.rose}55`, letterSpacing: "0.03em",
      }}>
        Get Started →
      </button>
    </div>
  );
}

function ProfileScreen({ onSave }) {
  const [form, setForm] = useState({
    name: "", age: "", email: "", gestationalAge: "",
    pregnancies: "0", diabetes: false, hypertension: false,
  });

  const set = (k) => (v) => setForm(p => ({ ...p, [k]: v }));

  const valid = form.name && form.age && form.gestationalAge;

  return (
    <div style={{ maxWidth: 520, margin: "0 auto", padding: "32px 24px" }}>
      <h2 style={{ fontSize: 24, fontWeight: 900, color: C.ink, marginBottom: 6, fontFamily: "'Georgia', serif" }}>
        Create Your Profile
      </h2>
      <p style={{ color: C.muted, fontSize: 14, marginBottom: 28 }}>Tell us about yourself so we can personalise your risk assessment.</p>

      <div style={{ display: "grid", gap: 16 }}>
        <Input label="Full Name" type="text" value={form.name} onChange={set("name")} placeholder="e.g. Priya Sharma" />
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
          <Input label="Your Age" value={form.age} onChange={set("age")} placeholder="28" min={14} max={55} unit="years" />
          <Input label="Pregnancy Week" value={form.gestationalAge} onChange={set("gestationalAge")} placeholder="20" min={0} max={42} unit="weeks" />
        </div>
        <Input label="Email (optional)" type="email" value={form.email} onChange={set("email")} placeholder="priya@example.com" />
        <Input label="Previous Pregnancies" value={form.pregnancies} onChange={set("pregnancies")} placeholder="0" min={0} max={10} />

        <div style={{ background: C.cream, borderRadius: 14, padding: "16px 20px", border: `1px solid ${C.border}`, display: "flex", flexDirection: "column", gap: 14 }}>
          <p style={{ margin: 0, fontSize: 12, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color: C.muted }}>Medical History</p>
          <Toggle label="I have / had Diabetes" checked={form.diabetes} onChange={set("diabetes")} />
          <Toggle label="I have / had Hypertension" checked={form.hypertension} onChange={set("hypertension")} />
        </div>

        <button
          onClick={() => valid && onSave(form)}
          disabled={!valid}
          style={{
            padding: "14px", background: valid ? `linear-gradient(135deg, ${C.rose}, ${C.peach})` : C.border,
            border: "none", borderRadius: 14, color: valid ? "#fff" : C.muted,
            fontSize: 15, fontWeight: 800, cursor: valid ? "pointer" : "not-allowed",
            boxShadow: valid ? `0 6px 20px ${C.rose}44` : "none", transition: "all .2s",
          }}>
          Save Profile & Continue →
        </button>
      </div>
    </div>
  );
}

function VitalsScreen({ profile, history, onSubmit }) {
  const SYMPTOM_LIST = ["Headache", "Swelling", "Blurred vision", "Nausea", "Dizziness", "Abdominal pain", "Fatigue", "Chest pain"];
  const [form, setForm] = useState({
    systolicBp: "", diastolicBp: "", bloodSugar: "",
    bodyTemp: "", heartRate: "", hemoglobin: "",
  });
  const [symptoms, setSymptoms] = useState([]);
  const [loading, setLoading] = useState(false);

  const set = (k) => (v) => setForm(p => ({ ...p, [k]: v }));
  const toggleSymptom = (s) => setSymptoms(p => p.includes(s) ? p.filter(x => x !== s) : [...p, s]);

  const allFilled = Object.values(form).every(v => v !== "");

  const handleSubmit = async () => {
    if (!allFilled) return;
    setLoading(true);
    const vitals = { ...form, symptoms };
    Object.keys(vitals).forEach(k => {
      if (k !== "symptoms") vitals[k] = parseFloat(vitals[k]);
    });
    try {
      // Try backend first — saves to Supabase
      const res = await fetch("http://127.0.0.1:8000/vitals/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          user_id: profile.user_id,
          systolic_bp: vitals.systolicBp,
          diastolic_bp: vitals.diastolicBp,
          blood_sugar: vitals.bloodSugar,
          body_temp: vitals.bodyTemp,
          heart_rate: parseInt(vitals.heartRate),
          hemoglobin: vitals.hemoglobin,
          symptoms: symptoms
        })
      });
      const data = await res.json();
      const result = {
        level: data.risk_level,
        probabilities: data.probabilities || { Low: 0.1, Moderate: 0.1, High: 0.1 },
        recommendations: data.recommendations || []
      };
      onSubmit({ vitals, result, timestamp: new Date().toISOString() });
    } catch (err) {
      // Fallback to local logic if backend unreachable
      const result = analyzeRisk(profile, vitals);
      onSubmit({ vitals, result, timestamp: new Date().toISOString() });
    }
    setLoading(false);
  };

  return (
    <div style={{ maxWidth: 520, margin: "0 auto", padding: "24px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 24 }}>
        <div>
          <h2 style={{ fontSize: 22, fontWeight: 900, color: C.ink, margin: 0, fontFamily: "'Georgia', serif" }}>Daily Vitals</h2>
          <p style={{ color: C.muted, fontSize: 13, margin: "4px 0 0" }}>Week {profile.gestationalAge} · {profile.name}</p>
        </div>
        {history.length > 0 && (
          <div style={{ textAlign: "right" }}>
            <p style={{ fontSize: 11, color: C.muted, margin: "0 0 4px", fontWeight: 700 }}>TREND</p>
            <Spark history={history} />
          </div>
        )}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 12 }}>
        <Input label="Systolic BP" value={form.systolicBp} onChange={set("systolicBp")} placeholder="120" unit="mmHg" min={60} max={200} />
        <Input label="Diastolic BP" value={form.diastolicBp} onChange={set("diastolicBp")} placeholder="80" unit="mmHg" min={40} max={130} />
        <Input label="Blood Sugar" value={form.bloodSugar} onChange={set("bloodSugar")} placeholder="5.5" unit="mmol/L" step={0.1} min={1} max={20} />
        <Input label="Body Temp" value={form.bodyTemp} onChange={set("bodyTemp")} placeholder="37.0" unit="°C" step={0.1} min={34} max={42} />
        <Input label="Heart Rate" value={form.heartRate} onChange={set("heartRate")} placeholder="75" unit="bpm" min={40} max={160} />
        <Input label="Hemoglobin" value={form.hemoglobin} onChange={set("hemoglobin")} placeholder="12.5" unit="g/dL" step={0.1} min={4} max={20} />
      </div>

      <div style={{ marginBottom: 20 }}>
        <p style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color: C.muted, marginBottom: 10 }}>Symptoms (select all that apply)</p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          {SYMPTOM_LIST.map(s => (
            <span key={s} onClick={() => toggleSymptom(s)} style={{
              padding: "6px 12px", borderRadius: 20, fontSize: 12, fontWeight: 600, cursor: "pointer",
              background: symptoms.includes(s) ? C.rose : C.cream,
              color: symptoms.includes(s) ? "#fff" : C.muted,
              border: `1.5px solid ${symptoms.includes(s) ? C.rose : C.border}`,
              transition: "all .15s",
            }}>{s}</span>
          ))}
        </div>
      </div>

      <button
        onClick={handleSubmit}
        disabled={!allFilled || loading}
        style={{
          width: "100%", padding: "15px", borderRadius: 14, border: "none",
          background: allFilled ? `linear-gradient(135deg, ${C.rose}, ${C.peach})` : C.border,
          color: allFilled ? "#fff" : C.muted,
          fontSize: 16, fontWeight: 800, cursor: allFilled ? "pointer" : "not-allowed",
          boxShadow: allFilled ? `0 6px 20px ${C.rose}44` : "none", transition: "all .2s",
        }}>
        {loading ? "🤖 Analysing…" : "Get AI Risk Assessment →"}
      </button>
    </div>
  );
}

function ResultScreen({ result, vitals, profile, onBack, onNewEntry }) {
  // Normalize risk level so backend variations ("high risk", "High", etc.) always match
  const normalizeLevel = (lvl) => {
    const s = String(lvl || "").toLowerCase();
    if (s.includes("high")) return "High";
    if (s.includes("mid") || s.includes("moderate")) return "Moderate";
    if (s.includes("low")) return "Low";
    return "Low";
  };
  const level = normalizeLevel(result.level);
  const cfg = RISK_CONFIG[level];
  const probs = result.probabilities || { Low: 0.33, Moderate: 0.33, High: 0.34 };
  const recs = result.recommendations && result.recommendations.length > 0
    ? result.recommendations
    : ["No specific recommendations available."];
  return (
    <div style={{ maxWidth: 520, margin: "0 auto", padding: "24px" }}>
      {/* Risk banner */}
      <div style={{
        borderRadius: 20, padding: "24px", background: cfg.bg,
        border: `2px solid ${cfg.color}33`, marginBottom: 20, textAlign: "center",
      }}>
        <div style={{ fontSize: 48, marginBottom: 8 }}>{cfg.icon}</div>
        <h2 style={{ margin: "0 0 6px", fontSize: 26, fontWeight: 900, color: cfg.color, fontFamily: "'Georgia', serif" }}>
          {cfg.label}
        </h2>
        <p style={{ margin: 0, color: C.muted, fontSize: 14 }}>{cfg.msg}</p>
      </div>

      {/* Probabilities */}
      <div style={{ background: C.card, borderRadius: 16, padding: "20px", border: `1px solid ${C.border}`, marginBottom: 16 }}>
        <h3 style={{ margin: "0 0 16px", fontSize: 13, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.08em", color: C.muted }}>Risk Breakdown</h3>
        <ProgressBar label="Low Risk" value={probs.Low || 0} color={C.low} />
        <ProgressBar label="Moderate Risk" value={probs.Moderate || 0} color={C.mod} />
        <ProgressBar label="High Risk" value={probs.High || 0} color={C.high} />
      </div>

      {/* Vitals summary */}
      <div style={{ background: C.card, borderRadius: 16, padding: "20px", border: `1px solid ${C.border}`, marginBottom: 16 }}>
        <h3 style={{ margin: "0 0 14px", fontSize: 13, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.08em", color: C.muted }}>Today's Vitals</h3>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10 }}>
          {[
            { label: "BP", val: `${vitals.systolicBp}/${vitals.diastolicBp}`, unit: "mmHg" },
            { label: "Sugar", val: vitals.bloodSugar, unit: "mmol/L" },
            { label: "Temp", val: vitals.bodyTemp, unit: "°C" },
            { label: "Heart", val: vitals.heartRate, unit: "bpm" },
            { label: "Hgb", val: vitals.hemoglobin, unit: "g/dL" },
          ].map(({ label, val, unit }) => (
            <div key={label} style={{ textAlign: "center", padding: "10px 6px", background: C.cream, borderRadius: 12 }}>
              <p style={{ margin: 0, fontSize: 10, color: C.muted, fontWeight: 700, textTransform: "uppercase" }}>{label}</p>
              <p style={{ margin: "4px 0 0", fontSize: 16, fontWeight: 900, color: C.ink }}>{val}</p>
              <p style={{ margin: 0, fontSize: 10, color: C.muted }}>{unit}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Recommendations */}
      <div style={{ background: C.card, borderRadius: 16, padding: "20px", border: `1px solid ${C.border}`, marginBottom: 24 }}>
        <h3 style={{ margin: "0 0 14px", fontSize: 13, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.08em", color: C.muted }}>Care Recommendations</h3>
        {recs.map((r, i) => (
          <div key={i} style={{ display: "flex", gap: 10, marginBottom: 10, alignItems: "flex-start" }}>
            <span style={{ minWidth: 22, height: 22, borderRadius: "50%", background: `${cfg.color}22`, color: cfg.color, fontSize: 11, fontWeight: 800, display: "grid", placeItems: "center" }}>{i + 1}</span>
            <span style={{ fontSize: 14, color: C.ink, lineHeight: 1.5 }}>{r}</span>
          </div>
        ))}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
        <button onClick={onBack} style={{
          padding: "12px", borderRadius: 12, border: `2px solid ${C.border}`,
          background: "transparent", color: C.muted, fontSize: 14, fontWeight: 700, cursor: "pointer",
        }}>← Back</button>
        <button onClick={onNewEntry} style={{
          padding: "12px", borderRadius: 12, border: "none",
          background: `linear-gradient(135deg, ${C.rose}, ${C.peach})`,
          color: "#fff", fontSize: 14, fontWeight: 800, cursor: "pointer",
        }}>Log Again ↺</button>
      </div>
    </div>
  );
}

function HistoryScreen({ history, profile }) {
  if (history.length === 0) {
    return (
      <div style={{ textAlign: "center", padding: "60px 24px" }}>
        <div style={{ fontSize: 48, marginBottom: 12 }}>📋</div>
        <p style={{ color: C.muted, fontSize: 16 }}>No assessments yet. Log your first vitals!</p>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 520, margin: "0 auto", padding: "24px" }}>
      <h2 style={{ fontSize: 22, fontWeight: 900, color: C.ink, margin: "0 0 20px", fontFamily: "'Georgia', serif" }}>
        Assessment History
      </h2>
      {history.map((entry, i) => {
        const cfg = RISK_CONFIG[entry.result.level];
        const d = new Date(entry.timestamp);
        return (
          <div key={i} style={{
            background: C.card, borderRadius: 16, padding: "16px 20px",
            border: `1.5px solid ${cfg.color}44`, marginBottom: 12,
            borderLeft: `4px solid ${cfg.color}`,
          }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <span style={{ fontSize: 20 }}>{cfg.icon}</span>
                <span style={{ fontWeight: 800, color: cfg.color, fontSize: 15 }}>{cfg.label}</span>
              </div>
              <span style={{ fontSize: 12, color: C.muted }}>{d.toLocaleDateString()} {d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
            </div>
            <div style={{ display: "flex", gap: 12, marginTop: 10, flexWrap: "wrap" }}>
              {[
                `BP: ${entry.vitals.systolicBp}/${entry.vitals.diastolicBp}`,
                `Sugar: ${entry.vitals.bloodSugar}`,
                `HR: ${entry.vitals.heartRate}`,
                `Hgb: ${entry.vitals.hemoglobin}`,
              ].map(t => (
                <span key={t} style={{ fontSize: 12, color: C.muted, background: C.cream, padding: "3px 8px", borderRadius: 8, fontWeight: 600 }}>{t}</span>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ── Nav bar ────────────────────────────────────────────────────────
function NavBar({ screen, setScreen, hasProfile, history }) {
  const items = [
    { id: "vitals",  icon: "🩺", label: "Vitals" },
    { id: "history", icon: "📋", label: "History", badge: history.length },
    { id: "profile", icon: "👤", label: "Profile" },
  ];
  return (
    <nav style={{
      position: "fixed", bottom: 0, left: 0, right: 0,
      background: C.card, borderTop: `1px solid ${C.border}`,
      display: "flex", justifyContent: "space-around",
      padding: "10px 0 max(10px, env(safe-area-inset-bottom))",
      zIndex: 100,
    }}>
      {items.map(({ id, icon, label, badge }) => (
        <button key={id} onClick={() => hasProfile && setScreen(id)} style={{
          background: "none", border: "none", cursor: hasProfile ? "pointer" : "default",
          display: "flex", flexDirection: "column", alignItems: "center", gap: 2,
          opacity: hasProfile ? 1 : 0.35, position: "relative",
        }}>
          <span style={{ fontSize: 22 }}>{icon}</span>
          <span style={{
            fontSize: 10, fontWeight: 700, letterSpacing: "0.05em",
            color: screen === id ? C.rose : C.muted,
          }}>{label}</span>
          {badge > 0 && (
            <span style={{
              position: "absolute", top: -2, right: -4, background: C.rose, color: "#fff",
              fontSize: 9, fontWeight: 900, borderRadius: "50%",
              width: 16, height: 16, display: "grid", placeItems: "center",
            }}>{badge}</span>
          )}
        </button>
      ))}
    </nav>
  );
}

// ── Root App ───────────────────────────────────────────────────────
export default function App() {
  const [screen, setScreen] = useState("welcome");
  const [profile, setProfile] = useState(null);
  const [history, setHistory] = useState([]);
  const [lastResult, setLastResult] = useState(null);

  const handleSaveProfile = async (p) => {
    const baseProfile = {
      ...p,
      age: parseInt(p.age),
      gestationalAge: parseInt(p.gestationalAge),
      pregnancies: parseInt(p.pregnancies)
    };
    try {
      const res = await fetch("http://127.0.0.1:8000/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: baseProfile.name,
          age: baseProfile.age,
          email: baseProfile.email && baseProfile.email.trim() !== ""
            ? baseProfile.email
            : `user${Date.now()}@temp.com`,
          gestational_age: baseProfile.gestationalAge,
          pregnancies: baseProfile.pregnancies,
          diabetes: baseProfile.diabetes,
          hypertension_history: baseProfile.hypertension
        })
      });
      const data = await res.json();
      setProfile({ ...baseProfile, user_id: data.user_id || null });
    } catch (err) {
      // Fallback — app still works locally even if backend is down
      setProfile({ ...baseProfile, user_id: null });
    }
    setScreen("vitals");
  };

  const handleVitalsSubmit = (entry) => {
    setLastResult(entry);
    setHistory(h => [entry, ...h]);
    setScreen("result");
  };

  const mainStyle = {
    minHeight: "100dvh",
    background: `radial-gradient(ellipse at top left, #FFE8EE 0%, ${C.cream} 40%, #EBF5FF 100%)`,
    fontFamily: "'Nunito', 'Segoe UI', sans-serif",
    paddingBottom: screen !== "welcome" && screen !== "onboard" ? 72 : 0,
  };

  return (
    <div style={mainStyle}>
      {/* Google Font */}
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Nunito:wght@400;600;700;800;900&display=swap');* { box-sizing: border-box; } input::-webkit-inner-spin-button { -webkit-appearance: none; }`}</style>

      {/* Header */}
      {screen !== "welcome" && screen !== "onboard" && (
        <header style={{
          position: "sticky", top: 0, background: `${C.card}ee`, backdropFilter: "blur(12px)",
          borderBottom: `1px solid ${C.border}`, padding: "14px 24px",
          display: "flex", justifyContent: "space-between", alignItems: "center", zIndex: 99,
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ fontSize: 22 }}>🤱</span>
            <span style={{ fontWeight: 900, color: C.rose, fontSize: 16, letterSpacing: "-0.02em" }}>MamaHealth AI</span>
          </div>
          {profile && (
            <span style={{ fontSize: 13, color: C.muted, fontWeight: 700 }}>
              Wk {profile.gestationalAge} · {profile.name.split(" ")[0]}
            </span>
          )}
        </header>
      )}

      {/* Screens */}
      {screen === "welcome" && <WelcomeScreen onStart={() => setScreen("onboard")} />}
      {screen === "onboard" && <ProfileScreen onSave={handleSaveProfile} />}
      {screen === "vitals" && <VitalsScreen profile={profile} history={history} onSubmit={handleVitalsSubmit} />}
      {screen === "result" && lastResult && (
        <ResultScreen
          result={lastResult.result}
          vitals={lastResult.vitals}
          profile={profile}
          onBack={() => setScreen("vitals")}
          onNewEntry={() => setScreen("vitals")}
        />
      )}
      {screen === "history" && <HistoryScreen history={history} profile={profile} />}
      {screen === "profile" && profile && (
        <div style={{ maxWidth: 520, margin: "0 auto", padding: "24px" }}>
          <h2 style={{ fontSize: 22, fontWeight: 900, color: C.ink, margin: "0 0 20px", fontFamily: "'Georgia', serif" }}>Your Profile</h2>
          <div style={{ background: C.card, borderRadius: 20, padding: "24px", border: `1px solid ${C.border}` }}>
            <div style={{ display: "grid", gap: 14 }}>
              {[
                { label: "Name", val: profile.name },
                { label: "Age", val: `${profile.age} years` },
                { label: "Pregnancy Week", val: `Week ${profile.gestationalAge}` },
                { label: "Previous Pregnancies", val: profile.pregnancies },
                { label: "Diabetes", val: profile.diabetes ? "Yes" : "No" },
                { label: "Hypertension History", val: profile.hypertension ? "Yes" : "No" },
              ].map(({ label, val }) => (
                <div key={label} style={{ display: "flex", justifyContent: "space-between", paddingBottom: 12, borderBottom: `1px solid ${C.border}` }}>
                  <span style={{ fontSize: 13, color: C.muted, fontWeight: 700 }}>{label}</span>
                  <span style={{ fontSize: 14, color: C.ink, fontWeight: 800 }}>{val}</span>
                </div>
              ))}
            </div>
            <button onClick={() => setScreen("onboard")} style={{
              marginTop: 20, width: "100%", padding: "12px", borderRadius: 12,
              border: `2px solid ${C.rose}`, background: "transparent",
              color: C.rose, fontSize: 14, fontWeight: 800, cursor: "pointer",
            }}>Edit Profile</button>
          </div>
        </div>
      )}

      {/* Bottom Nav */}
      {screen !== "welcome" && screen !== "onboard" && (
        <NavBar screen={screen} setScreen={setScreen} hasProfile={!!profile} history={history} />
      )}
    </div>
  );
}
