import { idorEngine } from '@/lib/engines/idor';
import { startSession } from '../../test-utils/engine';

describe('idorEngine', () => {
  it('affiche la session courante', () => {
    expect(startSession(idorEngine).text('whoami')).toContain('client_id=1023');
  });

  it('consulte sa propre commande', () => {
    const s = startSession(idorEngine);
    s.run('curl /commandes/1023');
    expect(s.goals).toEqual(new Set(['idor-base']));
  });

  it.each([1024, 42])('accède à la commande étrangère %i', (id) => {
    const s = startSession(idorEngine);
    expect(s.text(`curl /commandes/${id}`)).toContain(`CX-${id}`);
    expect(s.goals.has('idor-foreign')).toBe(true);
  });

  it('son propre profil ne compte pas comme fuite', () => {
    const s = startSession(idorEngine);
    s.run('curl /utilisateurs/1023');
    expect(s.solved).toBe(false);
  });

  it('extrait le profil d’un tiers et résout', () => {
    const s = startSession(idorEngine);
    const res = s.run('curl /utilisateurs/1');
    expect(res.solved).toBe(true);
    expect(res.lines.map((l) => l.text).join()).toContain('"id": 1');
  });

  it('signale une ressource inconnue', () => {
    expect(startSession(idorEngine).text('curl /admin')).toContain('Ressource inconnue');
  });
});
