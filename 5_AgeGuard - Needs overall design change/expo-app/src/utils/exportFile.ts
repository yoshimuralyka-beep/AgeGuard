import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Share } from 'react-native';

export async function exportTextFile(
  filename: string,
  content: string,
  mimeType: string
): Promise<'shared' | 'text-shared'> {
  try {
    const file = new File(Paths.cache, filename);
    if (!file.exists) {
      file.create({ intermediates: true, overwrite: true });
    }
    await file.write(content);

    const canShareFile = await Sharing.isAvailableAsync();
    if (canShareFile) {
      await Sharing.shareAsync(file.uri, {
        mimeType,
        dialogTitle: filename,
        UTI:
          mimeType === 'text/csv'
            ? 'public.comma-separated-values-text'
            : 'public.json',
      });
      return 'shared';
    }
  } catch (err) {
    // Attempt plain text system share before failing so users on simulators still get output
    try {
      await Share.share({
        title: filename,
        message: content,
      });
      return 'text-shared';
    } catch {
      throw err instanceof Error ? err : new Error('Failed to export file');
    }
  }

  await Share.share({
    title: filename,
    message: content,
  });
  return 'text-shared';
}
