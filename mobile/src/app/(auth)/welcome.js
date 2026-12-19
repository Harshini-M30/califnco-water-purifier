// First-launch slides. Artwork and text move at different speeds while swiping.
import { useRef, useState } from 'react';
import { Animated, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useProducts } from '../../context/ProductsContext';
import { Ripples } from '../../components/Brand';
import { AppText, Button, FocusedStatusBar } from '../../components/ui';
import { gradients, WELCOME_KEY } from '../../constants/theme';
import { nativeDriver } from '../../lib/scroll';

const SLIDES = [
  { category: 'RO Purifiers', icon: 'water', title: 'Pure water for\nevery home', text: 'Choose from 50+ purifiers, dispensers, filters and genuine spares.' },
  { category: 'Filters & Cartridges', icon: 'construct', title: 'Expert service at\nyour doorstep', text: 'Book installation, repairs and filter changes in a few taps.' },
  { category: 'Water Dispensers', icon: 'navigate', title: 'Track every order\nlive', text: 'Pay securely with Razorpay and follow your order to your door.' },
];

export default function Welcome() {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { products } = useProducts();
  const [index, setIndex] = useState(0);
  const x = useRef(new Animated.Value(0)).current;
  const list = useRef(null);
  const art = Math.min(width * 0.62, height * 0.3);

  const finish = (route) => {
    AsyncStorage.setItem(WELCOME_KEY, '1').catch(() => {});
    router.replace('/login');
    if (route) router.push(route);
  };
  const last = index === SLIDES.length - 1;

  return (
    <LinearGradient colors={gradients.hero} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1 }}>
      <FocusedStatusBar style="light" />
      <View style={[styles.top, { marginTop: insets.top + 12 }]}>
        <AppText style={{ color: '#fff', fontWeight: '800', letterSpacing: 2 }}>CALIFNCO</AppText>
        {!last && (
          <AppText variant="label" accessibilityRole="button" onPress={() => finish()} style={{ color: 'rgba(255,255,255,0.8)', paddingVertical: 8, paddingLeft: 16 }}>
            Skip
          </AppText>
        )}
      </View>

      <Animated.FlatList
        ref={list}
        data={SLIDES}
        keyExtractor={(s) => s.title}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ minHeight: '100%', alignItems: 'center' }}
        getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { x } } }], {
          useNativeDriver: nativeDriver,
          listener: (e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / width)),
        })}
        scrollEventThrottle={16}
        renderItem={({ item: s, index: i }) => {
          const photo = products.find((p) => p.category === s.category)?.imageUrl;
          const at = (outputRange) => x.interpolate({ inputRange: [(i - 1) * width, i * width, (i + 1) * width], outputRange, extrapolate: 'clamp' });
          return (
            <View style={{ width, justifyContent: 'center', paddingHorizontal: 24 }}>
              <Animated.View style={[styles.art, { opacity: at([0, 1, 0]), transform: [{ translateX: at([width * 0.35, 0, -width * 0.35]) }, { scale: at([0.7, 1, 0.7]) }] }]}>
                <Ripples size={art} />
                <View style={{ width: art, height: art, borderRadius: art / 2, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
                  {photo ? (
                    <Image source={{ uri: photo }} style={{ width: '70%', height: '70%' }} contentFit="contain" transition={300} />
                  ) : (
                    <Ionicons name={s.icon} size={art * 0.4} color="#0E6BE8" />
                  )}
                </View>
                <View style={[styles.artIcon, { right: (width - 48 - art) / 2 }]}>
                  <Ionicons name={s.icon} size={24} color="#fff" />
                </View>
              </Animated.View>
              <Animated.View style={{ transform: [{ translateX: at([width * 0.15, 0, -width * 0.15]) }] }}>
                <AppText variant="h1" style={styles.title}>{s.title}</AppText>
                <AppText style={styles.text}>{s.text}</AppText>
              </Animated.View>
            </View>
          );
        }}
      />

      <View style={styles.dots}>
        {SLIDES.map((s, i) => {
          const at = (outputRange) => x.interpolate({ inputRange: [(i - 1) * width, i * width, (i + 1) * width], outputRange, extrapolate: 'clamp' });
          return <Animated.View key={s.title} style={[styles.dot, { opacity: at([0.35, 1, 0.35]), transform: [{ scaleX: at([0.35, 1, 0.35]) }] }]} />;
        })}
      </View>
      <View style={{ paddingHorizontal: 24, paddingBottom: insets.bottom + 16, gap: 8 }}>
        <Button
          variant="white"
          title={last ? 'Create an account' : 'Next'}
          iconRight="arrow-forward"
          onPress={() => (last ? finish('/register') : list.current?.scrollToOffset({ offset: width * (index + 1), animated: true }))}
        />
        <AppText accessibilityRole="button" onPress={() => finish()} style={styles.signIn}>
          Already have an account? <AppText variant="label" style={{ color: '#fff' }}>Sign in</AppText>
        </AppText>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  top: { height: 40, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24 },
  art: { alignItems: 'center', justifyContent: 'center', marginBottom: 48 },
  artIcon: { position: 'absolute', bottom: 4, width: 56, height: 56, borderRadius: 28, backgroundColor: '#14B8A6', borderWidth: 4, borderColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  title: { color: '#fff', textAlign: 'center', fontSize: 31, lineHeight: 38 },
  text: { color: 'rgba(255,255,255,0.8)', textAlign: 'center', marginTop: 12, fontSize: 16, lineHeight: 24, paddingHorizontal: 8 },
  dots: { flexDirection: 'row', justifyContent: 'center', marginVertical: 24 },
  dot: { width: 24, height: 6, borderRadius: 3, backgroundColor: '#fff' },
  signIn: { color: 'rgba(255,255,255,0.75)', textAlign: 'center', paddingVertical: 12 },
});
