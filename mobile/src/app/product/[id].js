import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useProducts } from '../../context/ProductsContext';
import { useTheme } from '../../context/ThemeContext';
import ImageLightbox from '../../components/ImageLightbox';
import { AppText, Button, Card, Divider, EmptyState, FadeIn, QtyStepper, Row } from '../../components/ui';
import { formatINR, minQtyFor, priceFor } from '../../lib/format';
import { radius } from '../../constants/theme';

export default function ProductDetail() {
  const { id } = useLocalSearchParams();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { profile } = useAuth();
  const { byId } = useProducts();
  const { items, add, setQty } = useCart();
  const [zoom, setZoom] = useState(false);
  const p = byId[id];

  if (!p) return <EmptyState title="Product not found" />;
  const isDealer = profile?.role === 'dealer';
  const price = priceFor(p, profile);
  const min = minQtyFor(p, profile);
  const qty = items[p.id] || 0;

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <Stack.Screen options={{ title: p.category }} />
      <ScrollView contentContainerStyle={{ paddingBottom: 120 }}>
        <Pressable onPress={() => setZoom(true)} style={[styles.hero, { backgroundColor: colors.imageBg }]}>
          <Image source={{ uri: p.imageUrl }} style={{ width: '100%', height: '100%' }} contentFit="contain" transition={300} />
          <View style={styles.zoomHint}>
            <Ionicons name="expand" size={14} color="#fff" />
            <AppText variant="small" style={{ color: '#fff', marginLeft: 4 }}>Tap to zoom</AppText>
          </View>
        </Pressable>

        <FadeIn style={{ padding: 18 }}>
          <AppText variant="small" muted>{p.brand} · {p.category}</AppText>
          <AppText variant="h2" style={{ marginTop: 4 }}>{p.name}</AppText>
          <Row style={{ marginTop: 8 }}>
            <Ionicons name="star" size={15} color="#F5A623" />
            <AppText variant="label" style={{ marginLeft: 4 }}>{p.rating}</AppText>
            <AppText variant="small" muted style={{ marginLeft: 6 }}>({p.reviewCount} reviews)</AppText>
            <AppText variant="small" style={{ marginLeft: 'auto', color: p.stock > 0 ? colors.success : colors.danger, fontWeight: '700' }}>
              {p.stock > 0 ? `In stock (${p.stock})` : 'Out of stock'}
            </AppText>
          </Row>

          <Card style={{ marginTop: 16 }}>
            <Row style={{ alignItems: 'flex-end' }}>
              <AppText style={{ fontSize: 28, fontWeight: '800', color: colors.primary }}>{formatINR(price)}</AppText>
              <AppText muted style={{ marginLeft: 10, marginBottom: 4, textDecorationLine: 'line-through' }}>{formatINR(p.mrp)}</AppText>
              <AppText style={{ marginLeft: 8, marginBottom: 4, color: colors.success, fontWeight: '700' }}>
                {Math.round((1 - price / p.mrp) * 100)}% off
              </AppText>
            </Row>
            {isDealer ? (
              <AppText variant="small" muted style={{ marginTop: 6 }}>
                Wholesale price · Retail {formatINR(p.price)} · Minimum order {min} units
              </AppText>
            ) : (
              <AppText variant="small" muted style={{ marginTop: 6 }}>Inclusive of all taxes · Free installation on purifiers</AppText>
            )}
          </Card>

          <AppText variant="h3" style={{ marginTop: 20 }}>About this product</AppText>
          <AppText muted style={{ marginTop: 6, lineHeight: 22 }}>{p.description}</AppText>

          {!!p.specs?.length && (
            <>
              <AppText variant="h3" style={{ marginTop: 20, marginBottom: 8 }}>Specifications</AppText>
              <Card style={{ paddingVertical: 6 }}>
                {p.specs.map((s, i) => (
                  <View key={s.label}>
                    {i > 0 && <Divider />}
                    <Row style={{ justifyContent: 'space-between', paddingVertical: 4 }}>
                      <AppText muted>{s.label}</AppText>
                      <AppText variant="label" style={{ flexShrink: 1, textAlign: 'right', marginLeft: 12 }}>{s.value}</AppText>
                    </Row>
                  </View>
                ))}
              </Card>
            </>
          )}
        </FadeIn>
      </ScrollView>

      <View style={[styles.bar, { paddingBottom: insets.bottom + 12, backgroundColor: colors.surface, borderTopColor: colors.border }]}>
        {qty > 0 ? (
          <>
            <QtyStepper value={qty} min={min} step={isDealer ? min : 1} onChange={(v) => setQty(p.id, v)} />
            <Button title={`Go to Cart · ${formatINR(price * qty)}`} icon="cart" style={{ flex: 1, marginLeft: 14 }} onPress={() => router.push('/shop/cart')} />
          </>
        ) : (
          <Button
            title={isDealer ? `Add ${min} units to Cart` : 'Add to Cart'}
            icon="cart-outline"
            style={{ flex: 1 }}
            disabled={p.stock <= 0}
            onPress={() => add(p.id)}
          />
        )}
      </View>

      <ImageLightbox uri={p.imageUrl} title={p.name} visible={zoom} onClose={() => setZoom(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { height: 340, padding: 16 },
  zoomHint: { position: 'absolute', right: 14, bottom: 14, flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(14,27,42,0.6)', paddingHorizontal: 10, paddingVertical: 5, borderRadius: radius.pill },
  bar: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingTop: 12, borderTopWidth: 1 },
});
