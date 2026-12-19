import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from './Toast';
import { AppText, FadeIn, PressScale } from './ui';
import { formatINR, minQtyFor, priceFor } from '../lib/format';
import { radius, shadow } from '../constants/theme';

/** Grid card by default; pass `width` for use inside a horizontal slider. */
function ProductCard({ product, index = 0, width }) {
  const { colors, isDark } = useTheme();
  const { profile } = useAuth();
  const { items, add } = useCart();
  const toast = useToast();
  const isDealer = profile?.role === 'dealer';
  const price = priceFor(product, profile);
  const was = isDealer ? product.price : product.mrp;
  const off = Math.round((1 - price / was) * 100);
  const inCart = items[product.id];
  const soldOut = product.stock <= 0;

  const onAdd = () => {
    add(product.id);
    toast({ text: `${product.name} added to cart`, action: 'View', onAction: () => router.navigate('/shop/cart') });
  };

  return (
    <FadeIn delay={(index % 2) * 70} from={width ? 'right' : 'bottom'} style={width ? { width } : styles.cell}>
      <PressScale
        onPress={() => router.push(`/product/${product.id}`)}
        accessibilityLabel={`${product.name}, ${formatINR(price)}`}
        style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }, !isDark && shadow(colors.shadow, 1)]}
      >
        <View style={[styles.imgWrap, { backgroundColor: colors.imageBg }]}>
          <Image source={{ uri: product.imageUrl }} style={styles.img} contentFit="contain" transition={300} />
          {off > 0 && (
            <View style={[styles.off, { backgroundColor: isDealer ? '#0B7A72' : colors.gold }]}>
              <AppText style={[styles.offText, { color: isDealer ? '#fff' : '#0B2545' }]}>{off}% OFF</AppText>
            </View>
          )}
          <View style={styles.rating}>
            <Ionicons name="star" size={11} color={colors.gold} />
            <AppText style={styles.ratingText}>{product.reviewCount ? Number(product.rating).toFixed(1) : 'New'}</AppText>
          </View>
        </View>
        <View style={styles.body}>
          <AppText variant="label" numberOfLines={2} style={{ minHeight: 40, lineHeight: 20 }}>{product.name}</AppText>
          {isDealer && <AppText variant="small" style={{ fontSize: 12, marginTop: 2, color: colors.accent, fontWeight: '600' }}>Min. {minQtyFor(product, profile)} units</AppText>}
          <View style={styles.bottom}>
            <View style={{ flex: 1 }}>
              <AppText variant="price">{formatINR(price)}</AppText>
              {was > price && <AppText variant="small" muted style={{ textDecorationLine: 'line-through', fontSize: 12, lineHeight: 16 }}>{formatINR(was)}</AppText>}
            </View>
            <PressScale
              haptic
              to={0.85}
              hitSlop={8}
              disabled={soldOut}
              onPress={onAdd}
              accessibilityLabel={soldOut ? 'Out of stock' : `Add ${product.name} to cart`}
              style={[styles.add, { backgroundColor: soldOut ? colors.border : inCart ? colors.success : colors.primary }]}
            >
              {inCart ? <AppText style={styles.addText}>{inCart}</AppText> : <Ionicons name="add" size={22} color="#fff" />}
            </PressScale>
          </View>
        </View>
      </PressScale>
    </FadeIn>
  );
}

export default memo(ProductCard);

const styles = StyleSheet.create({
  cell: { flex: 1, maxWidth: '50%' },
  card: { borderRadius: radius.lg, borderWidth: 1 },
  imgWrap: { aspectRatio: 1, padding: 12, borderTopLeftRadius: radius.lg - 1, borderTopRightRadius: radius.lg - 1, overflow: 'hidden' },
  img: { width: '100%', height: '100%' },
  off: { position: 'absolute', top: 10, left: 10, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  offText: { fontSize: 10.5, lineHeight: 14, fontWeight: '800', letterSpacing: 0.3 },
  rating: { position: 'absolute', right: 10, bottom: 8, flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 8, paddingHorizontal: 6, paddingVertical: 2 },
  ratingText: { color: '#0B1B33', fontSize: 11.5, lineHeight: 15, fontWeight: '700', marginLeft: 3 },
  body: { padding: 12 },
  bottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 10 },
  add: { width: 40, height: 40, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  addText: { color: '#fff', fontWeight: '800', fontSize: 14 },
});
