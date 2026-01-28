import React, { useState } from 'react';
import {
  View, Text, TextInput, FlatList, Image,
  TouchableOpacity, StyleSheet
} from 'react-native';
import { useRouter } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';
import api from '../../../services/api';
import noImage from '../../../assets/no-image.png';
import { useFocusEffect } from '@react-navigation/native';

export default function NewsList() {
  const [news, setNews] = useState<any[]>([]);
  const [query, setQuery] = useState('');
  const [roleId, setRoleId] = useState(0);
  const router = useRouter();

  // 🔁 Fetch data setiap kali halaman difokuskan
  useFocusEffect(
    React.useCallback(() => {
      const fetchNews = async () => {
        try {
          const res = await api.get('/news');
          setNews(res.data.data);

          const profile = await api.get('/profile');
          setRoleId(profile.data.data.role_id);
        } catch (err) {
          console.error('Failed to fetch news:', err);
        }
      };
      fetchNews();
    }, [])
  );

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return '1d';
    if (diffDays < 7) return `${diffDays}d`;

    const diffWeeks = Math.floor(diffDays / 7);
    return `${diffWeeks}w`;
  };

  const renderItem = ({ item }: { item: any }) => (
    <TouchableOpacity
      style={styles.card}
      onPress={() => router.push(`/news/${item.id}`)}
    >
      <View style={{ flex: 1 }}>
        <Text style={styles.status}>{capitalize(item.status)}</Text>
        <Text style={styles.title}>{item.title}</Text>
        <Text style={styles.meta}>
          By {item.author?.fullname || 'Unknown'} · {formatDate(item.created_at)}
        </Text>
      </View>
      <Image
        source={item.banner_url ? { uri: item.banner_url } : noImage}
        style={styles.image}
      />
    </TouchableOpacity>
  );

  return (
    <View style={{ flex: 1, backgroundColor: '#fff' }}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>News</Text>
        {roleId === 2 && (
          <TouchableOpacity onPress={() => router.push('/news/create')}>
            <MaterialIcons name="add" size={24} color="#000" />
          </TouchableOpacity>
        )}
      </View>

      {/* Search Bar */}
      <View style={styles.searchBar}>
        <MaterialIcons name="search" size={20} color="#999" />
        <TextInput
          placeholder="Search news"
          value={query}
          onChangeText={setQuery}
          style={styles.searchInput}
        />
      </View>

      {/* List */}
      <FlatList
        data={news
          .filter(n => n.status === 'approved')
          .filter(n => n.title.toLowerCase().includes(query.toLowerCase()))
        }
        keyExtractor={(item) => item.id.toString()}
        renderItem={renderItem}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 40 }}
      />
    </View>
  );
}

const capitalize = (str: string) => str.charAt(0).toUpperCase() + str.slice(1);

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 16,
    paddingTop: 50,
    paddingBottom: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: 'bold',
  },
  searchBar: {
    flexDirection: 'row',
    backgroundColor: '#F2F2F2',
    marginHorizontal: 16,
    borderRadius: 12,
    paddingHorizontal: 12,
    alignItems: 'center',
    marginBottom: 12
  },
  searchInput: {
    flex: 1,
    paddingVertical: 10,
    marginLeft: 8,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 20,
  },
  image: {
    width: 70,
    height: 70,
    borderRadius: 8,
  },
  status: {
    fontSize: 13,
    color: '#718096',
    marginBottom: 4
  },
  title: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 4
  },
  meta: {
    fontSize: 13,
    color: '#666',
  }
});
