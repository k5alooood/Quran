import { describe, expect, it } from 'vitest';
import { PRIMARY_STATIONS } from '@/data/stations';
import { parseDeepLink } from '@/utils/deepLink';

describe('Station Identity Integrity', () => {
  it('ensures no stream URL is shared across distinct primary station IDs', () => {
    const owners = new Map<string, string>();
    for (const st of PRIMARY_STATIONS) {
      const urls = [st.url, st.bk, st.bk2, ...(st.fallbacks ?? [])].filter(Boolean) as string[];
      for (const u of urls) {
        const existing = owners.get(u);
        expect(existing === undefined || existing === st.id).toBe(true);
        owners.set(u, st.id);
      }
    }
  });

  it('keeps Sharjah and Abu Dhabi streams strictly separated', () => {
    const shj = PRIMARY_STATIONS.find((s) => s.id === 'shj');
    const ad = PRIMARY_STATIONS.find((s) => s.id === 'ad');
    expect(shj).toBeDefined();
    expect(ad).toBeDefined();
    expect(ad?.bk).toBeUndefined();
    expect(ad?.url).not.toBe(shj?.url);
    expect(ad?.url).not.toBe(shj?.bk);
  });
});

describe('Deep Link URL Parser', () => {
  it('parses ?s= station queries and all canonical/legacy hash aliases', () => {
    expect(parseDeepLink('?s=ad', '')).toEqual({ tab: null, stationId: 'ad' });
    expect(parseDeepLink('?s=eg', '#radio')).toEqual({ tab: 'radio', stationId: 'eg' });
    expect(parseDeepLink('', '#stations')).toEqual({ tab: 'radio', stationId: null });
    expect(parseDeepLink('', '#recite')).toEqual({ tab: 'recitations', stationId: null });
    expect(parseDeepLink('', '#prayerSection')).toEqual({ tab: 'prayer', stationId: null });
    expect(parseDeepLink('', '#prayer')).toEqual({ tab: 'prayer', stationId: null });
    expect(parseDeepLink('', '#azCard')).toEqual({ tab: 'azkar', stationId: null });
    expect(parseDeepLink('', '#azkar')).toEqual({ tab: 'azkar', stationId: null });
    expect(parseDeepLink('', '#tasbih')).toEqual({ tab: 'azkar', stationId: null });
    expect(parseDeepLink('', '#tbCard')).toEqual({ tab: 'azkar', stationId: null });
    expect(parseDeepLink('?s=<script>', '#unknown')).toEqual({ tab: null, stationId: null });
  });
});
