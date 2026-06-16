import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  SafeAreaView,
} from 'react-native';
import { InstagramConnectionCard } from './InstagramConnectionCard';
import { TopicSubmissionForm } from './TopicSubmissionForm';
import { PreviewCarousel } from './PreviewCarousel';
import { useAuth } from '../context/AuthContext';
import { getPost, getSlides, IPost, ISlide } from '../services/api';

const POLLING_STATUSES = new Set(['DRAFT', 'RENDERING']);

export const DashboardScreen: React.FC = () => {
  const { user, logout } = useAuth();
  const [pendingPostId, setPendingPostId] = useState<string | null>(null);
  const [generatingPost, setGeneratingPost] = useState<IPost | null>(null);
  const [slides, setSlides] = useState<ISlide[]>([]);
  const [pollError, setPollError] = useState<string | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const handleTopicSubmitted = (postId: string) => {
    setPendingPostId(postId);
    setGeneratingPost(null);
    setSlides([]);
    setPollError(null);
  };

  useEffect(() => {
    if (!pendingPostId) return;

    const poll = async () => {
      try {
        const data = await getPost(pendingPostId);
        const post: IPost = data.post;
        setGeneratingPost(post);

        if (!POLLING_STATUSES.has(post.status)) {
          if (pollRef.current) clearInterval(pollRef.current);
          if (post.status === 'PENDING_REVIEW') {
            const slideData = await getSlides(pendingPostId);
            setSlides(slideData.slides || []);
          }
        }
      } catch {
        setPollError('Lost connection to server. Please try again.');
        if (pollRef.current) clearInterval(pollRef.current);
      }
    };

    poll();
    pollRef.current = setInterval(poll, 4000);
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, [pendingPostId]);

  const handleStatusUpdate = (updatedPost: IPost) => {
    setGeneratingPost(updatedPost);
  };

  const handleNewPost = () => {
    setPendingPostId(null);
    setGeneratingPost(null);
    setSlides([]);
    setPollError(null);
  };

  const isGenerating = generatingPost && POLLING_STATUSES.has(generatingPost.status);
  const isPendingReview = generatingPost?.status === 'PENDING_REVIEW';
  const isFailed = generatingPost?.status === 'FAILED';
  const isApproved = generatingPost?.status === 'APPROVED';
  const isPublished = generatingPost?.status === 'PUBLISHED';

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>AI-Insta</Text>
          <Text style={styles.headerSub}>Welcome, {user?.email?.split('@')[0] || 'Creator'}</Text>
        </View>
        <TouchableOpacity style={styles.logoutBtn} onPress={logout}>
          <Text style={styles.logoutText}>Sign Out</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Instagram connection */}
        <InstagramConnectionCard />

        {/* ── No active post: show submission form ── */}
        {!generatingPost && (
          <>
            <View style={styles.heroSection}>
              <Text style={styles.heroTitle}>Create Content</Text>
              <Text style={styles.heroSub}>
                Submit a topic and AI will generate your Instagram educational carousel.
              </Text>
            </View>
            <TopicSubmissionForm onSubmitted={handleTopicSubmitted} />
          </>
        )}

        {/* ── Generating in progress ── */}
        {isGenerating && (
          <View style={styles.generatingContainer}>
            <ActivityIndicator size="large" color="#6366F1" />
            <Text style={styles.generatingTitle}>Generating Carousel…</Text>
            <Text style={styles.generatingTopic}>{generatingPost!.topic}</Text>
            <Text style={styles.generatingStatus}>
              Status:{' '}
              <Text style={styles.statusPill}>{generatingPost!.status}</Text>
            </Text>
            <Text style={styles.generatingHint}>This usually takes 20–40 seconds</Text>
            <TouchableOpacity onPress={handleNewPost} style={styles.cancelLink}>
              <Text style={styles.cancelLinkText}>Cancel and start over</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* ── Error ── */}
        {(isFailed || pollError) && (
          <View style={styles.errorContainer}>
            {isFailed && generatingPost?.failReason?.includes('QUOTA_EXHAUSTED') ? (
              <>
                <Text style={styles.errorEmoji}>⏳</Text>
                <Text style={styles.errorTitle}>Daily API Quota Reached</Text>
                <Text style={styles.errorBody}>
                  The Gemini free tier allows 20 requests per day. Quota resets at midnight UTC.
                </Text>
              </>
            ) : (
              <>
                <Text style={styles.errorTitle}>
                  {isFailed ? 'Generation failed.' : pollError}
                </Text>
                {isFailed && (
                  <Text style={styles.errorBody}>
                    The AI pipeline encountered an error. Please try again.
                  </Text>
                )}
              </>
            )}
            <TouchableOpacity style={styles.backBtn} onPress={handleNewPost}>
              <Text style={styles.backBtnText}>Back to Dashboard</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* ── Pending review ── */}
        {isPendingReview && generatingPost && (
          <>
            <Text style={styles.reviewTitle}>Review Your Carousel</Text>
            <Text style={styles.reviewSub}>Content is ready — approve, reject, or regenerate.</Text>
            {slides.length === 0 ? (
              <View style={styles.noSlidesBox}>
                <Text style={styles.noSlidesText}>
                  Content generated but slides are still processing…
                </Text>
                <TouchableOpacity
                  style={styles.refreshBtn}
                  onPress={async () => {
                    try {
                      const slideData = await getSlides(generatingPost._id);
                      setSlides(slideData.slides || []);
                    } catch { /* ignore */ }
                  }}
                >
                  <Text style={styles.refreshBtnText}>Refresh Slides</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <PreviewCarousel
                post={generatingPost}
                slides={slides}
                onStatusUpdate={handleStatusUpdate}
              />
            )}
            <TouchableOpacity onPress={handleNewPost} style={styles.cancelLink}>
              <Text style={styles.cancelLinkText}>Create Another Post</Text>
            </TouchableOpacity>
          </>
        )}

        {/* ── Approved / Published ── */}
        {(isApproved || isPublished) && generatingPost && (
          <>
            <PreviewCarousel
              post={generatingPost}
              slides={slides}
              onStatusUpdate={handleStatusUpdate}
            />
            <TouchableOpacity onPress={handleNewPost} style={styles.cancelLink}>
              <Text style={styles.cancelLinkText}>Create Another Post</Text>
            </TouchableOpacity>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#0F0F1A',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#1E1E3A',
    backgroundColor: '#0F0F1A',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.5,
  },
  headerSub: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 1,
  },
  logoutBtn: {
    backgroundColor: '#1F1F35',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#2D2D4E',
  },
  logoutText: {
    color: '#9CA3AF',
    fontSize: 13,
    fontWeight: '500',
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    gap: 16,
    paddingBottom: 40,
  },
  heroSection: {
    alignItems: 'center',
    paddingVertical: 16,
  },
  heroTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.5,
  },
  heroSub: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 20,
  },
  generatingContainer: {
    alignItems: 'center',
    paddingVertical: 40,
    gap: 12,
    backgroundColor: '#1A1A2E',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#2D2D4E',
  },
  generatingTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  generatingTopic: {
    fontSize: 14,
    color: '#C4B5FD',
    fontWeight: '500',
  },
  generatingStatus: {
    fontSize: 13,
    color: '#9CA3AF',
  },
  statusPill: {
    color: '#FBBF24',
    fontWeight: '600',
  },
  generatingHint: {
    fontSize: 12,
    color: '#6B7280',
  },
  errorContainer: {
    backgroundColor: '#1D1010',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderColor: '#7F1D1D',
  },
  errorEmoji: {
    fontSize: 36,
  },
  errorTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FCA5A5',
    textAlign: 'center',
  },
  errorBody: {
    fontSize: 13,
    color: '#F87171',
    textAlign: 'center',
    lineHeight: 18,
  },
  backBtn: {
    backgroundColor: '#374151',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    marginTop: 4,
  },
  backBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },
  reviewTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#FFFFFF',
    textAlign: 'center',
  },
  reviewSub: {
    fontSize: 13,
    color: '#9CA3AF',
    textAlign: 'center',
  },
  noSlidesBox: {
    backgroundColor: '#1A1A2E',
    borderRadius: 14,
    padding: 20,
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderColor: '#F59E0B',
  },
  noSlidesText: {
    color: '#FCD34D',
    fontSize: 13,
    textAlign: 'center',
  },
  refreshBtn: {
    backgroundColor: '#D97706',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  refreshBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },
  cancelLink: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  cancelLinkText: {
    color: '#818CF8',
    fontSize: 14,
    textDecorationLine: 'underline',
  },
});
