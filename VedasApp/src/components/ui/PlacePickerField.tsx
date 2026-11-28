import React, {useEffect, useRef, useState} from 'react';
import {Pressable, StyleSheet, Text, TextInput, View} from 'react-native';
import {api} from '../../api/client';
import type {PlaceSuggestion} from '../../api/types';
import {borderRadius, colors} from '../../theme/colors';

export function PlacePickerField({
  value,
  onChangeText,
  onSelectPlace,
  placeholder,
  style,
}: {
  value: string;
  onChangeText: (text: string) => void;
  onSelectPlace?: (place: PlaceSuggestion) => void;
  placeholder?: string;
  style?: object;
}) {
  const [results, setResults] = useState<PlaceSuggestion[]>([]);
  const [open, setOpen] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleChange = (text: string) => {
    onChangeText(text);
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }
    if (text.trim().length < 2) {
      setResults([]);
      setOpen(false);
      return;
    }
    timerRef.current = setTimeout(async () => {
      try {
        const list = await api.searchPlaces(text.trim());
        setResults(list);
        setOpen(list.length > 0);
      } catch {
        setResults([]);
      }
    }, 250);
  };

  return (
    <View>
      <TextInput
        style={[styles.input, style]}
        value={value}
        onChangeText={handleChange}
        placeholder={placeholder ?? 'Birth Place / City (type to search)'}
        placeholderTextColor={colors.textMuted}
      />
      {open && results.length > 0 ? (
        <View style={styles.dropdown}>
          {results.map(item => (
            <Pressable
              key={item.displayName}
              style={styles.option}
              onPress={() => {
                onChangeText(item.displayName);
                onSelectPlace?.(item);
                setOpen(false);
              }}>
              <Text style={styles.optionText}>📍 {item.displayName}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  input: {
    borderWidth: 1,
    borderColor: '#e2d5c8',
    borderRadius: borderRadius.sm,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#2c1810',
    backgroundColor: '#f6efe6',
  },
  dropdown: {
    marginTop: 4,
    borderWidth: 1,
    borderColor: '#e2d5c8',
    borderRadius: borderRadius.sm,
    backgroundColor: '#fffaf5',
    overflow: 'hidden',
  },
  option: {
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: '#f0e4d7',
  },
  optionText: {fontSize: 13, color: '#2c1810', fontWeight: '600'},
});
