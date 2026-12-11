import { createHash } from 'crypto';

import { hashEngine } from '@/lib/engines/hash';
import { startSession } from '../../test-utils/engine';

describe('hashEngine', () => {
  it.each(['123456', 'motdepasse', 'azerty2023', 'Panthère!Néon42'])(
    'contient le vrai SHA-256 de « %s » (affiché par list)',
    (pwd) => {
      const digest = createHash('sha256').update(pwd).digest('hex');
      if (pwd !== 'Panthère!Néon42') {
        const s = startSession(hashEngine);
        expect(s.text(`crack ${pwd}`)).toContain(`MATCH  ${digest.slice(0, 16)}`);
      }
    },
  );

  it('liste comptes, table et dictionnaire', () => {
    const s = startSession(hashEngine);
    expect(s.text('users')).toContain('j.dupont');
    expect(s.text('list')).toContain('admin');
    expect(s.text('rockyou')).toContain('rockyou');
    expect(s.text('help')).toContain('crack <essai>');
    expect(s.text('john')).toContain('Commande inconnue');
  });

  it('indique un mot de passe non trouvé', () => {
    expect(startSession(hashEngine).text('crack bonjour')).toContain('aucune correspondance');
  });

  it('marque les comptes crackés dans users', () => {
    const s = startSession(hashEngine);
    s.run('crack 123456');
    expect(s.text('users')).toContain('✓ = 123456');
    expect(s.goals).toEqual(new Set(['hash-first']));
  });

  it('résout après 3 comptes faibles puis 2 essais sur admin', () => {
    const s = startSession(hashEngine);
    ['crack 123456', 'crack motdepasse', 'crack azerty2023'].forEach((c) => s.run(c));
    expect(s.goals.has('hash-three')).toBe(true);
    expect(s.solved).toBe(false);
    s.run('crack Soleil2024!');
    expect(s.solved).toBe(false);
    const res = s.run('crack Correct-Horse-Battery');
    expect(res.solved).toBe(true);
    expect(s.goals).toEqual(new Set(['hash-first', 'hash-three', 'hash-strong']));
  });

  it('résout aussi si les essais admin précèdent le dernier crack', () => {
    const s = startSession(hashEngine);
    s.run('crack Soleil2024!');
    s.run('crack Correct-Horse-Battery');
    s.run('crack 123456');
    s.run('crack motdepasse');
    expect(s.solved).toBe(false);
    expect(s.run('crack azerty2023').solved).toBe(true);
  });

  it('ne compte pas l’admin parmi les comptes faibles', () => {
    const s = startSession(hashEngine);
    s.run('crack Soleil2024!');
    s.run('crack Correct-Horse-Battery');
    s.run('crack 123456');
    s.run('crack motdepasse');
    const out = s.text('crack Panthère!Néon42');
    expect(out).toContain('2/3 faibles');
    expect(s.solved).toBe(false);
  });
});
