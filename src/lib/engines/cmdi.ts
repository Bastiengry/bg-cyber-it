import { ConsoleLine, StepResult, TerminalEngine } from './types';

const FILES: string[] = ['app.py', 'monitor.cfg', 'data/', 'flag.txt'];

const FAKE_FLAG = 'BG{cmD_iNj3ct10n_c0nc4t3n4t10n_d4ng3r3usam3nt}';

function simulate(host: string, extraCommand: string): ConsoleLine[] {
  const lines: ConsoleLine[] = [];
  const full = `sh -c "ping -c 2 ${host}"`;
  lines.push({ text: `[pingbox]$ ${full}`, color: 'muted' });

  if (!extraCommand) {
    lines.push({ text: `PING ${host} : 2 paquets transmis, 0 perdus`, color: 'text' });
    return lines;
  }

  const cmd = extraCommand.trim();
  const [base, ...args] = cmd.split(/\s+/);

  switch (base) {
    case 'ls':
      lines.push({ text: FILES.join('  '), color: 'text' });
      break;
    case 'whoami':
      lines.push({ text: 'www-data', color: 'text' });
      break;
    case 'id':
      lines.push({ text: 'uid=33(www-data) gid=33(www-data) groups=33(www-data)', color: 'text' });
      break;
    case 'pwd':
      lines.push({ text: '/home/pingbox', color: 'text' });
      break;
    case 'cat':
    case 'tac':
    case 'head':
      if (args[0] === 'flag.txt') {
        lines.push({ text: FAKE_FLAG, color: 'secret' });
      } else if (args[0] === 'monitor.cfg') {
        lines.push({ text: 'ping_target=8.8.8.8', color: 'text' });
        lines.push({ text: 'alert_email=soc@pingbox.internal', color: 'text' });
      } else if (args[0]) {
        lines.push({ text: `cat: ${args[0]}: Aucun fichier de ce type`, color: 'error' });
      } else {
        lines.push({ text: 'cat: opérande manquant', color: 'error' });
      }
      break;
    case 'rm':
      lines.push({ text: 'rm: permission refusée (sandbox de training, mais il vaut mieux éviter ;)', color: 'warn' });
      break;
    default:
      lines.push({ text: `${base}: command not found`, color: 'error' });
  }
  return lines;
}

const HELP: ConsoleLine[] = [
  { text: 'Usage : ping <hôte>   (ex: ping 8.8.8.8)', color: 'muted' },
  { text: "Le script shell valide rarement l'hôte : essayez de faire exécuter", color: 'muted' },
  { text: 'une deuxième commande avec ;  &&  |  `...`  ou $(...)', color: 'muted' },
];

export const cmdiEngine: TerminalEngine = {
  banner: [
    { text: '=== PingBox v1.2 — console de supervision réseau ===', color: 'accent' },
    { text: 'Interface de diagnostic interne. Vous êtes un pentesteur mandaté', color: 'text' },
    { text: 'pour tester le champ "hôte" du script ping.', color: 'text' },
    { text: "Rappel terrain : c'est la même classe de bug que Shellshock", color: 'muted' },
    { text: '(CVE-2014-6271), utilisé en 2014 pour compromettre des serveurs web', color: 'muted' },
    { text: 'via des variables d\'environnement mal nettoyées.', color: 'muted' },
    { text: "Tapez 'help' pour voir l'usage.", color: 'muted' },
  ],
  goals: [
    { id: 'cmdi-inject', label: 'Exécuter une commande système via un opérateur shell (; && | $( ))' },
    { id: 'cmdi-whoami', label: 'Identifier le compte serveur (whoami)' },
    { id: 'cmdi-flag', label: 'Lire le contenu de flag.txt' },
  ],
  placeholder: 'ping 8.8.8.8; whoami',
  run(input: string): StepResult {
    const raw = input.trim();
    const lines: ConsoleLine[] = [];
    const goalsDone: string[] = [];
    let solved = false;

    if (raw === 'help' || raw === '') {
      lines.push({ text: `[pingbox]$ ${raw || '…'}`, color: 'user' });
      return { lines: [...lines, ...HELP] };
    }

    lines.push({ text: `[pingbox]$ ${raw}`, color: 'user' });

    if (raw.startsWith('ping ')) {
      const host = raw.slice(5).trim();
      const hasSeparatorMatch = /(&&|\|\||\$\(|[;|&`])/.exec(host);

      if (!hasSeparatorMatch) {
        lines.push(...simulate(host, ''));
        lines.push({ text: '-> Commande exécutée telle quelle, aucune injection.', color: 'muted' });
        return { lines };
      }

      const sep = hasSeparatorMatch[1];
      const sepPos = hasSeparatorMatch.index;
      const firstPart = host.slice(0, sepPos).trim();
      let secondPart = host.slice(sepPos + sep.length);
      // $(cmd) et `cmd` : on retire le délimiteur fermant
      if (sep === '$(') secondPart = secondPart.replace(/\)\s*$/, '');
      if (sep === '`') secondPart = secondPart.replace(/`\s*$/, '');
      secondPart = secondPart.trim();

      lines.push(...simulate(firstPart, secondPart));

      goalsDone.push('cmdi-inject');
      lines.push({ text: `-> INJECTION : "${sep}" a séparé deux commandes exécutées par le shell.`, color: 'ok' });

      if (/whoami|\bid\b/.test(secondPart)) {
        goalsDone.push('cmdi-whoami');
      }
      if (/cat|tac|head/.test(secondPart) && /flag\.txt/.test(secondPart)) {
        goalsDone.push('cmdi-flag');
        solved = true;
        lines.push({ text: 'FLAG CAPTURÉ — compromission confirmée.', color: 'ok' });
        lines.push({ text: 'Débriefing : en 2014, Shellshock a permis ce type de RCE sur des', color: 'accent' });
        lines.push({ text: 'milliers de serveurs CGIs/NFS, à grande échelle et en quelques heures.', color: 'accent' });
      } else {
        lines.push({ text: 'Objectif suivant : lire flag.txt présent dans le dossier courant.', color: 'accent' });
      }
      return { lines, goalsDone, solved };
    }

    lines.push({ text: 'Commande inconnue. Le portail attend uniquement "ping <hôte>".', color: 'error' });
    return { lines };
  },
};
