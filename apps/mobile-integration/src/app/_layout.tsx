import { Tabs } from 'expo-router';
import { AuthProvider, useAuth } from '../context/AuthContext';
import { LoginScreen } from '../components/LoginScreen';
import { View, ActivityIndicator, Text } from 'react-native';

// ── Tab icon helper ──────────────────────────────────────────────────────────
function EmojiIcon({ emoji, focused }: { emoji: string; focused: boolean }) {
  return (
    <Text style={{ fontSize: 20, opacity: focused ? 1 : 0.45 }}>{emoji}</Text>
  );
}

// ── Inner layout that can read AuthContext ────────────────────────────────────
function RootLayout() {
  const { token, loading } = useAuth();

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#0F0F1A' }}>
        <ActivityIndicator size="large" color="#6366F1" />
      </View>
    );
  }

  if (!token) {
    return <LoginScreen />;
  }

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: '#0F0F1A',
          borderTopColor: '#1E1E3A',
          borderTopWidth: 1,
          height: 62,
          paddingBottom: 10,
        },
        tabBarActiveTintColor: '#818CF8',
        tabBarInactiveTintColor: '#4B5563',
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Create',
          tabBarIcon: ({ focused }) => <EmojiIcon emoji="✨" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="history"
        options={{
          title: 'History',
          tabBarIcon: ({ focused }) => <EmojiIcon emoji="📋" focused={focused} />,
        }}
      />
      {/* Hidden route — only reachable via deep link */}
      <Tabs.Screen
        name="auth-callback"
        options={{ href: null }}
      />
      {/* Remove default expo template routes */}
      <Tabs.Screen
        name="explore"
        options={{ href: null }}
      />
    </Tabs>
  );
}

// ── Root export wraps everything in AuthProvider ──────────────────────────────
export default function Layout() {
  return (
    <AuthProvider>
      <RootLayout />
    </AuthProvider>
  );
}
