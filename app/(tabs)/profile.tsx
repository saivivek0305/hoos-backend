import { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, ActivityIndicator, Alert, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth, apiFetch } from '../../src/auth';
import { colors } from '../../src/theme';

export default function Profile() {
  const { user, logout, token } = useAuth();
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);
  const [counts, setCounts] = useState({ total: 2, approved: 1, completed: 0 });

  useEffect(() => {
    (async () => {
      try {
        const bookings = await apiFetch('/bookings/mine', token);
        if (bookings && bookings.length > 0) {
          const total = bookings.length;
          const approved = bookings.filter((b: any) => b.status === 'approved' || b.status === 'checked_in').length;
          const completed = bookings.filter((b: any) => b.status === 'completed').length;
          setCounts({ total, approved, completed });
        }
      } catch (e) {
        console.log('Error fetching user stats:', e);
      }
    })();
  }, [token]);

  async function doLogout() {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await logout();
    } catch (e) {
      console.log('Logout error', e);
    }
    setSigningOut(false);
    router.replace('/(auth)/login');
  }

  // Get user initials e.g. "AJ" for Alex Johnson
  const getInitials = () => {
    if (user?.name) {
      const parts = user.name.split(' ');
      if (parts.length >= 2) {
        return (parts[0][0] + parts[1][0]).toUpperCase();
      }
      return user.name.slice(0, 2).toUpperCase();
    }
    return 'AJ';
  };

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        
        {/* Deep blue curved header banner */}
        <View style={styles.headerBanner}>
          <Text style={styles.bannerAvatar}>{getInitials()}</Text>
          <Text style={styles.userName} testID="profile-name">{user?.name || 'Alex Johnson'}</Text>
          
          <View style={styles.badgeRow}>
            <View style={styles.roleBadge}>
              <Ionicons name="shield-outline" size={13} color="#FFFFFF" style={{ marginRight: 4 }} />
              <Text style={styles.roleText}>{user?.role === 'admin' ? 'Admin' : 'Employee'}</Text>
            </View>
          </View>
          
          <Text style={styles.userDept}>Engineering</Text>
          <Text style={styles.userCode}>EMP-001</Text>
        </View>

        {/* Floating stats card block */}
        <View style={styles.statsFloatCard}>
          <View style={styles.statColumn}>
            <Text style={styles.statVal}>{counts.total}</Text>
            <Text style={styles.statLbl}>Total</Text>
          </View>
          <View style={styles.statsDivider} />
          <View style={styles.statColumn}>
            <Text style={[styles.statVal, { color: '#10B981' }]}>{counts.approved}</Text>
            <Text style={styles.statLbl}>Approved</Text>
          </View>
          <View style={styles.statsDivider} />
          <View style={styles.statColumn}>
            <Text style={[styles.statVal, { color: '#F59E0B' }]}>{counts.completed}</Text>
            <Text style={styles.statLbl}>Completed</Text>
          </View>
        </View>

        {/* SETTINGS header */}
        <Text style={styles.settingsHeader}>SETTINGS</Text>

        {/* Settings cards list */}
        <View style={styles.settingsBox}>
          <SettingRow
            icon="notifications-outline"
            title="Notifications"
            sub="Enabled"
            onPress={() => router.push('/notifications')}
          />
          <SettingRow
            icon="calendar-outline"
            title="Calendar Sync"
            sub="Not connected"
            onPress={() => Alert.alert('Calendar Sync', 'Sync your workspace bookings with Google Calendar or Microsoft Outlook.')}
          />
          <SettingRow
            icon="shield-outline"
            title="Privacy"
            sub="Manage your data"
            onPress={() => Alert.alert('Privacy settings', 'Data usage and policy settings')}
          />
          <SettingRow
            icon="help-circle-outline"
            title="Help & Support"
            sub="FAQs and contact"
            onPress={() => Alert.alert('Help & Support', 'Reach out to support@hoos.com')}
          />
          <SettingRow
            icon="information-circle-outline"
            title="About HOOS"
            sub="v1.0.0"
            isLast
            onPress={() => Alert.alert('HOOS Hybrid Office Operating System', 'Built for premium hybrid workplace management.')}
          />
        </View>

        {/* Corporate branding text card */}
        <View style={styles.brandFooterCard}>
          <Text style={styles.brandNameText}>HOOS — Hybrid Office Operating System</Text>
          <Text style={styles.brandVersionText}>Version 1.0.0</Text>
        </View>

        <Pressable
          testID="profile-logout"
          style={({ pressed }) => [styles.logoutBtn, pressed && { opacity: 0.85 }]}
          onPress={doLogout}
          disabled={signingOut}
        >
          {signingOut ? (
            <ActivityIndicator color={colors.dangerText} />
          ) : (
            <View style={styles.logoutInner}>
              <Ionicons name="log-out-outline" size={20} color={colors.dangerText} />
              <Text style={styles.logoutBtnText}>Sign Out</Text>
            </View>
          )}
        </Pressable>

      </ScrollView>
    </SafeAreaView>
  );
}

function SettingRow({ icon, title, sub, onPress, isLast }: { icon: any; title: string; sub: string; onPress: () => void; isLast?: boolean }) {
  return (
    <TouchableOpacity
      style={[styles.settingRow, isLast && { borderBottomWidth: 0 }]}
      onPress={onPress}
    >
      <View style={styles.settingIconBg}>
        <Ionicons name={icon} size={20} color={colors.primary} />
      </View>
      <View style={styles.settingTextWrap}>
        <Text style={styles.settingTitle}>{title}</Text>
        <Text style={styles.settingSub}>{sub}</Text>
      </View>
      <Ionicons name="chevron-forward" size={16} color={colors.textTertiary} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  scroll: { paddingBottom: 48 },
  headerBanner: { backgroundColor: colors.primary, alignItems: 'center', paddingTop: 40, paddingBottom: 56, borderBottomLeftRadius: 28, borderBottomRightRadius: 28 },
  bannerAvatar: { fontSize: 44, fontWeight: '800', color: '#fff', textAlign: 'center', marginBottom: 12 },
  userName: { fontSize: 24, fontWeight: '800', color: '#fff' },
  badgeRow: { flexDirection: 'row', marginTop: 8, alignItems: 'center' },
  roleBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255, 255, 255, 0.1)', paddingHorizontal: 12, paddingVertical: 4, borderRadius: 20, borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.25)' },
  roleText: { fontSize: 11, fontWeight: '700', color: '#FFFFFF', textTransform: 'capitalize' },
  userDept: { fontSize: 13, color: '#B6D7C9', fontWeight: '600', marginTop: 8 },
  userCode: { fontSize: 11, color: '#B6D7C9', fontWeight: '500', marginTop: 2 },
  statsFloatCard: { flexDirection: 'row', backgroundColor: '#fff', borderRadius: 20, marginHorizontal: 24, paddingVertical: 18, marginTop: -28, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 10, elevation: 4, borderWidth: 1, borderColor: colors.border },
  statColumn: { flex: 1, alignItems: 'center', gap: 2 },
  statVal: { fontSize: 20, fontWeight: '800', color: colors.textPrimary },
  statLbl: { fontSize: 11, color: colors.textTertiary, fontWeight: '600', textTransform: 'uppercase' },
  statsDivider: { width: 1, height: '70%', backgroundColor: '#F1F5F9', alignSelf: 'center' },
  settingsHeader: { fontSize: 12, fontWeight: '700', color: colors.textTertiary, textTransform: 'uppercase', letterSpacing: 1.5, marginLeft: 24, marginTop: 28, marginBottom: 12 },
  settingsBox: { backgroundColor: '#fff', borderRadius: 20, borderWidth: 1, borderColor: colors.border, marginHorizontal: 24, paddingHorizontal: 4, overflow: 'hidden', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.02, shadowRadius: 6, elevation: 2 },
  settingRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, paddingHorizontal: 16, borderBottomWidth: 1, borderBottomColor: '#F1F5F9', gap: 14 },
  settingIconBg: { width: 40, height: 40, borderRadius: 12, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  settingTextWrap: { flex: 1, gap: 2 },
  settingTitle: { fontSize: 15, fontWeight: '700', color: colors.textPrimary },
  settingSub: { fontSize: 12, color: colors.textSecondary, fontWeight: '500' },
  brandFooterCard: { backgroundColor: '#F1F5F9', borderRadius: 14, paddingVertical: 14, alignItems: 'center', justifyContent: 'center', marginHorizontal: 24, marginTop: 28, marginBottom: 14, borderWidth: 1, borderColor: colors.border },
  brandNameText: { fontSize: 12, fontWeight: '600', color: colors.textSecondary },
  brandVersionText: { fontSize: 11, fontWeight: '500', color: colors.textTertiary, marginTop: 2 },
  logoutBtn: { backgroundColor: '#FEE2E2', borderRadius: 14, marginHorizontal: 24, paddingVertical: 16, alignItems: 'center', justifyContent: 'center' },
  logoutInner: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  logoutBtnText: { fontSize: 15, fontWeight: '800', color: colors.dangerText },
});
