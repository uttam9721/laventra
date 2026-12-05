import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { AlertTriangle, Ban } from 'lucide-react-native';
import { useAppTheme } from '@/theme/ThemeProvider';
import { SaathButton } from '../common/SaathButton';
import { SaathText } from '../common/SaathText';
import { BottomSheetModal } from './BottomSheetModal';
const REPORT_REASONS = [
    'Fake or misleading profile details',
    'Inappropriate photos or bio',
    'Spam or solicitation',
    'Harassment or disrespectful conduct',
];
export function ReportBlockModal({ visible, profileName, onClose, onBlock, onReport, }) {
    const { colors } = useAppTheme();
    const [selectedReason, setSelectedReason] = useState(REPORT_REASONS[0]);
    return (<BottomSheetModal visible={visible} onClose={onClose} title={`Safety options · ${profileName}`} maxHeightPct="75%">
      <SaathText variant="muted" style={{ marginBottom: 14 }}>
        Your safety and family privacy come first. You can report suspicious activity or block this profile immediately.
      </SaathText>

      <View style={{
            backgroundColor: colors.bg,
            borderRadius: 16,
            padding: 14,
            marginBottom: 16,
            gap: 8,
        }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <AlertTriangle size={18} color={colors.rose}/>
          <SaathText variant="bodySemibold">Report Profile Reason</SaathText>
        </View>
        {REPORT_REASONS.map((reason) => {
            const active = selectedReason === reason;
            return (<Pressable key={reason} onPress={() => setSelectedReason(reason)} style={{
                    paddingVertical: 10,
                    paddingHorizontal: 12,
                    borderRadius: 12,
                    borderWidth: 1,
                    borderColor: active ? colors.rose : colors.border,
                    backgroundColor: active ? colors.soft : colors.surface,
                }}>
              <SaathText variant="body" style={{ fontSize: 14 }} color={active ? colors.rose : colors.ink}>
                {reason}
              </SaathText>
            </Pressable>);
        })}
        <SaathButton label="Submit Report" onPress={() => {
            onReport(selectedReason);
            onClose();
        }}/>
      </View>

      <SaathButton label={`Block ${profileName}`} variant="outline" leftIcon={<Ban size={16} color={colors.danger}/>} onPress={() => {
            onBlock();
            onClose();
        }}/>
    </BottomSheetModal>);
}
