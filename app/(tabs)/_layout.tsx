import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../src/theme';
import { useAuth, apiFetch } from '../../src/auth';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { View, Text, ActivityIndicator, TouchableOpacity, StyleSheet } from 'react-native';

export default function TabsLayout() {
  const { user, token, loading } = useAuth();
  const router = useRouter();
  const [toast, setToast] = useState<{ title: string; body: string } | null>(null);
  const [seenNotifIds, setSeenNotifIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!loading && !user) router.replace('/(auth)/login');
  }, [user, loading]);

  useEffect(() => {
    if (!token || !user) return;

    let isMounted = true;

    // Fetch initial notifications to seed the seen list
    (async () => {
      try {
        const notifs = await apiFetch('/notifications', token);
        if (isMounted && notifs) {
          const ids = new Set<string>((notifs as any[]).map(n => n.notif_id));
          setSeenNotifIds(ids);
        }
      } catch (e) {
        console.log('Error fetching initial notifications:', e);
      }
    })();

    // Poll notifications every 20 seconds
    const interval = setInterval(async () => {
      try {
        const notifs = await apiFetch('/notifications', token);
        if (!isMounted || !notifs) return;

        const newNotifs = (notifs as any[]).filter(n => !seenNotifIds.has(n.notif_id));
        
        if (newNotifs.length > 0) {
          // Update seen list
          setSeenNotifIds(prev => {
            const next = new Set(prev);
            newNotifs.forEach(n => next.add(n.notif_id));
            return next;
          });

          // Toast the newest unread notification
          const unreadNew = newNotifs.filter(n => !n.read);
          if (unreadNew.length > 0) {
            setToast({
              title: unreadNew[0].title,
              body: unreadNew[0].body
            });
            // Auto hide after 4 seconds
            setTimeout(() => {
              if (isMounted) setToast(null);
            }, 4000);
          }
        }
      } catch (e) {
        console.log('Error polling notifications:', e);
      }
    }, 20000);

    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [token, user, seenNotifIds]);

  if (loading || !user) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg }}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  const isStaff = (user.role as string) === 'admin' || (user.role as string) === 'hr' || (user.role as string) === 'manager';

  return (
    <View style={{ flex: 1 }}>
      <Tabs
        screenOptions={({ route }) => ({
          headerShown: false,
          tabBarActiveTintColor: colors.primary,
          tabBarInactiveTintColor: colors.textTertiary,
          tabBarStyle: {
            backgroundColor: colors.surface,
            borderTopLeftRadius: 24,
            borderTopRightRadius: 24,
            height: 75,
            paddingTop: 8,
            paddingBottom: 16,
            borderTopWidth: 1,
            borderTopColor: '#F1F5F9',
            shadowColor: '#000',
            shadowOffset: { width: 0, height: -4 },
            shadowOpacity: 0.04,
            shadowRadius: 8,
            elevation: 8,
          },
          tabBarLabel: ({ color, focused }) => {
            let label = '';
            if (route.name === 'index') label = 'Home';
            else if (route.name === 'rooms') label = 'Rooms';
            else if (route.name === 'bookings') label = 'Bookings';
            else if (route.name === 'analytics') label = 'Admin';
            else if (route.name === 'profile') label = 'Profile';

            return (
              <View style={{ alignItems: 'center', height: 22, justifyContent: 'center' }}>
                <Text style={{ fontSize: 11, fontWeight: focused ? '700' : '600', color, marginBottom: focused ? 0 : 3 }}>
                  {label}
                </Text>
                {focused && (
                  <View style={{ width: 16, height: 3, backgroundColor: colors.primary, borderRadius: 2, marginTop: 1 }} />
                )}
              </View>
            );
          }
        })}
      >
        <Tabs.Screen
          name="index"
          options={{
            tabBarIcon: ({ color, size, focused }) => <Ionicons name={focused ? "home" : "home-outline"} size={size} color={color} />,
          }}
        />
        <Tabs.Screen
          name="rooms"
          options={{
            tabBarIcon: ({ color, size, focused }) => <Ionicons name={focused ? "grid" : "grid-outline"} size={size} color={color} />,
          }}
        />
        <Tabs.Screen
          name="bookings"
          options={{
            tabBarIcon: ({ color, size, focused }) => <Ionicons name={focused ? "calendar" : "calendar-outline"} size={size} color={color} />,
          }}
        />
        <Tabs.Screen
          name="analytics"
          options={{
            href: isStaff ? '/(tabs)/analytics' : null,
            tabBarIcon: ({ color, size, focused }) => <Ionicons name={focused ? "shield" : "shield-outline"} size={size} color={color} />,
          }}
        />
        <Tabs.Screen
          name="profile"
          options={{
            tabBarIcon: ({ color, size, focused }) => <Ionicons name={focused ? "person" : "person-outline"} size={size} color={color} />,
          }}
        />
      </Tabs>

      {/* Toast Alert Banner */}
      {toast && (
        <TouchableOpacity
          testID="in-app-notification-toast"
          style={styles.toastContainer}
          activeOpacity={0.9}
          onPress={() => {
            setToast(null);
            router.push('/notifications');
          }}
        >
          <View style={styles.toastAccentBar} />
          <View style={styles.toastContent}>
            <View style={styles.toastHeader}>
              <Ionicons name="notifications" size={18} color={colors.primary} />
              <Text style={styles.toastTitle} numberOfLines={1}>{toast.title}</Text>
              <TouchableOpacity style={styles.toastCloseBtn} onPress={() => setToast(null)}>
                <Ionicons name="close" size={18} color={colors.textTertiary} />
              </TouchableOpacity>
            </View>
            <Text style={styles.toastBody} numberOfLines={2}>{toast.body}</Text>
          </View>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  toastContainer: {
    position: 'absolute',
    top: 50,
    left: 16,
    right: 16,
    backgroundColor: '#fff',
    borderRadius: 16,
    flexDirection: 'row',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
    elevation: 10,
    overflow: 'hidden',
    zIndex: 9999,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  toastAccentBar: {
    width: 6,
    backgroundColor: colors.primary,
  },
  toastContent: {
    flex: 1,
    padding: 14,
  },
  toastHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  toastTitle: {
    flex: 1,
    fontSize: 14,
    fontWeight: '800',
    color: colors.textPrimary,
    marginLeft: 8,
  },
  toastCloseBtn: {
    padding: 2,
  },
  toastBody: {
    fontSize: 12,
    color: colors.textSecondary,
    lineHeight: 16,
    paddingLeft: 26,
  },
});
