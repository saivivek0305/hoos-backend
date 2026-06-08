import { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert, ActivityIndicator, TextInput, Linking, Modal, Keyboard } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import QRCode from 'react-native-qrcode-svg';
import { useAuth, apiFetch } from '../../src/auth';
import { colors, statusColor } from '../../src/theme';

export default function BookingDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { token, user } = useAuth();
  const router = useRouter();
  const [b, setB] = useState<any>(null);
  const [room, setRoom] = useState<any>(null);
  const [code, setCode] = useState('');
  const [calendarModalVisible, setCalendarModalVisible] = useState(false);
  const [syncingCalendar, setSyncingCalendar] = useState(false);

  async function load() {
    try {
      const data = await apiFetch(`/bookings/${id}`, token);
      setB(data);
      const r = await apiFetch(`/rooms/${data.room_id}`, token);
      setRoom(r);
    } catch (e: any) { Alert.alert('Error', e.message); }
  }
  useEffect(() => { load(); }, [id]);

  useEffect(() => {
    if (!token || !b || b.status !== 'approved') return;

    const interval = setInterval(async () => {
      try {
        const data = await apiFetch(`/bookings/${id}`, token);
        if (data && data.status === 'checked_in') {
          setB(data);
          Alert.alert('Checked In!', 'Admin has successfully verified your QR code and checked you in.');
        }
      } catch (e) {
        console.log('Polling check-in error:', e);
      }
    }, 3000);

    return () => clearInterval(interval);
  }, [id, token, b?.status]);

  function formatGCalDate(dateStr: string) {
    const d = new Date(dateStr);
    return d.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
  }

  async function handleCalendarSync(type: 'google' | 'outlook') {
    setSyncingCalendar(true);
    await new Promise(resolve => setTimeout(resolve, 1000));
    setSyncingCalendar(false);
    setCalendarModalVisible(false);

    let url = '';
    if (type === 'google') {
      url = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(b.title)}&dates=${formatGCalDate(b.start_time)}/${formatGCalDate(b.end_time)}&details=${encodeURIComponent(b.purpose || '')}&location=${encodeURIComponent(room.name + ', ' + room.floor)}`;
    } else {
      url = `https://outlook.live.com/calendar/0/deeplink/compose?path=/calendar/action/compose&rru=addevent&subject=${encodeURIComponent(b.title)}&startdt=${b.start_time}&enddt=${b.end_time}&body=${encodeURIComponent(b.purpose || '')}&location=${encodeURIComponent(room.name + ', ' + room.floor)}`;
    }

    try {
      await Linking.openURL(url);
    } catch (e: any) {
      Alert.alert('Error', 'Failed to open calendar link.');
    }
  }

  async function cancel() {
    Alert.alert('Cancel booking?', 'This cannot be undone', [
      { text: 'No', style: 'cancel' },
      { text: 'Yes', style: 'destructive', onPress: async () => {
        try {
          await apiFetch(`/bookings/${id}/cancel`, token, { method: 'POST' });
          load();
        } catch (e: any) { Alert.alert('Error', e.message); }
      } },
    ]);
  }

  async function checkin() {
    Keyboard.dismiss();
    try {
      await apiFetch(`/bookings/${id}/checkin`, token, { method: 'POST', body: JSON.stringify({ code: code || b.check_in_code }) });
      Alert.alert('Checked in!');
      load();
    } catch (e: any) { Alert.alert('Check-in failed', e.message); }
  }

  if (!b || !room) return <SafeAreaView style={styles.safe}><View style={styles.center}><ActivityIndicator color={colors.primary} /></View></SafeAreaView>;
  const s = statusColor[b.status] || statusColor.pending;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity testID="booking-back" onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={22} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Booking</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={{ padding: 24 }}>
        <View style={[styles.statusBox, { backgroundColor: s.bg }]}>
          <Text style={[styles.statusText, { color: s.fg }]}>{b.status.replace('_', ' ').toUpperCase()}</Text>
        </View>

        <Text style={styles.title}>{b.title}</Text>
        <Text style={styles.sub}>{room.name} · {room.floor}</Text>

        <View style={styles.card}>
          <Row icon="time-outline" label="Start" value={new Date(b.start_time).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })} />
          <Row icon="hourglass-outline" label="End" value={new Date(b.end_time).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })} />
          <Row icon="person-outline" label="Booked by" value={b.user_name} />
          {b.purpose && <Row icon="document-text-outline" label="Purpose" value={b.purpose} />}
        </View>

        {/* Calendar Sync Button */}
        <TouchableOpacity
          testID="add-to-calendar-btn"
          style={styles.calendarSyncBtn}
          onPress={() => setCalendarModalVisible(true)}
        >
          <Ionicons name="calendar-outline" size={18} color="#fff" />
          <Text style={styles.calendarSyncBtnText}>Add to Calendar</Text>
        </TouchableOpacity>

        {user?.role !== 'admin' && b.status === 'approved' && (
          <View style={styles.qrCard}>
            <Text style={styles.qrTitle}>Check-in code</Text>
            <View style={styles.qrWrap}>
              <QRCode value={`hoos:${b.booking_id}:${b.check_in_code}`} size={180} color="#000000" backgroundColor="#ffffff" />
            </View>
            <Text style={styles.code} testID="booking-code">{b.check_in_code}</Text>
            <Text style={styles.qrHint}>Show this code at the room to check in</Text>
            <TextInput
              testID="checkin-code-input"
              placeholder="Enter code to check in"
              placeholderTextColor={colors.textTertiary}
              style={styles.codeInput}
              value={code}
              onChangeText={(val) => {
                setCode(val);
                if (val.length === 6) {
                  Keyboard.dismiss();
                }
              }}
              keyboardType="number-pad"
              maxLength={6}
            />
            <TouchableOpacity testID="checkin-btn" style={styles.primaryBtn} onPress={checkin}>
              <Text style={styles.primaryBtnText}>Check in</Text>
            </TouchableOpacity>
          </View>
        )}

        {b.status === 'checked_in' && (
          <View style={[styles.qrCard, { alignItems: 'center' }]}>
            <Ionicons name="checkmark-circle" size={48} color={colors.successText} />
            <Text style={{ marginTop: 8, fontSize: 16, fontWeight: '700', color: colors.successText }}>Checked in</Text>
            <Text style={{ fontSize: 12, color: colors.textSecondary, marginTop: 4 }}>at {new Date(b.checked_in_at).toLocaleTimeString()}</Text>
          </View>
        )}

        {!['cancelled', 'completed'].includes(b.status) && (
          <TouchableOpacity testID="cancel-booking" style={styles.cancelBtn} onPress={cancel}>
            <Ionicons name="close-circle-outline" size={18} color={colors.dangerText} />
            <Text style={styles.cancelText}>Cancel booking</Text>
          </TouchableOpacity>
        )}
      </ScrollView>

      {/* Calendar Selection Modal */}
      <Modal visible={calendarModalVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            {syncingCalendar ? (
              <View style={styles.syncingWrapper}>
                <ActivityIndicator size="large" color={colors.primary} />
                <Text style={styles.syncingText}>Generating Calendar link...</Text>
              </View>
            ) : (
              <View style={{ width: '100%' }}>
                <Text style={styles.modalTitle}>Add to Calendar</Text>
                <Text style={styles.modalDesc}>Select your calendar provider to add this workspace booking</Text>

                <TouchableOpacity 
                  style={[styles.syncOptionBtn, { backgroundColor: '#4285F4' }]} 
                  onPress={() => handleCalendarSync('google')}
                >
                  <Ionicons name="logo-google" size={18} color="#fff" />
                  <Text style={styles.syncOptionBtnText}>Google Calendar</Text>
                </TouchableOpacity>

                <TouchableOpacity 
                  style={[styles.syncOptionBtn, { backgroundColor: '#0078D4' }]} 
                  onPress={() => handleCalendarSync('outlook')}
                >
                  <Ionicons name="logo-windows" size={18} color="#fff" />
                  <Text style={styles.syncOptionBtnText}>Outlook Calendar</Text>
                </TouchableOpacity>

                <TouchableOpacity style={styles.modalCancelBtn} onPress={() => setCalendarModalVisible(false)}>
                  <Text style={styles.modalCancelBtnText}>Cancel</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function Row({ icon, label, value }: { icon: any; label: string; value: string }) {
  return (
    <View style={styles.row}>
      <Ionicons name={icon} size={18} color={colors.textTertiary} />
      <View style={{ flex: 1 }}>
        <Text style={styles.rowLabel}>{label}</Text>
        <Text style={styles.rowValue}>{value}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 8 },
  backBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 16, fontWeight: '700', color: colors.textPrimary },
  statusBox: { alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, marginBottom: 12 },
  statusText: { fontSize: 11, fontWeight: '800', letterSpacing: 1 },
  title: { fontSize: 24, fontWeight: '800', color: colors.textPrimary },
  sub: { fontSize: 14, color: colors.textSecondary, marginTop: 4, marginBottom: 16 },
  card: { backgroundColor: colors.surface, borderRadius: 16, borderWidth: 1, borderColor: colors.border, padding: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderBottomWidth: 1, borderBottomColor: colors.border },
  rowLabel: { fontSize: 11, color: colors.textTertiary, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5 },
  rowValue: { fontSize: 14, color: colors.textPrimary, fontWeight: '600', marginTop: 2 },
  qrCard: { marginTop: 20, padding: 24, backgroundColor: colors.surface, borderRadius: 20, borderWidth: 1, borderColor: colors.border, alignItems: 'center' },
  qrTitle: { fontSize: 12, fontWeight: '700', color: colors.textTertiary, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 16 },
  qrWrap: { padding: 16, backgroundColor: '#fff', borderRadius: 12 },
  code: { fontSize: 32, fontWeight: '800', color: colors.primary, letterSpacing: 8, marginTop: 16 },
  qrHint: { fontSize: 12, color: colors.textTertiary, marginTop: 6, textAlign: 'center' },
  codeInput: { width: '100%', marginTop: 16, padding: 12, borderRadius: 10, borderWidth: 1, borderColor: colors.border, textAlign: 'center', fontSize: 18, letterSpacing: 4, color: colors.textPrimary },
  primaryBtn: { width: '100%', backgroundColor: colors.primary, paddingVertical: 14, borderRadius: 12, alignItems: 'center', marginTop: 10 },
  primaryBtnText: { color: '#fff', fontSize: 15, fontWeight: '700' },
  cancelBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 20, padding: 14, backgroundColor: colors.dangerBg, borderRadius: 12 },
  cancelText: { fontSize: 14, fontWeight: '700', color: colors.dangerText },
  calendarSyncBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 12, padding: 14, backgroundColor: colors.primary, borderRadius: 12 },
  calendarSyncBtnText: { fontSize: 14, fontWeight: '700', color: '#fff' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' },
  modalContent: { width: '80%', backgroundColor: '#fff', borderRadius: 20, padding: 24, alignItems: 'center' },
  modalTitle: { fontSize: 18, fontWeight: '800', color: colors.textPrimary, textAlign: 'center', marginBottom: 6 },
  modalDesc: { fontSize: 12, color: colors.textSecondary, textAlign: 'center', marginBottom: 20 },
  syncOptionBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingVertical: 12, borderRadius: 12, marginBottom: 10, width: '100%' },
  syncOptionBtnText: { color: '#fff', fontSize: 14, fontWeight: '700' },
  modalCancelBtn: { paddingVertical: 12, alignItems: 'center', width: '100%', marginTop: 6 },
  modalCancelBtnText: { color: colors.textTertiary, fontSize: 14, fontWeight: '600' },
  syncingWrapper: { alignItems: 'center', justifyContent: 'center', paddingVertical: 20 },
  syncingText: { fontSize: 14, fontWeight: '700', color: colors.textPrimary, marginTop: 12 },
});
