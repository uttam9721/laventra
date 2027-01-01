import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Check } from 'lucide-react-native';
import { useAppTheme } from '@/theme/ThemeProvider';
import { FONT_FAMILIES } from '@/theme/typography';
import { SaathText } from '../common/SaathText';

export function ChipGroup({
  label,
  options = [],
  value,
  values = [],
  onChange,
  multi = false,
  max,
  error,
  required = false,
}) {
  const { colors } = useAppTheme();

  const normalized = options.map((opt) =>
    typeof opt === 'string' ? { label: opt, value: opt } : opt,
  );

  const selectedValues = multi
    ? Array.isArray(values)
      ? values
      : []
    : value !== undefined && value !== null && value !== ''
      ? [value]
      : [];

  const toggle = (itemVal) => {
    if (!multi) {
      onChange?.(itemVal);
      return;
    }
    if (selectedValues.includes(itemVal)) {
      onChange?.(selectedValues.filter((v) => v !== itemVal));
    } else if (!max || selectedValues.length < max) {
      onChange?.([...selectedValues, itemVal]);
    }
  };

  return (
    <View style={{ marginBottom: 16 }}>
      {label ? (
        <SaathText variant="label" style={{ marginBottom: 8 }}>
          {label}
          {required ? ' *' : ''}
        </SaathText>
      ) : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {normalized.map((item) => {
          const active = selectedValues.includes(item.value);
          return (
            <Pressable
              key={String(item.value)}
              onPress={() => toggle(item.value)}
              accessibilityRole={multi ? 'checkbox' : 'radio'}
              accessibilityState={multi ? { checked: active } : { selected: active }}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
                borderRadius: 99,
                paddingHorizontal: 16,
                paddingVertical: 9,
                borderWidth: 1,
                borderColor: active
                  ? '#B51E5E'
                  : colors.isDark
                    ? colors.border
                    : '#EEDAE3',
                backgroundColor: active
                  ? '#B51E5E'
                  : colors.isDark
                    ? colors.surface
                    : '#FDF7F9',
              }}
            >
              {active ? <Check size={14} color="#FFFFFF" /> : null}
              <Text
                style={{
                  fontFamily: active ? FONT_FAMILIES.semibold : FONT_FAMILIES.sans,
                  fontSize: 13.5,
                  color: active ? '#FFFFFF' : colors.ink,
                }}
              >
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
      {error ? (
        <SaathText variant="caption" color={colors.rose} style={{ marginTop: 5 }}>
          {error}
        </SaathText>
      ) : null}
    </View>
  );
}
