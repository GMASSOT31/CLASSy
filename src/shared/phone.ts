/** Normalise un numéro français vers E.164. Renvoie null si le format est invalide. */
export function normalizePhone(input: string): string | null {
  let d = input.replace(/[\s.\-()]/g, '');
  if (d.startsWith('00')) d = '+' + d.slice(2);
  if (/^0[1-9]\d{8}$/.test(d)) return '+33' + d.slice(1);
  if (/^\+33[1-9]\d{8}$/.test(d)) return d;
  if (/^\+[1-9]\d{7,14}$/.test(d)) return d;
  return null;
}
export function formatPhone(e164: string): string {
  if (e164.startsWith('+33') && e164.length === 12) {
    const n = '0' + e164.slice(3);
    return n.replace(/(\d{2})(?=\d)/g, '$1 ');
  }
  return e164;
}
