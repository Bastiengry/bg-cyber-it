import { allCourses, getCourse } from '@/data/courses';

describe('cours Cyber Resilience Act', () => {
  const cra = getCourse('cyber-resilience-act')!;
  const text = [
    cra.summary,
    ...cra.sections.flatMap((s) => [s.title, ...s.body]),
    ...cra.quiz.flatMap((q) => [q.question, ...q.options, q.explanation]),
  ].join('\n');

  it('est publié dans la liste des cours, en dernier', () => {
    expect(cra).toBeDefined();
    expect(allCourses[allCourses.length - 1].id).toBe('cyber-resilience-act');
  });

  it('cite la référence et les dates clés du règlement', () => {
    expect(text).toContain('2024/2847');
    expect(text).toContain('10 décembre 2024');
    expect(text).toContain('11 septembre 2026');
    expect(text).toContain('11 décembre 2027');
  });

  it('détaille les délais de signalement', () => {
    expect(text).toMatch(/24 h/);
    expect(text).toMatch(/72 h/);
    expect(text).toMatch(/14 jours/);
  });

  it('aborde SBOM, support de 5 ans et sanctions', () => {
    expect(text).toContain('SBOM');
    expect(text).toMatch(/5 ans/);
    expect(text).toMatch(/15 M€ ou 2,5 %/);
  });

  it('n’est pas rattaché à un exercice de terminal', () => {
    expect(cra.exerciseId).toBeUndefined();
  });
});
