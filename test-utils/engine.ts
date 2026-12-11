import type { EngineState, StepResult, TerminalEngine } from '@/lib/engines/types';

export type Session = {
  state: EngineState;
  goals: Set<string>;
  solved: boolean;
  /** Exécute une commande et renvoie le résultat brut, en cumulant objectifs et résolution. */
  run(input: string): StepResult;
  /** Texte concaténé des lignes de la dernière commande. */
  text(input: string): string;
};

export function startSession(engine: TerminalEngine): Session {
  const session: Session = {
    state: {},
    goals: new Set(),
    solved: false,
    run(input) {
      const res = engine.run(input, session.state);
      res.goalsDone?.forEach((g) => session.goals.add(g));
      if (res.solved) session.solved = true;
      return res;
    },
    text(input) {
      return session.run(input).lines.map((l) => l.text).join('\n');
    },
  };
  return session;
}

export function playAll(engine: TerminalEngine, commands: string[]): Session {
  const s = startSession(engine);
  commands.forEach((c) => s.run(c));
  return s;
}

export function allGoalIds(engine: TerminalEngine): string[] {
  return engine.goals.map((g) => g.id);
}
