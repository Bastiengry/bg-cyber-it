import { netScanEngine } from '@/lib/engines/netscan';
import { startSession } from '../../test-utils/engine';

describe('netScanEngine', () => {
  it('découvre les 5 hôtes', () => {
    const s = startSession(netScanEngine);
    const out = s.text('arp-scan --localnet');
    expect(out).toContain('10.0.4.50');
    expect(s.state.found).toHaveLength(5);
    expect(s.goals.has('scan-hosts')).toBe(true);
  });

  it('affiche le nom de service de chaque port', () => {
    const s = startSession(netScanEngine);
    const out = s.text('nmap 10.0.4.1');
    expect(out).not.toContain('undefined');
    expect(out).toMatch(/22\/tcp\s+open\s+ssh/);
    expect(out).toMatch(/443\/tcp\s+open\s+https/);
    expect(out).toContain('-sV');
    expect(s.goals.has('scan-ports')).toBe(true);
  });

  it('gère cible absente ou injoignable', () => {
    const s = startSession(netScanEngine);
    expect(s.text('nmap -sV')).toContain('cible attendue');
    expect(s.text('nmap 10.0.4.99')).toContain('injoignable');
  });

  it('ne résout pas avec -sV sur un hôte sans version vulnérable', () => {
    const s = startSession(netScanEngine);
    expect(s.run('nmap -sV 10.0.4.1').solved).toBeFalsy();
  });

  it('renvoie les versions avec -sV sur n’importe quel hôte (sans résoudre)', () => {
    const s = startSession(netScanEngine);
    const out = s.text('nmap -sV 10.0.4.1');
    expect(out).toMatch(/VERSION/);
    expect(out).toContain('OpenSSH 8.4p1');
    expect(out).toContain('dnsmasq 2.90');
    expect(s.goals.has('scan-ports')).toBe(true);
    expect(s.solved).toBeFalsy();
  });

  it('résout avec nmap -sV sur le NAS', () => {
    const s = startSession(netScanEngine);
    const out = s.text('nmap -sV 10.0.4.50');
    expect(out).toContain('vsftpd 2.3.4');
    expect(s.solved).toBe(true);
    expect(s.goals).toEqual(new Set(['scan-ports', 'scan-version']));
  });
});
