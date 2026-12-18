import { View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { AppText } from './ui';
import { formatDate, titleCase } from '../lib/format';

/** Vertical progress tracker. `history` is [{status, at}] written by the server. */
export default function StatusTimeline({ steps, current, history = [] }) {
  const { colors } = useTheme();
  const idx = steps.indexOf(current);
  const when = (s) => history.find((h) => h.status === s)?.at;

  return (
    <View>
      {steps.map((s, i) => {
        const done = i <= idx;
        return (
          <View key={s} style={{ flexDirection: 'row' }}>
            <View style={{ alignItems: 'center', width: 28 }}>
              <View
                style={{
                  width: 22, height: 22, borderRadius: 11,
                  backgroundColor: done ? colors.success : colors.surfaceAlt,
                  alignItems: 'center', justifyContent: 'center',
                }}
              >
                {done && <Ionicons name="checkmark" size={14} color="#fff" />}
              </View>
              {i < steps.length - 1 && (
                <View style={{ width: 2, flex: 1, minHeight: 26, backgroundColor: i < idx ? colors.success : colors.border }} />
              )}
            </View>
            <View style={{ marginLeft: 10, paddingBottom: 16 }}>
              <AppText variant="label" style={{ color: done ? colors.text : colors.textMuted }}>{titleCase(s)}</AppText>
              {!!when(s) && <AppText variant="small" muted>{formatDate(when(s))}</AppText>}
            </View>
          </View>
        );
      })}
    </View>
  );
}
