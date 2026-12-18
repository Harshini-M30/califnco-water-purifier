// Razorpay Standard Checkout rendered inside a WebView (works in Expo Go and in the APK, no native SDK).
// The payment result is posted back to React Native and then verified on the server.
import { Linking, Modal, View } from 'react-native';
import { WebView } from 'react-native-webview';

const buildHtml = (o) => `<!DOCTYPE html><html><head>
<meta name="viewport" content="width=device-width, initial-scale=1">
<script src="https://checkout.razorpay.com/v1/checkout.js"></script></head>
<body style="background:#0B1220">
<script>
  function send(d){ window.ReactNativeWebView.postMessage(JSON.stringify(d)); }
  var rzp = new Razorpay({
    key: ${JSON.stringify(o.keyId)},
    amount: ${Number(o.amount)},
    currency: 'INR',
    name: 'Califnco Water Purifiers',
    description: ${JSON.stringify(o.description)},
    order_id: ${JSON.stringify(o.razorpayOrderId)},
    prefill: ${JSON.stringify(o.prefill || {})},
    notes: { orderId: ${JSON.stringify(o.orderId)} },
    theme: { color: '#0B6BCB' },
    handler: function (r) { send({ type: 'success', ...r }); },
    modal: { ondismiss: function () { send({ type: 'dismiss' }); }, confirm_close: true }
  });
  rzp.on('payment.failed', function (r) { send({ type: 'failed', error: r.error }); });
  rzp.open();
</script></body></html>`;

export default function RazorpayCheckout({ visible, options, onSuccess, onDismiss, onFailed }) {
  if (!options) return null;
  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onDismiss}>
      <View style={{ flex: 1, backgroundColor: '#0B1220' }}>
        <WebView
          originWhitelist={['*']}
          source={{ html: buildHtml(options), baseUrl: 'https://checkout.razorpay.com' }}
          javaScriptEnabled
          domStorageEnabled
          setSupportMultipleWindows={false}
          onShouldStartLoadWithRequest={(req) => {
            // UPI apps open via intent links; hand them to Android.
            if (/^(upi|intent|tez|phonepe|paytmmp):/i.test(req.url)) {
              Linking.openURL(req.url).catch(() => {});
              return false;
            }
            return true;
          }}
          onMessage={(e) => {
            const msg = JSON.parse(e.nativeEvent.data);
            if (msg.type === 'success') onSuccess(msg);
            else if (msg.type === 'failed') onFailed?.(msg.error);
            else onDismiss();
          }}
        />
      </View>
    </Modal>
  );
}
