import { allCourses, getCourse } from '@/data/courses';
import { exercises, getExercise } from '@/data/exercises';
import { phishingMessages } from '@/data/phishing';

const unique = (xs: string[]) => new Set(xs).size === xs.length;

describe('cours', () => {
  it('ont des identifiants uniques', () => {
    expect(unique(allCourses.map((c) => c.id))).toBe(true);
  });

  it('sont retrouvables par getCourse', () => {
    allCourses.forEach((c) => expect(getCourse(c.id)).toBe(c));
    expect(getCourse('inexistant')).toBeUndefined();
  });

  describe.each(allCourses.map((c) => [c.id, c] as const))('%s', (_id, course) => {
    it('a un contenu complet', () => {
      expect(course.title.trim()).not.toBe('');
      expect(course.sections.length).toBeGreaterThan(0);
      expect(course.defenses.length).toBeGreaterThan(0);
      expect(course.realCase.facts.length).toBeGreaterThan(0);
    });

    it('a un quiz cohérent (réponse dans les options, options distinctes)', () => {
      expect(course.quiz.length).toBeGreaterThan(0);
      course.quiz.forEach((q) => {
        expect(q.options.length).toBeGreaterThanOrEqual(2);
        expect(Number.isInteger(q.answer)).toBe(true);
        expect(q.answer).toBeGreaterThanOrEqual(0);
        expect(q.answer).toBeLessThan(q.options.length);
        expect(unique(q.options)).toBe(true);
      });
    });

    it('pointe vers un exercice existant et réciproque', () => {
      if (!course.exerciseId) return;
      const ex = getExercise(course.exerciseId);
      expect(ex).toBeDefined();
      expect(ex!.courseId).toBe(course.id);
    });
  });
});

describe('exercices', () => {
  it('ont des identifiants uniques', () => {
    expect(unique(exercises.map((e) => e.id))).toBe(true);
  });

  describe.each(exercises.map((e) => [e.id, e] as const))('%s', (_id, ex) => {
    it('référence un cours existant', () => {
      expect(getCourse(ex.courseId)).toBeDefined();
    });

    it('a un moteur cohérent avec son type', () => {
      if (ex.kind === 'terminal') {
        expect(ex.engine).toBeDefined();
        expect(ex.engine!.goals.length).toBeGreaterThan(0);
        expect(unique(ex.engine!.goals.map((g) => g.id))).toBe(true);
        expect(ex.engine!.banner.length).toBeGreaterThan(0);
      } else {
        expect(ex.engine).toBeUndefined();
      }
    });

    it('ne déclare que des objectifs connus et ne plante sur aucune entrée', () => {
      if (!ex.engine) return;
      const known = new Set(ex.engine.goals.map((g) => g.id));
      const state = {};
      ['', 'help', '   ', 'xyz', ex.engine.placeholder, "'; DROP TABLE x; --", '$(rm -rf /)', '../'.repeat(20)].forEach(
        (input) => {
          const res = ex.engine!.run(input, state);
          expect(res.lines.length).toBeGreaterThan(0);
          res.goalsDone?.forEach((g) => expect(known.has(g)).toBe(true));
        },
      );
    });
  });

  it('getExercise renvoie undefined pour un id inconnu', () => {
    expect(getExercise('nope')).toBeUndefined();
  });
});

describe('messages de phishing', () => {
  it('ont des identifiants uniques et des indices', () => {
    expect(unique(phishingMessages.map((m) => m.id))).toBe(true);
    phishingMessages.forEach((m) => {
      expect(m.body.length).toBeGreaterThan(0);
      expect(m.clues.length).toBeGreaterThan(0);
    });
  });

  it('mélangent phishing et messages légitimes', () => {
    expect(phishingMessages.some((m) => m.isPhishing)).toBe(true);
    expect(phishingMessages.some((m) => !m.isPhishing)).toBe(true);
  });

  it('correspondent au nombre annoncé dans l’exercice', () => {
    const brief = getExercise('ex-phishing')!.title;
    const announced = Number(/(\d+) messages/.exec(brief)?.[1]);
    expect(phishingMessages).toHaveLength(announced);
  });
});
