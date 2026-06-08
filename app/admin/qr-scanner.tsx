import { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Dimensions,
  Animated,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useAuth, apiFetch } from '../../src/auth';
import { colors } from '../../src/theme';

const { width, height } = Dimensions.get('window');
const SCAN_FRAME_SIZE = width * 0.72;
const CORNER_SIZE = 36;
const CORNER_THICKNESS = 4;

export default function QRScannerScreen() {
  const router = useRouter();
  const { token } = useAuth();
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const [loading, setLoading] = useState(false);
  const [lastResult, setLastResult] = useState<{ success: boolean; message: string } | null>(null);

  // Animated values
  const scanLineAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(60)).current;
  const resultFadeAnim = useRef(new Animated.Value(0)).current;
  const resultSlideAnim = useRef(new Animated.Value(30)).current;

  // Scan line animation
  useEffect(() => {
    const runScanLine = () => {
      Animated.sequence([
        Animated.timing(scanLineAnim, {
          toValue: SCAN_FRAME_SIZE - 4,
          duration: 1800,
          useNativeDriver: true,
        }),
        Animated.timing(scanLineAnim, {
          toValue: 0,
          duration: 1800,
          useNativeDriver: true,
        }),
      ]).start(({ finished }) => {
        if (finished) runScanLine();
      });
    };
    if (!scanned) runScanLine();
  }, [scanned, scanLineAnim]);

  // Corner pulse animation
  useEffect(() => {
    const runPulse = () => {
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.06,
          duration: 900,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 900,
          useNativeDriver: true,
        }),
      ]).start(({ finished }) => {
        if (finished) runPulse();
      });
    };
    runPulse();
  }, [pulseAnim]);

  // Entry animation
  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 400, useNativeDriver: true }),
      Animated.spring(slideAnim, { toValue: 0, tension: 60, friction: 10, useNativeDriver: true }),
    ]).start();
  }, []);

  // Result animation
  useEffect(() => {
    if (lastResult) {
      Animated.parallel([
        Animated.timing(resultFadeAnim, { toValue: 1, duration: 350, useNativeDriver: true }),
        Animated.spring(resultSlideAnim, { toValue: 0, tension: 80, friction: 10, useNativeDriver: true }),
      ]).start();
    } else {
      resultFadeAnim.setValue(0);
      resultSlideAnim.setValue(30);
    }
  }, [lastResult]);

  const handleBarCodeScanned = useCallback(
    async ({ data }: { data: string }) => {
      if (scanned || loading) return;
      setScanned(true);
      setLoading(true);
      setLastResult(null);

      try {
        const parts = data.split(':');
        if (parts.length !== 3 || parts[0] !== 'hoos') {
          setLastResult({ success: false, message: 'Invalid QR code format. Please scan a HOOS booking QR.' });
          setLoading(false);
          return;
        }

        const bookingId = parts[1];
        const code = parts[2];

        await apiFetch(`/bookings/${bookingId}/checkin`, token, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ code }),
        });

        setLastResult({ success: true, message: 'Guest successfully checked in!' });
      } catch (err: any) {
        const detail = err?.message ?? 'Check-in failed. Please try again.';
        const isNetworkError = detail.toLowerCase().includes('network') || detail.toLowerCase().includes('fetch');
        setLastResult({
          success: false,
          message: isNetworkError ? 'Network error. Please try again.' : detail,
        });
      } finally {
        setLoading(false);
      }
    },
    [scanned, loading]
  );

  const resetScanner = () => {
    setScanned(false);
    setLastResult(null);
  };

  // ── Permission: loading ──
  if (!permission) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  // ── Permission: denied ──
  if (!permission.granted) {
    return (
      <LinearGradient colors={['#060d1f', '#0d1a35', '#060d1f']} style={styles.centered}>
        <Animated.View style={[styles.permissionCard, { opacity: fadeAnim }]}>
          <LinearGradient
            colors={[colors.primary + '33', colors.primary + '11']}
            style={styles.permissionIconBg}
          >
            <Ionicons name="camera" size={48} color={colors.primary} />
          </LinearGradient>
          <Text style={styles.permissionTitle}>Camera Access Required</Text>
          <Text style={styles.permissionSubtitle}>
            Grant camera permission to scan booking QR codes for guest check-in.
          </Text>
          <TouchableOpacity onPress={requestPermission} activeOpacity={0.85}>
            <LinearGradient
              colors={[colors.primary, colors.primary + 'cc']}
              style={styles.grantBtn}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
            >
              <Ionicons name="lock-open-outline" size={18} color="#fff" />
              <Text style={styles.grantBtnText}>Grant Permission</Text>
            </LinearGradient>
          </TouchableOpacity>
          <TouchableOpacity style={styles.backLink} onPress={() => router.back()}>
            <Text style={styles.backLinkText}>Go Back</Text>
          </TouchableOpacity>
        </Animated.View>
      </LinearGradient>
    );
  }

  return (
    <View style={styles.root}>
      {/* Full-screen camera */}
      <CameraView
        style={StyleSheet.absoluteFillObject}
        facing="back"
        barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
        onBarcodeScanned={scanned ? undefined : handleBarCodeScanned}
      />

      {/* Dark vignette overlay */}
      <View style={styles.overlay}>

        {/* ── Top Bar ── */}
        <SafeAreaView edges={['top']}>
          <Animated.View style={[styles.topBar, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
            <TouchableOpacity style={styles.backBtn} onPress={() => router.back()} activeOpacity={0.8}>
              <Ionicons name="arrow-back" size={20} color="#fff" />
            </TouchableOpacity>

            <View style={styles.topBadge}>
              <View style={styles.topBadgeDot} />
              <Text style={styles.topBadgeText}>ADMIN SCANNER</Text>
            </View>

            <View style={{ width: 40 }} />
          </Animated.View>
        </SafeAreaView>

        {/* ── Middle Row ── */}
        <View style={styles.middleRow}>
          {/* Left dark curtain */}
          <View style={styles.sideCurtain} />

          {/* Scan frame */}
          <Animated.View style={[styles.scanFrameWrapper, { transform: [{ scale: pulseAnim }] }]}>
            <View style={styles.scanFrame}>
              {/* Corners */}
              <View style={[styles.corner, styles.topLeft]} />
              <View style={[styles.corner, styles.topRight]} />
              <View style={[styles.corner, styles.bottomLeft]} />
              <View style={[styles.corner, styles.bottomRight]} />

              {/* Grid lines (subtle) */}
              <View style={styles.gridH} />
              <View style={styles.gridV} />

              {/* Scan line (gradient) */}
              {!scanned && (
                <Animated.View
                  style={[styles.scanLineWrapper, { transform: [{ translateY: scanLineAnim }] }]}
                >
                  <LinearGradient
                    colors={['transparent', colors.primary, colors.primary, 'transparent']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.scanLine}
                  />
                  {/* Glow dot */}
                  <View style={[styles.scanGlow, { backgroundColor: colors.primary }]} />
                </Animated.View>
              )}

              {/* Loading overlay */}
              {loading && (
                <View style={styles.frameLoader}>
                  <ActivityIndicator size="large" color={colors.primary} />
                </View>
              )}
            </View>

            {/* Corner label */}
            {!scanned && !loading && (
              <Text style={styles.scanLabel}>Align QR code within the frame</Text>
            )}
          </Animated.View>

          {/* Right dark curtain */}
          <View style={styles.sideCurtain} />
        </View>

        {/* ── Bottom Glass Panel ── */}
        <Animated.View
          style={[
            styles.bottomPanel,
            { opacity: fadeAnim, transform: [{ translateY: slideAnim }] },
          ]}
        >
          {/* Handle pill */}
          <View style={styles.handlePill} />

          {/* Instruction state */}
          {!lastResult && !loading && (
            <View style={styles.instructionRow}>
              <View style={styles.instructionIconWrap}>
                <LinearGradient
                  colors={[colors.primary + '44', colors.primary + '11']}
                  style={styles.instructionIconGrad}
                >
                  <Ionicons name="qr-code-outline" size={26} color={colors.primary} />
                </LinearGradient>
              </View>
              <View style={styles.instructionText}>
                <Text style={styles.instructionTitle}>Scan Guest QR Code</Text>
                <Text style={styles.instructionSub}>
                  Ask the guest to open their booking and hold the QR code up to the camera.
                </Text>
              </View>
            </View>
          )}

          {/* Loading state */}
          {loading && (
            <View style={styles.instructionRow}>
              <View style={styles.instructionIconWrap}>
                <View style={[styles.instructionIconGrad, { backgroundColor: colors.primary + '22' }]}>
                  <ActivityIndicator color={colors.primary} size="small" />
                </View>
              </View>
              <View style={styles.instructionText}>
                <Text style={styles.instructionTitle}>Verifying QR Code…</Text>
                <Text style={styles.instructionSub}>Please wait while we check the booking.</Text>
              </View>
            </View>
          )}

          {/* Result state */}
          {lastResult && (
            <Animated.View
              style={[
                styles.resultCard,
                lastResult.success ? styles.resultSuccess : styles.resultError,
                { opacity: resultFadeAnim, transform: [{ translateY: resultSlideAnim }] },
              ]}
            >
              <View style={styles.resultIconRow}>
                <View
                  style={[
                    styles.resultIconCircle,
                    { backgroundColor: lastResult.success ? '#22c55e22' : '#ef444422' },
                  ]}
                >
                  <Ionicons
                    name={lastResult.success ? 'checkmark-circle' : 'close-circle'}
                    size={38}
                    color={lastResult.success ? '#22c55e' : '#ef4444'}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.resultStatus, { color: lastResult.success ? '#22c55e' : '#ef4444' }]}>
                    {lastResult.success ? 'Check-In Successful' : 'Check-In Failed'}
                  </Text>
                  <Text style={styles.resultMessage}>{lastResult.message}</Text>
                </View>
              </View>

              <TouchableOpacity
                style={[styles.scanAgainBtn, { backgroundColor: lastResult.success ? '#16a34a' : '#dc2626' }]}
                onPress={resetScanner}
                activeOpacity={0.85}
              >
                <Ionicons name="scan-outline" size={16} color="#fff" />
                <Text style={styles.scanAgainText}>Scan Another</Text>
              </TouchableOpacity>
            </Animated.View>
          )}
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#000' },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#060d1f' },

  // ── Permission ──
  permissionCard: {
    margin: 24,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: 24,
    padding: 32,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  permissionIconBg: {
    width: 96,
    height: 96,
    borderRadius: 48,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },
  permissionTitle: { fontSize: 22, fontWeight: '800', color: '#f0f4ff', marginBottom: 10, textAlign: 'center' },
  permissionSubtitle: { fontSize: 14, color: '#8a9bb5', textAlign: 'center', lineHeight: 22, marginBottom: 28 },
  grantBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 15,
    paddingHorizontal: 32,
    borderRadius: 16,
    gap: 8,
    marginBottom: 14,
  },
  grantBtnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  backLink: { padding: 8 },
  backLinkText: { color: '#8a9bb5', fontSize: 14 },

  // ── Overlay ──
  overlay: { flex: 1 },

  // ── Top bar ──
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.12)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
  },
  topBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.55)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 7,
    gap: 6,
  },
  topBadgeDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#22c55e',
    shadowColor: '#22c55e',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 4,
    elevation: 4,
  },
  topBadgeText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.2,
  },

  // ── Middle scan area ──
  middleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
  },
  sideCurtain: {
    flex: 1,
    height: SCAN_FRAME_SIZE + 60,
    backgroundColor: 'rgba(0,0,0,0.62)',
  },
  scanFrameWrapper: {
    alignItems: 'center',
  },
  scanFrame: {
    width: SCAN_FRAME_SIZE,
    height: SCAN_FRAME_SIZE,
    position: 'relative',
    overflow: 'hidden',
  },

  // Corners
  corner: {
    position: 'absolute',
    width: CORNER_SIZE,
    height: CORNER_SIZE,
    borderColor: colors.primary,
  },
  topLeft: {
    top: 0, left: 0,
    borderTopWidth: CORNER_THICKNESS,
    borderLeftWidth: CORNER_THICKNESS,
    borderTopLeftRadius: 6,
  },
  topRight: {
    top: 0, right: 0,
    borderTopWidth: CORNER_THICKNESS,
    borderRightWidth: CORNER_THICKNESS,
    borderTopRightRadius: 6,
  },
  bottomLeft: {
    bottom: 0, left: 0,
    borderBottomWidth: CORNER_THICKNESS,
    borderLeftWidth: CORNER_THICKNESS,
    borderBottomLeftRadius: 6,
  },
  bottomRight: {
    bottom: 0, right: 0,
    borderBottomWidth: CORNER_THICKNESS,
    borderRightWidth: CORNER_THICKNESS,
    borderBottomRightRadius: 6,
  },

  // Grid
  gridH: {
    position: 'absolute',
    top: '50%',
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  gridV: {
    position: 'absolute',
    left: '50%',
    top: 0,
    bottom: 0,
    width: 1,
    backgroundColor: 'rgba(255,255,255,0.06)',
  },

  // Scan line
  scanLineWrapper: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 3,
    alignItems: 'center',
  },
  scanLine: {
    height: 2,
    width: '100%',
  },
  scanGlow: {
    position: 'absolute',
    right: 0,
    top: -4,
    width: 8,
    height: 10,
    borderRadius: 5,
    opacity: 0.9,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 8,
    elevation: 8,
  },

  scanLabel: {
    marginTop: 14,
    color: 'rgba(255,255,255,0.55)',
    fontSize: 12,
    fontWeight: '500',
    letterSpacing: 0.4,
    textAlign: 'center',
  },

  frameLoader: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.35)',
  },

  // ── Bottom panel ──
  bottomPanel: {
    paddingHorizontal: 20,
    paddingBottom: 40,
    paddingTop: 18,
    backgroundColor: 'rgba(6,13,31,0.88)',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  handlePill: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignSelf: 'center',
    marginBottom: 20,
  },

  // Instruction
  instructionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 4,
  },
  instructionIconWrap: {},
  instructionIconGrad: {
    width: 52,
    height: 52,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  instructionText: { flex: 1 },
  instructionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#f0f4ff',
    marginBottom: 4,
  },
  instructionSub: {
    fontSize: 13,
    color: '#7a8faa',
    lineHeight: 19,
  },

  // Result card
  resultCard: {
    borderRadius: 20,
    padding: 18,
    gap: 14,
    borderWidth: 1,
  },
  resultSuccess: {
    backgroundColor: 'rgba(34,197,94,0.08)',
    borderColor: 'rgba(34,197,94,0.25)',
  },
  resultError: {
    backgroundColor: 'rgba(239,68,68,0.08)',
    borderColor: 'rgba(239,68,68,0.25)',
  },
  resultIconRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  resultIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
  },
  resultStatus: {
    fontSize: 15,
    fontWeight: '800',
    marginBottom: 3,
  },
  resultMessage: {
    fontSize: 13,
    color: '#9aabb8',
    lineHeight: 19,
  },
  scanAgainBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 13,
    borderRadius: 14,
    gap: 8,
  },
  scanAgainText: { color: '#fff', fontWeight: '700', fontSize: 14 },
});
