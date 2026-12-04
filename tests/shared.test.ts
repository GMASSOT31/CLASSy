import { describe, expect, it } from 'vitest';
import { smsInfo, simplifyAccents } from '../src/shared/sms/segments';
import { generateSlots } from '../src/shared/booking/slots';
import { normalizePhone } from '../src/shared/phone';

describe('segments SMS', () => {
  it('GSM-7 : 160 puis 153', () => {
    expect(smsInfo('a'.repeat(160)).segments).toBe(1);
    expect(smsInfo('a'.repeat(161)).segments).toBe(2);
    expect(smsInfo('a'.repeat(307)).segments).toBe(3);
  });
  it('les caractères étendus comptent double', () => {
    expect(smsInfo('€').length).toBe(2);
  });
  it('Unicode : 70 puis 67', () => {
    expect(smsInfo('ê' + 'a'.repeat(69)).segments).toBe(1);
    expect(smsInfo('ê' + 'a'.repeat(70)).segments).toBe(2);
    expect(smsInfo('ê').encoding).toBe('UCS-2');
  });
  it('é è à ù restent en GSM-7', () => {
    expect(smsInfo('été à Orléans, où ça ?'.replace('ç', 'c')).encoding).toBe('GSM-7');
  });
  it('simplifie les accents coûteux', () => {
    expect(smsInfo(simplifyAccents('Fête de l’école : reçu')).encoding).toBe('GSM-7');
  });
});
describe('créneaux', () => {
  it('16:30–18:30 par 15 min = 8 créneaux', () => {
    expect(generateSlots('16:30', '18:30', 15)).toHaveLength(8);
  });
  it('tient compte de la pause', () => {
    expect(generateSlots('16:30', '18:30', 15, 5)).toHaveLength(6);
  });
});
describe('téléphone', () => {
  it('normalise', () => {
    expect(normalizePhone('06 12 34 56 78')).toBe('+33612345678');
    expect(normalizePhone('+33 6 12 34 56 78')).toBe('+33612345678');
    expect(normalizePhone('123')).toBeNull();
  });
});
