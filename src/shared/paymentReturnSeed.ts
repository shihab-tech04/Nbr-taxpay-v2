// Payment seed identifiers are routing hints only; feature resolvers enforce owner/session scope.
const PAYMENT_RETURN_QUERY_KEYS: ReadonlyMap<string, ReadonlySet<string>> = new Map([
  ['/all-taxes', new Set(['draftId', 'reuseRef', 'beneficiaryId'])],
  ['/travel-tax', new Set(['draftId', 'reuseRef', 'beneficiaryId'])],
  ['/gift-tax', new Set(['reuseRef'])],
]);

export function isPaymentReturnSeed(path: string, key: string, value: string): boolean {
  return Boolean(PAYMENT_RETURN_QUERY_KEYS.get(path)?.has(key)) && /^[A-Za-z0-9_-]{1,128}$/.test(value.trim());
}
