import { pathEngine } from '@/lib/engines/path';
import { startSession } from '../../test-utils/engine';

describe('pathEngine', () => {
  it('sert un document légitime', () => {
    expect(startSession(pathEngine).text('view organigramme.txt')).toContain('DRH');
  });

  it('renvoie 404 pour un fichier absent', () => {
    expect(startSession(pathEngine).text('view secret.txt')).toContain('404');
  });

  it('bloque le "../" littéral', () => {
    const s = startSession(pathEngine);
    expect(s.text('view ../../../etc/passwd')).toContain('403');
    expect(s.goals.size).toBe(0);
  });

  it.each([
    'view ..%2f..%2f..%2f..%2fetc/passwd',
    'view ..%2F..%2F..%2F..%2Fetc%2Fpasswd',
    'view %2e%2e%2f%2e%2e%2f%2e%2e%2f%2e%2e%2fetc%2fpasswd',
    'view ..\\..\\..\\..\\etc\\passwd',
    'view ..%5c..%5c..%5c..%5cetc%5cpasswd',
  ])('contourne le filtre avec %s', (cmd) => {
    const s = startSession(pathEngine);
    expect(s.text(cmd)).toContain('root:x:0:0');
    expect(s.goals.has('path-passwd')).toBe(true);
  });

  it('lit le .env et résout', () => {
    const s = startSession(pathEngine);
    const res = s.run('view ..%2f.env');
    expect(res.solved).toBe(true);
    expect(res.lines.map((l) => l.text).join()).toContain('DB_PASS');
  });

  it('ne remonte pas au-dessus de la racine', () => {
    expect(startSession(pathEngine).text('view ..%2f'.repeat(1) + '..%2f..%2f..%2f..%2f..%2f..%2fetc/passwd')).toContain(
      'Chemin normalisé : /etc/passwd',
    );
  });

  it('rejette une autre commande', () => {
    expect(startSession(pathEngine).text('cat /etc/passwd')).toContain('Commande inconnue');
  });
});

describe('pathEngine — documents exposés', () => {
  it.each([
    ['rapport_entretien_2024.pdf', '%PDF'],
    ['politique_teletravail.md', 'télétravail'],
    ['./organigramme.txt', 'DRH'],
  ])('sert %s', (file, expected) => {
    expect(startSession(pathEngine).text(`view ${file}`)).toContain(expected);
  });
});
