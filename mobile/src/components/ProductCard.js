import { Pressable, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { AppText, FadeIn } from './ui';
import { formatINR, minQtyFor, priceFor } from '../lib/format';
import { radius } from '../constants/theme';

export default function ProductCard({ product, index = 0 }) {
  const { colors } = useTheme();
  const { profile } = useAuth();
  const { items, add } = useCart();
  const isDealer = profile?.role === 'dealer';
  const price = priceFor(product, profile);
  const off = Math.round((1 - price / product.mrp) * 100);
  const inCart = items[product.id];

  return (
    <FadeIn delay={Math.min(index, 8) * 40} style={{ flex: 1, maxWidth: '50%', padding: 6 }}>
      <Pressable
        onPress={() => router.push(`/product/${product.id}`)}
        style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}
      >
        <View style={[styles.imgWrap, { backgroundColor: colors.imageBg }]}>
          <Image source={{ uri: product.imageUrl }} style={styles.img} contentFit="contain" transition={250} />
          {off > 0 && (
            <View style={[styles.off, { backgroundColor: isDealer ? colors.accent : colors.success }]}>
              <AppText style={styles.offText}>{isDealer ? 'WHOLESALE' : `${off}% OFF`}</AppText>
            </View>
          )}
        </View>
        <View style={{ padding: 10 }}>
          <AppText variant="small" muted numberOfLines={1}>{product.category}</AppText>
          <AppText variant="label" numberOfLines={2} style={{ minHeight: 36, marginTop: 2 }}>
            {product.name}
          </AppText>
          <View style={styles.bottom}>
            <View>
              <AppText variant="price" style={{ color: colors.primary }}>{formatINR(price)}</AppText>
              <AppText variant="small" muted style={{ textDecorationLine: 'line-through' }}>
                {formatINR(isDealer ? product.price : product.mrp)}
              </AppText>
            </View>
            <Pressable
              hitSlop={8}
              onPress={() => add(product.id)}
              style={[styles.add, { backgroundColor: inCart ? colors.success : colors.primary }]}
            >
              <Ionicons name={inCart ? 'checkmark' : 'add'} size={20} color="#fff" />
            </Pressable>
          </View>
          {isDealer && (
            <AppText variant="small" muted style={{ marginTop: 4 }}>
              Min. {minQtyFor(product, profile)} units
            </AppText>
          )}
        </View>
      </Pressable>
    </FadeIn>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.lg, borderWidth: 1, overflow: 'hidden' },
  imgWrap: { aspectRatio: 1, padding: 8 },
  img: { width: '100%', height: '100%' },
  off: { position: 'absolute', top: 8, left: 8, paddingHorizontal: 7, paddingVertical: 3, borderRadius: 6 },
  offText: { color: '#fff', fontSize: 10, fontWeight: '800' },
  bottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: 6 },
  add: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
});
