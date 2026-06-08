export const colors = {
  bg: '#FAFBFB', // Clean crisp off-white
  surface: '#FFFFFF',
  surfaceMuted: '#F1F5F9',
  primary: '#1E5E47', // Deep Forest Green
  primaryHover: '#154433',
  primaryLight: '#EAF4F0', // Light Mint Green
  accent: '#2E7D32', // Vibrant Green accent
  textPrimary: '#0F172A',
  textSecondary: '#475569',
  textTertiary: '#94A3B8',
  textInverse: '#FFFFFF',
  border: '#E2E8F0',
  successBg: '#E8F7F0', // Available Green BG
  successText: '#10B981', // Available Green FG
  warningBg: '#FEF3C7', // Maintenance Orange BG
  warningText: '#F59E0B', // Maintenance Orange FG
  dangerBg: '#FEE2E2', // Busy/Cancelled Red BG
  dangerText: '#EF4444', // Busy/Cancelled Red FG
  pendingBg: '#FFFBEB', // Pending Yellow BG
  pendingText: '#D97706', // Pending Yellow FG
};

export const radius = { sm: 8, md: 12, lg: 16, xl: 20, full: 999 };

export const statusColor: Record<string, { bg: string; fg: string }> = {
  pending: { bg: colors.pendingBg, fg: colors.pendingText },
  approved: { bg: colors.successBg, fg: colors.successText },
  rejected: { bg: colors.dangerBg, fg: colors.dangerText },
  checked_in: { bg: colors.primaryLight, fg: colors.primary },
  completed: { bg: colors.surfaceMuted, fg: colors.textSecondary },
  cancelled: { bg: colors.surfaceMuted, fg: colors.textTertiary },
};

