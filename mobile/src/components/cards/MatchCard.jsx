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
            paddingHorizontal: 18,
            paddingBottom: 18,
          }}
        >
          {/* Badges Row + Info (i) Button */}
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: 8,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 5,
                  backgroundColor: 'rgba(22, 12, 18, 0.84)',
                  borderWidth: 1,
                  borderColor: 'rgba(255,255,255,0.16)',
                  paddingHorizontal: 10,
                  paddingVertical: 4,
                  borderRadius: 99,
                }}
              >
                <Sparkles size={11} color="#FFFFFF" />
                <SaathText variant="caption" color="#FFFFFF" style={{ fontWeight: '700' }}>
                  {matchPercentage}% Match
                </SaathText>
              </View>

              {profile.verified ? (
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 4,
                    backgroundColor: 'rgba(46, 33, 8, 0.88)',
                    borderWidth: 1,
                    borderColor: 'rgba(245, 184, 46, 0.6)',
                    paddingHorizontal: 10,
                    paddingVertical: 4,
                    borderRadius: 99,
                  }}
                >
                  <CheckCircle2 size={11} color="#FAD068" />
                  <SaathText variant="caption" color="#FAD068" style={{ fontWeight: '700' }}>
                    Verified
                  </SaathText>
                </View>
              ) : null}
            </View>

            <Pressable
              onPress={onPressDetails}
              accessibilityRole="button"
              accessibilityLabel={`View ${profile.name} full profile`}
              style={{
                width: 36,
                height: 36,
                borderRadius: 18,
                backgroundColor: 'rgba(255,255,255,0.2)',
                borderWidth: 1,
                borderColor: 'rgba(255,255,255,0.24)',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Info size={18} color="#FFFFFF" />
            </Pressable>
          </View>

          {/* Name & Age */}
          <Pressable onPress={onPressDetails}>
            <SaathText
              variant="h1"
              color="#FFFFFF"
              style={{ fontSize: 27, lineHeight: 33, fontWeight: '800' }}
              numberOfLines={1}
            >
              {profile.name}, {profile.age}
            </SaathText>

            {/* Profession & City */}
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 12,
                marginTop: 5,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                <Briefcase size={13} color="#F5B82E" />
                <SaathText variant="caption" color="#F3E8EE" style={{ fontSize: 13 }}>
                  {profile.profession || 'Professional'}
                </SaathText>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <MapPin size={13} color="#F5B82E" />
                <SaathText variant="caption" color="#F3E8EE" style={{ fontSize: 13 }}>
                  {profile.city || 'India'}
                </SaathText>
              </View>
            </View>

            {/* Attribute Pills: Religion, Height, Education */}
            <View
              style={{
                flexDirection: 'row',
                flexWrap: 'wrap',
                gap: 7,
                marginTop: 10,
              }}
            >
              {[profile.religion, profile.height, profile.education]
                .filter(Boolean)
                .map((tag) => (
                  <View
                    key={String(tag)}
                    style={{
                      backgroundColor: 'rgba(255,255,255,0.16)',
                      paddingHorizontal: 11,
                      paddingVertical: 5,
                      borderRadius: 99,
                    }}
                  >
                    <SaathText
                      variant="caption"
                      color="#FFFFFF"
                      style={{ fontSize: 11.5, fontWeight: '600' }}
                    >
                      {tag}
                    </SaathText>
                  </View>
                ))}
            </View>
          </Pressable>
        </LinearGradient>
      </View>

      {/* Circular Action Dock Below Card (Rewind, Pass, Like, Super Like, Chat) */}
      {!hideActions ? (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 11,
            marginTop: 10,
          }}
        >
        <Pressable
          onPress={onPressRewind || onPressDetails}
          accessibilityLabel="Rewind or view profile"
          style={{
            width: 44,
            height: 44,
            borderRadius: 22,
            backgroundColor: dockBg,
            borderWidth: 1,
            borderColor: 'rgba(245, 184, 46, 0.32)',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <RotateCcw size={18} color="#F5B82E" />
        </Pressable>

        <Pressable
          onPress={onPressSkip}
          accessibilityLabel="Skip profile"
          style={{
            width: 50,
            height: 50,
            borderRadius: 25,
            backgroundColor: dockBg,
            borderWidth: 1,
            borderColor: dockBorder,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <X size={21} color="#E12F77" />
        </Pressable>

        <Pressable
          onPress={onPressShortlist}
          accessibilityLabel={isShortlisted ? 'Remove from liked' : 'Like profile'}
          style={{
            width: 50,
            height: 50,
            borderRadius: 25,
            backgroundColor: dockBg,
            borderWidth: 1,
            borderColor: isShortlisted ? '#E12F77' : dockBorder,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Heart
            size={20}
            color="#E12F77"
            fill={isShortlisted ? '#E12F77' : 'transparent'}
          />
        </Pressable>

        <Pressable
          onPress={onPressSuperLike || onPressSendInterest}
          accessibilityLabel="Super Like"
          style={{
            width: 50,
            height: 50,
            borderRadius: 25,
            backgroundColor: 'rgba(245, 184, 46, 0.16)',
            borderWidth: 1,
            borderColor: 'rgba(245, 184, 46, 0.55)',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Star size={20} color="#F5B82E" fill="#F5B82E" />
        </Pressable>

        <Pressable
          onPress={onPressChat || onPressSendInterest}
          accessibilityLabel={interestSent ? 'Open chat' : 'Connect & chat'}
          style={{
            width: 54,
            height: 54,
            borderRadius: 27,
            backgroundColor: '#C81D63',
            alignItems: 'center',
            justifyContent: 'center',
            shadowColor: '#C81D63',
            shadowOpacity: 0.35,
            shadowRadius: 10,
            shadowOffset: { width: 0, height: 4 },
            elevation: 6,
          }}
        >
          <MessageCircle size={22} color="#FFFFFF" />
        </Pressable>
        </View>
      ) : null}
    </View>
  );
}
