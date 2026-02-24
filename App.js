import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Image,
  FlatList,
  Modal,
  Alert,
  StatusBar,
  Platform,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { initStorage, saveRecord, loadRecords, deleteRecord, clearAllData } from './src/services/storage';
import LockScreen from './src/LockScreen';
import SecureImage from './src/components/SecureImage';

const CATEGORIES = [
  { id: 'prescription', name: '💊 Prescription', color: '#e3f2fd', text: '#1565c0' },
  { id: 'report', name: '🧪 Lab Report', color: '#e8f5e9', text: '#2e7d32' },
  { id: 'vaccine', name: '💉 Vaccine', color: '#fff3e0', text: '#ef6c00' },
  { id: 'bill', name: '📄 Bill', color: '#f3e5f5', text: '#7b1fa2' },
];

export default function App() {
  const [isLocked, setIsLocked] = useState(true);
  const [records, setRecords] = useState([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState(CATEGORIES[0]);
  const [title, setTitle] = useState('');
  const [doctor, setDoctor] = useState('');
  const [viewRecord, setViewRecord] = useState(null);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    initApp();
  }, []);

  const initApp = async () => {
    await initStorage();
    if (!isLocked) {
      loadData();
    }
  };

  // Load data only after unlock
  useEffect(() => {
    if (!isLocked) {
      loadData();
    }
  }, [isLocked]);

  const loadData = async () => {
    const data = await loadRecords();
    setRecords(data);
  };

  const pickImage = async (useCamera = false) => {
    try {
      let result;
      if (useCamera) {
        const permission = await ImagePicker.requestCameraPermissionsAsync();
        if (!permission.granted) {
          Alert.alert('Permission needed', 'Camera access is required to scan documents');
          return;
        }
        result = await ImagePicker.launchCameraAsync({
          quality: 0.7,
        });
      } else {
        result = await ImagePicker.launchImageLibraryAsync({
          quality: 0.7,
        });
      }

      if (!result.canceled) {
        setSelectedImage(result.assets[0].uri);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to pick image');
    }
  };

  const handleSave = async () => {
    if (!title || !doctor || !selectedImage) {
      Alert.alert('Missing Fields', 'Please fill title, doctor and attach an image');
      return;
    }

    try {
      await saveRecord({
        title,
        doctor,
        category: selectedCategory.id,
        imageUri: selectedImage,
      });

      setShowAddModal(false);
      resetForm();
      loadData();
      Alert.alert('Success', 'Record saved successfully');
    } catch (error) {
      console.error(error);
      Alert.alert('Error', 'Failed to save record');
    }
  };

  const handleDelete = async (id) => {
    Alert.alert(
      'Delete Record',
      'Are you sure you want to delete this record?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            await deleteRecord(id);
            if (viewRecord?.id === id) setViewRecord(null);
            loadData();
          }
        }
      ]
    );
  };

  const resetForm = () => {
    setTitle('');
    setDoctor('');
    setSelectedImage(null);
    setSelectedCategory(CATEGORIES[0]);
  };

  const filteredRecords = filter === 'all'
    ? records
    : records.filter(r => r.category === filter);

  if (isLocked) {
    return <LockScreen onUnlock={() => setIsLocked(false)} />;
  }

  const AddRecordModal = () => (
    <Modal visible={showAddModal} animationType="slide">
      <View style={styles.modalContainer}>
        <View style={styles.modalHeader}>
          <Text style={styles.modalTitle}>New Medical Record</Text>
          <TouchableOpacity onPress={() => setShowAddModal(false)}>
            <Text style={styles.closeButton}>Cancel</Text>
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.formContainer}>
          <Text style={styles.label}>Record Title</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. Fever Prescription"
            value={title}
            onChangeText={setTitle}
          />

          <Text style={styles.label}>Doctor / Hospital / Lab</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. Dr. Sharma / Apollo Clinic"
            value={doctor}
            onChangeText={setDoctor}
          />

          <Text style={styles.label}>Category</Text>
          <View style={styles.categoryGrid}>
            {CATEGORIES.map(cat => (
              <TouchableOpacity
                key={cat.id}
                style={[
                  styles.categoryChip,
                  selectedCategory.id === cat.id && styles.selectedChip,
                  { backgroundColor: selectedCategory.id === cat.id ? '#00796b' : cat.color }
                ]}
                onPress={() => setSelectedCategory(cat)}
              >
                <Text style={[
                  styles.categoryText,
                  { color: selectedCategory.id === cat.id ? '#fff' : cat.text }
                ]}>
                  {cat.name}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.label}>Document</Text>
          {selectedImage ? (
            <View style={styles.imagePreviewContainer}>
              <Image source={{ uri: selectedImage }} style={styles.imagePreview} />
              <TouchableOpacity
                style={styles.removeImage}
                onPress={() => setSelectedImage(null)}
              >
                <Text style={styles.removeImageText}>✕</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.attachButtons}>
              <TouchableOpacity
                style={[styles.attachButton, styles.cameraButton]}
                onPress={() => pickImage(true)}
              >
                <Text style={styles.attachButtonText}>📷 Take Photo</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.attachButton, styles.galleryButton]}
                onPress={() => pickImage(false)}
              >
                <Text style={[styles.attachButtonText, { color: '#00796b' }]}>🖼️ Gallery</Text>
              </TouchableOpacity>
            </View>
          )}
        </ScrollView>

        <TouchableOpacity style={styles.saveButton} onPress={handleSave}>
          <Text style={styles.saveButtonText}>Save Record</Text>
        </TouchableOpacity>
      </View>
    </Modal>
  );

  const ViewRecordModal = () => (
    <Modal visible={!!viewRecord} animationType="fade">
      <View style={styles.viewerContainer}>
        <View style={styles.viewerHeader}>
          <TouchableOpacity onPress={() => setViewRecord(null)}>
            <Text style={styles.closeButton}>Close</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => handleDelete(viewRecord.id)}>
            <Text style={[styles.closeButton, { color: '#d32f2f' }]}>Delete</Text>
          </TouchableOpacity>
        </View>

        {viewRecord && (
          <ScrollView>
            <SecureImage
              source={{ uri: viewRecord.imageUri }}
              style={styles.fullImage}
              resizeMode="contain"
            />
            <View style={styles.detailsCard}>
              <Text style={styles.detailTitle}>{viewRecord.title}</Text>
              <Text style={styles.detailDoctor}>👨‍⚕️ {viewRecord.doctor}</Text>
              <Text style={styles.detailDate}>📅 {new Date(viewRecord.date).toDateString()}</Text>
              <View style={[
                styles.categoryBadge,
                { backgroundColor: CATEGORIES.find(c => c.id === viewRecord.category)?.color }
              ]}>
                <Text style={{ color: CATEGORIES.find(c => c.id === viewRecord.category)?.text }}>
                  {CATEGORIES.find(c => c.id === viewRecord.category)?.name}
                </Text>
              </View>
            </View>
          </ScrollView>
        )}
      </View>
    </Modal>
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#004d40" />
      <AddRecordModal />
      <ViewRecordModal />

      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.appName}>🏥 VitalKeep</Text>
        <Text style={styles.appSubtitle}>Secure • Offline • Local</Text>
      </View>

      {/* Filters */}
      <View style={styles.filterContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <TouchableOpacity
            style={[styles.filterChip, filter === 'all' && styles.activeFilter]}
            onPress={() => setFilter('all')}
          >
            <Text style={[styles.filterText, filter === 'all' && styles.activeFilterText]}>All</Text>
          </TouchableOpacity>
          {CATEGORIES.map(cat => (
            <TouchableOpacity
              key={cat.id}
              style={[
                styles.filterChip,
                filter === cat.id && styles.activeFilter,
                { backgroundColor: filter === cat.id ? cat.text : '#f5f5f5' }
              ]}
              onPress={() => setFilter(cat.id)}
            >
              <Text style={[
                styles.filterText,
                { color: filter === cat.id ? '#fff' : '#666' }
              ]}>
                {cat.name}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* List */}
      <FlatList
        data={filteredRecords}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.listContainer}
        renderItem={({ item }) => {
          const cat = CATEGORIES.find(c => c.id === item.category);
          return (
            <TouchableOpacity
              style={styles.card}
              onPress={() => setViewRecord(item)}
            >
              <SecureImage source={{ uri: item.imageUri }} style={styles.cardThumb} />
              <View style={styles.cardContent}>
                <Text style={styles.cardTitle}>{item.title}</Text>
                <Text style={styles.cardDoctor}>{item.doctor}</Text>
                <Text style={styles.cardDate}>{new Date(item.date).toLocaleDateString()}</Text>
                <View style={[styles.miniBadge, { backgroundColor: cat.color }]}>
                  <Text style={{ color: cat.text, fontSize: 10 }}>{cat.name}</Text>
                </View>
              </View>
            </TouchableOpacity>
          );
        }}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={styles.emptyEmoji}>📋</Text>
            <Text style={styles.emptyText}>No records found</Text>
            <Text style={styles.emptySubtext}>Tap + to add your first prescription or report</Text>
          </View>
        }
      />

      <TouchableOpacity
        style={styles.fab}
        onPress={() => setShowAddModal(true)}
      >
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    backgroundColor: '#00796b',
    padding: 20,
    paddingTop: Platform.OS === 'android' ? 50 : 20,
  },
  appName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
  },
  appSubtitle: {
    color: '#e0f2f1',
    marginTop: 4,
    fontSize: 12,
  },
  filterContainer: {
    backgroundColor: '#fff',
    paddingVertical: 12,
    paddingHorizontal: 8,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowOffset: { width: 0, height: 2 },
  },
  filterChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#f5f5f5',
    marginHorizontal: 4,
  },
  activeFilter: {
    backgroundColor: '#00796b',
  },
  filterText: {
    color: '#666',
    fontWeight: '600',
  },
  activeFilterText: {
    color: '#fff',
  },
  listContainer: {
    padding: 16,
    paddingBottom: 80,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    marginBottom: 12,
    flexDirection: 'row',
    overflow: 'hidden',
    elevation: 3,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
  cardThumb: {
    width: 100,
    height: 100,
    backgroundColor: '#eee',
  },
  cardContent: {
    flex: 1,
    padding: 12,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  cardDoctor: {
    color: '#666',
    fontSize: 14,
    marginBottom: 4,
  },
  cardDate: {
    color: '#999',
    fontSize: 12,
    marginBottom: 6,
  },
  miniBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  fab: {
    position: 'absolute',
    bottom: 24,
    right: 24,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#00796b',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 6,
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowOffset: { width: 0, height: 3 },
  },
  fabText: {
    color: '#fff',
    fontSize: 32,
    marginTop: -4,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: '#fff',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  closeButton: {
    color: '#00796b',
    fontSize: 16,
    fontWeight: '600',
  },
  formContainer: {
    padding: 20,
  },
  label: {
    fontSize: 14,
    color: '#666',
    marginTop: 16,
    marginBottom: 8,
    fontWeight: '600',
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    backgroundColor: '#f9f9f9',
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  categoryChip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    marginBottom: 8,
  },
  selectedChip: {
    borderWidth: 2,
    borderColor: '#004d40',
  },
  categoryText: {
    fontWeight: '600',
  },
  attachButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  attachButton: {
    flex: 1,
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
  },
  cameraButton: {
    backgroundColor: '#00796b',
    borderColor: '#00796b',
  },
  galleryButton: {
    backgroundColor: '#fff',
    borderColor: '#00796b',
  },
  attachButtonText: {
    fontWeight: '600',
    color: '#fff',
  },
  imagePreviewContainer: {
    position: 'relative',
    height: 200,
    borderRadius: 8,
    overflow: 'hidden',
  },
  imagePreview: {
    width: '100%',
    height: '100%',
  },
  removeImage: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: 'rgba(0,0,0,0.6)',
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  removeImageText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  saveButton: {
    margin: 20,
    backgroundColor: '#00796b',
    padding: 18,
    borderRadius: 12,
    alignItems: 'center',
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  viewerContainer: {
    flex: 1,
    backgroundColor: '#000',
  },
  viewerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 20,
    paddingTop: 50,
  },
  fullImage: {
    width: '100%',
    height: 400,
    backgroundColor: '#000',
  },
  detailsCard: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    minHeight: 300,
  },
  detailTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  detailDoctor: {
    fontSize: 18,
    color: '#666',
    marginBottom: 8,
  },
  detailDate: {
    fontSize: 14,
    color: '#888',
    marginBottom: 16,
  },
  categoryBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  emptyState: {
    alignItems: 'center',
    marginTop: 80,
    padding: 20,
  },
  emptyEmoji: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#999',
  },
  emptySubtext: {
    color: '#aaa',
    textAlign: 'center',
    marginTop: 8,
  },
});
