// Calcul des segments SMS (GSM-7 / UCS-2). Pur, utilisable côté navigateur et serveur.
const GSM_BASIC =
  "@£$¥èéùìòÇ\nØø\rÅåΔ_ΦΓΛΩΠΨΣΘΞÆæßÉ !\"#¤%&'()*+,-./0123456789:;<=>?¡ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÑÜ§¿abcdefghijklmnopqrstuvwxyzäöñüà";
const GSM_EXT = '^{}\\[~]|€';

export type SmsInfo = {
  encoding: 'GSM-7' | 'UCS-2';
  length: number; // unités comptées
  segments: number;
  perSegment: number; // capacité du segment courant
  remaining: number; // caractères restants avant le segment suivant
  costly: string[]; // caractères qui forcent l'Unicode
};

export function smsInfo(text: string): SmsInfo {
  const costly: string[] = [];
  let units = 0;
  for (const ch of text) {
    if (GSM_BASIC.includes(ch)) units += 1;
    else if (GSM_EXT.includes(ch)) units += 2;
    else if (!costly.includes(ch)) costly.push(ch);
  }
  if (costly.length === 0) {
    const segments = units === 0 ? 0 : units <= 160 ? 1 : Math.ceil(units / 153);
    const cap = segments <= 1 ? 160 : segments * 153;
    return { encoding: 'GSM-7', length: units, segments, perSegment: segments <= 1 ? 160 : 153, remaining: cap - units, costly };
  }
  const len = text.length; // unités UTF-16
  const segments = len <= 70 ? 1 : Math.ceil(len / 67);
  const cap = segments <= 1 ? 70 : segments * 67;
  return { encoding: 'UCS-2', length: len, segments, perSegment: segments <= 1 ? 70 : 67, remaining: cap - len, costly };
}

const TYPO: Record<string, string> = { '’': "'", '‘': "'", '“': '"', '”': '"', '«': '"', '»': '"', '…': '...', '–': '-', '—': '-', 'œ': 'oe', 'Œ': 'OE', ' ': ' ', ' ': ' ' };
/** Remplacements typographiques sans perte de sens (appliqués silencieusement). */
export function normalizeTypography(text: string): string {
  return text.replace(/[’‘“”«»…–—œŒ  ]/g, (c) => TYPO[c] ?? c);
}

const ACCENTS: Record<string, string> = { 'ê': 'e', 'ë': 'e', 'â': 'a', 'î': 'i', 'ï': 'i', 'ô': 'o', 'û': 'u', 'ç': 'c', 'Ê': 'E', 'Ë': 'E', 'Â': 'A', 'Î': 'I', 'Ï': 'I', 'Ô': 'O', 'Û': 'U', 'À': 'A', 'È': 'E', 'Ù': 'U' };
/** Simplifie les accents absents de GSM-7 (proposé à l'utilisateur, jamais imposé). */
export function simplifyAccents(text: string): string {
  return normalizeTypography(text).replace(/[êëâîïôûçÊËÂÎÏÔÛÀÈÙ]/g, (c) => ACCENTS[c] ?? c);
}
