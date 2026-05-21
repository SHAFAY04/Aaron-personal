import { MessageSquare } from "lucide-react";
import {Button} from "@/components/ui";

export default function ChatIconButton({ open, onClick }: { open: boolean; onClick: () => void }) {
  return (
    <Button
      onClick={onClick}
      icon={MessageSquare}
      className={`${open ? "" : "z-20"} fixed bottom-6 right-6 w-12 h-12 rounded-full shadow-lg hover:scale-105`}
      aria-label="Open chat sidebar"
      style={{ boxShadow: "0 4px 24px var(--shadow-md)" }}
    />
  );
}
