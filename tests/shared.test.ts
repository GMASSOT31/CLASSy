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

import { nextSchoolDay, rangesForDay, schoolDayFrom, schoolWeek, slotsForRanges } from '../src/shared/booking/slots';
describe('plusieurs plages et plusieurs jours', () => {
  const midiSoir = [{ from: '12:00', to: '12:30' }, { from: '16:30', to: '18:30' }];
  it('additionne les plages de la journée', () => {
    expect(slotsForRanges(midiSoir, 15)).toHaveLength(10);
  });
  it('ignore les doublons de plages qui se chevauchent', () => {
    expect(slotsForRanges([{ from: '16:30', to: '17:30' }, { from: '17:00', to: '18:00' }], 15)).toHaveLength(6);
  });
  it('donne la semaine du lundi au vendredi', () => {
    expect(schoolWeek('2026-12-16')).toEqual(['2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18']);
  });
  it('saute le week-end', () => {
    expect(nextSchoolDay('2026-12-18')).toBe('2026-12-21');
    expect(schoolDayFrom('2026-12-19')).toBe('2026-12-21');
  });
  it('le mercredi ne garde que le midi', () => {
    expect(rangesForDay('2026-12-16', midiSoir)).toEqual([{ from: '12:00', to: '12:30' }]);
    expect(rangesForDay('2026-12-17', midiSoir)).toEqual(midiSoir);
  });
});
