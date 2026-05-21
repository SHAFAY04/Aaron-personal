import { Check } from 'lucide-react';
import { getColorClasses, REPORT_TYPES } from '@/constants/constants';

interface ReportTypeSelectorProps {
  value: string;
}

export default function ReportTypeSelector({ value }: ReportTypeSelectorProps) {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <h3 className="text-sm font-semibold text-dark">Report Type</h3>
        <div className="group relative">
          <svg
            className="w-4 h-4 text-primary cursor-help"
            fill="currentColor"
            viewBox="0 0 20 20"
          >
            <path
              fillRule="evenodd"
              d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
              clipRule="evenodd"
            />
          </svg>
          <div className="absolute left-0 top-6 w-64 bg-ash-950 text-white text-xs rounded-lg p-2 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-50 shadow-lg">
            Only Insight Report is currently available. Other report types
            coming soon.
          </div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {REPORT_TYPES.map((reportType) => {
          const Icon = reportType.icon;
          const colorClasses = getColorClasses(reportType.color);
          const isSelected = value === reportType.name;
          const isDisabled = reportType.name !== 'Insight';

          return (
            <div
              key={reportType.id}
              className={`relative p-4 border rounded-xl transition-all ${
                isSelected
                  ? `${colorClasses.border} bg-white shadow-sm ring-1 ${colorClasses.ring}`
                  : isDisabled
                    ? 'border-ash-150 bg-ash-50/50 opacity-50'
                    : 'border-ash-150 bg-white hover:border-ash-200'
              }`}
            >
              {isDisabled && (
                <div className="absolute -top-2 -right-2 px-2.5 py-0.5 bg-yellow-400 text-yellow-900 text-xs font-semibold rounded-md shadow-sm">
                  Coming Soon
                </div>
              )}
              {isSelected && (
                <div
                  className={`absolute -top-2 -right-2 px-2.5 py-0.5 ${colorClasses.bg} ${colorClasses.text} text-xs font-semibold rounded-md shadow-sm flex items-center gap-1`}
                >
                  <Check className="h-3 w-3" />
                  <span>Selected</span>
                </div>
              )}

              <div className="flex flex-col items-center text-center gap-2.5">
                <div
                  className={`w-11 h-11 rounded-xl flex items-center justify-center ${
                    isSelected ? colorClasses.bg : 'bg-ash-50'
                  }`}
                >
                  <Icon
                    className={`h-5 w-5 ${isSelected ? colorClasses.text : 'text-ash-400'}`}
                  />
                </div>
                <div className="w-full">
                  <h4
                    className={`font-semibold text-sm mb-1 ${isSelected ? colorClasses.text : 'text-ash-700'}`}
                  >
                    {reportType.name}
                  </h4>
                  <p
                    className={`text-xs leading-relaxed ${isSelected ? 'text-ash-600' : 'text-ash-400'}`}
                  >
                    {reportType.subtitle}
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Info Banner */}
      <div className="bg-primary/5 border border-primary/20 rounded-xl p-3">
        <div className="flex gap-2">
          <div className="flex-shrink-0 mt-0.5">
            <svg
              className="w-4 h-4 text-primary"
              fill="currentColor"
              viewBox="0 0 20 20"
            >
              <path
                fillRule="evenodd"
                d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
                clipRule="evenodd"
              />
            </svg>
          </div>
          <div>
            <p className="text-xs text-primary font-semibold">
              Currently Available
            </p>
            <p className="text-xs text-dark/70 mt-0.5 leading-relaxed">
              Only{' '}
              <span className="font-semibold text-primary">Insight Report</span>{' '}
              is available. Pulse and Signal reports are in development.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
