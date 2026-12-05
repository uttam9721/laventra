import React from 'react';
import { Pressable, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Briefcase, GraduationCap, Heart, MapPin, Ruler, Send, X, } from 'lucide-react-native';
import { useAppTheme } from '@/theme/ThemeProvider';
import { MatchBadge, VerifiedBadge } from '../common/Badge';
import { SaathButton } from '../common/SaathButton';
import { SaathImage } from '../common/SaathImage';
import { SaathText } from '../common/SaathText';
export function MatchCard({ profile, matchPercentage, isShortlisted, interestSent, onPressDetails, onPressShortlist, onPressSkip, onPressSendInterest, compact = false, }) {
    const { colors } = useAppTheme();
    return (<View style={{
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.border,
            borderRadius: 22,
            overflow: 'hidden',
            marginBottom: 16,
        }}>
      <Pressable onPress={onPressDetails} accessibilityRole="button" accessibilityLabel={`View ${profile.name} profile details`} style={{ height: compact ? 220 : 320, position: 'relative' }}>
        <SaathImage source={profile.photos[0]} fallbackName={profile.name} accentColor={profile.accentColor} initialsSize={58} style={{ width: '100%', height: '100%' }}/>

        <LinearGradient colors={['transparent', 'rgba(22, 9, 28, 0.72)']} style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            height: 92,
            justifyContent: 'flex-end',
            paddingHorizontal: 14,
            paddingBottom: 12,
        }}>
          <View style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
        }}>
            <MatchBadge percentage={matchPercentage}/>
            {profile.online ? (<View style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 5,
                backgroundColor: 'rgba(0,0,0,0.45)',
                paddingHorizontal: 9,
                paddingVertical: 3,
                borderRadius: 99,
            }}>
                <View style={{
                width: 7,
                height: 7,
                borderRadius: 99,
                backgroundColor: '#22C55E',
            }}/>
                <SaathText variant="caption" color="#FFFFFF">
                  Online
                </SaathText>
              </View>) : null}
          </View>
        </LinearGradient>

        {profile.verified ? (<View style={{ position: 'absolute', top: 12, right: 12 }}>
            <VerifiedBadge />
          </View>) : null}
      </Pressable>

      <Pressable onPress={onPressDetails} style={{ paddingHorizontal: 16, paddingTop: 14 }}>
        <View style={{
            flexDirection: 'row',
            alignItems: 'baseline',
            justifyContent: 'space-between',
            gap: 8,
        }}>
          <SaathText variant="h2" style={{ flex: 1 }}>
            {profile.name}, {profile.age}
          </SaathText>
          <SaathText variant="caption" color={colors.purple}>
            {profile.religion} · {profile.community}
          </SaathText>
        </View>

        <View style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            gap: 12,
            marginTop: 8,
        }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
            <MapPin size={14} color={colors.muted}/>
            <SaathText variant="muted">{profile.city}</SaathText>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
            <Ruler size={14} color={colors.muted}/>
            <SaathText variant="muted">{profile.height}</SaathText>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
            <Briefcase size={14} color={colors.muted}/>
            <SaathText variant="muted">{profile.profession}</SaathText>
          </View>
        </View>

        <View style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 5,
            marginTop: 4,
        }}>
          <GraduationCap size={14} color={colors.muted}/>
          <SaathText variant="muted" numberOfLines={1} style={{ flex: 1 }}>
            {profile.education}
          </SaathText>
        </View>

        <SaathText variant="body" numberOfLines={2} style={{ marginTop: 8, fontSize: 14.5, lineHeight: 20 }}>
          {profile.bio}
        </SaathText>
      </Pressable>

      <View style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
            padding: 16,
            paddingTop: 14,
        }}>
        {onPressSkip ? (<SaathButton label="Skip" variant="ghost" size="sm" fullWidth={false} onPress={onPressSkip} leftIcon={<X size={15} color={colors.purple}/>}/>) : (<SaathButton label="Details" variant="ghost" size="sm" fullWidth={false} onPress={onPressDetails}/>)}

        <Pressable onPress={onPressShortlist} accessibilityRole="button" accessibilityLabel={isShortlisted ? 'Remove from shortlist' : 'Add to shortlist'} style={{
            width: 42,
            height: 40,
            borderRadius: 12,
            backgroundColor: isShortlisted ? colors.rose : colors.soft,
            alignItems: 'center',
            justifyContent: 'center',
        }}>
          <Heart size={18} color={isShortlisted ? '#FFFFFF' : colors.purple} fill={isShortlisted ? '#FFFFFF' : 'transparent'}/>
        </Pressable>

        <View style={{ flex: 1 }}>
          <SaathButton label={interestSent ? 'Interest Sent' : 'Send Interest'} variant={interestSent ? 'muted' : 'primary'} size="sm" disabled={interestSent} onPress={onPressSendInterest} leftIcon={!interestSent ? <Send size={14} color="#FFFFFF"/> : undefined}/>
        </View>
      </View>
    </View>);
}
