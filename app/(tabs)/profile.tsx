
import { View, Text, Image, StyleSheet, Alert, TouchableOpacity, ScrollView, ActivityIndicator, Button } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import api from '../../services/api';
import { useRouter } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';
import React, { useEffect, useState, useCallback } from 'react';
import * as ImagePicker from 'expo-image-picker';
import EditFieldModal from '@/components/EditFieldModal';
import ChangePasswordModal from '../../components/ChangePasswordModal';

// Komponen untuk setiap baris informasi (tidak ada perubahan)
const InfoRow = ({ label, value, onEdit }: { label: string, value: string, onEdit?: () => void }) => (
  <View style={styles.infoRow}>
    <View>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
    {onEdit && (
      <TouchableOpacity onPress={onEdit}>
        <MaterialIcons name="edit" size={24} color="#555" />
      </TouchableOpacity>
    )}
  </View>
);

// Komponen untuk setiap baris navigasi (tidak ada perubahan)
const NavRow = ({ label, onPress }: { label: string, onPress: () => void }) => (
  <TouchableOpacity style={styles.navRow} onPress={onPress}>
    <Text style={styles.navLabel}>{label}</Text>
    <MaterialIcons name="chevron-right" size={24} color="#888" />
  </TouchableOpacity>
);

export default function ProfileScreen() {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const [modal, setModal] = useState<{
  visible: boolean;
  field: 'fullname' | 'username' | null;
  title: string;
  defaultValue: string;
}>({ visible: false, field: null, title: '', defaultValue: '' });
const [passwordModalVisible, setPasswordModalVisible] = useState(false);


  // --- PERBAIKAN HOOKS DI SINI ---
  const handleLogout = useCallback(async () => {
    await SecureStore.deleteItemAsync('token');
    router.replace('/(auth)/login');
  }, [router]);

  const handleEditName = () => {
  setModal({
    visible: true,
    field: 'fullname',
    title: 'Edit Full Name',
    defaultValue: user?.fullname ?? ''
  });
};

const handleEditUsername = () => {
  setModal({
    visible: true,
    field: 'username',
    title: 'Edit Username',
    defaultValue: user?.username ?? ''
  });
};



const handleChangeAvatar = async () => {
  const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) {
    Alert.alert('Permission required', 'You need to allow access to media library');
    return;
  }

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ImagePicker.MediaTypeOptions.Images,
    allowsEditing: true,
    aspect: [1, 1],
    quality: 0.7,
  });

  if (!result.canceled && result.assets.length > 0) {
    const image = result.assets[0];

    const formData = new FormData();
    formData.append('avatar', {
      uri: image.uri,
      name: 'avatar.jpg',
      type: 'image/jpeg',
    } as any);

    try {
      await api.put('/profile/avatar', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      fetchProfile();
    } catch (err) {
      Alert.alert('Error', 'Failed to upload avatar');
    }
  }
};

  const fetchProfile = useCallback(async () => {
  setLoading(true);

  const token = await SecureStore.getItemAsync('token');
  if (!token) {
    // Jika tidak ada token, jangan fetch dan langsung logout
    handleLogout();
    return;
  }

  try {
    const res = await api.get('/profile');
    setUser(res.data.data);
  } catch (err) {
    Alert.alert('Gagal', 'Gagal memuat profil, silakan login ulang.', [
      { text: 'OK', onPress: handleLogout }
    ]);
  } finally {
    setLoading(false);
  }
}, [handleLogout]);
 // Tambahkan dependensi yang benar

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]); // Tambahkan dependensi yang benar

  if (loading) {
    return <ActivityIndicator style={{ flex: 1, justifyContent: 'center' }} size="large" />;
  }

  if (!user) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 }}>
        <Text>Profil tidak ditemukan.</Text>
        <Button title="Kembali ke Login" onPress={handleLogout} />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <MaterialIcons name="arrow-back" size={24} color="#333" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Profile</Text>
        <View style={{ width: 24 }} /> 
      </View>

      {/* Profile Info */}
      <View style={styles.profileSection}>
        <TouchableOpacity onPress={handleChangeAvatar}>
        <Image
          source={{
            uri: user?.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(user?.fullname ?? 'User')}&background=E9F7EF&color=28A745`
          }}
          style={styles.avatar}
        />
        </TouchableOpacity>


        <Text style={styles.name}>{user?.fullname ?? 'User Name'}</Text>
        <Text style={styles.username}>@{user?.username ?? 'username'}</Text>

      </View>

      {/* Personal Information */}
      <Text style={styles.sectionTitle}>Personal Information</Text>
      <View style={styles.card}>
        <InfoRow label="Name" value={user.fullname} onEdit={handleEditName} />
        <View style={styles.divider} />
        <InfoRow label="Username" value={`@${user.username}`} onEdit={handleEditUsername} />

      </View>

      {/* Security */}
      <Text style={styles.sectionTitle}>Security</Text>
      <View style={styles.securityCard}>
        <Text style={styles.securityLabel}>Change your password regularly to keep your account secure.</Text>
        <TouchableOpacity
          onPress={() => setPasswordModalVisible(true)}
          style={styles.changePasswordBtn}
        >
          <Text style={styles.changePasswordText}>Change Password</Text>
        </TouchableOpacity>
      </View>


      {/* Logout Button */}
      <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
        <MaterialIcons name="logout" size={20} color="#D9534F" />
        <Text style={styles.logoutButtonText}>Logout</Text>
      </TouchableOpacity>

      <EditFieldModal
        visible={modal.visible}
        title={modal.title}
        defaultValue={modal.defaultValue}
        onCancel={() => setModal({ ...modal, visible: false })}
        onSave={async (value) => {
          if (!value) return;
          try {
            if (modal.field === 'fullname') {
              await api.put('/profile', { fullname: value });
            } else if (modal.field === 'username') {
              await api.put('/profile/username', { username: value });
            }
            setModal({ ...modal, visible: false });
            fetchProfile();
          } catch (err) {
            Alert.alert('Error', 'Failed to update profile field');
          }
        }}
      />
      <ChangePasswordModal
      visible={passwordModalVisible}
      onClose={() => setPasswordModalVisible(false)}
    />
    </ScrollView>
    
    
  );
}

// Stylesheet (tidak ada perubahan)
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
    paddingBottom: 10,
    backgroundColor: '#F9FAFB',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#1F2937',
  },
  profileSection: {
    alignItems: 'center',
    marginVertical: 24,
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    marginBottom: 16,
    borderWidth: 3,
    borderColor: '#FFFFFF',
  },
  name: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#111827',
  },
  username: {
    fontSize: 16,
    color: '#6B7280',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 12,
    marginTop: 16,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
  },
  infoLabel: {
    fontSize: 16,
    color: '#6B7280',
  },
  infoValue: {
    fontSize: 16,
    color: '#1F2937',
    fontWeight: '500',
  },
  divider: {
    height: 1,
    backgroundColor: '#F3F4F6',
  },
  navRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
  },
  navLabel: {
    fontSize: 16,
    color: '#1F2937',
    fontWeight: '500',
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 32,
    paddingVertical: 14,
    backgroundColor: '#FEF2F2',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#FCA5A5',
  },
  logoutButtonText: {
    color: '#D9534F',
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 8,
  },
  // Tambahkan ini:
  changePasswordBtn: {
    marginTop: 20,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 12,
    backgroundColor: '#FF7F50', // Coral orange
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3, // untuk Android
    alignItems: 'center',
    justifyContent: 'center',
  },
    changePasswordText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  securityCard: {
  backgroundColor: '#FFF',
  borderRadius: 12,
  padding: 16,
  borderWidth: 1,
  borderColor: '#E5E7EB',
  marginBottom: 16,
},
securityLabel: {
  fontSize: 14,
  color: '#6B7280',
  marginBottom: 12,
  lineHeight: 20,
},

});
