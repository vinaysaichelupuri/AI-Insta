import React, { useState } from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Dimensions,
} from 'react-native';
import { IPost, ISlide, updatePostStatus, publishPost } from '../services/api';

interface PreviewCarouselProps {
  post: IPost;
  slides: ISlide[];
  onStatusUpdate: (post: IPost) => void;
}

const API_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:4000';
const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CARD_WIDTH = SCREEN_WIDTH - 48;

export const PreviewCarousel: React.FC<PreviewCarouselProps> = ({
  post,
  slides,
  onStatusUpdate,
}) => {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handlePrev = () =>
    setCurrentSlide((prev) => (prev === 0 ? slides.length - 1 : prev - 1));
  const handleNext = () =>
    setCurrentSlide((prev) => (prev === slides.length - 1 ? 0 : prev + 1));

  const handleAction = async (status: string) => {
    setLoading(true);
    setError(null);
    try {
      const response = await updatePostStatus(post._id, status);
      onStatusUpdate(response.post);
    } catch {
      setError('Failed to update status');
    } finally {
      setLoading(false);
    }
  };

  const handlePublish = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await publishPost(post._id);
      onStatusUpdate(response.post);
    } catch {
      setError('Failed to publish post');
    } finally {
      setLoading(false);
    }
  };

  if (!slides || slides.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyText}>No slides to preview.</Text>
      </View>
    );
  }

  const slide = slides[currentSlide];
  // Use absolute URL so mobile can reach backend-served images
  const imageUri = `${API_URL}/assets/generated/${post._id}/slide_${slide.slideNumber}.png`;

  return (
    <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      {/* Title */}
      <Text style={styles.topic} numberOfLines={2}>
        {post.topic}
      </Text>

      {/* Slide image */}
      <View style={styles.imageContainer}>
        <Image
          source={{ uri: imageUri }}
          style={styles.image}
          resizeMode="contain"
        />
        {/* Prev / Next */}
        <TouchableOpacity style={[styles.navBtn, styles.navLeft]} onPress={handlePrev}>
          <Text style={styles.navBtnText}>‹</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.navBtn, styles.navRight]} onPress={handleNext}>
          <Text style={styles.navBtnText}>›</Text>
        </TouchableOpacity>
      </View>

      {/* Slide counter + dots */}
      <View style={styles.dotsRow}>
        {slides.map((_, i) => (
          <TouchableOpacity key={i} onPress={() => setCurrentSlide(i)}>
            <View style={[styles.dot, i === currentSlide && styles.activeDot]} />
          </TouchableOpacity>
        ))}
      </View>
      <Text style={styles.slideCounter}>
        {currentSlide + 1} / {slides.length}
      </Text>

      {/* Caption & hashtags */}
      {(post.caption || post.hashtags?.length) ? (
        <View style={styles.captionBox}>
          <Text style={styles.captionLabel}>Caption</Text>
          {post.caption && <Text style={styles.captionText}>{post.caption}</Text>}
          {post.hashtags?.length ? (
            <Text style={styles.hashtags}>{post.hashtags.join(' ')}</Text>
          ) : null}
        </View>
      ) : null}

      {!!error && <Text style={styles.errorText}>{error}</Text>}

      {/* Action buttons */}
      {loading ? (
        <ActivityIndicator color="#6366F1" style={{ marginTop: 16 }} />
      ) : (
        <View style={styles.actions}>
          {post.status !== 'PUBLISHED' && post.status !== 'APPROVED' && (
            <>
              <TouchableOpacity
                style={[styles.actionBtn, styles.rejectBtn]}
                onPress={() => handleAction('REJECTED')}
              >
                <Text style={styles.actionBtnText}>✕ Reject</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.actionBtn, styles.regenBtn]}
                onPress={() => handleAction('RENDERING')}
              >
                <Text style={styles.actionBtnText}>↺ Regen</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.actionBtn, styles.approveBtn]}
                onPress={() => handleAction('APPROVED')}
              >
                <Text style={styles.actionBtnText}>✓ Approve</Text>
              </TouchableOpacity>
            </>
          )}
          {post.status === 'APPROVED' && (
            <TouchableOpacity
              style={[styles.actionBtn, styles.publishBtn]}
              onPress={handlePublish}
            >
              <Text style={styles.actionBtnText}>🚀 Publish to Instagram</Text>
            </TouchableOpacity>
          )}
          {post.status === 'PUBLISHED' && (
            <View style={styles.publishedBadge}>
              <Text style={styles.publishedText}>🎉 Successfully Published!</Text>
            </View>
          )}
        </View>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 16,
    gap: 12,
  },
  emptyContainer: {
    padding: 24,
    alignItems: 'center',
  },
  emptyText: {
    color: '#9CA3AF',
    fontSize: 14,
  },
  topic: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
    textAlign: 'center',
  },
  imageContainer: {
    width: CARD_WIDTH,
    height: CARD_WIDTH * 1.25, // 4:5 ratio — Instagram portrait
    backgroundColor: '#111128',
    borderRadius: 16,
    overflow: 'hidden',
    alignSelf: 'center',
    position: 'relative',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  navBtn: {
    position: 'absolute',
    top: '50%',
    marginTop: -20,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  navLeft: { left: 8 },
  navRight: { right: 8 },
  navBtnText: {
    color: '#FFFFFF',
    fontSize: 24,
    lineHeight: 28,
  },
  dotsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
    marginTop: 4,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#374151',
  },
  activeDot: {
    backgroundColor: '#6366F1',
    width: 18,
  },
  slideCounter: {
    textAlign: 'center',
    color: '#6B7280',
    fontSize: 12,
  },
  captionBox: {
    backgroundColor: '#1A1A2E',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#2D2D4E',
    gap: 6,
  },
  captionLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#9CA3AF',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  captionText: {
    color: '#E5E7EB',
    fontSize: 14,
    lineHeight: 20,
  },
  hashtags: {
    color: '#818CF8',
    fontSize: 13,
  },
  errorText: {
    color: '#FCA5A5',
    fontSize: 13,
    textAlign: 'center',
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
    justifyContent: 'center',
    flexWrap: 'wrap',
    marginTop: 8,
  },
  actionBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    minWidth: 90,
    alignItems: 'center',
  },
  rejectBtn: { backgroundColor: '#EF4444' },
  regenBtn: { backgroundColor: '#F59E0B' },
  approveBtn: { backgroundColor: '#22C55E' },
  publishBtn: {
    backgroundColor: '#6366F1',
    flex: 1,
    minWidth: '100%',
  },
  actionBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  publishedBadge: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 12,
  },
  publishedText: {
    color: '#86EFAC',
    fontSize: 16,
    fontWeight: '700',
  },
});
