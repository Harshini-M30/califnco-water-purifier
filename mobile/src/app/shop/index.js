import { useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../../context/AuthContext';
import { useProducts } from '../../context/ProductsContext';
import { useTheme } from '../../context/ThemeContext';
import ProductCard from '../../components/ProductCard';
import { AppText, Chip, EmptyState, Loader, Screen } from '../../components/ui';
import { radius } from '../../constants/theme';

const SORTS = [
  { key: 'popular', label: 'Popular' },
  { key: 'low', label: 'Price ↑' },
  { key: 'high', label: 'Price ↓' },
];

export default function Home() {
  const insets = useSafeAreaInsets();
  const { colors, isDark, toggle } = useTheme();
  const { profile } = useAuth();
  const { products, categories, loading } = useProducts();
  const [category, setCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('popular');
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

  if (loading) return <Loader />;

  const header = (
    <View>
      <LinearGradient
        colors={isDealer ? ['#00897B', '#00B3A4'] : ['#0B6BCB', '#2A8BE8']}
        style={[styles.hero, { paddingTop: insets.top + 14 }]}
      >
        <View style={styles.heroRow}>
          <View style={{ flex: 1 }}>
            <AppText style={{ color: 'rgba(255,255,255,0.85)' }}>Hello, {profile?.name?.split(' ')[0] || 'there'} 👋</AppText>
            <AppText variant="h2" style={{ color: '#fff' }}>
              {isDealer ? `${profile?.businessName || 'Dealer'} · Wholesale` : 'Pure water, pure life'}
            </AppText>
          </View>
          <Pressable onPress={toggle} style={styles.iconBtn} hitSlop={8}>
            <Ionicons name={isDark ? 'sunny' : 'moon'} size={20} color="#fff" />
          </Pressable>
          <Pressable onPress={() => router.push('/notifications')} style={[styles.iconBtn, { marginLeft: 8 }]} hitSlop={8}>
            <Ionicons name="notifications" size={20} color="#fff" />
          </Pressable>
        </View>
        <View style={[styles.search, { backgroundColor: colors.surface }]}>
          <Ionicons name="search" size={18} color={colors.textMuted} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search purifiers, filters, pumps…"
            placeholderTextColor={colors.textMuted}
            style={{ flex: 1, marginLeft: 8, color: colors.text, fontSize: 15 }}
          />
          {!!search && <Ionicons name="close-circle" size={18} color={colors.textMuted} onPress={() => setSearch('')} />}
        </View>
      </LinearGradient>

      {isDealer && (
        <View style={[styles.banner, { backgroundColor: colors.surfaceAlt, borderColor: colors.border }]}>
          <Ionicons name="pricetags" size={18} color={colors.accent} />
          <AppText variant="small" style={{ marginLeft: 8, flex: 1 }}>
            You are seeing <AppText variant="label">wholesale prices</AppText>. Free delivery on all bulk orders.
          </AppText>
        </View>
      )}

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 12, paddingVertical: 12 }}>
        {['All', ...categories].map((c) => (
          <Chip key={c} label={c} active={category === c} onPress={() => setCategory(c)} />
        ))}
      </ScrollView>
      <View style={styles.sortRow}>
        <AppText variant="label" muted>{list.length} products</AppText>
        <View style={{ flexDirection: 'row' }}>
          {SORTS.map((s) => (
            <AppText
              key={s.key}
              variant="label"
              onPress={() => setSort(s.key)}
              style={{ marginLeft: 14, color: sort === s.key ? colors.primary : colors.textMuted }}
            >
              {s.label}
            </AppText>
          ))}
        </View>
      </View>
    </View>
  );

  return (
    <Screen>
      <FlatList
        data={list}
        keyExtractor={(p) => p.id}
        numColumns={2}
        ListHeaderComponent={header}
        contentContainerStyle={{ paddingHorizontal: 6, paddingBottom: 24 }}
        renderItem={({ item, index }) => <ProductCard product={item} index={index} />}
        ListEmptyComponent={<EmptyState icon="search" title="No products found" subtitle="Try a different search or category." />}
        initialNumToRender={8}
        windowSize={7}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { paddingHorizontal: 18, paddingBottom: 20, borderBottomLeftRadius: 24, borderBottomRightRadius: 24, marginHorizontal: -6 },
  heroRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  iconBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  search: { flexDirection: 'row', alignItems: 'center', borderRadius: radius.md, paddingHorizontal: 14, height: 48 },
  banner: { flexDirection: 'row', alignItems: 'center', margin: 12, marginBottom: 0, padding: 12, borderRadius: radius.md, borderWidth: 1 },
  sortRow: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 12, paddingBottom: 6 },
});
