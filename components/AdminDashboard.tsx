import React from 'react';
import { View, Text, FlatList, StyleSheet, Pressable } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

interface PendingItem {
  id: string | number;
  title: string;
  author?: {
    fullname: string;
  };
}

interface AdminDashboardProps {
  user: { fullname: string };
  // Memperbarui tipe stats agar lebih spesifik
  stats: {
    news?: { total?: number; pending?: number; approved?: number; rejected?: number };
    comments?: number;
    approvals?: number;
  };
  pending: PendingItem[];
}

// Komponen kartu statistik yang dapat digunakan kembali
const StatCard = ({ icon, label, value, color }: { icon: any; label: string; value: number | string; color: string }) => (
  <View style={[styles.statCard, { borderLeftColor: color }]}>
    <MaterialIcons name={icon} size={28} color={color} />
    <View style={styles.statTextContainer}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statValue}>{value}</Text>
    </View>
  </View>
);

export default function AdminDashboard({ stats, pending }: AdminDashboardProps) {
  const router = useRouter();

  const renderPendingItem = ({ item }: { item: PendingItem }) => (
    <Pressable style={styles.pendingItem} onPress={() => router.push(`/news/${item.id}`)}>
      <View style={styles.pendingTextContainer}>
        <Text style={styles.pendingTitle} numberOfLines={1}>{item.title}</Text>
        <Text style={styles.pendingAuthor}>by {item.author?.fullname || 'Unknown'}</Text>
      </View>
      <MaterialIcons name="chevron-right" size={28} color="#D1D5DB" />
    </Pressable>
  );

  return (
    <View style={styles.container}>
      {/* Kartu Statistik */}
      <View style={styles.statsGrid}>
        <StatCard icon="article" label="Total News" value={stats.news?.total ?? 0} color="#3B82F6" />
        <StatCard icon="pending-actions" label="Pending News" value={stats.news?.pending ?? 0} color="#F59E0B" />
        <StatCard icon="check-circle" label="Approved News" value={stats.news?.approved ?? 0} color="#10B981" />
        <StatCard icon="cancel" label="Rejected News" value={stats.news?.rejected ?? 0} color="#EF4444" />
      </View>

      {/* Daftar Pending Approval */}
      <Text style={styles.sectionTitle}>Pending Approval</Text>
      {pending.length > 0 ? (
        <FlatList
          data={pending}
          renderItem={renderPendingItem}
          keyExtractor={(item) => item.id.toString()}
          ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
        />
      ) : (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>Tidak ada berita yang menunggu persetujuan.</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  statCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    width: '48%', // Dua kartu per baris
    marginBottom: 16,
    borderLeftWidth: 5,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  statTextContainer: {
    marginLeft: 12,
  },
  statLabel: {
    fontSize: 12,
    color: '#6B7280',
  },
  statValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1F2937',
    marginTop: 2,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 16,
    marginTop: 16,
  },
  pendingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  pendingTextContainer: {
    flex: 1,
    marginRight: 8,
  },
  pendingTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  pendingAuthor: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 4,
  },
  emptyContainer: {
    padding: 20,
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 16,
    color: '#6B7280',
  },
});
