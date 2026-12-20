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
    expect(parseDeepLink('?s=ad', '')).toMatchObject({ tab: null, stationId: 'ad' });
    expect(parseDeepLink('?s=eg', '#radio')).toMatchObject({ tab: 'radio', stationId: 'eg' });
    expect(parseDeepLink('', '#stations')).toMatchObject({ tab: 'radio', stationId: null });
    expect(parseDeepLink('', '#recite')).toMatchObject({ tab: 'recitations', stationId: null });
    expect(parseDeepLink('', '#prayerSection')).toMatchObject({ tab: 'prayer', stationId: null });
    expect(parseDeepLink('', '#prayer')).toMatchObject({ tab: 'prayer', stationId: null });
    expect(parseDeepLink('', '#azCard')).toMatchObject({ tab: 'azkar', stationId: null });
    expect(parseDeepLink('', '#azkar')).toMatchObject({ tab: 'azkar', stationId: null });
    expect(parseDeepLink('', '#tasbih')).toMatchObject({ tab: 'azkar', stationId: null });
    expect(parseDeepLink('', '#tbCard')).toMatchObject({ tab: 'azkar', stationId: null });
    expect(parseDeepLink('?s=<script>', '#unknown')).toMatchObject({ tab: null, stationId: null });
  });
});
