import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { ProgressProvider, useProgress } from '@/store/progress';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

const KEY = 'bgcyberit.progress.v1';
const wrapper = ({ children }: { children: ReactNode }) => <ProgressProvider>{children}</ProgressProvider>;

async function setup() {
  const hook = await renderHook(() => useProgress(), { wrapper });
  await waitFor(() => expect(hook.result.current.ready).toBe(true));
  return hook;
}

beforeEach(async () => {
  await AsyncStorage.clear();
});

describe('ProgressProvider', () => {
  it('démarre vide', async () => {
    const { result } = await setup();
    expect(result.current.coursesRead).toEqual([]);
    expect(result.current.exercisesSolved).toEqual([]);
  });

  it('recharge la progression sauvegardée (et tolère des champs manquants)', async () => {
    await AsyncStorage.setItem(KEY, JSON.stringify({ coursesRead: ['xss'] }));
    const { result } = await setup();
    expect(result.current.coursesRead).toEqual(['xss']);
    expect(result.current.exercisesSolved).toEqual([]);
  });

  it('reste utilisable si le stockage est corrompu', async () => {
    await AsyncStorage.setItem(KEY, '{pas du json');
    const { result } = await setup();
    expect(result.current.coursesRead).toEqual([]);
  });

  it('marque cours et exercices sans doublon, et persiste', async () => {
    const { result } = await setup();
    await act(async () => result.current.markCourseRead('xss'));
    await act(async () => result.current.markCourseRead('xss'));
    await act(async () => result.current.markExerciseSolved('ex-xss'));
    expect(result.current.coursesRead).toEqual(['xss']);
    expect(result.current.exercisesSolved).toEqual(['ex-xss']);
    expect(JSON.parse((await AsyncStorage.getItem(KEY))!)).toEqual({ coursesRead: ['xss'], exercisesSolved: ['ex-xss'] });
  });

  it('ne perd pas de mise à jour lors d’appels successifs dans le même rendu', async () => {
    const { result } = await setup();
    await act(async () => {
      result.current.markCourseRead('a');
      result.current.markExerciseSolved('ex-a');
    });
    expect(result.current.coursesRead).toEqual(['a']);
    expect(result.current.exercisesSolved).toEqual(['ex-a']);
  });

  it('reset efface tout', async () => {
    const { result } = await setup();
    await act(async () => result.current.markCourseRead('xss'));
    await act(async () => result.current.reset());
    expect(result.current.coursesRead).toEqual([]);
    expect(JSON.parse((await AsyncStorage.getItem(KEY))!)).toEqual({ coursesRead: [], exercisesSolved: [] });
  });

  it('useProgress hors provider lève une erreur explicite', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
    await expect(renderHook(() => useProgress())).rejects.toThrow('ProgressProvider');
  });
});

describe('ProgressProvider — chargement', () => {
  it('ne perd pas un marquage fait avant la fin du chargement', async () => {
    await AsyncStorage.setItem(KEY, JSON.stringify({ coursesRead: ['ancien'], exercisesSolved: [] }));
    let release!: () => void;
    const gate = new Promise<void>((r) => (release = r));
    const original = AsyncStorage.getItem;
    jest.spyOn(AsyncStorage, 'getItem').mockImplementationOnce(async (k: string) => {
      await gate;
      return original(k);
    });
    const hook = await renderHook(() => useProgress(), { wrapper });
    expect(hook.result.current.ready).toBe(false);
    await act(async () => hook.result.current.markCourseRead('nouveau'));
    await act(async () => release());
    await waitFor(() => expect(hook.result.current.ready).toBe(true));
    expect(hook.result.current.coursesRead.sort()).toEqual(['ancien', 'nouveau']);
    await waitFor(async () =>
      expect(JSON.parse((await AsyncStorage.getItem(KEY))!).coursesRead.sort()).toEqual(['ancien', 'nouveau']),
    );
  });
});
