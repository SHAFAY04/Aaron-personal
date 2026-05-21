import { MapPin } from 'lucide-react';
import { Button } from '@/components/ui';

interface SearchSuggestionListProps<T> {
  items: T[];
  onSelect: (item: T) => void;
  getKey: (item: T) => string | number;
  getPrimaryText: (item: T) => string;
  getSecondaryText?: (item: T) => string;
}

export default function SearchSuggestionList<T>({
  items,
  onSelect,
  getKey,
  getPrimaryText,
  getSecondaryText,
}: SearchSuggestionListProps<T>) {
  if (items.length === 0) return null;

  return (
    <div className="w-full mt-3 bg-white border border-ash-150 rounded-xl shadow-lg overflow-hidden">
      <div className="px-4 py-2.5 bg-ash-50 border-b border-ash-150">
        <p className="text-xs font-medium text-muted">
          {items.length} {items.length === 1 ? 'result' : 'results'} found
        </p>
      </div>
      <div className="max-h-48 overflow-y-auto overscroll-contain">
        {items.map((item) => (
          <Button
            key={getKey(item)}
            type="button"
            onClick={() => onSelect(item)}
            variant="ghost"
            className="w-full justify-start text-left px-4 py-3 hover:bg-ash-50 border-b border-ash-130 last:border-b-0 group"
          >
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-primary/10 rounded-lg flex items-center justify-center flex-shrink-0 group-hover:bg-primary/20 transition-colors">
                <MapPin className="h-4 w-4 text-primary" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-dark">
                  {getPrimaryText(item)}
                </p>
                {getSecondaryText && (
                  <p className="text-xs text-muted truncate">
                    {getSecondaryText(item)}
                  </p>
                )}
              </div>
            </div>
          </Button>
        ))}
      </div>
    </div>
  );
}
