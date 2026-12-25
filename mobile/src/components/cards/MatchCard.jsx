import React, { useState } from 'react';
import { Pressable, View, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import {
  Briefcase,
  CheckCircle2,
  Heart,
  Info,
  MapPin,
  MessageCircle,
  RotateCcw,
  Sparkles,
  Star,
  X,
} from 'lucide-react-native';
import { useAppTheme } from '@/theme/ThemeProvider';
import { SaathImage } from '../common/SaathImage';
import { SaathText } from '../common/SaathText';

export function MatchCard({
  profile,
  matchPercentage,
  isShortlisted,
  interestSent,
  onPressDetails,
  onPressShortlist,
  onPressSkip,
  onPressSendInterest,
  onPressSuperLike,
  onPressRewind,
  onPressChat,
  compact = false,
  fillHeight = false,
  hideActions = false,
}) {
  const { colors, isDark } = useAppTheme();
  const { height: screenHeight } = useWindowDimensions();
  const [photoIdx, setPhotoIdx] = useState(0);
  const cardHeight = compact
    ? 360
    : Math.min(440, Math.max(320, Math.round(screenHeight * 0.5)));

  const photos =
    Array.isArray(profile?.photos) && profile.photos.length > 0
      ? profile.photos
      : [profile?.photo].filter(Boolean);
  const safeIdx = Math.min(photoIdx, Math.max(0, photos.length - 1));
  const activePhoto = photos[safeIdx];

  const handlePhotoTap = (evt) => {
    if (photos.length <= 1) {
      onPressDetails?.();
      return;
    }
    const x = evt?.nativeEvent?.locationX ?? 160;
    if (x < 120) {
      setPhotoIdx((i) => (i > 0 ? i - 1 : photos.length - 1));
    } else {
      setPhotoIdx((i) => (i + 1) % photos.length);
    }
  };

  const dockBg = isDark ? '#23131E' : colors.surface;
  const dockBorder = isDark ? 'rgba(255,255,255,0.12)' : colors.border;

  return (
    <View style={fillHeight ? { flex: 1 } : { marginBottom: compact ? 16 : 0 }}>
      {/* Portrait Full-Bleed Card */}
      <View
        style={[
          {
            borderRadius: 24,
            overflow: 'hidden',
            borderWidth: 1,
            borderColor: isDark ? 'rgba(255,255,255,0.12)' : colors.border,
            backgroundColor: '#190D15',
            position: 'relative',
          },
          fillHeight ? { flex: 1 } : { height: cardHeight },
        ]}
      >
        <Pressable
          onPress={handlePhotoTap}
          accessibilityRole="button"
          accessibilityLabel={`Browse ${profile.name} photos`}
          style={{ width: '100%', height: '100%' }}
        >
          <SaathImage
            source={activePhoto}
            fallbackName={profile.name}
            accentColor={profile.accentColor}
            initialsSize={64}
            style={{ width: '100%', height: '100%' }}
          />
        </Pressable>

        {/* Top Story Progress Bars */}
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: 12,
            left: 14,
            right: 14,
            flexDirection: 'row',
            gap: 5,
          }}
        >
          {(photos.length > 0 ? photos : ['default']).map((_, i) => (
            <View
              key={i}
              style={{
                flex: 1,
                height: 3.5,
                borderRadius: 99,
                backgroundColor:
                  i === safeIdx ? '#FFFFFF' : 'rgba(255,255,255,0.35)',
              }}
            />
          ))}
        </View>

        {/* Bottom Dark Gradient Overlay with Info */}
        <LinearGradient
          colors={['transparent', 'rgba(14, 6, 11, 0.58)', 'rgba(12, 5, 9, 0.94)']}
          locations={[0.35, 0.68, 1]}
          pointerEvents="box-none"
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            paddingTop: 72,
            paddingHorizontal: 16,
            paddingBottom: 14,
          }}
        >
          {/* Name & Age + Inline Gold Verified Badge */}
          <Pressable onPress={onPressDetails}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <SaathText
                variant="h1"
                color="#FFFFFF"
                style={{ fontSize: 27, lineHeight: 33, fontWeight: '800', flexShrink: 1 }}
                numberOfLines={1}
              >
                {profile.name}, {profile.age}
              </SaathText>
              {profile.verified ? (
                <View
                  style={{
                    width: 22,
                    height: 22,
                    borderRadius: 11,
                    backgroundColor: '#F5B82E',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <CheckCircle2 size={14} color="#1E1018" />
                </View>
              ) : null}
            </View>

            {/* Profession & City */}
            <SaathText
              variant="caption"
              color="#F3E8EE"
              style={{ fontSize: 13.5, marginTop: 3 }}
              numberOfLines={1}
            >
              {profile.profession || 'Professional'} · {profile.city || 'India'}
            </SaathText>

            {/* Religion · Height · Education */}
            <SaathText
              variant="caption"
              color="rgba(243,232,238,0.78)"
              style={{ fontSize: 12.5, marginTop: 2 }}
              numberOfLines={1}
            >
              {[profile.religion, profile.height, profile.education]
                .filter(Boolean)
                .join(' · ')}
            </SaathText>
          </Pressable>

          {/* Frosted Match Score Card + Info (i) Button */}
          <Pressable
            onPress={onPressDetails}
            style={{
              marginTop: 12,
              borderRadius: 18,
              backgroundColor: 'rgba(30, 18, 25, 0.82)',
              borderWidth: 1,
              borderColor: 'rgba(255,255,255,0.14)',
              paddingHorizontal: 14,
              paddingVertical: 11,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
              <SaathText
                variant="h2"
                color="#F43F7B"
                style={{ fontSize: 22, fontWeight: '800' }}
              >
                {matchPercentage}%
              </SaathText>
              <View style={{ flex: 1 }}>
                <SaathText variant="bodySemibold" color="#FFFFFF" style={{ fontSize: 13 }}>
                  Match score
                </SaathText>
                <SaathText
                  variant="caption"
                  color="rgba(243,232,238,0.72)"
                  style={{ fontSize: 11.5 }}
                  numberOfLines={1}
                >
                  {profile.sameLocation ? 'Same location · ' : ''}
                  {[profile.community, profile.motherTongue].filter(Boolean).join(' · ') || 'Shared values & goals'}
                </SaathText>
              </View>
            </View>
            <View
              style={{
                width: 34,
                height: 34,
                borderRadius: 17,
                backgroundColor: 'rgba(255,255,255,0.16)',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Info size={16} color="#FFFFFF" />
            </View>
          </Pressable>
        </LinearGradient>
      </View>

      {/* 4 Circular Action Buttons Dock (Rewind, Pass, Like, Super Like) */}
      {!hideActions ? (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 14,
            marginTop: 12,
          }}
        >
          <Pressable
            onPress={onPressRewind || onPressDetails}
            accessibilityLabel="Rewind or view profile"
            style={{
              width: 46,
              height: 46,
              borderRadius: 23,
              backgroundColor: dockBg,
              borderWidth: 1,
              borderColor: 'rgba(245, 184, 46, 0.32)',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <RotateCcw size={19} color="#F5B82E" />
          </Pressable>

          <Pressable
            onPress={onPressSkip}
            accessibilityLabel="Skip profile"
            style={{
              width: 54,
              height: 54,
              borderRadius: 27,
              backgroundColor: dockBg,
              borderWidth: 1,
              borderColor: dockBorder,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <X size={23} color={colors.ink} />
          </Pressable>

          <Pressable
            onPress={onPressShortlist}
            accessibilityLabel={isShortlisted ? 'Remove from liked' : 'Like profile'}
            style={{
              width: 62,
              height: 62,
              borderRadius: 31,
              backgroundColor: '#E11D64',
              alignItems: 'center',
              justifyContent: 'center',
              shadowColor: '#E11D64',
              shadowOpacity: 0.38,
              shadowRadius: 12,
              shadowOffset: { width: 0, height: 5 },
              elevation: 6,
            }}
          >
            <Heart
              size={26}
              color="#FFFFFF"
              fill={isShortlisted ? '#FFFFFF' : '#FFFFFF'}
            />
          </Pressable>

          <Pressable
            onPress={onPressSuperLike || onPressSendInterest}
            accessibilityLabel="Super Like"
            style={{
              width: 54,
              height: 54,
              borderRadius: 27,
              backgroundColor: dockBg,
              borderWidth: 1,
              borderColor: 'rgba(245, 184, 46, 0.45)',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Sparkles size={22} color="#F5B82E" />
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}
