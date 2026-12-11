import { ConsoleLine, StepResult, TerminalEngine } from './types';


const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

export function b64ToString(input: string): string {
  const clean = input.replace(/-/g, '+').replace(/_/g, '/');
  const bytes: number[] = [];
  let buffer = 0;
  let bits = 0;
  for (const ch of clean) {
    const v = B64.indexOf(ch);
    if (v === -1) continue; // ignore le padding '=' et tout caractère hors alphabet
    buffer = (buffer << 6) | v;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      bytes.push((buffer >> bits) & 255);
    }
  }
  return bytes.map((b) => String.fromCharCode(b)).join('');
}

const HELP: ConsoleLine[] = [
  { text: 'Commandes :', color: 'muted' },
  { text: '  decode <token>            — décoder les parties du JWT', color: 'muted' },
  { text: '  forge --alg none --role admin   — forger un nouveau jeton', color: 'muted' },
  { text: '  forge --alg hs256 --role admin  — variante signature obligatoire', color: 'muted' },
  { text: '  help                      — cette aide', color: 'muted' },
];

const TOKEN =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJ1dGlsaXNhdGV1ciIsInJvbGUiOiJ1dGlsaXNhdGV1ciJ9.oLmRzWcE9Hh4A9q56kT1dM9dMlpzG98vYVmZdCqSjHw';

export const jwtEngine: TerminalEngine = {
  banner: [
    { text: '=== intranet-api — jeton de session délivré ===', color: 'accent' },
    { text: `access_token = ${TOKEN}`, color: 'secret' },
    { text: "Contexte réel : en 2015, de nombreuses librairies JWT", color: 'muted' },
    { text: "acceptaient l'algorithme « none » (CVE-2015-9235 côté Auth0) : un", color: 'muted' },
    { text: 'attaquant qui retire la signature devient qui il veut.', color: 'muted' },
    { text: "Tapez 'help' pour les commandes.", color: 'muted' },
  ],
  goals: [
    { id: 'jwt-decode', label: 'Décoder le jeton et repérer le champ "role"' },
    { id: 'jwt-forge', label: 'Forger un jeton admin avec l\'algorithme "none"' },
  ],
  placeholder: 'decode ' + '<token>',
  run(input: string): StepResult {
    const raw = input.trim();
    const lines: ConsoleLine[] = [];
    const goalsDone: string[] = [];
    let solved = false;

    if (!raw || raw === 'help') {
      return { lines: [{ text: `$ ${raw || '…'}`, color: 'user' }, ...HELP] };
    }

    lines.push({ text: `$ ${raw}`, color: 'user' });

    if (raw.startsWith('decode')) {
      const token = raw.split(/\s+/)[1] || TOKEN;
      const parts = token.split('.');
      if (parts.length !== 3) {
        lines.push({ text: 'decode : jeton mal formé (3 segments attendus)', color: 'error' });
        return { lines };
      }
      goalsDone.push('jwt-decode');
      const decode64 = b64ToString;
      lines.push({ text: `header  : ${decode64(parts[0])}`, color: 'text' });
      lines.push({ text: `payload : ${decode64(parts[1])}`, color: 'text' });
      lines.push({ text: `signature : ${parts[2]} (HMAC HS256 — mais qui vérifie ?)`, color: 'muted' });
      lines.push({ text: '-> "role":"utilisateur". Essayez forge --alg none --role admin', color: 'accent' });
      return { lines, goalsDone, solved };
    }

    if (raw.startsWith('forge')) {
      const alg = raw.includes('--alg hs256') ? 'hs256' : raw.includes('--alg none') ? 'none' : 'hs256';
      const role = raw.includes('--role admin') ? 'admin' : null;
      if (!role) {
        lines.push({ text: 'forge : précisez --role admin pour tenter une escalade', color: 'warn' });
        return { lines };
      }
      if (alg === 'none') {
        goalsDone.push('jwt-forge');
        solved = true;
        const header = 'eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0';
        const payload = 'eyJzdWIiOiJ1dGlsaXNhdGV1ciIsInJvbGUiOiJhZG1pbiJ9';
        lines.push({ text: ` forged : ${header}.${payload}.`, color: 'secret' });
        lines.push({ text: "GET /admin => 200 OK : la librairie accepte l'alg « none » sans signature.", color: 'ok' });
        lines.push({ text: 'ESCALADE DE PRIVILÈGE RÉUSSIE — vous êtes "admin" sans clé.', color: 'ok' });
        lines.push({ text: 'Débriefing : CVE-2015-9235. Corrigez : liste blanche d\'algorithmes', color: 'accent' });
        lines.push({ text: 'côté serveur, jamais la valeur du header du jeton lui-même.', color: 'accent' });
        return { lines, goalsDone, solved };
      }
      lines.push({ text: 'GET /admin => 401 : signature HS256 invalide (on n\'a pas la secret key).', color: 'error' });
      lines.push({ text: '-> La signature bloque quand elle est vérifiée : trouvez une variante.', color: 'warn' });
      return { lines };
    }

    lines.push({ text: `Outil inconnu : ${raw.split(' ')[0]}. Tapez 'help'.`, color: 'error' });
    return { lines };
  },
};
