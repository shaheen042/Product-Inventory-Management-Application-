import React from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import StatusBadge from './StatusBadge';
import { colors } from '../utils/theme';
import { formatCurrency } from '../utils/formatters';

export default function ProductCard({ product, onPress }) {
  return (
    <TouchableOpacity
      activeOpacity={0.75}
      onPress={onPress}
      style={styles.card}
    >
      <View style={styles.row}>
        {product.image ? (
          <Image source={{ uri: product.image }} style={styles.thumb} />
        ) : (
          <View style={[styles.thumb, styles.thumbPlaceholder]}>
            <Ionicons name="image-outline" size={20} color={colors.textMuted} />
          </View>
        )}

        <View style={styles.info}>
          <View style={styles.headerRow}>
            <Text style={styles.name} numberOfLines={1}>
              {product.name}
            </Text>
            <StatusBadge status={product.status} />
          </View>
          <Text style={styles.meta}>
            {product.sku} · {product.categoryName}
          </Text>
          <View style={styles.bottomRow}>
            <Text style={styles.price}>{formatCurrency(product.price)}</Text>
            <Text
              style={[
                styles.stock,
                product.quantity <= 10 && styles.lowStock,
              ]}
            >
              {product.quantity} in stock
            </Text>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    padding: 12,
    marginBottom: 10,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  thumb: {
    width: 60,
    height: 60,
    borderRadius: 8,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: colors.border,
  },
  thumbPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  info: {
    flex: 1,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  name: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
  },
  meta: {
    marginTop: 2,
    fontSize: 12,
    color: colors.textMuted,
  },
  bottomRow: {
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  price: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
  stock: {
    fontSize: 12,
    fontWeight: '500',
    color: colors.textMuted,
  },
  lowStock: {
    color: colors.warning,
    fontWeight: '600',
  },
});
