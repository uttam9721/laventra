import React from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View, } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAppTheme } from '@/theme/ThemeProvider';
export function ScreenContainer({ children, scroll = true, keyboardAware = false, edges = ['top', 'left', 'right'], contentStyle, useSurfaceBg = false, bottomPadding = 28, }) {
    const { colors } = useAppTheme();
    const backgroundColor = useSurfaceBg ? colors.surface : colors.bg;
    const inner = scroll ? (<ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={[
            {
                paddingHorizontal: 18,
                paddingTop: 14,
                paddingBottom: bottomPadding,
                flexGrow: 1,
            },
            contentStyle,
        ]}>
      {children}
    </ScrollView>) : (<View style={[
            {
                flex: 1,
                paddingHorizontal: 18,
                paddingTop: 14,
                paddingBottom: bottomPadding,
            },
            contentStyle,
        ]}>
      {children}
    </View>);
    return (<SafeAreaView edges={edges} style={{ flex: 1, backgroundColor }}>
      {keyboardAware ? (<KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={Platform.OS === 'ios' ? 8 : 0}>
          {inner}
        </KeyboardAvoidingView>) : (inner)}
    </SafeAreaView>);
}
