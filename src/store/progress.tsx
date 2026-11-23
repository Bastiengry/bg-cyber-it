import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

export type ProgressData = {
  coursesRead: string[];
  exercisesSolved: string[];
};

const STORAGE_KEY = 'bgcyberit.progress.v1';
const EMPTY: ProgressData = { coursesRead: [], exercisesSolved: [] };

type ProgressContextValue = ProgressData & {
  markCourseRead: (courseId: string) => void;
  markExerciseSolved: (exerciseId: string) => void;
  reset: () => void;
  ready: boolean;
};

const ProgressContext = createContext<ProgressContextValue | null>(null);

export function ProgressProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<ProgressData>(EMPTY);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<ProgressData>;
          setData({
            coursesRead: parsed.coursesRead ?? [],
            exercisesSolved: parsed.exercisesSolved ?? [],
          });
        }
      })
      .catch(() => undefined)
      .finally(() => setReady(true));
  }, []);

  const persist = useCallback((next: ProgressData) => {
    setData(next);
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)).catch(() => undefined);
  }, []);

  const markCourseRead = useCallback(
    (courseId: string) => {
      if (data.coursesRead.includes(courseId)) return;
      persist({ ...data, coursesRead: [...data.coursesRead, courseId] });
    },
    [data, persist],
  );

  const markExerciseSolved = useCallback(
    (exerciseId: string) => {
      if (data.exercisesSolved.includes(exerciseId)) return;
      persist({ ...data, exercisesSolved: [...data.exercisesSolved, exerciseId] });
    },
    [data, persist],
  );

  const reset = useCallback(() => persist(EMPTY), [persist]);

  const value = useMemo<ProgressContextValue>(
    () => ({ ...data, markCourseRead, markExerciseSolved, reset, ready }),
    [data, markCourseRead, markExerciseSolved, reset, ready],
  );

  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>;
}

export function useProgress(): ProgressContextValue {
  const ctx = useContext(ProgressContext);
  if (!ctx) throw new Error('useProgress must be used inside ProgressProvider');
  return ctx;
}
