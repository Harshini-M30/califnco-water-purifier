import { useMemo, useRef, useState } from 'react';
import { Animated, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useProducts } from '../../context/ProductsContext';
import { useTheme } from '../../context/ThemeContext';
import OfferCarousel from '../../components/OfferCarousel';
import ProductCard from '../../components/ProductCard';
import { TAB_BAR_HEIGHT, useTabBarSpace } from '../../components/TabBar';
import { AppText, Chip, EmptyState, FadeIn, FocusedStatusBar, PressScale, Screen, Skeleton } from '../../components/ui';
import { fonts, gradients, radius, shadow, space, tints } from '../../constants/theme';
import { formatINR } from '../../lib/format';
import { tabBarHidden, useScreenScroll } from '../../lib/scroll';

const CATEGORY_ICONS = {
  All: 'grid',
  'RO Purifiers': 'water',
  'UV & UF Purifiers': 'sunny',
  'Water Dispensers': 'cafe',
  Pumps: 'speedometer',
  'Filters & Cartridges': 'filter',
  'Spares & Accessories': 'construct',
};

const CATEGORY_TINTS = {
  All: tints.blue,
  'RO Purifiers': tints.blue,
  'UV & UF Purifiers': tints.amber,
  'Water Dispensers': tints.rose,
  Pumps: tints.violet,
  'Filters & Cartridges': tints.teal,
  'Spares & Accessories': tints.indigo,
};

const SORTS = [
  { key: 'popular', label: 'Popular' },
  { key: 'low', label: 'Price: low to high' },
  { key: 'high', label: 'Price: high to low' },
];

const TRUST = [
  ['shield-checkmark', 'Genuine', tints.green],
  ['flash', 'Fast delivery', tints.amber],
  ['construct', 'Free install', tints.violet],
  ['lock-closed', 'Secure pay', tints.blue],
];

// Header layout (below the status bar): action row, headline that scrolls away, search field.
const ROW = 64;
const HEADLINE = 104;
const SEARCH = 72;

export default function Home() {
  const insets = useSafeAreaInsets();
  const tabSpace = useTabBarSpace();
  const { colors, isDark, toggle } = useTheme();
  const { profile } = useAuth();
  const { count, subtotal } = useCart();
  const { products, categories, loading, error } = useProducts();
  const [category, setCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('popular');
  const list = useRef(null);
  const productsTop = useRef(0);
  const { scrollY, onScroll } = useScreenScroll();
  const isDealer = profile?.role === 'dealer';
  const priceKey = isDealer ? 'wholesalePrice' : 'price';
  const first = profile?.name?.split(' ')[0] || 'there';
  const headerHeight = insets.top + ROW + HEADLINE + SEARCH;

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    const l = products.filter(
      (p) => (category === 'All' || p.category === category) &&
        (!q || p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q)),
    );
    if (sort === 'low') l.sort((a, b) => a[priceKey] - b[priceKey]);
    if (sort === 'high') l.sort((a, b) => b[priceKey] - a[priceKey]);
    return l;
  }, [products, category, search, sort, priceKey]);

  const showCategory = (c) => {
    setCategory(c);
    list.current?.scrollToOffset({ offset: Math.max(0, productsTop.current), animated: true });
  };

  const offers = isDealer
    ? [
        { colors: gradients.dealer, icon: 'pricetags', title: 'Wholesale prices unlocked', text: `Dealer rates on all ${products.length} products`, cta: 'Shop wholesale', onPress: () => showCategory('All') },
        { colors: gradients.offer1, icon: 'cube', title: 'Free delivery on bulk', text: 'Every dealer order ships free', cta: 'View filters', onPress: () => showCategory('Filters & Cartridges') },
      ]
    : [
        { colors: gradients.offer1, icon: 'water', title: 'Flat 23% off RO purifiers', text: 'Free installation and 1 year warranty', cta: 'Shop RO', onPress: () => showCategory('RO Purifiers') },
        { colors: gradients.offer2, icon: 'construct', title: 'Service at your doorstep', text: 'Repairs, filter changes and AMC visits', cta: 'Book a visit', onPress: () => router.navigate('/shop/service') },
        { colors: gradients.offer3, icon: 'gift', title: 'Share ₹100 with friends', text: 'They save on their first order', cta: 'Invite friends', onPress: () => router.navigate('/shop/profile') },
      ];

  const at = (outputRange, inputRange = [0, HEADLINE]) => scrollY.interpolate({ inputRange, outputRange, extrapolate: 'clamp' });

  const action = (icon, label, onPress, badge) => (
    <PressScale to={0.9} hitSlop={4} onPress={onPress} accessibilityLabel={label} style={styles.action}>
      <Ionicons name={icon} size={20} color="#fff" />
      {badge > 0 && (
        <View style={styles.badge}><AppText style={styles.badgeText}>{badge > 99 ? '99+' : badge}</AppText></View>
      )}
    </PressScale>
  );

  // Slides up behind the headline on scroll; the action row stays pinned and the search field docks under it.
  const header = (
    <Animated.View style={[styles.header, { height: headerHeight, transform: [{ translateY: at([0, -HEADLINE]) }] }, shadow('#0B2545', 3)]}>
      <LinearGradient colors={isDealer ? gradients.dealer : gradients.hero} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[StyleSheet.absoluteFill, styles.headerBg]}>
        <Animated.View style={[styles.circle, { transform: [{ scale: at([1, 1.5]) }] }]} />
      </LinearGradient>

      <Animated.View style={[styles.headline, { top: insets.top + ROW, opacity: at([1, 0], [0, HEADLINE * 0.55]), transform: [{ translateY: at([0, 30]) }] }]}>
        <AppText variant="h1" style={{ color: '#fff' }}>{isDealer ? 'Wholesale catalogue' : 'Pure water, pure life.'}</AppText>
        <AppText numberOfLines={2} style={{ color: 'rgba(255,255,255,0.82)', marginTop: 4 }}>
          {isDealer ? 'Bulk prices on purifiers, filters and spares.' : 'Purifiers and spares, delivered and installed.'}
        </AppText>
      </Animated.View>

      <Animated.View style={[styles.row, { top: insets.top, transform: [{ translateY: at([0, HEADLINE]) }] }]}>
        <Pressable onPress={() => router.navigate('/shop/profile')} accessibilityRole="button" accessibilityLabel="Open profile" style={styles.avatar}>
          <AppText style={{ color: '#fff', fontWeight: '800', fontSize: 17 }}>{first[0]?.toUpperCase()}</AppText>
        </Pressable>
        <View style={{ flex: 1, marginHorizontal: 12 }}>
          <AppText variant="small" style={{ color: 'rgba(255,255,255,0.75)' }}>{isDealer ? 'Dealer account' : 'Welcome back'}</AppText>
          <AppText variant="h3" numberOfLines={1} style={{ color: '#fff' }}>{isDealer ? profile?.businessName || first : `Hi, ${first}`}</AppText>
        </View>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {action(isDark ? 'sunny-outline' : 'moon-outline', 'Switch light or dark theme', toggle)}
          {action('notifications-outline', 'Notifications', () => router.push('/notifications'))}
          {action('bag-handle-outline', 'Cart', () => router.navigate('/shop/cart'), count)}
        </View>
      </Animated.View>

      <View style={[styles.search, { backgroundColor: colors.surface }]}>
        <Ionicons name="search" size={19} color={colors.textMuted} />
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Search purifiers, filters, pumps…"
          placeholderTextColor={colors.textMuted}
          accessibilityLabel="Search products"
          returnKeyType="search"
          style={{ flex: 1, minWidth: 0, marginLeft: 10, color: colors.text, fontSize: 15, fontFamily: fonts.medium, paddingVertical: 0, height: 50 }}
        />
        {!!search && (
          <Pressable hitSlop={12} onPress={() => setSearch('')} accessibilityRole="button" accessibilityLabel="Clear search">
            <Ionicons name="close-circle" size={20} color={colors.textMuted} />
          </Pressable>
        )}
      </View>
    </Animated.View>
  );

  const listHeader = (
    <View style={{ marginBottom: 6 }}>
      {!search && (
        <>
          <FadeIn style={styles.trust}>
            {TRUST.map(([icon, label, tint]) => (
              <View key={label} style={{ alignItems: 'center', flex: 1 }}>
                <View style={[styles.trustIcon, { backgroundColor: tint + (isDark ? '3D' : '1A') }]}><Ionicons name={icon} size={19} color={isDark ? '#fff' : tint} /></View>
                <AppText variant="small" muted numberOfLines={1} style={{ fontSize: 11.5, marginTop: 4, fontWeight: '600' }}>{label}</AppText>
              </View>
            ))}
          </FadeIn>
          <FadeIn delay={80}><OfferCarousel offers={offers} /></FadeIn>
        </>
      )}

      <FadeIn delay={140} from="right" style={{ marginTop: search ? 20 : space.section }}>
        <AppText variant="h3" style={{ paddingHorizontal: space.gutter, marginBottom: 14 }}>Shop by category</AppText>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: space.gutter, gap: 10 }}>
          {['All', ...categories].map((c) => {
            const on = category === c;
            const tint = CATEGORY_TINTS[c] || tints.blue;
            return (
              <PressScale key={c} haptic to={0.93} onPress={() => setCategory(c)} accessibilityState={{ selected: on }} style={styles.cat}>
                <View style={[styles.catIcon, { backgroundColor: on ? tint : tint + (isDark ? '3D' : '1A'), borderColor: on ? tint : 'transparent' }]}>
                  <Ionicons name={CATEGORY_ICONS[c] || 'grid'} size={25} color={on || isDark ? '#fff' : tint} />
                </View>
                <AppText variant="small" numberOfLines={2} style={{ marginTop: 8, textAlign: 'center', fontSize: 12, lineHeight: 16, fontWeight: on ? '700' : '500', color: colors.text }}>
                  {c === 'All' ? 'All products' : c}
                </AppText>
              </PressScale>
            );
          })}
        </ScrollView>
      </FadeIn>

      <View onLayout={(e) => { productsTop.current = e.nativeEvent.layout.y - ROW; }} style={styles.listTitle}>
        <AppText variant="h2" numberOfLines={1} style={{ flex: 1 }}>{category === 'All' ? (isDealer ? 'Wholesale products' : 'All products') : category}</AppText>
        <AppText variant="small" muted>{shown.length} items</AppText>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingLeft: space.gutter, paddingRight: 8, marginBottom: 6 }}>
        {SORTS.map((s) => <Chip key={s.key} label={s.label} active={sort === s.key} onPress={() => setSort(s.key)} />)}
      </ScrollView>
    </View>
  );

  return (
    <Screen>
      <FocusedStatusBar style="light" />
      {loading ? (
        <View style={{ paddingTop: headerHeight + 20, paddingHorizontal: space.gutter }}>
          <Skeleton style={{ height: 156, borderRadius: radius.xl, marginBottom: space.section }} />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.gap }}>
            {[0, 1, 2, 3].map((i) => <Skeleton key={i} style={{ flexBasis: '47%', flexGrow: 1, height: 250, borderRadius: radius.lg }} />)}
          </View>
        </View>
      ) : (
        <Animated.FlatList
          ref={list}
          data={shown}
          keyExtractor={(p) => `${category}-${sort}-${p.id}`}
          numColumns={2}
          onScroll={onScroll}
          scrollEventThrottle={16}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          ListHeaderComponent={listHeader}
          columnWrapperStyle={{ paddingHorizontal: space.gutter, gap: space.gap, marginTop: space.gap }}
          contentContainerStyle={{ paddingTop: headerHeight, paddingBottom: tabSpace + (count ? 92 : 24) }}
          renderItem={({ item, index }) => <ProductCard product={item} index={index} />}
          ListEmptyComponent={
            error ? (
              <EmptyState icon="cloud-offline-outline" title="Could not load products" subtitle="Check your internet connection. The list reloads by itself." />
            ) : (
              <EmptyState icon="search" title="No products found" subtitle="Try a different search or category." />
            )
          }
          initialNumToRender={6}
          windowSize={7}
          showsVerticalScrollIndicator={false}
        />
      )}
      {header}

      {count > 0 && (
        <Animated.View style={[styles.cartBar, { bottom: tabSpace + 12, transform: [{ translateY: tabBarHidden.interpolate({ inputRange: [0, 1], outputRange: [0, TAB_BAR_HEIGHT] }) }] }]}>
          <FadeIn>
            <PressScale haptic onPress={() => router.navigate('/shop/cart')} accessibilityLabel="View cart" style={[styles.cartBtn, shadow('#0B2545', 4)]}>
              <View style={styles.cartIcon}><Ionicons name="cart" size={18} color="#0B2545" /></View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <AppText variant="small" style={{ color: 'rgba(255,255,255,0.75)' }}>{count} {count === 1 ? 'item' : 'items'}</AppText>
                <AppText variant="label" style={{ color: '#fff', fontWeight: '800', fontSize: 15 }}>{formatINR(subtotal)}</AppText>
              </View>
              <AppText variant="label" style={{ color: '#fff', marginRight: 6 }}>View cart</AppText>
              <Ionicons name="arrow-forward" size={18} color="#fff" />
            </PressScale>
          </FadeIn>
        </Animated.View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 10, borderBottomLeftRadius: 28, borderBottomRightRadius: 28, backgroundColor: '#0B2545' },
  headerBg: { borderBottomLeftRadius: 28, borderBottomRightRadius: 28, overflow: 'hidden' },
  circle: { position: 'absolute', right: -70, top: -50, width: 240, height: 240, borderRadius: 120, backgroundColor: 'rgba(255,255,255,0.06)' },
  row: { position: 'absolute', left: space.gutter, right: space.gutter, height: ROW, flexDirection: 'row', alignItems: 'center' },
  headline: { position: 'absolute', left: space.gutter, right: space.gutter, height: HEADLINE, justifyContent: 'center' },
  avatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.18)', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.4)', alignItems: 'center', justifyContent: 'center' },
  action: { width: 42, height: 42, borderRadius: 21, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' },
  badge: { position: 'absolute', top: -3, right: -3, minWidth: 19, height: 19, borderRadius: 10, backgroundColor: '#F5B544', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  badgeText: { color: '#0B1B33', fontSize: 10, lineHeight: 13, fontWeight: '800' },
  search: { position: 'absolute', left: space.gutter, right: space.gutter, bottom: 18, height: 50, borderRadius: radius.md, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center' },
  trust: { flexDirection: 'row', paddingHorizontal: 8, paddingVertical: 20 },
  trustIcon: { width: 40, height: 40, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  cat: { width: 82, alignItems: 'center' },
  catIcon: { width: 62, height: 62, borderRadius: 22, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  listTitle: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.gutter, marginTop: space.section, marginBottom: 12 },
  cartBar: { position: 'absolute', left: space.gutter, right: space.gutter, zIndex: 5 },
  cartBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#0B2545', borderRadius: radius.lg, paddingHorizontal: 14, height: 62 },
  cartIcon: { width: 38, height: 38, borderRadius: 12, backgroundColor: '#F5B544', alignItems: 'center', justifyContent: 'center' },
});
