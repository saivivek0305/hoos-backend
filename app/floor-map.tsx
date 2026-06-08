import React, { useEffect, useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Alert, Dimensions
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth, apiFetch } from '../src/auth';
import { colors } from '../src/theme';

const { width } = Dimensions.get('window');

const FLOORS = ['2F', '3F', '4F', '5F', '6F'];

interface Room {
  room_id: string;
  name: string;
  type: string;
  capacity: number;
  floor: string;
  status?: 'Available' | 'Busy' | 'Maintenance';
}

export default function FloorMap() {
  const { token } = useAuth();
  const router = useRouter();
  const [selectedFloor, setSelectedFloor] = useState('2F');
  const [rooms, setRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState(true);

  const loadRooms = useCallback(async () => {
    try {
      setLoading(true);
      const rData = await apiFetch('/rooms', token);
      
      // Enrich names and mock statuses to match index.tsx
      const enriched = (rData || []).map((rm: any) => {
        let mappedName = rm.name;
        if (rm.room_id === 'room_aurora') mappedName = 'Boardroom Alpha';
        else if (rm.room_id === 'room_nimbus') mappedName = 'Meeting Room B-204';
        else if (rm.room_id === 'room_orion') mappedName = 'HR Cabin 1';
        else if (rm.room_id === 'room_vega') mappedName = 'Focus Pod 3';
        else if (rm.room_id === 'room_lyra') mappedName = 'Quiet Room Q-02';
        else if (rm.room_id === 'room_helix') mappedName = 'Conference Hall C-1';

        // Mock status
        let status: 'Available' | 'Busy' | 'Maintenance' = 'Available';
        if (rm.room_id === 'room_vega') status = 'Available';
        else if (rm.room_id === 'room_lyra') status = 'Maintenance';
        else if (rm.room_id === 'room_orion') status = 'Busy';

        return { ...rm, name: mappedName, status };
      });
      setRooms(enriched);
    } catch (e) {
      console.log(e);
      Alert.alert('Error', 'Failed to fetch office rooms.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadRooms();
  }, [loadRooms]);

  const floorRooms = rooms.filter(r => r.floor === selectedFloor);

  // Helper to render room color-coded statuses
  const getStatusColor = (status?: string) => {
    if (status === 'Busy') return { bg: colors.dangerBg, border: colors.dangerText, text: colors.dangerText };
    if (status === 'Maintenance') return { bg: colors.warningBg, border: colors.warningText, text: colors.warningText };
    return { bg: colors.successBg, border: colors.successText, text: colors.successText };
  };

  // Render stylized office elements for each floor
  const renderFloorPlan = () => {
    return (
      <View style={styles.floorPlanContainer}>
        {/* Core Office Structure */}
        <View style={styles.lobbyArea}>
          <Ionicons name="home-outline" size={24} color={colors.textSecondary} />
          <Text style={styles.lobbyText}>Floor Lobby & Reception</Text>
        </View>

        {/* Elevator & Stairs block */}
        <View style={styles.structuralRow}>
          <View style={styles.elevatorBox}>
            <Ionicons name="swap-vertical-outline" size={18} color={colors.textTertiary} />
            <Text style={styles.structuralText}>Elevator</Text>
          </View>
          <View style={styles.stairsBox}>
            <Ionicons name="git-commit-outline" size={18} color={colors.textTertiary} />
            <Text style={styles.structuralText}>Stairs</Text>
          </View>
        </View>

        {/* Dynamic / Seeded Rooms visual layout */}
        <View style={styles.roomsLayoutArea}>
          {floorRooms.length === 0 ? (
            <View style={styles.noRoomsLayout}>
              <Text style={styles.noRoomsText}>No workspaces registered on floor {selectedFloor}</Text>
            </View>
          ) : (
            <View style={styles.gridRooms}>
              {floorRooms.map((room, idx) => {
                const colorsInfo = getStatusColor(room.status);
                return (
                  <TouchableOpacity
                    key={room.room_id}
                    style={[
                      styles.roomCard,
                      {
                        backgroundColor: colorsInfo.bg,
                        borderColor: colorsInfo.border,
                        borderWidth: 2,
                      }
                    ]}
                    onPress={() => router.push(`/room/${room.room_id}`)}
                  >
                    <Ionicons 
                      name={room.type === 'desk' ? 'laptop-outline' : 'business-outline'} 
                      size={20} 
                      color={colorsInfo.text} 
                    />
                    <Text style={[styles.roomCardName, { color: colors.textPrimary }]} numberOfLines={1}>
                      {room.name}
                    </Text>
                    <Text style={[styles.roomCardType, { color: colors.textSecondary }]}>
                      {room.type.replace('_', ' ')}
                    </Text>
                    <View style={[styles.statusTag, { backgroundColor: colorsInfo.border }]}>
                      <Text style={styles.statusTagText}>{room.status || 'Available'}</Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}
        </View>

        {/* Bottom Hallway indicator */}
        <View style={styles.hallwayLine}>
          <Text style={styles.hallwayText}>MAIN OFFICE HALLWAY</Text>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={24} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.title}>Interactive Floor Map</Text>
        <View style={{ width: 40 }} />
      </View>

      {/* Floor Select Tabs */}
      <View style={styles.tabsContainer}>
        {FLOORS.map(floor => (
          <TouchableOpacity
            key={floor}
            style={[styles.tab, selectedFloor === floor && styles.tabActive]}
            onPress={() => setSelectedFloor(floor)}
          >
            <Text style={[styles.tabText, selectedFloor === floor && styles.tabTextActive]}>
              {floor}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Info Legend */}
        <View style={styles.legendContainer}>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: colors.successText }]} />
            <Text style={styles.legendLabel}>Available</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: colors.dangerText }]} />
            <Text style={styles.legendLabel}>Busy</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: colors.warningText }]} />
            <Text style={styles.legendLabel}>Maintenance</Text>
          </View>
        </View>

        {/* Floor Plan Visualizer */}
        {loading ? (
          <View style={styles.loader}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={styles.loadingText}>Drawing Floor Map...</Text>
          </View>
        ) : (
          renderFloorPlan()
        )}

        <View style={styles.instructionsContainer}>
          <Ionicons name="information-circle-outline" size={18} color={colors.textSecondary} />
          <Text style={styles.instructions}>
            Tap on any office cabin, boardroom, or desk workspace in the layout plan to check its availability and make an instant booking.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.surface
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceMuted,
  },
  title: { fontSize: 20, fontWeight: '800', color: colors.textPrimary },
  tabsContainer: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    paddingVertical: 8,
    paddingHorizontal: 16,
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  tab: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 12,
    alignItems: 'center',
    marginHorizontal: 4,
    backgroundColor: colors.surfaceMuted,
  },
  tabActive: {
    backgroundColor: colors.primary,
  },
  tabText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  tabTextActive: {
    color: '#fff',
  },
  scroll: {
    padding: 16,
    paddingBottom: 40,
  },
  legendContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 20,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  legendLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  loader: {
    height: 300,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  floorPlanContainer: {
    backgroundColor: colors.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
    minHeight: 380,
  },
  lobbyArea: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    borderStyle: 'dashed',
    borderWidth: 1,
    borderColor: colors.textTertiary,
  },
  lobbyText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSecondary,
    marginTop: 4,
    textTransform: 'uppercase',
  },
  structuralRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  elevatorBox: {
    flex: 1,
    height: 50,
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 6,
  },
  stairsBox: {
    flex: 1,
    height: 50,
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 6,
  },
  structuralText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textTertiary,
  },
  roomsLayoutArea: {
    flex: 1,
    minHeight: 200,
    justifyContent: 'center',
  },
  noRoomsLayout: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
  },
  noRoomsText: {
    fontSize: 14,
    color: colors.textTertiary,
    textAlign: 'center',
  },
  gridRooms: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    justifyContent: 'space-between',
  },
  roomCard: {
    width: (width - 80) / 2,
    borderRadius: 14,
    padding: 12,
    alignItems: 'flex-start',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
  roomCardName: {
    fontSize: 14,
    fontWeight: '800',
    marginTop: 8,
    marginBottom: 2,
  },
  roomCardType: {
    fontSize: 11,
    textTransform: 'capitalize',
    fontWeight: '500',
    marginBottom: 8,
  },
  statusTag: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  statusTagText: {
    fontSize: 9,
    color: '#fff',
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  hallwayLine: {
    height: 30,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
    marginTop: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  hallwayText: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.textTertiary,
    letterSpacing: 2,
  },
  instructionsContainer: {
    flexDirection: 'row',
    gap: 8,
    backgroundColor: colors.primaryLight,
    padding: 12,
    borderRadius: 12,
    marginTop: 20,
    alignItems: 'center',
  },
  instructions: {
    flex: 1,
    fontSize: 12,
    color: colors.primary,
    fontWeight: '600',
    lineHeight: 18,
  },
});
