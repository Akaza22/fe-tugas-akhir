import React, { useState } from 'react';
import {
  View, Text, TextInput, StyleSheet, ScrollView,
  TouchableOpacity, Image, Pressable, ActivityIndicator
} from 'react-native';
import { Controller, useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system';
import { useRouter } from 'expo-router';
import api from '../../../services/api';
import { showToast } from '../../../components/Toast';

// Skema validasi tidak berubah
const schema = yup.object().shape({
  title: yup.string().required('Title is required'),
  content: yup.string().required('Content is required'),
});

type FormValues = {
  title: string;
  content: string;
  banner?: ImagePicker.ImagePickerAsset;
  pdf?: DocumentPicker.DocumentPickerAsset;
};

export default function CreateNews() {
  const [submitting, setSubmitting] = useState(false);

  // 1. Tambahkan 'reset' dari useForm
  const { control, handleSubmit, setValue, watch, formState: { errors }, reset } = useForm<FormValues>({
    resolver: yupResolver(schema),
    defaultValues: {
      title: '',
      content: '',
      banner: undefined,
      pdf: undefined,
    }
  });

  const router = useRouter();
  const banner = watch('banner');
  const pdf = watch('pdf');

  const pickBanner = async () => {
    const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (permissionResult.granted === false) {
      showToast("Permission to access media library is required.", 'error');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.7,
      allowsEditing: true,
    });
    if (!result.canceled) {
      setValue('banner', result.assets[0]);
    }
  };

  const pickPdf = async () => {
  const result = await DocumentPicker.getDocumentAsync({
    type: 'application/pdf'
  });

  if (!result.canceled && result.assets && result.assets.length > 0) {
    let file = result.assets[0];

    // Konversi content:// -> file:// untuk Android
    if (file.uri.startsWith('content://')) {
      try {
        const fileExtension = file.name?.split('.').pop() || 'pdf';
        const destPath = `${FileSystem.cacheDirectory}${Date.now()}.${fileExtension}`;
        await FileSystem.copyAsync({ from: file.uri, to: destPath });
        file = { ...file, uri: destPath };
      } catch (err) {
        console.error('Gagal copy PDF:', err);
        showToast('Failed to process PDF file', 'error');
        return;
      }
    }

    setValue('pdf', file);
  }
}

  const onSubmit = async (data: FormValues) => {
    setSubmitting(true);

    const formData = new FormData();
    formData.append('title', data.title);
    formData.append('content', data.content);

    if (data.banner) {
      formData.append('banner', {
        uri: data.banner.uri,
        name: data.banner.fileName || 'banner.jpg',
        type: data.banner.mimeType || 'image/jpeg',
      } as any);
    }

    if (data.pdf) {
      formData.append('pdf', {
        uri: data.pdf.uri,
        name: data.pdf.name || 'document.pdf',
        type: 'application/pdf',
      } as any);
    }


    try {
      const response = await api.post('/news', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      const createdNews = response.data?.data;
      showToast('News created successfully!', 'success');

      // 2. Panggil reset untuk mengosongkan form
      reset();

      if (createdNews?.id) {
        router.replace(`/news/${createdNews.id}`);
      } else {
        router.replace('/news/index'); // fallback
      }

    } catch (err) {
      console.error(err);
      showToast('Failed to create news', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScrollView style={styles.outerContainer} contentContainerStyle={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.closeButtonText}>✕</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Create News</Text>
        <View style={{ width: 24 }} />
      </View>

      {/* Input untuk Judul */}
      <Text style={styles.label}>Title</Text>
      <Controller
        name="title"
        control={control}
        render={({ field: { onChange, onBlur, value } }) => (
          <TextInput
            placeholder="Enter title"
            style={styles.input}
            onBlur={onBlur}
            onChangeText={onChange}
            value={value}
          />
        )}
      />
      {errors.title && <Text style={styles.error}>{errors.title.message}</Text>}

      {/* Upload untuk Banner */}
      <Text style={styles.label}>Banner Image</Text>
      <TouchableOpacity style={styles.uploadBox} onPress={pickBanner}>
        {banner ? (
          <Image source={{ uri: banner.uri }} style={styles.bannerPreview} resizeMode="cover" />
        ) : (
          <View style={styles.uploadPlaceholder}>
            <Text style={styles.uploadTitle}>Upload Image</Text>
            <Text style={styles.uploadSubtitle}>Recommended size: 1200x600px</Text>
            <View style={styles.chooseFileButton}>
              <Text style={styles.chooseFileButtonText}>Choose File</Text>
            </View>
          </View>
        )}
      </TouchableOpacity>

      {/* Input untuk Content */}
      <Text style={styles.label}>Content</Text>
      <Controller
        name="content"
        control={control}
        render={({ field: { onChange, onBlur, value } }) => (
          <TextInput
            placeholder="Enter Content"
            style={[styles.input, styles.textArea]}
            onBlur={onBlur}
            onChangeText={onChange}
            value={value}
            multiline
            numberOfLines={5}
          />
        )}
      />
      {errors.content && <Text style={styles.error}>{errors.content.message}</Text>}

      {/* Upload untuk Attachment PDF */}
      <Text style={styles.label}>Attachment (Optional)</Text>
      <TouchableOpacity style={styles.uploadBox} onPress={pickPdf}>
        {pdf ? (
          <View style={styles.uploadPlaceholder}>
            <Text style={styles.uploadTitle}>File Selected</Text>
            <Text style={styles.uploadSubtitle} numberOfLines={1}>{pdf.name}</Text>
            <View style={[styles.chooseFileButton, { backgroundColor: '#e0e0e0' }]}>
              <Text style={styles.chooseFileButtonText}>Change File</Text>
            </View>
          </View>
        ) : (
          <View style={styles.uploadPlaceholder}>
            <Text style={styles.uploadTitle}>Upload PDF</Text>
            <Text style={styles.uploadSubtitle}>Max size: 10MB</Text>
            <View style={styles.chooseFileButton}>
              <Text style={styles.chooseFileButtonText}>Choose File</Text>
            </View>
          </View>
        )}
      </TouchableOpacity>

      {/* Tombol Submit */}
      <Pressable style={styles.submitButton} onPress={handleSubmit(onSubmit)} disabled={submitting}>
        {/* 3. Tampilkan ActivityIndicator saat submitting */}
        {submitting ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.submitButtonText}>Submit</Text>
        )}
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  outerContainer: {
    flex: 1,
    backgroundColor: '#fff',
  },
  container: {
    paddingHorizontal: 24,
    paddingBottom: 40,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 20,
    paddingBottom: 20,
    width: '100%',
  },
  closeButtonText: {
    fontSize: 24,
    color: '#333',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#333',
  },
  label: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
    marginBottom: 8,
    marginTop: 16,
  },
  input: {
    backgroundColor: '#F7F7F7',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#EFEFEF',
  },
  textArea: {
    height: 120,
    textAlignVertical: 'top',
  },
  error: {
    color: 'red',
    marginTop: 4,
    fontSize: 12,
  },
  uploadBox: {
    borderWidth: 2,
    borderColor: '#E0E0E0',
    borderStyle: 'dashed',
    borderRadius: 12,
    backgroundColor: '#FCFCFC',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 180,
    overflow: 'hidden',
  },
  uploadPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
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
  bannerPreview: {
    width: '100%',
    height: '100%',
    position: 'absolute',
  },
  submitButton: {
    backgroundColor: '#4A90E2',
    borderRadius: 8,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 32,
    minHeight: 54, // Tambahkan tinggi minimum agar tidak melompat
    justifyContent: 'center',
  },
  submitButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
});
