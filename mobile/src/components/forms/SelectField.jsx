import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Check, ChevronDown } from 'lucide-react-native';
import { useAppTheme } from '@/theme/ThemeProvider';
import { FONT_FAMILIES } from '@/theme/typography';
import { SaathText } from '../common/SaathText';
import { BottomSheetModal } from '../modals/BottomSheetModal';
export function SelectField({ label, required, placeholder = 'Select an option', options, value, onChange, error, }) {
    const { colors } = useAppTheme();
    const [open, setOpen] = useState(false);
    return (<View style={{ marginBottom: 16 }}>
      <SaathText variant="label" style={{ marginBottom: 6 }}>
        {label}
        {required ? ' *' : ''}
      </SaathText>
      <Pressable onPress={() => setOpen(true)} accessibilityRole="button" accessibilityLabel={label} style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            backgroundColor: colors.bg,
            borderWidth: 1,
            borderColor: error ? colors.rose : colors.border,
            borderRadius: 12,
            paddingHorizontal: 14,
            minHeight: 48,
        }}>
        <Text numberOfLines={1} style={{
            flex: 1,
            fontFamily: FONT_FAMILIES.sans,
            fontSize: 15.5,
            color: value ? colors.ink : colors.muted,
        }}>
          {value || placeholder}
        </Text>
        <ChevronDown size={18} color={colors.muted}/>
      </Pressable>
      {error ? (<SaathText variant="caption" color={colors.rose} style={{ marginTop: 4 }}>
          {error}
        </SaathText>) : null}

      <BottomSheetModal visible={open} onClose={() => setOpen(false)} title={label} maxHeightPct="75%">
        <View style={{ gap: 6 }}>
          {options.map((opt) => {
            const selected = opt === value;
            return (<Pressable key={opt} onPress={() => {
                    onChange(opt);
                    setOpen(false);
                }} style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    paddingVertical: 12,
                    paddingHorizontal: 14,
                    borderRadius: 12,
                    backgroundColor: selected ? colors.soft : 'transparent',
                    borderWidth: 1,
                    borderColor: selected ? colors.purple : colors.border,
                }}>
                <Text style={{
                    fontFamily: selected ? FONT_FAMILIES.semibold : FONT_FAMILIES.sans,
                    fontSize: 15.5,
                    color: selected ? colors.purple : colors.ink,
                    flex: 1,
                }}>
                  {opt}
                </Text>
                {selected ? <Check size={18} color={colors.rose}/> : null}
              </Pressable>);
        })}
        </View>
      </BottomSheetModal>
    </View>);
}
