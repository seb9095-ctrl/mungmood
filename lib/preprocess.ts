const MEAN = [0.485, 0.456, 0.406];
const STD = [0.229, 0.224, 0.225];

export async function preprocessImage(file: File): Promise<Float32Array> {
  const bitmap = await createImageBitmap(file);

  try {
    // Resize: shorter side = 256
    const scale = 256 / Math.min(bitmap.width, bitmap.height);
    const resizedWidth = Math.round(bitmap.width * scale);
    const resizedHeight = Math.round(bitmap.height * scale);

    const resizedCanvas = document.createElement('canvas');
    resizedCanvas.width = resizedWidth;
    resizedCanvas.height = resizedHeight;

    const resizedContext = resizedCanvas.getContext('2d');
    if (!resizedContext) {
      throw new Error('Could not create resize canvas context');
    }

    resizedContext.drawImage(bitmap, 0, 0, resizedWidth, resizedHeight);

    // Center crop: 224 x 224
    const cropX = Math.floor((resizedWidth - 224) / 2);
    const cropY = Math.floor((resizedHeight - 224) / 2);

    const cropCanvas = document.createElement('canvas');
    cropCanvas.width = 224;
    cropCanvas.height = 224;

    const cropContext = cropCanvas.getContext('2d', {
      willReadFrequently: true,
    });

    if (!cropContext) {
      throw new Error('Could not create crop canvas context');
    }

    cropContext.drawImage(
      resizedCanvas,
      cropX, cropY, 224, 224,
      0, 0, 224, 224
    );

    const imageData = cropContext.getImageData(0, 0, 224, 224);
    const result = new Float32Array(3 * 224 * 224);

    // HWC RGB -> CHW, then normalize
    for (let y = 0; y < 224; y++) {
      for (let x = 0; x < 224; x++) {
        const pixelIndex = (y * 224 + x) * 4;
        const outputIndex = y * 224 + x;

        for (let c = 0; c < 3; c++) {
          const value = imageData.data[pixelIndex + c] / 255;
          result[c * 224 * 224 + outputIndex] =
            (value - MEAN[c]) / STD[c];
        }
      }
    }

    return result;
  } finally {
    bitmap.close();
  }
}
