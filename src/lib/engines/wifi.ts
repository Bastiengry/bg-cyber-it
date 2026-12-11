import { ConsoleLine, StepResult, TerminalEngine } from './types';

const NETWORKS = [
  { ssid: 'Maison_Chanzy', bssid: 'B8:27:EB:44:7A:10', auth: 'WPA2-PSK', wps: 'NON', canal: 6 },
  { ssid: 'Freebox-A7C1', bssid: 'E4:9E:12:00:A7:C1', auth: 'WPA2/WPA3', wps: 'NON', canal: 11 },
  { ssid: 'BOX_Jardin_BT', bssid: 'C0:3D:D9:8B:22:F4', auth: 'WPA2-PSK', wps: 'OUI (PIN 43210341)', canal: 1 },
];

const HELP: ConsoleLine[] = [
  { text: 'Commandes :', color: 'muted' },
  { text: '  airodump-ng wlan0      — lister les réseaux voisins', color: 'muted' },
  { text: '  reaver -i wlan0 -b <bssid>  — attaque WPS Pixie Dust', color: 'muted' },
  { text: '  help                   — cette aide', color: 'muted' },
];

export const wifiEngine: TerminalEngine = {
  banner: [
    { text: '=== wlan0 (mode monitor) — audit d\'un Wi-Fi résidentiel ===', color: 'accent' },
    { text: "Contexte réel : KRACK (CVE-2017-13077) a cassé la réinstauration de clé WPA2", color: 'muted' },
    { text: "dans presque tous les clients du marché en 2017 ; côté WPS, l'attaque Pixie", color: 'muted' },
    { text: 'Dust (2014) donne la passphrase en quelques secondes sur les routeurs mal implémentés.', color: 'muted' },
    { text: "Tapez 'help' pour les commandes.", color: 'muted' },
  ],
  goals: [
    { id: 'wifi-enum', label: 'Découvrir les réseaux et repérer celui avec WPS actif' },
    { id: 'wifi-crack', label: 'Extraire la passphrase via l\'attaque WPS Pixie Dust' },
  ],
  placeholder: 'airodump-ng wlan0',
  run(input: string): StepResult {
    const raw = input.trim();
    const lines: ConsoleLine[] = [];
    const goalsDone: string[] = [];
    let solved = false;

    if (!raw || raw === 'help') {
      return { lines: [{ text: `$ ${raw || '…'}`, color: 'user' }, ...HELP] };
    }

    lines.push({ text: `$ ${raw}`, color: 'user' });

    if (raw.startsWith('airodump') || raw.startsWith('scan ')) {
      goalsDone.push('wifi-enum');
      lines.push({ text: 'BSSID              PWR  CAN  AUTH          ESSID', color: 'muted' });
      NETWORKS.forEach((n) => {
        lines.push({ text: `${n.bssid}  -46  ${String(n.canal).padStart(2)}   ${n.auth.padEnd(13)} ${n.ssid}`, color: 'text' });
      });
      lines.push({ text: '-> WPS actif sur "BOX_Jardin_BT" : cible idéale de l’attaque Pixie Dust.', color: 'warn' });
      lines.push({ text: '-> Essayez : reaver -i wlan0 -b C0:3D:D9:8B:22:F4', color: 'accent' });
      return { lines, goalsDone, solved };
    }

    if (raw.startsWith('reaver')) {
      const net = NETWORKS.find((n) => raw.toUpperCase().includes(n.bssid));
      if (!net) {
        lines.push({ text: 'reaver : BSSID inconnu, lancez d\'abord airodump-ng', color: 'error' });
        return { lines };
      }
      if (net.wps === 'NON') {
        lines.push({ text: `reaver : WPS désactivé sur ${net.ssid} — passez à un réseau WPS actif.`, color: 'warn' });
        return { lines };
      }
      goalsDone.push('wifi-crack');
      solved = true;
      lines.push({ text: `[+] Attente du message M1/M3…`, color: 'text' });
      lines.push({ text: `[+] Extraction des secrets E-S1/E-S2…`, color: 'text' });
      lines.push({ text: `[+] PIN WPS : ${net.wps.match(/\d{8}/)?.[0] ?? '?'}`, color: 'ok' });
      lines.push({ text: `[+] Passphrase WPA : "TruiteCassis33"`, color: 'secret' });
      lines.push({ text: 'CLÉ WIFI EXTRAITE EN SECONDES — pas de bruteforce nécessaire.', color: 'ok' });
      lines.push({ text: 'Débriefing : désactivez WPS ; mettez à jour le firmware (Pixie Dust =', color: 'accent' });
      lines.push({ text: 'implémentation fautive du protocole WPS, pas la norme elle-même).', color: 'accent' });
      return { lines, goalsDone, solved };
    }

    lines.push({ text: `Outil inconnu : ${raw.split(' ')[0]}. Tapez 'help'.`, color: 'error' });
    return { lines };
  },
};
