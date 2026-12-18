import { useMemo, useRef, useState } from 'react';
import { Dimensions, FlatList, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useProducts } from '../../context/ProductsContext';
import { useTheme } from '../../context/ThemeContext';
import ProductCard from '../../components/ProductCard';
import { AppText, EmptyState, Screen, SectionTitle, Skeleton } from '../../components/ui';
import { fonts, gradients, radius, shadow } from '../../constants/theme';

const { width } = Dimensions.get('window');
const BANNER_W = width - 32;

const CATEGORY_ICONS = {
  'RO Purifiers': 'water',
  'UV & UF Purifiers': 'sunny',
  'Water Dispensers': 'cafe',
  Pumps: 'speedometer',
  'Filters & Cartridges': 'filter',
  'Spares & Accessories': 'construct',
};

const SORTS = [
  { key: 'popular', label: 'Popular' },
  { key: 'low', label: 'Price: Low' },
  { key: 'high', label: 'Price: High' },
];

function OfferBanners({ isDealer }) {
  const [index, setIndex] = useState(0);
  const offers = isDealer
    ? [
        { colors: gradients.dealer, icon: 'pricetags', title: 'Wholesale pricing unlocked', text: 'Up to 28% below retail on all 56 products', cta: 'Shop wholesale' },
        { colors: gradients.offer1, icon: 'cube', title: 'Free delivery on bulk', text: 'Every dealer order ships free across Tamil Nadu', cta: 'Start bulk order' },
      ]
    : [
        { colors: gradients.offer1, icon: 'water', title: 'Flat 23% off RO purifiers', text: 'Free installation + 1 year warranty', cta: 'Shop now', category: 'RO Purifiers' },
        { colors: gradients.offer2, icon: 'construct', title: 'Annual maintenance ₹2,999', text: '3 visits + all filters included', cta: 'Book service', route: '/shop/service' },
        { colors: gradients.offer3, icon: 'gift', title: 'Refer & earn ₹100', text: 'Your friends save on their first order', cta: 'Invite friends', route: '/shop/profile' },
      ];

  return (
    <View style={{ marginTop: 18 }}>
      <ScrollView
        horizontal
        pagingEnabled
        snapToInterval={BANNER_W + 12}
        decelerationRate="fast"
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}
        onMomentumScrollEnd={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / (BANNER_W + 12)))}
      >
        {offers.map((o) => (
          <Pressable key={o.title} onPress={() => o.route && router.push(o.route)}>
            <LinearGradient colors={o.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.banner}>
              <View style={{ flex: 1 }}>
                <AppText variant="h3" style={{ color: '#fff', fontSize: 19 }}>{o.title}</AppText>
                <AppText variant="small" style={{ color: 'rgba(255,255,255,0.88)', marginTop: 4 }}>{o.text}</AppText>
                <View style={styles.bannerCta}>
                  <AppText variant="label" style={{ color: '#0B1B33', fontSize: 12.5 }}>{o.cta}</AppText>
                  <Ionicons name="arrow-forward" size={14} color="#0B1B33" style={{ marginLeft: 4 }} />
                </View>
              </View>
              <View style={styles.bannerIcon}>
                <Ionicons name={o.icon} size={44} color="rgba(255,255,255,0.95)" />
              </View>
            </LinearGradient>
          </Pressable>
        ))}
      </ScrollView>
      <View style={styles.dots}>
        {offers.map((o, i) => (
          <View key={o.title} style={[styles.dotBar, { width: i === index ? 18 : 6, opacity: i === index ? 1 : 0.35 }]} />
        ))}
      </View>
    </View>
  );
}

export default function Home() {
  const insets = useSafeAreaInsets();
  const { colors, isDark, toggle } = useTheme();
  const { profile } = useAuth();
  const { count } = useCart();
  const { products, categories, loading } = useProducts();
  const [category, setCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('popular');
  const list$ = useRef(null);
  const isDealer = profile?.role === 'dealer';
  const priceKey = isDealer ? 'wholesalePrice' : 'price';

  const list = useMemo(() => {
    const q = search.trim().toLowerCase();
    let l = products.filter(
      (p) => (category === 'All' || p.category === category) &&
        (!q || p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q)),
    );
    if (sort === 'low') l = [...l].sort((a, b) => a[priceKey] - b[priceKey]);
    if (sort === 'high') l = [...l].sort((a, b) => b[priceKey] - a[priceKey]);
    return l;
  }, [products, category, search, sort, priceKey]);

  const first = profile?.name?.split(' ')[0] || 'there';

  const header = (
    <View>
      <LinearGradient
        colors={isDealer ? gradients.dealer : gradients.hero}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.hero, { paddingTop: insets.top + 16 }]}
      >
        <View style={styles.heroRow}>
          <View style={styles.avatar}>
            <AppText style={{ color: '#fff', fontWeight: '800', fontSize: 17 }}>{first[0]?.toUpperCase()}</AppText>
          </View>
          <View style={{ flex: 1, marginLeft: 12 }}>
            <AppText variant="small" style={{ color: 'rgba(255,255,255,0.75)' }}>
              {isDealer ? 'Dealer account' : 'Welcome back'}
            </AppText>
            <AppText variant="h3" numberOfLines={1} style={{ color: '#fff' }}>
              {isDealer ? profile?.businessName || first : `Hi, ${first} 👋`}
            </AppText>
          </View>
          <Pressable onPress={toggle} style={styles.iconBtn} hitSlop={8}>
            <Ionicons name={isDark ? 'sunny-outline' : 'moon-outline'} size={19} color="#fff" />
          </Pressable>
          <Pressable onPress={() => router.push('/notifications')} style={[styles.iconBtn, { marginLeft: 8 }]} hitSlop={8}>
            <Ionicons name="notifications-outline" size={19} color="#fff" />
          </Pressable>
          <Pressable onPress={() => router.push('/shop/cart')} style={[styles.iconBtn, { marginLeft: 8 }]} hitSlop={8}>
            <Ionicons name="bag-handle-outline" size={19} color="#fff" />
            {count > 0 && (
              <View style={styles.cartBadge}>
                <AppText style={{ color: '#fff', fontSize: 10, fontWeight: '800' }}>{count > 99 ? '99+' : count}</AppText>
              </View>
            )}
          </Pressable>
        </View>

        <AppText variant="h1" style={{ color: '#fff', marginTop: 22 }}>
          {isDealer ? 'Wholesale catalogue' : 'Pure water,\npure life.'}
        </AppText>
        <AppText style={{ color: 'rgba(255,255,255,0.8)', marginTop: 6 }}>
          {isDealer ? 'Bulk pricing on purifiers, spares & filters' : 'Purifiers, dispensers & spares — delivered and installed.'}
        </AppText>

        <View style={[styles.search, { backgroundColor: colors.surface }, shadow('#000', 2)]}>
          <Ionicons name="search" size={18} color={colors.textMuted} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search purifiers, filters, pumps…"
            placeholderTextColor={colors.textMuted}
            style={{ flex: 1, marginLeft: 10, color: colors.text, fontSize: 15, fontFamily: fonts.medium }}
          />
          {!!search && <Ionicons name="close-circle" size={18} color={colors.textMuted} onPress={() => setSearch('')} />}
        </View>
      </LinearGradient>

      <View style={styles.trust}>
        {[
          ['shield-checkmark', 'Genuine'],
          ['flash', 'Fast delivery'],
          ['construct', 'Free install'],
          ['lock-closed', 'Secure pay'],
        ].map(([icon, label]) => (
          <View key={label} style={{ alignItems: 'center', flex: 1 }}>
            <Ionicons name={icon} size={18} color={isDealer ? colors.accent : colors.primary} />
            <AppText variant="small" muted style={{ fontSize: 11, marginTop: 3, fontWeight: '600' }}>{label}</AppText>
          </View>
        ))}
      </View>

      {!search && <OfferBanners isDealer={isDealer} />}

      <View style={{ paddingHorizontal: 16, marginTop: 22 }}>
        <SectionTitle title="Shop by category" />
        <View style={styles.catGrid}>
          {['All', ...categories].map((c) => {
            const active = category === c;
            return (
              <Pressable
                key={c}
                onPress={() => setCategory(c)}
                style={[styles.catTile, { backgroundColor: active ? colors.primary : colors.surface, borderColor: active ? colors.primary : colors.border }, !isDark && shadow(colors.shadow, 0.7)]}
              >
                <View style={[styles.catIcon, { backgroundColor: active ? 'rgba(255,255,255,0.2)' : colors.surfaceAlt }]}>
                  <Ionicons name={CATEGORY_ICONS[c] || 'grid'} size={20} color={active ? '#fff' : colors.primary} />
                </View>
                <AppText variant="small" numberOfLines={2} style={{ marginTop: 8, textAlign: 'center', fontWeight: '600', fontSize: 11.5, color: active ? '#fff' : colors.text }}>
                  {c === 'All' ? 'All products' : c}
                </AppText>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.sortRow}>
        <AppText variant="h3">{category === 'All' ? (isDealer ? 'Wholesale products' : 'Popular products') : category}</AppText>
        <View style={{ flexDirection: 'row' }}>
          {SORTS.map((s) => (
            <AppText
              key={s.key}
              variant="label"
              onPress={() => setSort(s.key)}
              style={{ marginLeft: 12, fontSize: 12.5, color: sort === s.key ? colors.primary : colors.textMuted }}
            >
              {s.label}
            </AppText>
          ))}
        </View>
      </View>
      <AppText variant="small" muted style={{ paddingHorizontal: 16, marginTop: -4, marginBottom: 6 }}>{list.length} products</AppText>
    </View>
  );

  if (loading) {
    return (
      <Screen>
        <LinearGradient colors={gradients.hero} style={[styles.hero, { paddingTop: insets.top + 16, height: 300 }]} />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', padding: 10 }}>
          {[0, 1, 2, 3].map((i) => (
            <View key={i} style={{ width: '50%', padding: 6 }}>
              <Skeleton style={{ aspectRatio: 0.72 }} />
            </View>
          ))}
        </View>
      </Screen>
    );
  }

  return (
    <Screen>
      <FlatList
        ref={list$}
        data={list}
        keyExtractor={(p) => p.id}
        numColumns={2}
        ListHeaderComponent={header}
        columnWrapperStyle={{ paddingHorizontal: 10 }}
        contentContainerStyle={{ paddingBottom: 28 }}
        renderItem={({ item, index }) => <ProductCard product={item} index={index} />}
        ListEmptyComponent={<EmptyState icon="search" title="No products found" subtitle="Try a different search or category." />}
        initialNumToRender={8}
        windowSize={7}
        showsVerticalScrollIndicator={false}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { paddingHorizontal: 18, paddingBottom: 48, borderBottomLeftRadius: 32, borderBottomRightRadius: 32 },
  heroRow: { flexDirection: 'row', alignItems: 'center' },
  avatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.18)', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.4)', alignItems: 'center', justifyContent: 'center' },
  iconBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.14)', alignItems: 'center', justifyContent: 'center' },
  cartBadge: { position: 'absolute', top: -3, right: -3, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: '#F5B544', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  search: { flexDirection: 'row', alignItems: 'center', borderRadius: radius.md, paddingHorizontal: 16, height: 52, marginTop: 20, marginBottom: -74 },
  trust: { flexDirection: 'row', marginTop: 40, paddingHorizontal: 12 },
  banner: { width: BANNER_W, height: 138, borderRadius: radius.lg, padding: 18, flexDirection: 'row', alignItems: 'center', overflow: 'hidden' },
  bannerCta: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', backgroundColor: '#fff', borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 6, marginTop: 12 },
  bannerIcon: { width: 78, height: 78, borderRadius: 39, backgroundColor: 'rgba(255,255,255,0.16)', alignItems: 'center', justifyContent: 'center', marginLeft: 10 },
  dots: { flexDirection: 'row', justifyContent: 'center', marginTop: 10, gap: 5 },
  dotBar: { height: 6, borderRadius: 3, backgroundColor: '#0E6BE8' },
  catGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  catTile: { width: (width - 32 - 30) / 4, alignItems: 'center', paddingVertical: 12, paddingHorizontal: 4, borderRadius: radius.md, borderWidth: 1 },
  catIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  sortRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, marginTop: 24, marginBottom: 8 },
});
