import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText } from './ui';
import { gradients, shadow } from '../constants/theme';

export default function AuthHeader({ title, subtitle }) {
  const insets = useSafeAreaInsets();
  return (
    <LinearGradient colors={gradients.hero} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.wrap, { paddingTop: insets.top + 32 }]}>
      <View style={styles.circleA} />
      <View style={styles.circleB} />
      <View style={styles.brandRow}>
        <View style={[styles.logo, shadow('#000', 2)]}>
          <Ionicons name="water" size={28} color="#0E6BE8" />
        </View>
        <View style={{ marginLeft: 12 }}>
          <AppText style={{ color: '#fff', fontWeight: '800', fontSize: 20, letterSpacing: 0.5 }}>CALIFNCO</AppText>
          <AppText variant="small" style={{ color: 'rgba(255,255,255,0.7)', letterSpacing: 1.5, fontSize: 10.5 }}>WATER PURIFIERS</AppText>
        </View>
      </View>
      <AppText variant="h1" style={{ color: '#fff', marginTop: 34 }}>{title}</AppText>
      <AppText style={{ color: 'rgba(255,255,255,0.8)', marginTop: 6 }}>{subtitle}</AppText>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: 24, paddingBottom: 44, borderBottomLeftRadius: 32, borderBottomRightRadius: 32, overflow: 'hidden' },
  brandRow: { flexDirection: 'row', alignItems: 'center' },
  logo: { width: 50, height: 50, borderRadius: 16, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  circleA: { position: 'absolute', width: 260, height: 260, borderRadius: 130, backgroundColor: 'rgba(255,255,255,0.06)', top: -80, right: -90 },
  circleB: { position: 'absolute', width: 160, height: 160, borderRadius: 80, backgroundColor: 'rgba(20,184,166,0.18)', bottom: -60, right: 40 },
});
