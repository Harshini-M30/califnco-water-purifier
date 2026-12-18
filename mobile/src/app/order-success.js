import { useEffect, useRef } from 'react';
import { Animated, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { AppText, Button, Card, Row, Screen } from '../components/ui';
import { useDocument } from '../lib/hooks';
import { formatINR } from '../lib/format';

export default function OrderSuccess() {
  const { id } = useLocalSearchParams();
  const { colors } = useTheme();
  const { data: o } = useDocument('orders', id);
  const scale = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.spring(scale, { toValue: 1, friction: 4, tension: 60, useNativeDriver: true }).start();
  }, [scale]);

  return (
    <Screen style={{ justifyContent: 'center', padding: 24 }}>
      <View style={{ alignItems: 'center' }}>
        <Animated.View
          style={{ transform: [{ scale }], width: 110, height: 110, borderRadius: 55, backgroundColor: colors.success, alignItems: 'center', justifyContent: 'center' }}
        >
          <Ionicons name="checkmark" size={64} color="#fff" />
        </Animated.View>
        <AppText variant="h1" style={{ marginTop: 22 }}>Payment successful</AppText>
        <AppText muted style={{ marginTop: 6, textAlign: 'center' }}>
          Your order is confirmed. We have sent you an SMS, email and push notification.
        </AppText>
      </View>
      {o && (
        <Card style={{ marginTop: 26 }}>
          <Row style={{ justifyContent: 'space-between', marginBottom: 6 }}><AppText muted>Order ID</AppText><AppText variant="label">#{o.orderNumber}</AppText></Row>
          <Row style={{ justifyContent: 'space-between', marginBottom: 6 }}><AppText muted>Amount paid</AppText><AppText variant="label">{formatINR(o.total)}</AppText></Row>
          <Row style={{ justifyContent: 'space-between' }}><AppText muted>Payment ID</AppText><AppText variant="small">{o.razorpayPaymentId || '…'}</AppText></Row>
        </Card>
      )}
      <Button title="Track Order" icon="navigate" style={{ marginTop: 24 }} onPress={() => router.replace(`/order/${id}`)} />
      <Button title="Continue Shopping" variant="ghost" style={{ marginTop: 8 }} onPress={() => router.replace('/shop')} />
    </Screen>
  );
}
