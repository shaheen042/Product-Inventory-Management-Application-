import React, { useCallback, useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  Modal,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import {
  createCategory,
  deleteCategory,
  fetchCategories,
  updateCategory,
} from '../services/categoryService';
import { getErrorMessage } from '../services/api';
import { useApiResource } from '../hooks/useApiResource';
import StatusBadge from '../components/StatusBadge';
import LoadingState from '../components/LoadingState';
import EmptyState from '../components/EmptyState';
import AppInput from '../components/AppInput';
import AppButton from '../components/AppButton';
import { colors } from '../utils/theme';

export default function CategoryListScreen() {
  const { data, loading, refreshing, error, reload } =
    useApiResource(fetchCategories);

  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState('ACTIVE');
  const [nameError, setNameError] = useState('');
  const [saving, setSaving] = useState(false);

  useFocusEffect(
    useCallback(() => {
      reload(true);
    }, [reload])
  );

  const filtered = useMemo(() => {
    const list = data || [];
    const term = search.trim().toLowerCase();
    if (!term) return list;
    return list.filter(
      (c) =>
        c.name.toLowerCase().includes(term) ||
        (c.description || '').toLowerCase().includes(term)
    );
  }, [data, search]);

  function openAdd() {
    setEditing(null);
    setName('');
    setDescription('');
    setStatus('ACTIVE');
    setNameError('');
    setModalOpen(true);
  }

  function openEdit(cat) {
    setEditing(cat);
    setName(cat.name);
    setDescription(cat.description || '');
    setStatus(cat.status || 'ACTIVE');
    setNameError('');
    setModalOpen(true);
  }

  async function handleSave() {
    if (!name.trim()) {
      setNameError('Category name is required.');
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        await updateCategory(editing.id, { name, description, status });
      } else {
        await createCategory({ name, description, status });
      }
      setModalOpen(false);
      await reload(true);
    } catch (err) {
      Alert.alert('Error', getErrorMessage(err, 'Unable to save category.'));
    } finally {
      setSaving(false);
    }
  }

  function confirmDelete(cat) {
    Alert.alert('Delete category', `Remove "${cat.name}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteCategory(cat.id);
            await reload(true);
          } catch (err) {
            Alert.alert(
              'Cannot delete',
              getErrorMessage(err, 'Failed to delete category.')
            );
          }
        },
      },
    ]);
  }

  if (loading && !data) {
    return <LoadingState message="Loading categories..." />;
  }

  return (
    <View style={styles.container}>
      <View style={styles.topBar}>
        <View style={styles.searchBox}>
          <Ionicons name="search-outline" size={18} color={colors.textMuted} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search categories..."
            placeholderTextColor="#94A3B8"
            style={styles.searchInput}
          />
        </View>
        <TouchableOpacity style={styles.addBtn} onPress={openAdd}>
          <Ionicons name="add" size={22} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      {error ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => reload(true)} />
        }
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={styles.cardTop}>
              <View style={styles.cardTitleWrap}>
                <Text style={styles.catName}>{item.name}</Text>
                <Text style={styles.catId}>{item.id}</Text>
              </View>
              <StatusBadge status={item.status} />
            </View>
            {item.description ? (
              <Text style={styles.catDesc}>{item.description}</Text>
            ) : null}
            <View style={styles.cardActions}>
              <TouchableOpacity onPress={() => openEdit(item)}>
                <Text style={styles.editLink}>Edit</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => confirmDelete(item)}>
                <Text style={styles.deleteLink}>Delete</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
        ListEmptyComponent={
          <EmptyState
            title="No categories"
            description="Add a category to organize products."
            icon="pricetags-outline"
          />
        }
      />

      <Modal visible={modalOpen} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>
              {editing ? 'Edit Category' : 'Add Category'}
            </Text>

            <AppInput
              label="Category Name"
              required
              value={name}
              onChangeText={(v) => {
                setName(v);
                setNameError('');
              }}
              error={nameError}
              placeholder="e.g. Peripherals"
            />

            <AppInput
              label="Description"
              value={description}
              onChangeText={setDescription}
              multiline
              placeholder="Optional description"
            />

            <View style={styles.statusRow}>
              {['ACTIVE', 'INACTIVE'].map((st) => (
                <TouchableOpacity
                  key={st}
                  onPress={() => setStatus(st)}
                  style={[
                    styles.statusOption,
                    status === st && styles.statusOptionActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.statusOptionText,
                      status === st && styles.statusOptionTextActive,
                    ]}
                  >
                    {st}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.modalActions}>
              <AppButton
                title="Cancel"
                variant="secondary"
                style={styles.modalBtn}
                onPress={() => setModalOpen(false)}
              />
              <AppButton
                title={editing ? 'Save' : 'Create'}
                loading={saving}
                style={styles.modalBtn}
                onPress={handleSave}
              />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 16,
    paddingBottom: 10,
  },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    paddingHorizontal: 10,
    height: 42,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: colors.text,
  },
  addBtn: {
    width: 42,
    height: 42,
    borderRadius: 8,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  list: {
    paddingHorizontal: 16,
    paddingBottom: 24,
  },
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    padding: 14,
    marginBottom: 10,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  cardTitleWrap: {
    flex: 1,
  },
  catName: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
  },
  catId: {
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 2,
  },
  catDesc: {
    marginTop: 8,
    fontSize: 13,
    color: '#475569',
  },
  cardActions: {
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 18,
  },
  editLink: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.primary,
  },
  deleteLink: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.danger,
  },
  errorBox: {
    marginHorizontal: 16,
    marginBottom: 10,
    padding: 10,
    borderRadius: 8,
    backgroundColor: colors.dangerSoft,
  },
  errorText: {
    fontSize: 13,
    color: colors.danger,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 18,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 14,
  },
  statusRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16,
  },
  statusOption: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  statusOptionActive: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.primary,
  },
  statusOptionText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textMuted,
  },
  statusOptionTextActive: {
    color: colors.primary,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
  },
  modalBtn: {
    flex: 1,
  },
});
