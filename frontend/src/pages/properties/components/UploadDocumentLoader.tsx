import { useState, useEffect, useRef, useCallback } from "react";
import { FileText, FileSpreadsheet, File, FileImage, FileCode } from "lucide-react";

// ─── Constants ────────────────────────────────────────────────────────────────

export const DOC_TIPS = [
  "Claude can process up to 200,000 tokens — roughly 150,000 words across all your uploaded documents.",
  "Uploading multiple related documents lets Claude cross-reference facts and identify contradictions automatically.",
  "PDFs with selectable text are processed faster and more accurately than scanned image-based documents.",
  "Adding context about your goal before uploading helps Claude prioritize which data to extract first.",
  "Structured documents like reports and spreadsheets yield richer analysis than raw data dumps.",
];

/** Sub-stage labels shown as each file scans through */
const SCAN_STAGES = [
  "Reading structure…",
  "Parsing content…",
  "Indexing text…",
  "Extracting data…",
];

/** Pick an icon component by file extension */
const getFileIcon = (filename = "") => {
  const ext = filename.split(".").pop()?.toLowerCase();
  if (["xlsx", "xls", "csv"].includes(ext)) return FileSpreadsheet;
  if (["jpg", "jpeg", "png", "gif", "webp", "svg"].includes(ext)) return FileImage;
  if (["js", "ts", "jsx", "tsx", "py", "json", "html", "css"].includes(ext)) return FileCode;
  if (["pdf", "doc", "docx", "txt", "md"].includes(ext)) return FileText;
  return File;
};

/** Human-readable file size */
const formatSize = (bytes) => {
  if (!bytes) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

// ─── Sub-components ───────────────────────────────────────────────────────────

const SpinnerIcon = () => (
  <svg
    className="w-5 h-5 animate-spin"
    viewBox="0 0 20 20"
    fill="none"
  >
    <circle cx="10" cy="10" r="8" stroke="#c8e6d4" strokeWidth="2" />
    <path
      d="M10 2a8 8 0 0 1 8 8"
      stroke="#1a3c2e"
      strokeWidth="2"
      strokeLinecap="round"
    />
  </svg>
);

const DoneIcon = () => (
  <svg className="w-5 h-5" viewBox="0 0 20 20" fill="none">
    <circle cx="10" cy="10" r="8" fill="#1a3c2e" opacity="0.12" />
    <path
      d="M6 10l3 3 5-6"
      stroke="#1a3c2e"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const IdleIcon = () => (
  <svg className="w-5 h-5" viewBox="0 0 20 20" fill="none">
    <circle cx="10" cy="10" r="8" stroke="#d0d0c8" strokeWidth="1.5" />
  </svg>
);

/**
 * Individual file row
 *
 * fileObj  — { name, size? } — the actual File or a plain object
 * status   — "idle" | "active" | "done"
 * progress — 0–100 (only used when status === "active")
 * stage    — current stage label string
 */
const DocFileRow = ({ fileObj, status, progress, stage }) => {
  const isActive = status === "active";
  const isDone = status === "done";
  const Icon = getFileIcon(fileObj?.name);

  return (
    <div
      className={`
        flex items-center gap-3 rounded-xl border px-4 py-3
        transition-all duration-500 ease-out
        ${isActive
          ? "bg-white border-forest-150 shadow-sm"
          : isDone
          ? "bg-forest-60 border-forest-90 opacity-65"
          : "bg-ash-50 border-ash-100 opacity-35"
        }
      `}
    >
      {/* File type icon */}
      <div
        className={`
          flex items-center justify-center w-9 h-9 rounded-lg shrink-0
          transition-colors duration-500
          ${isActive ? "bg-forest-800" : isDone ? "bg-forest-150" : "bg-ash-100"}
        `}
      >
        <Icon
          className={`w-4 h-4 ${isActive ? "text-white" : isDone ? "text-forest-650" : "text-ash-400"}`}
        />
      </div>

      {/* File info */}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-forest-840 truncate">
          {fileObj?.name ?? "Unknown file"}
        </p>

        <div className="flex items-center gap-2 mt-0.5">
          {fileObj?.size ? (
            <span className="text-[11px] text-ash-400">{formatSize(fileObj.size)}</span>
          ) : null}
          <span
            className={`text-[11px] transition-colors duration-300 ${
              isActive ? "text-forest-520" : "text-ash-400"
            }`}
          >
            {isDone ? "Complete" : isActive ? stage : "Waiting…"}
          </span>
        </div>

        {/* Per-file scan progress bar */}
        {isActive && (
          <div className="h-1 w-full rounded-full bg-forest-90 overflow-hidden mt-2">
            <div
              className="h-full rounded-full bg-gradient-to-r from-forest-800 to-forest-520 transition-all duration-100 ease-linear"
              style={{ width: `${progress}%` }}
            />
          </div>
        )}
      </div>

      {/* Status icon */}
      <div className="shrink-0">
        {isActive ? <SpinnerIcon /> : isDone ? <DoneIcon /> : <IdleIcon />}
      </div>
    </div>
  );
};

/** Shimmer skeleton lines while scanning */
const ShimmerLines = () => (
  <div className="flex flex-col gap-2">
    {[100, 85, 70].map((w, i) => (
      <div
        key={i}
        className="h-2 rounded-md bg-forest-150 animate-pulse"
        style={{
          width: `${w}%`,
          animationDelay: `${i * 150}ms`,
        }}
      />
    ))}
  </div>
);

// ─── Main Component ───────────────────────────────────────────────────────────

/**
 * DocumentUploadLoader
 *
 * Props:
 *   files            — File[] | { name: string; size?: number }[]
 *                      The list of uploaded files — passed in dynamically.
 *                      The loader will iterate through them one by one.
 *
 *   scanDuration?    — number (ms) — how long each file takes to "scan" (default 3000)
 *   onComplete?      — () => void  — called when all files finish
 *
 * Usage example:
 *   <DocumentUploadLoader files={acceptedFiles} onComplete={handleAllDone} />
 */
const UploadDocumentLoader = ({
  files = [],
  scanDuration = 3000,
  onComplete,
}) => {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [progress, setProgress] = useState(0);
  const [stageIdx, setStageIdx] = useState(0);
  const [tipIndex, setTipIndex] = useState(0);
  const [tipFading, setTipFading] = useState(false);
  const [extractedSnippet, setExtractedSnippet] = useState(null);

  const progressRef = useRef(0);
  const scanIntervalRef = useRef(null);
  const stageIntervalRef = useRef(null);

  const totalFiles = files.length;
  const overallProgress =
    totalFiles === 0
      ? 0
      : Math.min(
          ((currentIdx + progress / 100) / totalFiles) * 100,
          100
        );

  // ── Run scanner for currentIdx file ──────────────────────────────────────
  const startScan = useCallback(
    (idx) => {
      if (idx >= totalFiles) return;

      progressRef.current = 0;
      setProgress(0);
      setStageIdx(0);
      setExtractedSnippet(null);

      const tickMs = 60;
      const totalTicks = scanDuration / tickMs;
      let ticks = 0;

      // Stage cycling
      stageIntervalRef.current = setInterval(() => {
        setStageIdx((p) =>
          Math.min(p + 1, SCAN_STAGES.length - 1)
        );
      }, scanDuration / SCAN_STAGES.length);

      // Progress fill — variable speed for realism
      scanIntervalRef.current = setInterval(() => {
        ticks++;
        const raw = ticks / totalTicks;
        // Ease: fast start, slow middle, burst at end
        const eased =
          raw < 0.7
            ? raw * 1.1
            : raw < 0.9
            ? 0.77 + (raw - 0.7) * 0.6
            : Math.min(raw * 1.05, 1);

        const pct = Math.min(eased * 100, 99);
        progressRef.current = pct;
        setProgress(pct);

        if (ticks >= totalTicks) {
          clearInterval(scanIntervalRef.current);
          clearInterval(stageIntervalRef.current);
          setProgress(100);

          // Show a brief extracted snippet placeholder then advance
          setTimeout(() => {
            setExtractedSnippet(
              `Extracted ${Math.floor(Math.random() * 80 + 20)} key segments from "${files[idx]?.name}"`
            );
            setTimeout(() => {
              if (idx + 1 < totalFiles) {
                setCurrentIdx(idx + 1);
              } else {
                onComplete?.();
              }
            }, 900);
          }, 300);
        }
      }, tickMs);
    },
    [totalFiles, scanDuration, files, onComplete]
  );

  // Kick off scan whenever currentIdx changes
  useEffect(() => {
    startScan(currentIdx);
    return () => {
      clearInterval(scanIntervalRef.current);
      clearInterval(stageIntervalRef.current);
    };
  }, [currentIdx]); // intentionally omit startScan to avoid re-runs

  // Tip rotation
  useEffect(() => {
    const id = setInterval(() => {
      setTipFading(true);
      setTimeout(() => {
        setTipIndex((p) => (p + 1) % DOC_TIPS.length);
        setTipFading(false);
      }, 350);
    }, 6000);
    return () => clearInterval(id);
  }, []);

  // if (totalFiles === 0) {
  //   return (
  //     <div className="flex items-center justify-center my-8">
  //       <p className="text-sm text-ash-400">No documents to process.</p>
  //     </div>
  //   );
  // }

  return (
    <div className="flex items-center justify-center my-8">
      <div className="w-full max-w-lg px-6">

        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-forest-800 mb-4 shadow-lg relative">
            {/* Pulse rings */}
            <span className="absolute inset-0 rounded-2xl border-2 border-forest-650 animate-ping opacity-30" />
            <span
              className="absolute inset-[-6px] rounded-[22px] border border-forest-520 opacity-0 animate-ping"
              style={{ animationDelay: "0.7s" }}
            />
            <FileText className="w-8 h-8 text-white relative z-10" />
          </div>

          <h2 className="text-xl font-semibold text-forest-840">
            Processing{" "}
            {totalFiles === 1
              ? "Document"
              : `${totalFiles} Documents`}
          </h2>
          <p className="text-sm text-forest-520 mt-1">
            {currentIdx < totalFiles
              ? `File ${currentIdx + 1} of ${totalFiles}`
              : "Finalising extraction&hellip;"}
          </p>
        </div>

        {/* Dynamic file list */}
        <div className="flex flex-col gap-2 mb-6">
          {files.map((file, idx) => {
            let status;
            if (idx < currentIdx) status = "done";
            else if (idx === currentIdx) status = "active";
            else status = "idle";

            return (
              <DocFileRow
                key={file?.name ?? idx}
                fileObj={file}
                status={status}
                progress={idx === currentIdx ? progress : 0}
                stage={SCAN_STAGES[stageIdx]}
              />
            );
          })}
        </div>

        {/* Extraction panel */}
        {/* <div className="rounded-xl border border-forest-90 bg-forest-60 px-4 py-3 mb-6 min-h-[64px]">
          <p className="text-[10px] font-semibold text-forest-520 uppercase tracking-widest mb-2">
            Extracting content
          </p>
          {extractedSnippet ? (
            <p className="text-xs text-forest-560 font-mono leading-relaxed animate-fade-in">
              ✓ {extractedSnippet}
            </p>
          ) : (
            <ShimmerLines />
          )}
        </div> */}

        {/* Overall progress bar */}
        <div className="h-1.5 w-full rounded-full bg-forest-90 overflow-hidden mb-6">
          <div
            className="h-full rounded-full bg-gradient-to-r from-forest-800 to-forest-520 transition-all duration-200 ease-linear"
            style={{ width: `${overallProgress}%` }}
          />
        </div>

        {/* File count badge row */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-forest-90 px-3 py-1 text-xs font-medium text-forest-650">
              <span className="w-1.5 h-1.5 rounded-full bg-forest-800 animate-pulse" />
              {currentIdx} of {totalFiles} done
            </span>
          </div>
          <span className="text-xs text-ash-400">
            {Math.round(overallProgress)}%
          </span>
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
            {DOC_TIPS[tipIndex]}
          </p>
        </div>

      </div>
    </div>
  );
};

export default UploadDocumentLoader;