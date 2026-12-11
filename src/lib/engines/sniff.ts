import { ConsoleLine, EngineState, StepResult, TerminalEngine } from './types';

const HELP: ConsoleLine[] = [
  { text: 'Commandes :', color: 'muted' },
  { text: '  arp -a                 — table ARP locale', color: 'muted' },
  { text: '  arpspoof -t <ip>       — usurper la passerelle pour la cible (MITM)', color: 'muted' },
  { text: '  tcpdump -A port 80     — capturer le trafic HTTP en clair', color: 'muted' },
  { text: '  help                   — cette aide', color: 'muted' },
];

export const sniffEngine: TerminalEngine = {
  banner: [
    { text: '=== wlan0 — Wi-Fi ouvert "Café_des_Theoriciens" (libre, sans clé) ===', color: 'accent' },
    { text: 'Réseau public : passerelle 10.0.0.1, victime webmail 10.0.0.15.', color: 'text' },
    { text: "Contexte réel : en 2010, l'extension Firefox « Firesheep » permettait à", color: 'muted' },
    { text: 'n\'importe qui d\'un Café de voler les sessions Facebook/Twitter en un clic', color: 'muted' },
    { text: 'sur les sites sans HTTPS — panique mondiale, généralisation du TLS ensuite.', color: 'muted' },
    { text: "Tapez 'help' pour les commandes.", color: 'muted' },
  ],
  goals: [
    { id: 'sniff-arp', label: 'Observer la table ARP du réseau' },
    { id: 'sniff-mitm', label: 'Se placer en homme du milieu (arpspoof)' },
    { id: 'sniff-creds', label: 'Capturer un identifiant en clair (tcpdump)' },
  ],
  placeholder: 'arp -a',
  run(input: string, state: EngineState): StepResult {
    const raw = input.trim();
    const lines: ConsoleLine[] = [];
    const goalsDone: string[] = [];
    let solved = false;

    if (!raw || raw === 'help') {
      return { lines: [{ text: `$ ${raw || '…'}`, color: 'user' }, ...HELP] };
    }

    lines.push({ text: `$ ${raw}`, color: 'user' });

    if (/^arp($|\s)/.test(raw) || raw.startsWith('ip ') || raw.startsWith('ifconfig')) {
      goalsDone.push('sniff-arp');
      lines.push({ text: 'gateway (10.0.0.1)   3c:37:12:aa:01:bb', color: 'text' });
      lines.push({ text: '10.0.0.15            84:7b:57:de:c2:10   (laptop victime)', color: 'text' });
      lines.push({ text: '10.0.0.23            9a:1e:6b:44:33:f2   (votre carte wifi)', color: 'text' });
      lines.push({ text: '-> Chacun « dit » qui il est dans la table ARP : cette annonce n\'est PAS authentifiée.', color: 'warn' });
      lines.push({ text: '-> Essayez arpspoof -t 10.0.0.15', color: 'accent' });
      return { lines, goalsDone, solved };
    }

    if (raw.startsWith('arpspoof')) {
      const target = raw.match(/-t\s+(\d+\.\d+\.\d+\.\d+)/)?.[1];
      if (target !== '10.0.0.15') {
        lines.push({ text: 'arpspoof : cible inconnue (essayez 10.0.0.15)', color: 'error' });
        return { lines };
      }
      state.mitm = true;
      goalsDone.push('sniff-mitm');
      lines.push({ text: 'arpspoof en cours : envoi de réponses ARP forgées…', color: 'ok' });
      lines.push({ text: '  -> à 10.0.0.15 : "passerelle (10.0.0.1) est à 9a:1e:6b:44:33:f2"', color: 'text' });
      lines.push({ text: '  -> à 10.0.0.1  : "10.0.0.15 est à 9a:1e:6b:44:33:f2"', color: 'text' });
      lines.push({ text: 'MITM ACTIF — le trafic de la victime transite par votre carte.', color: 'ok' });
      lines.push({ text: 'Objectif suivant : tcpdump -A port 80 pour lire le contenu.', color: 'accent' });
      return { lines, goalsDone, solved };
    }

    if (raw.startsWith('tcpdump') || raw.startsWith('capture')) {
      if (!/port\s+80/.test(raw)) {
        lines.push({ text: 'tcpdump écoute… (aucun filtre : tout le bruit du réseau)', color: 'muted' });
        return { lines };
      }
      if (!state.mitm) {
        lines.push({ text: 'tcpdump écoute le port 80… uniquement votre propre trafic.', color: 'muted' });
        lines.push({ text: "-> Le trafic de la victime ne passe pas par votre carte : faites d'abord arpspoof -t 10.0.0.15", color: 'warn' });
        return { lines };
      }
      goalsDone.push('sniff-creds');
      solved = true;
      lines.push({ text: '15:42:10 IP 10.0.0.15.51922 > 172.16.9.30.80: POST /connexion HTTP/1.1', color: 'text' });
      lines.push({ text: '  Hôte: webmail.entreprise-exemple.fr', color: 'text' });
      lines.push({ text: '  Content-Type: application/x-www-form-urlencoded', color: 'text' });
      lines.push({ text: '  Corps: user=m.durand&pass=Printemps2024&submit=OK', color: 'secret' });
      lines.push({ text: 'IDENTIFIANTS EN CLAIR CAPTURÉS — (m.durand / Printemps2024).', color: 'ok' });
      lines.push({ text: 'Débriefing : Firesheep (2010) automatisait cette capture sur les réseaux', color: 'accent' });
      lines.push({ text: 'ouverts ; la parade structurelle s\'appelle HSTS + HTTPS partout.', color: 'accent' });
      return { lines, goalsDone, solved };
    }

    lines.push({ text: `Commande inconnue : ${raw.split(' ')[0]}. Tapez 'help'.`, color: 'error' });
    return { lines };
  },
};
