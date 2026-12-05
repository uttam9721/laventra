import React from 'react';
import { Pressable, View } from 'react-native';
import { Pencil } from 'lucide-react-native';
import { useAppTheme } from '@/theme/ThemeProvider';
import { SaathText } from '../common/SaathText';
export function ProfileSectionCard({ title, rows, onEdit, }) {
    const { colors } = useAppTheme();
    return (<View style={{
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.border,
            borderRadius: 18,
            padding: 16,
            marginBottom: 12,
        }}>
      <View style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 10,
        }}>
        <SaathText variant="bodySemibold" style={{ fontSize: 16 }}>
          {title}
        </SaathText>
        {onEdit ? (<Pressable onPress={onEdit} accessibilityRole="button" accessibilityLabel={`Edit ${title}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Pencil size={13} color={colors.rose}/>
            <SaathText variant="bodySemibold" color={colors.rose} style={{ fontSize: 13.5 }}>
              Edit
            </SaathText>
          </Pressable>) : null}
      </View>

      <View style={{ gap: 7 }}>
        {rows.map((row) => (<View key={row.label} style={{
                flexDirection: 'row',
                alignItems: 'flex-start',
                gap: 10,
            }}>
            <SaathText variant="muted" style={{ width: 112, fontSize: 13.5 }}>
              {row.label}
            </SaathText>
            <SaathText variant="bodyMedium" style={{ flex: 1, fontSize: 14 }}>
              {row.value && row.value.trim().length > 0 ? row.value : '—'}
            </SaathText>
          </View>))}
      </View>
    </View>);
}
