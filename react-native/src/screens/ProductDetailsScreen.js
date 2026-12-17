import React, { useCallback, useState } from 'react';
import {
  Alert,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { deleteProduct, fetchProductById } from '../services/productService';
import { getErrorMessage } from '../services/api';
import LoadingState from '../components/LoadingState';
import StatusBadge from '../components/StatusBadge';
import AppButton from '../components/AppButton';
import { colors } from '../utils/theme';
import { formatCurrency, formatShortDate } from '../utils/formatters';

export default function ProductDetailsScreen() {
  const route = useRoute();
  const navigation = useNavigation();
  const { productId } = route.params;

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');

  const loadProduct = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchProductById(productId);
      setProduct(data);
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load product details.'));
    } finally {
      setLoading(false);
    }
  }, [productId]);

  useFocusEffect(
    useCallback(() => {
      loadProduct();
    }, [loadProduct])
  );

  function confirmDelete() {
    Alert.alert(
      'Delete product',
      `Are you sure you want to delete "${product?.name}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            setDeleting(true);
            try {
              await deleteProduct(productId);
              navigation.goBack();
            } catch (err) {
              Alert.alert('Error', getErrorMessage(err, 'Delete failed.'));
              setDeleting(false);
            }
          },
        },
      ]
    );
  }

  if (loading && !product) {
    return <LoadingState message="Loading product..." />;
  }

  if (error || !product) {
    return (
      <View style={styles.centerError}>
        <Text style={styles.errorText}>{error || 'Product not found.'}</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.imageCard}>
        {product.image ? (
          <Image source={{ uri: product.image }} style={styles.image} />
        ) : (
          <View style={styles.imagePlaceholder}>
            <Ionicons name="image-outline" size={40} color={colors.textMuted} />
          </View>
        )}
      </View>

      <View style={styles.card}>
        <View style={styles.titleRow}>
          <View style={styles.titleWrap}>
            <Text style={styles.idText}>{product.id}</Text>
            <Text style={styles.name}>{product.name}</Text>
          </View>
          <StatusBadge status={product.status} />
        </View>

        <Text style={styles.description}>
          {product.description || 'No description provided.'}
        </Text>

        <View style={styles.metaGrid}>
          <View style={styles.metaItem}>
            <Text style={styles.metaLabel}>SKU Code</Text>
            <Text style={styles.metaValue}>{product.sku}</Text>
          </View>
          <View style={styles.metaItem}>
            <Text style={styles.metaLabel}>Category</Text>
            <Text style={styles.metaValue}>{product.categoryName}</Text>
          </View>
          <View style={styles.metaItem}>
            <Text style={styles.metaLabel}>Price</Text>
            <Text style={styles.metaValue}>{formatCurrency(product.price)}</Text>
          </View>
          <View style={styles.metaItem}>
            <Text style={styles.metaLabel}>Available Stock</Text>
            <Text style={styles.metaValue}>{product.quantity} units</Text>
          </View>
          <View style={styles.metaItem}>
            <Text style={styles.metaLabel}>Updated</Text>
            <Text style={styles.metaValue}>
              {formatShortDate(product.updatedAt)}
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.actions}>
        <AppButton
          title="Edit Product"
          variant="secondary"
          style={styles.actionBtn}
          onPress={() =>
            navigation.navigate('EditProduct', { productId: product.id })
          }
        />
        <AppButton
          title="Delete Product"
          variant="danger"
          loading={deleting}
          style={styles.actionBtn}
          onPress={confirmDelete}
        />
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
  imageCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    padding: 12,
    alignItems: 'center',
    marginBottom: 14,
  },
  image: {
    width: '100%',
    height: 220,
    borderRadius: 8,
    resizeMode: 'cover',
  },
  imagePlaceholder: {
    width: '100%',
    height: 180,
    borderRadius: 8,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    padding: 16,
    marginBottom: 14,
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 10,
  },
  titleWrap: {
    flex: 1,
  },
  idText: {
    fontSize: 12,
    color: colors.textMuted,
  },
  name: {
    marginTop: 2,
    fontSize: 19,
    fontWeight: '700',
    color: colors.text,
  },
  description: {
    marginTop: 12,
    fontSize: 14,
    lineHeight: 20,
    color: '#334155',
  },
  metaGrid: {
    marginTop: 16,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
  },
  metaItem: {
    width: '46%',
  },
  metaLabel: {
    fontSize: 11,
    color: colors.textMuted,
  },
  metaValue: {
    marginTop: 2,
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
  },
  actionBtn: {
    flex: 1,
  },
  centerError: {
    flex: 1,
    padding: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorText: {
    color: colors.danger,
    fontSize: 14,
  },
});
