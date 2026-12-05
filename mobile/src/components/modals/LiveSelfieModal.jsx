import React, { useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CameraView, useCameraPermissions } from 'expo-camera';
import {
  Check,
  RefreshCw,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react-native';
import { SaathButton } from '@/components/common/SaathButton';
import { SaathText } from '@/components/common/SaathText';
import { FONT_FAMILIES } from '@/theme/typography';

export const SELFIE_FILTERS = [
  {
    id: 'Natural',
    label: 'Natural',
    swatch: '#FFFFFF',
    overlayColor: 'transparent',
    borderColor: 'rgba(255,255,255,0.45)',
    badge: null,
  },
  {
    id: 'Golden Hour',
    label: 'Golden Hour',
    swatch: '#F59E0B',
    overlayColor: 'rgba(245, 158, 11, 0.22)',
    borderColor: '#F2B53A',
    badge: '✨ Golden Glow',
  },
  {
    id: 'Rose Blush',
    label: 'Rose Blush',
    swatch: '#EC4899',
    overlayColor: 'rgba(236, 72, 153, 0.20)',
    borderColor: '#FF6FA5',
    badge: '🌸 Rose Blush',
  },
  {
    id: 'Royal Plum',
    label: 'Royal Plum',
    swatch: '#8B5CF6',
    overlayColor: 'rgba(109, 40, 217, 0.20)',
    borderColor: '#D9A8EE',
    badge: '💜 Laventra',
  },
  {
    id: 'Warm Peach',
    label: 'Warm Peach',
    swatch: '#FB923C',
    overlayColor: 'rgba(251, 146, 60, 0.19)',
    borderColor: '#FDBA74',
    badge: '☀️ Soft Peach',
  },
  {
    id: 'Cool Mist',
    label: 'Cool Mist',
    swatch: '#38BDF8',
    overlayColor: 'rgba(56, 189, 248, 0.17)',
    borderColor: '#7DD3FC',
    badge: '❄️ Crisp Cool',
  },
  {
    id: 'Vintage Mono',
    label: 'Mono',
    swatch: '#64748B',
    overlayColor: 'rgba(20, 20, 28, 0.34)',
    borderColor: '#CBD5E1',
    badge: '🎬 Classic',
  },
];

export function LiveSelfieModal({ visible, onClose, onCapture }) {
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef(null);

  const [facing, setFacing] = useState('front');
  const [selectedFilter, setSelectedFilter] = useState(SELFIE_FILTERS[0]);
  const [sparkleFrame, setSparkleFrame] = useState(true);
  const [capturing, setCapturing] = useState(false);
  const [capturedUri, setCapturedUri] = useState(null);

  const handleCapture = async () => {
    if (!cameraRef.current || capturing) return;
    setCapturing(true);
    try {
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.85,
        skipProcessing: false,
      });
      if (photo?.uri) {
        setCapturedUri(photo.uri);
      }
    } finally {
      setCapturing(false);
    }
  };

  const handleConfirm = () => {
    if (!capturedUri) return;
    onCapture({
      uri: capturedUri,
      filterName: selectedFilter.id,
      overlayColor: selectedFilter.overlayColor,
    });
    setCapturedUri(null);
    onClose();
  };

  const handleResetAndClose = () => {
    setCapturedUri(null);
    onClose();
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      statusBarTranslucent
      onRequestClose={handleResetAndClose}
    >
      <SafeAreaView style={{ flex: 1, backgroundColor: '#120A16' }}>
        {/* Top Bar */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingHorizontal: 16,
            paddingVertical: 10,
          }}
        >
          <Pressable
            onPress={handleResetAndClose}
            accessibilityLabel="Close camera"
            style={{
              width: 40,
              height: 40,
              borderRadius: 20,
              backgroundColor: 'rgba(255,255,255,0.14)',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <X size={20} color="#FFFFFF" />
          </Pressable>

          <View style={{ alignItems: 'center' }}>
            <SaathText variant="bodySemibold" color="#FFFFFF">
              Live Selfie Verification
            </SaathText>
            <SaathText variant="caption" color="rgba(255,255,255,0.72)">
              {selectedFilter.id} Filter
            </SaathText>
          </View>

          <Pressable
            onPress={() => setSparkleFrame((s) => !s)}
            accessibilityLabel="Toggle Laventra frame"
            style={{
              width: 40,
              height: 40,
              borderRadius: 20,
              backgroundColor: sparkleFrame
                ? 'rgba(232, 163, 23, 0.25)'
                : 'rgba(255,255,255,0.14)',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Sparkles size={18} color={sparkleFrame ? '#F2B53A' : '#FFFFFF'} />
          </Pressable>
        </View>

        {/* Camera / Preview Viewport */}
        {!permission ? (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
            <ActivityIndicator color="#FF6FA5" size="large" />
          </View>
        ) : !permission.granted ? (
          <View
            style={{
              flex: 1,
              alignItems: 'center',
              justifyContent: 'center',
              paddingHorizontal: 28,
            }}
          >
            <SaathText
              variant="h2"
              color="#FFFFFF"
              style={{ textAlign: 'center', marginBottom: 8 }}
            >
              Camera Permission Required
            </SaathText>
            <SaathText
              variant="muted"
              color="rgba(255,255,255,0.75)"
              style={{ textAlign: 'center', marginBottom: 20 }}
            >
              Live selfie verification helps keep Laventra safe and authentic for every family.
            </SaathText>
            <SaathButton label="Allow Camera Access" onPress={requestPermission} />
          </View>
        ) : capturedUri ? (
          <View style={{ flex: 1, paddingHorizontal: 16, paddingBottom: 16 }}>
            <View
              style={{
                flex: 1,
                borderRadius: 26,
                overflow: 'hidden',
                position: 'relative',
                borderWidth: 2,
                borderColor: selectedFilter.borderColor,
              }}
            >
              <Image
                source={{ uri: capturedUri }}
                resizeMode="cover"
                style={{ width: '100%', height: '100%' }}
              />
              {selectedFilter.overlayColor !== 'transparent' ? (
                <View
                  pointerEvents="none"
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    backgroundColor: selectedFilter.overlayColor,
                  }}
                />
              ) : null}
              {sparkleFrame && selectedFilter.badge ? (
                <View
                  style={{
                    position: 'absolute',
                    top: 16,
                    alignSelf: 'center',
                    backgroundColor: 'rgba(18, 10, 22, 0.62)',
                    paddingHorizontal: 14,
                    paddingVertical: 6,
                    borderRadius: 99,
                  }}
                >
                  <Text
                    style={{
                      fontFamily: FONT_FAMILIES.semibold,
                      fontSize: 13,
                      color: '#FFFFFF',
                    }}
                  >
                    {selectedFilter.badge}
                  </Text>
                </View>
              ) : null}
            </View>

            {/* Allow changing filter on captured selfie too */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 12, paddingVertical: 14, paddingHorizontal: 4 }}
            >
              {SELFIE_FILTERS.map((f) => {
                const active = selectedFilter.id === f.id;
                return (
                  <Pressable
                    key={f.id}
                    onPress={() => setSelectedFilter(f)}
                    style={{ alignItems: 'center', gap: 4 }}
                  >
                    <View
                      style={{
                        width: 46,
                        height: 46,
                        borderRadius: 23,
                        backgroundColor: f.swatch,
                        borderWidth: active ? 3 : 1.5,
                        borderColor: active ? '#FF6FA5' : 'rgba(255,255,255,0.35)',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      {active ? <Check size={16} color="#120A16" /> : null}
                    </View>
                    <Text
                      style={{
                        fontFamily: active ? FONT_FAMILIES.semibold : FONT_FAMILIES.sans,
                        fontSize: 11.5,
                        color: active ? '#FF6FA5' : 'rgba(255,255,255,0.78)',
                      }}
                    >
                      {f.label}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <View style={{ flexDirection: 'row', gap: 12 }}>
              <View style={{ flex: 1 }}>
                <SaathButton
                  label="Retake"
                  variant="ghost"
                  leftIcon={<RotateCcw size={16} color="#4A1D5C" />}
                  onPress={() => setCapturedUri(null)}
                />
              </View>
              <View style={{ flex: 1.5 }}>
                <SaathButton
                  label="Use Live Selfie"
                  leftIcon={<Check size={16} color="#FFFFFF" />}
                  onPress={handleConfirm}
                />
              </View>
            </View>
          </View>
        ) : (
          <View style={{ flex: 1, paddingHorizontal: 14, paddingBottom: 14 }}>
            <View
              style={{
                flex: 1,
                borderRadius: 28,
                overflow: 'hidden',
                position: 'relative',
                borderWidth: 2,
                borderColor: selectedFilter.borderColor,
              }}
            >
              <CameraView
                ref={cameraRef}
                facing={facing}
                style={{ flex: 1 }}
              />

              {/* Live Snapchat-style Color Filter Overlay */}
              {selectedFilter.overlayColor !== 'transparent' ? (
                <View
                  pointerEvents="none"
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    backgroundColor: selectedFilter.overlayColor,
                  }}
                />
              ) : null}

              {/* Oval Face Framing Guide */}
              <View
                pointerEvents="none"
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <View
                  style={{
                    width: 220,
                    height: 290,
                    borderRadius: 145,
                    borderWidth: 2,
                    borderStyle: 'dashed',
                    borderColor: 'rgba(255,255,255,0.68)',
                  }}
                />
              </View>

              {sparkleFrame ? (
                <View
                  pointerEvents="none"
                  style={{
                    position: 'absolute',
                    top: 16,
                    alignSelf: 'center',
                    backgroundColor: 'rgba(18, 10, 22, 0.58)',
                    paddingHorizontal: 14,
                    paddingVertical: 6,
                    borderRadius: 99,
                  }}
                >
                  <Text
                    style={{
                      fontFamily: FONT_FAMILIES.medium,
                      fontSize: 12.5,
                      color: '#FFFFFF',
                    }}
                  >
                    {selectedFilter.badge || 'Align your face inside the oval'}
                  </Text>
                </View>
              ) : null}
            </View>

            {/* Snapchat-style Horizontal Lens / Filter Carousel */}
            <View style={{ paddingTop: 14, paddingBottom: 8 }}>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 14, paddingHorizontal: 10 }}
              >
                {SELFIE_FILTERS.map((f) => {
                  const active = selectedFilter.id === f.id;
                  return (
                    <Pressable
                      key={f.id}
                      onPress={() => setSelectedFilter(f)}
                      style={{ alignItems: 'center', gap: 5 }}
                    >
                      <View
                        style={{
                          width: active ? 56 : 48,
                          height: active ? 56 : 48,
                          borderRadius: 28,
                          backgroundColor: f.swatch,
                          borderWidth: active ? 3.5 : 1.5,
                          borderColor: active ? '#FF6FA5' : 'rgba(255,255,255,0.45)',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        {active ? <Sparkles size={18} color="#120A16" /> : null}
                      </View>
                      <Text
                        style={{
                          fontFamily: active ? FONT_FAMILIES.semibold : FONT_FAMILIES.sans,
                          fontSize: 11.5,
                          color: active ? '#FF6FA5' : 'rgba(255,255,255,0.78)',
                        }}
                      >
                        {f.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>

            {/* Shutter Row */}
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-around',
                paddingTop: 6,
                paddingBottom: 6,
              }}
            >
              <View style={{ width: 46 }} />

              <Pressable
                onPress={handleCapture}
                disabled={capturing}
                accessibilityRole="button"
                accessibilityLabel="Capture live selfie"
                style={{
                  width: 78,
                  height: 78,
                  borderRadius: 39,
                  borderWidth: 4,
                  borderColor: '#FFFFFF',
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: 'rgba(255,255,255,0.18)',
                }}
              >
                {capturing ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <View
                    style={{
                      width: 60,
                      height: 60,
                      borderRadius: 30,
                      backgroundColor: '#FF6FA5',
                    }}
                  />
                )}
              </Pressable>

              <Pressable
                onPress={() =>
                  setFacing((prev) => (prev === 'front' ? 'back' : 'front'))
                }
                accessibilityRole="button"
                accessibilityLabel="Flip camera"
                style={{
                  width: 46,
                  height: 46,
                  borderRadius: 23,
                  backgroundColor: 'rgba(255,255,255,0.16)',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <RefreshCw size={20} color="#FFFFFF" />
              </Pressable>
            </View>
          </View>
        )}
      </SafeAreaView>
    </Modal>
  );
}
