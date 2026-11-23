export type PhishingMessage = {
  id: string;
  from: string;
  subject: string;
  body: string[];
  isPhishing: boolean;
  clues: string[];
};

export const phishingMessages: PhishingMessage[] = [
  {
    id: 'pm1',
    from: 'no-reply@la-poste-notification.com.xyz',
    subject: 'Votre colis attend — frais de livraison impayés (1,99 €)',
    body: [
      'Bonjour,',
      'Votre colis n° CP-8845192 n\'a pas pu être livré.',
      'Réglez les frais de douane (1,99 €) sous 24h en cliquant ici :',
      'https://la-poste-livraison.frais-colis-secure.info/paiement',
      'Passé ce délai, le colis sera retourné à l\'expéditeur.',
    ],
    isPhishing: true,
    clues: [
      'Domaine incohérent : "la-poste-notification.com.xyz" ≠ laposte.net',
      'Pression temporelle (« sous 24h ») : marque classique du smishing',
      'Le lien mène sur "frais-colis-secure.info", pas sur laposte.net',
      'Scénario inspiré de la vague de smishing « colis » qui déferle en France depuis 2020',
    ],
  },
  {
    id: 'pm2',
    from: 'it-support@entreprise-bgy.example.com',
    subject: '[Action requise] Mot de passe expirant dans 48h',
    body: [
      'Bonjour,',
      'Votre mot de passe Windows expire dans 48h.',
      'Renouvelez-le via le portail interne : http://portail-identite.entreprise-bgy.corp',
      'Ce message est automatique, merci de ne pas y répondre.',
      '— Service informatique, Bât. C',
    ],
    isPhishing: false,
    clues: [
      'Aucun lien externe : le portail cité est interne',
      'Ne demande ni mot de passe, ni clic sur une pièce jointe',
      'Ton neutre, service identifiable et vérifiable par un autre canal',
    ],
  },
  {
    id: 'pm3',
    from: 'pdg@microsft-secure-o365.com',
    subject: 'Urgent : facture impayée et possible poursuite',
    body: [
      'Madame Lambert,',
      'La facture FA-2024-1197 reste impayée malgré nos relances.',
      'Les documents justificatifs sont joints (facture_FA-20241197.zip).',
      'Je compte sur votre discrétion, je suis en déplacement cette semaine.',
      'Envoyez votre validation depuis : https://microsoft-secure-o365.login-verify.net/auth',
      '— Direction Générale',
    ],
    isPhishing: true,
    clues: [
      '« microsft-secure-o365.com » : faute dans le domaine, domaine non officiel',
      'Pièce jointe .zip imprévue : premier vecteur de cheval de Troie bancaire',
      'Lien de « connexion Microsoft » pointant sur login-verify.net',
      'Scénario inspiré de la fraude au président, qui coûte des millions d\'euros par an aux PME',
    ],
  },
  {
    id: 'pm4',
    from: 'noreply@github.com',
    subject: '[GitHub] New deployment on bg-cyber-it/prod',
    body: [
      'A new deployment was triggered on bg-cyber-it/prod',
      'Workflow: ci.yml — run #2841',
      'View details: https://github.com/bg-cyber-it/bg-cyber-it/actions/runs/2841',
      'You are receiving this because you are subscribed to this repository.',
    ],
    isPhishing: false,
    clues: [
      'Domaine officiel github.com, lien cohérent avec l\'expéditeur',
      'Ne demande aucune information sensible ni action urgente',
      'Contexte cohérent : vous êtes réellement abonné à ce dépôt',
    ],
  },
  {
    id: 'pm5',
    from: 'securite@bnp-alertes.client-verif.fr.com',
    subject: 'Alerte : tentative de virement bloquée — validez votre compte',
    body: [
      'Cher client,',
      'Une tentative de virement de 2 340,00 € vers un bénéficiaire inconnu',
      'a été bloquée sur votre compte ****4471.',
      'Si vous n\'êtes pas à l\'origine de cette opération, confirmez votre',
      'identité immédiatement : https://bnp-alertes.client-verif.fr.com/sso',
      'Toute opération non confirmée sous 12h sera débitée.',
    ],
    isPhishing: true,
    clues: [
      'Une banque ne valide jamais une identité par un lien reçu par email',
      'Domaine à double extension « .fr.com », assemblé pour paraître crédible',
      'Menace inversée (« sera débitée ») pour créer la panique',
      'Fausse alerte de sécurité : le sentiment d\'urgence court-circuite la réflexion',
    ],
  },
];
