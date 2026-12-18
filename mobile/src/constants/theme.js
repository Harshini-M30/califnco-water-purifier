export const palette = {
  primary: '#0B6BCB',
  primaryDark: '#084F96',
  accent: '#00B3A4',
  success: '#1E9E5A',
  warning: '#E89B0C',
  danger: '#D93B3B',
};

export const lightColors = {
  ...palette,
  background: '#F4F8FC',
  surface: '#FFFFFF',
  surfaceAlt: '#EAF2FB',
  text: '#0E1B2A',
  textMuted: '#5B6B7E',
  border: '#DCE6F0',
  imageBg: '#FFFFFF',
  overlay: 'rgba(14,27,42,0.5)',
};

export const darkColors = {
  ...palette,
  primary: '#3D8FE6',
  background: '#0B1220',
  surface: '#141E30',
  surfaceAlt: '#1B2840',
  text: '#EAF1FA',
  textMuted: '#93A4BA',
  border: '#243350',
  imageBg: '#FFFFFF',
  overlay: 'rgba(0,0,0,0.6)',
};

export const radius = { sm: 8, md: 12, lg: 18, xl: 24, pill: 999 };
export const spacing = (n) => n * 4;

export const ORDER_STATUSES = ['placed', 'confirmed', 'shipped', 'delivered'];
export const SERVICE_TYPES = ['Installation', 'Repair', 'Filter Replacement', 'AMC Service', 'Water Quality Test'];
export const TIME_SLOTS = ['9 AM – 12 PM', '12 PM – 3 PM', '3 PM – 6 PM'];

export const statusColor = (status) =>
  ({
    placed: palette.primary,
    confirmed: '#6A5ACD',
    shipped: palette.warning,
    delivered: palette.success,
    cancelled: palette.danger,
    pending: palette.warning,
    paid: palette.success,
    failed: palette.danger,
    approved: palette.success,
    rejected: palette.danger,
    requested: palette.primary,
    assigned: '#6A5ACD',
    in_progress: palette.warning,
    completed: palette.success,
  })[status] || '#7A8797';
