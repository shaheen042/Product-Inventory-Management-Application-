import React, { useCallback, useMemo } from 'react';
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { fetchInventoryOverview } from '../services/inventoryService';
import { useApiResource } from '../hooks/useApiResource';
import StatCard from '../components/StatCard';
import StatusBadge from '../components/StatusBadge';
import LoadingState from '../components/LoadingState';
import { colors } from '../utils/theme';
import { formatCurrency } from '../utils/formatters';

export default function DashboardScreen() {
  const navigation = useNavigation();
  const { data, loading, refreshing, error, reload } = useApiResource(
    fetchInventoryOverview
  );

  useFocusEffect(
    useCallback(() => {
      reload(true);
    }, [reload])
  );

  const recentProducts = useMemo(() => {
    if (!data?.products) return [];
    return [...data.products]
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 4);
  }, [data]);

  if (loading && !data) {
    return <LoadingState message="Loading dashboard..." />;
  }

  const summary = data?.summary || {};
  const lowStock = data?.lowStockProducts || [];

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={() => reload(true)} />
      }
    >
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.title}>Dashboard</Text>
          <Text style={styles.subtitle}>Stock & catalog overview</Text>
        </View>
      </View>

      {error ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}

      <View style={styles.grid}>
        <StatCard
          title="Total Products"
          value={summary.totalProducts ?? 0}
          subtitle={`${summary.activeCount ?? 0} active`}
          icon="cube-outline"
          tone="primary"
        />
        <StatCard
          title="Categories"
          value={summary.totalCategories ?? 0}
          subtitle="Product groups"
          icon="pricetags-outline"
          tone="neutral"
        />
        <StatCard
          title="Inventory Items"
          value={summary.totalItems ?? 0}
          subtitle="Total units"
          icon="layers-outline"
          tone="success"
        />
        <StatCard
          title="Low Stock"
          value={summary.lowStockCount ?? 0}
          subtitle="10 units or less"
          icon="alert-circle-outline"
          tone="warning"
        />
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Inventory Summary</Text>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Estimated Stock Value</Text>
          <Text style={styles.summaryValue}>
            {formatCurrency(summary.totalValue ?? 0)}
          </Text>
        </View>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Active / Inactive SKUs</Text>
          <Text style={styles.summaryValue}>
            {summary.activeCount ?? 0} / {summary.inactiveCount ?? 0}
          </Text>
        </View>
      </View>

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Recent Products</Text>
          <TouchableOpacity
            onPress={() => navigation.navigate('ProductsTab')}
          >
            <Text style={styles.link}>View all</Text>
          </TouchableOpacity>
        </View>
        {recentProducts.length === 0 ? (
          <Text style={styles.emptyText}>No products available.</Text>
        ) : (
          recentProducts.map((item) => (
            <TouchableOpacity
              key={item.id}
              style={styles.listRow}
              onPress={() =>
                navigation.navigate('ProductsTab', {
                  screen: 'ProductDetails',
                  params: { productId: item.id },
                })
              }
            >
              <View style={styles.listLeft}>
                <Text style={styles.listTitle} numberOfLines={1}>
                  {item.name}
                </Text>
                <Text style={styles.listSub}>
                  {item.sku} · {item.categoryName}
                </Text>
              </View>
              <View style={styles.listRight}>
                <Text style={styles.listTitle}>{formatCurrency(item.price)}</Text>
                <Text style={styles.listSub}>{item.quantity} qty</Text>
              </View>
            </TouchableOpacity>
          ))
        )}
      </View>

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Low Stock Watchlist</Text>
          <TouchableOpacity
            onPress={() => navigation.navigate('InventoryTab')}
          >
            <Text style={styles.link}>Adjust</Text>
          </TouchableOpacity>
        </View>
        {lowStock.length === 0 ? (
          <Text style={styles.emptyText}>All products are well stocked.</Text>
        ) : (
          lowStock.map((item) => (
            <View key={item.id} style={styles.listRow}>
              <View style={styles.listLeft}>
                <Text style={styles.listTitle} numberOfLines={1}>
                  {item.name}
                </Text>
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
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  content: {
    padding: 16,
    paddingBottom: 28,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: colors.text,
  },
  subtitle: {
    fontSize: 13,
    color: colors.textMuted,
    marginTop: 2,
  },
  signOutBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  signOutText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textMuted,
  },
  errorBox: {
    backgroundColor: colors.dangerSoft,
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 8,
    padding: 12,
    marginBottom: 14,
  },
  errorText: {
    fontSize: 13,
    color: colors.danger,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 16,
  },
  section: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    padding: 14,
    marginBottom: 14,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 6,
  },
  link: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.primary,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  summaryLabel: {
    fontSize: 13,
    color: colors.textMuted,
  },
  summaryValue: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    gap: 10,
  },
  listLeft: {
    flex: 1,
  },
  listRight: {
    alignItems: 'flex-end',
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
  emptyText: {
    fontSize: 13,
    color: colors.textMuted,
    paddingVertical: 6,
  },
});
