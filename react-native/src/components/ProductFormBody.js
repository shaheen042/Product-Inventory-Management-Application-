import React from 'react';
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import AppInput from './AppInput';
import AppButton from './AppButton';
import { colors } from '../utils/theme';

export default function ProductFormBody({
  values,
  errors,
  categories,
  apiError,
  submitting,
  submitLabel,
  onChange,
  onSubmit,
}) {
  async function handlePickImage() {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert(
        'Permission needed',
        'Please allow photo library access to upload a product image.'
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.7,
      base64: true,
    });

    if (!result.canceled && result.assets?.[0]) {
      const asset = result.assets[0];
      if (asset.base64) {
        const mime = asset.mimeType || 'image/jpeg';
        onChange('image', `data:${mime};base64,${asset.base64}`);
      } else if (asset.uri) {
        onChange('image', asset.uri);
      }
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        {apiError ? (
          <View style={styles.errorBanner}>
            <Text style={styles.errorBannerText}>{apiError}</Text>
          </View>
        ) : null}

        <AppInput
          label="Product Name"
          required
          value={values.name}
          onChangeText={(v) => onChange('name', v)}
          error={errors.name}
          placeholder="e.g. boAt Rockerz 255 Pro+ Neckband"
        />

        <AppInput
          label="SKU Code"
          required
          value={values.sku}
          onChangeText={(v) => onChange('sku', v)}
          error={errors.sku}
          autoCapitalize="characters"
          placeholder="e.g. ELEC-1021"
        />

        <View style={styles.fieldGroup}>
          <Text style={styles.label}>
            Category <Text style={styles.req}>*</Text>
          </Text>
          <View style={styles.chipsWrap}>
            {categories.map((cat) => {
              const selected = values.categoryId === cat.id;
              return (
                <TouchableOpacity
                  key={cat.id}
                  onPress={() => onChange('categoryId', cat.id)}
                  style={[styles.chip, selected && styles.chipActive]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      selected && styles.chipTextActive,
                    ]}
                  >
                    {cat.name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
          {errors.categoryId ? (
            <Text style={styles.errorText}>{errors.categoryId}</Text>
          ) : null}
        </View>

        <View style={styles.row}>
          <View style={styles.half}>
            <AppInput
              label="Price (INR)"
              required
              value={values.price}
              onChangeText={(v) => onChange('price', v)}
              error={errors.price}
              keyboardType="decimal-pad"
              placeholder="0.00"
            />
          </View>
          <View style={styles.half}>
            <AppInput
              label="Quantity"
              required
              value={values.quantity}
              onChangeText={(v) => onChange('quantity', v)}
              error={errors.quantity}
              keyboardType="number-pad"
              placeholder="0"
            />
          </View>
        </View>

        <AppInput
          label="Description"
          value={values.description}
          onChangeText={(v) => onChange('description', v)}
          multiline
          placeholder="Product specifications or notes..."
        />

        <AppInput
          label="Image URL"
          value={values.image.startsWith('data:') ? '' : values.image}
          onChangeText={(v) => onChange('image', v)}
          autoCapitalize="none"
          keyboardType="url"
          placeholder={
            values.image.startsWith('data:')
              ? 'Uploaded photo from device'
              : 'https://...'
          }
        />

        <View style={styles.uploadRow}>
          <TouchableOpacity
            onPress={handlePickImage}
            style={styles.uploadBtn}
            activeOpacity={0.75}
          >
            <Ionicons name="cloud-upload-outline" size={18} color={colors.text} />
            <Text style={styles.uploadText}>Upload photo from device</Text>
          </TouchableOpacity>
          {values.image ? (
            <TouchableOpacity
              onPress={() => onChange('image', '')}
              style={styles.clearBtn}
            >
              <Text style={styles.clearText}>Remove</Text>
            </TouchableOpacity>
          ) : null}
        </View>

        {values.image ? (
          <View style={styles.previewBox}>
            <Image source={{ uri: values.image }} style={styles.previewImg} />
            <Text style={styles.previewLabel}>
              {values.image.startsWith('data:')
                ? 'Uploaded from device'
                : 'Image preview'}
            </Text>
          </View>
        ) : null}

        <View style={styles.fieldGroup}>
          <Text style={styles.label}>Status</Text>
          <View style={styles.row}>
            {['ACTIVE', 'INACTIVE'].map((st) => {
              const selected = values.status === st;
              return (
                <TouchableOpacity
                  key={st}
                  onPress={() => onChange('status', st)}
                  style={[styles.statusBtn, selected && styles.statusBtnActive]}
                >
                  <Text
                    style={[
                      styles.statusText,
                      selected && styles.statusTextActive,
                    ]}
                  >
                    {st}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        <AppButton
          title={submitLabel}
          loading={submitting}
          onPress={onSubmit}
          style={styles.submitBtn}
        />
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
    paddingBottom: 32,
  },
  errorBanner: {
    backgroundColor: colors.dangerSoft,
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 8,
    padding: 10,
    marginBottom: 14,
  },
  errorBannerText: {
    fontSize: 13,
    color: colors.danger,
  },
  fieldGroup: {
    marginBottom: 14,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 6,
  },
  req: {
    color: colors.danger,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  chipActive: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.primary,
  },
  chipText: {
    fontSize: 13,
    color: colors.textMuted,
    fontWeight: '500',
  },
  chipTextActive: {
    color: colors.primary,
    fontWeight: '600',
  },
  errorText: {
    marginTop: 4,
    fontSize: 12,
    color: colors.danger,
  },
  row: {
    flexDirection: 'row',
    gap: 10,
  },
  half: {
    flex: 1,
  },
  statusBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
  },
  statusBtnActive: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.primary,
  },
  statusText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textMuted,
  },
  statusTextActive: {
    color: colors.primary,
  },
  submitBtn: {
    marginTop: 8,
  },
  uploadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 14,
  },
  uploadBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: colors.surface,
  },
  uploadText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.text,
  },
  clearBtn: {
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  clearText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.danger,
  },
  previewBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    marginBottom: 14,
  },
  previewImg: {
    width: 52,
    height: 52,
    borderRadius: 6,
    backgroundColor: '#F1F5F9',
  },
  previewLabel: {
    fontSize: 12,
    color: colors.textMuted,
  },
});
