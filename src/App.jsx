import { useState, useEffect, useRef } from "react";

const CATS = {
  morning: { label: "Morning Routine", emoji: "🌅", bg: "linear-gradient(135deg,#FF6B35,#FFB347)", color: "#FF8C42" },
  workout: { label: "Workout",          emoji: "💪", bg: "linear-gradient(135deg,#FF2D55,#FF6B8A)", color: "#FF2D55" },
  study:   { label: "Study",            emoji: "📚", bg: "linear-gradient(135deg,#00C6FB,#005BEA)", color: "#00C6FB" },
  work:    { label: "Work",             emoji: "💼", bg: "linear-gradient(135deg,#A855F7,#7C3AED)", color: "#A855F7" },
  sleep:   { label: "Sleep & Recovery", emoji: "😴", bg: "linear-gradient(135deg,#4361EE,#3A0CA3)", color: "#4361EE" },
  custom:  { label: "Custom",           emoji: "⚡", bg: "linear-gradient(135deg,#10B981,#059669)", color: "#10B981" },
};

const DAYS = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];

const LEVELS = [
  { name: "Rookie",   xp: 0 },
  { name: "Explorer", xp: 200 },
  { name: "Warrior",  xp: 500 },
  { name: "Champion", xp: 1000 },
  { name: "Legend",   xp: 2000 },
  { name: "GOD MODE", xp: 5000 },
];

const BADGES_DEF = [
  { id: "first_step",    emoji: "👣", name: "First Step",    desc: "Complete your first habit" },
  { id: "on_fire",       emoji: "🔥", name: "On Fire",       desc: "Hit a 3-day streak" },
  { id: "week_warrior",  emoji: "⚔️",  name: "Week Warrior",  desc: "Hit a 7-day streak" },
  { id: "iron_will",     emoji: "🦾", name: "Iron Will",     desc: "Hit a 14-day streak" },
  { id: "perfectionist", emoji: "💯", name: "Perfectionist", desc: "Complete ALL habits in one day" },
  { id: "early_bird",    emoji: "🌅", name: "Early Bird",    desc: "Complete morning routine" },
  { id: "level_2",       emoji: "⭐", name: "Rising Star",   desc: "Reach Level 2" },
  { id: "champion",      emoji: "🏆", name: "Champion",      desc: "Reach Level 5" },
];

const QUOTES = [
  ["A new day, a fresh shot at greatness! 🔥", "Every legend starts with day one. Make it count! 💥"],
  ["Great start — keep the fire burning! ⚡", "Progress is progress. Never stop! 🌱"],
  ["Halfway there! This is where champions are made! 🚀", "More done than left. FINISH STRONG! 💪"],
  ["So close! Champions don't quit near the finish! 🎯", "One more push. You've got this! 🏆"],
  ["PERFECT DAY! You are an absolute LEGEND! 👑🔥", "FLAWLESS! You crushed every single one! 🎉"],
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
  for (let i = LEVELS.length - 1; i >= 0; i--) { if (xp >= LEVELS[i].xp) { lv = i; break; } }
  return lv;
}

function xpMeta(xp) {
  const lv = getLevelIdx(xp);
  const cur = LEVELS[lv].xp;
  const nxt = LEVELS[lv + 1]?.xp ?? cur + 1000;
  return { lv, name: LEVELS[lv].name, pct: Math.round(((xp - cur) / (nxt - cur)) * 100), xpToNext: nxt - xp };
}

const DEFAULT_HABITS = [
  { id: "dh1", name: "Morning Routine",  category: "morning",  frequency: "daily",                          streak: 0, lastDone: null },
  { id: "dh2", name: "Workout Session",  category: "workout",  frequency: ["Mon","Wed","Fri"],              streak: 0, lastDone: null },
  { id: "dh3", name: "Study 1 Hour",     category: "study",    frequency: "daily",                          streak: 0, lastDone: null },
  { id: "dh4", name: "Work Tasks",       category: "work",     frequency: ["Mon","Tue","Wed","Thu","Fri"],  streak: 0, lastDone: null },
  { id: "dh5", name: "Sleep by 11pm",    category: "sleep",    frequency: "daily",                          streak: 0, lastDone: null },
];

export default function App() {
  const [data, setData]         = useState(null);
  const [tab, setTab]           = useState("today");
  const [quote, setQuote]       = useState("");
  const [popXP, setPopXP]       = useState(null);
  const [newBadge, setNewBadge] = useState(null);
  const [addOpen, setAddOpen]   = useState(false);
  const [form, setForm]         = useState({ name: "", category: "custom", freq: "daily", days: [] });
  const prevPct                 = useRef(-1);

  useEffect(() => {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "https://fonts.googleapis.com/css2?family=Nunito:wght@400;700;800;900&family=Righteous&display=swap";
    document.head.appendChild(link);
    return () => document.head.removeChild(link);
  }, []);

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

  const tKey  = todayKey();
  const tDay  = todayDay();

  const todayHabits = data
    ? data.habits.filter(h => h.frequency === "daily" || (Array.isArray(h.frequency) && h.frequency.includes(tDay)))
    : [];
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
      const updH = newHabits.find(x => x.id === h.id);
      const earned = [];
      const award = (id) => { if (!newBadges.includes(id)) { newBadges.push(id); earned.push(id); } };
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
      id: "h" + Date.now(), name: form.name.trim(), category: form.category,
      frequency: form.freq === "specific" ? form.days : "daily", streak: 0, lastDone: null,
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

  if (!data) return (
    <div style={{ display:"flex", alignItems:"center", justifyContent:"center", height:"100vh",
      background:"#080812", color:"#fff", fontFamily:"Nunito, sans-serif", fontSize:18,
      flexDirection:"column", gap:14 }}>
      <div style={{ fontSize:48, animation:"spin 1s linear infinite" }}>🚀</div>
      <div style={{ fontWeight:800 }}>Loading RoutineRise…</div>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );

  const progressColor = pct === 100
    ? "linear-gradient(90deg,#10B981,#34D399)"
    : "linear-gradient(90deg,#FF6B35,#A855F7,#00C6FB)";

  return (
    <div style={{ fontFamily:"'Nunito',sans-serif", background:"#080812", minHeight:"100vh",
      color:"#fff", maxWidth:430, margin:"0 auto", position:"relative", overflowX:"hidden" }}>
      <style>{`@keyframes popUp   { 0%{opacity:1;transform:translateY(-50%) scale(1)} 80%{opacity:1;transform:translateY(-80%) scale(1.15)} 100%{opacity:0;transform:translateY(-110%) scale(0.9)} } @keyframes checkIn { 0%{transform:scale(0.5)} 60%{transform:scale(1.2)} 100%{transform:scale(1)} } @keyframes slideIn { 0%{transform:translateY(-30px);opacity:0} 100%{transform:translateY(0);opacity:1} } @keyframes badgePop{ 0%{transform:translateX(120%)} 15%{transform:translateX(0)} 85%{transform:translateX(0)} 100%{transform:translateX(120%)} } * { box-sizing: border-box; } ::-webkit-scrollbar { width: 0; } button:active { transform: scale(0.97); }`}</style>

      {/* BADGE TOAST */}
      {newBadge && (
        <div style={{ position:"fixed", top:16, right:0, zIndex:999, background:"linear-gradient(135deg,#A855F7,#EC4899)",
          borderRadius:"16px 0 0 16px", padding:"12px 20px", display:"flex", alignItems:"center", gap:10,
          animation:"badgePop 3s ease forwards", boxShadow:"0 8px 32px rgba(168,85,247,0.5)" }}>
          <span style={{ fontSize:28 }}>{newBadge.emoji}</span>
          <div>
            <div style={{ fontWeight:900, fontSize:13 }}>Badge Unlocked!</div>
            <div style={{ fontSize:12, opacity:0.85 }}>{newBadge.name}</div>
          </div>
        </div>
      )}

      {/* HEADER */}
      <div style={{ padding:"20px 20px 0", background:"linear-gradient(180deg,#13132A 0%,#080812 100%)",
        borderBottom:"1px solid rgba(255,255,255,0.05)" }}>
        <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:8 }}>
          <div>
            <h1 style={{ fontFamily:"'Righteous',sans-serif", fontSize:26, margin:0,
              background:"linear-gradient(90deg,#FF6B35,#A855F7,#00C6FB)",
              WebkitBackgroundClip:"text", WebkitTextFillColor:"transparent" }}>
              RoutineRise
            </h1>
            <div style={{ fontSize:11, color:"rgba(255,255,255,0.35)", marginTop:1 }}>{formatDate()}</div>
          </div>
          <div style={{ textAlign:"right" }}>
            <div style={{ display:"inline-flex", alignItems:"center", gap:6,
              background:"rgba(168,85,247,0.15)", border:"1px solid rgba(168,85,247,0.35)",
              borderRadius:20, padding:"5px 12px", fontSize:13, color:"#C084FC", fontWeight:800 }}>
              Lv.{xi.lv + 1} {xi.name}
            </div>
            <div style={{ fontSize:11, color:"rgba(255,255,255,0.3)", marginTop:4 }}>⚡ {data.xp} XP  ·  {xi.xpToNext} to next</div>
          </div>
        </div>
        <div style={{ background:"rgba(255,255,255,0.07)", borderRadius:8, height:7, overflow:"hidden", marginBottom:16 }}>
          <div style={{ height:"100%", width:xi.pct+"%", background:"linear-gradient(90deg,#A855F7,#EC4899)",
            borderRadius:8, transition:"width 0.6s ease" }} />
        </div>
      </div>

      {/* SCROLL AREA */}
      <div style={{ paddingBottom:90, paddingTop:8 }}>

        {/* TODAY TAB */}
        {tab === "today" && (
          <>
            <div style={{ margin:"16px 16px 8px", borderRadius:20, padding:"18px",
              background:"rgba(255,255,255,0.04)", border:"1px solid rgba(255,255,255,0.07)" }}>
              <div style={{ display:"flex", alignItems:"flex-end", gap:14, marginBottom:10 }}>
                <div style={{ fontFamily:"'Righteous',sans-serif", fontSize:54, lineHeight:1,
                  background: progressColor, WebkitBackgroundClip:"text", WebkitTextFillColor:"transparent" }}>
                  {pct}%
                </div>
                <div style={{ paddingBottom:6 }}>
                  <div style={{ fontWeight:900, fontSize:15 }}>Today's Progress</div>
                  <div style={{ fontSize:12, color:"rgba(255,255,255,0.4)" }}>
                    {doneTodayCount} / {todayHabits.length} habits done
                  </div>
                </div>
              </div>
              <div style={{ background:"rgba(255,255,255,0.07)", borderRadius:10, height:10, overflow:"hidden" }}>
                <div style={{ height:"100%", width:pct+"%", background: progressColor,
                  borderRadius:10, transition:"width 0.7s ease" }} />
              </div>
              <div style={{ fontSize:13, color:"rgba(255,255,255,0.55)", marginTop:10, fontStyle:"italic" }}>
                {quote}
              </div>
            </div>

            <div style={{ fontSize:11, fontWeight:900, color:"rgba(255,255,255,0.3)", letterSpacing:2,
              padding:"8px 20px 6px" }}>TODAY'S HABITS</div>

            {todayHabits.length === 0 && (
              <div style={{ textAlign:"center", padding:"40px 20px", color:"rgba(255,255,255,0.25)", fontSize:14 }}>
                <div style={{ fontSize:40, marginBottom:12 }}>📋</div>
                No habits scheduled today.<br />Add some in the <b>Habits</b> tab!
              </div>
            )}

            {todayHabits.map(h => {
              const cat    = CATS[h.category] || CATS.custom;
              const isDone = doneTodayIds.includes(h.id);
              return (
                <div key={h.id} onClick={() => toggleHabit(h)} style={{
                  margin:"0 16px 10px", borderRadius:18, padding:"15px",
                  background: isDone ? "rgba(16,185,129,0.08)" : "rgba(255,255,255,0.04)",
                  border: `1px solid ${isDone ? "rgba(16,185,129,0.35)" : "rgba(255,255,255,0.07)"}`,
                  display:"flex", alignItems:"center", gap:13, cursor:"pointer",
                  transition:"all 0.2s ease", position:"relative", overflow:"hidden",
                  animation: isDone ? "checkIn 0.3s ease" : "none",
                }}>
                  <div style={{ position:"absolute", left:0, top:0, bottom:0, width:3,
                    background: isDone ? "#10B981" : cat.color, borderRadius:"18px 0 0 18px",
                    opacity: isDone ? 1 : 0.6 }} />

                  <div style={{ width:46, height:46, borderRadius:14, background: cat.bg,
                    display:"flex", alignItems:"center", justifyContent:"center", fontSize:22,
                    flexShrink:0, marginLeft:4 }}>
                    {cat.emoji}
                  </div>

                  <div style={{ flex:1, minWidth:0 }}>
                    <div style={{ fontWeight:900, fontSize:15,
                      color: isDone ? "rgba(255,255,255,0.45)" : "#fff",
                      textDecoration: isDone ? "line-through" : "none" }}>
                      {h.name}
                    </div>
                    <div style={{ fontSize:11, color:"rgba(255,255,255,0.35)", marginTop:2, display:"flex", gap:8 }}>
                      <span style={{ color: cat.color, fontWeight:700 }}>{cat.label}</span>
                      {h.streak > 0 && <span>🔥 {h.streak} day streak</span>}
                    </div>
                  </div>

                  <div style={{ width:30, height:30, borderRadius:"50%", flexShrink:0,
                    background: isDone ? "#10B981" : "transparent",
                    border: `2px solid ${isDone ? "#10B981" : "rgba(255,255,255,0.2)"}`,
                    display:"flex", alignItems:"center", justifyContent:"center",
                    fontSize:15, fontWeight:900, transition:"all 0.25s",
                    animation: isDone ? "checkIn 0.3s ease" : "none" }}>
                    {isDone && "✓"}
                  </div>

                  {popXP === h.id && (
                    <div style={{ position:"absolute", right:50, top:"50%",
                      background:"linear-gradient(135deg,#A855F7,#EC4899)", color:"#fff",
                      fontWeight:900, fontSize:13, borderRadius:20, padding:"3px 10px",
                      animation:"popUp 1.2s ease forwards", transform:"translateY(-50%)",
                      pointerEvents:"none", zIndex:10 }}>
                      +XP ⚡
                    </div>
                  )}
                </div>
              );
            })}
          </>
        )}

        {/* HABITS TAB */}
        {tab === "habits" && (
          <>
            <div style={{ padding:"16px 16px 10px", display:"flex", justifyContent:"space-between", alignItems:"center" }}>
              <div style={{ fontFamily:"'Righteous',sans-serif", fontSize:22 }}>My Habits</div>
              <button onClick={() => setAddOpen(!addOpen)} style={{
                background:"linear-gradient(135deg,#A855F7,#EC4899)", border:"none", borderRadius:12,
                color:"#fff", padding:"9px 18px", fontSize:14, fontWeight:800, cursor:"pointer",
                fontFamily:"Nunito, sans-serif" }}>
                {addOpen ? "✕ Close" : "+ Add Habit"}
              </button>
            </div>

            {addOpen && (
              <div style={{ margin:"0 16px 14px", borderRadius:18, padding:"18px",
                background:"rgba(255,255,255,0.05)", border:"1px solid rgba(255,255,255,0.1)",
                animation:"slideIn 0.25s ease" }}>
                <div style={{ marginBottom:12 }}>
                  <div style={{ fontSize:11, fontWeight:900, color:"rgba(255,255,255,0.4)", letterSpacing:1, marginBottom:5 }}>HABIT NAME</div>
                  <input
                    style={{ width:"100%", background:"rgba(255,255,255,0.07)", border:"1px solid rgba(255,255,255,0.12)",
                      borderRadius:10, padding:"11px 14px", color:"#fff", fontSize:14,
                      fontFamily:"Nunito, sans-serif", outline:"none" }}
                    placeholder="e.g. Read 30 minutes"
                    value={form.name}
                    onChange={e => setForm({ ...form, name: e.target.value })}
                  />
                </div>

                <div style={{ marginBottom:12 }}>
                  <div style={{ fontSize:11, fontWeight:900, color:"rgba(255,255,255,0.4)", letterSpacing:1, marginBottom:6 }}>CATEGORY</div>
                  <div style={{ display:"flex", flexWrap:"wrap", gap:6 }}>
                    {Object.entries(CATS).map(([key, cat]) => (
                      <button key={key} onClick={() => setForm({ ...form, category: key })} style={{
                        padding:"7px 11px", borderRadius:10,
                        border:`1px solid ${form.category === key ? cat.color : "rgba(255,255,255,0.1)"}`,
                        background: form.category === key ? cat.color + "22" : "transparent",
                        color: form.category === key ? cat.color : "rgba(255,255,255,0.35)",
                        cursor:"pointer", fontSize:12, fontWeight:700, fontFamily:"Nunito, sans-serif",
                        transition:"all 0.15s" }}>
                        {cat.emoji} {cat.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div style={{ marginBottom:14 }}>
                  <div style={{ fontSize:11, fontWeight:900, color:"rgba(255,255,255,0.4)", letterSpacing:1, marginBottom:6 }}>FREQUENCY</div>
                  <div style={{ display:"flex", gap:8, marginBottom:8 }}>
                    {["daily","specific"].map(f => (
                      <button key={f} onClick={() => setForm({ ...form, freq: f })} style={{
                        padding:"8px 14px", borderRadius:10, cursor:"pointer", fontWeight:800, fontSize:12,
                        fontFamily:"Nunito, sans-serif", border:`1px solid ${form.freq === f ? "#A855F7" : "rgba(255,255,255,0.1)"}`,
                        background: form.freq === f ? "rgba(168,85,247,0.2)" : "transparent",
                        color: form.freq === f ? "#C084FC" : "rgba(255,255,255,0.35)" }}>
                        {f === "daily" ? "Every Day" : "Specific Days"}
                      </button>
                    ))}
                  </div>
                  {form.freq === "specific" && (
                    <div style={{ display:"flex", gap:6, flexWrap:"wrap" }}>
                      {DAYS.map(day => (
                        <button key={day} onClick={() => setForm({ ...form, days: form.days.includes(day) ? form.days.filter(x => x !== day) : [...form.days, day] })} style={{
                          padding:"7px 11px", borderRadius:9, cursor:"pointer", fontWeight:800, fontSize:12,
                          fontFamily:"Nunito, sans-serif", border:`1px solid ${form.days.includes(day) ? "#00C6FB" : "rgba(255,255,255,0.1)"}`,
                          background: form.days.includes(day) ? "rgba(0,198,251,0.15)" : "transparent",
                          color: form.days.includes(day) ? "#00C6FB" : "rgba(255,255,255,0.35)" }}>
                          {day}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div style={{ display:"flex", gap:8 }}>
                  <button onClick={addHabit} style={{
                    flex:1, background:"linear-gradient(135deg,#A855F7,#EC4899)", border:"none",
                    borderRadius:12, color:"#fff", padding:"12px", fontSize:14, fontWeight:900,
                    cursor:"pointer", fontFamily:"Nunito, sans-serif" }}>
                    ✓ Save Habit
                  </button>
                  <button onClick={() => setAddOpen(false)} style={{
                    background:"rgba(255,255,255,0.06)", border:"1px solid rgba(255,255,255,0.1)",
                    borderRadius:12, color:"rgba(255,255,255,0.5)", padding:"12px 16px",
                    fontSize:14, cursor:"pointer", fontFamily:"Nunito, sans-serif" }}>
                    Cancel
                  </button>
                </div>
              </div>
            )}

            {data.habits.length === 0 && (
              <div style={{ textAlign:"center", padding:"40px 20px", color:"rgba(255,255,255,0.25)", fontSize:14 }}>
                <div style={{ fontSize:40, marginBottom:12 }}>💡</div>
                No habits yet. Add your first one!
              </div>
            )}

            {data.habits.map(h => {
              const cat      = CATS[h.category] || CATS.custom;
              const isToday  = h.frequency === "daily" || (Array.isArray(h.frequency) && h.frequency.includes(tDay));
              const freqLabel = h.frequency === "daily" ? "Every day" : Array.isArray(h.frequency) ? h.frequency.join(" · ") : "Daily";
              return (
                <div key={h.id} style={{ margin:"0 16px 10px", borderRadius:16, padding:"14px 14px",
                  background:"rgba(255,255,255,0.04)", border:"1px solid rgba(255,255,255,0.07)",
                  display:"flex", alignItems:"center", gap:12 }}>
                  <div style={{ width:40, height:40, borderRadius:12, background:cat.bg,
                    display:"flex", alignItems:"center", justifyContent:"center", fontSize:20, flexShrink:0 }}>
                    {cat.emoji}
                  </div>
                  <div style={{ flex:1, minWidth:0 }}>
                    <div style={{ fontWeight:800, fontSize:14, whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{h.name}</div>
                    <div style={{ fontSize:11, color:"rgba(255,255,255,0.35)", marginTop:2 }}>
                      {freqLabel}
                      {h.streak > 0 && <span>  🔥 {h.streak}</span>}
                    </div>
                  </div>
                  {isToday && (
                    <span style={{ fontSize:10, color:"#10B981", fontWeight:800,
                      background:"rgba(16,185,129,0.12)", padding:"3px 9px", borderRadius:10, flexShrink:0 }}>
                      TODAY
                    </span>
                  )}
                  <button onClick={() => deleteHabit(h.id)} style={{
                    background:"none", border:"none", color:"rgba(255,80,80,0.45)",
                    cursor:"pointer", fontSize:18, padding:"0 4px", lineHeight:1,
                    transition:"color 0.15s" }}
                    onMouseOver={e => e.target.style.color="rgba(255,80,80,0.9)"}
                    onMouseOut={e => e.target.style.color="rgba(255,80,80,0.45)"}>
                    ✕
                  </button>
                </div>
              );
            })}
          </>
        )}

        {/* BADGES TAB */}
        {tab === "badges" && (
          <>
            <div style={{ padding:"16px 16px 8px" }}>
              <div style={{ fontFamily:"'Righteous',sans-serif", fontSize:22 }}>Badges</div>
              <div style={{ fontSize:13, color:"rgba(255,255,255,0.35)", marginTop:3 }}>
                {data.badges.length} / {BADGES_DEF.length} unlocked
              </div>
              <div style={{ background:"rgba(255,255,255,0.07)", borderRadius:8, height:6, marginTop:10, overflow:"hidden" }}>
                <div style={{ height:"100%", width:(data.badges.length/BADGES_DEF.length*100)+"%",
                  background:"linear-gradient(90deg,#FF6B35,#A855F7)", borderRadius:8, transition:"width 0.5s" }} />
              </div>
            </div>

            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10, padding:"8px 16px" }}>
              {BADGES_DEF.map(b => {
                const earned = data.badges.includes(b.id);
                return (
                  <div key={b.id} style={{ borderRadius:18, padding:"18px 14px", textAlign:"center",
                    background: earned ? "rgba(168,85,247,0.12)" : "rgba(255,255,255,0.03)",
                    border:`1px solid ${earned ? "rgba(168,85,247,0.35)" : "rgba(255,255,255,0.06)"}`,
                    opacity: earned ? 1 : 0.45, transition:"all 0.2s" }}>
                    <div style={{ fontSize:40, filter: earned ? "none" : "grayscale(1) brightness(0.5)" }}>{b.emoji}</div>
                    <div style={{ fontWeight:900, fontSize:13, marginTop:10, color: earned ? "#fff" : "rgba(255,255,255,0.5)" }}>{b.name}</div>
                    <div style={{ fontSize:11, color:"rgba(255,255,255,0.3)", marginTop:5 }}>{b.desc}</div>
                    {earned && <div style={{ fontSize:11, color:"#A855F7", marginTop:8, fontWeight:800 }}>✓ EARNED</div>}
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* BOTTOM NAV */}
      <nav style={{ position:"fixed", bottom:0, left:"50%", transform:"translateX(-50%)", width:"100%",
        maxWidth:430, background:"rgba(13,13,26,0.97)", backdropFilter:"blur(20px)",
        borderTop:"1px solid rgba(255,255,255,0.07)", display:"flex",
        justifyContent:"space-around", padding:"12px 0 18px", zIndex:100 }}>
        {[
          { id:"today",  icon:"✅", label:"TODAY" },
          { id:"habits", icon:"📋", label:"HABITS" },
          { id:"badges", icon:"🏅", label:"BADGES" },
        ].map(({ id, icon, label }) => (
          <button key={id} onClick={() => setTab(id)} style={{
            flex:1, display:"flex", flexDirection:"column", alignItems:"center", gap:4,
            cursor:"pointer", opacity: tab === id ? 1 : 0.35, transition:"opacity 0.2s",
            border:"none", background:"none", color:"#fff" }}>
            <span style={{ fontSize:24 }}>{icon}</span>
            <span style={{ fontSize:10, fontWeight:900, letterSpacing:1, fontFamily:"Nunito, sans-serif" }}>{label}</span>
            {tab === id && <div style={{ width:20, height:2, borderRadius:2,
              background:"linear-gradient(90deg,#A855F7,#EC4899)", marginTop:2 }} />}
          </button>
        ))}
      </nav>
    </div>
  );
}
