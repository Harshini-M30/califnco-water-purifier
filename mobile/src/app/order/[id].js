import { useEffect, useState } from 'react';
import { Alert, ScrollView, View } from 'react-native';
import { Image } from 'expo-image';
import { useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import StatusTimeline from '../../components/StatusTimeline';
import { AppText, Badge, Button, Card, Divider, EmptyState, FadeIn, Loader, Row } from '../../components/ui';
import { api } from '../../lib/api';
import { useDocument } from '../../lib/hooks';
import { formatDate, formatINR, titleCase } from '../../lib/format';
import { ORDER_STATUSES, space } from '../../constants/theme';

export default function OrderDetail() {
  const { id } = useLocalSearchParams();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { profile } = useAuth();
  const { data: o, loading } = useDocument('orders', id);
  const [busy, setBusy] = useState(null);
  const isAdmin = profile?.role === 'admin';

  // A payment can finish after the payment page was closed. Ask the server once when an unpaid order is opened.
  const unpaid = !!o && !isAdmin && o.paymentStatus !== 'paid';
  useEffect(() => {
    if (unpaid) api.checkPayment(id).catch(() => {});
  }, [unpaid, id]);

  if (loading) return <Loader />;
  if (!o) return <EmptyState title="Order not found" />;

  const nextStatus = ORDER_STATUSES[ORDER_STATUSES.indexOf(o.orderStatus) + 1];
  const changeStatus = async (status) => {
    setBusy(status);
    try {
      await api.updateOrderStatus(o.id, status);
    } catch (e) {
      Alert.alert('Update failed', e.message);
    } finally {
      setBusy(null);
    }
  };

  return (
    <ScrollView style={{ backgroundColor: colors.background }} showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: space.gutter, paddingBottom: insets.bottom + 24 }}>
      <FadeIn>
      <Card>
        <Row style={{ justifyContent: 'space-between' }}>
          <View>
            <AppText variant="h3">{o.orderNumber}</AppText>
            <AppText variant="small" muted>{formatDate(o.createdAt)}</AppText>
          </View>
          <Badge status={o.paymentStatus} label={`Payment ${titleCase(o.paymentStatus)}`} />
        </Row>
        {isAdmin && (
          <AppText variant="small" muted style={{ marginTop: 8 }}>
            {o.userName} ({titleCase(o.role)}){'\n'}{o.userEmail}{'\n'}{o.userPhone}
          </AppText>
        )}
      </Card>

      {o.orderStatus === 'cancelled' ? (
        <Card style={{ marginTop: 12 }}><Badge status="cancelled" /></Card>
      ) : (
        <Card style={{ marginTop: 12 }}>
          <AppText variant="h3" style={{ marginBottom: 12 }}>Order status</AppText>
          <StatusTimeline steps={ORDER_STATUSES} current={o.orderStatus} history={o.statusHistory} />
        </Card>
      )}

      {isAdmin && o.paymentStatus === 'paid' && !['delivered', 'cancelled'].includes(o.orderStatus) && (
        <Row style={{ marginTop: 12, gap: 10 }}>
          {nextStatus && (
            <Button style={{ flex: 1 }} title={`Mark ${titleCase(nextStatus)}`} loading={busy === nextStatus} onPress={() => changeStatus(nextStatus)} />
          )}
          <Button variant="danger" title="Cancel" loading={busy === 'cancelled'} onPress={() => changeStatus('cancelled')} />
        </Row>
      )}

      <Card style={{ marginTop: 12 }}>
        <AppText variant="h3" style={{ marginBottom: 10 }}>Items</AppText>
        {o.items.map((it) => (
          <Row key={it.productId} style={{ marginBottom: 10 }}>
            <Image source={{ uri: it.imageUrl }} style={{ width: 48, height: 48, borderRadius: 8, backgroundColor: '#fff' }} contentFit="contain" />
            <View style={{ flex: 1, marginLeft: 10 }}>
              <AppText variant="small" numberOfLines={2}>{it.name}</AppText>
              <AppText variant="small" muted>{it.qty} x {formatINR(it.price)}</AppText>
            </View>
            <AppText variant="label">{formatINR(it.qty * it.price)}</AppText>
          </Row>
        ))}
        <Divider />
        <Row style={{ justifyContent: 'space-between' }}><AppText muted>Subtotal</AppText><AppText>{formatINR(o.subtotal)}</AppText></Row>
        <Row style={{ justifyContent: 'space-between' }}><AppText muted>Delivery</AppText><AppText>{o.deliveryFee ? formatINR(o.deliveryFee) : 'FREE'}</AppText></Row>
        {!!o.discount && (
          <Row style={{ justifyContent: 'space-between' }}><AppText style={{ color: colors.success }}>Discount</AppText><AppText style={{ color: colors.success }}>−{formatINR(o.discount)}</AppText></Row>
        )}
        <Divider />
        <Row style={{ justifyContent: 'space-between' }}><AppText variant="h3">Total</AppText><AppText variant="h3" style={{ color: colors.primary }}>{formatINR(o.total)}</AppText></Row>
      </Card>

      <Card style={{ marginTop: 12 }}>
        <AppText variant="h3" style={{ marginBottom: 6 }}>Delivery address</AppText>
        <AppText>{o.address?.house}{o.address?.landmark ? `, ${o.address.landmark}` : ''}</AppText>
        <AppText variant="small" muted style={{ marginTop: 4 }}>{o.address?.area}</AppText>
        {!!o.razorpayPaymentId && (
          <AppText variant="small" muted style={{ marginTop: 10 }}>Payment ID: {o.razorpayPaymentId}</AppText>
        )}
      </Card>
      </FadeIn>
    </ScrollView>
  );
}
