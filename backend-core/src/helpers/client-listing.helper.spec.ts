import {
  deliveryRangeFromFilters,
  parseDeliveryRangeEnd,
  parseDeliveryRangeStart,
} from './client-listing.helper';

describe('client-listing.helper', () => {
  describe('parseDeliveryRangeStart', () => {
    it('expands date-only to UTC start of day', () => {
      const d = parseDeliveryRangeStart('2026-04-01');
      expect(d.toISOString()).toBe('2026-04-01T00:00:00.000Z');
    });

    it('passes through full ISO strings', () => {
      const d = parseDeliveryRangeStart('2026-04-01T12:30:00.000Z');
      expect(d.toISOString()).toBe('2026-04-01T12:30:00.000Z');
    });
  });

  describe('parseDeliveryRangeEnd', () => {
    it('expands date-only to UTC end of day', () => {
      const d = parseDeliveryRangeEnd('2026-04-05');
      expect(d.toISOString()).toBe('2026-04-05T23:59:59.999Z');
    });

    it('passes through full ISO strings', () => {
      const d = parseDeliveryRangeEnd('2026-04-05T18:00:00.000Z');
      expect(d.toISOString()).toBe('2026-04-05T18:00:00.000Z');
    });
  });

  describe('deliveryRangeFromFilters', () => {
    it('returns undefined when filters missing or empty', () => {
      expect(deliveryRangeFromFilters(undefined)).toBeUndefined();
      expect(deliveryRangeFromFilters({})).toBeUndefined();
    });

    it('returns single-day range when only startDate is set', () => {
      const r = deliveryRangeFromFilters({ startDate: '2026-04-01' });
      expect(r).toEqual({
        start: new Date('2026-04-01T00:00:00.000Z'),
        end: new Date('2026-04-01T23:59:59.999Z'),
      });
    });

    it('returns start/end Dates when both strings set', () => {
      const r = deliveryRangeFromFilters({
        startDate: '2026-04-01',
        endDate: '2026-04-05',
      });
      expect(r).toEqual({
        start: new Date('2026-04-01T00:00:00.000Z'),
        end: new Date('2026-04-05T23:59:59.999Z'),
      });
    });
  });
});
