import { useEffect } from "react";
import { useBlocker } from "react-router-dom";
import ConfirmDialog from "@/components/ui/ConfirmDialog";

interface LeaveGuardProps {
  when: boolean;
  title?: string;
  description?: string;
  confirmText?: string;
  cancelText?: string;
  beforeUnloadMessage?: string;
}

export default function LeaveGuard({
  when,
  title = "Unsaved Changes",
  description = "You have unsaved changes. Do you want to leave?",
  confirmText = "Leave",
  cancelText = "Stay",
  beforeUnloadMessage = "You have unsaved changes.",
}: LeaveGuardProps) {
  const blocker = useBlocker(({ currentLocation, nextLocation }) => {
    if (!when) return false;
    return (
      currentLocation.pathname !== nextLocation.pathname ||
      currentLocation.search !== nextLocation.search ||
      currentLocation.hash !== nextLocation.hash
    );
  });

  useEffect(() => {
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!when) return;
      event.preventDefault();
      event.returnValue = beforeUnloadMessage;
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [when, beforeUnloadMessage]);

  return (
    <ConfirmDialog
      open={blocker.state === "blocked"}
      onOpenChange={(open) => { if (!open) blocker.reset?.(); }}
      title={title}
      description={description}
      confirmText={confirmText}
      cancelText={cancelText}
      variant="danger"
      onConfirm={() => blocker.proceed?.()}
      onCancel={() => blocker.reset?.()}
    />
  );
}