import React, {useMemo, useState} from 'react';
import {
  Keyboard,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {borderRadius, colors, spacing} from '../../theme/colors';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const YEARS = Array.from({length: 91}, (_, i) => 1940 + i); // 1940..2030
const HOURS = Array.from({length: 24}, (_, i) => i);
const MINUTES = Array.from({length: 60}, (_, i) => i);

function pad2(n: number): string {
  return n < 10 ? `0${n}` : `${n}`;
}

function parseDateParts(raw: string): {year: number; month: number; day: number} {
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw.trim());
  if (iso) {
    return {year: Number(iso[1]), month: Number(iso[2]) - 1, day: Number(iso[3])};
  }
  const dmy = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(raw.trim());
  if (dmy) {
    return {year: Number(dmy[3]), month: Number(dmy[2]) - 1, day: Number(dmy[1])};
  }
  const now = new Date();
  return {year: now.getFullYear(), month: now.getMonth(), day: now.getDate()};
}

function parseTimeParts(raw: string): {hour: number; minute: number} {
  const m = /^(\d{1,2}):(\d{2})$/.exec(raw.trim());
  if (m) {
    return {
      hour: Math.min(23, Math.max(0, Number(m[1]))),
      minute: Math.min(59, Math.max(0, Number(m[2]))),
    };
  }
  return {hour: 9, minute: 15};
}

export function DatePickerField({
  value,
  placeholder,
  onChange,
  style,
}: {
  value: string;
  placeholder?: string;
  onChange: (yyyyMmDd: string) => void;
  style?: object;
}) {
  const [open, setOpen] = useState(false);
  const initial = useMemo(() => parseDateParts(value), [value]);
  const [year, setYear] = useState(initial.year);
  const [month, setMonth] = useState(initial.month);
  const [showYears, setShowYears] = useState(false);

  const openModal = () => {
    Keyboard.dismiss();
    const p = parseDateParts(value);
    setYear(p.year);
    setMonth(p.month);
    setShowYears(false);
    setOpen(true);
  };

  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDow = new Date(year, month, 1).getDay();
  const cells: (number | null)[] = [
    ...Array.from({length: firstDow}, () => null),
    ...Array.from({length: daysInMonth}, (_, i) => i + 1),
  ];

  const prevMonth = () => {
    if (month === 0) {
      setMonth(11);
      setYear(y => y - 1);
    } else {
      setMonth(m => m - 1);
    }
  };

  const nextMonth = () => {
    if (month === 11) {
      setMonth(0);
      setYear(y => y + 1);
    } else {
      setMonth(m => m + 1);
    }
  };

  return (
    <>
      <Pressable style={[styles.field, style]} onPress={openModal}>
        <Text style={[styles.fieldText, !value && styles.placeholder]}>
          📅 {value || placeholder || 'Select Date (YYYY-MM-DD)'}
        </Text>
      </Pressable>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)}>
          <Pressable style={styles.sheet} onPress={() => undefined}>
            <View style={styles.header}>
              <Pressable style={styles.navBtn} onPress={prevMonth}>
                <Text style={styles.navText}>‹</Text>
              </Pressable>
              <Pressable onPress={() => setShowYears(s => !s)}>
                <Text style={styles.headerTitle}>
                  {MONTHS[month]} {year} {showYears ? '▴' : '▾'}
                </Text>
              </Pressable>
              <Pressable style={styles.navBtn} onPress={nextMonth}>
                <Text style={styles.navText}>›</Text>
              </Pressable>
            </View>

            {showYears ? (
              <ScrollView style={styles.yearScroll} contentContainerStyle={styles.yearGrid}>
                {YEARS.map(y => (
                  <Pressable
                    key={y}
                    style={[styles.yearChip, y === year && styles.chipOn]}
                    onPress={() => {
                      setYear(y);
                      setShowYears(false);
                    }}>
                    <Text style={[styles.yearText, y === year && styles.textOn]}>{y}</Text>
                  </Pressable>
                ))}
              </ScrollView>
            ) : (
              <>
                <View style={styles.weekRow}>
                  {WEEKDAYS.map(d => (
                    <Text key={d} style={styles.weekLabel}>{d}</Text>
                  ))}
                </View>
                <View style={styles.dayGrid}>
                  {cells.map((day, idx) => {
                    if (!day) {
                      return <View key={`e-${idx}`} style={styles.dayCell} />;
                    }
                    const selected =
                      year === initial.year && month === initial.month && day === initial.day && !!value;
                    return (
                      <Pressable
                        key={day}
                        style={[styles.dayCell, selected && styles.dayCellOn]}
                        onPress={() => {
                          onChange(`${year}-${pad2(month + 1)}-${pad2(day)}`);
                          setOpen(false);
                        }}>
                        <Text style={[styles.dayText, selected && styles.textOn]}>{day}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              </>
            )}

            <Pressable style={styles.closeBtn} onPress={() => setOpen(false)}>
              <Text style={styles.closeText}>Close</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

export function TimePickerField({
  value,
  placeholder,
  onChange,
  style,
}: {
  value: string;
  placeholder?: string;
  onChange: (hhMm: string) => void;
  style?: object;
}) {
  const [open, setOpen] = useState(false);
  const initial = useMemo(() => parseTimeParts(value), [value]);
  const [hour, setHour] = useState(initial.hour);
  const [minute, setMinute] = useState(initial.minute);

  const openModal = () => {
    Keyboard.dismiss();
    const p = parseTimeParts(value);
    setHour(p.hour);
    setMinute(p.minute);
    setOpen(true);
  };

  return (
    <>
      <Pressable style={[styles.field, style]} onPress={openModal}>
        <Text style={[styles.fieldText, !value && styles.placeholder]}>
          🕐 {value || placeholder || 'Select Time (HH:MM)'}
        </Text>
      </Pressable>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)}>
          <Pressable style={styles.sheet} onPress={() => undefined}>
            <Text style={styles.headerTitle}>
              Select Time · {pad2(hour)}:{pad2(minute)}
            </Text>
            <View style={styles.timeColumns}>
              <ScrollView style={styles.timeCol}>
                {HOURS.map(h => (
                  <Pressable
                    key={h}
                    style={[styles.timeItem, h === hour && styles.chipOn]}
                    onPress={() => setHour(h)}>
                    <Text style={[styles.timeText, h === hour && styles.textOn]}>{pad2(h)} hr</Text>
                  </Pressable>
                ))}
              </ScrollView>
              <ScrollView style={styles.timeCol}>
                {MINUTES.map(m => (
                  <Pressable
                    key={m}
                    style={[styles.timeItem, m === minute && styles.chipOn]}
                    onPress={() => setMinute(m)}>
                    <Text style={[styles.timeText, m === minute && styles.textOn]}>{pad2(m)} min</Text>
                  </Pressable>
                ))}
              </ScrollView>
            </View>
            <View style={styles.timeActions}>
              <Pressable style={styles.closeBtn} onPress={() => setOpen(false)}>
                <Text style={styles.closeText}>Cancel</Text>
              </Pressable>
              <Pressable
                style={styles.doneBtn}
                onPress={() => {
                  onChange(`${pad2(hour)}:${pad2(minute)}`);
                  setOpen(false);
                }}>
                <Text style={styles.doneText}>Done</Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  field: {
    borderWidth: 1,
    borderColor: '#e2d5c8',
    borderRadius: borderRadius.sm,
    paddingHorizontal: 12,
    paddingVertical: 11,
    backgroundColor: '#f6efe6',
  },
  fieldText: {fontSize: 14, color: '#2c1810'},
  placeholder: {color: '#8c6d5a'},
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  sheet: {
    backgroundColor: '#fffaf5',
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    gap: 10,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTitle: {fontSize: 16, fontWeight: '800', color: colors.primaryDark, textAlign: 'center'},
  navBtn: {paddingHorizontal: 12, paddingVertical: 4},
  navText: {fontSize: 22, fontWeight: '700', color: colors.primaryDark},
  weekRow: {flexDirection: 'row'},
  weekLabel: {width: '14.28%', textAlign: 'center', fontSize: 12, fontWeight: '700', color: '#8c6d5a'},
  dayGrid: {flexDirection: 'row', flexWrap: 'wrap'},
  dayCell: {
    width: '14.28%',
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 999,
  },
  dayCellOn: {backgroundColor: colors.primary},
  dayText: {fontSize: 14, fontWeight: '600', color: '#2c1810'},
  textOn: {color: colors.white, fontWeight: '800'},
  yearScroll: {maxHeight: 240},
  yearGrid: {flexDirection: 'row', flexWrap: 'wrap', gap: 6, justifyContent: 'center'},
  yearChip: {paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, backgroundColor: '#f3ece4'},
  chipOn: {backgroundColor: colors.primary},
  yearText: {fontSize: 13, fontWeight: '700', color: '#2c1810'},
  timeColumns: {flexDirection: 'row', gap: 10, height: 220},
  timeCol: {flex: 1, backgroundColor: '#f6efe6', borderRadius: 10, padding: 4},
  timeItem: {paddingVertical: 8, borderRadius: 8, alignItems: 'center'},
  timeText: {fontSize: 14, fontWeight: '600', color: '#2c1810'},
  timeActions: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center'},
  closeBtn: {alignSelf: 'flex-end', paddingVertical: 8, paddingHorizontal: 12},
  closeText: {color: colors.primaryDark, fontWeight: '700'},
  doneBtn: {backgroundColor: colors.primary, paddingHorizontal: 20, paddingVertical: 9, borderRadius: 999},
  doneText: {color: colors.white, fontWeight: '800'},
});
