// Premium palette: deep ocean navy + electric blue + aqua teal.
export const palette = {
  primary: '#0E6BE8',
  primaryDark: '#0B2545',
  accent: '#14B8A6',
  gold: '#F5B544',
  success: '#16A34A',
  warning: '#E8930C',
  danger: '#DC3545',
};

export const gradients = {
  hero: ['#0B2545', '#0E4DA4', '#0E6BE8'],
  dealer: ['#063B3A', '#0B7A72', '#14B8A6'],
  brand: ['#0E6BE8', '#14B8A6'],
  button: ['#0E5BD0', '#2A86FF'],
  admin: ['#071A33', '#0B2545', '#0E4DA4'],
  offer1: ['#0E6BE8', '#3B8BFF'],
  offer2: ['#0B7A72', '#14B8A6'],
  offer3: ['#7C3AED', '#C084FC'],
};

/** One colour per product category and service type, so they are easy to tell apart. */
export const tints = { blue: '#0E6BE8', teal: '#0D9488', violet: '#7C3AED', amber: '#D97706', rose: '#DB2777', indigo: '#4F46E5', green: '#15803D' };

/** Header gradient for the signed-in role. */
export const roleGradient = (role) => gradients[role] || gradients.hero;

export const lightColors = {
  ...palette,
  primarySoft: '#E3EEFE',
  background: '#F5F7FB',
  surface: '#FFFFFF',
  surfaceAlt: '#EEF3FB',
  text: '#0B1B33',
  textMuted: '#667892',
  border: '#E4EAF3',
  imageBg: '#FFFFFF',
  overlay: 'rgba(11,27,51,0.55)',
  shadow: '#0B2545',
  skeleton: '#E7EDF6',
};

export const darkColors = {
  ...palette,
  primary: '#4D94FF',
  primarySoft: '#17305A',
  background: '#070D1A',
  surface: '#111A2C',
  surfaceAlt: '#18233A',
  text: '#EEF3FB',
  textMuted: '#8E9DB5',
  border: '#1F2B44',
  imageBg: '#FFFFFF',
  overlay: 'rgba(0,0,0,0.65)',
  shadow: '#000000',
  skeleton: '#1A2540',
};

export const fonts = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
  extrabold: 'Inter_800ExtraBold',
};

/** Maps a numeric fontWeight to the matching Inter family (custom fonts ignore fontWeight on Android). */
export const fontForWeight = (w) =>
  ({ '400': fonts.regular, normal: fonts.regular, '500': fonts.medium, '600': fonts.semibold, '700': fonts.bold, bold: fonts.bold, '800': fonts.extrabold, '900': fonts.extrabold })[String(w)] || fonts.regular;

export const shadow = (color = '#0B2545', level = 1) => ({
  shadowColor: color,
  shadowOpacity: 0.06 * level,
  shadowRadius: 8 * level,
  shadowOffset: { width: 0, height: 3 * level },
  elevation: 2 * level,
});

export const radius = { sm: 10, md: 14, lg: 20, xl: 28, pill: 999 };
/** One spacing scale for every screen: screen edge, gap between cards, gap between sections. */
export const space = { gutter: 16, gap: 12, section: 28 };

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

export const WELCOME_KEY = 'califnco.welcome'; // set once the first-launch slides were seen
