import { ConsoleLine, EngineState, StepResult, TerminalEngine } from './types';

type Account = { user: string; role: string; password: string; hash: string; strong: boolean };

const SHA256: Record<string, string> = {
  '123456': '8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92',
  motdepasse: '967520ae23e8ee14888bae72809031b98398ae4a636773e18fff917d77679334',
  azerty2023: '7703f9226b7a9be40089ae8ee3c2c7a00ce057fe41b0ccb372c9f446d500623e',
  'Panthère!Néon42': 'c9775c7c311810dc8fdd444237edb2e9835a1ebc10179f5c94411cc97ebacf60',
};

const ACCOUNTS: Account[] = [
  { user: 'j.dupont', role: 'commercial', password: '123456', hash: SHA256['123456'], strong: false },
  { user: 'm.martin', role: 'compta', password: 'motdepasse', hash: SHA256.motdepasse, strong: false },
  { user: 's.kay', role: 'dev', password: 'azerty2023', hash: SHA256.azerty2023, strong: false },
  { user: 'admin', role: 'sysadmin', password: 'Panthère!Néon42', hash: SHA256['Panthère!Néon42'], strong: true },
];

const HELP: ConsoleLine[] = [
  { text: 'Commandes :', color: 'muted' },
  { text: '  users            — liste des comptes fuyés', color: 'muted' },
  { text: '  list             — tableau des hashes', color: 'muted' },
  { text: '  crack <essai>    — votre proposition, comparée à tous les hashes connus', color: 'muted' },
  { text: '  rockyou          — top mots de passe fuyés (rappel)', color: 'muted' },
  { text: '  help             — afficher cette aide', color: 'muted' },
];

const ROCKYOU: ConsoleLine[] = [
  { text: 'Top rockyou.txt : 123456 / password / motdepasse / azerty / qwerty', color: 'muted' },
  { text: '+ variantes saisonnières : <mot><année> (azerty2023, bonjour2024…)', color: 'muted' },
];

const TABLE: ConsoleLine[] = [
  { text: 'user        role         sha256(essais précédents…)            ', color: 'muted' },
  ...ACCOUNTS.map((a) => ({ text: `${a.user.padEnd(12)}${a.role.padEnd(13)}${a.hash.slice(0, 32)}…`, color: 'muted' as const })),
];

export const hashEngine: TerminalEngine = {
  banner: [
    { text: '=== crack.py — décodage de fuite interne (exercice simulé) ===', color: 'accent' },
    { text: "Contexte réel : fuite LinkedIn 2012 (6,5 M de hashes SHA-1 non salés)", color: 'muted' },
    { text: 'puis rockyou.txt (14 M de mots de passe) — la base de tout dictionnaire.', color: 'muted' },
    { text: "Vous analysez un export.csv de 4 comptes, hash SHA-256 sans sel.", color: 'muted' },
    { text: "Tapez 'help' pour l'usage.", color: 'muted' },
  ],
  goals: [
    { id: 'hash-first', label: 'Décoder au moins un mot de passe par dictionnaire' },
    { id: 'hash-three', label: 'Cracker les 3 comptes faibles' },
    { id: 'hash-strong', label: 'Confronter le compte admin (essai ≥ 2 fois, il résistera)' },
  ],
  placeholder: 'crack azerty2023',
  run(input: string, state: EngineState): StepResult {
    const raw = input.trim();
    const lines: ConsoleLine[] = [];
    const goalsDone: string[] = [];
    let solved = false;

    const cracked: Record<string, string> = (state.cracked as Record<string, string>) ?? {};
    state.cracked = cracked;
    const adminTries: number = (state.adminTries as number) ?? 0;

    if (raw === 'help') {
      lines.push({ text: `$ ${raw}`, color: 'user' });
      return { lines: [...lines, ...HELP] };
    }
    if (raw === 'users') {
      lines.push({ text: `$ ${raw}`, color: 'user' });
      ACCOUNTS.forEach((a) =>
        lines.push({ text: `${a.user.padEnd(12)} (${a.role})${cracked[a.user] ? `  ✓ = ${a.password}` : ''}`, color: cracked[a.user] ? 'ok' : 'text' }),
      );
      return { lines };
    }
    if (raw === 'list') {
      lines.push({ text: `$ ${raw}`, color: 'user' });
      lines.push(...TABLE);
      return { lines };
    }
    if (raw === 'rockyou') {
      lines.push({ text: `$ ${raw}`, color: 'user' });
      return { lines: [...lines, ...ROCKYOU] };
    }

    if (!raw.startsWith('crack ')) {
      lines.push({ text: `$ ${raw}`, color: 'user' });
      lines.push({ text: "Commande inconnue, attendu : crack <mot de passe candidat>", color: 'error' });
      return { lines };
    }

    const guess = raw.slice(6).trim();
    lines.push({ text: `$ crack ${guess}`, color: 'user' });

    const idx = ACCOUNTS.findIndex((a) => (SHA256[guess] ?? '__') === a.hash);
    if (idx !== -1) {
      const a = ACCOUNTS[idx];
      cracked[a.user] = a.password;
      lines.push({ text: `MATCH  ${a.hash.slice(0, 16)}…  ==  sha256("${guess}")`, color: 'ok' });
      lines.push({ text: `   ${a.user} (${a.role}) : ${a.password}`, color: 'secret' });
      goalsDone.push('hash-first');
      const weakCount = ACCOUNTS.filter((x) => !x.strong && cracked[x.user]).length;
      if (weakCount >= 3) goalsDone.push('hash-three');
      solved = Object.keys(cracked).length >= 3 && adminTries >= 2;
      lines.push({ text: `Comptes crackés : ${Object.keys(cracked).length}/3 faibles`, color: 'muted' });
      if (weakCount >= 3) {
        lines.push({ text: "Tous les comptes faibles tombés. Essayez d'attaquer 'admin'.", color: 'accent' });
      }
      return { lines, goalsDone, solved };
    }

    if (guess.length >= 8) {
      state.adminTries = adminTries + 1;
      if (adminTries + 1 >= 2) {
        goalsDone.push('hash-strong');
        lines.push({ text: `Aucun hash ne correspond à sha256("${guess}").`, color: 'error' });
        lines.push({ text: "Le compte 'admin' utilise une passphrase longue : 16 caractères,", color: 'text' });
        lines.push({ text: 'hors dictionnaire — hors de portée d\'un crack simple (cf. NIST SP 800-63B).', color: 'text' });
        const weakDone = ACCOUNTS.filter((x) => !x.strong && cracked[x.user]).length;
        solved = weakDone >= 3;
        lines.push({ text: solved ? 'MISSION ACCOMPLIE : lesson apprise — la LONGUEUR bat la complexité.' : 'Crackez les 3 comptes faibles pour conclure.', color: solved ? 'ok' : 'warn' });
        return { lines, goalsDone, solved };
      }
    }

    lines.push({ text: `sha256("${guess}") : aucune correspondance dans l'export.`, color: 'error' });
    lines.push({ text: 'Indice : rockyou + variantes <mot><année>.', color: 'muted' });
    return { lines, goalsDone, solved };
  },
};
