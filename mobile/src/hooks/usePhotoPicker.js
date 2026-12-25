import { useState } from 'react';
import * as ImagePicker from 'expo-image-picker';
import { useAppStore } from '@/store/useAppStore';
import { profileService } from '@/services/profile.service';
export function usePhotoPicker() {
    const [picking, setPicking] = useState(false);
    const showToast = useAppStore((s) => s.showToast);
    const pickFromLibrary = async () => {
        try {
            setPicking(true);
            const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
            if (!permission.granted) {
                showToast('Please allow photo library permission to select a profile photo');
                return null;
            }
            const result = await ImagePicker.launchImageLibraryAsync({
                mediaTypes: ['images'],
                allowsEditing: true,
                aspect: [3, 4],
                quality: 0.8,
            });
            if (result.canceled || !result.assets?.[0]?.uri) {
                return null;
            }
            const localUri = result.assets[0].uri;
            try {
                const uploaded = await profileService.uploadDemoPhoto(localUri);
                return uploaded?.success && uploaded?.data?.url ? uploaded.data.url : localUri;
            }
            catch {
                return localUri;
            }
        }
        catch {
            showToast('Could not open photo library');
            return null;
        }
        finally {
            setPicking(false);
        }
    };
    const takePhoto = async () => {
        try {
            setPicking(true);
            const permission = await ImagePicker.requestCameraPermissionsAsync();
            if (!permission.granted) {
                showToast('Please allow camera permission to capture a photo');
                return null;
            }
            const result = await ImagePicker.launchCameraAsync({
                allowsEditing: true,
                aspect: [3, 4],
                quality: 0.8,
            });
            if (result.canceled || !result.assets?.[0]?.uri) {
                return null;
            }
            const localUri = result.assets[0].uri;
            try {
                const uploaded = await profileService.uploadDemoPhoto(localUri);
                return uploaded?.success && uploaded?.data?.url ? uploaded.data.url : localUri;
            }
            catch {
                return localUri;
            }
        }
        catch {
            showToast('Camera is unavailable on this device');
            return null;
        }
        finally {
            setPicking(false);
        }
    };
    return { picking, pickFromLibrary, takePhoto };
}
