import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import { getInstagramConnectionStatus, getInstagramConnectUrl, exchangeInstagramCode } from '../services/api';

type ConnectionStatus = {
  configured: boolean;
  missing: string[];
  connected: boolean;
  account: {
    instagramUsername: string | null;
    instagramAccountId: string;
    facebookPageName: string | null;
    tokenExpiresAt: string | null;
  } | null;
};

const REDIRECT_URI =
  process.env.EXPO_PUBLIC_INSTAGRAM_REDIRECT_URI || 'https://your-domain.com/mobile-auth';

// The backend /mobile-auth route redirects to this deep link after OAuth.
// expo-web-browser intercepts it without needing a native build or Universal Links.
const DEEP_LINK_SCHEME = 'aiinsta://auth-callback';

export const InstagramConnectionCard: React.FC = () => {
  const [status, setStatus] = useState<ConnectionStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadStatus = async () => {
      try {
        const response = await getInstagramConnectionStatus();
        setStatus(response);
      } catch (err: any) {
        setError(err.response?.data?.error || 'Failed to load Instagram status.');
      } finally {
        setLoading(false);
      }
    };
    void loadStatus();
  }, []);

  const handleConnect = async () => {
    try {
      setConnecting(true);
      setError(null);

      // Get the Instagram OAuth URL from the backend
      const response = await getInstagramConnectUrl(REDIRECT_URI);

      // Open in-app browser. The second arg tells expo-web-browser to watch
      // for any URL starting with DEEP_LINK_SCHEME and intercept it.
      // Our backend /mobile-auth route redirects to aiinsta://auth-callback?code=...
      const result = await WebBrowser.openAuthSessionAsync(response.url, DEEP_LINK_SCHEME);

      if (result.type !== 'success') {
        // User cancelled or browser closed without completing
        setError('Instagram connection was cancelled.');
        return;
      }

      // Parse the code out of the intercepted URL: aiinsta://auth-callback?code=XXX
      const interceptedUrl = result.url;
      const codeMatch = interceptedUrl.match(/[?&]code=([^&]+)/);
      const errorMatch = interceptedUrl.match(/[?&]error=1/);

      if (errorMatch) {
        const descMatch = interceptedUrl.match(/error_description=([^&]+)/);
        const desc = descMatch ? decodeURIComponent(descMatch[1]) : 'OAuth error';
        setError(desc);
        return;
      }

      if (!codeMatch) {
        setError('No authorization code received from Instagram.');
        return;
      }

      const code = decodeURIComponent(codeMatch[1]);

      // Exchange the code with our backend (same as the web app does)
      await exchangeInstagramCode(code, REDIRECT_URI);

      // Reload connection status
      const fresh = await getInstagramConnectionStatus();
      setStatus(fresh);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to connect Instagram.');
    } finally {
      setConnecting(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.card}>
        <ActivityIndicator color="#6366F1" />
        <Text style={styles.loadingText}>Checking Instagram connection…</Text>
      </View>
    );
  }

  const isConnected = status?.configured && status.connected;

  return (
    <View style={[styles.card, isConnected && styles.connectedCard]}>
      <View style={styles.row}>
        <View style={[styles.dot, isConnected ? styles.dotGreen : styles.dotOrange]} />
        <View style={styles.textBlock}>
          <Text style={styles.title}>Instagram</Text>
          {!status?.configured && (
            <Text style={styles.subRed}>Missing env vars: {status?.missing.join(', ')}</Text>
          )}
          {isConnected && (
            <Text style={styles.subGreen}>
              @{status?.account?.instagramUsername || 'connected'}
              {status?.account?.facebookPageName ? ` · ${status.account.facebookPageName}` : ''}
            </Text>
          )}
          {status?.configured && !status.connected && (
            <Text style={styles.subGray}>Not connected — tap to link your account</Text>
          )}
          {status?.account?.tokenExpiresAt && (
            <Text style={styles.expiry}>
              Token expires {new Date(status.account.tokenExpiresAt).toLocaleDateString()}
            </Text>
          )}
        </View>

        {!isConnected && (
          <TouchableOpacity
            style={[styles.connectBtn, (connecting || !status?.configured) && styles.btnDisabled]}
            onPress={handleConnect}
            disabled={connecting || !status?.configured}
          >
            {connecting ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <Text style={styles.connectBtnText}>Connect</Text>
            )}
          </TouchableOpacity>
        )}
      </View>

      {!!error && <Text style={styles.errorText}>{error}</Text>}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#1A1A2E',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#2D2D4E',
    marginBottom: 16,
  },
  connectedCard: {
    borderColor: '#22C55E',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  dotGreen: { backgroundColor: '#22C55E' },
  dotOrange: { backgroundColor: '#F97316' },
  textBlock: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  subGreen: {
    fontSize: 12,
    color: '#86EFAC',
  },
  subRed: {
    fontSize: 12,
    color: '#FCA5A5',
  },
  subGray: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  expiry: {
    fontSize: 11,
    color: '#6B7280',
    marginTop: 2,
  },
  connectBtn: {
    backgroundColor: '#6366F1',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    minWidth: 80,
    alignItems: 'center',
  },
  btnDisabled: {
    opacity: 0.5,
  },
  connectBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },
  loadingText: {
    color: '#9CA3AF',
    fontSize: 13,
    textAlign: 'center',
    marginTop: 8,
  },
  errorText: {
    color: '#FCA5A5',
    fontSize: 12,
    marginTop: 8,
  },
});
