import { Pressable, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { AppText, FadeIn } from './ui';
import { formatINR, minQtyFor, priceFor } from '../lib/format';
import { radius, shadow } from '../constants/theme';

export default function ProductCard({ product, index = 0 }) {
  const { colors, isDark } = useTheme();
  const { profile } = useAuth();
  const { items, add } = useCart();
  const isDealer = profile?.role === 'dealer';
  const price = priceFor(product, profile);
  const off = Math.round((1 - price / product.mrp) * 100);
  const inCart = items[product.id];

  return (
    <FadeIn delay={Math.min(index, 8) * 45} style={{ flex: 1, maxWidth: '50%', padding: 6 }}>
      <Pressable
        onPress={() => router.push(`/product/${product.id}`)}
        style={({ pressed }) => [
          styles.card,
          { backgroundColor: colors.surface, borderColor: colors.border, transform: [{ scale: pressed ? 0.98 : 1 }] },
          !isDark && shadow(colors.shadow, 1.2),
        ]}
      >
        <View style={[styles.imgWrap, { backgroundColor: colors.imageBg }]}>
          <Image source={{ uri: product.imageUrl }} style={styles.img} contentFit="contain" transition={300} />
          {off > 0 && (
            <View style={[styles.off, { backgroundColor: isDealer ? colors.accent : colors.primaryDark }]}>
              <AppText style={styles.offText}>{isDealer ? 'WHOLESALE' : `${off}% OFF`}</AppText>
            </View>
          )}
        </View>
        <View style={{ padding: 12, paddingTop: 10 }}>
          <View style={styles.metaRow}>
            <AppText variant="small" muted numberOfLines={1} style={{ flex: 1, fontSize: 11.5 }}>{product.category}</AppText>
            <Ionicons name="star" size={11} color={colors.gold} />
            <AppText style={{ fontSize: 11.5, fontWeight: '700', marginLeft: 3 }}>{product.rating}</AppText>
          </View>
          <AppText variant="label" numberOfLines={2} style={{ minHeight: 38, marginTop: 4, lineHeight: 19 }}>
            {product.name}
          </AppText>
          <View style={styles.bottom}>
            <View style={{ flex: 1 }}>
              <AppText variant="price" style={{ color: colors.text }}>{formatINR(price)}</AppText>
              <AppText variant="small" muted style={{ textDecorationLine: 'line-through', fontSize: 11.5 }}>
                {formatINR(isDealer ? product.price : product.mrp)}
              </AppText>
            </View>
            <Pressable
              hitSlop={8}
              onPress={() => add(product.id)}
              style={[styles.add, { backgroundColor: inCart ? colors.success : colors.primary }, shadow(inCart ? colors.success : colors.primary, 1.2)]}
            >
              <Ionicons name={inCart ? 'checkmark' : 'add'} size={20} color="#fff" />
            </Pressable>
          </View>
          {isDealer && (
            <View style={[styles.minPill, { backgroundColor: colors.surfaceAlt }]}>
              <Ionicons name="cube-outline" size={11} color={colors.accent} />
              <AppText style={{ fontSize: 11, fontWeight: '600', marginLeft: 4, color: colors.textMuted }}>
                Min. {minQtyFor(product, profile)} units
              </AppText>
            </View>
          )}
        </View>
      </Pressable>
    </FadeIn>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.lg, borderWidth: 1, overflow: 'hidden' },
  imgWrap: { aspectRatio: 1, padding: 10 },
  img: { width: '100%', height: '100%' },
  off: { position: 'absolute', top: 10, left: 10, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  offText: { color: '#fff', fontSize: 10, fontWeight: '800', letterSpacing: 0.4 },
  metaRow: { flexDirection: 'row', alignItems: 'center' },
  bottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: 8 },
  add: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  minPill: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, marginTop: 8 },
});
