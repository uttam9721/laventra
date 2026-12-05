import React from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, View, } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { X } from 'lucide-react-native';
import { useAppTheme } from '@/theme/ThemeProvider';
import { SaathText } from '../common/SaathText';
export function BottomSheetModal({ visible, onClose, title, children, maxHeightPct = '88%', }) {
    const { colors } = useAppTheme();
    const insets = useSafeAreaInsets();
    return (<Modal visible={visible} transparent animationType="slide" statusBarTranslucent onRequestClose={onClose}>
      <KeyboardAvoidingView style={{ flex: 1, justifyContent: 'flex-end' }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable onPress={onClose} style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: colors.overlay,
        }}/>
        <View style={{
            backgroundColor: colors.surface,
            borderTopLeftRadius: 26,
            borderTopRightRadius: 26,
            maxHeight: maxHeightPct,
            paddingBottom: Math.max(insets.bottom, 16),
            overflow: 'hidden',
        }}>
          <View style={{ alignItems: 'center', paddingTop: 10, paddingBottom: 4 }}>
            <View style={{
            width: 40,
            height: 4,
            borderRadius: 99,
            backgroundColor: colors.border,
        }}/>
          </View>
          {title ? (<View style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingHorizontal: 20,
                paddingVertical: 10,
                borderBottomWidth: 1,
                borderBottomColor: colors.border,
            }}>
              <SaathText variant="h3">{title}</SaathText>
              <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Close" style={{
                width: 34,
                height: 34,
                borderRadius: 17,
                backgroundColor: colors.soft,
                alignItems: 'center',
                justifyContent: 'center',
            }}>
                <X size={18} color={colors.purple}/>
              </Pressable>
            </View>) : null}
          <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 14, paddingBottom: 12 }}>
            {children}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>);
}
