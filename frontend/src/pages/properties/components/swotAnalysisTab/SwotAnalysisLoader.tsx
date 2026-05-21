import { useState, useEffect } from "react";
import { BarChart2 } from "lucide-react";

// ─── Constants ────────────────────────────────────────────────────────────────

export const SWOT_QUADS = [
  {
    id: "s",
    label: "S",
    title: "Strengths",
    activeBg: "bg-forest-60",
    activeText: "text-forest-840",
    iconBg: "bg-forest-800",
    doneBg: "bg-forest-150",
    doneText: "text-forest-650",
    dotColor: "bg-forest-800",
  },
  {
    id: "w",
    label: "W",
    title: "Weaknesses",
    activeBg: "bg-red-50",
    activeText: "text-red-800",
    iconBg: "bg-red-700",
    doneBg: "bg-red-100",
    doneText: "text-red-500",
    dotColor: "bg-red-700",
  },
  {
    id: "o",
    label: "O",
    title: "Opportunities",
    activeBg: "bg-blue-50",
    activeText: "text-blue-800",
    iconBg: "bg-blue-700",
    doneBg: "bg-blue-100",
    doneText: "text-blue-500",
    dotColor: "bg-blue-700",
  },
  {
    id: "t",
    label: "T",
    title: "Threats",
    activeBg: "bg-amber-50",
    activeText: "text-amber-800",
    iconBg: "bg-amber-600",
    doneBg: "bg-amber-100",
    doneText: "text-amber-500",
    dotColor: "bg-amber-600",
  },
];

export const SWOT_TIPS = [
  "SWOT analysis was developed at Stanford in the 1960s to help businesses align strategy with capabilities.",
  "The most effective SWOT analyses convert each quadrant into concrete, actionable strategic initiatives.",
  "Weaknesses and Threats are only useful if they lead to mitigation plans — not just risk lists.",
  "Opportunities analysis works best when cross-referenced with internal Strengths to find leverage points.",
  "A SWOT matrix becomes more powerful when each item is ranked by impact and probability.",
];

// ─── Sub-components ───────────────────────────────────────────────────────────

const BouncingDots = ({ colorClass }) => (
  <div className="ml-auto flex gap-1 items-center">
    <span className={`w-1.5 h-1.5 rounded-full ${colorClass} animate-bounce [animation-delay:0ms]`} />
    <span className={`w-1.5 h-1.5 rounded-full ${colorClass} animate-bounce [animation-delay:150ms]`} />
    <span className={`w-1.5 h-1.5 rounded-full ${colorClass} animate-bounce [animation-delay:300ms]`} />
  </div>
);

const CheckIcon = ({ className = "" }) => (
  <svg className={`w-4 h-4 ${className}`} viewBox="0 0 16 16" fill="none">
    <circle cx="8" cy="8" r="7" fill="currentColor" opacity="0.15" />
    <path
      d="M4.5 8.5l2.5 2.5 4.5-5"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const QuadCard = ({ quad, status }) => {
  // status: "idle" | "active" | "done"
  const isActive = status === "active";
  const isDone = status === "done";

  return (
    <div
      className={`
        relative flex flex-col justify-between rounded-2xl border p-4
        transition-all duration-500 ease-out overflow-hidden
        ${isActive
          ? `${quad.activeBg} border-current shadow-sm scale-[1.02]`
          : isDone
          ? "border-transparent opacity-60"
          : "bg-ash-50 border-ash-100 opacity-30"
        }
        ${isActive ? quad.activeText : isDone ? quad.doneText : "text-ash-400"}
      `}
    >
      {/* Animated scan line when active */}
      {isActive && (
        <div className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-transparent via-current to-transparent opacity-40 animate-[slide-x_1.6s_ease-in-out_infinite]" />
      )}

      <div>
        {/* <p className="text-[10px] font-semibold tracking-widest uppercase opacity-60 mb-0.5">
          {quad.label}
        </p> */}
        <p className="text-base font-semibold">{quad.title}</p>
      </div>

      <div className="flex items-center justify-between mt-3">
        <div
          className={`
            flex items-center justify-center w-8 h-8 rounded-lg transition-colors duration-500
            ${isActive ? `${quad.iconBg} text-white` : isDone ? `${quad.doneBg} text-current` : "bg-ash-100 text-ash-300"}
          `}
        >
          {isDone ? (
            <CheckIcon />
          ) : (
            <span className="text-xs font-bold">{quad.label}</span>
          )}
        </div>

        {isActive && <BouncingDots colorClass={quad.dotColor} />}
        {isDone && (
          <span className="text-[11px] font-medium opacity-70">Complete</span>
        )}
      </div>
    </div>
  );
};

// ─── Main Component ───────────────────────────────────────────────────────────

const SwotAnalysisLoader = ({ stepDuration = 2000, onComplete }) => {
  const [activeStep, setActiveStep] = useState(0);
  const [tipIndex, setTipIndex] = useState(0);
  const [tipFading, setTipFading] = useState(false);

  // Advance through quads
  useEffect(() => {
    if (activeStep >= SWOT_QUADS.length) {
      onComplete?.();
      return;
    }
    const t = setTimeout(
      () => setActiveStep((p) => p + 1),
      stepDuration
    );
    return () => clearTimeout(t);
  }, [activeStep, stepDuration, onComplete]);

  // Tip rotation
  useEffect(() => {
    const id = setInterval(() => {
      setTipFading(true);
      setTimeout(() => {
        setTipIndex((p) => (p + 1) % SWOT_TIPS.length);
        setTipFading(false);
      }, 350);
    }, 5500);
    return () => clearInterval(id);
  }, []);

  const progressPct = Math.min(
    ((activeStep) / SWOT_QUADS.length) * 100,
    100
  );

  const getStatus = (idx) => {
    if (idx < activeStep - 1 || (activeStep >= SWOT_QUADS.length && idx < SWOT_QUADS.length)) return "done";
    if (idx === activeStep - 1 && activeStep < SWOT_QUADS.length) return "active";
    if (idx === activeStep - 1 && activeStep >= SWOT_QUADS.length) return "done";
    return "idle";
  };

  // Re-derive: active = current in-progress index
  const getStatusV2 = (idx) => {
    if (idx < activeStep) return "done";
    if (idx === activeStep && activeStep < SWOT_QUADS.length) return "active";
    return "idle";
  };

  return (
    <div className="flex items-center justify-center my-8">
      <div className="w-full max-w-lg px-6">

        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-forest-800 mb-4 shadow-lg relative overflow-hidden">
            {/* Rotating conic overlay */}
            <div
              className="absolute inset-0 rounded-2xl animate-spin"
              style={{
                background:
                  "conic-gradient(transparent 60%, rgba(255,255,255,0.12) 100%)",
                animationDuration: "2s",
              }}
            />
            <BarChart2 className="w-8 h-8 text-white relative z-10" />
          </div>
          <h2 className="text-xl font-semibold text-forest-840">
            Building SWOT Analysis
          </h2>
          <p className="text-sm text-forest-520 mt-1">
            Evaluating strategic factors&hellip;
          </p>
        </div>

        {/* 2×2 Quad Grid */}
        <div className="grid grid-cols-2 gap-3 mb-8">
          {SWOT_QUADS.map((quad, idx) => (
            <QuadCard
              key={quad.id}
              quad={quad}
              status={getStatusV2(idx)}
            />
          ))}
        </div>

        {/* Progress bar */}
        <div className="h-1.5 w-full rounded-full bg-forest-90 overflow-hidden mb-8">
          <div
            className="h-full rounded-full bg-gradient-to-r from-forest-800 to-forest-520 transition-all duration-700 ease-out"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* Tip carousel */}
        <div className="rounded-xl border border-sand-100 bg-sand-25 px-5 py-4">
          <p className="text-[10px] font-semibold text-sand-700 uppercase tracking-widest mb-1">
            Did you know?
          </p>
          <p
            className={`text-sm text-forest-560 leading-relaxed transition-opacity duration-300 ${
              tipFading ? "opacity-0" : "opacity-100"
            }`}
          >
            {SWOT_TIPS[tipIndex]}
          </p>
        </div>

      </div>
    </div>
  );
};

export default SwotAnalysisLoader;