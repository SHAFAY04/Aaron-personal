import { ConflictsResult } from './web-data-conflict.helper';

export function computeHasConflictsFromPropertyViewData(
  data:
    | { conflicts?: ConflictsResult | Record<string, any> }
    | null
    | undefined,
): boolean {
  const conflicts = (data as any)?.conflicts;
  const fields = conflicts?.fields;
  const chainOfTitle = conflicts?.chainOfTitle;
  // chainOfTitle is now an array of source blocks; a conflict exists when more than one source is present.
  return (
    (Array.isArray(fields) && fields.length > 0) ||
    (Array.isArray(chainOfTitle) && chainOfTitle.length > 1)
  );
}
