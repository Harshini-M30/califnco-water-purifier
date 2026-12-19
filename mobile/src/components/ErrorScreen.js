// Shown instead of a crash if a screen throws. Uses no app context, because that may be what failed.
import { useEffect } from 'react';
import { Pressable, Text, View } from 'react-native';
import * as SplashScreen from 'expo-splash-screen';
import { LogoMark } from './Brand';

export default function ErrorScreen({ error, retry }) {
  useEffect(() => {
    SplashScreen.hideAsync().catch(() => {});
    console.error(error);
  }, [error]);
  return (
    <View style={{ flex: 1, backgroundColor: '#0B2545', alignItems: 'center', justifyContent: 'center', padding: 32 }}>
      <LogoMark size={72} />
      <Text style={{ color: '#fff', fontSize: 22, fontWeight: '800', marginTop: 24 }}>Something went wrong</Text>
      <Text style={{ color: 'rgba(255,255,255,0.75)', fontSize: 15, lineHeight: 22, textAlign: 'center', marginTop: 8 }}>
        Your cart and orders are safe. Please try again.
      </Text>
      <Pressable onPress={retry} accessibilityRole="button" style={{ backgroundColor: '#fff', borderRadius: 14, paddingHorizontal: 32, paddingVertical: 15, marginTop: 28 }}>
        <Text style={{ color: '#0E5BD0', fontSize: 16, fontWeight: '700' }}>Try again</Text>
      </Pressable>
    </View>
  );
}
