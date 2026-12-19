// Slide-in confirmation shown at the top of the screen, e.g. after adding to the cart.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { shadow, radius } from '../constants/theme';
import { nativeDriver } from '../lib/scroll';
import { AppText } from './ui';

const ToastContext = createContext(() => {});
export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }) {
  const insets = useSafeAreaInsets();
  const [toast, setToast] = useState(null);
  const v = useRef(new Animated.Value(0)).current;
  const timer = useRef(null);

  const hide = useCallback(() => {
    clearTimeout(timer.current);
    Animated.timing(v, { toValue: 0, duration: 180, useNativeDriver: nativeDriver }).start(({ finished }) => finished && setToast(null));
  }, [v]);
  const show = useCallback(
    (t) => {
      clearTimeout(timer.current);
      setToast(t);
      Animated.spring(v, { toValue: 1, useNativeDriver: nativeDriver, speed: 16, bounciness: 7 }).start();
      timer.current = setTimeout(hide, 2600);
    },
    [v, hide],
  );
  useEffect(() => () => clearTimeout(timer.current), []);
  const value = useMemo(() => show, [show]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      {toast && (
        <Animated.View
          accessibilityLiveRegion="polite"
          style={[styles.wrap, shadow('#000', 4), { top: insets.top + 10, opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [-70, 0] }) }] }]}
        >
          <View style={[styles.icon, { backgroundColor: toast.error ? '#DC3545' : '#16A34A' }]}>
            <Ionicons name={toast.error ? 'alert' : 'checkmark'} size={16} color="#fff" />
          </View>
          <AppText variant="small" numberOfLines={2} style={{ color: '#fff', flex: 1, marginHorizontal: 12, fontWeight: '600' }}>{toast.text}</AppText>
          {toast.action && (
            <Pressable hitSlop={12} onPress={() => { hide(); toast.onAction(); }}>
              <AppText variant="label" style={{ color: '#7CC0FF' }}>{toast.action}</AppText>
            </Pressable>
          )}
        </Animated.View>
      )}
    </ToastContext.Provider>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 16, right: 16, zIndex: 50, flexDirection: 'row', alignItems: 'center', backgroundColor: '#0B1B33', borderRadius: radius.md, paddingHorizontal: 14, paddingVertical: 12 },
  icon: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
});
