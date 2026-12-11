import * as ImagePicker from 'expo-image-picker';

export interface PickPhotoResult {
  ok: boolean;
  uri?: string;
  canceled?: boolean;
  denied?: boolean;
  error?: string;
}

export async function pickChildProfilePhoto(
  source: 'gallery' | 'camera' = 'gallery'
): Promise<PickPhotoResult> {
  try {
    if (source === 'camera') {
      const cameraPerm = await ImagePicker.requestCameraPermissionsAsync();
      if (!cameraPerm.granted) {
        return {
          ok: false,
          denied: true,
          error:
            'Camera access is turned off. Please allow camera access in your phone Settings, or choose a photo from your gallery.',
        };
      }

      const cameraResult = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.35,
      });

      if (cameraResult.canceled || !cameraResult.assets || cameraResult.assets.length === 0) {
        return { ok: false, canceled: true };
      }

      const photo = cameraResult.assets[0];
      if (!photo?.uri) {
        return {
          ok: false,
          error: 'Unable to read the captured photo. Please try again.',
        };
      }

      return { ok: true, uri: photo.uri };
    }

    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      return {
        ok: false,
        denied: true,
        error:
          'Photo library access is turned off. Please allow access in your phone Settings, or continue with the default avatar.',
      };
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.35,
    });

    if (result.canceled || !result.assets || result.assets.length === 0) {
      return { ok: false, canceled: true };
    }

    const asset = result.assets[0];
    if (!asset?.uri) {
      return {
        ok: false,
        error: 'Unable to read the selected photo. Please try a different image.',
      };
    }

    return { ok: true, uri: asset.uri };
  } catch {
    return {
      ok: false,
      error:
        source === 'camera'
          ? 'Could not open the camera right now. Please try choosing from your gallery.'
          : 'Could not open the photo picker right now. Please try again.',
    };
  }
}
