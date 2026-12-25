import React, { useMemo, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { Check, ChevronDown, Search } from 'lucide-react-native';
import { useAppTheme } from '@/theme/ThemeProvider';
import { FONT_FAMILIES } from '@/theme/typography';
import { SaathText } from '../common/SaathText';
import { BottomSheetModal } from '../modals/BottomSheetModal';
export function SelectField({ label, required, placeholder = 'Select an option', options, value, onChange, error, searchable, }) {
    const { colors } = useAppTheme();
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState('');
    const showSearch = searchable ?? options.length > 8;
    const filteredOptions = useMemo(() => {
        const q = query.trim().toLowerCase();
        if (!q) return options;
        return options.filter((opt) => String(opt).toLowerCase().includes(q));
    }, [options, query]);
    const handleClose = () => {
        setOpen(false);
        setQuery('');
    };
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

      <BottomSheetModal visible={open} onClose={handleClose} title={label} maxHeightPct="75%">
        {showSearch ? (<View style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 8,
                backgroundColor: colors.bg,
                borderWidth: 1,
                borderColor: colors.border,
                borderRadius: 12,
                paddingHorizontal: 12,
                marginBottom: 12,
                minHeight: 42,
            }}>
            <Search size={16} color={colors.muted}/>
            <TextInput value={query} onChangeText={setQuery} placeholder={`Search ${label.toLowerCase()}...`} placeholderTextColor={colors.muted} style={{
                flex: 1,
                fontFamily: FONT_FAMILIES.sans,
                fontSize: 14.5,
                color: colors.ink,
                paddingVertical: 8,
            }}/>
          </View>) : null}
        <View style={{ gap: 6 }}>
          {filteredOptions.map((opt) => {
            const selected = opt === value;
            return (<Pressable key={opt} onPress={() => {
                    onChange(opt);
                    handleClose();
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
          {filteredOptions.length === 0 ? (<SaathText variant="muted" style={{ textAlign: 'center', paddingVertical: 16 }}>
              No matching options found
            </SaathText>) : null}
        </View>
      </BottomSheetModal>
    </View>);
}
