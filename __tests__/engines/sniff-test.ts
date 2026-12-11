import { sniffEngine } from '@/lib/engines/sniff';
import { playAll, startSession } from '../../test-utils/engine';

describe('sniffEngine', () => {
  it('affiche la table ARP', () => {
    const s = startSession(sniffEngine);
    expect(s.text('arp -a')).toContain('10.0.0.15');
    expect(s.goals.has('sniff-arp')).toBe(true);
  });

  it('refuse une cible arpspoof inconnue', () => {
    const s = startSession(sniffEngine);
    expect(s.text('arpspoof -t 10.0.0.99')).toContain('cible inconnue');
    expect(s.state.mitm).toBeUndefined();
  });

  it('ne capture rien sans MITM préalable', () => {
    const s = startSession(sniffEngine);
    const res = s.run('tcpdump -A port 80');
    expect(res.solved).toBeFalsy();
    expect(res.lines.some((l) => l.color === 'secret')).toBe(false);
  });

  it('ne capture rien sans filtre port 80', () => {
    const s = playAll(sniffEngine, ['arpspoof -t 10.0.0.15']);
    expect(s.text('tcpdump -A')).toContain('aucun filtre');
  });

  it('capture les identifiants après arpspoof', () => {
    const s = playAll(sniffEngine, ['arp -a', 'arpspoof -t 10.0.0.15', 'tcpdump -A port 80']);
    expect(s.solved).toBe(true);
    expect(s.goals).toEqual(new Set(['sniff-arp', 'sniff-mitm', 'sniff-creds']));
  });

  it('signale une commande inconnue', () => {
    expect(startSession(sniffEngine).text('wireshark')).toContain('Commande inconnue');
  });
});
