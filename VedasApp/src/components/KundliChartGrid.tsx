import React from 'react';
import {StyleSheet, Text, View} from 'react-native';
import type {KundliResponse} from '../api/types';
import {borderRadius, colors, spacing} from '../theme/colors';

const SIGNS_EN = [
  'Aries (Mesha)', 'Taurus (Vrishabha)', 'Gemini (Mithuna)', 'Cancer (Karka)',
  'Leo (Simha)', 'Virgo (Kanya)', 'Libra (Tula)', 'Scorpio (Vrishchika)',
  'Sagittarius (Dhanu)', 'Capricorn (Makara)', 'Aquarius (Kumbha)', 'Pisces (Meena)',
];

const SIGN_SHORT = ['Ar', 'Ta', 'Ge', 'Ca', 'Le', 'Vi', 'Li', 'Sc', 'Sg', 'Cp', 'Aq', 'Pi'];

const PLANET_ABBR: Record<string, string> = {
  Sun: 'Su',
  Moon: 'Mo',
  Mars: 'Ma',
  Mercury: 'Me',
  Jupiter: 'Ju',
  Venus: 'Ve',
  Saturn: 'Sa',
  Rahu: 'Ra',
  Ketu: 'Ke',
};

// 4x4 South Indian chart grid mapped to sign index (0..11), -1 for center 2x2
const GRID_MAP: number[][] = [
  [11, 0, 1, 2],
  [10, -1, -1, 3],
  [9, -1, -1, 4],
  [8, 7, 6, 5],
];

interface Props {
  kundli: KundliResponse;
  chartType?: 'd1' | 'd9';
  title: string;
}

export function KundliChartGrid({kundli, chartType = 'd1', title}: Props) {
  const lagnaSignName = chartType === 'd9' ? (kundli.lagnaNavamsaSign || kundli.lagnaSign) : kundli.lagnaSign;
  const lagnaIdx = Math.max(0, SIGNS_EN.indexOf(lagnaSignName));

  const bySign = new Map<number, string[]>();
  for (let i = 0; i < 12; i++) bySign.set(i, []);

  for (const p of kundli.planets) {
    const signStr = chartType === 'd9' ? p.navamsaSign : p.sign;
    const sIdx = Math.max(0, SIGNS_EN.indexOf(signStr));
    const code = (PLANET_ABBR[p.planet] || p.planet.slice(0, 2)) + (p.retrograde ? '(R)' : '');
    bySign.get(sIdx)?.push(code);
  }

  return (
    <View style={styles.wrap}>
      <Text style={styles.title}>{title}</Text>
      <View style={styles.grid}>
        {GRID_MAP.map((row, rIdx) => (
          <View key={rIdx} style={styles.row}>
            {row.map((signIdx, cIdx) => {
              if (signIdx === -1) {
                if (rIdx === 1 && cIdx === 1) {
                  return (
                    <View key={cIdx} style={[styles.cell, styles.centerCell]}>
                      <Text style={styles.centerTitle}>{chartType === 'd9' ? 'D9 Navamsa' : 'D1 Lagna'}</Text>
                      <Text style={styles.centerSub}>{kundli.name}</Text>
                      <Text style={styles.centerSub}>{SIGN_SHORT[lagnaIdx]} Asc</Text>
                    </View>
                  );
                }
                return <View key={cIdx} style={[styles.cell, styles.centerBlank]} />;
              }
              const isLagna = signIdx === lagnaIdx;
              const planets = bySign.get(signIdx) || [];
              return (
                <View key={cIdx} style={[styles.cell, isLagna && styles.lagnaCell]}>
                  <Text style={styles.signLabel}>
                    {SIGN_SHORT[signIdx]}
                    {isLagna ? ' · Asc' : ''}
                  </Text>
                  <Text style={styles.planetText}>{planets.join(' ')}</Text>
                </View>
              );
            })}
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    backgroundColor: '#fffaf3',
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: 'rgba(196,92,0,0.28)',
    padding: spacing.sm,
    gap: 6,
  },
  title: {fontSize: 13, fontWeight: '800', color: colors.primaryDark},
  grid: {borderWidth: 1, borderColor: '#c45c00', borderRadius: 6, overflow: 'hidden'},
  row: {flexDirection: 'row'},
  cell: {
    flex: 1,
    minHeight: 58,
    borderWidth: 0.5,
    borderColor: 'rgba(196,92,0,0.45)',
    padding: 4,
    justifyContent: 'space-between',
    backgroundColor: '#fffaf3',
  },
  lagnaCell: {backgroundColor: '#ffedd5'},
  centerCell: {backgroundColor: '#fff6eb', justifyContent: 'center', alignItems: 'center', borderWidth: 0},
  centerBlank: {backgroundColor: '#fff6eb', borderWidth: 0},
  signLabel: {fontSize: 10, fontWeight: '700', color: '#9a3412'},
  planetText: {fontSize: 11, fontWeight: '700', color: '#1f2937'},
  centerTitle: {fontSize: 10, fontWeight: '800', color: '#9a3412', textAlign: 'center'},
  centerSub: {fontSize: 9, fontWeight: '600', color: '#6e4e37', textAlign: 'center'},
});
