import React, {
  useState,
  useEffect,
  useRef,
  useMemo,
  useCallback,
} from "react";
import { toast, Toaster } from "react-hot-toast";
import dayjs from "dayjs";

/* ---------------------- Helpers ---------------------- */
const countDone = (arr) => {
  if (!Array.isArray(arr)) return 0;
  return arr.filter((item) => (typeof item === "boolean" ? item : item?.done))
    .length;
};

const WEEK = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];
const fmtDisp = (d) => dayjs(d).format("DD-MM-YYYY");
const HEIGHT_CM = 177;
const CAL_GOAL = 500;

const REST_HABITS = [
  { id: "sleep", emoji: "💤", label: "Sleep well" },
  { id: "eat", emoji: "🥗", label: "Eat healthy" },
  { id: "water", emoji: "💧", label: "Stay hydrated" },
  { id: "stretch", emoji: "🧘", label: "Stretch lightly" },
];

const MUSCLE_KEYWORDS = {
  Chest: [
    "Bench Press",
    "Incline Dumbbell Press",
    "Chest Press",
    "Chest Fly",
    "Cable Crossovers",
    "Incline Barbell Press",
    "Flat DB Press",
    "Dumbbell Pullover",
  ],
  Back: [
    "Lat Pull-down",
    "Seated Cable Row",
    "One-Arm DB Row",
    "Deadlift",
    "Face Pull",
  ],
  Biceps: ["Barbell Curl", "Hammer Curl", "Rope Cable Curl", "Preacher Curl"],
  Triceps: ["Triceps Extension", "Push-down", "Close-Grip Bench Press"],
  Legs: [
    "Squats",
    "Leg Press",
    "Walking Lunges",
    "Bulgarian Split Squat",
    "Leg Extension",
    "Leg Curl",
    "Hamstring Curl",
    "Calf Raise",
    "Hip Thrust",
    "Glute Bridge",
  ],
  Shoulders: ["Overhead DB Press", "Lateral Raise", "Rear Delt Fly", "Shrugs"],
  Core: [
    "Plank",
    "Cable Crunch",
    "Decline Bench Crunch",
    "Hanging Knee Raise",
    "Mountain Climbers",
  ],
};

function parseSetsVolume(ex) {
  const name = typeof ex === "string" ? ex : ex?.name || "";
  const m = name.match(/(\d+)\s*[×x]\s*(\d+)/i);
  if (!m) return 0;
  return Number(m[1]) * Number(m[2]);
}

function parseSetsCount(ex) {
  const name = typeof ex === "string" ? ex : ex?.name || "";
  const m = name.match(/(\d+)\s*[×x]\s*\d+/i);
  return m ? Number(m[1]) : 1;
}

/* ---------------------- Sunday Quote Fetcher ---------------------- */
async function fetchSundayQuote(opts = { cooldownSeconds: 60 }) {
  const LOCAL_FALLBACK = [
    "Discipline is doing what needs to be done even when you don't feel like doing it. — Jay",
    "Your body can stand almost anything. It's your mind that you have to convince. — Unknown",
    "Push yourself because no one else is going to do it for you. — Unknown",
    "Rest is not idleness. Sometimes, rest is the most productive thing you can do. — Unknown",
    "Small consistent steps every day lead to massive results over time. — Unknown",
  ];

  const cacheKey = "wd_sunday_quote_cache";
  const now = Date.now();
  const cooldownMs = (opts.cooldownSeconds || 60) * 1000;
  const hasLocalStorage =
    typeof window !== "undefined" && typeof window.localStorage !== "undefined";

  let cache = null;
  if (hasLocalStorage) {
    try {
      cache = JSON.parse(localStorage.getItem(cacheKey));
    } catch {}
  }

  if (cache?.ts && now - cache.ts < cooldownMs && cache?.source === "api") {
    return cache.text;
  }

  try {
    const res = await fetch("https://dummyjson.com/quotes/random");
    if (!res.ok) throw new Error("dummyjson failed");
    const data = await res.json();
    const txt = `“${data.quote}” — ${data.author || "Unknown"}`;

    if (hasLocalStorage) {
      try {
        localStorage.setItem(
          cacheKey,
          JSON.stringify({ ts: Date.now(), text: txt, source: "api" }),
        );
      } catch {}
    }
    return txt;
  } catch {
    // Silent fallback
  }

  if (cache?.text && cache?.source === "api") {
    return cache.text;
  }
  return LOCAL_FALLBACK[Math.floor(Math.random() * LOCAL_FALLBACK.length)];
}

/* ---------------------- Full 7-day Workout Plan ---------------------- */
const DEFAULT_PLAN = {
  Monday: {
    title: "Legs (Quads + Glutes + Hamstrings + Calves)",
    left: [
      "Squats – 4×8",
      "Leg Press Machine – 3×10",
      "Romanian Deadlift (DB/Barbell) – 3×10 (Hamstrings)",
    ],
    right: [
      "Leg Extension Machine – 3×12–15",
      "Seated Leg Curl – 3×12 (Hamstrings)",
      "Seated/Standing Calf Raise – 4×15",
    ],
    finisherLabel: "Fat Burn",
    finisher: [
      "Incline Walk – 20–30 min (Incline 12–16, Speed 4.5–6)",
      "Mountain Climbers – 30 sec × 5",
      "Plank – 3×45–60 sec",
    ],
  },
  Tuesday: {
    title: "Back + Biceps",
    left: [
      "Barbell Curl – 3×10 (Biceps)",
      "Hammer Curl – 3×12 (Biceps)",
      "One-Arm DB Row – 3×12 (Back)",
    ],
    right: [
      "Lat Pull-down – 4×10 (Back)",
      "Seated Cable Row – 4×10 (Back)",
      "Seated Row Machine – 4×10 (Back)",
      "Rope Cable Curl – 2×15 (Slow Burn)",
      "Face Pull – 3×12 (Rear Delt/Posture)",
    ],
    finisherLabel: "Fat Burn",
    finisher: [
      "Incline Walk – 20–30 min (Incline 12–16, Speed 4.5–6)",
      "Mountain Climbers – 30 sec × 5",
      "Plank – 3×45–60 sec",
    ],
  },
  Wednesday: {
    title: "Chest + Core",
    left: [
      "Bench Press (Barbell/Smith) – 4×8",
      "Incline Dumbbell Press – 4×10",
      "Chest Press Machine – 3×12",
      "Dumbbell Pullover – 3×10",
      "Decline Bench Crunch – 3×15",
    ],
    right: ["Chest Fly (Pec Deck/Cable) – 3×12", "Cable Crunch – 3×15"],
    finisherLabel: "Fat Burn",
    finisher: [
      "Incline Walk – 20–30 min (Incline 12–16, Speed 4.5–6)",
      "Mountain Climbers – 30 sec × 5",
      "Plank – 3×45–60 sec",
    ],
  },
  Thursday: {
    title: "Legs + Core + Conditioning",
    left: [
      "Deadlift (Moderate Weight) – 4×5–6",
      "Bulgarian Split Squat – 3×10 each leg",
      "Leg Press Machine – 3×10 (Controlled)",
    ],
    right: [
      "Hamstring Curl Machine – 3×12",
      "Seated/Standing Calf Raise – 4×15",
      "Glute Bridge / Hip Thrust – 3×12",
    ],
    finisherLabel: "Fat Burn",
    finisher: [
      "Incline Walk – 20–30 min (Incline 12–16, Speed 4.5–6)",
      "Mountain Climbers – 30 sec × 5",
      "Plank – 3×45–60 sec",
    ],
  },
  Friday: {
    title: "Shoulders + Abs",
    left: [
      "Overhead DB Press – 4×8–10",
      "Lateral Raise – 4×12",
      "Rear Delt Fly (Machine/Cable) – 3×12",
      "Shrugs – 3×12–15",
    ],
    right: [
      "Seated Row Machine – 4×10 (Back)",
      "Face Pull – 3×12 (Posture/Rear Delt)",
      "Hanging Knee Raise / Leg Raise – 3×12",
      "Cable Crunch – 3×15",
    ],
    finisherLabel: "Fat Burn",
    finisher: [
      "Incline Walk – 20–30 min (Incline 12–16, Speed 4.5–6)",
      "Mountain Climbers – 30 sec × 5",
      "Plank – 3×45–60 sec",
    ],
  },
  Saturday: {
    title: "Chest + Arms (Hypertrophy Focus)",
    left: [
      "Incline Barbell Press – 4×10",
      "Flat DB Press – 3×10–12",
      "Overhead DB Triceps Extension – 3×12",
      "Close-Grip Bench Press – 3×10 (Triceps)",
      "Hammer Curl – 3×12",
    ],
    right: [
      "Cable Crossovers – 3×12–15",
      "Triceps Rope Push-down – 3×12–15",
      "Preacher Curl (Machine/Bench) – 3×12",
    ],
    finisherLabel: "Fat Burn",
    finisher: [
      "Incline Walk – 20–30 min (Incline 12–16, Speed 4.5–6)",
      "Mountain Climbers – 30 sec × 5",
      "Plank – 3×45–60 sec",
    ],
  },
  Sunday: {
    title: "Sunday Recharge Mode 🌤",
    left: [],
    right: [],
    finisherLabel: "Motivation of the Day",
    finisher: ["Fetching your motivational quote..."],
  },
};

/* -------------------- Lift History Helpers -------------------- */
function collectLoggedExercises(logs) {
  const seen = new Set();
  const names = [];
  const keys = Object.keys(logs || {})
    .sort()
    .reverse();
  for (const k of keys) {
    const entry = logs[k];
    if (!entry) continue;
    for (const sec of ["left", "right", "finisher"]) {
      const arr = entry[sec];
      if (!Array.isArray(arr)) continue;
      for (const item of arr) {
        if (item && typeof item === "object" && item.name) {
          if (Number(item.kg) > 0 || Number(item.reps) > 0) {
            const norm = item.name.trim().toLowerCase();
            if (!seen.has(norm)) {
              seen.add(norm);
              names.push(item.name);
            }
          }
        }
      }
    }
  }
  return names;
}

function getExerciseHistory(logs, exName) {
  if (!exName) return [];
  const norm = exName.trim().toLowerCase();
  const history = [];
  const keys = Object.keys(logs || {})
    .sort()
    .reverse();
  for (const k of keys) {
    const entry = logs[k];
    if (!entry) continue;
    for (const sec of ["left", "right", "finisher"]) {
      const arr = entry[sec];
      if (!Array.isArray(arr)) continue;
      const hit = arr.find(
        (it) =>
          it &&
          typeof it === "object" &&
          it.name?.trim().toLowerCase() === norm &&
          (Number(it.kg) > 0 || Number(it.reps) > 0),
      );
      if (hit) {
        history.push({
          date: k,
          kg: Number(hit.kg) || 0,
          reps: Number(hit.reps) || 0,
        });
        break;
      }
    }
  }
  return history;
}

/* -------------------- 4-Slide Touch-Friendly Summary Carousel -------------------- */
function DailySummaryCarousel({
  date,
  logs,
  planMap,
  targetWeight,
  selectedHistEx,
  onSelectHistEx,
}) {
  const slideCount = 4;
  const [index, setIndex] = useState(0);
  const startX = useRef(0);
  const startY = useRef(0);

  const dateKey = dayjs(date).format("YYYY-MM-DD");
  const entry = logs?.[dateKey] || {};
  const wd = entry?.weekday || dayjs(date).format("dddd");
  const plan = planMap?.[wd] || DEFAULT_PLAN[wd] || {};

  const planExercises = [
    ...(plan.left || []),
    ...(plan.right || []),
    ...(plan.finisher || []),
  ];
  const performed = [
    ...(entry?.left || []),
    ...(entry?.right || []),
    ...(entry?.finisher || []),
  ];

  const totalSets = planExercises.reduce((a, b) => a + parseSetsVolume(b), 0);
  const doneSets = performed.reduce(
    (a, b, i) => a + (b?.done ? parseSetsVolume(planExercises[i]) : 0),
    0,
  );

  const musclesWorked = useMemo(() => {
    const found = [];
    for (const ex of planExercises) {
      for (const [m, keys] of Object.entries(MUSCLE_KEYWORDS)) {
        if (keys.some((k) => ex.includes(k)) && !found.includes(m)) {
          found.push(m);
        }
      }
    }
    return found;
  }, [planExercises]);

  const pctDone =
    planExercises.length > 0
      ? performed.filter((e) => e?.done).length / planExercises.length
      : 0;

  const perfScore = Math.min(
    100,
    Math.round(
      pctDone * 50 +
        (Number(entry?.calories) || 0) / 20 +
        (doneSets / (totalSets || 1)) * 30,
    ),
  );

  const yesterdayKey = dayjs(date).subtract(1, "day").format("YYYY-MM-DD");
  const yesterdayWeight = logs?.[yesterdayKey]?.weight ?? null;
  const weightTrend =
    entry?.weight != null && yesterdayWeight != null
      ? Number(entry.weight) - Number(yesterdayWeight)
      : null;

  const message =
    pctDone === 1
      ? "🔥 Perfect workout!"
      : pctDone > 0.5
        ? "Great job! Keep pushing! 💪"
        : "You showed up. That's what matters. 🚀";

  const nextInfo = useMemo(() => {
    const selected = dayjs(date);
    const today = dayjs();
    if (selected.isSame(today, "day")) {
      const tomorrow = selected.add(1, "day");
      const twd = tomorrow.format("dddd");
      return {
        label: "Tomorrow",
        title: (planMap?.[twd] || DEFAULT_PLAN[twd])?.title || "No plan",
      };
    }
    return {
      label: wd,
      title: plan?.title || "No plan",
    };
  }, [date, wd, plan, planMap]);

  const getBMICategory = (bmi) => {
    if (bmi < 18.5) return "Underweight";
    if (bmi < 25) return "Normal";
    if (bmi < 30) return "Overweight";
    if (bmi < 35) return "Obese I";
    if (bmi < 40) return "Obese II";
    return "Obese III";
  };

  // Resolve BMI weight (selected day or most recent prior weight)
  const bmiWeight = useMemo(() => {
    if (entry?.weight != null) return Number(entry.weight);
    const priorKeys = Object.keys(logs || {})
      .filter((k) => logs[k]?.weight != null && k <= dateKey)
      .sort();
    return priorKeys.length ? Number(logs[priorKeys.at(-1)].weight) : null;
  }, [entry?.weight, logs, dateKey]);

  const bmi =
    bmiWeight != null
      ? Number((bmiWeight / Math.pow(HEIGHT_CM / 100, 2)).toFixed(1))
      : null;

  // Slide 2: SVG Weight Chart
  const weightPoints = useMemo(() => {
    return Object.keys(logs || {})
      .filter((k) => logs[k]?.weight != null)
      .sort()
      .slice(-14)
      .map((k) => ({ k, v: Number(logs[k].weight) }));
  }, [logs]);

  // Slide 2: Weekly Muscle Volume
  const muscleVolume = useMemo(() => {
    const totals = Object.fromEntries(
      Object.keys(MUSCLE_KEYWORDS).map((m) => [m, 0]),
    );
    const mon = dayjs(date).startOf("week").add(1, "day");
    for (let i = 0; i < 7; i++) {
      const k = mon.add(i, "day").format("YYYY-MM-DD");
      const e = logs?.[k];
      if (!e) continue;
      for (const sec of ["left", "right", "finisher"]) {
        const arr = e[sec];
        if (!Array.isArray(arr)) continue;
        arr.forEach((item) => {
          const done = typeof item === "object" ? item?.done : !!item;
          if (!done) return;
          const name = typeof item === "object" ? item?.name || "" : "";
          const sets = parseSetsCount(name);
          for (const [m, keys] of Object.entries(MUSCLE_KEYWORDS)) {
            if (keys.some((kw) => name.includes(kw))) {
              totals[m] += sets;
            }
          }
        });
      }
    }
    return totals;
  }, [logs, date]);

  // Slide 3: Lift History & PRs
  const loggedExList = useMemo(() => collectLoggedExercises(logs), [logs]);
  const activeHistEx =
    selectedHistEx &&
    loggedExList.some((n) => n.toLowerCase() === selectedHistEx.toLowerCase())
      ? selectedHistEx
      : loggedExList[0] || "";
  const histRows = useMemo(
    () => getExerciseHistory(logs, activeHistEx),
    [logs, activeHistEx],
  );
  const personalBestKg = histRows.length
    ? Math.max(...histRows.map((h) => h.kg))
    : 0;

  const handleTouchStart = (e) => {
    startX.current = e.touches[0].clientX;
    startY.current = e.touches[0].clientY;
  };
  const handleTouchEnd = (e) => {
    const dx = e.changedTouches[0].clientX - startX.current;
    const dy = e.changedTouches[0].clientY - startY.current;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy)) {
      setIndex((i) =>
        dx < 0 ? (i + 1) % slideCount : (i - 1 + slideCount) % slideCount,
      );
    }
  };

  const renderHeader = (title) => (
    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-3 pb-2 border-b border-emerald-500/20 gap-2 min-w-0">
      <h3 className="font-bold bg-gradient-to-r from-emerald-300 via-teal-200 to-cyan-300 bg-clip-text text-transparent text-sm sm:text-base md:text-lg truncate">
        {title}
      </h3>
      <div className="flex items-center gap-2 w-full min-w-0 sm:w-auto">
        <div className="flex items-center gap-2 bg-white/5 rounded-xl px-2.5 py-1.5 border border-emerald-400/20 flex-1 min-w-0 sm:flex-none sm:w-48 justify-between">
          <div className="flex flex-col leading-tight min-w-0 flex-1">
            <span className="text-[10px] font-semibold text-emerald-200 truncate">
              {nextInfo.label}
            </span>
            <span className="text-[9px] text-emerald-100/80 truncate">
              {nextInfo.title}
            </span>
          </div>
          <span className="text-base flex-shrink-0">💪</span>
        </div>
        <span
          className={`text-[10px] px-2.5 py-1.5 rounded-lg font-semibold whitespace-nowrap flex-shrink-0 ${
            entry?.done
              ? "bg-gradient-to-r from-emerald-500 to-teal-500 text-white"
              : "bg-gray-800 text-gray-300 border border-gray-600/40"
          }`}
        >
          {entry?.done ? "✅ Done" : "⭕ Not Done"}
        </span>
      </div>
    </div>
  );

  return (
    <div className="relative w-full min-w-0">
      <button
        type="button"
        onClick={() => setIndex((i) => (i - 1 + slideCount) % slideCount)}
        aria-label="Previous summary slide"
        className="absolute left-0 rounded-r top-1/2 -translate-y-1/2 z-20 bg-[#0F766E]/60 border-r border-emerald-400/40 px-2 py-1.5 text-emerald-300 hover:bg-emerald-500/80 text-sm font-medium"
      >
        ‹
      </button>
      <button
        type="button"
        onClick={() => setIndex((i) => (i + 1) % slideCount)}
        aria-label="Next summary slide"
        className="absolute right-0 rounded-l top-1/2 -translate-y-1/2 z-20 bg-[#0F766E]/60 border-l border-emerald-400/40 px-2 py-1.5 text-emerald-300 hover:bg-emerald-500/80 text-sm font-medium"
      >
        ›
      </button>

      <div
        className="overflow-hidden w-full rounded-2xl bg-gradient-to-br from-[#B82132] via-[#183D3D] to-[#0F0F0F] border border-emerald-500/30 touch-pan-y"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <div
          className="flex w-full transition-transform duration-500"
          style={{ transform: `translateX(-${index * 100}%)` }}
        >
          {/* SLIDE 0: Daily Summary */}
          <div className="w-full min-w-0 flex-shrink-0 box-border px-7 sm:px-9 py-3 sm:py-4 text-[#E8FFFA] space-y-3">
            {renderHeader("Daily Summary")}

            <div className="bg-black/25 rounded-xl border border-emerald-400/30 overflow-hidden">
              <div className="px-3 py-1.5 bg-black/20 border-b border-emerald-400/20 text-xs text-emerald-200 font-medium">
                📅 {fmtDisp(date)}
              </div>
              <div className="px-3 py-2 flex flex-wrap gap-1.5">
                {musclesWorked.length > 0 ? (
                  musclesWorked.map((m) => (
                    <span
                      key={m}
                      className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-xs text-emerald-200"
                    >
                      {m}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-gray-400 italic">None</span>
                )}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="bg-white/5 p-3 rounded-xl border border-orange-500/30">
                <div className="text-[10px] text-orange-300/80 font-semibold">
                  🔥 Cal
                </div>
                <div className="text-xl font-bold text-orange-100 mt-1">
                  {entry?.calories ?? "—"}
                </div>
                <div className="text-[10px] opacity-60">Today</div>
              </div>
              <div className="bg-white/5 p-3 rounded-xl border border-cyan-500/30">
                <div className="text-[10px] text-cyan-300/80 font-semibold">
                  ⚖️ Wt
                </div>
                <div className="text-xl font-bold text-cyan-100 mt-1">
                  {entry?.weight != null ? `${entry.weight} kg` : "—"}
                </div>
                <div className="text-[10px] opacity-60">
                  {entry?.weight != null ? "Logged" : "No data"}
                </div>
              </div>
              <div className="bg-white/5 p-3 rounded-xl border border-purple-500/30">
                <div className="text-[10px] text-purple-300/80 font-semibold">
                  📊 BMI
                </div>
                <div className="text-xl font-bold text-purple-100 mt-1">
                  {bmi != null ? bmi.toFixed(1) : "—"}
                </div>
                <div className="text-[10px] text-purple-200/80">
                  {bmi != null ? getBMICategory(bmi) : "Not logged"}
                </div>
              </div>
            </div>

            <div className="bg-black/25 rounded-xl border border-emerald-400/30 p-3">
              <div className="text-[10px] uppercase tracking-wider text-emerald-200/80 font-semibold mb-1.5">
                Exercises Completed
              </div>
              {performed.some((p) => p?.done) ? (
                <div className="space-y-1 max-h-28 overflow-y-auto text-xs text-emerald-100">
                  {planExercises.map((ex, i) =>
                    performed[i]?.done ? (
                      <div key={i}>
                        ✓ {ex}
                        {Number(performed[i]?.kg) > 0 && (
                          <span className="text-emerald-300/80 ml-1">
                            ({performed[i].kg} kg
                            {Number(performed[i]?.reps) > 0
                              ? ` × ${performed[i].reps}`
                              : ""}
                            )
                          </span>
                        )}
                      </div>
                    ) : null,
                  )}
                </div>
              ) : (
                <div className="text-xs text-gray-400 italic">
                  No exercises logged for this day
                </div>
              )}
            </div>

            <div className="bg-black/25 rounded-xl border border-emerald-400/30 p-3 text-xs flex justify-between gap-2">
              <span className="text-emerald-200/80 font-semibold">
                Extra Activity
              </span>
              <span className="text-right text-emerald-100">
                {[
                  entry?.running?.distanceKm || entry?.running?.durationMinutes
                    ? `🏃 ${entry.running.distanceKm || 0} km · ${entry.running.durationMinutes || 0} min ${entry.running.mood || ""}`
                    : "",
                  entry?.yogaMinutes ? `🧘 ${entry.yogaMinutes} min yoga` : "",
                  entry?.otherExercises || "",
                ]
                  .filter(Boolean)
                  .join(" • ") || "None"}
              </span>
            </div>
          </div>

          {/* SLIDE 1: Enhanced Summary */}
          <div className="w-full min-w-0 flex-shrink-0 box-border px-7 sm:px-9 py-3 sm:py-4 text-[#E8FFFA] space-y-3">
            {renderHeader("Enhanced Summary")}
            <div className="grid grid-cols-2 gap-2.5">
              <div className="bg-white/5 p-3 rounded-xl border border-emerald-400/30">
                <div className="text-[10px] uppercase text-emerald-200/70">
                  Sets Volume
                </div>
                <div className="text-lg font-bold text-emerald-100">
                  {doneSets}
                  <span className="text-xs text-emerald-300/60">
                    /{totalSets}
                  </span>
                </div>
              </div>
              <div className="bg-white/5 p-3 rounded-xl border border-teal-400/30">
                <div className="text-[10px] uppercase text-teal-200/70">
                  Duration
                </div>
                <div className="text-lg font-bold text-teal-100">
                  {entry?.duration
                    ? `${entry.duration.hours || 0}h ${entry.duration.minutes || 0}m`
                    : "—"}
                </div>
              </div>
              <div className="bg-white/5 p-3 rounded-xl border border-cyan-400/30">
                <div className="text-[10px] uppercase text-cyan-200/70">
                  Score
                </div>
                <div className="text-lg font-bold text-cyan-100">
                  {perfScore}
                  <span className="text-xs text-cyan-300/60">/100</span>
                </div>
              </div>
              <div className="bg-white/5 p-3 rounded-xl border border-emerald-400/30">
                <div className="text-[10px] uppercase text-emerald-200/70">
                  Mood
                </div>
                <div className="text-lg font-bold text-emerald-100">
                  {entry?.mood ?? "—"}
                </div>
              </div>
            </div>

            <div className="bg-white/5 p-3 rounded-xl border border-orange-400/30">
              <div className="text-[10px] uppercase text-orange-200/80 font-semibold mb-1.5">
                🔥 Calories
              </div>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div>
                  <div className="text-[10px] text-orange-200/70">Target</div>
                  <div className="text-base font-bold">{CAL_GOAL}</div>
                </div>
                <div>
                  <div className="text-[10px] text-emerald-200/70">Burned</div>
                  <div className="text-base font-bold">
                    {entry?.calories ?? "—"}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-gray-300/70">Diff</div>
                  <div
                    className={`text-base font-bold ${
                      entry?.calories == null
                        ? "text-gray-400"
                        : Number(entry.calories) - CAL_GOAL >= 0
                          ? "text-emerald-300"
                          : "text-red-300"
                    }`}
                  >
                    {entry?.calories == null
                      ? "—"
                      : Number(entry.calories) - CAL_GOAL >= 0
                        ? `+${Number(entry.calories) - CAL_GOAL}`
                        : Number(entry.calories) - CAL_GOAL}
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white/5 p-3 rounded-xl border border-emerald-400/30 flex justify-between items-center">
              <div>
                <div className="text-[10px] uppercase text-emerald-200/70">
                  Weight Trend
                </div>
                <div className="text-base font-bold">
                  {weightTrend != null
                    ? weightTrend > 0
                      ? `↗️ +${weightTrend.toFixed(1)} kg`
                      : weightTrend < 0
                        ? `↘️ ${weightTrend.toFixed(1)} kg`
                        : "→ 0.0 kg"
                    : "—"}
                </div>
              </div>
              <span className="text-xl">
                {weightTrend > 0 ? "📈" : weightTrend < 0 ? "📉" : "➡️"}
              </span>
            </div>

            <div className="bg-white/5 p-3 rounded-xl border border-emerald-400/30 text-xs italic text-emerald-100">
              💪 {message}
            </div>
          </div>

          {/* SLIDE 2: Weight Chart & Weekly Muscle Volume */}
          <div className="w-full min-w-0 flex-shrink-0 box-border px-7 sm:px-9 py-3 sm:py-4 text-[#E8FFFA] space-y-3">
            {renderHeader("Weight Chart & Volume")}
            <div className="bg-black/25 p-3 rounded-xl border border-emerald-400/30">
              <div className="text-[10px] uppercase text-emerald-200/80 font-semibold mb-1.5">
                Weight Trend (Last 14 Logs)
              </div>
              {weightPoints.length >= 2 ? (
                (() => {
                  const vals = weightPoints.map((p) => p.v);
                  if (targetWeight && !Number.isNaN(Number(targetWeight))) {
                    vals.push(Number(targetWeight));
                  }
                  const min = Math.floor(Math.min(...vals) - 1);
                  const max = Math.ceil(Math.max(...vals) + 1);
                  const W = 400;
                  const H = 120;
                  const P = 22;
                  const x = (i) =>
                    P + (i / (weightPoints.length - 1)) * (W - P * 2);
                  const y = (v) =>
                    H - P - ((v - min) / Math.max(1, max - min)) * (H - P * 2);
                  const poly = weightPoints
                    .map((p, i) => `${x(i)},${y(p.v)}`)
                    .join(" ");
                  const tNum = Number(targetWeight);
                  const tY =
                    targetWeight && !Number.isNaN(tNum) ? y(tNum) : null;
                  return (
                    <svg
                      viewBox={`0 0 ${W} ${H}`}
                      className="w-full h-auto block"
                      role="img"
                      aria-label="Weight trend chart"
                    >
                      {tY !== null && (
                        <line
                          x1={P}
                          y1={tY}
                          x2={W - P}
                          y2={tY}
                          stroke="#f0b429"
                          strokeDasharray="5 5"
                          strokeWidth="1.5"
                        />
                      )}
                      <polyline
                        fill="none"
                        stroke="#4fe8cf"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        points={poly}
                      />
                      {weightPoints.map((p, i) => (
                        <circle
                          key={p.k}
                          cx={x(i)}
                          cy={y(p.v)}
                          r="3.5"
                          fill="#4fe8cf"
                        />
                      ))}
                    </svg>
                  );
                })()
              ) : (
                <div className="text-xs text-gray-400 italic py-4 text-center">
                  Log at least 2 weights to plot your trend line.
                </div>
              )}
            </div>

            <div className="bg-black/25 p-3 rounded-xl border border-emerald-400/30 space-y-1.5">
              <div className="text-[10px] uppercase text-emerald-200/80 font-semibold">
                Weekly Muscle Volume (Sets)
              </div>
              {(() => {
                const maxVal = Math.max(1, ...Object.values(muscleVolume));
                return Object.entries(muscleVolume).map(([m, v]) => (
                  <div
                    key={m}
                    className="grid grid-cols-[72px_1fr_46px] items-center gap-2 text-xs"
                  >
                    <span className="text-emerald-100">{m}</span>
                    <div className="h-2 rounded-full bg-black/40 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-cyan-300"
                        style={{ width: `${(v / maxVal) * 100}%` }}
                      />
                    </div>
                    <span className="text-right text-emerald-200 font-semibold">
                      {v}s
                    </span>
                  </div>
                ));
              })()}
            </div>
          </div>

          {/* SLIDE 3: Lift History & PRs */}
          <div className="w-full min-w-0 flex-shrink-0 box-border px-7 sm:px-9 py-3 sm:py-4 text-[#E8FFFA] space-y-3">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-emerald-500/20 flex-wrap min-w-0">
              <h3 className="font-bold bg-gradient-to-r from-emerald-300 via-teal-200 to-cyan-300 bg-clip-text text-transparent text-sm sm:text-base md:text-lg truncate">
                📈 Lift History & PRs
              </h3>
              {loggedExList.length > 0 && (
                <select
                  value={activeHistEx}
                  onChange={(e) => onSelectHistEx?.(e.target.value)}
                  aria-label="Select exercise for history"
                  className="max-w-[210px] px-2.5 py-1 rounded-lg bg-[#07201f] border border-emerald-500/40 text-xs text-emerald-100 font-semibold"
                >
                  {loggedExList.map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {loggedExList.length > 0 ? (
              <>
                <div className="bg-white/5 px-3 py-2 rounded-xl border border-emerald-400/30 flex items-center justify-between flex-wrap gap-2 text-xs">
                  <span className="font-semibold text-emerald-200 truncate">
                    {activeHistEx}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-200 font-bold">
                    Personal Best: {personalBestKg} kg • {histRows.length}{" "}
                    session{histRows.length === 1 ? "" : "s"}
                  </span>
                </div>
                <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
                  {histRows.map((h, i) => (
                    <div
                      key={`${h.date}-${i}`}
                      className="flex items-center justify-between px-3 py-2 rounded-xl bg-black/25 border border-emerald-400/20 text-xs"
                    >
                      <span className="font-semibold text-emerald-100">
                        {fmtDisp(h.date)}
                      </span>
                      <span className="text-emerald-200 font-medium">
                        {h.kg ? `${h.kg} kg` : "—"}
                        {h.reps ? ` × ${h.reps} reps` : ""}
                        {h.kg === personalBestKg && personalBestKg > 0 && (
                          <span className="ml-2 px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/50 text-amber-300 text-[10px] font-bold">
                            🏆 PR
                          </span>
                        )}
                      </span>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="bg-black/25 rounded-xl border border-emerald-400/30 p-8 text-center">
                <div className="text-3xl mb-2">🏋️</div>
                <div className="text-sm font-bold text-emerald-200">
                  No lift weights logged yet
                </div>
                <div className="text-xs text-emerald-100/70 mt-1">
                  Tap 📝 on any exercise to record kg × reps and track PRs.
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="flex justify-center gap-2 pb-2.5">
          {[0, 1, 2, 3].map((i) => (
            <button
              key={i}
              type="button"
              onClick={() => setIndex(i)}
              aria-label={`Go to summary slide ${i + 1}`}
              className={`w-2.5 h-2.5 rounded-full p-0 border-0 transition-all ${
                index === i ? "bg-emerald-400 scale-125" : "bg-emerald-400/30"
              }`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

/* -------------------- Exercise Column with kg × reps & PRs -------------------- */
function ExerciseColumn({
  title,
  items = [],
  dayPlanItems = [],
  color = "emerald",
  section,
  toggle,
  onUpdateLift,
  onOpenHistory,
  logs = {},
  doneState = {},
  dateKey,
}) {
  const [openIdx, setOpenIdx] = useState(null);

  const isBooleanArray =
    Array.isArray(items) && items.every((item) => typeof item === "boolean");

  const titleColor =
    color === "cyan"
      ? "text-cyan-300"
      : color === "teal"
        ? "text-teal-300"
        : "text-emerald-300";

  const tagBg =
    color === "cyan"
      ? "bg-cyan-500/20 text-cyan-200"
      : color === "teal"
        ? "bg-teal-500/20 text-teal-200"
        : "bg-emerald-500/20 text-emerald-200";

  const isLocked = !!logs?.[dateKey]?.done || !!doneState?.[dateKey];

  return (
    <div className="group rounded-2xl p-4 sm:p-5 border border-white/10 transition-all bg-gradient-to-br from-[#0F0F0F] via-[#183D3D] to-[#B82132]/80">
      <div className="flex items-center justify-between mb-3">
        <h3 className={`font-bold ${titleColor} text-base sm:text-lg`}>
          {title}
        </h3>
        <span className={`text-xs ${tagBg} px-2 py-1 rounded-full font-medium`}>
          {countDone(items)}
        </span>
      </div>

      <ul className="space-y-2.5">
        {dayPlanItems.map((exercise, i) => {
          const rawItem = isBooleanArray ? null : items[i];
          const isDone = isBooleanArray ? !!items[i] : !!rawItem?.done;
          const exerciseName =
            typeof exercise === "string"
              ? exercise
              : exercise?.name || rawItem?.name || "";
          const curKg = rawItem?.kg ?? "";
          const curReps = rawItem?.reps ?? "";

          const hist = getExerciseHistory(logs, exerciseName);
          const prevSession = hist.find((h) => h.date < dateKey);
          const bestKg = hist.length ? Math.max(...hist.map((h) => h.kg)) : 0;
          const kgNum = Number(curKg) || 0;
          const isPR = kgNum > 0 && kgNum >= bestKg && hist.length > 0;
          const deltaKg =
            kgNum > 0 && prevSession?.kg > 0 ? kgNum - prevSession.kg : null;

          return (
            <li
              key={i}
              className="rounded-xl border border-white/5 bg-black/20 p-2 space-y-1.5"
            >
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={isLocked}
                  onClick={() => {
                    if (!isLocked) {
                      toggle(section, i, dateKey);
                      if (!isDone && !kgNum && section !== "finisher") {
                        setOpenIdx(i);
                      }
                    }
                  }}
                  className={`flex-1 flex items-center gap-2.5 text-left bg-transparent border-0 p-1 rounded-lg transition-all ${
                    isLocked
                      ? "opacity-50 cursor-not-allowed"
                      : "cursor-pointer"
                  }`}
                >
                  <span className="text-lg shrink-0">
                    {isDone ? "✅" : "⭕"}
                  </span>
                  <span
                    className={`text-xs sm:text-sm ${
                      isDone
                        ? "text-emerald-200 line-through opacity-80"
                        : "text-gray-200"
                    }`}
                  >
                    {exerciseName}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={isLocked}
                  onClick={() => setOpenIdx(openIdx === i ? null : i)}
                  title="Log kg × reps"
                  className="px-2 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-xs border-0"
                >
                  📝
                </button>
                <button
                  type="button"
                  onClick={() => onOpenHistory?.(exerciseName)}
                  title="View lift history"
                  className="px-2 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-xs border-0"
                >
                  📈
                </button>
              </div>

              {(kgNum > 0 || prevSession) && (
                <div className="flex flex-wrap items-center gap-2 pl-7 text-[11px] text-emerald-200/80">
                  {kgNum > 0 && (
                    <span className="font-bold text-emerald-100">
                      {kgNum} kg{Number(curReps) > 0 ? ` × ${curReps}` : ""}
                    </span>
                  )}
                  {deltaKg !== null && deltaKg !== 0 && (
                    <span
                      className={
                        deltaKg > 0
                          ? "text-emerald-300 font-bold"
                          : "text-red-300 font-bold"
                      }
                    >
                      {deltaKg > 0 ? "+" : ""}
                      {deltaKg.toFixed(1)} kg
                    </span>
                  )}
                  {isPR && (
                    <span className="px-1.5 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/50 text-amber-300 text-[10px] font-bold">
                      🏆 PR
                    </span>
                  )}
                  {prevSession && (
                    <span className="text-emerald-300/60">
                      Last: {prevSession.kg} kg
                      {prevSession.reps ? ` × ${prevSession.reps}` : ""}
                    </span>
                  )}
                </div>
              )}

              {openIdx === i && !isLocked && (
                <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:pl-7 pt-1.5 w-full min-w-0">
                  <div className="flex items-center gap-1.5 flex-1 min-w-0">
                    <input
                      type="number"
                      step="0.5"
                      min="0"
                      placeholder="kg"
                      aria-label="Weight in kg"
                      value={curKg}
                      onChange={(e) =>
                        onUpdateLift?.(section, i, dateKey, {
                          kg: e.target.value,
                        })
                      }
                      onKeyDown={(e) => e.key === "Enter" && setOpenIdx(null)}
                      className="w-0 flex-1 min-w-0 px-2 py-1.5 rounded-lg bg-black/50 border border-emerald-400/40 text-xs text-white text-center"
                    />
                    <span
                      className="text-xs text-emerald-300 shrink-0"
                      aria-hidden="true"
                    >
                      ×
                    </span>
                    <input
                      type="number"
                      min="0"
                      placeholder="reps"
                      aria-label="Reps"
                      value={curReps}
                      onChange={(e) =>
                        onUpdateLift?.(section, i, dateKey, {
                          reps: e.target.value,
                        })
                      }
                      onKeyDown={(e) => e.key === "Enter" && setOpenIdx(null)}
                      className="w-0 flex-1 min-w-0 px-2 py-1.5 rounded-lg bg-black/50 border border-emerald-400/40 text-xs text-white text-center"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setOpenIdx(null)}
                    className="w-full sm:w-auto shrink-0 px-3 py-1.5 rounded-lg bg-emerald-600/80 hover:bg-emerald-600 text-white text-xs font-semibold border-0"
                  >
                    Done
                  </button>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/* -------------------- Glass Modal -------------------- */
function Modal({ children, onClose, onEnter }) {
  useEffect(() => {
    const handler = (e) => {
      if (e.key === "Escape") onClose();
      if (e.key === "Enter" && onEnter && e.target.tagName !== "TEXTAREA") {
        onEnter();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose, onEnter]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div className="absolute inset-0 bg-black/65 backdrop-blur-sm" />
      <div
        className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl p-6 bg-[#0f2424]/95 backdrop-blur-2xl border border-emerald-400/30 shadow-xl text-[#E8FFFA]"
        onClick={(e) => e.stopPropagation()}
      >
        {children}
      </div>
    </div>
  );
}

/* -------------------- Exported Gym Component -------------------- */
export default function Gym({ dashboardState, updateDashboard }) {
  const today = dayjs();
  const todayIso = today.format("YYYY-MM-DD");
  const todayName = today.format("dddd");
  const defaultDay = WEEK.includes(todayName) ? todayName : "Monday";

  const [date, setDate] = useState(dayjs());
  const [weekday, setWeekday] = useState(defaultDay);
  const userChangedWeekday = useRef(false);

  const [logs, setLogs] = useState({});
  const [doneState, setDoneState] = useState({});
  const [currWeight, setCurrWeight] = useState("");
  const [targetWeight, setTargetWeight] = useState("");
  const [sundayQuote, setSundayQuote] = useState(
    "Fetching your motivational quote...",
  );
  const [hasLoadedInitialData, setHasLoadedInitialData] = useState(false);

  // Plan overrides (card-based Edit Plan modal)
  const [planOverrides, setPlanOverrides] = useState({});
  const [showPlanModal, setShowPlanModal] = useState(false);
  const [draftPlan, setDraftPlan] = useState({
    title: "",
    left: [],
    right: [],
    finisher: [],
  });
  const [newPlanItem, setNewPlanItem] = useState({
    left: "",
    right: "",
    finisher: "",
  });

  // Lift History modal
  const [historyModalEx, setHistoryModalEx] = useState(null);
  const [selectedHistEx, setSelectedHistEx] = useState("");

  // Workout Log modal
  const [showModal, setShowModal] = useState(false);
  const [modalDateKey, setModalDateKey] = useState(todayIso);
  const [caloriesInput, setCaloriesInput] = useState("");
  const [weightInput, setWeightInput] = useState("");
  const [heightInput, setHeightInput] = useState(String(HEIGHT_CM));
  const [waterInput, setWaterInput] = useState("0");
  const [durationHours, setDurationHours] = useState(0);
  const [durationMinutes, setDurationMinutes] = useState(0);
  const [moodInput, setMoodInput] = useState("🙂");
  const [editLeft, setEditLeft] = useState([]);
  const [editRight, setEditRight] = useState([]);
  const [editFinisher, setEditFinisher] = useState([]);
  const [isEditingTarget, setIsEditingTarget] = useState(false);
  const [isEditingCurrent, setIsEditingCurrent] = useState(false);
  const [runningDistance, setRunningDistance] = useState("");
  const [runningDuration, setRunningDuration] = useState("");
  const [runningMood, setRunningMood] = useState("");
  const [runningNotes, setRunningNotes] = useState("");
  const [yogaMinutesInput, setYogaMinutesInput] = useState("");
  const [otherExercisesInput, setOtherExercisesInput] = useState("");

  // Reset / Clear Day modal
  const [showResetModal, setShowResetModal] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [resetType, setResetType] = useState("");

  // Floating Rest Timer (kept commented out per request)
  // const [timerPreset, setTimerPreset] = useState(90);
  // const [timerLeft, setTimerLeft] = useState(90);
  // const [timerRunning, setTimerRunning] = useState(false);

  const planMap = useMemo(() => {
    const merged = {};
    for (const d of WEEK) {
      merged[d] = {
        ...DEFAULT_PLAN[d],
        ...(planOverrides?.[d] || {}),
      };
    }
    return merged;
  }, [planOverrides]);

  // useEffect(() => { ... }, [timerRunning]);

  useEffect(() => {
    if (!dashboardState) return;
    setLogs((prev) => {
      const incoming = dashboardState.wd_gym_logs || {};
      if (!hasLoadedInitialData) return incoming;
      const merged = {};
      const allKeys = new Set([...Object.keys(prev), ...Object.keys(incoming)]);
      allKeys.forEach((k) => {
        merged[k] = prev[k] || incoming[k];
      });
      return merged;
    });
    setDoneState((prev) => ({
      ...prev,
      ...(dashboardState.wd_done || {}),
    }));
    if (dashboardState.wd_plan_overrides) {
      setPlanOverrides(dashboardState.wd_plan_overrides);
    }
    setCurrWeight(
      dashboardState.wd_goals?.currentWeight != null
        ? String(dashboardState.wd_goals.currentWeight)
        : "",
    );
    setTargetWeight(
      dashboardState.wd_goals?.targetWeight != null
        ? String(dashboardState.wd_goals.targetWeight)
        : "",
    );
    if (!hasLoadedInitialData) setHasLoadedInitialData(true);
  }, [dashboardState, hasLoadedInitialData]);

  useEffect(() => {
    const t = dashboardState?.wd_goals?.targetWeight;
    const c = dashboardState?.wd_goals?.currentWeight;
    setTargetWeight(t != null ? String(t) : "");
    setCurrWeight(c != null ? String(c) : "");
    setIsEditingTarget(t == null || t === "");
    setIsEditingCurrent(c == null || c === "");
  }, [dashboardState?.wd_goals]);

  useEffect(() => {
    setWeekday(dayjs(date).format("dddd"));
  }, [date]);

  useEffect(() => {
    if (!userChangedWeekday.current) return;
    const startOfWeek = dayjs().startOf("week").add(1, "day");
    setDate(startOfWeek.add(WEEK.indexOf(weekday), "day"));
    userChangedWeekday.current = false;
  }, [weekday]);

  useEffect(() => {
    if (weekday === "Sunday") {
      fetchSundayQuote({ cooldownSeconds: 60 })
        .then((text) => setSundayQuote(text))
        .catch(() =>
          setSundayQuote(
            "Recovery is just as important as training. Rest, recharge, and come back stronger.",
          ),
        );
    }
  }, [weekday]);

  const getEntry = useCallback(
    (dateKey) => {
      const entryWeekday = dayjs(dateKey).format("dddd");
      const plan = planMap[entryWeekday] || DEFAULT_PLAN[entryWeekday] || {};
      const existing = logs[dateKey];

      const normalize = (planList = [], savedList = []) =>
        planList.map((name, i) => {
          const saved = savedList?.[i];
          if (saved && typeof saved === "object") {
            return {
              name,
              done: !!saved.done,
              kg: saved.kg ?? "",
              reps: saved.reps ?? "",
            };
          }
          if (typeof saved === "boolean") {
            return { name, done: saved, kg: "", reps: "" };
          }
          return { name, done: false, kg: "", reps: "" };
        });

      return {
        weekday: existing?.weekday ?? entryWeekday,
        left: normalize(plan.left, existing?.left),
        right: normalize(plan.right, existing?.right),
        finisher: normalize(plan.finisher, existing?.finisher),
        calories: existing?.calories ?? null,
        weight: existing?.weight ?? null,
        bmi: existing?.bmi ?? null,
        done: existing?.done ?? false,
        duration: existing?.duration ?? null,
        mood: existing?.mood ?? null,
        water: existing?.water ?? 0,
        habits: existing?.habits ?? {},
        running: existing?.running ?? {
          distanceKm: null,
          durationMinutes: null,
          notes: "",
        },
        otherExercises: existing?.otherExercises ?? "",
        yogaMinutes: existing?.yogaMinutes ?? null,
      };
    },
    [logs, planMap],
  );

  const toggle = (section, index, dateKey) => {
    setLogs((prev) => {
      const base = prev[dateKey] || getEntry(dateKey);
      const arr = Array.isArray(base[section]) ? [...base[section]] : [];
      if (!arr[index]) return prev;
      const cur =
        typeof arr[index] === "object"
          ? arr[index]
          : { name: "", done: !!arr[index], kg: "", reps: "" };
      arr[index] = { ...cur, done: !cur.done };
      const next = {
        ...prev,
        [dateKey]: { ...base, [section]: arr },
      };
      updateDashboard?.({ wd_gym_logs: next });
      return next;
    });
  };

  const handleUpdateLift = (section, index, dateKey, patch) => {
    setLogs((prev) => {
      const base = prev[dateKey] || getEntry(dateKey);
      const arr = Array.isArray(base[section]) ? [...base[section]] : [];
      const cur =
        typeof arr[index] === "object"
          ? arr[index]
          : { name: "", done: !!arr[index], kg: "", reps: "" };
      arr[index] = { ...cur, ...patch };
      if (patch.kg) setSelectedHistEx(cur.name || "");
      const next = {
        ...prev,
        [dateKey]: { ...base, [section]: arr },
      };
      updateDashboard?.({ wd_gym_logs: next });
      return next;
    });
  };

  const toggleWater = (targetDateKey, delta) => {
    if (dayjs(targetDateKey).isAfter(dayjs(), "day")) return;
    setLogs((prev) => {
      const base = prev[targetDateKey] || getEntry(targetDateKey);
      const nextWater = Math.max(
        0,
        Math.min(30, (Number(base.water) || 0) + delta),
      );
      const next = {
        ...prev,
        [targetDateKey]: { ...base, water: nextWater },
      };
      updateDashboard?.({ wd_gym_logs: next });
      return next;
    });
  };

  const toggleHabit = (targetDateKey, habitId) => {
    if (dayjs(targetDateKey).isAfter(dayjs(), "day")) return;
    setLogs((prev) => {
      const base = prev[targetDateKey] || getEntry(targetDateKey);
      const habits = {
        ...(base.habits || {}),
        [habitId]: !base.habits?.[habitId],
      };
      const next = {
        ...prev,
        [targetDateKey]: { ...base, habits },
      };
      updateDashboard?.({ wd_gym_logs: next });
      return next;
    });
  };

  const toggleMarkAll = (targetDateKey) => {
    const base = logs?.[targetDateKey] || getEntry(targetDateKey);
    const left = Array.isArray(base.left) ? base.left : [];
    const right = Array.isArray(base.right) ? base.right : [];
    const finisher = Array.isArray(base.finisher) ? base.finisher : [];

    const allCurrentlyDone =
      left.length > 0 &&
      countDone(left) === left.length &&
      countDone(right) === right.length &&
      countDone(finisher) === finisher.length;
    const val = !allCurrentlyDone;

    const updatedEntry = {
      ...base,
      left: left.map((e) => ({ ...e, done: val })),
      right: right.map((e) => ({ ...e, done: val })),
      finisher: finisher.map((e) => ({ ...e, done: val })),
      done: false,
    };

    setLogs((prev) => {
      const next = { ...prev, [targetDateKey]: updatedEntry };
      updateDashboard?.({ wd_gym_logs: next });
      return next;
    });
  };

  const openPlanEditor = () => {
    const p = planMap[weekday] || DEFAULT_PLAN[weekday] || {};
    setDraftPlan({
      title: p.title || weekday,
      left: [...(p.left || [])],
      right: [...(p.right || [])],
      finisher: [...(p.finisher || [])],
    });
    setNewPlanItem({ left: "", right: "", finisher: "" });
    setShowPlanModal(true);
  };

  const removePlanItem = (section, idx) => {
    setDraftPlan((prev) => ({
      ...prev,
      [section]: (prev?.[section] || []).filter((_, i) => i !== idx),
    }));
  };

  const resetDayPlanToDefault = async () => {
    const fallback = DEFAULT_PLAN[weekday] || {
      title: `${weekday} Workout`,
      left: [],
      right: [],
      finisher: [],
    };
    const cloned = {
      title: fallback.title,
      left: [...(fallback.left || [])],
      right: [...(fallback.right || [])],
      finisher: [...(fallback.finisher || [])],
    };

    setDraftPlan(cloned);
    setNewPlanItem({ left: "", right: "", finisher: "" });

    const nextOverrides = { ...(planOverrides || {}) };
    delete nextOverrides[weekday];
    setPlanOverrides(nextOverrides);

    await updateDashboard?.({
      wd_plan_overrides: nextOverrides,
      wd_gym_logs: logs,
      wd_done: doneState,
      wd_goals: {
        targetWeight,
        currentWeight: currWeight,
      },
    });
    toast.success(`Reset ${weekday}'s plan to default`);
  };

  const savePlanOverride = async () => {
    const nextOverrides = {
      ...planOverrides,
      [weekday]: {
        ...(planMap[weekday] || DEFAULT_PLAN[weekday]),
        title: draftPlan.title.trim() || weekday,
        left: draftPlan.left.filter((s) => s.trim()),
        right: draftPlan.right.filter((s) => s.trim()),
        finisher: draftPlan.finisher.filter((s) => s.trim()),
      },
    };
    setPlanOverrides(nextOverrides);
    setShowPlanModal(false);
    await updateDashboard?.({ wd_plan_overrides: nextOverrides });
    toast.success(`Updated ${weekday}'s plan`);
  };

  const openModal = () => {
    if (dayjs(date).isAfter(dayjs(), "day")) {
      toast.error("Can't complete future workouts");
      return;
    }
    const targetKey = dayjs(date).format("YYYY-MM-DD");
    const e = logs[targetKey] || getEntry(targetKey);

    setModalDateKey(targetKey);
    setCaloriesInput(e.calories != null ? String(e.calories) : "");
    setWeightInput(e.weight != null ? String(e.weight) : "");
    setHeightInput(
      e.heightCm != null
        ? String(e.heightCm)
        : dashboardState?.wd_goals?.heightCm != null
          ? String(dashboardState.wd_goals.heightCm)
          : String(HEIGHT_CM),
    );
    setWaterInput(String(Number(e.water) || 0));
    setDurationHours(e?.duration?.hours ?? 0);
    setDurationMinutes(e?.duration?.minutes ?? 0);
    setMoodInput(e?.mood ?? "🙂");
    setEditLeft((e.left || []).map((it) => ({ ...it })));
    setEditRight((e.right || []).map((it) => ({ ...it })));
    setEditFinisher((e.finisher || []).map((it) => ({ ...it })));
    setRunningDistance(
      e?.running?.distanceKm != null ? String(e.running.distanceKm) : "",
    );
    setRunningDuration(
      e?.running?.durationMinutes != null
        ? String(e.running.durationMinutes)
        : "",
    );
    setRunningMood(e?.running?.mood ?? "");
    setRunningNotes(e?.running?.notes ?? "");
    setYogaMinutesInput(e?.yogaMinutes != null ? String(e.yogaMinutes) : "");
    setOtherExercisesInput(e?.otherExercises ?? "");
    setShowModal(true);
  };

  const handleModalDateChange = (nextKey) => {
    if (!nextKey) return;
    if (dayjs(nextKey).isAfter(dayjs(), "day")) {
      toast.error("Can't log future workouts");
      return;
    }
    const e = logs[nextKey] || getEntry(nextKey);
    setModalDateKey(nextKey);
    setDate(dayjs(nextKey));
    setCaloriesInput(e.calories != null ? String(e.calories) : "");
    setWeightInput(e.weight != null ? String(e.weight) : "");
    setHeightInput(
      e.heightCm != null
        ? String(e.heightCm)
        : dashboardState?.wd_goals?.heightCm != null
          ? String(dashboardState.wd_goals.heightCm)
          : String(HEIGHT_CM),
    );
    setWaterInput(String(Number(e.water) || 0));
    setDurationHours(e?.duration?.hours ?? 0);
    setDurationMinutes(e?.duration?.minutes ?? 0);
    setMoodInput(e?.mood ?? "🙂");
    setEditLeft((e.left || []).map((it) => ({ ...it })));
    setEditRight((e.right || []).map((it) => ({ ...it })));
    setEditFinisher((e.finisher || []).map((it) => ({ ...it })));
    setRunningDistance(
      e?.running?.distanceKm != null ? String(e.running.distanceKm) : "",
    );
    setRunningDuration(
      e?.running?.durationMinutes != null
        ? String(e.running.durationMinutes)
        : "",
    );
    setRunningMood(e?.running?.mood ?? "");
    setRunningNotes(e?.running?.notes ?? "");
    setYogaMinutesInput(e?.yogaMinutes != null ? String(e.yogaMinutes) : "");
    setOtherExercisesInput(e?.otherExercises ?? "");
  };

  const saveWorkout = useCallback(async () => {
    const saveKey = modalDateKey || dayjs(date).format("YYYY-MM-DD");
    if (dayjs(saveKey).isAfter(dayjs(), "day")) {
      toast.error("Can't log future workouts");
      return;
    }
    const existing = logs[saveKey] ?? getEntry(saveKey);
    const caloriesVal = caloriesInput ? Number(caloriesInput) : null;
    const parsedWeight = weightInput ? Number(weightInput) : null;
    const weightVal = Number.isFinite(parsedWeight)
      ? parsedWeight
      : (existing.weight ?? null);
    const parsedHeight = heightInput ? Number(heightInput) : HEIGHT_CM;
    const heightVal =
      Number.isFinite(parsedHeight) && parsedHeight > 0
        ? parsedHeight
        : HEIGHT_CM;
    const parsedWater = Number(waterInput);
    const waterVal = Number.isFinite(parsedWater)
      ? Math.max(0, Math.min(30, parsedWater))
      : Number(existing.water) || 0;

    const newBmi =
      weightVal != null
        ? Number((weightVal / Math.pow(heightVal / 100, 2)).toFixed(1))
        : (existing.bmi ?? null);

    const runningDistanceVal = runningDistance ? Number(runningDistance) : null;
    const runningDurationVal = runningDuration ? Number(runningDuration) : null;
    const yogaMinutesVal = yogaMinutesInput ? Number(yogaMinutesInput) : null;

    const isDone =
      editLeft.some((e) => e.done) ||
      editRight.some((e) => e.done) ||
      editFinisher.some((e) => e.done) ||
      runningDistanceVal != null ||
      runningDurationVal != null ||
      yogaMinutesVal != null ||
      !!otherExercisesInput;

    const updatedEntry = {
      ...existing,
      weekday: dayjs(saveKey).format("dddd"),
      left: editLeft,
      right: editRight,
      finisher: editFinisher,
      calories: caloriesVal,
      weight: weightVal,
      heightCm: heightVal,
      water: waterVal,
      bmi: newBmi,
      done: isDone,
      duration: {
        hours: Number(durationHours || 0),
        minutes: Number(durationMinutes || 0),
      },
      mood: moodInput || existing.mood || null,
      running: {
        distanceKm: runningDistanceVal,
        durationMinutes: runningDurationVal,
        mood: runningMood,
        notes: runningNotes || "",
      },
      yogaMinutes: yogaMinutesVal,
      otherExercises: otherExercisesInput || "",
    };

    const updatedLogs = { ...logs, [saveKey]: updatedEntry };
    const updatedDone = { ...doneState, [saveKey]: isDone };

    setLogs(updatedLogs);
    setDoneState(updatedDone);
    setDate(dayjs(saveKey));
    setShowModal(false);

    await updateDashboard?.({
      wd_gym_logs: updatedLogs,
      wd_done: updatedDone,
      wd_goals: {
        targetWeight,
        currentWeight: currWeight,
        heightCm: heightVal,
      },
    });
    toast.success("Workout saved!");
  }, [
    modalDateKey,
    date,
    logs,
    doneState,
    caloriesInput,
    weightInput,
    heightInput,
    waterInput,
    editLeft,
    editRight,
    editFinisher,
    durationHours,
    durationMinutes,
    moodInput,
    runningDistance,
    runningDuration,
    runningMood,
    runningNotes,
    yogaMinutesInput,
    otherExercisesInput,
    targetWeight,
    currWeight,
    updateDashboard,
    getEntry,
  ]);

  const deleteWorkout = async (dateKey) => {
    const updatedLogs = { ...logs };
    delete updatedLogs[dateKey];
    const updatedDone = { ...doneState };
    delete updatedDone[dateKey];
    setLogs(updatedLogs);
    setDoneState(updatedDone);
    await updateDashboard?.({
      wd_gym_logs: updatedLogs,
      wd_done: updatedDone,
      wd_goals: { targetWeight, currentWeight: currWeight },
    });
  };

  const saveTargetWeight = async () => {
    if (!targetWeight || Number.isNaN(Number(targetWeight))) return;
    const newWeight = Number(targetWeight);
    await updateDashboard?.({
      wd_goals: { targetWeight: newWeight, currentWeight: currWeight },
      wd_gym_logs: logs,
      wd_done: doneState,
    });
    toast.success("Target weight saved");
  };

  const updateCurrentWeight = async () => {
    if (currWeight === "" || Number.isNaN(Number(currWeight))) return;
    const newWeight = Number(currWeight);
    await updateDashboard?.({
      wd_goals: { targetWeight, currentWeight: newWeight },
      wd_gym_logs: logs,
      wd_done: doneState,
    });
    toast.success("Current weight saved");
  };

  const resetProgress = async () => {
    setIsResetting(true);
    try {
      await updateDashboard?.({
        wd_gym_logs: {},
        wd_done: {},
        wd_plan_overrides: {},
        wd_goals: { targetWeight: "", currentWeight: "" },
        wd_weight_overrides: {},
      });
      setLogs({});
      setDoneState({});
      setPlanOverrides({});
      setShowResetModal(false);
      toast.success("Gym progress reset");
    } finally {
      setIsResetting(false);
    }
  };

  const dateKey = useMemo(() => dayjs(date).format("YYYY-MM-DD"), [date]);
  const entry = useMemo(
    () => logs[dateKey] || getEntry(dateKey),
    [logs, dateKey, getEntry],
  );
  const dayWeekday = useMemo(() => dayjs(date).format("dddd"), [date]);
  const dayPlan = useMemo(
    () => planMap[dayWeekday] || DEFAULT_PLAN[dayWeekday],
    [planMap, dayWeekday],
  );

  // 4th Box Fix: selected day's weight if logged, else latest chronological log <= today
  const { refWeight, refDate, latestLogKey, latestLogVal } = useMemo(() => {
    const validKeys = Object.keys(logs || {})
      .filter((k) => logs[k]?.weight != null && k <= todayIso)
      .sort();
    const lastKey = validKeys.at(-1) || null;
    const lastVal = lastKey ? Number(logs[lastKey].weight) : null;
    const hasDaily =
      entry?.weight != null && !Number.isNaN(Number(entry.weight));
    return {
      refWeight: hasDaily ? Number(entry.weight) : lastVal,
      refDate: hasDaily ? dateKey : lastKey,
      latestLogKey: lastKey,
      latestLogVal: lastVal,
    };
  }, [logs, todayIso, entry?.weight, dateKey]);

  const baseline =
    currWeight !== "" && !Number.isNaN(Number(currWeight))
      ? Number(currWeight)
      : targetWeight !== ""
        ? Number(targetWeight)
        : null;
  const tw = targetWeight !== "" ? Number(targetWeight) : null;

  let pctToGoal = 0;
  if (baseline != null && tw != null && refWeight != null && baseline !== tw) {
    const raw = ((baseline - refWeight) / (baseline - tw)) * 100;
    pctToGoal = Math.max(-120, Math.min(120, raw));
  }
  const diffToGoal =
    refWeight != null && tw != null ? (refWeight - tw).toFixed(1) : null;

  const allDone =
    Array.isArray(entry.left) &&
    entry.left.length > 0 &&
    countDone(entry.left) === entry.left.length &&
    countDone(entry.right) === entry.right.length &&
    countDone(entry.finisher) === entry.finisher.length;

  const activeHistoryRows = useMemo(
    () => getExerciseHistory(logs, historyModalEx),
    [logs, historyModalEx],
  );
  const activeHistoryBest = activeHistoryRows.length
    ? Math.max(...activeHistoryRows.map((h) => h.kg))
    : 0;

  return (
    <div className="rounded-2xl p-4 sm:p-6 backdrop-blur-md border shadow-lg bg-gradient-to-br from-[#183D3D] via-[#5a2d2d] to-[#0F766E] border-gray-800 text-emerald-100 font-medium relative">
      <Toaster position="bottom-right" />

      {/* Header */}
      <header className="mb-6 rounded-2xl border border-emerald-500/30 bg-black/25 backdrop-blur-xl p-5 shadow-xl">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold bg-gradient-to-r from-emerald-300 via-teal-200 to-cyan-300 bg-clip-text text-transparent">
              💪 Gym Tracker
            </h1>
            <p className="text-xs sm:text-sm text-emerald-200/70">
              Track progress • Build habits • Stay consistent
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 w-full lg:w-auto items-stretch sm:items-center">
            <select
              value={weekday}
              onChange={(e) => {
                userChangedWeekday.current = true;
                setWeekday(e.target.value);
              }}
              className="px-3 py-2.5 rounded-xl border border-emerald-700/50 bg-[#07201f]/90 text-emerald-100 text-sm"
            >
              {WEEK.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
            <input
              type="date"
              value={dateKey}
              onChange={(e) => setDate(dayjs(e.target.value))}
              className="px-3 py-2.5 rounded-xl border border-emerald-700/50 bg-[#07201f]/90 text-emerald-100 text-sm [color-scheme:dark]"
            />
            <button
              type="button"
              onClick={() => {
                setResetType("fullReset");
                setShowResetModal(true);
              }}
              className="bg-gradient-to-r from-red-600 to-red-500 text-white px-4 py-2.5 rounded-xl text-sm font-bold border-0"
            >
              🔄 Reset Progress
            </button>
          </div>
        </div>
      </header>

      {/* Weight Strip + Directional Bar */}
      <section className="mb-6 border border-emerald-500/30 rounded-3xl p-5 space-y-4 bg-gradient-to-br from-[#B82132] via-[#183D3D] to-[#0F0F0F] shadow-xl">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Target */}
          <div className="flex items-center gap-2 bg-white/5 rounded-xl p-2.5 border border-emerald-500/20">
            <span className="text-xs font-semibold text-emerald-300">
              🎯 Target
            </span>
            <input
              type="number"
              step="0.1"
              value={targetWeight}
              disabled={!isEditingTarget}
              onChange={(e) => setTargetWeight(e.target.value)}
              className="flex-1 min-w-0 px-2 py-1 rounded-lg border border-emerald-500/30 bg-black/30 text-sm text-center"
            />
            <button
              type="button"
              onClick={() => {
                if (!isEditingTarget) setIsEditingTarget(true);
                else {
                  saveTargetWeight();
                  setIsEditingTarget(false);
                }
              }}
              className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-orange-600 text-white border-0"
            >
              {isEditingTarget ? "Save" : "Edit"}
            </button>
            <span className="text-xs text-emerald-300/70">kg</span>
          </div>

          {/* Current Weight */}
          <div className="flex items-center gap-2 bg-white/5 rounded-xl p-2.5 border border-cyan-500/20">
            <span className="text-xs font-semibold text-cyan-300">⚖️ Curr</span>
            <input
              type="number"
              step="0.1"
              value={currWeight}
              disabled={!isEditingCurrent}
              onChange={(e) => setCurrWeight(e.target.value)}
              className="flex-1 min-w-0 px-2 py-1 rounded-lg border border-cyan-500/30 bg-black/30 text-sm text-center"
            />
            <button
              type="button"
              onClick={() => {
                if (!isEditingCurrent) setIsEditingCurrent(true);
                else {
                  updateCurrentWeight();
                  setIsEditingCurrent(false);
                }
              }}
              className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-orange-600 text-white border-0"
            >
              {isEditingCurrent ? "Save" : "Edit"}
            </button>
            <span className="text-xs text-cyan-300/70">kg</span>
          </div>

          {/* Box 3: Daily Weight */}
          <div className="bg-white/5 rounded-xl px-3 py-2.5 border border-teal-500/30 flex flex-col justify-between">
            <div className="flex justify-between items-center text-[10px] uppercase text-teal-300/80 font-semibold">
              <span>Daily • {dayjs(date).format("MMM D")}</span>
              <span>{entry?.weight != null ? "✓ Logged" : "⚠ Not logged"}</span>
            </div>
            <div className="flex items-baseline justify-between mt-1">
              <span className="text-2xl font-black text-teal-300">
                {entry?.weight != null ? `${entry.weight} kg` : "—"}
              </span>
              <button
                type="button"
                onClick={openModal}
                className="px-2.5 py-1 rounded-lg text-xs bg-white/10 hover:bg-white/20 border border-teal-400/30"
              >
                + Log
              </button>
            </div>
            <div className="text-[10px] text-teal-300/60 mt-0.5">
              {latestLogKey
                ? `Last log: ${dayjs(latestLogKey).format("MMM D, YYYY")} · ${latestLogVal} kg`
                : "No daily weight yet"}
            </div>
          </div>

          {/* Box 4: Progression / Regression using refWeight */}
          <div
            className={`rounded-xl px-3 py-2.5 border flex flex-col justify-between ${
              pctToGoal < 0
                ? "bg-red-950/30 border-red-500/40"
                : "bg-emerald-950/30 border-emerald-500/40"
            }`}
          >
            <div className="flex justify-between items-center gap-1">
              <span
                className={`text-[10px] uppercase font-bold ${
                  pctToGoal < 0 ? "text-red-300" : "text-emerald-300"
                }`}
              >
                {pctToGoal >= 100
                  ? "🏆 Goal reached"
                  : pctToGoal < 0
                    ? "⚠️ Regression"
                    : "✅ Progression"}
              </span>
              {refWeight != null && refDate && (
                <span className="text-[10px] text-emerald-100/70 truncate">
                  Using {dayjs(refDate).format("MMM D")} · {refWeight} kg
                </span>
              )}
            </div>
            <div className="flex items-baseline gap-2 mt-1">
              <span
                className={`text-2xl font-black ${
                  pctToGoal < 0 ? "text-red-400" : "text-emerald-300"
                }`}
              >
                {refWeight != null && baseline != null && tw != null
                  ? `${Math.abs(pctToGoal).toFixed(0)}%`
                  : "—"}
              </span>
              {diffToGoal != null && (
                <span className="text-xs text-emerald-100/80">
                  {Math.abs(Number(diffToGoal)).toFixed(1)} kg to go
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Directional Progress Bar: left-to-right for progression, right-to-left for regression */}
        <div className="relative mt-4">
          <div className="h-4 rounded-full bg-black/40 border border-white/10" />
          <div
            className="absolute top-0 h-4 rounded-full transition-all duration-500"
            style={{
              left: pctToGoal < 0 ? "auto" : "0",
              right: pctToGoal < 0 ? "0" : "auto",
              width: `${Math.min(100, Math.abs(pctToGoal))}%`,
              background:
                pctToGoal < 0
                  ? "linear-gradient(90deg,#fa3d42,#ff9a9a)"
                  : "linear-gradient(90deg,#0fb892,#6ff5d5)",
            }}
          />
          <span
            className="absolute -top-5 text-3xl transition-all duration-500 pointer-events-none"
            style={{
              left:
                pctToGoal < 0
                  ? "auto"
                  : `calc(${Math.max(2, Math.min(100, Math.abs(pctToGoal)))}% - 16px)`,
              right:
                pctToGoal < 0
                  ? `calc(${Math.max(2, Math.min(100, Math.abs(pctToGoal)))}% - 16px)`
                  : "auto",
              transform: pctToGoal < 0 ? "scaleX(1)" : "scaleX(-1)",
            }}
          >
            🏃
          </span>
        </div>
      </section>

      {/* Calendar + 4-Slide Touch Summary */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6 w-full max-w-full overflow-x-hidden items-stretch">
        <div className="min-w-0 w-full">
          <MiniCalendar
            date={dateKey}
            setDate={(k) => setDate(dayjs(k))}
            doneState={doneState}
            logs={logs}
          />
        </div>
        <div className="min-w-0 w-full flex flex-col">
          <DailySummaryCarousel
            date={dateKey}
            logs={logs}
            planMap={planMap}
            targetWeight={targetWeight}
            selectedHistEx={selectedHistEx}
            onSelectHistEx={setSelectedHistEx}
          />
        </div>
      </section>

      {/* Workout Section */}
      <section className="rounded-3xl bg-gradient-to-br from-[#B82132]/95 via-[#183D3D] to-[#0F0F0F] border border-emerald-500/30 p-5 sm:p-6 shadow-2xl">
        {weekday === "Sunday" ? (
          <div className="text-center py-12 space-y-5">
            <div className="text-6xl animate-bounce">🧘</div>
            <h2 className="text-3xl sm:text-4xl font-black text-teal-300">
              Rest Day
            </h2>
            <p className="text-emerald-100/90 italic max-w-2xl mx-auto">
              "{sundayQuote}"
            </p>
            <div className="flex flex-wrap justify-center gap-2.5">
              {REST_HABITS.map((h) => {
                const active = !!entry?.habits?.[h.id];
                return (
                  <button
                    key={h.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleHabit(dateKey, h.id)}
                    className={`px-4 py-2 rounded-full text-sm font-semibold border transition-all ${
                      active
                        ? "bg-emerald-600/80 border-emerald-300 text-white shadow-lg"
                        : "bg-black/30 border-emerald-400/30 text-emerald-100 hover:border-emerald-300"
                    }`}
                  >
                    {h.emoji} {h.label} {active ? "✓" : ""}
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-emerald-500/20">
              <div>
                <h2 className="text-2xl sm:text-3xl font-black text-teal-300">
                  💪 {weekday}
                </h2>
                <p className="text-sm text-emerald-200/80">
                  {dayPlan.title} • 📅 {fmtDisp(date)}
                </p>
              </div>
              <div className="flex gap-2">
                <div className="bg-white/5 px-3 py-1.5 rounded-xl border border-emerald-400/20 text-center">
                  <div className="text-[9px] uppercase text-emerald-300/70">
                    Total
                  </div>
                  <div className="text-lg font-black">
                    {(dayPlan.left?.length || 0) +
                      (dayPlan.right?.length || 0) +
                      (dayPlan.finisher?.length || 0)}
                  </div>
                </div>
                <div className="bg-white/5 px-3 py-1.5 rounded-xl border border-teal-400/20 text-center">
                  <div className="text-[9px] uppercase text-teal-300/70">
                    Done
                  </div>
                  <div className="text-lg font-black">
                    {countDone(entry.left) +
                      countDone(entry.right) +
                      countDone(entry.finisher)}
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 my-5">
              <ExerciseColumn
                title="💪 Left"
                items={entry.left}
                dayPlanItems={dayPlan.left || []}
                color="emerald"
                section="left"
                toggle={toggle}
                onUpdateLift={handleUpdateLift}
                onOpenHistory={(name) => {
                  setSelectedHistEx(name);
                  setHistoryModalEx(name);
                }}
                logs={logs}
                doneState={doneState}
                dateKey={dateKey}
              />
              <ExerciseColumn
                title="💪 Right"
                items={entry.right}
                dayPlanItems={dayPlan.right || []}
                color="teal"
                section="right"
                toggle={toggle}
                onUpdateLift={handleUpdateLift}
                onOpenHistory={(name) => {
                  setSelectedHistEx(name);
                  setHistoryModalEx(name);
                }}
                logs={logs}
                doneState={doneState}
                dateKey={dateKey}
              />
              <ExerciseColumn
                title={`🔥 ${dayPlan.finisherLabel || "Finisher"}`}
                items={entry.finisher}
                dayPlanItems={dayPlan.finisher || []}
                color="cyan"
                section="finisher"
                toggle={toggle}
                onUpdateLift={handleUpdateLift}
                onOpenHistory={(name) => {
                  setSelectedHistEx(name);
                  setHistoryModalEx(name);
                }}
                logs={logs}
                doneState={doneState}
                dateKey={dateKey}
              />
            </div>
          </>
        )}

        {/* Action Bar + Daily Water Counter */}
        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2.5 pt-4 border-t border-emerald-500/20 min-w-0">
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 w-full sm:w-auto min-w-0">
            {weekday !== "Sunday" && (
              <button
                type="button"
                disabled={!!doneState[dateKey]}
                onClick={() => toggleMarkAll(dateKey)}
                className="w-full sm:w-auto px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-indigo-600 text-white border-0 disabled:opacity-40 whitespace-nowrap transition active:scale-[0.98]"
              >
                {allDone ? "❌ Unmark All" : "✔️ Mark All"}
              </button>
            )}
            <button
              type="button"
              onClick={openModal}
              className="w-full sm:w-auto px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-emerald-600 text-white border-0 whitespace-nowrap transition active:scale-[0.98]"
            >
              Log Today&apos;s Activity
            </button>
            <button
              type="button"
              onClick={openPlanEditor}
              className="w-full sm:w-auto px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-white/10 text-emerald-100 border border-emerald-400/30 whitespace-nowrap transition active:scale-[0.98]"
            >
              ✏️ Edit Plan
            </button>
            {doneState[dateKey] && (
              <button
                type="button"
                onClick={() => {
                  setResetType("clearDay");
                  setShowResetModal(true);
                }}
                className="w-full sm:w-auto px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-red-600 text-white border-0 whitespace-nowrap transition active:scale-[0.98]"
              >
                🗑️ Clear Day
              </button>
            )}
          </div>

          {/* Daily Water Counter */}
          <div className="w-full sm:w-auto sm:ml-auto flex items-center justify-between sm:justify-start gap-2 px-3 py-2 rounded-xl bg-black/30 border border-cyan-400/30 text-sm font-bold text-cyan-200 shrink-0">
            <span className="whitespace-nowrap">
              💧 {Number(entry?.water) || 0}/8
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                aria-label="Decrease water glasses"
                onClick={() => toggleWater(dateKey, -1)}
                className="w-8 h-8 sm:w-7 sm:h-7 rounded-lg bg-white/10 hover:bg-white/20 text-cyan-100 border-0 flex items-center justify-center transition active:scale-95"
              >
                −
              </button>
              <button
                type="button"
                aria-label="Increase water glasses"
                onClick={() => toggleWater(dateKey, 1)}
                className="w-8 h-8 sm:w-7 sm:h-7 rounded-lg bg-white/10 hover:bg-white/20 text-cyan-100 border-0 flex items-center justify-center transition active:scale-95"
              >
                +
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Floating Rest Timer */}
      {/* <div className="fixed bottom-4 left-4 z-40 flex items-center gap-1.5 px-3 py-2 rounded-full bg-[#07201f]/95 border border-emerald-400/40 shadow-xl text-xs">
        <span className="font-mono font-bold text-teal-300 min-w-[44px] text-center">
          {fmtTimer(timerLeft)}
        </span>
        {[60, 90, 120].map((sec) => (
          <button
            key={sec}
            type="button"
            onClick={() => {
              setTimerPreset(sec);
              setTimerLeft(sec);
              setTimerRunning(true);
            }}
            className={`px-2 py-1 rounded-full border-0 ${
              timerPreset === sec
                ? "bg-emerald-500 text-black font-bold"
                : "bg-white/10 text-emerald-100"
            }`}
          >
            {sec}s
          </button>
        ))}
        <button
          type="button"
          onClick={() => setTimerRunning((r) => !r)}
          className="px-2 py-1 rounded-full bg-white/15 border-0"
        >
          {timerRunning ? "⏸" : "▶"}
        </button>
        <button
          type="button"
          onClick={() => {
            setTimerRunning(false);
            setTimerLeft(timerPreset);
          }}
          className="px-2 py-1 rounded-full bg-white/10 border-0"
        >
          ↺
        </button>
      </div> */}

      {/* Card-Based Edit Plan Modal */}
      {showPlanModal && (
        <Modal onClose={() => setShowPlanModal(false)}>
          <div className="flex items-center justify-between gap-2 mb-3">
            <h2 className="text-xl font-bold text-teal-300">
              ✏️ Edit {weekday} Plan
            </h2>
            <button
              type="button"
              onClick={resetDayPlanToDefault}
              className="px-3 py-1.5 rounded-xl bg-amber-950/60 hover:bg-amber-900/70 border border-amber-400/35 text-amber-200 text-xs font-semibold"
            >
              ↺ Reset Default
            </button>
          </div>
          <input
            value={draftPlan.title}
            onChange={(e) =>
              setDraftPlan((p) => ({ ...p, title: e.target.value }))
            }
            placeholder="Workout title"
            className="w-full px-3 py-2 rounded-xl bg-black/40 border border-emerald-400/30 mb-4 text-sm"
          />
          <div className="space-y-4">
            {["left", "right", "finisher"].map((sec) => (
              <div
                key={sec}
                className="rounded-xl p-3 bg-black/30 border border-emerald-400/20 space-y-2"
              >
                <div className="flex items-center justify-between text-xs uppercase font-bold text-emerald-300">
                  <span>
                    {sec === "finisher" ? "🔥 Finisher" : `💪 ${sec}`}
                  </span>
                  <span className="text-[11px] font-normal text-emerald-200/70 normal-case">
                    {(draftPlan[sec] || []).length} items
                  </span>
                </div>
                {(draftPlan[sec] || []).map((item, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      value={item}
                      onChange={(e) => {
                        const arr = [...draftPlan[sec]];
                        arr[idx] = e.target.value;
                        setDraftPlan((p) => ({ ...p, [sec]: arr }));
                      }}
                      className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-black/40 border border-white/10 text-xs sm:text-sm"
                    />
                    <button
                      type="button"
                      aria-label={`Delete ${sec} exercise ${idx + 1}`}
                      onClick={() => removePlanItem(sec, idx)}
                      className="w-9 h-9 rounded-lg bg-red-950/70 hover:bg-red-700 border border-red-400/30 text-red-200 text-xs font-bold shrink-0 flex items-center justify-center"
                    >
                      ✕
                    </button>
                  </div>
                ))}
                <div className="flex items-center gap-2">
                  <input
                    value={newPlanItem[sec]}
                    onChange={(e) =>
                      setNewPlanItem((n) => ({ ...n, [sec]: e.target.value }))
                    }
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        const v = newPlanItem[sec].trim();
                        if (!v) return;
                        setDraftPlan((p) => ({
                          ...p,
                          [sec]: [...p[sec], v],
                        }));
                        setNewPlanItem((n) => ({ ...n, [sec]: "" }));
                      }
                    }}
                    placeholder={`Add exercise to ${sec}...`}
                    className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-black/40 border border-emerald-400/30 text-xs sm:text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const v = newPlanItem[sec].trim();
                      if (!v) return;
                      setDraftPlan((p) => ({
                        ...p,
                        [sec]: [...p[sec], v],
                      }));
                      setNewPlanItem((n) => ({ ...n, [sec]: "" }));
                    }}
                    className="px-3 py-2 rounded-lg bg-emerald-600 text-white text-xs font-bold border-0 shrink-0"
                  >
                    + Add
                  </button>
                </div>
              </div>
            ))}
          </div>
          <div className="flex justify-end gap-2 mt-5">
            <button
              type="button"
              onClick={() => setShowPlanModal(false)}
              className="px-4 py-2 rounded-xl bg-white/10 text-sm border-0"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={savePlanOverride}
              className="px-5 py-2 rounded-xl bg-emerald-600 text-white text-sm font-bold border-0"
            >
              Save Plan
            </button>
          </div>
        </Modal>
      )}

      {/* Lift History Modal */}
      {historyModalEx && (
        <Modal onClose={() => setHistoryModalEx(null)}>
          <h2 className="text-xl font-bold text-teal-300 mb-1">
            📈 {historyModalEx}
          </h2>
          <p className="text-xs text-emerald-200/80 mb-4">
            Personal Best:{" "}
            <strong className="text-teal-300">{activeHistoryBest} kg</strong>{" "}
            across {activeHistoryRows.length} session
            {activeHistoryRows.length === 1 ? "" : "s"}
          </p>
          <div className="space-y-2 max-h-72 overflow-y-auto">
            {activeHistoryRows.length > 0 ? (
              activeHistoryRows.map((h, idx) => (
                <div
                  key={`${h.date}-${idx}`}
                  className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-black/30 border border-emerald-400/25 text-sm"
                >
                  <span className="font-semibold">{fmtDisp(h.date)}</span>
                  <span>
                    {h.kg ? `${h.kg} kg` : "—"}
                    {h.reps ? ` × ${h.reps} reps` : ""}
                    {h.kg === activeHistoryBest && activeHistoryBest > 0 && (
                      <span className="ml-2 px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/50 text-amber-300 text-xs font-bold">
                        🏆 PR
                      </span>
                    )}
                  </span>
                </div>
              ))
            ) : (
              <div className="text-sm text-gray-400 italic py-4 text-center">
                No past weights logged for this exercise yet.
              </div>
            )}
          </div>
          <div className="flex justify-end mt-5">
            <button
              type="button"
              onClick={() => setHistoryModalEx(null)}
              className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-bold border-0"
            >
              Close
            </button>
          </div>
        </Modal>
      )}

      {/* Log Workout Modal */}
      {showModal && (
        <Modal onClose={() => setShowModal(false)} onEnter={saveWorkout}>
          {(() => {
            const isLoggingToday = modalDateKey === todayIso;
            const completedChecklistCount =
              editLeft.filter((e) => e.done).length +
              editRight.filter((e) => e.done).length +
              editFinisher.filter((e) => e.done).length;

            return (
              <div className="space-y-4">
                <h2 className="text-xl sm:text-2xl font-extrabold text-emerald-300 tracking-tight">
                  {isLoggingToday
                    ? "Log Today's Workout"
                    : `Log Workout · ${fmtDisp(modalDateKey)}`}
                </h2>

                {/* 📅 DATE */}
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-widest text-teal-300/80 mb-1.5">
                    📅 Date
                  </label>
                  <input
                    type="date"
                    max={todayIso}
                    value={modalDateKey}
                    onChange={(e) => handleModalDateChange(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#071f20]/90 border border-teal-500/30 text-emerald-50 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400/50 [color-scheme:dark]"
                  />
                </div>

                {/* 🔥 CALORIES | ⚖️ WEIGHT */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-widest text-teal-300/80 mb-1.5">
                      🔥 Calories
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={caloriesInput}
                      onChange={(e) => setCaloriesInput(e.target.value)}
                      placeholder="800"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#071f20]/90 border border-teal-500/30 text-emerald-50 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400/50"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-widest text-teal-300/80 mb-1.5">
                      ⚖️ Weight
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      value={weightInput}
                      onChange={(e) => setWeightInput(e.target.value)}
                      placeholder="85"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#071f20]/90 border border-teal-500/30 text-emerald-50 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400/50"
                    />
                  </div>
                </div>

                {/* 📏 HEIGHT (CM) | 💧 WATER (GLASSES) */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-widest text-teal-300/80 mb-1.5">
                      📏 Height (cm)
                    </label>
                    <input
                      type="number"
                      min="50"
                      max="260"
                      value={heightInput}
                      onChange={(e) => setHeightInput(e.target.value)}
                      placeholder="178"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#071f20]/90 border border-teal-500/30 text-emerald-50 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400/50"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-widest text-teal-300/80 mb-1.5">
                      💧 Water (glasses)
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="30"
                      value={waterInput}
                      onChange={(e) => setWaterInput(e.target.value)}
                      placeholder="0"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#071f20]/90 border border-teal-500/30 text-emerald-50 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400/50"
                    />
                  </div>
                </div>

                {/* ⏱️ DURATION */}
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-widest text-teal-300/80 mb-1.5">
                    ⏱️ Duration
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min="0"
                        max="12"
                        value={durationHours}
                        onChange={(e) => setDurationHours(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#071f20]/90 border border-teal-500/30 text-emerald-50 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400/50"
                      />
                      <span className="text-xs font-semibold text-teal-200/80">
                        hrs
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min="0"
                        max="59"
                        value={durationMinutes}
                        onChange={(e) => setDurationMinutes(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#071f20]/90 border border-teal-500/30 text-emerald-50 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400/50"
                      />
                      <span className="text-xs font-semibold text-teal-200/80">
                        min
                      </span>
                    </div>
                  </div>
                </div>

                {/* 😊 MOOD */}
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-widest text-teal-300/80 mb-1.5">
                    😊 Mood
                  </label>
                  <div className="grid grid-cols-5 gap-2">
                    {["😄", "🙂", "😐", "😣", "😴"].map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setMoodInput(m)}
                        className={`py-2.5 rounded-xl text-2xl transition-all border ${
                          moodInput === m
                            ? "bg-purple-500/30 border-purple-400 shadow-[0_0_16px_rgba(168,85,247,0.4)] scale-[1.03]"
                            : "bg-[#071f20]/80 border-white/10 opacity-75 hover:opacity-100"
                        }`}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                </div>

                {/* RUNNING */}
                <div className="space-y-2.5">
                  <div className="text-[11px] font-bold uppercase tracking-widest text-teal-300/80">
                    Running
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-emerald-100/75 mb-1">
                        Distance (km)
                      </label>
                      <input
                        type="number"
                        step="0.1"
                        min="0"
                        value={runningDistance}
                        onChange={(e) => setRunningDistance(e.target.value)}
                        placeholder="2"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#071f20]/90 border border-teal-500/30 text-emerald-50 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400/50"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-emerald-100/75 mb-1">
                        Duration (min)
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={runningDuration}
                        onChange={(e) => setRunningDuration(e.target.value)}
                        placeholder="30"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#071f20]/90 border border-teal-500/30 text-emerald-50 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400/50"
                      />
                    </div>
                  </div>
                </div>

                {/* HOW IT FELT */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-widest text-teal-300/80">
                      How it felt
                    </span>
                    <div className="flex items-center gap-1.5">
                      {["😄", "🙂", "😐", "😣", "😴"].map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setRunningMood(m)}
                          className={`w-8 h-8 rounded-lg flex items-center justify-center text-base border transition-all ${
                            runningMood === m
                              ? "bg-purple-500/30 border-purple-400 shadow-[0_0_12px_rgba(168,85,247,0.4)]"
                              : "bg-[#071f20]/80 border-white/10 opacity-70 hover:opacity-100"
                          }`}
                        >
                          {m}
                        </button>
                      ))}
                    </div>
                  </div>
                  <textarea
                    rows={3}
                    value={runningNotes}
                    onChange={(e) => setRunningNotes(e.target.value)}
                    placeholder="Route, pace, intervals, extra notes..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#071f20]/90 border border-teal-500/30 text-emerald-50 text-sm placeholder:text-emerald-200/40 focus:outline-none focus:ring-2 focus:ring-emerald-400/50"
                  />
                </div>

                {/* YOGA (MINUTES) | OTHER EXERCISES */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-widest text-teal-300/80 mb-1.5">
                      Yoga (minutes)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={yogaMinutesInput}
                      onChange={(e) => setYogaMinutesInput(e.target.value)}
                      placeholder="20"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#071f20]/90 border border-teal-500/30 text-emerald-50 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400/50"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-widest text-teal-300/80 mb-1.5">
                      Other exercises
                    </label>
                    <textarea
                      rows={2}
                      value={otherExercisesInput}
                      onChange={(e) => setOtherExercisesInput(e.target.value)}
                      placeholder="e.g. 15 min skipping + 3 sets push-ups"
                      className="w-full px-3.5 py-2 rounded-xl bg-[#071f20]/90 border border-teal-500/30 text-emerald-50 text-xs placeholder:text-emerald-200/40 focus:outline-none focus:ring-2 focus:ring-emerald-400/50"
                    />
                  </div>
                </div>

                {/* Collapsible <details> Exercise Checklist */}
                <details className="rounded-xl border border-teal-500/30 bg-[#071f20]/60 overflow-hidden group">
                  <summary className="cursor-pointer select-none px-4 py-3 text-sm font-bold text-emerald-100 flex items-center gap-2 list-none">
                    <span>💪 Edit Exercise Checklist</span>
                    <span className="text-emerald-300 font-semibold">
                      ({completedChecklistCount} completed)
                    </span>
                  </summary>
                  <div className="px-4 pb-4 pt-1 space-y-3 border-t border-teal-500/20">
                    {[
                      ["Left", editLeft, setEditLeft],
                      ["Right", editRight, setEditRight],
                      ["Finisher", editFinisher, setEditFinisher],
                    ].map(([lbl, arr, setter]) => (
                      <div key={lbl} className="space-y-1.5">
                        <div className="text-[10px] font-bold uppercase tracking-widest text-teal-300/70">
                          {lbl}
                        </div>
                        <div className="space-y-1">
                          {arr.map((ex, i) => (
                            <label
                              key={i}
                              className="flex items-center gap-2.5 text-xs text-emerald-100 cursor-pointer py-1"
                            >
                              <input
                                type="checkbox"
                                checked={!!ex.done}
                                onChange={() => {
                                  const next = [...arr];
                                  next[i] = { ...next[i], done: !next[i].done };
                                  setter(next);
                                }}
                                className="accent-emerald-400 w-4 h-4 rounded"
                              />
                              <span
                                className={
                                  ex.done ? "text-emerald-300" : "opacity-80"
                                }
                              >
                                {ex.name}
                              </span>
                            </label>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </details>

                {/* Footer Buttons */}
                <div className="flex justify-end gap-3 pt-4 border-t border-teal-500/20">
                  <button
                    type="button"
                    onClick={() => setShowModal(false)}
                    className="px-5 py-2.5 rounded-xl bg-transparent border border-red-400/70 text-red-200 hover:bg-red-500/15 text-sm font-bold transition-all"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={saveWorkout}
                    className="px-5 py-2.5 rounded-xl bg-transparent border border-emerald-400/70 text-emerald-200 hover:bg-emerald-500/15 text-sm font-bold transition-all"
                  >
                    Save Workout
                  </button>
                </div>
              </div>
            );
          })()}
        </Modal>
      )}

      {/* Reset / Clear Day Modal */}
      {showResetModal && (
        <Modal onClose={() => setShowResetModal(false)}>
          <h3 className="text-xl font-bold text-red-400 mb-2">
            {resetType === "clearDay"
              ? "Clear Today's Workout"
              : "Reset All Progress"}
          </h3>
          <p className="text-sm text-red-100/80 mb-5">
            This action cannot be undone.
          </p>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => setShowResetModal(false)}
              className="flex-1 py-2.5 rounded-xl bg-slate-700 text-white text-sm border-0"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={isResetting}
              onClick={async () => {
                setIsResetting(true);
                try {
                  if (resetType === "clearDay") {
                    await deleteWorkout(dateKey);
                    toast.success("Workout cleared");
                  } else {
                    await resetProgress();
                  }
                } finally {
                  setIsResetting(false);
                  setShowResetModal(false);
                }
              }}
              className="flex-1 py-2.5 rounded-xl bg-red-600 text-white text-sm font-bold border-0"
            >
              {isResetting
                ? "Working..."
                : resetType === "clearDay"
                  ? "Clear Day"
                  : "Reset All Data"}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}

/* -------------------- MiniCalendar -------------------- */
function MiniCalendar({ date, setDate, doneState, logs }) {
  const today = dayjs();
  const selectedKey = dayjs(date).format("YYYY-MM-DD");
  const [viewMonth, setViewMonth] = useState(dayjs(selectedKey));

  const hasCompletedExercises = (dateKey) => {
    const entry = logs?.[dateKey];
    if (!entry) return false;
    const checkArray = (arr) => {
      if (!Array.isArray(arr) || arr.length === 0) return false;
      if (arr.some((item) => typeof item === "object" && item != null))
        return arr.some((e) => e?.done === true);
      if (arr.every((item) => typeof item === "boolean"))
        return arr.some((b) => b === true);
      return false;
    };
    return (
      checkArray(entry.left) ||
      checkArray(entry.right) ||
      checkArray(entry.finisher) ||
      !!(
        entry.running?.distanceKm != null ||
        entry.running?.durationMinutes != null ||
        entry.yogaMinutes != null ||
        entry.otherExercises
      )
    );
  };

  const getWorkoutDaysInMonth = (monthFormat) => {
    const set = new Set();
    Object.keys(doneState || {}).forEach((k) => {
      if (k.startsWith(monthFormat) && doneState[k] === true) set.add(k);
    });
    Object.keys(logs || {}).forEach((k) => {
      if (k.startsWith(monthFormat) && hasCompletedExercises(k)) set.add(k);
    });
    return set.size;
  };

  const calculateStreak = () => {
    let streak = 0;
    let cur = today;
    while (true) {
      const k = cur.format("YYYY-MM-DD");
      if (doneState?.[k] === true || hasCompletedExercises(k)) {
        streak++;
        cur = cur.subtract(1, "day");
      } else break;
    }
    return streak;
  };

  const centerDate = viewMonth;
  const startDate = centerDate.subtract(17, "day");
  const cells = Array.from({ length: 35 }, (_, i) => startDate.add(i, "day"));
  const headerDays = cells.slice(0, 7);
  const weekdayLabels = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"];

  // Monday-based week start (independent of dayjs locale)
  const mondayOffset = (today.day() + 6) % 7;
  const startOfWeek = today.subtract(mondayOffset, "day");

  return (
    <section className="border border-emerald-500/30 rounded-3xl px-4 py-4 bg-gradient-to-br from-[#B82132] via-[#183D3D] to-[#0F0F0F] text-[#FAFAFA] shadow-xl">
      <div className="flex items-center justify-between mb-3">
        <button
          type="button"
          onClick={() => setViewMonth(viewMonth.subtract(1, "month"))}
          className="w-8 h-8 rounded-full bg-emerald-500/15 text-emerald-300 border-0"
        >
          ‹
        </button>
        <div className="text-sm sm:text-base font-bold text-emerald-200">
          {viewMonth.subtract(17, "day").format("MMM D")} -{" "}
          {viewMonth.add(17, "day").format("MMM D, YYYY")}
        </div>
        <button
          type="button"
          onClick={() => setViewMonth(viewMonth.add(1, "month"))}
          className="w-8 h-8 rounded-full bg-emerald-500/15 text-emerald-300 border-0"
        >
          ›
        </button>
      </div>

      <div className="flex items-center justify-between mb-3">
        <div>
          <div className="text-lg font-bold text-emerald-200">
            {dayjs(selectedKey).format("dddd")}
          </div>
          <div className="text-xs text-emerald-300/70">
            {dayjs(selectedKey).format("MMMM DD, YYYY")}
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            setViewMonth(today);
            setDate(today.format("YYYY-MM-DD"));
          }}
          className="px-3 py-2 rounded-xl bg-cyan-500/20 border border-cyan-400/30 text-xs font-bold text-cyan-200"
        >
          📍 Today
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1 mb-2 text-center text-[10px] font-semibold">
        {headerDays.map((d) => {
          const isSun = d.day() === 0;
          const isTodayCol = d.isSame(today, "day");
          return (
            <div
              key={d.format("YYYY-MM-DD")}
              className={
                isTodayCol || isSun ? "text-yellow-300" : "text-emerald-300/70"
              }
            >
              {weekdayLabels[d.day()]}
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-7 gap-1.5 mb-3">
        {cells.map((d, i) => {
          const k = d.format("YYYY-MM-DD");
          const isToday = d.isSame(today, "day");
          const isSelected = k === selectedKey;
          const isDone = doneState?.[k] === true || hasCompletedExercises(k);
          const row = Math.floor(i / 7);
          return (
            <button
              key={k}
              type="button"
              onClick={() => setDate(k)}
              style={{ opacity: row === 2 ? 1 : 0.55 }}
              className={`w-8 h-8 sm:w-9 sm:h-9 mx-auto rounded-full text-xs font-medium flex items-center justify-center border ${
                isDone
                  ? "bg-emerald-600 text-white border-emerald-400/50"
                  : "bg-gray-700/70 text-gray-200 border-white/10"
              } ${isSelected ? "ring-2 ring-cyan-400" : ""} ${
                isToday ? "border-cyan-300 font-bold" : ""
              }`}
            >
              {d.date()}
            </button>
          );
        })}
      </div>

      <div className="pt-3 border-t border-cyan-500/30 mb-3">
        <div className="text-[10px] text-cyan-300 uppercase font-semibold mb-2 text-center">
          📍 Current Week (Row 3)
        </div>
        <div className="flex justify-between gap-1.5">
          {["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"].map((lbl, i) => {
            const cur = startOfWeek.add(i, "day");
            const k = cur.format("YYYY-MM-DD");
            const done = doneState?.[k] === true || hasCompletedExercises(k);
            const isCurrentDay = cur.isSame(today, "day");
            return (
              <div key={lbl} className="flex-1 text-center">
                <div
                  className={`text-[9px] mb-1 ${
                    isCurrentDay ? "text-yellow-300 font-bold" : "text-gray-300"
                  }`}
                >
                  {lbl}
                </div>
                <div
                  className={`h-2 rounded-full ${
                    done ? "bg-emerald-400" : "bg-gray-700"
                  }`}
                />
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="bg-white/5 rounded-xl p-2">
          <div className="text-[9px] text-emerald-200/70 uppercase">
            This Month
          </div>
          <div className="text-lg font-bold text-emerald-300">
            {getWorkoutDaysInMonth(today.format("YYYY-MM"))}/
            {today.daysInMonth()}
          </div>
        </div>
        <div className="bg-white/5 rounded-xl p-2">
          <div className="text-[9px] text-cyan-200/70 uppercase">Streak</div>
          <div className="text-lg font-bold text-cyan-300">
            {calculateStreak()}
          </div>
        </div>
        <div className="bg-white/5 rounded-xl p-2">
          <div className="text-[9px] text-teal-200/70 uppercase">
            Monthly Goal
          </div>
          <div className="text-lg font-bold text-teal-300">
            {Math.round(
              (getWorkoutDaysInMonth(today.format("YYYY-MM")) /
                today.daysInMonth()) *
                100,
            )}
            %
          </div>
        </div>
      </div>
    </section>
  );
}
