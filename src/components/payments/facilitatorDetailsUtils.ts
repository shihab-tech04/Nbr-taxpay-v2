export function resolveRestoredPaymentContactEmail(
  restoredEmail?: string,
  accountEmail?: string
): string | undefined {
  const cleanRestored = (restoredEmail ?? '').trim();
  if (!cleanRestored) return undefined;
  const cleanAccount = (accountEmail ?? '').trim();
  if (cleanAccount && cleanRestored.toLowerCase() === cleanAccount.toLowerCase()) {
    return undefined;
  }
  return cleanRestored;
}
