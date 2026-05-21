import { FileSearch, Globe, Loader2, Send, Plus, Paperclip, X } from "lucide-react";
import { useRef, ReactNode, useState, useEffect } from "react";
import { Button } from "@/components/ui";
import { cn } from "@/utils/cn";

interface ChatInputProps {
  onSendMessage: (message: string) => void;
  isLoading?: boolean;
  /** Line of text under the input while the run is in progress. */
  activityStatus?: string | null;
  /** Visual treatment for document KB vs web vs generic composing. */
  activityStatusVariant?: "web" | "documents" | "compose";
  onAttachDocument?: (file: File) => void;
  /** Controlled: parent owns Web Search toggle so sends can be intercepted. */
  webSearchEnabled: boolean;
  onWebSearchEnabledChange: (enabled: boolean) => void;
  uploadButton?: (closeDropdown: () => void) => ReactNode;
  uploadSuccessHint?: string | null;
}

export default function ChatInput({
  onSendMessage,
  isLoading = false,
  activityStatus,
  activityStatusVariant = "compose",
  webSearchEnabled,
  onWebSearchEnabledChange,
  uploadButton,
  uploadSuccessHint,
}: ChatInputProps) {
  const MAX_TEXTAREA_HEIGHT = 220;
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const [dropdownOpen, setDropdownOpen] = useState(false);

  const resizeTextarea = () => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    const next = Math.min(el.scrollHeight, MAX_TEXTAREA_HEIGHT);
    el.style.height = `${Math.max(next, 44)}px`;
    el.style.overflowY = el.scrollHeight > MAX_TEXTAREA_HEIGHT ? "auto" : "hidden";
  };

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSendClick = () => {
    if (textareaRef.current) {
      const value = textareaRef.current.value.trim();
      if (!value) return;
      onSendMessage(value);
      textareaRef.current.value = "";
      resizeTextarea();
    }
  };

  const handleWebSearchClick = () => {
    const next = !webSearchEnabled;
    onWebSearchEnabledChange(next);
    setDropdownOpen(false);
  };

  return (
    <div className="border rounded-2xl border-ash-200 bg-white mx-4 mb-4 pt-2 pb-1">
      {activityStatus ? (
        <div
          className={cn(
            "mx-3 md:mx-4 mb-2 rounded-xl border px-3 py-2.5 shadow-sm flex items-start gap-3",
            "ring-1 ring-inset",
            activityStatusVariant === "documents" &&
              "bg-linear-to-br from-emerald-50 via-forest-50 to-emerald-50/90 border-forest-700/35 ring-forest-700/20 shadow-md",
            activityStatusVariant === "web" &&
              "bg-linear-to-br from-emerald-50/90 via-ash-50 to-white border-emerald-200/70 text-ash-800 ring-emerald-100/80",
            activityStatusVariant === "compose" &&
              "bg-ash-100/90 border-ash-200 text-ash-800 ring-ash-200/40",
          )}
          role="status"
          aria-live="polite"
        >
          <span
            className={cn(
              "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border bg-white/90 shadow-sm",
              activityStatusVariant === "documents" &&
                "border-forest-700/50 bg-emerald-50 text-forest-800 shadow-sm",
              activityStatusVariant === "web" && "border-emerald-200/80 text-emerald-800",
              activityStatusVariant === "compose" && "border-ash-200 text-ash-600",
            )}
          >
            {activityStatusVariant === "documents" ? (
              <FileSearch className="h-4 w-4" aria-hidden />
            ) : activityStatusVariant === "web" ? (
              <Globe className="h-4 w-4" aria-hidden />
            ) : (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
            )}
          </span>
          <div className="min-w-0 flex-1 pt-0.5">
            <p
              className={cn(
                "text-[13px] sm:text-sm font-semibold leading-snug",
                activityStatusVariant === "documents" ? "text-black" : "text-ash-950",
              )}
            >
              {activityStatus}
            </p>
            <p
              className={cn(
                "mt-0.5 text-[11px] sm:text-xs leading-snug font-semibold",
                activityStatusVariant === "documents" && "text-forest-800",
                activityStatusVariant === "web" && "text-emerald-800/90",
                activityStatusVariant === "compose" && "text-ash-600",
              )}
            >
              {activityStatusVariant === "documents"
                ? "Searching uploaded PDFs and market-context documents…"
                : activityStatusVariant === "web"
                  ? "Live web results — links appear below the answer."
                  : "Almost there…"}
            </p>
          </div>
          <span className="flex shrink-0 gap-1 self-center pb-0.5" aria-hidden>
            <span
              className={cn(
                "h-1.5 w-1.5 rounded-full animate-bounce [animation-duration:1s]",
                activityStatusVariant === "documents" ? "bg-forest-700" : "bg-ash-400",
              )}
            />
            <span
              className={cn(
                "h-1.5 w-1.5 rounded-full animate-bounce [animation-duration:1s] [animation-delay:0.15s]",
                activityStatusVariant === "documents" ? "bg-forest-700" : "bg-ash-400",
              )}
            />
            <span
              className={cn(
                "h-1.5 w-1.5 rounded-full animate-bounce [animation-duration:1s] [animation-delay:0.3s]",
                activityStatusVariant === "documents" ? "bg-forest-700" : "bg-ash-400",
              )}
            />
          </span>
        </div>
      ) : null}
      <div className="w-full px-2 md:px-3">
        <div className={`flex ${webSearchEnabled ? "flex-col-reverse" : "flex-row"} ${webSearchEnabled ? "items-start" : "items-end"} gap-2`}>
          {/* Plus button with dropdown */}
          <div className={`relative shrink-0 flex items-center justify-between ${webSearchEnabled && "w-full"} gap-2 pb-3 `} ref={dropdownRef}>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="ghost"
                className="h-8 w-8 p-0 transition-transform duration-200"
                style={{ transform: dropdownOpen ? "rotate(45deg)" : "rotate(0deg)" }}
                onClick={() => setDropdownOpen((prev) => !prev)}
                title="More options"
              >
                <Plus className="w-4 h-4" />
              </Button>

              {/* Dropdown menu */}
              {dropdownOpen && (
                <div
                  className="absolute bottom-full left-0 mb-2 w-48 rounded-xl border border-ash-200 bg-white shadow-lg overflow-hidden z-50"
                  style={{
                    animation: "dropUp 0.15s ease-out forwards",
                  }}
                >
                  <style>{`
                  @keyframes dropUp {
                    from { opacity: 0; transform: translateY(6px); }
                    to   { opacity: 1; transform: translateY(0); }
                  }
                `}</style>

                  {/* Attach Document */}
                  {uploadButton && (
                    <div className="flex items-center justify-center">
                      {uploadButton(() => setDropdownOpen(false))}
                    </div>
                  )}

                  <div className="h-px bg-ash-100 mx-3" />

                  {/* Web Search */}
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={handleWebSearchClick}
                    className="flex items-center gap-3 w-full px-4 py-2.5 text-sm text-ash-700 hover:bg-ash-50 transition-colors"
                  >
                    <Globe className="w-4 h-4 text-ash-500 shrink-0" />
                    <span className="flex-1 text-left">Web Search</span>
                    {/* Toggle pill */}
                    <span
                      className={`
                      inline-flex items-center px-1.5 py-0.5 rounded-full text-xs font-medium transition-colors
                      ${webSearchEnabled
                        ? "bg-forest-800 text-white"
                        : "bg-ash-130 text-ash-500"}
                    `}
                    >
                      {webSearchEnabled ? "On" : "Off"}
                    </span>
                  </Button>
                </div>
              )}

              {/* Web search active badge */}
              {webSearchEnabled && (
                <span className="inline-flex items-center gap-1 rounded-full bg-forest-800 px-2 py-1 text-xs text-white font-medium shrink-0">
                  <Globe className="w-4 h-4" />
                  Search
                  <Button
                    variant="ghost"
                    onClick={() => onWebSearchEnabledChange(false)}
                    className="ml-0.5 text-white hover:bg-transparent transition-colors p-1"
                    title="Disable web search"
                  >
                    <X className="w-3 h-3" />
                  </Button>
                </span>
              )}
            </div>
            {webSearchEnabled && <Button
                onClick={handleSendClick}
                icon={Send}
                variant="primary"
                className="w-8 h-8 md:w-10 md:h-10 p-0"
                isLoading={isLoading}
              />}
          </div>

          {/* Textarea + Send */}
          <div className="flex-1 flex items-end w-full gap-2 py-2">
            <textarea
              ref={textareaRef}
              placeholder={webSearchEnabled ? "Search the web..." : "Type a message..."}
              className="w-full text-ash-600 resize-none border-0 rounded-2xl p-[10px] focus:outline-none focus:border-transparent disabled:opacity-50 text-sm md:text-base"
              rows={1}
              style={{ resize: "none", maxHeight: `${MAX_TEXTAREA_HEIGHT}px` }}
              onInput={resizeTextarea}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  const v = e.currentTarget.value.trim();
                  if (v) {
                    onSendMessage(v);
                    e.currentTarget.value = "";
                    resizeTextarea();
                  }
                }
              }}
            />
            {webSearchEnabled ? null : (
              <Button
                onClick={handleSendClick}
                icon={Send}
                variant="primary"
                className="w-8 h-8 md:w-10 md:h-10 p-0"
                isLoading={isLoading}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}