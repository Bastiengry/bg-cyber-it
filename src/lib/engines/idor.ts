import { ConsoleLine, StepResult, TerminalEngine } from './types';

const HELP: ConsoleLine[] = [
  { text: 'Commandes :', color: 'muted' },
  { text: '  whoami                   — session courante', color: 'muted' },
  { text: '  curl /commandes/<num>    — consulter une commande', color: 'muted' },
  { text: '  curl /utilisateurs/<id>  — profil utilisateur', color: 'muted' },
  { text: '  help                     — cette aide', color: 'muted' },
];

export const idorEngine: TerminalEngine = {
  banner: [
    { text: '=== api.colis-express.example — suivi de livraison, session de test ===', color: 'accent' },
    { text: "Vous êtes m.chen (client 1023). L'API vérifie QUE vous êtes connecté,", color: 'text' },
    { text: "mais l'identifiant passé dans l'URL n'est jamais confronté à votre session.", color: 'text' },
    { text: "Contexte réel : fin 2013, l'API « Find Friends » de Snapchat a permis de", color: 'muted' },
    { text: "récupérer 4,6 millions de numéros de téléphone par simple énumération —", color: 'muted' },
    { text: "classe de bug la plus récompensée des programmes de bug bounty.", color: 'muted' },
    { text: "Tapez 'help' pour les commandes.", color: 'muted' },
  ],
  goals: [
    { id: 'idor-base', label: 'Consulter votre propre commande (base de référence)' },
    { id: 'idor-foreign', label: 'Accéder à une commande qui ne vous appartient pas' },
    { id: 'idor-admin', label: 'Extraire des données personnelles d\'un autre compte (PII)' },
  ],
  placeholder: 'curl /commandes/1023',
  run(input: string): StepResult {
    const raw = input.trim();
    const lines: ConsoleLine[] = [];
    const goalsDone: string[] = [];
    let solved = false;

    if (!raw || raw === 'help') {
      return { lines: [{ text: `$ ${raw || '…'}`, color: 'user' }, ...HELP] };
    }

    lines.push({ text: `$ ${raw}`, color: 'user' });

    if (raw === 'whoami') {
      lines.push({ text: 'Session : m.chen — client_id=1023 — jeton valide', color: 'text' });
      return { lines };
    }

    const commandes = raw.match(/commandes\/(\d+)/);
    if (commandes) {
      const id = Number(commandes[1]);
      if (id === 1023) {
        goalsDone.push('idor-base');
        lines.push({ text: '200 OK', color: 'ok' });
        lines.push({ text: '{ "reference": "CX-1023", "client": "m.chen (vous)",', color: 'text' });
        lines.push({ text: '  "adresse": "12 rue de la Paix, Lyon", "statut": "livré" }', color: 'text' });
        lines.push({ text: '-> Votre numéro de référence : 1023. Que contient 1024 ?', color: 'accent' });
        return { lines, goalsDone, solved };
      }
      goalsDone.push('idor-foreign');
      lines.push({ text: '200 OK (⚠ aucune vérification de propriété !)', color: 'ok' });
      if (id === 1024) {
        lines.push({ text: '{ "reference": "CX-1024", "client": "j.robert (autre client)",', color: 'text' });
        lines.push({ text: '  "adresse": "8 avenue des Lilas, Nantes", "statut": "en transit" }', color: 'text' });
        lines.push({ text: '-> ACCÈS À UNE COMMANDE ÉTRANGÈRE. Poursuivez avec l\'API /utilisateurs/<id>.', color: 'accent' });
      } else {
        lines.push({ text: `{ "reference": "CX-${id}", "client": "autre client", "statut": "…" }`, color: 'text' });
        lines.push({ text: '-> Données d\'un compte qui n\'est pas le vôtre : l\'API ne filtre pas.', color: 'accent' });
      }
      return { lines, goalsDone, solved };
    }

    const users = raw.match(/utilisateurs\/(\d+)/);
    if (users) {
      const id = Number(users[1]);
      if (id === 1023) {
        lines.push({ text: '200 OK — c\'est vous : { "login": "m.chen", "email": "m.chen@mail.fr" }', color: 'text' });
        return { lines };
      }
      goalsDone.push('idor-admin');
      solved = true;
      lines.push({ text: '200 OK (⚠ profil complet d\'un tiers, sans contrôle de propriété)', color: 'ok' });
      lines.push({ text: `{ "id": ${id}, "nom": "Diane Keurvel", "email": "d.keurvel@mail.fr",`, color: 'text' });
      lines.push({ text: `  "telephone": "+33 6 ** ** ** 41", "role": "admin",`, color: 'text' });
      lines.push({ text: `  "token_reinitialisation": "b71fac-…"`, color: 'secret' });
      lines.push({ text: 'PII EXTRAITE + jeton de réinitialisation du compte ADMIN.', color: 'ok' });
      lines.push({ text: 'Débriefing : corrigez avec un contrôle systématique « ressource appartient', color: 'accent' });
      lines.push({ text: 'à la session » côté serveur (authorization par objet, pas juste authentification).', color: 'accent' });
      return { lines, goalsDone, solved };
    }

    lines.push({ text: `Ressource inconnue : ${raw}. Tapez 'help'.`, color: 'error' });
    return { lines };
  },
};
