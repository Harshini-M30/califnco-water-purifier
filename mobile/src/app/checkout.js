import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useTheme } from '../context/ThemeContext';
import MapPicker, { reverseGeocode, searchPlaces } from '../components/MapPicker';
import RazorpayCheckout from '../components/RazorpayCheckout';
import { AppText, Button, Card, Divider, EmptyState, Input, Row, Screen } from '../components/ui';
import { api } from '../lib/api';
import { formatINR } from '../lib/format';
import { radius } from '../constants/theme';

const REFERRAL_DISCOUNT = 100;

export default function Checkout() {
  const { colors } = useTheme();
  const { profile } = useAuth();
  const { lines, subtotal, deliveryFee, count, clear } = useCart();
  const map = useRef(null);
  const geoTimer = useRef(null);

  const saved = profile?.address;
  const [pin, setPin] = useState(saved ? { lat: saved.lat, lng: saved.lng } : null);
  const [area, setArea] = useState(saved?.area || '');
  const [geo, setGeo] = useState({ city: saved?.city || '', state: saved?.state || '', pincode: saved?.pincode || '' });
  const [house, setHouse] = useState(saved?.house || '');
  const [landmark, setLandmark] = useState(saved?.landmark || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [locating, setLocating] = useState(false);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [paying, setPaying] = useState(false);
  const [checkout, setCheckout] = useState(null);

  const isDealer = profile?.role === 'dealer';
  const discount = !isDealer && profile?.referredBy && !profile?.referralUsed ? REFERRAL_DISCOUNT : 0;
  const total = Math.max(0, subtotal + deliveryFee - discount);

  // Debounced reverse geocoding when the pin moves.
  const onPinChange = (p) => {
    setPin(p);
    clearTimeout(geoTimer.current);
    geoTimer.current = setTimeout(async () => {
      try {
        const r = await reverseGeocode(p.lat, p.lng);
        setArea(r.display);
        setGeo({ city: r.city, state: r.state, pincode: r.pincode });
      } catch {}
    }, 600);
  };
  useEffect(() => () => clearTimeout(geoTimer.current), []);

  const useMyLocation = async () => {
    setLocating(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') return Alert.alert('Location', 'Permission denied. Move the pin manually instead.');
      const { coords } = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      map.current?.moveTo(coords.latitude, coords.longitude);
    } catch {
      Alert.alert('Location', 'Could not get your location.');
    } finally {
      setLocating(false);
    }
  };

  const onSearch = async () => {
    if (query.trim().length < 3) return;
    try {
      setResults(await searchPlaces(query));
    } catch {
      setResults([]);
    }
  };

  const placeOrder = async () => {
    if (!pin || !area) return Alert.alert('Delivery address', 'Pick your delivery location on the map.');
    if (!house.trim()) return Alert.alert('Delivery address', 'Enter your house / flat number and street.');
    if (!/^[6-9]\d{9}$/.test(phone)) return Alert.alert('Phone', 'Enter a valid 10-digit mobile number.');
    setPaying(true);
    try {
      const address = { house: house.trim(), landmark: landmark.trim(), area, ...geo, lat: pin.lat, lng: pin.lng };
      const res = await api.createOrder({
        items: lines.map((l) => ({ productId: l.product.id, qty: l.qty })),
        address,
        phone,
      });
      setCheckout({
        ...res,
        description: `Order ${res.orderNumber}`,
        prefill: { name: profile.name, email: profile.email, contact: phone },
      });
    } catch (e) {
      Alert.alert('Could not place order', e.message);
      setPaying(false);
    }
  };

  const onPaid = async (r) => {
    const orderId = checkout.orderId;
    setCheckout(null);
    try {
      await api.verifyPayment({
        orderId,
        razorpay_order_id: r.razorpay_order_id,
        razorpay_payment_id: r.razorpay_payment_id,
        razorpay_signature: r.razorpay_signature,
      });
      clear();
      router.replace({ pathname: '/order-success', params: { id: orderId } });
    } catch (e) {
      Alert.alert('Payment verification failed', e.message);
    } finally {
      setPaying(false);
    }
  };

  const onPayFailed = (err) => {
    api.paymentFailed({ orderId: checkout?.orderId, reason: err?.description }).catch(() => {});
  };

  if (!lines.length && !paying) return <EmptyState title="Nothing to checkout" icon="cart-outline" />;

  return (
    <Screen>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={{ padding: 14, paddingBottom: 140 }} keyboardShouldPersistTaps="handled">
          <AppText variant="h3" style={{ marginBottom: 8 }}>Delivery location</AppText>
          <View style={[styles.searchRow, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Ionicons name="search" size={18} color={colors.textMuted} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              onSubmitEditing={onSearch}
              returnKeyType="search"
              placeholder="Search area, street or landmark"
              placeholderTextColor={colors.textMuted}
              style={{ flex: 1, color: colors.text, fontSize: 15, paddingVertical: 12, marginLeft: 8 }}
            />
          </View>
          {results.map((r) => (
            <Pressable
              key={r.name}
              onPress={() => {
                map.current?.moveTo(r.lat, r.lng);
                setResults([]);
                setQuery('');
              }}
              style={[styles.result, { borderColor: colors.border, backgroundColor: colors.surface }]}
            >
              <Ionicons name="location-outline" size={16} color={colors.primary} />
              <AppText variant="small" numberOfLines={2} style={{ flex: 1, marginLeft: 8 }}>{r.name}</AppText>
            </Pressable>
          ))}

          <View style={[styles.mapWrap, { borderColor: colors.border }]}>
            <MapPicker ref={map} initial={pin} onChange={onPinChange} style={{ flex: 1 }} />
            <Pressable onPress={useMyLocation} style={[styles.locBtn, { backgroundColor: colors.surface }]}>
              {locating ? <ActivityIndicator size="small" color={colors.primary} /> : <Ionicons name="locate" size={20} color={colors.primary} />}
            </Pressable>
          </View>
          <AppText variant="small" muted style={{ marginTop: 6 }}>Drag the pin or tap on the map to set the exact spot.</AppText>

          {!!area && (
            <Card style={{ marginTop: 10, padding: 12 }}>
              <Row>
                <Ionicons name="location" size={18} color={colors.primary} />
                <AppText variant="small" style={{ flex: 1, marginLeft: 8 }}>{area}</AppText>
              </Row>
            </Card>
          )}

          <View style={{ marginTop: 14 }}>
            <Input label="House / Flat no., Street" icon="home-outline" value={house} onChangeText={setHouse} placeholder="12, 2nd Main Road" />
            <Input label="Landmark (optional)" icon="flag-outline" value={landmark} onChangeText={setLandmark} placeholder="Near metro station" />
            <Input label="Contact number" icon="call-outline" value={phone} onChangeText={setPhone} keyboardType="phone-pad" maxLength={10} />
          </View>

          <AppText variant="h3" style={{ marginTop: 6, marginBottom: 8 }}>Order summary</AppText>
          <Card>
            {lines.map((l) => (
              <Row key={l.product.id} style={{ justifyContent: 'space-between', marginBottom: 6 }}>
                <AppText variant="small" numberOfLines={1} style={{ flex: 1, marginRight: 10 }}>
                  {l.qty} × {l.product.name}
                </AppText>
                <AppText variant="small">{formatINR(l.total)}</AppText>
              </Row>
            ))}
            <Divider />
            <Row style={styles.line}><AppText muted>Subtotal ({count} items)</AppText><AppText>{formatINR(subtotal)}</AppText></Row>
            <Row style={styles.line}><AppText muted>Delivery</AppText><AppText>{deliveryFee ? formatINR(deliveryFee) : 'FREE'}</AppText></Row>
            {!!discount && (
              <Row style={styles.line}>
                <AppText style={{ color: colors.success }}>Referral discount</AppText>
                <AppText style={{ color: colors.success }}>−{formatINR(discount)}</AppText>
              </Row>
            )}
            <Divider />
            <Row style={styles.line}><AppText variant="h3">To pay</AppText><AppText variant="h2" style={{ color: colors.primary }}>{formatINR(total)}</AppText></Row>
          </Card>
          <Row style={{ marginTop: 12 }}>
            <Ionicons name="shield-checkmark" size={16} color={colors.success} />
            <AppText variant="small" muted style={{ marginLeft: 6 }}>Secured by Razorpay · Test mode</AppText>
          </Row>
        </ScrollView>
      </KeyboardAvoidingView>

      <View style={[styles.bar, { backgroundColor: colors.surface, borderTopColor: colors.border }]}>
        <Button title={`Pay ${formatINR(total)}`} icon="lock-closed" onPress={placeOrder} loading={paying} />
      </View>

      <RazorpayCheckout
        visible={!!checkout}
        options={checkout}
        onSuccess={onPaid}
        onFailed={onPayFailed}
        onDismiss={() => {
          setCheckout(null);
          setPaying(false);
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  searchRow: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: radius.md, paddingLeft: 12 },
  result: { flexDirection: 'row', alignItems: 'center', padding: 10, borderWidth: 1, borderRadius: radius.sm, marginTop: 6 },
  mapWrap: { height: 280, borderRadius: radius.lg, overflow: 'hidden', borderWidth: 1, marginTop: 10 },
  locBtn: { position: 'absolute', right: 12, bottom: 12, width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', elevation: 4, shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 4, shadowOffset: { width: 0, height: 2 } },
  line: { justifyContent: 'space-between', marginBottom: 4 },
  bar: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: 16, borderTopWidth: 1 },
});
