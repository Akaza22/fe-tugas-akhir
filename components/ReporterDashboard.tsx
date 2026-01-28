import React, { useEffect, useState, useRef, useCallback } from 'react';
import { View, Text, StyleSheet, Image, SectionList, Pressable, ScrollView, Dimensions, ActivityIndicator, TouchableOpacity } from 'react-native';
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
};

const { width: screenWidth } = Dimensions.get('window');
const CARD_WIDTH = screenWidth - 70;

export default function ReporterDashboard({ user }: { user: any }) {
  const [userNews, setUserNews] = useState<NewsItem[]>([]);
  const [approvedNews, setApprovedNews] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const scrollRef = useRef<ScrollView>(null);

  useFocusEffect(
    useCallback(() => {
      let isActive = true;
      const fetchNews = async () => {
        setLoading(true);
        try {
          const res = await api.get('/news');
          const allNews: NewsItem[] = res.data.data || [];

          if (isActive) {
            const currentUserNews = allNews.filter(n => n.author_id === user.id);
            setUserNews(currentUserNews);

            const topApproved = allNews
              .filter(n => n.status === 'approved')
              .sort((a, b) => b.id - a.id)
              .slice(0, 5);
            setApprovedNews(topApproved);
          }
        } catch (err) {
          console.error('Failed to fetch news:', err);
        } finally {
          if (isActive) setLoading(false);
        }
      };
      fetchNews();
      return () => { isActive = false; };
    }, [user?.id])
  );

  const statusMap = {
    pending: { color: '#F59E0B', icon: 'hourglass-empty' },
    approved: { color: '#10B981', icon: 'check-circle' },
    rejected: { color: '#EF4444', icon: 'cancel' },
  } as const;

  const renderNewsItem = ({ item }: { item: NewsItem }) => (
    <Pressable
      style={styles.newsItem}
      onPress={() => router.push(item.status === 'rejected' ? `/news/revise/${item.id}` : `/news/${item.id}`)}
    >
      <Image
        source={item.banner_url ? { uri: item.banner_url } : require('../assets/no-image.png')}
        style={styles.newsImage}
      />
      <View style={styles.newsContent}>
        <Text style={styles.newsTitle} numberOfLines={2}>{item.title}</Text>
        <View style={styles.statusContainer}>
          <MaterialIcons name={statusMap[item.status].icon as any} size={14} color={statusMap[item.status].color} />
          <Text style={[styles.newsStatus, { color: statusMap[item.status].color }]}>
            {item.status} {item.status === 'rejected' && '- Needs Revision'}
          </Text>
        </View>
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
    </>
  );

  const sections = [
    {
      title: 'Needs Revision',
      data: userNews.filter(n => n.status === 'rejected'),
    },
    {
      title: 'Your Other News',
      data: userNews.filter(n => n.status !== 'rejected'),
    },
  ].filter(section => section.data.length > 0);

  if (loading) {
    return <ActivityIndicator size="large" color="#3B82F6" style={{ marginTop: 50 }} />;
  }

  return (
    <View style={styles.container}>
      <SectionList
        sections={sections}
        keyExtractor={(item, index) => item.id.toString() + index}
        renderItem={renderNewsItem}
        renderSectionHeader={({ section: { title } }) => (
          <Text style={styles.sectionTitle}>{title}</Text>
        )}
        ListHeaderComponent={ListHeader}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>Anda belum membuat berita.</Text>
          </View>
        }
        ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
        contentContainerStyle={{ paddingBottom: 80 }} // Padding untuk FAB
        showsVerticalScrollIndicator={false}
      />
      <TouchableOpacity style={styles.fab} onPress={() => router.push('/news/create')}>
        <MaterialIcons name="add" size={30} color="#fff" />
      </TouchableOpacity>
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
    paddingLeft: 10,
    paddingRight: 30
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
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
  },
  newsStatus: {
    fontSize: 14,
    fontWeight: '500',
    marginLeft: 4,
    textTransform: 'capitalize',
  },
  emptyContainer: {
    marginTop: 20,
    alignItems: 'center',
  },
  emptyText: {
    textAlign: 'center',
    color: '#6B7280',
    fontSize: 16,
  },
  fab: {
    position: 'absolute',
    right: 0,
    bottom: 16,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#3B82F6',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
});
