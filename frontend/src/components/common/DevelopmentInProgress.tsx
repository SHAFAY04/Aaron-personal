import { Wrench } from "lucide-react";

interface DevelopmentInProgressProps {
  pageName: string;
  message?: string;
}

export default function DevelopmentInProgress({
  pageName,
  message = "Development in progress. This page will be available soon.",
}: DevelopmentInProgressProps) {
  return (
    <div className="flex-1 overflow-auto">
      <div className="pb-6">
        <div className="mx-auto w-full h-full rounded-2xl border border-forest-200 bg-white p-10 text-center shadow-sm">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-forest-50">
            <Wrench className="h-6 w-6 text-forest-500" />
          </div>
          <h1 className="text-2xl font-semibold text-forest-900">{pageName} - Coming Soon</h1>
          <p className="mt-3 text-forest-500">{message}</p>
        </div>
      </div>
    </div>
  );
}
