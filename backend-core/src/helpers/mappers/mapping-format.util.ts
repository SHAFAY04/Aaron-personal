export function fmtCurrencyValue(val: any): string {
  if (val == null || val === 'N/A') return 'N/A';
  const num =
    typeof val === 'number' ? val : Number(String(val).replace(/[$,]/g, ''));
  if (isNaN(num) || num === 0) return 'N/A';
  return `$${num.toLocaleString('en-US')}`;
}
