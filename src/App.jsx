import { useState, useEffect, useRef } from "react";

// ─── Simple Design System tokens (dark mode) ──────────────────────────────────
const T = {
  // Backgrounds
  bgDefault:    "#1e1e1e",   // Background/Default/Default
  bgSurface:    "#2c2c2c",   // Background/Default/Secondary
  bgHover:      "#383838",   // Background/Default/Default Hover
  bgSubtle:     "#444444",   // Background/Default/Tertiary
  bgPositive:   "#008043",   // Background/Positive/Default
  bgBrand:      "#f5f5f5",   // Background/Brand/Default (dark inverted)
  bgDisabled:   "#383838",   // Background/Disabled/Default

  // Text
  textPrimary:   "#ffffff",  // Text/Default/Default
  textSecondary: "#e3e3e3",  // Text/Neutral/Default
  textTertiary:  "#b2b2b2",  // Text/Neutral/Tertiary
  textDisabled:  "#757575",  // Text/Disabled/Default
  textPositive:  "#cff7d3",  // Text/Positive/Default
  textBrand:     "#f5f5f5",  // Text/Brand/Default

  // Borders
  borderDefault:   "#444444", // Border/Default/Default
  borderSecondary: "#757575", // Border/Default/Secondary
  borderPositive:  "#008043", // Border/Positive/Default

  // Category accent colours (SDS primitives)
  catMorning: "#e5a000",   // Yellow/500
  catWorkout: "#ec221f",   // Red/500
  catStudy:   "#3f81ea",   // Blue/500
  catWork:    "#949494",   // Slate/500
  catSleep:   "#2a61ba",   // Blue/700
  catCustom:  "#14ae5c",   // Green/500

  // Spacing (SDS Size tokens)
  sp1: 4,   // Space/100
  sp2: 8,   // Space/200
  sp3: 12,  // Space/300
  sp4: 16,  // Space/400
  sp6: 24,  // Space/600
  sp8: 32,  // Space/800
  sp12: 48, // Space/1200

  // Radius (SDS Size tokens)
  rSm:  4,    // Radius/100
  rMd:  8,    // Radius/200
  rLg:  16,   // Radius/400
  rFull: 9999, // Radius/Full

  // Typography (Inter, SDS scale)
  fontSans: "'Inter', system-ui, sans-serif",
  szHero:   48,  // Title Page
  szHeading: 24, // Heading
  szSubhead: 20, // Subheading
  szBody:    16, // Body Base
  szSmall:   14, // Body Small
};

// ─── App constants ────────────────────────────────────────────────────────────
const CATS = {
  morning: { label: "Morning",  emoji: "🌅", color: T.catMorning },
  workout: { label: "Workout",  emoji: "💪", color: T.catWorkout },
  study:   { label: "Study",    emoji: "📚", color: T.catStudy   },
  work:    { label: "Work",     emoji: "💼", color: T.catWork    },
  sleep:   { label: "Sleep",    emoji: "😴", color: T.catSleep   },
  custom:  { label: "Custom",   emoji: "⚡", color: T.catCustom  },
};

const DAYS = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];

const LEVELS = [
  { name: "Rookie",   xp: 0    },
  { name: "Explorer", xp: 200  },
  { name: "Warrior",  xp: 500  },
  { name: "Champion", xp: 1000 },
  { name: "Legend",   xp: 2000 },
  { name: "GOD MODE", xp: 5000 },
];

const BADGES_DEF = [
  { id: "first_step",    emoji: "👣", name: "First Step",    desc: "Complete your first habit"      },
  { id: "on_fire",       emoji: "🔥", name: "On Fire",       desc: "Hit a 3-day streak"             },
  { id: "week_warrior",  emoji: "⚔️",  name: "Week Warrior",  desc: "Hit a 7-day streak"             },
  { id: "iron_will",     emoji: "🦾", name: "Iron Will",     desc: "Hit a 14-day streak"            },
  { id: "perfectionist", emoji: "💯", name: "Perfectionist", desc: "Complete ALL habits in one day" },
  { id: "early_bird",    emoji: "🌅", name: "Early Bird",    desc: "Complete morning routine"       },
  { id: "level_2",       emoji: "⭐", name: "Rising Star",   desc: "Reach Level 2"                 },
  { id: "champion",      emoji: "🏆", name: "Champion",      desc: "Reach Level 5"                 },
];

const QUOTES = [
  ["A new day, a fresh shot at greatness.", "Every legend starts with day one."],
  ["Great start — keep the momentum going.", "Progress is progress, no matter how small."],
  ["Halfway there. This is where it counts.", "More done than left. Finish strong."],
  ["So close. Don't stop now.", "One more push. You've got this."],
  ["Perfect day. Absolutely flawless.", "You crushed every single one today."],
];

function getQuote(pct) {
  const i = pct === 0 ? 0 : pct <= 33 ? 1 : pct <= 66 ? 2 : pct < 100 ? 3 : 4;
  const arr = QUOTES[i];
  return arr[Math.floor(Math.random() * arr.length)];
}

function todayKey() { return new Date().toISOString().split("T")[0]; }
function todayDay() { return DAYS[new Date().getDay()]; }
function formatDate() {
  return new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
}

function getLevelIdx(xp) {
  let lv = 0;
  for (let i = LEVELS.length - 1; i >= 0; i--) {
    if (xp >= LEVELS[i].xp) { lv = i; break; }
  }
  return lv;
}

function xpMeta(xp) {
  const lv  = getLevelIdx(xp);
  const cur = LEVELS[lv].xp;
  const nxt = LEVELS[lv + 1]?.xp ?? cur + 1000;
  return { lv, name: LEVELS[lv].name, pct: Math.round(((xp - cur) / (nxt - cur)) * 100), xpToNext: nxt - xp };
}

const DEFAULT_HABITS = [
  { id: "dh1", name: "Morning Routine", category: "morning", frequency: "daily",                         streak: 0, lastDone: null },
  { id: "dh2", name: "Workout Session", category: "workout", frequency: ["Mon","Wed","Fri"],             streak: 0, lastDone: null },
  { id: "dh3", name: "Study 1 Hour",    category: "study",   frequency: "daily",                         streak: 0, lastDone: null },
  { id: "dh4", name: "Work Tasks",      category: "work",    frequency: ["Mon","Tue","Wed","Thu","Fri"], streak: 0, lastDone: null },
  { id: "dh5", name: "Sleep by 11pm",   category: "sleep",   frequency: "daily",                         streak: 0, lastDone: null },
];

// ─── Shared micro-components ──────────────────────────────────────────────────
function Pill({ children, color, bg, style = {} }) {
  return (
    <span style={{
      display: "inline-flex", alignItems: "center",
      padding: `${T.sp1}px ${T.sp2}px`,
      borderRadius: T.rFull,
      fontSize: 11, fontWeight: 600, lineHeight: 1,
      color: color ?? T.textTertiary,
      background: bg ?? T.bgSubtle,
      ...style,
    }}>
      {children}
    </span>
  );
}

function CategoryDot({ cat }) {
  const c = CATS[cat] ?? CATS.custom;
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", justifyContent: "center",
      width: 36, height: 36, borderRadius: T.rMd,
      background: c.color + "1a",   // 10% tint
      fontSize: 18, flexShrink: 0,
    }}>
      {c.emoji}
    </span>
  );
}

// ─── Main App ─────────────────────────────────────────────────────────────────
export default function App() {
  const [data, setData]         = useState(null);
  const [tab, setTab]           = useState("today");
  const [quote, setQuote]       = useState("");
  const [popXP, setPopXP]       = useState(null);
  const [newBadge, setNewBadge] = useState(null);
  const [addOpen, setAddOpen]   = useState(false);
  const [form, setForm]         = useState({ name: "", category: "custom", freq: "daily", days: [] });
  const prevPct                 = useRef(-1);

  // Load Inter
  useEffect(() => {
    const link = document.createElement("link");
    link.rel  = "stylesheet";
    link.href = "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap";
    document.head.appendChild(link);
    return () => document.head.removeChild(link);
  }, []);

  // Load data
  useEffect(() => {
    (async () => {
      try {
        const res = await window.storage.get("rr_v3");
        setData(JSON.parse(res.value));
      } catch {
        const init = { habits: DEFAULT_HABITS, xp: 0, badges: [], logs: {} };
        setData(init);
        try { await window.storage.set("rr_v3", JSON.stringify(init)); } catch {}
      }
    })();
  }, []);

  async function persist(newData) {
    setData(newData);
    try { await window.storage.set("rr_v3", JSON.stringify(newData)); } catch {}
  }

  const tKey = todayKey();
  const tDay = todayDay();

  const todayHabits    = data ? data.habits.filter(h => h.frequency === "daily" || (Array.isArray(h.frequency) && h.frequency.includes(tDay))) : [];
  const doneTodayIds   = data ? (data.logs[tKey] || []) : [];
  const doneTodayCount = todayHabits.filter(h => doneTodayIds.includes(h.id)).length;
  const pct = todayHabits.length ? Math.round((doneTodayCount / todayHabits.length) * 100) : 0;

  useEffect(() => {
    if (data && pct !== prevPct.current) {
      setQuote(getQuote(pct));
      prevPct.current = pct;
    }
  }, [pct, data]);

  async function toggleHabit(h) {
    if (!data) return;
    const log     = data.logs[tKey] || [];
    const wasDone = log.includes(h.id);
    const newLog  = wasDone ? log.filter(id => id !== h.id) : [...log, h.id];
    let newXP     = Math.max(0, data.xp + (wasDone ? -20 : 20));
    let newBadges = [...data.badges];
    let newHabits = data.habits.map(hab => {
      if (hab.id !== h.id || wasDone) return hab;
      const yest = new Date(); yest.setDate(yest.getDate() - 1);
      const yKey  = yest.toISOString().split("T")[0];
      const streak = hab.lastDone === yKey ? hab.streak + 1 : 1;
      newXP += Math.min(streak * 5, 50);
      return { ...hab, streak, lastDone: tKey };
    });

    if (!wasDone) {
      const updH   = newHabits.find(x => x.id === h.id);
      const earned = [];
      const award  = (id) => { if (!newBadges.includes(id)) { newBadges.push(id); earned.push(id); } };
      award("first_step");
      if (updH.streak >= 3)  award("on_fire");
      if (updH.streak >= 7)  award("week_warrior");
      if (updH.streak >= 14) award("iron_will");
      if (h.category === "morning") award("early_bird");
      if (newLog.length === todayHabits.length && todayHabits.length > 0) award("perfectionist");
      const lv = getLevelIdx(newXP);
      if (lv >= 1) award("level_2");
      if (lv >= 4) award("champion");
      if (earned.length > 0) {
        const def = BADGES_DEF.find(b => b.id === earned[earned.length - 1]);
        if (def) { setNewBadge(def); setTimeout(() => setNewBadge(null), 3000); }
      }
      setPopXP(h.id);
      setTimeout(() => setPopXP(null), 1200);
    }

    await persist({ ...data, habits: newHabits, xp: newXP, badges: newBadges, logs: { ...data.logs, [tKey]: newLog } });
  }

  async function addHabit() {
    if (!form.name.trim() || !data) return;
    const hab = {
      id: "h" + Date.now(),
      name: form.name.trim(),
      category: form.category,
      frequency: form.freq === "specific" ? form.days : "daily",
      streak: 0,
      lastDone: null,
    };
    await persist({ ...data, habits: [...data.habits, hab] });
    setForm({ name: "", category: "custom", freq: "daily", days: [] });
    setAddOpen(false);
  }

  async function deleteHabit(id) {
    if (!data) return;
    await persist({ ...data, habits: data.habits.filter(h => h.id !== id) });
  }

  const xi = data ? xpMeta(data.xp) : { lv: 0, name: "Rookie", pct: 0, xpToNext: 200 };

  // ─── Loading ───────────────────────────────────────────────────────────────
  if (!data) return (
    <div style={{
      display: "flex", alignItems: "center", justifyContent: "center",
      height: "100vh", background: T.bgDefault, color: T.textPrimary,
      fontFamily: T.fontSans, flexDirection: "column", gap: T.sp4,
    }}>
      <style>{`@keyframes spin { to { transform: rotate(360deg) } }`}</style>
      <div style={{ fontSize: 36, animation: "spin 1s linear infinite" }}>⟳</div>
      <div style={{ fontSize: T.szBody, fontWeight: 600, color: T.textSecondary }}>Loading RoutineRise…</div>
    </div>
  );

  // ─── Render ────────────────────────────────────────────────────────────────
  return (
    <div style={{
      fontFamily: T.fontSans,
      background: T.bgDefault,
      minHeight: "100vh",
      color: T.textPrimary,
      maxWidth: 430,
      margin: "0 auto",
      position: "relative",
      overflowX: "hidden",
    }}>
      <style>{`
        @keyframes popUp   { 0%{opacity:1;transform:translateY(-50%) scale(1)} 80%{opacity:1;transform:translateY(-70%) scale(1.1)} 100%{opacity:0;transform:translateY(-90%) scale(0.9)} }
        @keyframes checkIn { 0%{transform:scale(0.6)} 60%{transform:scale(1.1)} 100%{transform:scale(1)} }
        @keyframes slideIn { 0%{transform:translateY(-12px);opacity:0} 100%{transform:translateY(0);opacity:1} }
        @keyframes badgeIn { 0%{transform:translateX(110%)} 12%{transform:translateX(0)} 88%{transform:translateX(0)} 100%{transform:translateX(110%)} }
        * { box-sizing: border-box; }
        ::-webkit-scrollbar { width: 0; }
        button { cursor: pointer; font-family: inherit; }
        button:active { transform: scale(0.97); }
        input { font-family: inherit; }
        input::placeholder { color: ${T.textDisabled}; }
      `}</style>

      {/* ── Badge toast ── */}
      {newBadge && (
        <div style={{
          position: "fixed", top: T.sp4, right: 0, zIndex: 999,
          background: T.bgSurface,
          border: `1px solid ${T.borderDefault}`,
          borderRadius: `${T.rLg}px 0 0 ${T.rLg}px`,
          padding: `${T.sp3}px ${T.sp6}px`,
          display: "flex", alignItems: "center", gap: T.sp3,
          animation: "badgeIn 3s ease forwards",
          boxShadow: `0 4px 24px rgba(0,0,0,0.4)`,
        }}>
          <span style={{ fontSize: 28 }}>{newBadge.emoji}</span>
          <div>
            <div style={{ fontSize: T.szSmall, fontWeight: 700, color: T.textPrimary }}>Badge Unlocked</div>
            <div style={{ fontSize: 12, color: T.textTertiary, marginTop: 2 }}>{newBadge.name}</div>
          </div>
        </div>
      )}

      {/* ── Header ── */}
      <header style={{
        padding: `${T.sp6}px ${T.sp6}px ${T.sp4}px`,
        borderBottom: `1px solid ${T.borderDefault}`,
        background: T.bgDefault,
      }}>
        {/* Top row */}
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: T.sp4 }}>
          <div>
            <h1 style={{
              margin: 0, fontSize: T.szHeading, fontWeight: 700,
              letterSpacing: "-0.5px", color: T.textPrimary,
            }}>
              RoutineRise
            </h1>
            <div style={{ fontSize: 12, color: T.textDisabled, marginTop: 2 }}>{formatDate()}</div>
          </div>
          <div style={{ textAlign: "right" }}>
            <Pill
              color={T.textBrand}
              bg={T.bgSubtle}
              style={{ fontWeight: 700, fontSize: 12 }}
            >
              Lv.{xi.lv + 1} · {xi.name}
            </Pill>
            <div style={{ fontSize: 11, color: T.textDisabled, marginTop: T.sp1 }}>
              {data.xp} XP · {xi.xpToNext} to next
            </div>
          </div>
        </div>

        {/* XP bar */}
        <div style={{ background: T.bgSubtle, borderRadius: T.rFull, height: 4, overflow: "hidden" }}>
          <div style={{
            height: "100%", width: xi.pct + "%",
            background: T.bgBrand,
            borderRadius: T.rFull,
            transition: "width 0.5s ease",
          }} />
        </div>
      </header>

      {/* ── Scroll area ── */}
      <div style={{ paddingBottom: 80 }}>

        {/* ════ TODAY ════ */}
        {tab === "today" && (
          <>
            {/* Progress card */}
            <div style={{
              margin: `${T.sp4}px ${T.sp6}px ${T.sp3}px`,
              borderRadius: T.rLg,
              padding: T.sp6,
              background: T.bgSurface,
              border: `1px solid ${T.borderDefault}`,
            }}>
              <div style={{ display: "flex", alignItems: "baseline", gap: T.sp3, marginBottom: T.sp3 }}>
                <span style={{
                  fontSize: T.szHero, fontWeight: 700, lineHeight: 1,
                  letterSpacing: "-2px",
                  color: pct === 100 ? T.textPositive : T.textPrimary,
                }}>
                  {pct}%
                </span>
                <div>
                  <div style={{ fontSize: T.szSmall, fontWeight: 600, color: T.textSecondary }}>Today's Progress</div>
                  <div style={{ fontSize: 12, color: T.textDisabled, marginTop: 2 }}>
                    {doneTodayCount} / {todayHabits.length} completed
                  </div>
                </div>
              </div>
              {/* Progress bar */}
              <div style={{ background: T.bgSubtle, borderRadius: T.rFull, height: 6, overflow: "hidden", marginBottom: T.sp3 }}>
                <div style={{
                  height: "100%",
                  width: pct + "%",
                  background: pct === 100 ? T.bgPositive : T.bgBrand,
                  borderRadius: T.rFull,
                  transition: "width 0.6s ease",
                }} />
              </div>
              <p style={{ margin: 0, fontSize: T.szSmall, color: T.textDisabled, fontStyle: "italic" }}>
                {quote}
              </p>
            </div>

            {/* Section label */}
            <div style={{
              fontSize: 11, fontWeight: 700, letterSpacing: "0.08em",
              color: T.textDisabled, textTransform: "uppercase",
              padding: `${T.sp2}px ${T.sp6}px`,
            }}>
              Habits
            </div>

            {todayHabits.length === 0 && (
              <div style={{ textAlign: "center", padding: `${T.sp12}px ${T.sp6}px`, color: T.textDisabled }}>
                <div style={{ fontSize: 32, marginBottom: T.sp3 }}>📋</div>
                <div style={{ fontSize: T.szSmall }}>No habits today. Add some in Habits tab.</div>
              </div>
            )}

            {todayHabits.map(h => {
              const cat    = CATS[h.category] ?? CATS.custom;
              const isDone = doneTodayIds.includes(h.id);
              return (
                <div
                  key={h.id}
                  onClick={() => toggleHabit(h)}
                  style={{
                    margin: `0 ${T.sp6}px ${T.sp2}px`,
                    borderRadius: T.rMd,
                    padding: `${T.sp3}px ${T.sp4}px`,
                    background: isDone ? T.bgPositive + "14" : T.bgSurface,
                    border: `1px solid ${isDone ? T.bgPositive : T.borderDefault}`,
                    display: "flex", alignItems: "center", gap: T.sp3,
                    cursor: "pointer",
                    transition: "border-color 0.15s, background 0.15s",
                    position: "relative", overflow: "hidden",
                  }}
                >
                  {/* Left accent bar */}
                  <div style={{
                    position: "absolute", left: 0, top: 0, bottom: 0, width: 3,
                    background: isDone ? T.bgPositive : cat.color,
                    borderRadius: `${T.rMd}px 0 0 ${T.rMd}px`,
                  }} />

                  <CategoryDot cat={h.category} />

                  <div style={{ flex: 1, minWidth: 0, marginLeft: 2 }}>
                    <div style={{
                      fontSize: T.szBody, fontWeight: 600,
                      color: isDone ? T.textDisabled : T.textPrimary,
                      textDecoration: isDone ? "line-through" : "none",
                      whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
                    }}>
                      {h.name}
                    </div>
                    <div style={{ display: "flex", gap: T.sp2, marginTop: 3, alignItems: "center" }}>
                      <span style={{ fontSize: 12, color: cat.color, fontWeight: 600 }}>{cat.label}</span>
                      {h.streak > 0 && (
                        <span style={{ fontSize: 12, color: T.textDisabled }}>· 🔥 {h.streak}d</span>
                      )}
                    </div>
                  </div>

                  {/* Checkmark */}
                  <div style={{
                    width: 24, height: 24, borderRadius: T.rFull, flexShrink: 0,
                    background: isDone ? T.bgPositive : "transparent",
                    border: `1.5px solid ${isDone ? T.bgPositive : T.borderSecondary}`,
                    display: "flex", alignItems: "center", justifyContent: "center",
                    fontSize: 13, color: "#fff", fontWeight: 700,
                    transition: "all 0.2s",
                    animation: isDone ? "checkIn 0.25s ease" : "none",
                  }}>
                    {isDone && "✓"}
                  </div>

                  {/* XP pop */}
                  {popXP === h.id && (
                    <div style={{
                      position: "absolute", right: 44, top: "50%",
                      background: T.bgSubtle,
                      border: `1px solid ${T.borderDefault}`,
                      color: T.textPrimary,
                      fontWeight: 700, fontSize: 12,
                      borderRadius: T.rFull, padding: `2px ${T.sp2}px`,
                      animation: "popUp 1.2s ease forwards",
                      transform: "translateY(-50%)",
                      pointerEvents: "none", zIndex: 10,
                    }}>
                      +XP
                    </div>
                  )}
                </div>
              );
            })}
          </>
        )}

        {/* ════ HABITS ════ */}
        {tab === "habits" && (
          <>
            <div style={{
              display: "flex", justifyContent: "space-between", alignItems: "center",
              padding: `${T.sp6}px ${T.sp6}px ${T.sp4}px`,
            }}>
              <div style={{ fontSize: T.szSubhead, fontWeight: 700 }}>My Habits</div>
              <button
                onClick={() => setAddOpen(!addOpen)}
                style={{
                  background: addOpen ? T.bgSubtle : T.bgBrand,
                  border: "none",
                  borderRadius: T.rMd,
                  color: addOpen ? T.textSecondary : T.bgDefault,
                  padding: `${T.sp2}px ${T.sp4}px`,
                  fontSize: T.szSmall, fontWeight: 600,
                }}
              >
                {addOpen ? "Cancel" : "+ Add"}
              </button>
            </div>

            {/* Add form */}
            {addOpen && (
              <div style={{
                margin: `0 ${T.sp6}px ${T.sp4}px`,
                borderRadius: T.rLg,
                padding: T.sp6,
                background: T.bgSurface,
                border: `1px solid ${T.borderDefault}`,
                animation: "slideIn 0.2s ease",
              }}>
                {/* Name */}
                <label style={{ display: "block", marginBottom: T.sp3 }}>
                  <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.08em", color: T.textDisabled, textTransform: "uppercase", marginBottom: T.sp1 }}>
                    Habit name
                  </div>
                  <input
                    style={{
                      width: "100%",
                      background: T.bgDefault,
                      border: `1px solid ${T.borderDefault}`,
                      borderRadius: T.rMd,
                      padding: `${T.sp2}px ${T.sp3}px`,
                      color: T.textPrimary, fontSize: T.szBody,
                      outline: "none",
                    }}
                    placeholder="e.g. Read 30 minutes"
                    value={form.name}
                    onChange={e => setForm({ ...form, name: e.target.value })}
                    onFocus={e => e.target.style.borderColor = T.borderSecondary}
                    onBlur={e => e.target.style.borderColor = T.borderDefault}
                  />
                </label>

                {/* Category */}
                <div style={{ marginBottom: T.sp3 }}>
                  <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.08em", color: T.textDisabled, textTransform: "uppercase", marginBottom: T.sp2 }}>
                    Category
                  </div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: T.sp2 }}>
                    {Object.entries(CATS).map(([key, cat]) => {
                      const active = form.category === key;
                      return (
                        <button
                          key={key}
                          onClick={() => setForm({ ...form, category: key })}
                          style={{
                            padding: `${T.sp1}px ${T.sp2 + 2}px`,
                            borderRadius: T.rFull,
                            border: `1px solid ${active ? cat.color : T.borderDefault}`,
                            background: active ? cat.color + "1a" : "transparent",
                            color: active ? cat.color : T.textDisabled,
                            fontSize: 12, fontWeight: 600,
                            transition: "all 0.15s",
                          }}
                        >
                          {cat.emoji} {cat.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Frequency */}
                <div style={{ marginBottom: T.sp4 }}>
                  <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.08em", color: T.textDisabled, textTransform: "uppercase", marginBottom: T.sp2 }}>
                    Frequency
                  </div>
                  <div style={{ display: "flex", gap: T.sp2, marginBottom: T.sp2 }}>
                    {["daily","specific"].map(f => {
                      const active = form.freq === f;
                      return (
                        <button
                          key={f}
                          onClick={() => setForm({ ...form, freq: f })}
                          style={{
                            padding: `${T.sp2}px ${T.sp3}px`,
                            borderRadius: T.rMd,
                            border: `1px solid ${active ? T.bgBrand : T.borderDefault}`,
                            background: active ? T.bgBrand + "14" : "transparent",
                            color: active ? T.textPrimary : T.textDisabled,
                            fontSize: T.szSmall, fontWeight: 600,
                          }}
                        >
                          {f === "daily" ? "Every day" : "Specific days"}
                        </button>
                      );
                    })}
                  </div>
                  {form.freq === "specific" && (
                    <div style={{ display: "flex", gap: T.sp1, flexWrap: "wrap" }}>
                      {DAYS.map(day => {
                        const active = form.days.includes(day);
                        return (
                          <button
                            key={day}
                            onClick={() => setForm({
                              ...form,
                              days: active ? form.days.filter(x => x !== day) : [...form.days, day],
                            })}
                            style={{
                              padding: `${T.sp1}px ${T.sp2}px`,
                              borderRadius: T.rMd,
                              border: `1px solid ${active ? T.bgPositive : T.borderDefault}`,
                              background: active ? T.bgPositive + "18" : "transparent",
                              color: active ? T.textPositive : T.textDisabled,
                              fontSize: 12, fontWeight: 600,
                            }}
                          >
                            {day}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                <button
                  onClick={addHabit}
                  style={{
                    width: "100%",
                    background: T.bgBrand,
                    border: "none",
                    borderRadius: T.rMd,
                    color: T.bgDefault,
                    padding: `${T.sp3}px`,
                    fontSize: T.szBody, fontWeight: 700,
                  }}
                >
                  Save Habit
                </button>
              </div>
            )}

            {data.habits.length === 0 && (
              <div style={{ textAlign: "center", padding: `${T.sp12}px ${T.sp6}px`, color: T.textDisabled }}>
                <div style={{ fontSize: 32, marginBottom: T.sp3 }}>💡</div>
                <div style={{ fontSize: T.szSmall }}>No habits yet. Add your first one.</div>
              </div>
            )}

            {data.habits.map(h => {
              const cat      = CATS[h.category] ?? CATS.custom;
              const isToday  = h.frequency === "daily" || (Array.isArray(h.frequency) && h.frequency.includes(tDay));
              const freqLabel = h.frequency === "daily" ? "Every day" : Array.isArray(h.frequency) ? h.frequency.join(" · ") : "Daily";
              return (
                <div
                  key={h.id}
                  style={{
                    margin: `0 ${T.sp6}px ${T.sp2}px`,
                    borderRadius: T.rMd,
                    padding: `${T.sp3}px ${T.sp4}px`,
                    background: T.bgSurface,
                    border: `1px solid ${T.borderDefault}`,
                    display: "flex", alignItems: "center", gap: T.sp3,
                  }}
                >
                  <CategoryDot cat={h.category} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{
                      fontSize: T.szSmall, fontWeight: 600,
                      whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
                    }}>
                      {h.name}
                    </div>
                    <div style={{ fontSize: 12, color: T.textDisabled, marginTop: 2 }}>
                      {freqLabel}{h.streak > 0 ? ` · 🔥 ${h.streak}d` : ""}
                    </div>
                  </div>
                  {isToday && (
                    <Pill color={T.textPositive} bg={T.bgPositive + "18"}>TODAY</Pill>
                  )}
                  <button
                    onClick={() => deleteHabit(h.id)}
                    style={{
                      background: "none", border: "none",
                      color: T.textDisabled, fontSize: 16,
                      padding: `0 ${T.sp1}px`, lineHeight: 1,
                      transition: "color 0.15s",
                    }}
                    onMouseOver={e => e.currentTarget.style.color = "#ec221f"}
                    onMouseOut={e => e.currentTarget.style.color = T.textDisabled}
                  >
                    ✕
                  </button>
                </div>
              );
            })}
          </>
        )}

        {/* ════ BADGES ════ */}
        {tab === "badges" && (
          <>
            <div style={{ padding: `${T.sp6}px ${T.sp6}px ${T.sp4}px` }}>
              <div style={{ fontSize: T.szSubhead, fontWeight: 700, marginBottom: T.sp1 }}>Badges</div>
              <div style={{ fontSize: T.szSmall, color: T.textDisabled, marginBottom: T.sp3 }}>
                {data.badges.length} / {BADGES_DEF.length} unlocked
              </div>
              <div style={{ background: T.bgSubtle, borderRadius: T.rFull, height: 4, overflow: "hidden" }}>
                <div style={{
                  height: "100%",
                  width: (data.badges.length / BADGES_DEF.length * 100) + "%",
                  background: T.bgBrand,
                  borderRadius: T.rFull,
                  transition: "width 0.5s",
                }} />
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: T.sp3, padding: `0 ${T.sp6}px` }}>
              {BADGES_DEF.map(b => {
                const earned = data.badges.includes(b.id);
                return (
                  <div
                    key={b.id}
                    style={{
                      borderRadius: T.rLg,
                      padding: `${T.sp6}px ${T.sp4}px`,
                      textAlign: "center",
                      background: earned ? T.bgSurface : T.bgDefault,
                      border: `1px solid ${earned ? T.borderSecondary : T.borderDefault}`,
                      opacity: earned ? 1 : 0.4,
                      transition: "opacity 0.2s",
                    }}
                  >
                    <div style={{ fontSize: 36, filter: earned ? "none" : "grayscale(1)" }}>{b.emoji}</div>
                    <div style={{ fontSize: T.szSmall, fontWeight: 700, marginTop: T.sp3, color: T.textPrimary }}>{b.name}</div>
                    <div style={{ fontSize: 12, color: T.textDisabled, marginTop: T.sp1 }}>{b.desc}</div>
                    {earned && (
                      <div style={{ marginTop: T.sp2 }}>
                        <Pill color={T.textPositive} bg={T.bgPositive + "18"}>Earned</Pill>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* ── Bottom nav ── */}
      <nav style={{
        position: "fixed", bottom: 0, left: "50%", transform: "translateX(-50%)",
        width: "100%", maxWidth: 430,
        background: T.bgDefault,
        borderTop: `1px solid ${T.borderDefault}`,
        display: "flex", zIndex: 100,
        padding: `${T.sp3}px 0 ${T.sp6}px`,
      }}>
        {[
          { id: "today",  icon: "✅", label: "Today"  },
          { id: "habits", icon: "📋", label: "Habits" },
          { id: "badges", icon: "🏅", label: "Badges" },
        ].map(({ id, icon, label }) => {
          const active = tab === id;
          return (
            <button
              key={id}
              onClick={() => setTab(id)}
              style={{
                flex: 1,
                display: "flex", flexDirection: "column", alignItems: "center", gap: 3,
                border: "none", background: "none",
                color: active ? T.textPrimary : T.textDisabled,
                transition: "color 0.15s",
                padding: `${T.sp1}px 0`,
              }}
            >
              <span style={{ fontSize: 22 }}>{icon}</span>
              <span style={{ fontSize: 11, fontWeight: active ? 700 : 500, letterSpacing: "0.03em" }}>{label}</span>
              {active && (
                <div style={{
                  width: 16, height: 2, borderRadius: T.rFull,
                  background: T.bgBrand, marginTop: 1,
                }} />
              )}
            </button>
          );
        })}
      </nav>
    </div>
  );
}
