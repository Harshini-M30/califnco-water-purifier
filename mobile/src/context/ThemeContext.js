import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { darkColors, lightColors } from '../constants/theme';

const ThemeContext = createContext(null);
const KEY = 'califnco.theme'; // 'system' | 'light' | 'dark'

export function ThemeProvider({ children }) {
  const system = useColorScheme();
  const [mode, setMode] = useState('system');

  useEffect(() => {
    AsyncStorage.getItem(KEY).then((v) => v && setMode(v));
  }, []);

  const value = useMemo(() => {
    const isDark = mode === 'system' ? system === 'dark' : mode === 'dark';
    return {
      mode,
      isDark,
      colors: isDark ? darkColors : lightColors,
      setMode: (m) => {
        setMode(m);
        AsyncStorage.setItem(KEY, m);
      },
      toggle: () => {
        const next = isDark ? 'light' : 'dark';
        setMode(next);
        AsyncStorage.setItem(KEY, next);
      },
    };
  }, [mode, system]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => useContext(ThemeContext);
