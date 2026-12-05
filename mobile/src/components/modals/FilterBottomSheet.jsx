import React, { useState } from 'react';
import { Pressable, Switch, View } from 'react-native';
import {
  HEIGHT_OPTIONS,
  MARITAL_STATUS_OPTIONS,
  POPULAR_CITIES,
  RELIGION_OPTIONS,
} from '@/constants/options';
import { useAppTheme } from '@/theme/ThemeProvider';
import { inchesToHeightLabel } from '@/utils/matching';
import { SaathButton } from '../common/SaathButton';
import { SaathText } from '../common/SaathText';
import { SegmentControl } from '../forms/SegmentControl';
import { SelectField } from '../forms/SelectField';
import { TextInputField } from '../forms/TextInputField';
import { BottomSheetModal } from './BottomSheetModal';

function FilterFormContent({ initialFilters, onClose, onApply, onClear }) {
  const { colors } = useAppTheme();
  const [draft, setDraft] = useState(initialFilters);
  const heightLabels = HEIGHT_OPTIONS.map((h) => h.label);

  const handleApply = () => {
    const fixedAgeMin = Math.max(18, Math.min(70, Number(draft.ageMin) || 18));
    const fixedAgeMax = Math.max(fixedAgeMin, Math.min(75, Number(draft.ageMax) || 40));
    const fixedHMin = Math.min(draft.heightMinInches, draft.heightMaxInches);
    const fixedHMax = Math.max(draft.heightMinInches, draft.heightMaxInches);
    onApply({
      ...draft,
      ageMin: fixedAgeMin,
      ageMax: fixedAgeMax,
      heightMinInches: fixedHMin,
      heightMaxInches: fixedHMax,
    });
    onClose();
  };

  return (
    <>
      <SegmentControl
        label="Religion"
        options={['All', ...RELIGION_OPTIONS]}
        value={draft.religion}
        onChange={(religion) => setDraft({ ...draft, religion })}
      />

      <TextInputField
        label="City"
        placeholder="e.g. Delhi, Mumbai, Chandigarh"
        value={draft.city}
        onChangeText={(city) => setDraft({ ...draft, city })}
      />

      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: 6,
          marginTop: -8,
          marginBottom: 14,
        }}
      >
        {POPULAR_CITIES.slice(0, 6).map((c) => (
          <Pressable
            key={c}
            onPress={() => setDraft({ ...draft, city: draft.city === c ? '' : c })}
            style={{
              paddingHorizontal: 10,
              paddingVertical: 4,
              borderRadius: 99,
              backgroundColor: draft.city === c ? colors.purple : colors.soft,
            }}
          >
            <SaathText
              variant="caption"
              color={
                draft.city === c
                  ? colors.isDark
                    ? '#120A16'
                    : '#FFFFFF'
                  : colors.purple
              }
            >
              {c}
            </SaathText>
          </Pressable>
        ))}
      </View>

      <TextInputField
        label="Community / Caste"
        placeholder="e.g. Jat Sikh, Brahmin, Khatri"
        value={draft.community}
        onChangeText={(community) => setDraft({ ...draft, community })}
      />

      <View style={{ flexDirection: 'row', gap: 12 }}>
        <View style={{ flex: 1 }}>
          <TextInputField
            label="Min Age"
            keyboardType="number-pad"
            maxLength={2}
            value={String(draft.ageMin)}
            onChangeText={(v) =>
              setDraft({ ...draft, ageMin: Number(v.replace(/\D/g, '')) || 18 })
            }
          />
        </View>
        <View style={{ flex: 1 }}>
          <TextInputField
            label="Max Age"
            keyboardType="number-pad"
            maxLength={2}
            value={String(draft.ageMax)}
            onChangeText={(v) =>
              setDraft({ ...draft, ageMax: Number(v.replace(/\D/g, '')) || 40 })
            }
          />
        </View>
      </View>

      <View style={{ flexDirection: 'row', gap: 12 }}>
        <View style={{ flex: 1 }}>
          <SelectField
            label="Min Height"
            options={heightLabels}
            value={inchesToHeightLabel(draft.heightMinInches)}
            onChange={(label) => {
              const found = HEIGHT_OPTIONS.find((h) => h.label === label);
              if (found) setDraft({ ...draft, heightMinInches: found.inches });
            }}
          />
        </View>
        <View style={{ flex: 1 }}>
          <SelectField
            label="Max Height"
            options={heightLabels}
            value={inchesToHeightLabel(draft.heightMaxInches)}
            onChange={(label) => {
              const found = HEIGHT_OPTIONS.find((h) => h.label === label);
              if (found) setDraft({ ...draft, heightMaxInches: found.inches });
            }}
          />
        </View>
      </View>

      <TextInputField
        label="Education"
        placeholder="e.g. MBA, MBBS, B.Tech, CA"
        value={draft.education}
        onChangeText={(education) => setDraft({ ...draft, education })}
      />

      <TextInputField
        label="Profession"
        placeholder="e.g. Doctor, Engineer, Designer"
        value={draft.profession}
        onChangeText={(profession) => setDraft({ ...draft, profession })}
      />

      <SegmentControl
        label="Marital Status"
        options={['All', ...MARITAL_STATUS_OPTIONS]}
        value={draft.maritalStatus}
        onChange={(maritalStatus) => setDraft({ ...draft, maritalStatus })}
      />

      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingVertical: 10,
          marginBottom: 14,
        }}
      >
        <View style={{ flex: 1, paddingRight: 12 }}>
          <SaathText variant="bodySemibold">Verified Profiles Only</SaathText>
          <SaathText variant="caption">
            Show profiles that completed demo verification
          </SaathText>
        </View>
        <Switch
          value={draft.verifiedOnly}
          onValueChange={(verifiedOnly) => setDraft({ ...draft, verifiedOnly })}
          trackColor={{ false: colors.border, true: colors.rose }}
          thumbColor="#FFFFFF"
        />
      </View>

      <View style={{ flexDirection: 'row', gap: 10, paddingTop: 6 }}>
        <View style={{ flex: 1 }}>
          <SaathButton
            label="Clear All"
            variant="ghost"
            onPress={() => {
              onClear();
              onClose();
            }}
          />
        </View>
        <View style={{ flex: 1.5 }}>
          <SaathButton label="Apply Filters" onPress={handleApply} />
        </View>
      </View>
    </>
  );
}

export function FilterBottomSheet({
  visible,
  onClose,
  filters,
  onApply,
  onClear,
}) {
  return (
    <BottomSheetModal
      visible={visible}
      onClose={onClose}
      title="Advanced Filters"
      maxHeightPct="90%"
    >
      {visible ? (
        <FilterFormContent
          key={JSON.stringify(filters)}
          initialFilters={filters}
          onClose={onClose}
          onApply={onApply}
          onClear={onClear}
        />
      ) : null}
    </BottomSheetModal>
  );
}
