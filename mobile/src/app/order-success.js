import { useEffect, useRef } from 'react';
import { Animated, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';
import { Ripples } from '../components/Brand';
import { nativeDriver } from '../lib/scroll';
import { AppText, Button, Card, FadeIn, Row, Screen } from '../components/ui';
import { useDocument } from '../lib/hooks';
import { formatINR } from '../lib/format';

export default function OrderSuccess() {
  const { id } = useLocalSearchParams();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { data: o } = useDocument('orders', id);
  const scale = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.spring(scale, { toValue: 1, friction: 4, tension: 60, useNativeDriver: nativeDriver }).start();
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  }, [scale]);

  return (
    <Screen style={{ paddingHorizontal: 24, paddingTop: insets.top + 24, paddingBottom: insets.bottom + 20 }}>
      <View style={{ flex: 1, justifyContent: 'center' }}>
      <View style={{ alignItems: 'center' }}>
        <View style={{ width: 110, height: 110, alignItems: 'center', justifyContent: 'center' }}>
        <Ripples size={110} color={colors.success} />
        <Animated.View
          style={{ transform: [{ scale }], width: 110, height: 110, borderRadius: 55, backgroundColor: colors.success, alignItems: 'center', justifyContent: 'center' }}
        >
          <Ionicons name="checkmark" size={64} color="#fff" />
        </Animated.View>
        </View>
        <AppText variant="h1" style={{ marginTop: 44 }}>Order confirmed</AppText>
        <AppText muted style={{ marginTop: 6, textAlign: 'center' }}>
          Payment received. We will send updates by SMS, email and notification.
        </AppText>
      </View>
      {o && (
        <FadeIn delay={200}><Card style={{ marginTop: 32 }}>
          <Row style={{ justifyContent: 'space-between', marginBottom: 12 }}><AppText muted>Order ID</AppText><AppText variant="label">{o.orderNumber}</AppText></Row>
          <Row style={{ justifyContent: 'space-between', marginBottom: 12 }}><AppText muted>Amount paid</AppText><AppText variant="label">{formatINR(o.total)}</AppText></Row>
          <Row style={{ justifyContent: 'space-between' }}><AppText muted>Payment ID</AppText><AppText variant="small">{o.razorpayPaymentId || '…'}</AppText></Row>
        </Card></FadeIn>
      )}
      </View>
      <Button title="Track order" iconRight="arrow-forward" onPress={() => router.replace(`/order/${id}`)} />
      <Button title="Continue shopping" variant="ghost" style={{ marginTop: 8 }} onPress={() => router.replace('/shop')} />
    </Screen>
  );
}
