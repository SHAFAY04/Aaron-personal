/**
 * Shared parsing for delivery date ranges (`client_report_document.sent_at`).
 * Used by client listing and can be reused by client reports listing.
 */

/** Matches `YYYY-MM-DD` only (no time). Used to expand to full UTC day bounds. */
export const DELIVERY_DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Lower bound for filtering deliveries: start of the interval.
 * Date-only strings use UTC midnight so the whole calendar day is included.
 */
export function parseDeliveryRangeStart(iso: string): Date {
  if (DELIVERY_DATE_ONLY.test(iso)) {
    return new Date(`${iso}T00:00:00.000Z`);
  }
  return new Date(iso);
}

/**
 * Upper bound for filtering deliveries: end of the interval (inclusive).
 * Date-only strings use UTC end-of-day so deliveries on that day are included.
 */
export function parseDeliveryRangeEnd(iso: string): Date {
  if (DELIVERY_DATE_ONLY.test(iso)) {
    return new Date(`${iso}T23:59:59.999Z`);
  }
  return new Date(iso);
}

export type DeliveryDateFilterInput = {
  startDate?: string;
  endDate?: string;
};

/**
 * When both `startDate` and `endDate` are present (DTO already validated),
 * returns `{ start, end }` Date pair for query parameters. Otherwise `undefined`
 * (no delivery-date restriction).
 */
export function deliveryRangeFromFilters(
  filters: DeliveryDateFilterInput | undefined,
): { start: Date; end: Date } | undefined {
  if (filters?.startDate && filters?.endDate) {
    return {
      start: parseDeliveryRangeStart(filters.startDate),
      end: parseDeliveryRangeEnd(filters.endDate),
    };
  }
  // Single startDate without endDate: treat as exact single-day filter
  if (filters?.startDate) {
    return {
      start: parseDeliveryRangeStart(filters.startDate),
      end: parseDeliveryRangeEnd(filters.startDate),
    };
  }
  return undefined;
}
