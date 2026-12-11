import { sqliEngine } from '@/lib/engines/sqli';
import { exercises } from '@/data/exercises';
import { allGoalIds, playAll, startSession } from '../../test-utils/engine';

const LOGIN = "login admin x' OR '1'='1' -- ";

describe('sqliEngine', () => {
  it('affiche l’aide avec le SGBD courant', () => {
    const s = startSession(sqliEngine);
    expect(s.text('help')).toContain('MySQL 8');
    s.run('db sqlite');
    expect(s.text('help')).toContain('sqlite_master');
  });

  it('refuse un SGBD inconnu', () => {
    const s = startSession(sqliEngine);
    const res = s.run('db db2');
    expect(res.lines.some((l) => l.color === 'error')).toBe(true);
    expect(s.state.db).toBeUndefined();
  });

  describe('login', () => {
    it('rejette des identifiants invalides', () => {
      const s = startSession(sqliEngine);
      expect(s.text('login admin secret')).toContain('0 ligne');
      expect(s.state.bypassed).toBeUndefined();
    });

    it('bloque le compte admin légitime', () => {
      expect(startSession(sqliEngine).text('login admin admin123')).toContain('bloqué');
    });

    it('ne contourne pas sans commentaire final', () => {
      const s = startSession(sqliEngine);
      s.run("login admin x' OR '1'='1");
      expect(s.goals.has('sqli-bypass')).toBe(false);
    });

    it('contourne l’authentification avec une tautologie commentée', () => {
      const s = startSession(sqliEngine);
      s.run(LOGIN);
      expect(s.state.bypassed).toBe(true);
      expect(s.goals).toEqual(new Set(['sqli-bypass']));
      expect(s.text('login a b')).toContain('Déjà connecté');
    });

    it('accepte la tautologie numérique', () => {
      const s = startSession(sqliEngine);
      s.run("login x' OR 1=1 # y");
      expect(s.goals.has('sqli-bypass')).toBe(true);
    });
  });

  it('interdit dump avant authentification', () => {
    expect(startSession(sqliEngine).text("dump x' union select null, null, null -- ")).toContain('403');
  });

  describe('ORDER BY', () => {
    it('reste dans la chaîne si la quote n’est pas fermée', () => {
      const s = playAll(sqliEngine, [LOGIN]);
      expect(s.text('dump x order by 4 --')).toContain("resté à l'intérieur");
      expect(s.goals.has('sqli-probe')).toBe(false);
    });

    it('accepte ORDER BY 1..3 sans erreur', () => {
      const s = playAll(sqliEngine, [LOGIN]);
      expect(s.text("dump x' order by 3 -- ")).toContain('ORDER BY 3 accepté');
      expect(s.goals.has('sqli-probe')).toBe(false);
    });

    it.each([
      ['mysql', "Unknown column '4'"],
      ['postgres', 'ORDER BY position 4'],
      ['oracle', 'ORA-01785'],
      ['mssql', 'ORDER BY position 4 is invalid'],
      ['sqlite', 'got 4'],
    ])('lève l’erreur %s au-delà de 3 colonnes', (db, msg) => {
      const s = playAll(sqliEngine, [`db ${db}`, LOGIN]);
      expect(s.text("dump x' order by 4 -- ")).toContain(msg);
      expect(s.goals.has('sqli-probe')).toBe(true);
    });

    it('suggère une commande ORDER BY qui fonctionne réellement', () => {
      const s = startSession(sqliEngine);
      const hint = s.run(LOGIN).lines.find((l) => l.text.includes('order by'))!.text;
      const cmd = hint.slice(hint.indexOf('dump'));
      expect(s.text(cmd)).toContain('Unknown column');
    });
  });

  describe('UNION', () => {
    it('exige un commentaire pour neutraliser la fin de requête', () => {
      const s = playAll(sqliEngine, [LOGIN]);
      expect(s.text("dump x' union select null, null, null")).toContain('error in your SQL syntax');
    });

    it('signale un mauvais nombre de colonnes', () => {
      const s = playAll(sqliEngine, [LOGIN]);
      expect(s.text("dump x' union select null, null -- ")).toContain('2 fournies');
    });

    it('valide la sonde null sur MySQL', () => {
      const s = playAll(sqliEngine, [LOGIN]);
      expect(s.text("dump x' union select null, null, null -- ")).toContain('nombre de colonnes correct');
      expect(s.goals.has('sqli-probe')).toBe(true);
    });

    it('exige FROM dual sous Oracle', () => {
      const s = playAll(sqliEngine, ['db oracle', LOGIN]);
      expect(s.text("dump x' union select null, null, null -- ")).toContain('ORA-00923');
      expect(s.goals.has('sqli-probe')).toBe(false);
      s.run("dump x' union select null, null, null from dual -- ");
      expect(s.goals.has('sqli-probe')).toBe(true);
    });

    it('rejette une table inconnue avec l’erreur du SGBD', () => {
      const s = playAll(sqliEngine, ['db postgres', LOGIN]);
      expect(s.text("dump x' union select a, b, c from secrets -- ")).toContain('relation "secrets" does not exist');
    });

    it('n’accepte pas le catalogue d’un autre SGBD', () => {
      const s = playAll(sqliEngine, ['db sqlite', LOGIN]);
      s.run("dump x' union select null, table_name, null from information_schema.tables -- ");
      expect(s.goals.has('sqli-enum')).toBe(false);
    });

    it('extrait la table customers', () => {
      const s = playAll(sqliEngine, [LOGIN]);
      const res = s.run("dump x' union select username, email, password from customers -- ");
      expect(res.solved).toBe(true);
      expect(res.lines.some((l) => l.color === 'secret')).toBe(true);
    });
  });

  // Régression : chaque recette de l'aide-mémoire doit mener au bout de l'exercice.
  const sheet = exercises.find((e) => e.id === 'ex-sqli')!.cheatsheet!;
  it.each(sheet.map((g) => [g.sgbd, g.commands] as const))(
    'aide-mémoire %s : atteint tous les objectifs dans l’ordre',
    (_name, commands) => {
      const s = startSession(sqliEngine);
      const progression: string[] = [];
      commands.forEach((c) => {
        s.run(c);
        progression.push(...[...s.goals].filter((g) => !progression.includes(g)));
      });
      expect(progression).toEqual(allGoalIds(sqliEngine));
      expect(s.solved).toBe(true);
    },
  );

  it('signale une commande inconnue', () => {
    expect(startSession(sqliEngine).text('select 1')).toContain('Commande inconnue');
  });
});
