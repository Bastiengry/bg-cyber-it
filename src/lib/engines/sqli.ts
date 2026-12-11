import { ConsoleLine, EngineState, StepResult, TerminalEngine } from './types';

type Dialect = 'mysql' | 'postgres' | 'oracle' | 'mssql' | 'sqlite';

const DIALECT_LABELS: Record<Dialect, string> = {
  mysql: 'MySQL 8',
  postgres: 'PostgreSQL 16',
  oracle: 'Oracle 19c',
  mssql: 'SQL Server 2022',
  sqlite: 'SQLite 3',
};

type DialectTraits = {
  catalog: string;
  enumExample: string;
  versionExpr: string;
  concat: string;
  comments: string;
  noCommentError: string;
  unknownTable: string;
  orderByError: (pos: number) => string;
};

const TRAITS: Record<Dialect, DialectTraits> = {
  mysql: {
    catalog: 'information_schema.tables',
    enumExample:
      "dump x' union select null, table_name, null from information_schema.tables where table_schema=database() -- ",
    versionExpr: 'SELECT version()',
    concat: "CONCAT('a','b')",
    comments: "--   (doit être suivi d'un espace)   #   /* */",
    noCommentError:
      "You have an error in your SQL syntax… check the manual for the right syntax near the rest of the query",
    unknownTable: "Table 'lexibank.X' doesn't exist",
    orderByError: (pos) => `Unknown column '${pos}' in 'order clause'`,
  },
  postgres: {
    catalog: 'information_schema.tables',
    enumExample:
      "dump x' union select null, table_name, null from information_schema.tables where table_schema='public' -- ",
    versionExpr: 'SELECT version()',
    concat: "'a' || 'b'",
    comments: '--   /* */',
    noCommentError: `ERROR: syntax error at or near "'"`,
    unknownTable: `ERROR: relation "X" does not exist`,
    orderByError: (pos) => `ERROR: ORDER BY position ${pos} is not in select list`,
  },
  oracle: {
    catalog: 'all_tables',
    enumExample:
      "dump x' union select null, table_name, null from all_tables where rownum <= 5 -- ",
    versionExpr: 'SELECT banner FROM v$version',
    concat: "'a' || 'b'",
    comments: '--   /* */   (pas de # ; SELECT sans table exige FROM dual)',
    noCommentError: `ORA-00933: SQL command not properly ended`,
    unknownTable: `ORA-00942: table or view does not exist`,
    orderByError: () => `ORA-01785: ORDER BY item must be the number of a SELECT-list expression`,
  },
  mssql: {
    catalog: 'sys.tables',
    enumExample:
      "dump x' union select null, name, null from sys.tables -- ",
    versionExpr: 'SELECT @@version',
    concat: "'a' + 'b'",
    comments: '--   /* */',
    noCommentError: `Incorrect syntax near '''.`,
    unknownTable: `Invalid object name 'X'.`,
    orderByError: (pos) => `The ORDER BY position ${pos} is invalid.`,
  },
  sqlite: {
    catalog: 'sqlite_master',
    enumExample:
      "dump x' union select null, name, null from sqlite_master where type='table' -- ",
    versionExpr: 'SELECT sqlite_version()',
    concat: "'a' || 'b'",
    comments: '--   /* */',
    noCommentError: `near \"'\": syntax error`,
    unknownTable: `no such table: X`,
    orderByError: (pos) => `1st ORDER BY term out of range - should be between 1 and 3 (got ${pos})`,
  },
};

const HELP = (db: Dialect): ConsoleLine[] => {
  const t = TRAITS[db];
  return [
    { text: 'Commandes disponibles :', color: 'muted' },
    { text: "  login <utilisateur> <mot-de-passe>   — page d'authentification", color: 'muted' },
    { text: '  dump <injection>                     — champ username injecté brut dans le WHERE', color: 'muted' },
    { text: '  db <mysql|postgres|oracle|mssql|sqlite> — changer le SGBD cible', color: 'muted' },
    { text: `SGBD actuel : ${DIALECT_LABELS[db]}. Concaténation : ${t.concat}`, color: 'muted' },
    { text: `Commentaires : ${t.comments}`, color: 'muted' },
    { text: `Catalogue : ${t.catalog}`, color: 'muted' },
    { text: `Sonde colonnes : dump x' order by 4 --   |   dump x' union select null, null, null -- `, color: 'muted' },
    { text: `Extraction : dump x' union select username, email, password from customers -- `, color: 'muted' },
  ];
};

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

function orderByLevel(query: string): number {
  const m = /order\s+by\s+(\d+)/i.exec(query);
  return m ? parseInt(m[1], 10) : -1;
}

function breaksOutOfString(field: string, keywordIndex: number): boolean {
  const before = field.slice(0, keywordIndex);
  const quotes = (before.match(/'/g) ?? []).length;
  return quotes > 0 && quotes % 2 === 1;
}

type UnionInfo = { exprs: string[]; hasComment: boolean; fromTable: string | null };

function parseUnion(query: string): UnionInfo | null {
  const m = /union\s+(?:all\s+)?select\s+(.+)/i.exec(query);
  if (!m) return null;
  let tail = m[1];
  let hasComment = false;
  const cut = /(--|#|\/\*)/.exec(tail);
  if (cut) {
    hasComment = true;
    tail = tail.slice(0, cut.index);
  }
  const fromM = /\s+from\s+(.+)$/i.exec(tail);
  let fromTable: string | null = null;
  let selectPart = tail;
  if (fromM) {
    fromTable = fromM[1].trim();
    selectPart = tail.slice(0, fromM.index);
  }
  const exprs = selectPart
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  return { exprs, hasComment, fromTable };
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
    { text: 'La page de connexion construit sa requête SQL par concaténation', color: 'text' },
    { text: 'directe des champs du formulaire — comme dans les incidents', color: 'text' },
    { text: 'TalkTalk (2015) ou Heartland (2008).', color: 'text' },
    { text: 'SGBD cible : MySQL 8 — chaîne réaliste : login → ORDER BY → catalogue → extraction.', color: 'muted' },
    { text: 'Tapez help — changez de SGBD avec : db oracle | db postgres | db mssql | db sqlite', color: 'muted' },
  ],
  goals: [
    { id: 'sqli-bypass', label: "Contourner l'authentification via une tautologie (ex: ' OR '1'='1')" },
    { id: 'sqli-probe', label: 'Trouver le nombre de colonnes (ORDER BY n, ou UNION SELECT null,null,null)' },
    { id: 'sqli-enum', label: ' Énumérer les tables via le catalogue du SGBD (information_schema, sqlite_master…)' },
    { id: 'sqli-dump', label: 'Extraire customers : UNION SELECT username, email, password FROM customers' },
  ],
  placeholder: "login admin ' OR '1'='1' --",
  run(input: string, state: EngineState): StepResult {
    const raw = input.trim();
    const lines: ConsoleLine[] = [echoLine(raw)];
    const goalsDone: string[] = [];
    let solved = false;
    const bypassed = Boolean(state.bypassed);
    const db = (state.db as Dialect) || 'mysql';
    const t = TRAITS[db];

    if (raw === 'help') {
      return { lines: [...lines, ...HELP(db)] };
    }

    if (/^db\s+/.test(raw)) {
      const choice = raw.slice(3).trim().toLowerCase();
      if (choice in TRAITS) {
        state.db = choice as Dialect;
        lines.push({ text: `SGBD cible réglé sur ${DIALECT_LABELS[choice as Dialect]}.`, color: 'ok' });
        lines.push({ text: `Commentaires : ${TRAITS[choice as Dialect].comments}`, color: 'muted' });
      } else {
        lines.push({ text: 'SGBD inconnu. Choix : mysql, postgres, oracle, mssql, sqlite', color: 'error' });
      }
      return { lines };
    }

    if (raw.startsWith('sql ')) {
      const query = raw.slice(4).trim();
      lines.push({ text: `Requête construite : ${query}`, color: 'muted' });
      lines.push(
        isTautology(query)
          ? { text: '-> Tautologie détectée dans le WHERE : condition toujours vraie.', color: 'ok' }
          : { text: '-> Requête normale, aucune anomalie détectée.', color: 'muted' },
      );
      return { lines };
    }

    if (raw.startsWith('login ') || raw.startsWith('dump ')) {
      if (bypassed && raw.startsWith('login ')) {
        lines.push({ text: 'Déjà connecté. Utilisez dump pour l’extraction.', color: 'warn' });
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
          lines.push({ text: 'CONTOURNEMENT RÉUSSI — aucun mot de passe vérifié.', color: 'ok' });
          lines.push({ text: "Objectif suivant : compter les colonnes — dump x' order by 4 --", color: 'accent' });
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
      const lower = query.toLowerCase();
      lines.push({ text: `Requête construite : ${query}`, color: 'muted' });

      const orderBy = orderByLevel(query);
      if (orderBy >= 0) {
        const kwIdx = field.toLowerCase().indexOf('order by');
        if (!breaksOutOfString(field, kwIdx)) {
          lines.push({ text: "-> 0 ligne. (Votre ORDER BY est resté à l'intérieur de la chaîne : il faut fermer la quote d'abord.)", color: 'muted' });
          return { lines };
        }
        if (orderBy >= 1 && orderBy <= 3) {
          lines.push({ text: `-> 0 ligne, aucune erreur : ORDER BY ${orderBy} accepté. Montez jusqu'à l'erreur pour trouver la borne.`, color: 'ok' });
        } else {
          lines.push({ text: `-> Erreur ${DIALECT_LABELS[db]} : ${t.orderByError(orderBy)}`, color: 'error' });
          lines.push({ text: '-> Conclusion : la requête SELECT a 3 colonnes.', color: 'warn' });
          lines.push({ text: '-> Sonde douce : dump x\' union select null, null, null -- ', color: 'accent' });
          goalsDone.push('sqli-probe');
        }
        return { lines, goalsDone, solved };
      }

      const union = parseUnion(query);
      if (union) {
        const kwIdx = field.toLowerCase().indexOf('union');
        if (!breaksOutOfString(field, kwIdx)) {
          lines.push({ text: "-> 0 ligne. (Votre UNION est resté à l'intérieur de la chaîne : fermez la quote avec ' d'abord.)", color: 'muted' });
          return { lines };
        }
        const { exprs, hasComment } = union;

        if (!hasComment) {
          lines.push({ text: `-> Erreur ${DIALECT_LABELS[db]} : ${t.noCommentError}`, color: 'error' });
          lines.push({ text: '-> Indice : terminez par -- (ou MySQL accepte aussi #) pour jeter le reste.', color: 'warn' });
          return { lines, goalsDone, solved };
        }

        if (exprs.length !== 3) {
          lines.push({ text: `-> Erreur : les SELECT de part et d'autre du UNION doivent avoir le même nombre de colonnes (3 attendues, ${exprs.length} fournies).`, color: 'error' });
          lines.push({ text: '-> Utilisez ORDER BY n (ou des null) pour compter : dump x\' order by 4 --', color: 'warn' });
          return { lines, goalsDone, solved };
        }

        const flat = exprs.map((e) => e.toLowerCase()).join('|');
        const fromBase = union.fromTable
          ? union.fromTable.split(/\s+where\s+/i)[0].trim().replace(/;+$/, '').toLowerCase()
          : null;
        const wantsDump = flat === 'username|email|password' && fromBase === 'customers';

        const enumMatch =
          (db === 'mysql' && fromBase === 'information_schema.tables') ||
          (db === 'postgres' && fromBase === 'information_schema.tables') ||
          (db === 'oracle' && (fromBase === 'all_tables' || fromBase === 'user_tables')) ||
          (db === 'mssql' && (fromBase === 'sys.tables' || fromBase === 'information_schema.tables')) ||
          (db === 'sqlite' && (fromBase === 'sqlite_master' || fromBase === 'sqlite_schema'));

        if (wantsDump) {
          goalsDone.push('sqli-probe', 'sqli-enum', 'sqli-dump');
          solved = true;
          lines.push({ text: '-> 3 lignes retournées :', color: 'ok' });
          lines.push(...LEAKED_TABLE);
          lines.push({ text: 'EXFILTRATION RÉUSSIE — table customers compromise.', color: 'ok' });
          lines.push({ text: 'Débriefing : en production, ces hashes finissent sur un marché', color: 'accent' });
          lines.push({ text: 'de données (cf. fuite Yahoo Voices 2012 : 450 000 comptes).', color: 'accent' });
          return { lines, goalsDone, solved };
        }

        if (enumMatch) {
          const nullProbe = exprs.every((e) => e.toLowerCase() === 'null');
          if (nullProbe && !/where|name|table_name/.test(lower)) {
            lines.push({ text: '-> 1 ligne récupérée : le catalogue est vide car vous n\'avez ciblé aucune colonne utile.', color: 'muted' });
          }
          goalsDone.push('sqli-enum', 'sqli-probe');
          lines.push({ text: `-> Extrait de ${t.catalog} :`, color: 'ok' });
          lines.push({ text: '| (null) | customers | (null) |', color: 'secret' });
          lines.push({ text: '| (null) | users     | (null) |', color: 'secret' });
          lines.push({ text: '| (null) | sessions  | (null) |', color: 'secret' });
          lines.push({ text: 'ÉNUMÉRATION RÉUSSIE — table customers identifiée.', color: 'ok' });
          lines.push({ text: "Objectif final : dump x' union select username, email, password from customers --", color: 'accent' });
          return { lines, goalsDone, solved };
        }

        const flatNull = exprs.every((e) => e.toLowerCase() === 'null');
        if (db === 'oracle' && union.fromTable === null) {
          lines.push({ text: '-> Erreur Oracle 19c : ORA-00923 FROM keyword not found — un SELECT sans table exige FROM dual.', color: 'error' });
          lines.push({ text: "-> Sous Oracle : dump x' union select null, null, null from dual -- ", color: 'warn' });
          return { lines, goalsDone, solved };
        }
        if (flatNull && union.fromTable === null) {
          goalsDone.push('sqli-probe');
          lines.push({ text: '-> 2 lignes retournées :', color: 'ok' });
          lines.push({ text: '| admin  | admin@lexibank.fr | (hash bcrypt demandé) |', color: 'text' });
          lines.push({ text: '| NULL   | NULL              | NULL                  |', color: 'muted' });
          lines.push({ text: '-> La ligne NULL vient de votre UNION : nombre de colonnes correct (3).', color: 'ok' });
          lines.push({ text: `-> Passez à l'énumération : ${t.enumExample}`, color: 'accent' });
          return { lines, goalsDone, solved };
        }

        if (flatNull) {
          lines.push({ text: '-> 1 ligne (votre ligne NULL). La sonde passe : 3 colonnes confirmées.', color: 'ok' });
          lines.push({ text: `-> Énumérez le catalogue : ${t.enumExample}`, color: 'accent' });
          goalsDone.push('sqli-probe');
          return { lines, goalsDone, solved };
        }

        if (union.fromTable !== null) {
          const tableGuess = union.fromTable.split(/\s+/)[0] ?? 'X';
          lines.push({ text: `-> Erreur ${DIALECT_LABELS[db]} : ${t.unknownTable.replace('X', tableGuess)}`, color: 'error' });
          lines.push({ text: `-> Énumérez d'abord le catalogue : ${t.enumExample}`, color: 'warn' });
        } else {
          lines.push({ text: `-> Erreur : colonnes inconnues dans l'UNION (${flat}).`, color: 'error' });
          lines.push({ text: '-> Utilisez des null : dump x\' union select null, null, null -- ', color: 'warn' });
        }
        return { lines, goalsDone, solved };
      }

      if (field === 'c.moreau' || field === 'admin') {
        lines.push({ text: '-> 1 ligne retournée.', color: 'ok' });
        lines.push({ text: '| c.moreau  | c.moreau@mail.fr | $2y$10$… |', color: 'text' });
        lines.push({ text: '-> 3 colonnes visibles : composez un UNION sur ce modèle.', color: 'accent' });
        return { lines };
      }

      lines.push({ text: '-> 0 ligne. Injection non détectée : pensez à fermer la quote (\' … --).', color: 'muted' });
      return { lines };
    }

    lines.push({ text: 'Commande inconnue. Tapez help.', color: 'warn' });
    return { lines };
  },
};
