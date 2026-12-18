import { FlatList, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useTheme } from '../../context/ThemeContext';
import { AppText, Button, Card, Divider, EmptyState, FadeIn, QtyStepper, Row, Screen } from '../../components/ui';
import { formatINR } from '../../lib/format';

export default function Cart() {
  const { colors } = useTheme();
  const { profile } = useAuth();
  const { lines, subtotal, deliveryFee, setQty } = useCart();
  const isDealer = profile?.role === 'dealer';

  if (!lines.length)
    return (
      <Screen>
        <EmptyState
          icon="cart-outline"
          title="Your cart is empty"
          subtitle={isDealer ? 'Add products in bulk at wholesale prices.' : 'Browse 50+ purifiers, filters and spares.'}
          action={<Button title="Start Shopping" onPress={() => router.push('/shop')} />}
        />
      </Screen>
    );

  return (
    <Screen>
      <FlatList
        data={lines}
        keyExtractor={(l) => l.product.id}
        contentContainerStyle={{ padding: 14, paddingBottom: 220 }}
        renderItem={({ item: l, index }) => (
          <FadeIn delay={index * 40}>
            <Card style={{ marginBottom: 10, padding: 12 }} onPress={() => router.push(`/product/${l.product.id}`)}>
              <Row>
                <View style={[styles.thumb, { backgroundColor: colors.imageBg }]}>
                  <Image source={{ uri: l.product.imageUrl }} style={{ width: '100%', height: '100%' }} contentFit="contain" />
                </View>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <AppText variant="label" numberOfLines={2}>{l.product.name}</AppText>
                  <AppText variant="small" muted style={{ marginTop: 2 }}>
                    {formatINR(l.unit)} each{isDealer ? ` · min ${l.minQty}` : ''}
                  </AppText>
                  <Row style={{ justifyContent: 'space-between', marginTop: 8 }}>
                    <QtyStepper value={l.qty} min={l.minQty} step={isDealer ? l.minQty : 1} onChange={(v) => setQty(l.product.id, v)} />
                    <AppText variant="h3" style={{ color: colors.primary }}>{formatINR(l.total)}</AppText>
                  </Row>
                </View>
              </Row>
            </Card>
          </FadeIn>
        )}
      />
      <View style={[styles.summary, { backgroundColor: colors.surface, borderTopColor: colors.border }]}>
        <Row style={styles.line}><AppText muted>Subtotal</AppText><AppText>{formatINR(subtotal)}</AppText></Row>
        <Row style={styles.line}>
          <AppText muted>Delivery</AppText>
          <AppText style={{ color: deliveryFee ? colors.text : colors.success }}>{deliveryFee ? formatINR(deliveryFee) : 'FREE'}</AppText>
        </Row>
        <Divider />
        <Row style={[styles.line, { marginBottom: 12 }]}>
          <AppText variant="h3">Total</AppText>
          <AppText variant="h2" style={{ color: colors.primary }}>{formatINR(subtotal + deliveryFee)}</AppText>
        </Row>
        <Button title={isDealer ? 'Place Bulk Order' : 'Proceed to Checkout'} icon="arrow-forward" onPress={() => router.push('/checkout')} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  thumb: { width: 76, height: 76, borderRadius: 12, padding: 4 },
  summary: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: 16, borderTopWidth: 1 },
  line: { justifyContent: 'space-between', marginBottom: 4 },
});
