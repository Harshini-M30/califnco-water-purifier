import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText } from './ui';

export default function AuthHeader({ title, subtitle }) {
  const insets = useSafeAreaInsets();
  return (
    <LinearGradient colors={['#0B6BCB', '#00B3A4']} style={[styles.wrap, { paddingTop: insets.top + 28 }]}>
      <View style={styles.logo}>
        <Ionicons name="water" size={34} color="#0B6BCB" />
      </View>
      <AppText variant="h1" style={{ color: '#fff', marginTop: 14 }}>{title}</AppText>
      <AppText style={{ color: 'rgba(255,255,255,0.85)', marginTop: 4 }}>{subtitle}</AppText>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: 24, paddingBottom: 40, borderBottomLeftRadius: 28, borderBottomRightRadius: 28 },
  logo: { width: 60, height: 60, borderRadius: 18, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
});
