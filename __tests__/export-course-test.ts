import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';

import { allCourses, type Course } from '@/data/courses';
import {
  bodyHtml,
  collectionBodyHtml,
  esc,
  exportAllCoursesPdf,
  exportAllCoursesWord,
  exportCoursePdf,
  exportCourseWord,
  slug,
} from '@/lib/export-course';

const mockFiles: { uri: string; written?: string; deleted: boolean; movedTo?: string }[] = [];

jest.mock('expo-file-system', () => {
  class File {
    uri: string;
    exists = false;
    constructor(...parts: (string | { uri: string })[]) {
      this.uri = parts.map((p) => (typeof p === 'string' ? p : p.uri)).join('/');
      mockFiles.push(this as never);
    }
    delete = jest.fn();
    create = jest.fn();
    write = jest.fn(async (s: string) => {
      (this as unknown as { written: string }).written = s;
    });
    move = jest.fn((dest: { uri: string }) => {
      (this as unknown as { movedTo: string }).movedTo = dest.uri;
    });
  }
  return { File, Paths: { cache: { uri: 'file:///cache' } } };
});
jest.mock('expo-print', () => ({ printToFileAsync: jest.fn(async () => ({ uri: 'file:///tmp/print.pdf' })) }));
jest.mock('expo-sharing', () => ({ isAvailableAsync: jest.fn(async () => true), shareAsync: jest.fn(async () => undefined) }));

const course: Course = {
  id: 'test',
  title: 'Éléments & <Tags> "test"',
  emoji: '🧪',
  level: 'Débutant',
  duration: '1 min',
  summary: 'Résumé <b>',
  sections: [
    { title: 'Section 1', body: ['Para <1>'] },
    { title: 'Code', body: ['avant code'], code: "SELECT * FROM t WHERE a='<x>'" },
  ],
  realCase: { title: 'Cas', year: '2020', impact: 'Gros', facts: ['fait 1'] },
  defenses: ['défense 1'],
  quiz: [{ question: 'Q ?', options: ['a', 'bonne'], answer: 1, explanation: 'car' }],
};

beforeEach(() => {
  mockFiles.length = 0;
  jest.clearAllMocks();
});

describe('esc', () => {
  it('échappe les caractères HTML', () => {
    expect(esc(`<a href="x">&</a>`)).toBe('&lt;a href=&quot;x&quot;&gt;&amp;&lt;/a&gt;');
  });
});

describe('slug', () => {
  it.each([
    ['Injection SQL', 'injection-sql'],
    ['Éléments & <Tags> "test"', 'elements-tags-test'],
    ['  --Wi-Fi : WPS!--  ', 'wi-fi-wps'],
  ])('%s → %s', (input, out) => expect(slug(input)).toBe(out));
});

describe('bodyHtml', () => {
  const html = bodyHtml(course);

  it('échappe tout le contenu', () => {
    expect(html).not.toContain('<Tags>');
    expect(html).not.toContain('<b>');
    expect(html).toContain('&lt;Tags&gt;');
    expect(html).toContain('&lt;x&gt;');
  });

  it('affiche la bonne réponse du quiz', () => {
    expect(html).toMatch(/Réponse :<\/span> bonne/);
  });

  it('inclut le code et le pied de page, sauf demande contraire', () => {
    expect(html).toContain('<pre>');
    expect(html).toContain('class="footer"');
    expect(bodyHtml(course, false)).not.toContain('class="footer"');
  });

  it('se génère pour chaque cours réel', () => {
    allCourses.forEach((c) => expect(bodyHtml(c)).toContain(esc(c.title)));
  });
});

describe('collectionBodyHtml', () => {
  it('produit couverture, sommaire et un chapitre par cours', () => {
    const html = collectionBodyHtml(allCourses);
    expect(html).toContain(`${allCourses.length} modules`);
    expect(html.match(/class="chapter/g)).toHaveLength(allCourses.length);
    expect(html.match(/class="chapter newpage"/g)).toHaveLength(allCourses.length - 1);
    expect(html.match(/class="footer"/g)).toHaveLength(1);
  });
});

describe('exports', () => {
  it('exportCoursePdf imprime, déplace dans le cache et partage', async () => {
    const uri = await exportCoursePdf(course);
    expect(uri).toBe('file:///cache/bg-cyber-it-elements-tags-test.pdf');
    expect(Print.printToFileAsync).toHaveBeenCalledWith({ html: expect.stringContaining('<!DOCTYPE html>') });
    expect(mockFiles.find((f) => f.uri === 'file:///tmp/print.pdf')?.movedTo).toBe(uri);
    expect(Sharing.shareAsync).toHaveBeenCalledWith(uri, expect.objectContaining({ mimeType: 'application/pdf' }));
  });

  it('exportCourseWord écrit un .doc et le partage', async () => {
    const uri = await exportCourseWord(course);
    expect(uri).toBe('file:///cache/bg-cyber-it-elements-tags-test.doc');
    const file = mockFiles.find((f) => f.uri === uri)!;
    expect(file.written).toContain('urn:schemas-microsoft-com:office:word');
    expect(Sharing.shareAsync).toHaveBeenCalledWith(uri, expect.objectContaining({ mimeType: 'application/msword' }));
  });

  it('les recueils ont un nom de fichier fixe', async () => {
    expect(await exportAllCoursesPdf(allCourses)).toBe('file:///cache/bg-cyber-it-recueil-complet.pdf');
    expect(await exportAllCoursesWord(allCourses)).toBe('file:///cache/bg-cyber-it-recueil-complet.doc');
  });

  it('ne partage pas si la feuille de partage est indisponible', async () => {
    (Sharing.isAvailableAsync as jest.Mock).mockResolvedValueOnce(false);
    await exportCourseWord(course);
    expect(Sharing.shareAsync).not.toHaveBeenCalled();
  });
});
