import React from 'react';
import { TextInput, View } from 'react-native';
import { useAppTheme } from '@/theme/ThemeProvider';
import { FONT_FAMILIES } from '@/theme/typography';
import { SaathText } from '../common/SaathText';
export function TextInputField({ label, required, error, hint, multiline, rightSlot, style, inputContainerStyle, ...rest }) {
    const { colors } = useAppTheme();
    return (<View style={{ marginBottom: 16 }}>
      <SaathText variant="label" style={{ marginBottom: 6 }}>
        {label}
        {required ? ' *' : ''}
      </SaathText>
      <View style={[{
            flexDirection: 'row',
            alignItems: multiline ? 'flex-start' : 'center',
            backgroundColor: colors.bg,
            borderWidth: 1,
            borderColor: error ? colors.rose : colors.border,
            borderRadius: 12,
            paddingHorizontal: 14,
            minHeight: multiline ? 104 : 48,
        }, inputContainerStyle]}>
        <TextInput placeholderTextColor={colors.muted} multiline={multiline} textAlignVertical={multiline ? 'top' : 'center'} style={[
            {
                flex: 1,
                paddingVertical: 12,
                fontFamily: FONT_FAMILIES.sans,
                fontSize: 15.5,
                color: colors.ink,
            },
            style,
        ]} {...rest}/>
        {rightSlot ? <View style={{ marginLeft: 8 }}>{rightSlot}</View> : null}
      </View>
      {hint && !error ? (<SaathText variant="caption" style={{ marginTop: 4 }}>
          {hint}
        </SaathText>) : null}
      {error ? (<SaathText variant="caption" color={colors.rose} style={{ marginTop: 4 }}>
          {error}
        </SaathText>) : null}
    </View>);
}
