// Full-screen image viewer with native pinch-to-zoom (WebView viewport zoom works on Android and iOS).
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText } from './ui';

const html = (uri) => `<!DOCTYPE html><html><head>
<meta name="viewport" content="width=device-width, initial-scale=1, minimum-scale=1, maximum-scale=6, user-scalable=yes">
<style>html,body{margin:0;height:100%;background:#fff;display:flex;align-items:center;justify-content:center}
img{max-width:100%;max-height:100%;object-fit:contain}</style></head>
<body><img src="${uri}"/></body></html>`;

export default function ImageLightbox({ uri, visible, onClose, title }) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={{ flex: 1, backgroundColor: '#fff' }}>
        <WebView
          originWhitelist={['*']}
          source={{ html: html(uri) }}
          style={{ flex: 1 }}
          scalesPageToFit
          setBuiltInZoomControls
          setDisplayZoomControls={false}
        />
        <View style={[styles.top, { paddingTop: insets.top + 8 }]}>
          <AppText variant="label" numberOfLines={1} style={{ flex: 1, color: '#0E1B2A' }}>{title}</AppText>
          <Pressable onPress={onClose} hitSlop={12} style={styles.close}>
            <Ionicons name="close" size={24} color="#fff" />
          </Pressable>
        </View>
        <View style={[styles.hint, { bottom: insets.bottom + 20 }]}>
          <Ionicons name="expand-outline" size={14} color="#fff" />
          <AppText variant="small" style={{ color: '#fff', marginLeft: 6 }}>Pinch to zoom</AppText>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  top: { position: 'absolute', left: 0, right: 0, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16 },
  close: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(14,27,42,0.7)', alignItems: 'center', justifyContent: 'center' },
  hint: { position: 'absolute', alignSelf: 'center', flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(14,27,42,0.7)', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 },
});
