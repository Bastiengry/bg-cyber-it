import { b64ToString, jwtEngine } from '@/lib/engines/jwt';
import { startSession } from '../../test-utils/engine';

const b64url = (s: string) => Buffer.from(s).toString('base64').replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');

describe('b64ToString', () => {
  it.each(['a', 'ab', 'abc', 'abcd', '{"alg":"HS256","typ":"JWT"}', '{"role":"admin"}'])(
    'décode %s sans octet parasite (avec ou sans padding)',
    (s) => {
      expect(b64ToString(b64url(s))).toBe(s);
      expect(b64ToString(Buffer.from(s).toString('base64'))).toBe(s);
    },
  );
});

describe('jwtEngine', () => {
  it('décode le jeton par défaut', () => {
    const s = startSession(jwtEngine);
    const out = s.text('decode');
    expect(out).toContain('header  : {"alg":"HS256","typ":"JWT"}');
    expect(out).toContain('"role":"utilisateur"');
    expect(s.goals.has('jwt-decode')).toBe(true);
  });

  it('décode le jeton fourni par l’utilisateur', () => {
    const token = `${b64url('{"alg":"none"}')}.${b64url('{"sub":"bob","role":"stagiaire"}')}.`;
    const out = startSession(jwtEngine).text(`decode ${token}`);
    expect(out).toContain('payload : {"sub":"bob","role":"stagiaire"}');
  });

  it('rejette un jeton mal formé', () => {
    expect(startSession(jwtEngine).text('decode abc.def')).toContain('mal formé');
  });

  it('exige --role admin pour forger', () => {
    expect(startSession(jwtEngine).text('forge --alg none')).toContain('--role admin');
  });

  it('échoue avec HS256 (signature vérifiée)', () => {
    const res = startSession(jwtEngine).run('forge --alg hs256 --role admin');
    expect(res.solved).toBeFalsy();
    expect(res.lines.map((l) => l.text).join()).toContain('401');
  });

  it('forge un jeton alg none valide qui porte le rôle admin', () => {
    const s = startSession(jwtEngine);
    const res = s.run('forge --alg none --role admin');
    expect(res.solved).toBe(true);
    const forged = res.lines[1].text.split(': ')[1];
    const [h, p, sig] = forged.split('.');
    expect(JSON.parse(b64ToString(h)).alg).toBe('none');
    expect(JSON.parse(b64ToString(p)).role).toBe('admin');
    expect(sig).toBe('');
  });

  it('a un bandeau sans mot dupliqué', () => {
    const text = jwtEngine.banner.map((l) => l.text).join(' ');
    expect(text).not.toMatch(/\b(\w+) \1\b/);
  });

  it('signale un outil inconnu', () => {
    expect(startSession(jwtEngine).text('hashcat x')).toContain('Outil inconnu : hashcat');
  });
});
