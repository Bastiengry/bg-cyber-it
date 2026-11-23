export type ConsoleColor =
  | 'text'
  | 'user'
  | 'ok'
  | 'error'
  | 'warn'
  | 'muted'
  | 'accent'
  | 'secret';

export type ConsoleLine = {
  text: string;
  color?: ConsoleColor;
};

export type Goal = { id: string; label: string };

export type EngineState = Record<string, unknown>;

export type StepResult = {
  lines: ConsoleLine[];
  goalsDone?: string[];
  solved?: boolean;
};

export type TerminalEngine = {
  banner: ConsoleLine[];
  goals: Goal[];
  placeholder: string;
  run(input: string, state: EngineState): StepResult;
};
