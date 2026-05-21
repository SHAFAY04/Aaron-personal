import { useState, useEffect } from "react";
import { Building2, FileBarChart } from "lucide-react";

interface PropertyDetailLoaderProps {
  LOADING_STEPS: { icon: any; label: string }[];
  TIPS: string[];
  mode?: "property_detail" | "report_generation";
  isGeneratingReport?: boolean;
}

const PropertyDetailLoader = ({ LOADING_STEPS, TIPS, mode, isGeneratingReport }: PropertyDetailLoaderProps) => {
  const [activeStep, setActiveStep] = useState(0);
  const [tipIndex, setTipIndex] = useState(0);
  const [tipFading, setTipFading] = useState(false);

  useEffect(() => {
    const interval = setInterval(() => {
      setActiveStep((prev) => (prev < LOADING_STEPS.length - 1 ? prev + 1 : prev));
    }, 1800);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      setTipFading(true);
      setTimeout(() => {
        setTipIndex((prev) => (prev + 1) % TIPS.length);
        setTipFading(false);
      }, 400);
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="flex items-center justify-center backdrop-blur-sm my-8">
      <div className="w-full max-w-lg px-6">
        {/* Brand header */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-forest-800 mb-4 shadow-lg">
            {mode === "property_detail" ? <Building2 className="w-8 h-8 text-white" /> : <FileBarChart className="w-8 h-8 text-white" />}
          </div>
          <h2 className="text-xl font-semibold text-forest-840">
            {mode === "property_detail" ? "Loading Property Details" : isGeneratingReport ? "Generating Report" : "Loading Report"}
          </h2>
          <p className="text-sm text-forest-520 mt-1">
            Gathering data from multiple sources&hellip;
          </p>
        </div>

        {/* Step list */}
        <div className="space-y-3 mb-10">
          {LOADING_STEPS.map((step, idx) => {
            const Icon = step.icon;
            const done = idx < activeStep;
            const active = idx === activeStep;
            return (
              <div
                key={step.label}
                className={`
                  flex items-center gap-3 rounded-xl px-4 py-3 transition-all duration-500
                  ${active ? "bg-forest-60 shadow-sm" : ""}
                  ${done ? "opacity-60" : ""}
                  ${!done && !active ? "opacity-30" : ""}
                `}
              >
                <div
                  className={`
                    flex items-center justify-center w-9 h-9 rounded-lg shrink-0 transition-colors duration-500
                    ${active ? "bg-forest-800 text-white" : done ? "bg-forest-150 text-forest-650" : "bg-ash-50 text-ash-400"}
                  `}
                >
                  {done ? (
                    <svg className="w-4 h-4" viewBox="0 0 16 16" fill="none">
                      <path d="M3.5 8.5L6.5 11.5L12.5 4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  ) : (
                    <Icon className="w-4 h-4" />
                  )}
                </div>

                <span
                  className={`
                    text-sm font-medium transition-colors duration-500
                    ${active ? "text-forest-840" : done ? "text-forest-520" : "text-ash-400"}
                  `}
                >
                  {step.label}
                </span>

                {active && (
                  <div className="ml-auto flex gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-forest-800 animate-bounce [animation-delay:0ms]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-forest-800 animate-bounce [animation-delay:150ms]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-forest-800 animate-bounce [animation-delay:300ms]" />
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Progress bar */}
        <div className="h-1.5 w-full rounded-full bg-forest-90 overflow-hidden mb-8">
          <div
            className="h-full rounded-full bg-gradient-to-r from-forest-800 to-forest-650 transition-all duration-700 ease-out"
            style={{ width: `${Math.min(((activeStep + 1) / LOADING_STEPS.length) * 100, 100)}%` }}
          />
        </div>

        {/* Tip carousel */}
        <div className="rounded-xl border border-sand-100 bg-sand-25 px-5 py-4">
          <p className="text-xs font-semibold text-sand-700 uppercase tracking-wider mb-1">
            Did you know?
          </p>
          <p
            className={`text-sm text-forest-560 leading-relaxed transition-opacity duration-400 ${tipFading ? "opacity-0" : "opacity-100"}`}
          >
            {TIPS[tipIndex]}
          </p>
        </div>
      </div>
    </div>
  );
};

export default PropertyDetailLoader;
