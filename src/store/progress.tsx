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

const union = (a: string[], b: string[]): string[] => [...new Set([...a, ...b])];

export function ProgressProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<ProgressData>(EMPTY);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<ProgressData>;
          // Fusion : ne pas écraser ce qui aurait été marqué avant la fin du chargement.
          setData((prev) => ({
            coursesRead: union(Array.isArray(parsed.coursesRead) ? parsed.coursesRead : [], prev.coursesRead),
            exercisesSolved: union(Array.isArray(parsed.exercisesSolved) ? parsed.exercisesSolved : [], prev.exercisesSolved),
          }));
        }
      })
      .catch(() => undefined)
      .finally(() => setReady(true));
  }, []);

  // Persiste chaque changement une fois le chargement initial terminé
  // (évite d'écraser la sauvegarde avec l'état vide de départ).
  useEffect(() => {
    if (!ready) return;
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(data)).catch(() => undefined);
  }, [data, ready]);

  // Mises à jour fonctionnelles : plusieurs appels successifs ne s'écrasent pas.
  const markCourseRead = useCallback((courseId: string) => {
    setData((prev) =>
      prev.coursesRead.includes(courseId) ? prev : { ...prev, coursesRead: [...prev.coursesRead, courseId] },
    );
  }, []);

  const markExerciseSolved = useCallback((exerciseId: string) => {
    setData((prev) =>
      prev.exercisesSolved.includes(exerciseId)
        ? prev
        : { ...prev, exercisesSolved: [...prev.exercisesSolved, exerciseId] },
    );
  }, []);

  const reset = useCallback(() => setData(EMPTY), []);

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
