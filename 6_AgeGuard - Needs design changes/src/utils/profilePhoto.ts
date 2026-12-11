export interface PickPhotoResult {
  ok: boolean;
  uri?: string;
  error?: string;
}

export function compressImageFileToDataUrl(file: File): Promise<PickPhotoResult> {
  return new Promise((resolve) => {
    if (!file.type || !file.type.startsWith('image/')) {
      resolve({
        ok: false,
        error: 'Please choose an image file (JPG, PNG, or WebP).',
      });
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      resolve({
        ok: false,
        error: 'Photo is too large. Please pick an image smaller than 10 MB.',
      });
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => {
      resolve({
        ok: false,
        error: 'Unable to read the selected photo. Please try another file.',
      });
    };
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) {
        resolve({
          ok: false,
          error: 'Unable to process the selected photo.',
        });
        return;
      }

      const img = new Image();
      img.onerror = () => {
        resolve({
          ok: false,
          error: 'This image could not be decoded. Please try a JPG or PNG photo.',
        });
      };
      img.onload = () => {
        try {
          const targetSize = 240;
          const canvas = document.createElement('canvas');
          canvas.width = targetSize;
          canvas.height = targetSize;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve({ ok: true, uri: dataUrl });
            return;
          }

          const minSide = Math.min(img.width, img.height);
          const sx = Math.max(0, (img.width - minSide) / 2);
          const sy = Math.max(0, (img.height - minSide) / 2);

          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, targetSize, targetSize);
          ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, targetSize, targetSize);

          const compressed = canvas.toDataURL('image/jpeg', 0.78);
          resolve({ ok: true, uri: compressed });
        } catch {
          resolve({ ok: true, uri: dataUrl });
        }
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}
