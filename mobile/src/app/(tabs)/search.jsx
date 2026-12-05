import React, { useEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { Search as SearchIcon, SlidersHorizontal, X } from 'lucide-react-native';
import { MatchCard } from '@/components/cards/MatchCard';
import { SaathButton } from '@/components/common/SaathButton';
import { SaathText } from '@/components/common/SaathText';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { FilterBottomSheet } from '@/components/modals/FilterBottomSheet';
import { ENV } from '@/constants/env';
import { RELIGION_OPTIONS } from '@/constants/options';
import { useApi } from '@/context/ApiContext';
import { matchService } from '@/services/match.service';
import { DEFAULT_SEARCH_FILTERS, useAppStore } from '@/store/useAppStore';
import { useAppTheme } from '@/theme/ThemeProvider';
import { FONT_FAMILIES } from '@/theme/typography';

export default function SearchScreen() {
  const { colors } = useAppTheme();
  const { searchMatches, useMockApi } = useApi();
  const userProfile = useAppStore((s) => s.userProfile);
  const remoteCandidates = useAppStore((s) => s.remoteCandidates);
  const filters = useAppStore((s) => s.searchFilters);
  const setSearchFilters = useAppStore((s) => s.setSearchFilters);
  const resetSearchFilters = useAppStore((s) => s.resetSearchFilters);
  const shortlistedIds = useAppStore((s) => s.shortlistedIds);
  const blockedIds = useAppStore((s) => s.blockedIds);
  const interests = useAppStore((s) => s.interests);
  const toggleShortlist = useAppStore((s) => s.toggleShortlist);
  const sendInterest = useAppStore((s) => s.sendInterest);

  const [filterSheetOpen, setFilterSheetOpen] = useState(false);
  const [serverResults, setServerResults] = useState(null);

  useEffect(() => {
    if (useMockApi) return;
    let active = true;
    const timer = setTimeout(async () => {
      const res = await searchMatches(filters);
      if (active && res?.success && Array.isArray(res.data)) {
        setServerResults(res.data);
      }
    }, 260);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [filters, useMockApi, searchMatches]);

  const results = useMemo(() => {
    if (!ENV.USE_MOCK_API && Array.isArray(serverResults)) {
      return serverResults.filter((p) => !blockedIds.includes(p.id));
    }
    if (!ENV.USE_MOCK_API && remoteCandidates.length > 0) {
      const q = filters.query.trim().toLowerCase();
      const cityFilter = filters.city.trim().toLowerCase();
      const communityFilter = filters.community.trim().toLowerCase();
      const educationFilter = filters.education.trim().toLowerCase();
      const professionFilter = filters.profession.trim().toLowerCase();
      return remoteCandidates.filter((p) => {
        if (blockedIds.includes(p.id)) return false;
        if (q) {
          const h = `${p.name} ${p.city} ${p.state} ${p.profession} ${p.community} ${p.religion} ${p.education}`.toLowerCase();
          if (!h.includes(q)) return false;
        }
        if (filters.religion !== 'All' && p.religion !== filters.religion) return false;
        if (filters.maritalStatus !== 'All' && p.maritalStatus !== filters.maritalStatus) return false;
        if (cityFilter && !p.city.toLowerCase().includes(cityFilter)) return false;
        if (communityFilter && !p.community.toLowerCase().includes(communityFilter)) return false;
        if (educationFilter && educationFilter !== 'any' && !p.education.toLowerCase().includes(educationFilter)) return false;
        if (professionFilter && !p.profession.toLowerCase().includes(professionFilter)) return false;
        if (p.age < filters.ageMin || p.age > filters.ageMax) return false;
        if (p.heightInches < filters.heightMinInches || p.heightInches > filters.heightMaxInches) return false;
        if (filters.verifiedOnly && !p.verified) return false;
        return true;
      });
    }
    return matchService.searchProfiles(filters, userProfile, blockedIds);
  }, [serverResults, remoteCandidates, filters, userProfile, blockedIds]);

  const sentIds = useMemo(
    () =>
      new Set(
        interests
          .filter((i) => i.direction === 'sent')
          .map((i) => i.profileId),
      ),
    [interests],
  );

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.religion !== 'All') count += 1;
    if (filters.city.trim()) count += 1;
    if (filters.community.trim()) count += 1;
    if (filters.education.trim()) count += 1;
    if (filters.profession.trim()) count += 1;
    if (filters.maritalStatus !== 'All') count += 1;
    if (filters.verifiedOnly) count += 1;
    if (
      filters.ageMin !== DEFAULT_SEARCH_FILTERS.ageMin ||
      filters.ageMax !== DEFAULT_SEARCH_FILTERS.ageMax
    ) {
      count += 1;
    }
    if (
      filters.heightMinInches !== DEFAULT_SEARCH_FILTERS.heightMinInches ||
      filters.heightMaxInches !== DEFAULT_SEARCH_FILTERS.heightMaxInches
    ) {
      count += 1;
    }
    return count;
  }, [filters]);

  return (
    <ScreenContainer scroll={false} bottomPadding={0}>
      <FlatList
        data={results}
        keyExtractor={(item) => item.id}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: 24 }}
        ListHeaderComponent={
          <View>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 12,
              }}
            >
              <SaathText variant="h1">Khojein · Search</SaathText>
              {(activeFilterCount > 0 || filters.query.trim().length > 0) ? (
                <Pressable onPress={resetSearchFilters}>
                  <SaathText variant="bodySemibold" color={colors.rose} style={{ fontSize: 13.5 }}>
                    Clear Filters
                  </SaathText>
                </Pressable>
              ) : null}
            </View>

            {/* Search Input + Advanced Filter Button */}
            <View style={{ flexDirection: 'row', gap: 10, marginBottom: 12 }}>
              <View
                style={{
                  flex: 1,
                  flexDirection: 'row',
                  alignItems: 'center',
                  backgroundColor: colors.surface,
                  borderWidth: 1,
                  borderColor: colors.border,
                  borderRadius: 14,
                  paddingHorizontal: 12,
                  height: 48,
                  gap: 8,
                }}
              >
                <SearchIcon size={18} color={colors.muted} />
                <TextInput
                  value={filters.query}
                  onChangeText={(query) => setSearchFilters({ query })}
                  placeholder="Name, city, profession, community..."
                  placeholderTextColor={colors.muted}
                  style={{
                    flex: 1,
                    fontFamily: FONT_FAMILIES.sans,
                    fontSize: 15,
                    color: colors.ink,
                  }}
                />
                {filters.query.length > 0 ? (
                  <Pressable onPress={() => setSearchFilters({ query: '' })}>
                    <X size={16} color={colors.muted} />
                  </Pressable>
                ) : null}
              </View>

              <Pressable
                onPress={() => setFilterSheetOpen(true)}
                accessibilityRole="button"
                accessibilityLabel="Open advanced filters"
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: 14,
                  backgroundColor:
                    activeFilterCount > 0 ? colors.purple : colors.surface,
                  borderWidth: 1,
                  borderColor:
                    activeFilterCount > 0 ? colors.purple : colors.border,
                  alignItems: 'center',
                  justifyContent: 'center',
                  position: 'relative',
                }}
              >
                <SlidersHorizontal
                  size={19}
                  color={
                    activeFilterCount > 0
                      ? colors.isDark
                        ? '#120A16'
                        : '#FFFFFF'
                      : colors.purple
                  }
                />
                {activeFilterCount > 0 ? (
                  <View
                    style={{
                      position: 'absolute',
                      top: -5,
                      right: -5,
                      minWidth: 18,
                      height: 18,
                      borderRadius: 99,
                      backgroundColor: colors.rose,
                      alignItems: 'center',
                      justifyContent: 'center',
                      paddingHorizontal: 4,
                    }}
                  >
                    <SaathText variant="caption" color="#FFFFFF" style={{ fontSize: 10 }}>
                      {activeFilterCount}
                    </SaathText>
                  </View>
                ) : null}
              </Pressable>
            </View>

            {/* Quick Religion Chips */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 8, paddingBottom: 14 }}
            >
              {['All', ...RELIGION_OPTIONS].map((rel) => {
                const active = filters.religion === rel;
                return (
                  <Pressable
                    key={rel}
                    onPress={() => setSearchFilters({ religion: rel })}
                    style={{
                      paddingHorizontal: 14,
                      paddingVertical: 7,
                      borderRadius: 99,
                      borderWidth: 1,
                      borderColor: active ? colors.rose : colors.border,
                      backgroundColor: active ? colors.rose : colors.surface,
                    }}
                  >
                    <SaathText
                      variant="caption"
                      color={active ? '#FFFFFF' : colors.ink}
                      style={{ fontSize: 13.5 }}
                    >
                      {rel === 'All' ? 'All Communities' : rel}
                    </SaathText>
                  </Pressable>
                );
              })}
            </ScrollView>

            <SaathText variant="caption" style={{ marginBottom: 10 }}>
              Showing {results.length} matching {results.length === 1 ? 'profile' : 'profiles'}
            </SaathText>
          </View>
        }
        renderItem={({ item }) => (
          <MatchCard
            profile={item}
            matchPercentage={item.matchPercentage}
            isShortlisted={shortlistedIds.includes(item.id)}
            interestSent={sentIds.has(item.id)}
            onPressDetails={() => router.push(`/profile/${item.id}`)}
            onPressShortlist={() => toggleShortlist(item.id)}
            onPressSendInterest={() => sendInterest(item.id)}
          />
        )}
        ListEmptyComponent={
          <View
            style={{
              backgroundColor: colors.surface,
              borderRadius: 20,
              padding: 24,
              alignItems: 'center',
              borderWidth: 1,
              borderColor: colors.border,
              marginTop: 10,
            }}
          >
            <SaathText variant="h3" style={{ marginBottom: 6 }}>
              No profiles matched
            </SaathText>
            <SaathText
              variant="muted"
              style={{ textAlign: 'center', marginBottom: 16 }}
            >
              Try broadening your age, city, height, or religion filters.
            </SaathText>
            <SaathButton label="Clear All Filters" onPress={resetSearchFilters} />
          </View>
        }
      />

      <FilterBottomSheet
        visible={filterSheetOpen}
        onClose={() => setFilterSheetOpen(false)}
        filters={filters}
        onApply={(next) => setSearchFilters(next)}
        onClear={resetSearchFilters}
      />
    </ScreenContainer>
  );
}
