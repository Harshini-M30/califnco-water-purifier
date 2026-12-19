import { useState } from 'react';
import { Animated, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useProducts } from '../../context/ProductsContext';
import { useTheme } from '../../context/ThemeContext';
import ImageLightbox from '../../components/ImageLightbox';
import ProductCard from '../../components/ProductCard';
import { AppText, Button, Card, Divider, EmptyState, FadeIn, FocusedStatusBar, Loader, PressScale, QtyStepper, Row, Screen } from '../../components/ui';
import { formatINR, minQtyFor, priceFor } from '../../lib/format';
import { radius, shadow, space } from '../../constants/theme';
import { useScreenScroll } from '../../lib/scroll';

const PHOTO = 330;
const BAR = 56;

export default function ProductDetail() {
  const { id } = useLocalSearchParams();
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();
  const { profile } = useAuth();
  const { byId, products, loading } = useProducts();
  const { items, add, setQty, count } = useCart();
  const [zoom, setZoom] = useState(false);
  const [docked, setDocked] = useState(false);
  const photoHeight = insets.top + BAR + PHOTO;
  const dockAt = PHOTO - 40;
  const { scrollY, onScroll } = useScreenScroll({ hideTabs: false, onOffset: (y) => setDocked(y > dockAt) });
  const p = byId[id];

  if (loading) return <Loader />;
  if (!p) {
    return (
      <Screen>
        <EmptyState title="Product not found" subtitle="It may no longer be available." action={<Button title="Back to shop" onPress={() => router.replace('/shop')} />} />
      </Screen>
    );
  }

  const isDealer = profile?.role === 'dealer';
  const price = priceFor(p, profile);
  const min = minQtyFor(p, profile);
  const qty = items[p.id] || 0;
  const related = products.filter((x) => x.category === p.category && x.id !== p.id).slice(0, 8);
  const at = (inputRange, outputRange) => scrollY.interpolate({ inputRange, outputRange, extrapolate: 'clamp' });

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <FocusedStatusBar style={docked && isDark ? 'light' : 'dark'} />

      {/* The photo moves at half speed and fades while the sheet slides over it. */}
      <Animated.View style={[styles.photo, { height: photoHeight, backgroundColor: colors.imageBg, opacity: at([0, PHOTO], [1, 0.25]), transform: [{ translateY: at([0, PHOTO], [0, -PHOTO / 2]) }, { scale: at([0, PHOTO], [1, 0.88]) }] }]}>
        <Image source={{ uri: p.imageUrl }} style={{ flex: 1, marginTop: insets.top + 24, marginBottom: 36, marginHorizontal: 24 }} contentFit="contain" transition={300} />
      </Animated.View>

      <Animated.ScrollView onScroll={onScroll} scrollEventThrottle={16} showsVerticalScrollIndicator={false} contentContainerStyle={{ flexGrow: 1 }}>
        <Pressable onPress={() => setZoom(true)} accessibilityRole="imagebutton" accessibilityLabel="Zoom product photo" style={{ height: photoHeight - 28 }}>
          <View style={styles.zoomHint}>
            <Ionicons name="expand" size={14} color="#fff" />
            <AppText variant="small" style={{ color: '#fff', marginLeft: 6 }}>Tap to zoom</AppText>
          </View>
        </Pressable>

        <View style={[styles.sheet, { backgroundColor: colors.background, paddingBottom: insets.bottom + 110 }, shadow(colors.shadow, 2)]}>
          <FadeIn>
            <Row style={{ justifyContent: 'space-between' }}>
              <AppText variant="small" style={{ color: colors.primary, fontWeight: '700' }}>{p.category}</AppText>
              <View style={[styles.stock, { backgroundColor: (p.stock > 0 ? colors.success : colors.danger) + '1F' }]}>
                <AppText variant="small" style={{ color: p.stock > 0 ? colors.success : colors.danger, fontWeight: '700', fontSize: 12 }}>
                  {p.stock > 10 ? 'In stock' : p.stock > 0 ? `Only ${p.stock} left` : 'Out of stock'}
                </AppText>
              </View>
            </Row>
            <AppText variant="h1" style={{ marginTop: 8, fontSize: 24, lineHeight: 31 }}>{p.name}</AppText>
            <Row style={{ marginTop: 8 }}>
              <Ionicons name="star" size={16} color={colors.gold} />
              <AppText variant="label" style={{ marginLeft: 5 }}>{p.reviewCount ? Number(p.rating).toFixed(1) : 'New'}</AppText>
              <AppText variant="small" muted style={{ marginLeft: 6 }}>{p.reviewCount ? `${p.reviewCount} reviews` : 'No reviews yet'}</AppText>
            </Row>

            <Row style={{ marginTop: 20, flexWrap: 'wrap' }}>
              <AppText style={{ fontSize: 30, lineHeight: 38, fontWeight: '800', letterSpacing: -0.8 }}>{formatINR(price)}</AppText>
              {p.mrp > price && <AppText muted style={{ marginLeft: 10, textDecorationLine: 'line-through' }}>{formatINR(p.mrp)}</AppText>}
              {p.mrp > price && <View style={[styles.offPill, { backgroundColor: colors.success + '1F' }]}>
                <AppText variant="small" style={{ color: colors.success, fontWeight: '800' }}>{Math.round((1 - price / p.mrp) * 100)}% off</AppText>
              </View>}
            </Row>
            <AppText variant="small" muted style={{ marginTop: 4 }}>
              {isDealer ? `Wholesale price. Retail ${formatINR(p.price)}. Minimum order ${min} units.` : 'Inclusive of all taxes.'}
            </AppText>
          </FadeIn>

          <FadeIn delay={90}>
            <Row style={{ gap: 10, marginTop: 24 }}>
              {[['construct-outline', 'Expert\ninstallation'], ['shield-checkmark-outline', 'Genuine\nproduct'], ['lock-closed-outline', 'Secure\npayment']].map(([icon, label]) => (
                <View key={label} style={[styles.perk, { backgroundColor: colors.primarySoft }]}>
                  <Ionicons name={icon} size={22} color={colors.primary} />
                  <AppText variant="small" style={{ textAlign: 'center', marginTop: 6, fontSize: 12, lineHeight: 16, fontWeight: '600' }}>{label}</AppText>
                </View>
              ))}
            </Row>
            <AppText variant="h3" style={{ marginTop: space.section }}>About this product</AppText>
            <AppText muted style={{ marginTop: 8, lineHeight: 24 }}>{p.description}</AppText>
          </FadeIn>

          {!!p.specs?.length && (
            <FadeIn delay={150}>
              <AppText variant="h3" style={{ marginTop: space.section, marginBottom: 12 }}>Specifications</AppText>
              <Card>
                {p.specs.map((s, i) => (
                  <View key={s.label}>
                    {i > 0 && <Divider />}
                    <Row style={{ justifyContent: 'space-between' }}>
                      <AppText muted>{s.label}</AppText>
                      <AppText variant="label" style={{ flexShrink: 1, textAlign: 'right', marginLeft: 16 }}>{s.value}</AppText>
                    </Row>
                  </View>
                ))}
              </Card>
            </FadeIn>
          )}

          {related.length > 0 && (
            <>
              <AppText variant="h3" style={{ marginTop: space.section, marginBottom: 12 }}>You may also like</AppText>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -space.gutter }} contentContainerStyle={{ paddingHorizontal: space.gutter, paddingBottom: 12, gap: space.gap }}>
                {related.map((r, i) => <ProductCard key={r.id} product={r} index={i} width={170} />)}
              </ScrollView>
            </>
          )}
        </View>
      </Animated.ScrollView>

      <View style={[styles.topBar, { height: insets.top + BAR, paddingTop: insets.top }]}>
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: colors.surface, borderBottomWidth: 1, borderBottomColor: colors.border, opacity: at([dockAt - 60, dockAt], [0, 1]) }]} />
        <PressScale to={0.9} onPress={() => (router.canGoBack() ? router.back() : router.replace('/shop'))} accessibilityLabel="Go back" style={[styles.round, { backgroundColor: colors.surface }, shadow('#0B2545', 1)]}>
          <Ionicons name="arrow-back" size={21} color={colors.text} />
        </PressScale>
        <Animated.View style={{ flex: 1, marginHorizontal: 12, opacity: at([dockAt - 20, dockAt + 20], [0, 1]), transform: [{ translateY: at([dockAt - 20, dockAt + 20], [12, 0]) }] }}>
          <AppText variant="label" numberOfLines={1} style={{ fontSize: 16 }}>{p.name}</AppText>
        </Animated.View>
        <PressScale to={0.9} onPress={() => router.navigate('/shop/cart')} accessibilityLabel="Open cart" style={[styles.round, { backgroundColor: colors.surface }, shadow('#0B2545', 1)]}>
          <Ionicons name="bag-handle-outline" size={20} color={colors.text} />
          {count > 0 && <View style={[styles.dot, { backgroundColor: colors.danger }]}><AppText style={styles.dotText}>{count > 99 ? '99+' : count}</AppText></View>}
        </PressScale>
      </View>

      <View style={[styles.bar, { paddingBottom: insets.bottom + 12, backgroundColor: colors.surface, borderTopColor: colors.border }, shadow(colors.shadow, 4)]}>
        {qty > 0 ? (
          <FadeIn key="stepper" from="right" style={{ flex: 1, flexDirection: 'row', alignItems: 'center' }}>
            <QtyStepper value={qty} min={min} step={isDealer ? min : 1} onChange={(v) => setQty(p.id, v)} />
            <Button title={`Cart · ${formatINR(price * qty)}`} iconRight="arrow-forward" style={{ flex: 1, marginLeft: 16 }} onPress={() => router.navigate('/shop/cart')} />
          </FadeIn>
        ) : (
          <FadeIn key="add" style={{ flex: 1 }}>
            <Button title={p.stock <= 0 ? 'Out of stock' : isDealer ? `Add ${min} units to cart` : 'Add to cart'} icon="cart-outline" disabled={p.stock <= 0} onPress={() => add(p.id)} />
          </FadeIn>
        )}
      </View>

      <ImageLightbox uri={p.imageUrl} title={p.name} visible={zoom} onClose={() => setZoom(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  photo: { position: 'absolute', top: 0, left: 0, right: 0 },
  zoomHint: { position: 'absolute', right: 16, bottom: 16, flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(11,27,51,0.6)', paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.pill },
  sheet: { borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: space.gutter, paddingTop: 24, minHeight: 500 },
  stock: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill },
  offPill: { marginLeft: 10, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  perk: { flex: 1, borderRadius: radius.md, paddingVertical: 14, alignItems: 'center' },
  topBar: { position: 'absolute', top: 0, left: 0, right: 0, flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.gutter },
  round: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  dot: { position: 'absolute', top: -4, right: -4, minWidth: 19, height: 19, borderRadius: 10, paddingHorizontal: 4, alignItems: 'center', justifyContent: 'center' },
  dotText: { color: '#fff', fontSize: 10, lineHeight: 13, fontWeight: '800' },
  bar: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.gutter, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth, borderTopLeftRadius: 24, borderTopRightRadius: 24 },
});
