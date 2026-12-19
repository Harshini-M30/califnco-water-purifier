import { Alert, Animated, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useTheme } from '../../context/ThemeContext';
import LargeHeader, { useLargeHeaderHeight } from '../../components/LargeHeader';
import { useTabBarSpace } from '../../components/TabBar';
import { AppText, Button, Card, EmptyState, FadeIn, PressScale, QtyStepper, Row, Screen } from '../../components/ui';
import { formatINR } from '../../lib/format';
import { useScreenScroll } from '../../lib/scroll';
import { radius, shadow, space } from '../../constants/theme';

const FREE_DELIVERY = 999;
const SUMMARY = 172;

export default function Cart() {
  const { colors } = useTheme();
  const { profile } = useAuth();
  const { lines, subtotal, deliveryFee, count, setQty, clear } = useCart();
  const headerHeight = useLargeHeaderHeight();
  const tabSpace = useTabBarSpace();
  const { scrollY, onScroll } = useScreenScroll({ hideTabs: false });
  const isDealer = profile?.role === 'dealer';
  const left = FREE_DELIVERY - subtotal;

  const confirmClear = () =>
    Alert.alert('Empty your cart?', 'All items will be removed.', [{ text: 'Keep items', style: 'cancel' }, { text: 'Empty cart', style: 'destructive', onPress: clear }]);

  return (
    <Screen>
      {!lines.length ? (
        <View style={{ flex: 1, paddingBottom: tabSpace }}>
          <EmptyState
            icon="cart-outline"
            title="Your cart is empty"
            subtitle={isDealer ? 'Add products in bulk at wholesale prices.' : 'Browse 50+ purifiers, filters and spares.'}
            action={<Button title="Start shopping" iconRight="arrow-forward" onPress={() => router.navigate('/shop')} />}
          />
        </View>
      ) : (
        <>
          <Animated.FlatList
            data={lines}
            keyExtractor={(l) => l.product.id}
            onScroll={onScroll}
            scrollEventThrottle={16}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingTop: headerHeight, paddingHorizontal: space.gutter, paddingBottom: tabSpace + SUMMARY + 24 }}
            ListHeaderComponent={
              !isDealer && (
                <View style={[styles.free, { backgroundColor: left > 0 ? colors.primarySoft : colors.success + '1F' }]}>
                  <Row>
                    <Ionicons name={left > 0 ? 'bicycle' : 'checkmark-circle'} size={20} color={left > 0 ? colors.primary : colors.success} />
                    <AppText variant="small" style={{ marginLeft: 10, flex: 1, fontWeight: '600' }}>
                      {left > 0 ? `Add ${formatINR(left)} more for free delivery` : 'You have free delivery on this order'}
                    </AppText>
                  </Row>
                  {left > 0 && (
                    <View style={[styles.track, { backgroundColor: colors.surface }]}>
                      <View style={{ width: `${Math.min(100, (subtotal / FREE_DELIVERY) * 100)}%`, height: '100%', borderRadius: 3, backgroundColor: colors.primary }} />
                    </View>
                  )}
                </View>
              )
            }
            renderItem={({ item: l, index }) => (
              <FadeIn delay={Math.min(index, 6) * 50} from="right">
                <Card style={{ marginBottom: space.gap, padding: 12 }}>
                  <Row style={{ alignItems: 'flex-start' }}>
                    <PressScale onPress={() => router.push(`/product/${l.product.id}`)} accessibilityLabel={`View ${l.product.name}`} style={[styles.thumb, { backgroundColor: colors.imageBg }]}>
                      <Image source={{ uri: l.product.imageUrl }} style={{ width: '100%', height: '100%' }} contentFit="contain" />
                    </PressScale>
                    <View style={{ flex: 1, marginLeft: 14 }}>
                      <AppText variant="label" numberOfLines={2} style={{ lineHeight: 20 }}>{l.product.name}</AppText>
                      <AppText variant="small" muted style={{ marginTop: 2 }}>{formatINR(l.unit)} each{isDealer ? `, min. ${l.minQty}` : ''}</AppText>
                      <Row style={{ justifyContent: 'space-between', marginTop: 12 }}>
                        <QtyStepper value={l.qty} min={l.minQty} step={isDealer ? l.minQty : 1} onChange={(v) => setQty(l.product.id, v)} />
                        <AppText variant="price">{formatINR(l.total)}</AppText>
                      </Row>
                    </View>
                  </Row>
                </Card>
              </FadeIn>
            )}
          />
          <View style={[styles.summary, { bottom: tabSpace - 24, backgroundColor: colors.surface, borderColor: colors.border }, shadow(colors.shadow, 3)]}>
            <Row style={styles.line}><AppText muted>Subtotal</AppText><AppText variant="label">{formatINR(subtotal)}</AppText></Row>
            <Row style={styles.line}>
              <AppText muted>Delivery</AppText>
              <AppText variant="label" style={{ color: deliveryFee ? colors.text : colors.success }}>{deliveryFee ? formatINR(deliveryFee) : 'Free'}</AppText>
            </Row>
            <Row style={{ marginTop: 12 }}>
              <View style={{ marginRight: 20 }}>
                <AppText variant="small" muted>Total</AppText>
                <AppText variant="h2">{formatINR(subtotal + deliveryFee)}</AppText>
              </View>
              <Button style={{ flex: 1 }} title={isDealer ? 'Place bulk order' : 'Checkout'} iconRight="arrow-forward" onPress={() => router.push('/checkout')} />
            </Row>
          </View>
        </>
      )}
      <LargeHeader
        title="Your cart"
        subtitle={count ? `${count} ${count === 1 ? 'item' : 'items'}` : 'Nothing here yet'}
        scrollY={scrollY}
        right={
          lines.length > 0 && (
            <PressScale to={0.9} onPress={confirmClear} accessibilityLabel="Empty cart" style={[styles.clear, { backgroundColor: colors.surfaceAlt }]}>
              <Ionicons name="trash-outline" size={19} color={colors.textMuted} />
            </PressScale>
          )
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  free: { borderRadius: radius.md, padding: 14, marginBottom: space.gap },
  track: { height: 6, borderRadius: 3, marginTop: 10, overflow: 'hidden' },
  thumb: { width: 88, height: 88, borderRadius: 14, padding: 6 },
  // Tucks behind the rounded top of the tab bar so the two read as one surface.
  summary: { position: 'absolute', left: 0, right: 0, paddingHorizontal: space.gutter, paddingTop: 18, paddingBottom: 40, borderWidth: StyleSheet.hairlineWidth, borderTopLeftRadius: 24, borderTopRightRadius: 24 },
  line: { justifyContent: 'space-between', marginBottom: 6 },
  clear: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
});
