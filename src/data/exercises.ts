import { cmdiEngine } from '@/lib/engines/cmdi';
import { hashEngine } from '@/lib/engines/hash';
import { pathEngine } from '@/lib/engines/path';
import { sqliEngine } from '@/lib/engines/sqli';
import { xssEngine } from '@/lib/engines/xss';
import { TerminalEngine } from '@/lib/engines/types';

export type ExerciseKind = 'terminal' | 'phishing';

export type Exercise = {
  id: string;
  courseId: string;
  title: string;
  emoji: string;
  level: 'Débutant' | 'Intermédiaire' | 'Avancé';
  brief: string;
  kind: ExerciseKind;
  engine?: TerminalEngine;
};

export const exercises: Exercise[] = [
  {
    id: 'ex-sqli',
    courseId: 'injection-sql',
    title: 'LexiBank : forcer la porte du portail',
    emoji: '🏦',
    level: 'Intermédiaire',
    brief:
      "Le portail de LexiBank concatène vos champs dans sa requête SQL. Contournez l'authentification, puis extrayez la table clients.",
    kind: 'terminal',
    engine: sqliEngine,
  },
  {
    id: 'ex-cmdi',
    courseId: 'injection-commandes',
    title: 'PingBox : la supervision qui exécute tout',
    emoji: '📡',
    level: 'Débutant',
    brief:
      "Le champ « hôte » du script ping est passé au shell sans validation. Faites exécuter vos commandes sur le serveur et lisez flag.txt.",
    kind: 'terminal',
    engine: cmdiEngine,
  },
  {
    id: 'ex-xss',
    courseId: 'xss',
    title: 'NoteQuest : la recherche qui parle JavaScript',
    emoji: '💉',
    level: 'Débutant',
    brief:
      "La page de résultats reflète votre recherche sans encodage HTML. Déclenchez du JavaScript, puis exfiltez le cookie de session.",
    kind: 'terminal',
    engine: xssEngine,
  },
  {
    id: 'ex-path',
    courseId: 'traversee-chemins',
    title: 'RH-Files : sortir du dossier documents',
    emoji: '📂',
    level: 'Intermédiaire',
    brief:
      "Le portail RH sert des fichiers sans contrôler le chemin. Le filtre bloque « ../ » littéral — contournez-le et lisez /etc/passwd puis le .env.",
    kind: 'terminal',
    engine: pathEngine,
  },
  {
    id: 'ex-hash',
    courseId: 'mots-de-passe',
    title: 'crack.py : décoder une fuite de comptes',
    emoji: '🔑',
    level: 'Débutant',
    brief:
      "Un export CSV de 4 comptes (hashes SHA-256 non salés) vient de fuiter. Retrouvez les mots de passe, et comprenez pourquoi celui de l'admin résiste.",
    kind: 'terminal',
    engine: hashEngine,
  },
  {
    id: 'ex-phishing',
    courseId: 'phishing',
    title: 'Boîte de réception : 5 messages à trier',
    emoji: '📥',
    level: 'Débutant',
    brief:
      "Cinq messages arrivent sur une boîte professionnelle. Classifiez chacun : légitime ou phishing ? Les indices s'affichent après chaque vote.",
    kind: 'phishing',
  },
];

export function getExercise(id: string): Exercise | undefined {
  return exercises.find((e) => e.id === id);
}
