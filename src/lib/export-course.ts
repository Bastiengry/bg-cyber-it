import { File, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';

import { type Course } from '@/data/courses';

export const esc = (s: string): string =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function slug(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase();
}

export function bodyHtml(course: Course, withFooter = true): string {
  const sections = course.sections
    .map(
      (s) =>
        `<h2>${esc(s.title)}</h2>` +
        s.body.map((p) => `<p${s.code ? ' class="tight"' : ''}>${esc(p)}</p>`).join('') +
        (s.code ? `<pre>${esc(s.code)}</pre>` : ''),
    )
    .join('');

  const quiz = course.quiz
    .map(
      (q, i) =>
        `<p class="qtitle">${i + 1}. ${esc(q.question)}</p>` +
        `<p class="qanswer"><span class="ok">&#10003; Réponse :</span> ${esc(q.options[q.answer])}</p>` +
        `<p class="qexplain">${esc(q.explanation)}</p>`,
    )
    .join('');

  return `
    <div class="header">
      <h1>${esc(course.emoji)} ${esc(course.title)}</h1>
      <p class="meta">${esc(course.level)} &middot; ${esc(course.duration)} &middot; BG Cyber IT — fiches d'entraînement</p>
      <p class="summary">${esc(course.summary)}</p>
    </div>
    ${sections}
    <div class="realcase">
      <h2>&#128240; Fait réel — ${esc(course.realCase.title)} (${esc(course.realCase.year)})</h2>
      <p class="impact">${esc(course.realCase.impact)}</p>
      <ul>${course.realCase.facts.map((f) => `<li>${esc(f)}</li>`).join('')}</ul>
    </div>
    <h2>&#128737;&#65039; Comment s'en défendre</h2>
    <ul class="defenses">${course.defenses.map((d) => `<li>${esc(d)}</li>`).join('')}</ul>
    <h2>&#129504; Quiz (avec corrigé)</h2>
    ${quiz}
    ${
      withFooter
        ? `<p class="footer">BG Cyber IT — document généré depuis le cours « ${esc(course.title)} ». Entraînement pédagogique uniquement : ne jamais exécuter ces techniques hors environnement autorisé.</p>`
        : ''
    }
  `;
}

function coverHtml(courses: Course[]): string {
  return `
    <div class="cover">
      <h1 class="coverTitle">BG Cyber IT</h1>
      <p class="coverSub">Recueil complet des cours — ${courses.length} modules</p>
      <p class="meta">Généré le ${new Date().toLocaleDateString('fr-FR')}</p>
    </div>
    <div class="toc">
      <h2>Sommaire</h2>
      <ol>${courses.map((c) => `<li>${esc(c.emoji)} ${esc(c.title)} — ${esc(c.level)} (${esc(c.duration)})</li>`).join('')}</ol>
    </div>
  `;
}

export function collectionBodyHtml(courses: Course[]): string {
  const chapters = courses
    .map((c, i) => `<div class="chapter${i === 0 ? '' : ' newpage'}">${bodyHtml(c, false)}</div>`)
    .join('');
  return (
    coverHtml(courses) +
    chapters +
    `<p class="footer">BG Cyber IT — recueil complet (${courses.length} cours). Entraînement pédagogique uniquement : ne jamais exécuter ces techniques hors environnement autorisé.</p>`
  );
}

const COLLECTION_CSS = `
  .cover { text-align: center; margin: 280px 0 48px; page-break-after: always; }
  .coverTitle { font-size: 34px; border: none; margin-bottom: 8px; }
  .coverSub { font-size: 16px; color: #3a3a3c; margin: 0 0 6px; }
  .cover .meta { margin: 0; }
  .toc { page-break-after: always; }
  .toc li { margin: 4px 0; }
  .chapter.newpage { page-break-before: always; }
`;

const PDF_CSS = `
  body { font-family: -apple-system, 'Segoe UI', Roboto, Helvetica, sans-serif; color: #1c1c1e; font-size: 13px; line-height: 1.55; margin: 24px 20px; }
  h1 { font-size: 22px; margin: 0 0 4px; }
  h2 { font-size: 16px; margin: 20px 0 8px; border-bottom: 1px solid #e3e3e8; padding-bottom: 4px; }
  .meta { color: #6e6e73; font-size: 11px; margin: 0 0 10px; }
  .summary { font-style: italic; color: #3a3a3c; margin: 0 0 6px; }
  p { margin: 6px 0; }
  p.tight { margin-bottom: 2px; }
  pre { background: #0d1117; color: #c9d1d9; padding: 10px 12px; border-radius: 6px; font-family: 'JetBrains Mono', Consolas, monospace; font-size: 10.5px; white-space: pre-wrap; margin: 6px 0 10px; }
  .realcase { border: 1px solid #f0b429; border-radius: 8px; padding: 10px 14px; margin-top: 14px; }
  .realcase h2 { border: none; margin-top: 0; color: #8a6d1a; }
  .impact { font-weight: 600; }
  ul { margin: 4px 0; padding-left: 20px; }
  li { margin: 3px 0; }
  .defenses li { color: #0f7a33; }
  .qtitle { font-weight: 700; margin-top: 10px; }
  .qanswer .ok { color: #0f7a33; font-weight: 700; }
  .qexplain { color: #515154; }
  .footer { margin-top: 24px; color: #8e8e93; font-size: 10px; border-top: 1px solid #e3e3e8; padding-top: 8px; }
`;

const WORD_HEAD = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8" /><title>course</title><!--[if gte mso 9]><xml><w:WordDocument><w:View>Print</w:View><w:Zoom>100</w:Zoom></w:WordDocument></xml><![endif]-->`;

const WORD_CSS = `
  <style>
    body { font-family: Calibri, 'Segoe UI', sans-serif; font-size: 11pt; color: #1c1c1e; line-height: 1.5; }
    h1 { font-size: 20pt; color: #0d1117; }
    h2 { font-size: 14pt; color: #1f3b5c; border-bottom: 1px solid #cccccc; }
    pre { font-family: Consolas, 'Courier New', monospace; font-size: 9.5pt; background: #f3f3f3; border: 1px solid #dddddd; padding: 8px 10px; white-space: pre-wrap; }
    .meta { color: #666666; font-size: 9pt; }
    .summary { font-style: italic; }
    .realcase { border: 1px solid #f0b429; padding: 8px 12px; }
    .impact { font-weight: bold; }
    .qtitle { font-weight: bold; }
    span.ok { color: #0f7a33; font-weight: bold; }
    .qexplain { color: #515154; }
    .footer { color: #8e8e93; font-size: 9pt; }
  </style>`;

function baseName(course: Course): string {
  return `bg-cyber-it-${slug(course.title)}`;
}

export async function exportCoursePdf(course: Course): Promise<string> {
  const html = `<!DOCTYPE html><html><head><meta charset="utf-8" /><style>${PDF_CSS}</style></head><body>${bodyHtml(course)}</body></html>`;
  const printed = await Print.printToFileAsync({ html });
  const dest = new File(Paths.cache, `${baseName(course)}.pdf`);
  if (dest.exists) dest.delete();
  new File(printed.uri).move(dest);
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(dest.uri, {
      mimeType: 'application/pdf',
      dialogTitle: `Exporter « ${course.title} » en PDF`,
      UTI: 'com.adobe.pdf',
    });
  }
  return dest.uri;
}

export async function exportAllCoursesPdf(courses: Course[]): Promise<string> {
  const html = `<!DOCTYPE html><html><head><meta charset="utf-8" /><style>${PDF_CSS}${COLLECTION_CSS}</style></head><body>${collectionBodyHtml(courses)}</body></html>`;
  const printed = await Print.printToFileAsync({ html });
  const dest = new File(Paths.cache, 'bg-cyber-it-recueil-complet.pdf');
  if (dest.exists) dest.delete();
  new File(printed.uri).move(dest);
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(dest.uri, {
      mimeType: 'application/pdf',
      dialogTitle: 'Exporter le recueil complet en PDF',
      UTI: 'com.adobe.pdf',
    });
  }
  return dest.uri;
}

export async function exportCourseWord(course: Course): Promise<string> {
  const doc = `${WORD_HEAD}${WORD_CSS}</head><body>${bodyHtml(course)}</body></html>`;
  const dest = new File(Paths.cache, `${baseName(course)}.doc`);
  if (dest.exists) dest.delete();
  dest.create();
  await dest.write(doc);
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(dest.uri, {
      mimeType: 'application/msword',
      dialogTitle: `Exporter « ${course.title} » en Word`,
      UTI: 'com.microsoft.word.doc',
    });
  }
  return dest.uri;
}

export async function exportAllCoursesWord(courses: Course[]): Promise<string> {
  const doc = `${WORD_HEAD}${WORD_CSS}<style>.cover { text-align: center; margin: 120px 0 48px; } .coverTitle { font-size: 28pt; } .coverSub { font-size: 14pt; color: #3a3a3c; } .toc { page-break-after: always; } .chapter.newpage { page-break-before: always; }</style></head><body>${collectionBodyHtml(courses)}</body></html>`;
  const dest = new File(Paths.cache, 'bg-cyber-it-recueil-complet.doc');
  if (dest.exists) dest.delete();
  dest.create();
  await dest.write(doc);
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(dest.uri, {
      mimeType: 'application/msword',
      dialogTitle: 'Exporter le recueil complet en Word',
      UTI: 'com.microsoft.word.doc',
    });
  }
  return dest.uri;
}
