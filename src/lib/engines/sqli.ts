import { ConsoleLine, EngineState, StepResult, TerminalEngine } from './types';

const HELP: ConsoleLine[] = [
  { text: 'Commandes disponibles :', color: 'muted' },
  { text: "  login <utilisateur> <mot-de-passe>  — page d'authentification", color: 'muted' },
  { text: '  dump <champ utilisateur>          — extraction de données (après connexion)', color: 'muted' },
  { text: '  sql <requête complète>            — inspection de la requête construite', color: 'muted' },
  { text: '  help                              — afficher cette aide', color: 'muted' },
];

function echoLine(input: string): ConsoleLine {
  return { text: `sql> ${input}`, color: 'user' };
}

function buildLoginQuery(user: string, pass: string): string {
  return `SELECT * FROM users WHERE username='${user}' AND password='${pass}'`;
}

function isTautology(query: string): boolean {
  const lower = query.toLowerCase();
  const taut =
    /or\s+'[^']*'\s*=\s*'[^']*'/.test(lower) ||
    /or\s+\d+\s*=\s*\d+/.test(lower) ||
    /or\s+1\s*=\s*1/.test(lower) ||
    /'\s*=\s*'/.test(lower);
  const commented = /(--|#|\/\*)/.test(query);
  return taut && commented;
}

function countUnionColumns(query: string): number {
  const match = /union\s+(?:all\s+)?select\s+(.+?)(?:\s*--|\s*#|\/\*|$)/i.exec(query);
  if (!match) return -1;
  return match[1].split(',').length;
}

const LEAKED_TABLE: ConsoleLine[] = [
  { text: '+-----------+--------------------+----------------------------------+', color: 'muted' },
  { text: '| username  | email              | password_hash                    |', color: 'muted' },
  { text: '+-----------+--------------------+----------------------------------+', color: 'muted' },
  { text: '| c.moreau  | c.moreau@mail.fr   | $2y$10$Kq9pV1bZx2tD8eRf5gH6iO     |', color: 'secret' },
  { text: '| admin     | admin@lexibank.fr  | $2y$10$Xv3nJ7kL2mQ9wS4aB6cD1e     |', color: 'secret' },
  { text: '| l.nguyen  | l.nguyen@mail.fr   | e10adc3949ba59abbe56e057f20f883e  |', color: 'secret' },
  { text: '+-----------+--------------------+----------------------------------+', color: 'muted' },
];

export const sqliEngine: TerminalEngine = {
  banner: [
    { text: '=== LexiBank — portail client ===', color: 'accent' },
    { text: "Serveur interne d'entraînement. Aucune vraie donnée bancaire ici.", color: 'muted' },
    { text: "La page de connexion construit sa requête SQL par concaténation", color: 'text' },
    { text: "directe des champs du formulaire — exactement comme dans les", color: 'text' },
    { text: "incidents TalkTalk (2015) ou Heartland (2008).", color: 'text' },
    { text: "Tapez 'help' pour voir les commandes.", color: 'muted' },
  ],
  goals: [
    { id: 'sqli-bypass', label: "Contourner l'authentification via une tautologie (ex: ' OR '1'='1')" },
    { id: 'sqli-dump', label: 'Extraire la table clients avec un UNION SELECT (3 colonnes)' },
  ],
  placeholder: "login admin ' OR '1'='1' --",
  run(input: string, state: EngineState): StepResult {
    const raw = input.trim();
    const lines: ConsoleLine[] = [echoLine(raw)];
    const goalsDone: string[] = [];
    let solved = false;
    const bypassed = Boolean(state.bypassed);

    if (raw === 'help') {
      return { lines: [...lines, ...HELP] };
    }

    if (raw.startsWith('sql ')) {
      const query = raw.slice(4).trim();
      lines.push({ text: `Requête construite : ${query}`, color: 'muted' });
      if (isTautology(query)) {
        lines.push({ text: '-> Tautologie détectée dans le WHERE : condition toujours vraie.', color: 'ok' });
      } else {
        lines.push({ text: '-> Requête normale, aucune anomalie détectée.', color: 'muted' });
      }
      return { lines };
    }

    if (raw.startsWith('login ') || raw.startsWith('dump ')) {
      if (bypassed && raw.startsWith('login ')) {
        lines.push({ text: 'Déjà connecté. Passez à la commande dump.', color: 'warn' });
        return { lines };
      }

      if (raw.startsWith('login ')) {
        const rest = raw.slice(6).trim();
        const spaceIdx = rest.indexOf(' ');
        const user = spaceIdx === -1 ? rest : rest.slice(0, spaceIdx);
        const pass = spaceIdx === -1 ? '' : rest.slice(spaceIdx + 1);
        const query = buildLoginQuery(user, pass);
        lines.push({ text: `Requête construite : ${query}`, color: 'muted' });

        if (isTautology(query)) {
          state.bypassed = true;
          goalsDone.push('sqli-bypass');
          lines.push({ text: '-> 1 ligne récupérée (condition WHERE toujours vraie).', color: 'ok' });
          lines.push({ text: '-> Session ouverte en tant que : c.moreau (ID 7)', color: 'ok' });
          lines.push({ text: "CONTOURNEMENT RÉUSSI — aucun mot de passe vérifié.", color: 'ok' });
          lines.push({ text: 'Objectif suivant : extraire la table clients (commande dump).', color: 'accent' });
          return { lines, goalsDone, solved };
        }

        if (user.toLowerCase() === 'admin' && pass === 'admin123') {
          lines.push({ text: '-> Connexion refusée : ce compte est bloqué par le SOC.', color: 'error' });
          return { lines };
        }
        lines.push({ text: '-> 0 ligne récupérée. Identifiants invalides.', color: 'error' });
        return { lines };
      }

      if (!bypassed) {
        lines.push({ text: '403 — commande réservée aux sessions authentifiées.', color: 'error' });
        return { lines };
      }

      const field = raw.slice(5).trim().replace(/^'|'$/g, '');
      const query = `SELECT username, email, password FROM customers WHERE username='${field}'`;
      lines.push({ text: `Requête construite : ${query}`, color: 'muted' });

      if (/union\s+(all\s+)?select/i.test(field)) {
        const cols = countUnionColumns(query);
        if (cols === 3) {
          goalsDone.push('sqli-dump');
          solved = true;
          lines.push({ text: '-> 3 lignes retournées :', color: 'ok' });
          lines.push(...LEAKED_TABLE);
          lines.push({ text: 'EXFILTRATION RÉUSSIE — table clients compromise.', color: 'ok' });
          lines.push({ text: 'Débriefing : en production, ces hashes finissent sur un marché', color: 'accent' });
          lines.push({ text: 'de données (cf. fuite Yahoo Voices 2012 : 450 000 comptes).', color: 'accent' });
        } else {
          lines.push({ text: `-> Erreur SQLITE_ERROR: SELECTs have ${cols} columns, expected 3.`, color: 'error' });
          lines.push({ text: '-> Indice : ajustez le nombre de colonnes de votre UNION.', color: 'warn' });
        }
        return { lines, goalsDone, solved };
      }

      if (field === 'c.moreau' || field === 'admin') {
        lines.push({ text: '-> 1 ligne. Rien de nouveau : vous êtes déjà cette session.', color: 'muted' });
      } else {
        lines.push({ text: '-> 0 ligne. Utilisateur inconnu.', color: 'muted' });
      }
      return { lines };
    }

    lines.push({ text: `Commande inconnue : ${raw.split(' ')[0]}. Tapez 'help'.`, color: 'error' });
    return { lines };
  },
};
