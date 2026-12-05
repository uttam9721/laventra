import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Check } from 'lucide-react-native';
import { useAppTheme } from '@/theme/ThemeProvider';
import { FONT_FAMILIES } from '@/theme/typography';
import { SaathText } from '../common/SaathText';
export function ChipGroup({ label, options, values, onChange, error, }) {
    const { colors } = useAppTheme();
    const toggle = (item) => {
        if (values.includes(item)) {
            onChange(values.filter((v) => v !== item));
        }
        else {
            onChange([...values, item]);
        }
    };
    return (<View style={{ marginBottom: 16 }}>
      {label ? (<SaathText variant="label" style={{ marginBottom: 8 }}>
          {label}
        </SaathText>) : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {options.map((option) => {
            const active = values.includes(option);
            return (<Pressable key={option} onPress={() => toggle(option)} accessibilityRole="checkbox" accessibilityState={{ checked: active }} style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 6,
                    borderRadius: 99,
                    paddingHorizontal: 14,
                    paddingVertical: 8,
                    borderWidth: 1,
                    borderColor: active ? colors.purple : colors.border,
                    backgroundColor: active ? colors.purple : colors.surface,
                }}>
              {active ? (<Check size={14} color={colors.isDark ? '#120A16' : '#FFFFFF'}/>) : null}
              <Text style={{
                    fontFamily: active ? FONT_FAMILIES.semibold : FONT_FAMILIES.sans,
                    fontSize: 13.5,
                    color: active
                        ? colors.isDark
                            ? '#120A16'
                            : '#FFFFFF'
                        : colors.ink,
                }}>
                {option}
              </Text>
            </Pressable>);
        })}
      </View>
      {error ? (<SaathText variant="caption" color={colors.rose} style={{ marginTop: 5 }}>
          {error}
        </SaathText>) : null}
    </View>);
}
