import { wifiEngine } from '@/lib/engines/wifi';
import { startSession } from '../../test-utils/engine';

describe('wifiEngine', () => {
  it('liste les réseaux', () => {
    const s = startSession(wifiEngine);
    expect(s.text('airodump-ng wlan0')).toContain('BOX_Jardin_BT');
    expect(s.goals.has('wifi-enum')).toBe(true);
  });

  it('refuse un BSSID inconnu', () => {
    expect(startSession(wifiEngine).text('reaver -i wlan0 -b 00:00:00:00:00:00')).toContain('BSSID inconnu');
  });

  it('échoue sur un réseau sans WPS', () => {
    const res = startSession(wifiEngine).run('reaver -i wlan0 -b B8:27:EB:44:7A:10');
    expect(res.solved).toBeFalsy();
  });

  it.each(['C0:3D:D9:8B:22:F4', 'c0:3d:d9:8b:22:f4'])('extrait la clé via Pixie Dust (BSSID %s)', (bssid) => {
    const s = startSession(wifiEngine);
    const out = s.text(`reaver -i wlan0 -b ${bssid}`);
    expect(out).toContain('PIN WPS : 43210341');
    expect(s.solved).toBe(true);
  });
});
