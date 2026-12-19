import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useTheme } from '../context/ThemeContext';
import MapPicker, { reverseGeocode, searchPlaces } from '../components/MapPicker';
import RazorpayCheckout from '../components/RazorpayCheckout';
import { useToast } from '../components/Toast';
import { AppText, Button, Card, Divider, EmptyState, FadeIn, Input, KeyboardView, Loader, PressScale, Row, Screen } from '../components/ui';
import { api } from '../lib/api';
import { formatINR } from '../lib/format';
import { fonts, radius, shadow, space } from '../constants/theme';

const REFERRAL_DISCOUNT = 100;

function Step({ n, title, children, delay }) {
  const { colors } = useTheme();
  return (
    <FadeIn delay={delay} style={{ marginBottom: space.section }}>
      <Row style={{ marginBottom: 14 }}>
        <View style={[styles.step, { backgroundColor: colors.primary }]}><AppText style={{ color: '#fff', fontWeight: '800', fontSize: 13, lineHeight: 17 }}>{n}</AppText></View>
        <AppText variant="h3">{title}</AppText>
      </Row>
      {children}
    </FadeIn>
  );
}

/** The form prefills from the profile, so it only mounts once that has loaded. */
export default function Checkout() {
  const { profile } = useAuth();
  return profile ? <CheckoutForm /> : <Loader />;
}

function CheckoutForm() {
  const { colors } = useTheme();
  const { profile } = useAuth();
  const { lines, subtotal, deliveryFee, count, clear } = useCart();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const scroll = useRef(null);
  const [errors, setErrors] = useState({});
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
  const [checking, setChecking] = useState(false);
  const asking = useRef(false); // the page can report several errors in a row; check only once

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
      const found = await searchPlaces(query);
      setResults(found);
      if (!found.length) toast({ text: 'No places found. Try a nearby landmark.', error: true });
    } catch {
      setResults([]);
      toast({ text: 'Search is unavailable. Move the pin on the map instead.', error: true });
    }
  };

  const placeOrder = async () => {
    const found = {
      area: (!pin || !area) && 'Pick your delivery location on the map',
      house: !house.trim() && 'Enter your house or flat number and street',
      phone: !/^[6-9]\d{9}$/.test(phone) && 'Enter a valid 10-digit mobile number',
    };
    setErrors(found);
    const problem = found.area || found.house || found.phone;
    if (problem) {
      scroll.current?.scrollTo({ y: found.area ? 0 : 420, animated: true });
      return toast({ text: problem, error: true });
    }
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

  const closePayment = () => {
    asking.current = false;
    setCheckout(null);
    setChecking(false);
    setPaying(false);
  };

  const onConfirmed = (orderId) => {
    clear();
    router.replace({ pathname: '/order-success', params: { id: orderId } });
    closePayment();
  };

  /** Asks our server (which asks Razorpay) whether the order was paid. Used when the payment page gave no answer. */
  const confirmWithServer = async (tries) => {
    if (asking.current) return;
    asking.current = true;
    const { orderId } = checkout;
    setChecking(true);
    let reached = false;
    for (let i = 0; i < tries; i++) {
      if (i) await new Promise((done) => setTimeout(done, 2500));
      try {
        const { paid } = await api.checkPayment(orderId);
        reached = true;
        if (paid) return onConfirmed(orderId);
      } catch {
        // Offline for a moment: the next try may get through.
      }
    }
    closePayment();
    if (reached && tries === 1) return toast({ text: 'Payment cancelled. Your cart is saved.' });
    Alert.alert(
      reached ? 'Payment not completed' : 'We could not check your payment',
      `If money was taken, do not pay again. Open order ${orderId} in My orders and it updates by itself.`,
    );
  };

  const onPaid = async (r) => {
    setChecking(true);
    try {
      await api.verifyPayment({
        orderId: checkout.orderId,
        razorpay_order_id: r.razorpay_order_id,
        razorpay_payment_id: r.razorpay_payment_id,
        razorpay_signature: r.razorpay_signature,
      });
      onConfirmed(checkout.orderId);
    } catch {
      confirmWithServer(6);
    }
  };

  const onPayFailed = (err) => {
    api.paymentFailed({ orderId: checkout?.orderId, reason: err?.description }).catch(() => {});
  };

  if (!lines.length && !paying) {
    return <Screen><EmptyState title="Nothing to check out" icon="cart-outline" action={<Button title="Start shopping" onPress={() => router.replace('/shop')} />} /></Screen>;
  }

  return (
    <Screen>
      <KeyboardView>
        <ScrollView ref={scroll} contentContainerStyle={{ padding: space.gutter, paddingBottom: insets.bottom + 120 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <Step n={1} title="Delivery location">
          <View style={[styles.searchRow, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Ionicons name="search" size={18} color={colors.textMuted} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              onSubmitEditing={onSearch}
              returnKeyType="search"
              placeholder="Search area, street or landmark"
              placeholderTextColor={colors.textMuted}
              style={{ flex: 1, minWidth: 0, color: colors.text, fontSize: 15, height: 50, paddingVertical: 0, marginLeft: 10, fontFamily: fonts.medium }}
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
            <PressScale haptic to={0.9} onPress={useMyLocation} accessibilityLabel="Use my current location" style={[styles.locBtn, { backgroundColor: colors.surface }]}>
              {locating ? <ActivityIndicator size="small" color={colors.primary} /> : <Ionicons name="locate" size={20} color={colors.primary} />}
              <AppText variant="label" style={{ marginLeft: 8, color: colors.primary, fontSize: 13 }}>Use my location</AppText>
            </PressScale>
          </View>
          <AppText variant="small" muted style={{ marginTop: 10 }}>Drag the pin or tap the map to set the exact spot.</AppText>

          {!!area && (
            <Card style={{ marginTop: 12 }}>
              <Row>
                <Ionicons name="location" size={18} color={colors.primary} />
                <AppText variant="small" style={{ flex: 1, marginLeft: 8 }}>{area}</AppText>
              </Row>
            </Card>
          )}

          </Step>

          <Step n={2} title="Address details" delay={80}>
            <Input error={errors.house} label="House or flat no., street" icon="home-outline" value={house} onChangeText={setHouse} placeholder="12, 2nd Main Road" />
            <Input label="Landmark (optional)" icon="flag-outline" value={landmark} onChangeText={setLandmark} placeholder="Near metro station" />
            <Input error={errors.phone} label="Contact number" icon="call-outline" value={phone} onChangeText={setPhone} keyboardType="phone-pad" maxLength={10} style={{ marginBottom: 0 }} />
          </Step>

          <Step n={3} title="Order summary" delay={160}>
          <Card>
            {lines.map((l) => (
              <Row key={l.product.id} style={{ justifyContent: 'space-between', marginBottom: 8 }}>
                <AppText variant="small" numberOfLines={1} style={{ flex: 1, marginRight: 10 }}>
                  {l.qty} x {l.product.name}
                </AppText>
                <AppText variant="small">{formatINR(l.total)}</AppText>
              </Row>
            ))}
            <Divider />
            <Row style={styles.line}><AppText muted>Subtotal ({count} {count === 1 ? 'item' : 'items'})</AppText><AppText>{formatINR(subtotal)}</AppText></Row>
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
          <Row style={{ marginTop: 14, justifyContent: 'center' }}>
            <Ionicons name="shield-checkmark" size={16} color={colors.success} />
            <AppText variant="small" muted style={{ marginLeft: 6 }}>Secured by Razorpay (test mode)</AppText>
          </Row>
          </Step>
        </ScrollView>
      </KeyboardView>

      <View style={[styles.bar, { backgroundColor: colors.surface, borderTopColor: colors.border, paddingBottom: insets.bottom + 12 }, shadow(colors.shadow, 4)]}>
        <View style={{ marginRight: 20 }}>
          <AppText variant="small" muted>To pay</AppText>
          <AppText variant="h2">{formatINR(total)}</AppText>
        </View>
        <Button style={{ flex: 1 }} title="Pay securely" icon="lock-closed" onPress={placeOrder} loading={paying} />
      </View>

      <RazorpayCheckout
        visible={!!checkout}
        options={checkout}
        onSuccess={onPaid}
        onFailed={onPayFailed}
        checking={checking}
        onDismiss={() => confirmWithServer(1)}
        onInterrupted={() => confirmWithServer(6)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  step: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', marginRight: 10 },
  searchRow: { flexDirection: 'row', alignItems: 'center', borderWidth: 1.5, borderRadius: radius.md, paddingHorizontal: 14 },
  result: { flexDirection: 'row', alignItems: 'center', padding: 12, borderWidth: 1, borderRadius: radius.sm, marginTop: 8 },
  mapWrap: { height: 300, borderRadius: radius.lg, overflow: 'hidden', borderWidth: 1, marginTop: 12 },
  locBtn: { position: 'absolute', right: 12, top: 12, height: 44, paddingHorizontal: 14, borderRadius: 22, flexDirection: 'row', alignItems: 'center', ...shadow('#0B2545', 2) },
  line: { justifyContent: 'space-between', marginBottom: 6 },
  bar: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.gutter, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth, borderTopLeftRadius: 24, borderTopRightRadius: 24 },
});
