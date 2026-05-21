import { Button } from '@/components/ui';
import { CheckCircle, XCircle } from 'lucide-react';

interface CopilotApprovalCardProps {
  title: string;
  description: string;
  respond: (result: { approved: boolean }) => void;
}

/**
 * Inline approve / reject card rendered inside the CopilotKit chat popup
 * whenever a Human-In-The-Loop action requires user confirmation before
 * mutating property state.
 */
export default function CopilotApprovalCard({
  title,
  description,
  respond,
}: CopilotApprovalCardProps) {
  return (
    <div className="rounded-xl w-full border border-ash-200 bg-white shadow-sm p-4 flex flex-col gap-3 my-2">
      <div>
        <p className="font-semibold text-forest-900 text-sm">{title}</p>
        <p className="text-ash-600 text-xs mt-1 leading-relaxed">{description}</p>
      </div>
      <div className="flex gap-2">
        <Button
          variant='primary'
          onClick={() => respond({ approved: true })}
          className="px-3 py-1.5 rounded-lg bg-forest-700 text-white text-xs font-medium hover:bg-forest-800 transition-colors"
          icon={CheckCircle}
        >
          Approve
        </Button>
        <Button
          variant='outline'
          onClick={() => respond({ approved: false })}
          className="px-3 py-1.5 rounded-lg text-xs font-medium text-danger-600 border border-danger-600 hover:bg-danger-100 transition-colors"
          icon={XCircle}
        >
          Reject
        </Button>
      </div>
    </div>
  );
}
