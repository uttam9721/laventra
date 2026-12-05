import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useAppTheme } from '@/theme/ThemeProvider';
import { FONT_FAMILIES } from '@/theme/typography';
import { SaathText } from '../common/SaathText';
export function SegmentControl({ label, required, options, value, onChange, error, }) {
    const { colors } = useAppTheme();
    return (<View style={{ marginBottom: 16 }}>
      {label ? (<SaathText variant="label" style={{ marginBottom: 8 }}>
          {label}
          {required ? ' *' : ''}
        </SaathText>) : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {options.map((option) => {
            const active = value === option;
            return (<Pressable key={option} onPress={() => onChange(option)} accessibilityRole="button" accessibilityState={{ selected: active }} style={{
                    borderRadius: 99,
                    paddingHorizontal: 15,
                    paddingVertical: 8,
                    borderWidth: 1,
                    borderColor: active
                        ? colors.purple
                        : error
                            ? colors.rose
                            : colors.border,
                    backgroundColor: active ? colors.purple : colors.surface,
                }}>
              <Text style={{
                    fontFamily: active ? FONT_FAMILIES.semibold : FONT_FAMILIES.sans,
                    fontSize: 14,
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
