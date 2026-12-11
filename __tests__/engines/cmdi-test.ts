import { cmdiEngine } from '@/lib/engines/cmdi';
import { startSession } from '../../test-utils/engine';

describe('cmdiEngine', () => {
  it('affiche l’aide sur entrée vide ou help', () => {
    expect(startSession(cmdiEngine).text('')).toContain('Usage');
    expect(startSession(cmdiEngine).text('help')).toContain('Usage');
  });

  it('exécute un ping légitime sans injection', () => {
    const s = startSession(cmdiEngine);
    expect(s.text('ping 8.8.8.8')).toContain('aucune injection');
    expect(s.goals.size).toBe(0);
  });

  it('rejette les commandes autres que ping', () => {
    expect(startSession(cmdiEngine).text('ls')).toContain('Commande inconnue');
  });

  it.each([
    ['ping 8.8.8.8; whoami', ';'],
    ['ping 8.8.8.8 && whoami', '&&'],
    ['ping 8.8.8.8 || whoami', '||'],
    ['ping 8.8.8.8 | whoami', '|'],
    ['ping 8.8.8.8 & whoami', '&'],
    ['ping 8.8.8.8 `whoami`', '`'],
    ['ping 8.8.8.8 $(whoami)', '$('],
  ])('injecte via %s et exécute réellement la 2e commande', (cmd, sep) => {
    const s = startSession(cmdiEngine);
    const out = s.text(cmd);
    expect(out).toContain(`"${sep}" a séparé`);
    expect(out).toContain('www-data');
    expect(out).not.toContain('command not found');
    expect(s.goals).toEqual(new Set(['cmdi-inject', 'cmdi-whoami']));
  });

  it.each(['ping 1.1.1.1; cat flag.txt', 'ping 1.1.1.1 && head flag.txt', 'ping 1.1.1.1 $(cat flag.txt)'])(
    'lit le flag avec %s',
    (cmd) => {
      const s = startSession(cmdiEngine);
      const res = s.run(cmd);
      expect(res.solved).toBe(true);
      expect(res.lines.some((l) => l.color === 'secret' && l.text.startsWith('BG{'))).toBe(true);
    },
  );

  it('simule ls, id, pwd et les erreurs de cat', () => {
    const s = startSession(cmdiEngine);
    expect(s.text('ping x; ls')).toContain('flag.txt');
    expect(s.text('ping x; id')).toContain('uid=33');
    expect(s.text('ping x; pwd')).toContain('/home/pingbox');
    expect(s.text('ping x; cat monitor.cfg')).toContain('ping_target');
    expect(s.text('ping x; cat nope')).toContain('Aucun fichier');
    expect(s.text('ping x; cat')).toContain('opérande manquant');
    expect(s.text('ping x; rm -rf /')).toContain('permission refusée');
    expect(s.text('ping x; nc -e')).toContain('nc: command not found');
  });
});
