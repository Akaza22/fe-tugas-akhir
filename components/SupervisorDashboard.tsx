import React, { useEffect, useState, useRef, useCallback } from 'react';
import { View, Text, StyleSheet, Image, FlatList, Pressable, ScrollView, Dimensions, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import api from '../services/api';
import { useFocusEffect } from '@react-navigation/native';
import { MaterialIcons } from '@expo/vector-icons';

type NewsItem = {
  id: number;
  title: string;
  status: 'pending' | 'approved' | 'rejected';
  banner_url?: string;
  author_id: number;
  author?: { fullname: string };
};

const { width: screenWidth } = Dimensions.get('window');
const CARD_WIDTH = screenWidth - 80;

export default function SupervisorDashboard({ user }: { user: any }) {
  const [pendingList, setPendingList] = useState<NewsItem[]>([]);
  const [approvedNews, setApprovedNews] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const scrollRef = useRef<ScrollView>(null);
  const [currentIndex, setCurrentIndex] = useState(0);

  useFocusEffect(
    useCallback(() => {
      let isActive = true;
      const fetchData = async () => {
        setLoading(true);
        try {
          const [pendingRes, newsRes] = await Promise.all([
            api.get('/approvals/pending'),
            api.get('/news')
          ]);

          if (isActive) {
            setPendingList(pendingRes.data.data || []);

            const allNews: NewsItem[] = newsRes.data.data || [];
            const topApproved = allNews
              .filter(n => n.status === 'approved')
              .sort((a, b) => b.id - a.id)
              .slice(0, 5);
            setApprovedNews(topApproved);
          }
        } catch (err) {
          console.error('Failed to fetch supervisor data:', err);
        } finally {
          if (isActive) setLoading(false);
        }
      };
      fetchData();
      return () => { isActive = false; };
    }, [])
  );

  useEffect(() => {
    if (approvedNews.length > 1) {
      const interval = setInterval(() => {
        setCurrentIndex(prevIndex => {
          const nextIndex = (prevIndex + 1) % approvedNews.length;
          scrollRef.current?.scrollTo({ x: nextIndex * (CARD_WIDTH + 10), animated: true });
          return nextIndex;
        });
      }, 4000);
      return () => clearInterval(interval);
    }
  }, [approvedNews]);

  const renderPendingItem = ({ item }: { item: NewsItem }) => (
    <Pressable
      style={styles.newsItem}
      onPress={() => router.push(`/news/${item.id}`)}
    >
      <Image
        source={item.banner_url ? { uri: item.banner_url } : require('../assets/no-image.png')}
        style={styles.newsImage}
      />
      <View style={styles.newsContent}>
        <Text style={styles.newsTitle} numberOfLines={2}>{item.title}</Text>
        <Text style={styles.authorText}>by {item.author?.fullname || 'Unknown'}</Text>
      </View>
      <MaterialIcons name="chevron-right" size={28} color="#D1D5DB" />
    </Pressable>
  );

  const ListHeader = () => (
    <>
      {approvedNews.length > 0 && (
        <>
          <Text style={styles.sectionTitle}>Trending News</Text>
          <ScrollView
            ref={scrollRef}
            horizontal
            showsHorizontalScrollIndicator={false}
            decelerationRate="fast"
            snapToInterval={CARD_WIDTH + 10}
            contentContainerStyle={styles.carouselContainer}
          >
            {approvedNews.map(item => (
              <Pressable key={item.id} style={styles.carouselItem} onPress={() => router.push(`/news/${item.id}`)}>
                <Image
                  source={item.banner_url ? { uri: item.banner_url } : require('../assets/no-image.png')}
                  style={styles.carouselImage}
                />
                <View style={styles.carouselOverlay} />
                <Text style={styles.carouselTitle}>{item.title}</Text>
              </Pressable>
            ))}
          </ScrollView>
        </>
      )}
      <Text style={styles.sectionTitle}>Pending Your Approval</Text>
    </>
  );

  if (loading) {
    return <ActivityIndicator size="large" color="#3B82F6" style={{ marginTop: 50 }} />;
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={pendingList}
        keyExtractor={(item) => item.id.toString()}
        renderItem={renderPendingItem}
        ListHeaderComponent={ListHeader}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>Tidak ada berita yang menunggu persetujuan Anda.</Text>
          </View>
        }
        ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
        contentContainerStyle={{ paddingBottom: 20 }}
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 16,
    marginTop: 24,
  },
  carouselContainer: {
    paddingHorizontal: 0,
  },
  carouselItem: {
    width: CARD_WIDTH,
    height: 180,
    borderRadius: 16,
    overflow: 'hidden',
    marginRight: 10,
    justifyContent: 'flex-end',
  },
  carouselImage: {
    width: '100%',
    height: '100%',
    position: 'absolute',
  },
  carouselOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  carouselTitle: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
    padding: 12,
  },
  newsItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  newsImage: {
    width: 60,
    height: 60,
    borderRadius: 8,
    backgroundColor: '#F3F4F6',
  },
  newsContent: {
    flex: 1,
    marginLeft: 12,
    marginRight: 8,
  },
  newsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  authorText: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 4,
  },
  emptyContainer: {
    marginTop: 20,
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    padding: 20,
    borderRadius: 12,
  },
  emptyText: {
    textAlign: 'center',
    color: '#6B7280',
    fontSize: 16,
  },
});