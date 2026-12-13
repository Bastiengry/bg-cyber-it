import { ConsoleLine, EngineState, StepResult, TerminalEngine } from './types';

type Service = { port: string; svc: string; version: string };

const HOSTS: Record<string, { name: string; services: Service[] }> = {
  '10.0.4.1': {
    name: 'routeur.local',
    services: [
      { port: '22/tcp', svc: 'ssh', version: 'OpenSSH 8.4p1 Debian 5+deb11u1' },
      { port: '53/tcp', svc: 'domain', version: 'dnsmasq 2.90' },
      { port: '80/tcp', svc: 'http', version: 'nginx 1.18.0' },
      { port: '443/tcp', svc: 'https', version: 'nginx 1.18.0' },
    ],
  },
  '10.0.4.23': {
    name: 'HP4BFC21.imprimante',
    services: [
      { port: '80/tcp', svc: 'http', version: 'HP JetDirect PageScope' },
      { port: '9100/tcp', svc: 'jetdirect', version: 'JETREADY 4.2' },
    ],
  },
  '10.0.4.50': {
    name: 'nas-donnees',
    services: [
      { port: '21/tcp', svc: 'ftp', version: 'vsftpd 2.3.4' },
      { port: '22/tcp', svc: 'ssh', version: 'OpenSSH 7.4p1 Debian' },
      { port: '445/tcp', svc: 'microsoft-ds', version: 'Samba smbd 4.9.5-Debian' },
      { port: '5001/tcp', svc: 'https', version: 'lighttpd 1.4.53' },
    ],
  },
  '10.0.4.77': {
    name: 'cam-entree',
    services: [
      { port: '80/tcp', svc: 'http', version: 'BusyBox httpd 1.35.0' },
      { port: '554/tcp', svc: 'rtsp', version: 'Hikvision RTSP 1.0' },
      { port: '8000/tcp', svc: 'http', version: 'GoAhead-Webs/2.5.3' },
    ],
  },
  '10.0.4.114': {
    name: 'wks-rh-03',
    services: [
      { port: '135/tcp', svc: 'msrpc', version: 'Microsoft Windows RPC' },
      { port: '139/tcp', svc: 'netbios-ssn', version: 'Windows NetBIOS' },
      { port: '445/tcp', svc: 'microsoft-ds', version: 'Microsoft Windows SMB' },
    ],
  },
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
    { id: 'scan-ports', label: "Scanner les ports d'au moins un hôte" },
    { id: 'scan-version', label: "Identifier la version exacte d'un service vulnérable (nmap -sV)" },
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
      state.found = Object.keys(HOSTS);
      goalsDone.push('scan-hosts');
      lines.push({ text: 'Interface eth0, plage 10.0.4.0/24 — 5 hôtes répondent :', color: 'ok' });
      Object.entries(HOSTS).forEach(([ip, h]) => {
        lines.push({ text: `  ${ip.padEnd(12)} ${h.name}`, color: 'text' });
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
      if (verbose) {
        lines.push({ text: 'PORT      STATE  SERVICE       VERSION', color: 'muted' });
        host.services.forEach((s) => {
          lines.push({
            text: `${s.port.padEnd(10)} open   ${s.svc.padEnd(14)}${s.version}`,
            color: 'text',
          });
        });
      } else {
        lines.push({ text: 'PORT      STATE  SERVICE', color: 'muted' });
        host.services.forEach((s) => {
          lines.push({ text: `${s.port.padEnd(10)} open   ${s.svc}`, color: 'text' });
        });
      }
      const ftp = host.services.find((s) => s.svc === 'ftp' && s.version.includes('2.3.4'));
      if (verbose && ftp) {
        goalsDone.push('scan-version');
        solved = true;
        lines.push({ text: '', color: 'muted' });
        lines.push({ text: 'Service vulnérable : vsftpd 2.3.4 — porte dérobée connue CVE-2011-2523 :)', color: 'ok' });
        lines.push({ text: '-> En 2011, cette backdoor a permis la compromission massive de serveurs', color: 'accent' });
        lines.push({ text: '-> FTP via un simple scan de version.', color: 'accent' });
        lines.push({ text: 'MISSION ACCOMPLIE — la cartographie révèle 10.0.4.50 comme cible prioritaire.', color: 'ok' });
      } else if (verbose) {
        lines.push({ text: '-> Versions relevées, mais aucun service à risque évident sur cet hôte.', color: 'warn' });
        lines.push({ text: '-> Essayez le serveur de données du VLAN (le NAS) : certains vieux services', color: 'warn' });
        lines.push({ text: "-> y trainent depuis des années. (arp-scan pour lister les hôtes.)", color: 'warn' });
      } else {
        lines.push({ text: '-> Relancez avec -sV pour connaître les VERSIONS (souvent décisif).', color: 'warn' });
      }
      return { lines, goalsDone, solved };
    }

    lines.push({ text: `Outil inconnu : ${raw.split(' ')[0]}. Tapez 'help'.`, color: 'error' });
    return { lines };
  },
};
