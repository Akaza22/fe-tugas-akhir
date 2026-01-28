import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, ScrollView, Image, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import api from '../../services/api';
import { useFocusEffect } from '@react-navigation/native';
import * as SecureStore from 'expo-secure-store';
// Impor komponen dashboard Anda
import AdminDashboard from '../../components/AdminDashboard';
import ReporterDashboard from '../../components/ReporterDashboard';
import SupervisorDashboard from '../../components/SupervisorDashboard';

type User = {
  id: number;
  avatar_url?: string;
  role_id: number;
  fullname: string;
};

export default function Dashboard() {
  const [user, setUser] = useState<User | null>(null);
  const [stats, setStats] = useState({});
  const [pending, setPending] = useState([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useFocusEffect(
    useCallback(() => {
      let isActive = true;

      const fetchDashboardData = async () => {
  setLoading(true);
  const token = await SecureStore.getItemAsync('token');

  // Jika token tidak ada, jangan fetch apa-apa
  if (!token) {
    setLoading(false);
    return;
  }

  try {
    const profileRes = await api.get('/profile');
    const userData = profileRes.data.data;

    if (isActive) {
      setUser(userData);

      if (userData.role_id === 1) {
        const [statRes, approvalRes] = await Promise.all([
          api.get('/stats/summary'),
          api.get('/approvals/pending'),
        ]);
        if (isActive) {
          setStats(statRes.data.data || {});
          setPending(approvalRes.data.data || []);
        }
      }
    }
  } catch (err: any) {
    console.error('Failed to fetch dashboard data', err);
  } finally {
    if (isActive) {
      setLoading(false);
    }
  }
};


      fetchDashboardData();

      return () => {
        isActive = false;
      };
    }, [])
  );

  const renderDashboard = () => {
    if (!user) return null;

    switch (user.role_id) {
      case 1:
        return <AdminDashboard user={user} stats={stats} pending={pending} />;
      case 2:
        return <ReporterDashboard user={user} />;
      case 3:
        return <SupervisorDashboard user={user} />;
      default:
        return <Text style={styles.errorText}>Peran pengguna tidak dikenal.</Text>;
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.headerGreeting}>Selamat Datang,</Text>
          <Text style={styles.headerTitle}>{user?.fullname || '...'}</Text>
        </View>
        <TouchableOpacity onPress={() => router.push('/profile')}>
          <Image
            source={user?.avatar_url ? { uri: user.avatar_url } : require('../../assets/blank-avatar.png')}
            style={styles.profileImage}
          />
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.loaderContainer}>
          <ActivityIndicator size="large" color="#3B82F6" />
        </View>
      ) : (
        // PERBAIKAN: ScrollView dihapus dari sini.
        // Komponen dashboard sekarang akan menangani scroll-nya sendiri.
        renderDashboard()
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
    paddingHorizontal: 20,
    paddingTop: 50,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  headerGreeting: {
    fontSize: 16,
    color: '#6B7280',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  profileImage: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 2,
    borderColor: '#3B82F6',
  },
  loaderContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorText: {
    textAlign: 'center',
    marginTop: 50,
    fontSize: 16,
    color: '#EF4444',
  },
});