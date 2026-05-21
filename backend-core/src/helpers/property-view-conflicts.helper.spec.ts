import { computeHasConflictsFromPropertyViewData } from './property-view-conflicts.helper';

describe('computeHasConflictsFromPropertyViewData', () => {
  it('returns true when conflicts.fields has items', () => {
    expect(
      computeHasConflictsFromPropertyViewData({
        conflicts: { fields: [{ key: 'x', values: [], status: 'conflict' }] },
      } as any),
    ).toBe(true);
  });

  it('returns false when conflicts missing or empty', () => {
    expect(computeHasConflictsFromPropertyViewData(undefined)).toBe(false);
    expect(computeHasConflictsFromPropertyViewData({} as any)).toBe(false);
    expect(
      computeHasConflictsFromPropertyViewData({ conflicts: { fields: [] } } as any),
    ).toBe(false);
  });
});

