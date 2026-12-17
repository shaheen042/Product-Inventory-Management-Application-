import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../utils/theme';

const PALETTES = {
  ACTIVE: { bg: colors.successSoft, text: colors.success, border: '#A7F3D0' },
  INACTIVE: { bg: '#F1F5F9', text: colors.textMuted, border: colors.border },
  LOW: { bg: colors.warningSoft, text: colors.warning, border: '#FDE68A' },
  OUT: { bg: colors.dangerSoft, text: colors.danger, border: '#FECACA' },
  ADD: { bg: colors.successSoft, text: colors.success, border: '#A7F3D0' },
  REDUCE: { bg: colors.dangerSoft, text: colors.danger, border: '#FECACA' },
};

export default function StatusBadge({ status, label }) {
  const key = String(status || '').toUpperCase();
  const palette = PALETTES[key] || PALETTES.INACTIVE;

  return (
    <View
      style={[
        styles.badge,
        { backgroundColor: palette.bg, borderColor: palette.border },
      ]}
    >
      <Text style={[styles.text, { color: palette.text }]}>
        {label || status}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  text: {
    fontSize: 11,
    fontWeight: '600',
  },
});
