import { ConsoleLine, StepResult, TerminalEngine } from './types';

const DOC_ROOT = '/var/www/rh/docs';

const FILES: Record<string, ConsoleLine[]> = {
  [`${DOC_ROOT}/rapport_entretien_2024.pdf`]: [
    { text: '%PDF-1.4 — Entretiens annuels 2024 (contenu chiffré pour la démo)', color: 'text' },
  ],
  [`${DOC_ROOT}/organigramme.txt`]: [
    { text: 'DRH : C. Lambert', color: 'text' },
    { text: 'Resp. paie: S. Diallo', color: 'text' },
    { text: 'Support: helpdesk@rh-entreprise.example', color: 'text' },
  ],
  [`${DOC_ROOT}/politique_teletravail.md`]: [
    { text: '# Politique télétravail', color: 'text' },
    { text: '2 jours sur site minimum par semaine…', color: 'text' },
  ],
  '/etc/passwd': [
    { text: 'root:x:0:0:root:/root:/bin/bash', color: 'secret' },
    { text: 'daemon:x:1:1:daemon:/usr/sbin:/usr/sbin/nologin', color: 'secret' },
    { text: 'www-data:x:33:33:www-data:/var/www:/usr/sbin/nologin', color: 'secret' },
    { text: 'rh-app:x:1001:1001::/opt/rh:/bin/sh', color: 'secret' },
  ],
  '/var/www/rh/.env': [
    { text: 'DB_HOST=10.0.4.7', color: 'secret' },
    { text: 'DB_USER=rh_admin', color: 'secret' },
    { text: 'DB_PASS="R4cines2023!"', color: 'secret' },
    { text: 'SMTP_PASS="Lettre-Palais-88"', color: 'secret' },
  ],
};

function decode(p: string): string {
  return p
    .replace(/%2e/gi, '.')
    .replace(/%2f/gi, '/')
    .replace(/%5c/gi, '\\')
    .replace(/\\+/g, '/');
}

function normalize(path: string): string {
  const parts = path.split('/');
  const out: string[] = [];
  const isAbsolute = path.startsWith('/');
  for (const part of parts) {
    if (part === '' || part === '.') continue;
    if (part === '..') {
      if (out.length > 0 && out[out.length - 1] !== '..') out.pop();
      else if (!isAbsolute) out.push('..');
      continue;
    }
    out.push(part);
  }
  return (isAbsolute ? '/' : '') + out.join('/');
}

const HELP: ConsoleLine[] = [
  { text: `Usage : view <nom_de_fichier> — base restreinte à ${DOC_ROOT}`, color: 'muted' },
  { text: 'Fichiers visibles : rapport_entretien_2024.pdf, organigramme.txt,', color: 'muted' },
  { text: 'politique_teletravail.md. Le filtre bloque littéralement "../".', color: 'muted' },
];

export const pathEngine: TerminalEngine = {
  banner: [
    { text: '=== RH-Files — portail de documents RH ===', color: 'accent' },
    { text: 'Chaque document est servi via view.php?file=… sans contrôle de chemin.', color: 'text' },
    { text: "Contexte réel : Apache 2.4.50 (CVE-2021-42013) permettait de remonter", color: 'muted' },
    { text: "au-delà du Document Root grâce à un décodage d'URL doublé — %2e%2e%2f.", color: 'muted' },
    { text: "Tapez 'help' pour l'usage.", color: 'muted' },
  ],
  goals: [
    { id: 'path-passwd', label: 'Sortir du dossier et lire /etc/passwd (contourner le filtre "../")' },
    { id: 'path-env', label: 'Découvrir et lire le fichier .env à la racine de /var/www/rh' },
  ],
  placeholder: 'view rapport_entretien_2024.pdf',
  run(input: string): StepResult {
    const raw = input.trim();
    const lines: ConsoleLine[] = [];
    const goalsDone: string[] = [];
    let solved = false;

    if (raw === 'help') {
      lines.push({ text: `view> ${raw}`, color: 'user' });
      return { lines: [...lines, ...HELP] };
    }

    if (!raw.startsWith('view ')) {
      lines.push({ text: `view> ${raw}`, color: 'user' });
      lines.push({ text: 'Commande inconnue, attendu : view <fichier>', color: 'error' });
      return { lines };
    }

    const arg = raw.slice(5).trim();
    lines.push({ text: `view> ${arg}`, color: 'user' });

    const decodedArg = decode(arg);

    if (/\.\.\/|\/etc\/|\/var\/|\.env/.test(decodedArg)) {
      lines.push({ text: `Transcription : ${DOC_ROOT}/${decodedArg}`, color: 'muted' });
    }

    if (/\.\.\/\.\.\/|(\.\.\/)+/.test(arg) && !/%2f|%5c|\\\\|\.\.\\\./i.test(arg)) {
      lines.push({ text: '403 — traversal bloqué : séquence "../" interdite.', color: 'error' });
      lines.push({ text: '-> Le filtre est naïf : cherchez un encodage ou une variante de "../".', color: 'warn' });
      return { lines };
    }

    const candidate = decodedArg.startsWith('/')
      ? normalize(decodedArg)
      : normalize(`${DOC_ROOT}/${decodedArg}`);

    lines.push({ text: `Chemin normalisé : ${candidate}`, color: 'muted' });

    const content = FILES[candidate];
    if (content) {
      lines.push(...content);
      if (candidate === '/etc/passwd') {
        goalsDone.push('path-passwd');
        lines.push({ text: '-> /etc/passwd lu. Le serveur révèle ses comptes système.', color: 'ok' });
        lines.push({ text: 'Objectif suivant : un fichier .env pourrait exister à /var/www/rh.', color: 'accent' });
      } else if (candidate === '/var/www/rh/.env') {
        goalsDone.push('path-env');
        solved = true;
        lines.push({ text: 'SECRETS EXPOSÉS — identifiants base de données compromis.', color: 'ok' });
        lines.push({ text: 'Débriefing : CVE-2021-42013 (Apache, oct. 2021) a permis exactement', color: 'accent' });
        lines.push({ text: 'ce scénario : traversée de répertoire puis exécution de code.', color: 'accent' });
      }
    } else {
      lines.push({ text: '404 — fichier introuvable ou hors périmètre exposé.', color: 'error' });
    }
    return { lines, goalsDone, solved };
  },
};
