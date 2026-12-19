// Brand pieces: logo mark, rippling loader and the animated launch screen.
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as SplashScreen from 'expo-splash-screen';
import { fonts, gradients } from '../constants/theme';
import { nativeDriver } from '../lib/scroll';

export function LogoMark({ size = 48, style }) {
  return <Image source={require('../../assets/logo-mark.png')} style={[{ width: size, height: size }, style]} resizeMode="contain" />;
}

export function Ripples({ size = 88, color = '#fff' }) {
  const rings = useRef([0, 1, 2].map(() => new Animated.Value(0))).current;
  useEffect(() => {
    const anims = rings.map((v, i) =>
      Animated.loop(Animated.timing(v, { toValue: 1, duration: 2100, delay: i * 700, easing: Easing.out(Easing.quad), useNativeDriver: nativeDriver })),
    );
    anims.forEach((a) => a.start());
    return () => anims.forEach((a) => a.stop());
  }, [rings]);
  return rings.map((v, i) => (
    <Animated.View
      key={i}
      pointerEvents="none"
      style={{
        position: 'absolute', width: size, height: size, borderRadius: size / 2, borderWidth: 2, borderColor: color,
        opacity: v.interpolate({ inputRange: [0, 0.15, 1], outputRange: [0, 0.4, 0] }),
        transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.8, 2.1] }) }],
      }}
    />
  ));
}

/** Continues seamlessly from the native splash (same colour and logo), then fades into the app once `ready`. */
export function AnimatedSplash({ ready }) {
  const [gone, setGone] = useState(false);
  const [played, setPlayed] = useState(false);
  const intro = useRef(new Animated.Value(0)).current;
  const exit = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(intro, { toValue: 1, duration: 900, easing: Easing.out(Easing.cubic), useNativeDriver: nativeDriver }).start(() => setPlayed(true));
  }, [intro]);
  useEffect(() => {
    if (ready && played) Animated.timing(exit, { toValue: 1, duration: 380, useNativeDriver: nativeDriver }).start(() => setGone(true));
  }, [ready, played, exit]);

  if (gone) return null;
  const at = (outputRange, inputRange = [0, 1]) => intro.interpolate({ inputRange, outputRange, extrapolate: 'clamp' });
  return (
    <Animated.View
      onLayout={() => SplashScreen.hideAsync().catch(() => {})}
      style={[StyleSheet.absoluteFill, styles.splash, { opacity: exit.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }), transform: [{ scale: exit.interpolate({ inputRange: [0, 1], outputRange: [1, 1.08] }) }] }]}
    >
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: intro }]}>
        <LinearGradient colors={gradients.hero} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1 }} />
      </Animated.View>
      <Animated.View style={[styles.center, { transform: [{ translateY: at([0, -28]) }] }]}>
        <Ripples size={130} />
        <LogoMark size={124} />
      </Animated.View>
      <Animated.View style={{ position: 'absolute', top: '58%', alignItems: 'center', opacity: at([0, 1], [0.35, 1]), transform: [{ translateY: at([18, 0], [0.35, 1]) }] }}>
        <Animated.Text style={styles.name}>CALIFNCO</Animated.Text>
        <Animated.Text style={styles.tag}>Pure water, pure life</Animated.Text>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  splash: { backgroundColor: '#0B2545', alignItems: 'center', justifyContent: 'center', zIndex: 100 },
  center: { alignItems: 'center', justifyContent: 'center' },
  name: { color: '#fff', fontSize: 30, letterSpacing: 4, fontFamily: fonts.extrabold },
  tag: { color: 'rgba(255,255,255,0.75)', fontSize: 14, marginTop: 8, fontFamily: fonts.medium },
});
