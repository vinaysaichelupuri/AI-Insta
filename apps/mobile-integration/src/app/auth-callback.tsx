import React, { useEffect, useState } from 'react';
import { View, Text, ActivityIndicator, StyleSheet } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { exchangeInstagramCode } from '../services/api';

const REDIRECT_URI =
  process.env.EXPO_PUBLIC_INSTAGRAM_REDIRECT_URI || 'https://your-domain.com/mobile-auth';

/**
 * This screen handles the Instagram OAuth deep-link callback.
 * 
 * Flow:
 * 1. User taps "Connect Instagram" → app opens in-app browser with OAuth URL.
 * 2. Instagram redirects to REDIRECT_URI (your HTTPS backend/mobile-auth URL).
 * 3. The OS detects that URL belongs to this app (Universal Link/App Link)
 *    and opens this screen with the ?code=... query param.
 * 4. We call the backend to exchange the code for tokens.
 * 5. Navigate back to dashboard.
 */
export default function AuthCallbackScreen() {
  const params = useLocalSearchParams<{ code?: string; error?: string; error_description?: string }>();
  const router = useRouter();
  const [message, setMessage] = useState('Completing Instagram connection…');

  useEffect(() => {
    const connect = async () => {
      const { code, error, error_description } = params;

      if (error || error_description) {
        setMessage(error_description || error || 'Instagram connection was cancelled.');
        setTimeout(() => router.replace('/'), 3000);
        return;
      }

      if (!code) {
        setMessage('No authorization code was returned by Instagram.');
        setTimeout(() => router.replace('/'), 3000);
        return;
      }

      try {
        await exchangeInstagramCode(code, REDIRECT_URI);
        setMessage('Instagram connected! Redirecting…');
        router.replace('/');
      } catch (err: any) {
        setMessage(err.response?.data?.error || 'Failed to connect Instagram account.');
        setTimeout(() => router.replace('/'), 3000);
      }
    };

    void connect();
  }, []);

  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color="#6366F1" />
      <Text style={styles.title}>Instagram Setup</Text>
      <Text style={styles.message}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F0F1A',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    gap: 16,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  message: {
    fontSize: 14,
    color: '#9CA3AF',
    textAlign: 'center',
    lineHeight: 20,
  },
});
