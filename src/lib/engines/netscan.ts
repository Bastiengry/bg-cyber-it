import { ConsoleLine, EngineState, StepResult, TerminalEngine } from './types';

const HOSTS: Record<string, { name: string; ports: string; version?: string }> = {
  '10.0.4.1': { name: 'routeur.local', ports: '22/tcp ssh   53/tcp domain   80/tcp http   443/tcp https' },
  '10.0.4.23': { name: 'HP4BFC21.imprimante', ports: '80/tcp http   9100/tcp jetdirect' },
  '10.0.4.50': {
    name: 'nas-donnees',
    ports: '21/tcp ftp   22/tcp ssh   445/tcp microsoft-ds   5001/tcp https',
    version: '21/tcp open  ftp     vsftpd 2.3.4',
  },
  '10.0.4.77': { name: 'cam-entree', ports: '80/tcp http   554/tcp rtsp   8000/tcp http' },
  '10.0.4.114': { name: 'wks-rh-03', ports: '135/tcp msrpc   139/tcp netbios-ssn   445/tcp microsoft-ds' },
};

const HELP: ConsoleLine[] = [
  { text: 'Commandes :', color: 'muted' },
  { text: '  arp-scan --localnet      — découvrir les hôtes du sous-réseau', color: 'muted' },
  { text: '  nmap <ip>                — ports ouverts (top 1000)', color: 'muted' },
  { text: '  nmap -sV <ip>            — détection de versions de services', color: 'muted' },
  { text: '  help                     — cette aide', color: 'muted' },
];

export const netScanEngine: TerminalEngine = {
  banner: [
    { text: '=== vlan-rh 10.0.4.0/24 — mission : cartographier le réseau interne ===', color: 'accent' },
    { text: "Vous avez obtenu une adresse IP (DHCP) sur le VLAN RH via un switch mal cloisonné.", color: 'text' },
    { text: "Contexte réel : le botnet Mirai (2016) a bâti un parc de 400 000 appareils", color: 'muted' },
    { text: "en scannant Internet entier à la recherche d'objets connectés avec mots de", color: 'muted' },
    { text: "passe par défaut. La reconnaissance réseau est la première étape de toute intrusion.", color: 'muted' },
    { text: "Tapez 'help' pour les commandes.", color: 'muted' },
  ],
  goals: [
    { id: 'scan-hosts', label: 'Découvrir les hôtes vivants du sous-réseau' },
    { id: 'scan-ports', label: 'Scanner les ports d\'au moins un hôte' },
    { id: 'scan-version', label: 'Identifier la version exacte d\'un service vulnérable (nmap -sV)' },
  ],
  placeholder: 'arp-scan --localnet',
  run(input: string, state: EngineState): StepResult {
    const raw = input.trim();
    const lines: ConsoleLine[] = [];
    const goalsDone: string[] = [];
    let solved = false;

    if (!raw || raw === 'help') {
      return { lines: [{ text: `$ ${raw || '…'}`, color: 'user' }, ...HELP] };
    }

    lines.push({ text: `$ ${raw}`, color: 'user' });

    if (raw.startsWith('arp-scan') || raw.startsWith('netdiscover') || raw.startsWith('scan ')) {
      const found = (state.found as string[]) ?? [];
      state.found = Object.keys(HOSTS);
      goalsDone.push('scan-hosts');
      lines.push({ text: 'Interface eth0, plage 10.0.4.0/24 — 5 hôtes répondent :', color: 'ok' });
      Object.entries(HOSTS).forEach(([ip, h]) => {
        lines.push({ text: `  ${ip.padEnd(12)} ${h.name}`, color: 'text' });
        if (!found.includes(ip)) found.push(ip);
      });
      lines.push({ text: 'Objectif suivant : nmap <ip> pour voir les ports ouverts.', color: 'accent' });
      return { lines, goalsDone, solved };
    }

    if (raw.startsWith('nmap ')) {
      const args = raw.split(/\s+/).slice(1);
      const verbose = args.some((a) => a === '-sV');
      const target = args.find((a) => /^\d+\.\d+\.\d+\.\d+$/.test(a));
      if (!target) {
        lines.push({ text: 'nmap : cible attendue (nmap 10.0.4.50)', color: 'error' });
        return { lines };
      }
      const host = HOSTS[target];
      if (!host) {
        lines.push({ text: `nmap : hôte ${target} injoignable (pas de réponse ARP)`, color: 'error' });
        return { lines };
      }
      state.scanned = target;
      goalsDone.push('scan-ports');
      lines.push({ text: `PORT      STATE  SERVICE`, color: 'muted' });
      host.ports.split('   ').forEach((p) => {
        const [port, , svc] = p.split(/\s+/);
        lines.push({ text: `${port.padEnd(10)} open   ${svc}`, color: 'text' });
      });
      if (verbose && host.version) {
        goalsDone.push('scan-version');
        solved = true;
        lines.push({ text: '', color: 'muted' });
        lines.push({ text: `Version détectée : ${host.version}`, color: 'ok' });
        lines.push({ text: '-> vsftpd 2.3.4 : porte dérobée connue CVE-2011-2523 :) et', color: 'ok' });
        lines.push({ text: '-> vérifiable instantanément. En 2011, ce backdoor a permis la', color: 'accent' });
        lines.push({ text: '-> compromission massive de serveurs FTP via un simple scan de version.', color: 'accent' });
        lines.push({ text: 'MISSION ACCOMPLIE — la cartographie révèle 10.0.4.50 comme cible prioritaire.', color: 'ok' });
      } else if (!verbose) {
        lines.push({ text: '-> Relancez avec -sV pour connaître les VERSIONS (souvent décisif).', color: 'warn' });
      }
      return { lines, goalsDone, solved };
    }

    lines.push({ text: `Outil inconnu : ${raw.split(' ')[0]}. Tapez 'help'.`, color: 'error' });
    return { lines };
  },
};
