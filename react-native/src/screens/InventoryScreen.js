import React, { useCallback, useMemo, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import {
  adjustInventoryStock,
  fetchInventoryOverview,
} from '../services/inventoryService';
import { getErrorMessage } from '../services/api';
import { useApiResource } from '../hooks/useApiResource';
import StatusBadge from '../components/StatusBadge';
import LoadingState from '../components/LoadingState';
import AppInput from '../components/AppInput';
import AppButton from '../components/AppButton';
import { colors } from '../utils/theme';
import { formatShortDate } from '../utils/formatters';

export default function InventoryScreen() {
  const { data, loading, refreshing, error, reload } = useApiResource(
    fetchInventoryOverview
  );

  const [selectedId, setSelectedId] = useState('');
  const [type, setType] = useState('ADD');
  const [quantity, setQuantity] = useState('1');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useFocusEffect(
    useCallback(() => {
      reload(true);
    }, [reload])
  );

  const products = data?.products || [];
  const lowStock = data?.lowStockProducts || [];
  const movements = data?.movements || [];

  const selectedProduct = useMemo(() => {
    if (!products.length) return null;
    return products.find((p) => p.id === selectedId) || products[0];
  }, [products, selectedId]);

  async function handleAdjust() {
    if (!selectedProduct) {
      Alert.alert('Select a product', 'Please choose a product first.');
      return;
    }

    const amount = Number(quantity);
    if (Number.isNaN(amount) || amount <= 0 || !Number.isInteger(amount)) {
      Alert.alert('Invalid quantity', 'Enter a positive whole number.');
      return;
    }

    if (type === 'REDUCE' && selectedProduct.quantity - amount < 0) {
      Alert.alert(
        'Insufficient stock',
        `Cannot reduce by ${amount}. Available stock is ${selectedProduct.quantity}.`
      );
      return;
    }

    setSubmitting(true);
    try {
      await adjustInventoryStock({
        productId: selectedProduct.id,
        type,
        quantity: amount,
        reason,
      });
      Alert.alert(
        'Stock updated',
        `${type === 'ADD' ? 'Added' : 'Reduced'} ${amount} units for ${selectedProduct.sku}.`
      );
      setQuantity('1');
      setReason('');
      await reload(true);
    } catch (err) {
      Alert.alert('Error', getErrorMessage(err, 'Stock adjustment failed.'));
    } finally {
      setSubmitting(false);
    }
  }

  if (loading && !data) {
    return <LoadingState message="Loading inventory..." />;
  }

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        style={styles.flex}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => reload(true)} />
        }
      >
        {error ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Adjust Stock</Text>
          <Text style={styles.label}>Select Product</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.productChips}
          >
            {products.map((p) => {
              const active = selectedProduct?.id === p.id;
              return (
                <TouchableOpacity
                  key={p.id}
                  onPress={() => setSelectedId(p.id)}
                  style={[styles.chip, active && styles.chipActive]}
                >
                  <Text
                    style={[styles.chipText, active && styles.chipTextActive]}
                    numberOfLines={1}
                  >
                    {p.sku} · {p.name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {selectedProduct ? (
            <View style={styles.stockInfo}>
              <View>
                <Text style={styles.stockLabel}>SKU</Text>
                <Text style={styles.stockValue}>{selectedProduct.sku}</Text>
              </View>
              <View>
                <Text style={styles.stockLabel}>Available Stock</Text>
                <Text style={styles.stockValue}>
                  {selectedProduct.quantity} units
                </Text>
              </View>
            </View>
          ) : null}

          <View style={styles.typeRow}>
            <TouchableOpacity
              onPress={() => setType('ADD')}
              style={[styles.typeBtn, type === 'ADD' && styles.typeAddActive]}
            >
              <Text
                style={[
                  styles.typeText,
                  type === 'ADD' && styles.typeAddText,
                ]}
              >
                + Add Stock
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setType('REDUCE')}
              style={[
                styles.typeBtn,
                type === 'REDUCE' && styles.typeReduceActive,
              ]}
            >
              <Text
                style={[
                  styles.typeText,
                  type === 'REDUCE' && styles.typeReduceText,
                ]}
              >
                - Reduce Stock
              </Text>
            </TouchableOpacity>
          </View>

          <AppInput
            label="Quantity"
            required
            value={quantity}
            onChangeText={setQuantity}
            keyboardType="number-pad"
            placeholder="1"
          />

          <AppInput
            label="Reason / Reference"
            value={reason}
            onChangeText={setReason}
            placeholder="e.g. Restock PO #415"
          />

          <AppButton
            title="Apply Stock Adjustment"
            loading={submitting}
            onPress={handleAdjust}
          />
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>
            Low Stock Products ({lowStock.length})
          </Text>
          {lowStock.length === 0 ? (
            <Text style={styles.emptyText}>No low-stock products.</Text>
          ) : (
            lowStock.map((item) => (
              <View key={item.id} style={styles.listRow}>
                <View style={styles.listLeft}>
                  <Text style={styles.listTitle}>{item.name}</Text>
                  <Text style={styles.listSub}>{item.sku}</Text>
                </View>
                <StatusBadge
                  status={item.quantity === 0 ? 'OUT' : 'LOW'}
                  label={`${item.quantity} left`}
                />
              </View>
            ))
          )}
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Stock Movement History</Text>
          {movements.length === 0 ? (
            <Text style={styles.emptyText}>No stock movements recorded.</Text>
          ) : (
            movements.map((mov) => (
              <View key={mov.id} style={styles.listRow}>
                <View style={styles.listLeft}>
                  <Text style={styles.listTitle}>{mov.productName}</Text>
                  <Text style={styles.listSub}>
                    {mov.sku} · {mov.previousStock} → {mov.newStock} ·{' '}
                    {formatShortDate(mov.createdAt)}
                  </Text>
                  <Text style={styles.reasonText}>{mov.reason}</Text>
                </View>
                <StatusBadge
                  status={mov.type}
                  label={
                    mov.type === 'ADD'
                      ? `+${mov.quantity}`
                      : `-${mov.quantity}`
                  }
                />
              </View>
            ))
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  content: {
    padding: 16,
    paddingBottom: 30,
  },
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    padding: 14,
    marginBottom: 14,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 10,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 6,
  },
  productChips: {
    gap: 8,
    paddingBottom: 12,
  },
  chip: {
    maxWidth: 220,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.bg,
  },
  chipActive: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.primary,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textMuted,
  },
  chipTextActive: {
    color: colors.primary,
  },
  stockInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    padding: 12,
    marginBottom: 14,
  },
  stockLabel: {
    fontSize: 11,
    color: colors.textMuted,
  },
  stockValue: {
    marginTop: 2,
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
  typeRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 14,
  },
  typeBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  typeAddActive: {
    backgroundColor: colors.successSoft,
    borderColor: colors.success,
  },
  typeReduceActive: {
    backgroundColor: colors.dangerSoft,
    borderColor: colors.danger,
  },
  typeText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textMuted,
  },
  typeAddText: {
    color: colors.success,
  },
  typeReduceText: {
    color: colors.danger,
  },
  listRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    gap: 10,
  },
  listLeft: {
    flex: 1,
  },
  listTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
  },
  listSub: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 2,
  },
  reasonText: {
    fontSize: 12,
    color: '#475569',
    marginTop: 2,
  },
  emptyText: {
    fontSize: 13,
    color: colors.textMuted,
  },
  errorBox: {
    backgroundColor: colors.dangerSoft,
    borderRadius: 8,
    padding: 10,
    marginBottom: 12,
  },
  errorText: {
    fontSize: 13,
    color: colors.danger,
  },
});
