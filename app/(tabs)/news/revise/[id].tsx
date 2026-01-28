import React, { useEffect, useState, useCallback } from 'react';
import {
  View, Text, TextInput, StyleSheet, Alert, Image,
  TouchableOpacity, ScrollView, ActivityIndicator, Pressable
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import api from '../../../../services/api';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import { MaterialIcons } from '@expo/vector-icons';

// Komponen untuk area unggah file, agar dapat digunakan kembali
const UploadBox = ({ title, subtitle, onPress, file, existingUrl }: {
  title: string;
  subtitle: string;
  onPress: () => void;
  file?: any;
  existingUrl?: string;
}) => {
  const hasNewFile = file?.uri;
  const hasExistingFile = !hasNewFile && existingUrl;
  const isImage = title.toLowerCase().includes('banner');

  return (
    <TouchableOpacity style={styles.uploadBox} onPress={onPress}>
      {hasNewFile && isImage && <Image source={{ uri: file.uri }} style={styles.previewImage} />}
      <View style={styles.uploadPlaceholder}>
        <Text style={styles.uploadTitle}>{hasNewFile ? 'File Terpilih' : title}</Text>
        <Text style={styles.uploadSubtitle} numberOfLines={1}>
          {hasNewFile ? (file.fileName || file.name) : subtitle}
        </Text>
        <View style={styles.chooseFileButton}>
          <Text style={styles.chooseFileButtonText}>{hasNewFile ? 'Ganti File' : 'Pilih File'}</Text>
        </View>
      </View>
      {hasExistingFile && isImage && <Image source={{ uri: existingUrl }} style={styles.previewImage} />}
    </TouchableOpacity>
  );
};


export default function ReviseNewsPage() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const [news, setNews] = useState<any>(null);
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [banner, setBanner] = useState<any>(null);
  const [pdf, setPdf] = useState<any>(null);

  const fetchNews = useCallback(async () => {
    if (!id) return;
    try {
      const res = await api.get(`/news/${id}`);
      setNews(res.data.data);
      setContent(res.data.data.content); // Inisialisasi state content terpisah
    } catch (err) {
      console.error(err);
      Alert.alert('Error', 'Gagal memuat berita untuk direvisi.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchNews();
  }, [fetchNews]);

  const pickBanner = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.7,
    });
    if (!result.canceled) setBanner(result.assets[0]);
  };

  const pickPdf = async () => {
    const result = await DocumentPicker.getDocumentAsync({ type: 'application/pdf' });
    if (!result.canceled) setPdf(result.assets[0]);
  };

  const handleRevise = async () => {
    if (!id) return;
    setActionLoading(true);
    try {
      const formData = new FormData();
      formData.append('content', content);
      formData.append('title', news.title); // Judul tidak diubah

      if (banner) {
        formData.append('banner', {
          uri: banner.uri,
          name: banner.fileName || 'banner.jpg',
          type: banner.mimeType || 'image/jpeg',
        } as any);
      }
      if (pdf) {
        formData.append('pdf', {
          uri: pdf.uri,
          name: pdf.name || 'file.pdf',
          type: 'application/pdf',
        } as any);
      }

      await api.put(`/news/${id}/revise`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      Alert.alert('Sukses', 'Berita berhasil dikirim ulang untuk approval.');
      router.replace(`/news/${id}`);
    } catch (err: any) {
      console.error(err);
      Alert.alert('Error', err?.response?.data?.message || 'Gagal mengirim ulang berita.');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return <ActivityIndicator style={{ flex: 1, justifyContent: 'center' }} size="large" />;
  }

  if (!news) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <Text>Berita tidak ditemukan.</Text>
      </View>
    );
  }

  // Ambil catatan penolakan/revisi terakhir
  const latestRejectNote = news.approvals?.find((a: any) => a.note?.toLowerCase().includes('revisi') || a.note?.toLowerCase().includes('reject'))?.note;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <MaterialIcons name="arrow-back" size={24} color="#333" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Revise News</Text>
        <View style={{ width: 24 }} />
      </View>

      {/* Catatan Supervisor */}
      {latestRejectNote && (
        <View style={styles.noteBox}>
          <MaterialIcons name="info-outline" size={24} color="#856404" />
          <View style={styles.noteContent}>
            <Text style={styles.noteLabel}>Supervisor's Note:</Text>
            <Text style={styles.noteText}>{latestRejectNote}</Text>
          </View>
        </View>
      )}

      {/* Form */}
      <Text style={styles.label}>Title</Text>
      <TextInput
        value={news.title}
        editable={false}
        style={[styles.input, styles.disabledInput]}
      />

      <Text style={styles.label}>Content</Text>
      <TextInput
        value={content}
        onChangeText={setContent}
        style={[styles.input, { height: 150, textAlignVertical: 'top' }]}
        multiline
      />

      <Text style={styles.label}>Banner Image</Text>
      <UploadBox
        title="Ubah Banner"
        subtitle="Pilih gambar baru (JPG/PNG)"
        onPress={pickBanner}
        file={banner}
        existingUrl={news.banner_url}
      />

      <Text style={styles.label}>PDF File</Text>
      <UploadBox
        title="Ubah PDF"
        subtitle={news.pdf_url ? 'Ganti file PDF yang ada' : 'Pilih file PDF baru'}
        onPress={pickPdf}
        file={pdf}
      />

      {/* Tombol Submit */}
      <TouchableOpacity style={styles.submitButton} onPress={handleRevise} disabled={actionLoading}>
        {actionLoading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.submitButtonText}>Resubmit for Approval</Text>
        )}
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  contentContainer: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 20,
    paddingBottom: 20,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#1F2937',
  },
  noteBox: {
    flexDirection: 'row',
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#FBBF24',
    padding: 12,
    marginBottom: 24,
    borderRadius: 12,
  },
  noteContent: {
    marginLeft: 10,
    flex: 1,
  },
  noteLabel: {
    fontWeight: 'bold',
    marginBottom: 4,
    color: '#92400E',
  },
  noteText: {
    color: '#92400E',
    lineHeight: 20,
  },
  label: {
    fontSize: 16,
    fontWeight: '500',
    color: '#374151',
    marginBottom: 8,
    marginTop: 16,
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  disabledInput: {
    backgroundColor: '#F3F4F6',
    color: '#6B7280',
  },
  uploadBox: {
    borderWidth: 2,
    borderColor: '#E0E0E0',
    borderStyle: 'dashed',
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 150,
    overflow: 'hidden',
    position: 'relative',
  },
  uploadPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    zIndex: 10,
    backgroundColor: 'rgba(255,255,255,0.8)',
    borderRadius: 10,
  },
  uploadTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#444',
  },
  uploadSubtitle: {
    fontSize: 14,
    color: '#888',
    marginTop: 4,
    marginBottom: 16,
    textAlign: 'center',
  },
  chooseFileButton: {
    backgroundColor: '#F0F0F0',
    paddingVertical: 10,
    paddingHorizontal: 24,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  chooseFileButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#555',
  },
  previewImage: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    zIndex: 1,
  },
  submitButton: {
    backgroundColor: '#10B981',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 32,
  },
  submitButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
});