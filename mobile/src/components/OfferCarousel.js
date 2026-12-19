// Swipeable offer cards that advance on their own until the user touches them.
import { useEffect, useRef, useState } from 'react';
import { Animated, StyleSheet, useWindowDimensions, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useIsFocused } from 'expo-router';
import { useTheme } from '../context/ThemeContext';
import { radius, space } from '../constants/theme';
import { nativeDriver } from '../lib/scroll';
import { AppText, PressScale } from './ui';

const GAP = 12;

export default function OfferCarousel({ offers }) {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const focused = useIsFocused();
  const card = width - space.gutter * 2;
  const step = card + GAP;
  const x = useRef(new Animated.Value(0)).current;
  const list = useRef(null);
  const index = useRef(0);
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    if (touched || !focused) return undefined;
    const t = setInterval(() => {
      index.current = (index.current + 1) % offers.length;
      list.current?.scrollTo({ x: index.current * step, animated: true });
    }, 4500);
    return () => clearInterval(t);
  }, [touched, focused, offers.length, step]);

  const at = (i, outputRange) => x.interpolate({ inputRange: [(i - 1) * step, i * step, (i + 1) * step], outputRange, extrapolate: 'clamp' });

  return (
    <View>
      <Animated.ScrollView
        ref={list}
        horizontal
        snapToInterval={step}
        decelerationRate="fast"
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: space.gutter, gap: GAP }}
        scrollEventThrottle={16}
        onScrollBeginDrag={() => setTouched(true)}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { x } } }], { useNativeDriver: nativeDriver })}
      >
        {offers.map((o, i) => (
          <Animated.View key={o.title} style={{ transform: [{ scale: at(i, [0.94, 1, 0.94]) }] }}>
            <PressScale onPress={o.onPress} accessibilityLabel={`${o.title}. ${o.cta}`}>
              <LinearGradient colors={o.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.card, { width: card }]}>
                <View style={styles.ring} />
                <View style={{ flex: 1 }}>
                  <AppText variant="h3" style={{ color: '#fff', fontSize: 19, lineHeight: 25 }}>{o.title}</AppText>
                  <AppText variant="small" style={{ color: 'rgba(255,255,255,0.9)', marginTop: 4 }}>{o.text}</AppText>
                  <View style={styles.cta}>
                    <AppText variant="label" style={{ color: '#0B1B33', fontSize: 13 }}>{o.cta}</AppText>
                    <Ionicons name="arrow-forward" size={14} color="#0B1B33" style={{ marginLeft: 6 }} />
                  </View>
                </View>
                <Animated.View style={[styles.icon, { transform: [{ translateX: at(i, [60, 0, -60]) }] }]}>
                  <Ionicons name={o.icon} size={42} color="#fff" />
                </Animated.View>
              </LinearGradient>
            </PressScale>
          </Animated.View>
        ))}
      </Animated.ScrollView>
      <View style={styles.dots}>
        {offers.map((o, i) => (
          <Animated.View key={o.title} style={[styles.dot, { backgroundColor: colors.primary, opacity: at(i, [0.3, 1, 0.3]), transform: [{ scaleX: at(i, [0.35, 1, 0.35]) }] }]} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { height: 156, borderRadius: radius.xl, padding: 20, flexDirection: 'row', alignItems: 'center', overflow: 'hidden' },
  ring: { position: 'absolute', right: -46, bottom: -70, width: 210, height: 210, borderRadius: 105, backgroundColor: 'rgba(255,255,255,0.1)' },
  cta: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', backgroundColor: '#fff', borderRadius: radius.pill, paddingHorizontal: 14, paddingVertical: 8, marginTop: 14 },
  icon: { width: 76, height: 76, borderRadius: 38, backgroundColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center', marginLeft: 12 },
  dots: { flexDirection: 'row', justifyContent: 'center', marginTop: 12 },
  dot: { width: 20, height: 6, borderRadius: 3 },
});
