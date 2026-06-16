import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  SafeAreaView,
} from 'react-native';
import { IPost, getPosts } from '../services/api';

const STATUS_COLORS: Record<string, string> = {
  PUBLISHED: '#22C55E',
  APPROVED: '#6366F1',
  PENDING_REVIEW: '#F59E0B',
  REJECTED: '#EF4444',
  FAILED: '#EF4444',
  RENDERING: '#3B82F6',
  DRAFT: '#6B7280',
};

export const HistoryScreen: React.FC = () => {
  const [posts, setPosts] = useState<IPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [topicFilter, setTopicFilter] = useState('');

  const fetchPosts = async (filter = topicFilter) => {
    setLoading(true);
    setError(null);
    try {
      const data = await getPosts(filter);
      setPosts(data.posts || []);
    } catch {
      setError('Failed to load history.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchPosts('');
  }, []);

  const renderPost = ({ item }: { item: IPost }) => (
    <View style={styles.postCard}>
      <View style={styles.cardHeader}>
        <Text style={styles.postTopic} numberOfLines={2}>{item.topic}</Text>
        <View style={[styles.statusBadge, { backgroundColor: STATUS_COLORS[item.status] || '#6B7280' }]}>
          <Text style={styles.statusText}>{item.status}</Text>
        </View>
      </View>

      <View style={styles.cardMeta}>
        <Text style={styles.metaText}>
          📅 {new Date(item.createdAt).toLocaleDateString('en-US', {
            month: 'short', day: 'numeric', year: 'numeric',
          })}
        </Text>
        {item.publishedAt && (
          <Text style={styles.metaText}>
            🚀 {new Date(item.publishedAt).toLocaleDateString('en-US', {
              month: 'short', day: 'numeric', year: 'numeric',
            })}
          </Text>
        )}
      </View>

      {item.failReason && (
        <Text style={styles.failReason} numberOfLines={2}>{item.failReason}</Text>
      )}
    </View>
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Content History</Text>
        <Text style={styles.headerSub}>{posts.length} post{posts.length !== 1 ? 's' : ''}</Text>
      </View>

      {/* Search bar */}
      <View style={styles.searchRow}>
        <TextInput
          style={styles.searchInput}
          placeholder="Filter by topic…"
          placeholderTextColor="#6B7280"
          value={topicFilter}
          onChangeText={setTopicFilter}
          returnKeyType="search"
          onSubmitEditing={() => fetchPosts(topicFilter)}
        />
        <TouchableOpacity
          style={styles.searchBtn}
          onPress={() => fetchPosts(topicFilter)}
        >
          <Text style={styles.searchBtnText}>Search</Text>
        </TouchableOpacity>
      </View>

      {/* Error */}
      {!!error && <Text style={styles.errorText}>{error}</Text>}

      {/* Content */}
      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color="#6366F1" />
          <Text style={styles.loadingText}>Loading posts…</Text>
        </View>
      ) : posts.length === 0 ? (
        <View style={styles.centered}>
          <Text style={styles.emptyEmoji}>📭</Text>
          <Text style={styles.emptyText}>No posts found.</Text>
          {topicFilter ? (
            <TouchableOpacity onPress={() => { setTopicFilter(''); fetchPosts(''); }}>
              <Text style={styles.clearFilter}>Clear filter</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      ) : (
        <FlatList
          data={posts}
          keyExtractor={(item) => item._id}
          renderItem={renderPost}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
        />
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#0F0F1A',
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#1E1E3A',
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  headerSub: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  searchRow: {
    flexDirection: 'row',
    gap: 10,
    padding: 16,
  },
  searchInput: {
    flex: 1,
    backgroundColor: '#1A1A2E',
    borderWidth: 1,
    borderColor: '#2D2D4E',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
    color: '#FFFFFF',
  },
  searchBtn: {
    backgroundColor: '#6366F1',
    borderRadius: 12,
    paddingHorizontal: 16,
    justifyContent: 'center',
  },
  searchBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  errorText: {
    color: '#FCA5A5',
    textAlign: 'center',
    padding: 16,
    fontSize: 13,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  loadingText: {
    color: '#9CA3AF',
    fontSize: 14,
  },
  emptyEmoji: {
    fontSize: 40,
  },
  emptyText: {
    color: '#6B7280',
    fontSize: 16,
    fontWeight: '500',
  },
  clearFilter: {
    color: '#818CF8',
    fontSize: 14,
    textDecorationLine: 'underline',
  },
  list: {
    padding: 16,
    paddingBottom: 40,
  },
  separator: {
    height: 12,
  },
  postCard: {
    backgroundColor: '#1A1A2E',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#2D2D4E',
    gap: 10,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 10,
  },
  postTopic: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
    color: '#FFFFFF',
    lineHeight: 20,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  statusText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  cardMeta: {
    flexDirection: 'row',
    gap: 12,
    flexWrap: 'wrap',
  },
  metaText: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  failReason: {
    fontSize: 12,
    color: '#FCA5A5',
    fontStyle: 'italic',
  },
});
