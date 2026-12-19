// Razorpay Standard Checkout rendered inside a WebView (works in Expo Go and in the APK, no native SDK).
// The payment result is posted back to React Native and then verified on the server.
import { useEffect, useRef, useState } from 'react';
import { Linking, Modal, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import { useTheme } from '../context/ThemeContext';
import { Button, EmptyState, Loader } from './ui';

const buildHtml = (o) => `<!DOCTYPE html><html><head>
<meta name="viewport" content="width=device-width, initial-scale=1">
<script src="https://checkout.razorpay.com/v1/checkout.js"></script></head>
<body>
<script>
  function send(d){ window.ReactNativeWebView.postMessage(JSON.stringify(d)); }
  if (!window.Razorpay) { send({ type: 'unavailable' }); throw new Error('checkout.js did not load'); }
  var rzp = new Razorpay({
    key: ${JSON.stringify(o.keyId)},
    amount: ${Number(o.amount)},
    currency: 'INR',
    name: 'Califnco Water Purifiers',
    description: ${JSON.stringify(o.description)},
    order_id: ${JSON.stringify(o.razorpayOrderId)},
    prefill: ${JSON.stringify(o.prefill || {})},
    notes: { orderId: ${JSON.stringify(o.orderId)} },
    theme: { color: '#0E6BE8' },
    handler: function (r) { send({ type: 'success', ...r }); },
    modal: { ondismiss: function () { send({ type: 'dismiss' }); }, confirm_close: true }
  });
  rzp.on('payment.failed', function (r) { send({ type: 'failed', error: r.error }); });
  rzp.open();
  send({ type: 'ready' });
</script></body></html>`;

export default function RazorpayCheckout({ visible, options, checking, onSuccess, onDismiss, onFailed, onInterrupted }) {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const [state, setState] = useState('loading'); // loading | ready | unavailable
  const opened = useRef(false); // once the form was shown, the customer may already have paid
  useEffect(() => {
    opened.current = false;
    setState('loading');
  }, [options]);
  if (!options) return null;
  return (
    <Modal visible={visible} animationType="slide" statusBarTranslucent navigationBarTranslucent onRequestClose={() => !checking && onDismiss()}>
      <View style={{ flex: 1, backgroundColor: colors.background, paddingTop: insets.top, paddingBottom: insets.bottom }}>
        {!checking && <WebView
          originWhitelist={['*']}
          source={{ html: buildHtml(options), baseUrl: 'https://checkout.razorpay.com' }}
          javaScriptEnabled
          domStorageEnabled
          setSupportMultipleWindows={false}
          onShouldStartLoadWithRequest={(req) => {
            // UPI and bank apps use their own link types; hand those to Android.
            if (!/^(https?|about|data|blob|javascript):/i.test(req.url)) {
              Linking.openURL(req.url).catch(() => {});
              return false;
            }
            return true;
          }}
          onError={() => (opened.current ? onInterrupted() : setState('unavailable'))}
          onMessage={(e) => {
            const msg = JSON.parse(e.nativeEvent.data);
            if (msg.type === 'success') onSuccess(msg);
            else if (msg.type === 'failed') onFailed?.(msg.error);
            else if (msg.type === 'dismiss') onDismiss();
            else {
              opened.current = msg.type === 'ready';
              setState(msg.type);
            }
          }}
        />}
        {(checking || state !== 'ready') && (
          <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.background }]}>
            {checking ? (
              <Loader label="Checking your payment…" />
            ) : state === 'loading' ? (
              <Loader label="Opening secure payment…" />
            ) : (
              <EmptyState icon="cloud-offline-outline" title="Payment page did not load" subtitle="You have not been charged. Check your internet and try again." action={<Button title="Back to checkout" onPress={onDismiss} />} />
            )}
          </View>
        )}
      </View>
    </Modal>
  );
}
