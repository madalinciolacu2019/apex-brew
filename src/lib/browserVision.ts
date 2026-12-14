/**
 * Client-Side Browser Computer Vision & Image Pre-processing Helper
 * Compresses images for smooth transmission and extracts real-time pixel telemetry.
 */

export interface ClientImageAnalysis {
  base64: string;
  width: number;
  height: number;
  aspectRatio: string;
  dominantColor: string;
  brightness: number;
  edgeDensity: number;
  detectedCategory: string;
  fileName: string;
  mimeType: string;
}

export async function processClientImage(file: File): Promise<ClientImageAnalysis> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        try {
          const originalWidth = img.naturalWidth || img.width;
          const originalHeight = img.naturalHeight || img.height;

          // Max dimension 1024px to prevent large payloads
          const maxDim = 1024;
          let targetWidth = originalWidth;
          let targetHeight = originalHeight;
          if (targetWidth > maxDim || targetHeight > maxDim) {
            if (targetWidth > targetHeight) {
              targetHeight = Math.round((targetHeight * maxDim) / targetWidth);
              targetWidth = maxDim;
            } else {
              targetWidth = Math.round((targetWidth * maxDim) / targetHeight);
              targetHeight = maxDim;
            }
          }

          // Render to canvas
          const canvas = document.createElement('canvas');
          canvas.width = targetWidth;
          canvas.height = targetHeight;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve({
              base64: e.target?.result as string,
              width: originalWidth,
              height: originalHeight,
              aspectRatio: originalWidth > originalHeight ? 'Landscape' : 'Portrait',
              dominantColor: '#E10600',
              brightness: 128,
              edgeDensity: 0.1,
              detectedCategory: 'general',
              fileName: file.name,
              mimeType: file.type || 'image/jpeg',
            });
            return;
          }

          ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
          const compressedBase64 = canvas.toDataURL(file.type || 'image/jpeg', 0.85);

          // Downsample to 48x48 for fast pixel telemetry
          const sampleCanvas = document.createElement('canvas');
          sampleCanvas.width = 48;
          sampleCanvas.height = 48;
          const sCtx = sampleCanvas.getContext('2d');
          let dominantColor = '#E10600';
          let brightness = 128;
          let edgeDensity = 0.1;
          let detectedCategory = 'general';

          if (sCtx) {
            sCtx.drawImage(canvas, 0, 0, 48, 48);
            const imgData = sCtx.getImageData(0, 0, 48, 48).data;
            let rSum = 0, gSum = 0, bSum = 0, lumSum = 0;
            let prevLum = 0;
            let edgeTransitions = 0;

            for (let i = 0; i < imgData.length; i += 4) {
              const r = imgData[i];
              const g = imgData[i + 1];
              const b = imgData[i + 2];
              const lum = 0.299 * r + 0.587 * g + 0.114 * b;
              rSum += r;
              gSum += g;
              bSum += b;
              lumSum += lum;

              if (i > 0 && Math.abs(lum - prevLum) > 40) {
                edgeTransitions++;
              }
              prevLum = lum;
            }

            const totalPixels = 48 * 48;
            const avgR = Math.round(rSum / totalPixels);
            const avgG = Math.round(gSum / totalPixels);
            const avgB = Math.round(bSum / totalPixels);
            brightness = Math.round(lumSum / totalPixels);
            edgeDensity = Number((edgeTransitions / totalPixels).toFixed(3));

            const toHex = (n: number) => n.toString(16).padStart(2, '0').toUpperCase();
            dominantColor = `#${toHex(avgR)}${toHex(avgG)}${toHex(avgB)}`;

            // Heuristic categorization based on pixel physics
            const lowerName = file.name.toLowerCase();
            if (/\b(car|f1|race|ferrari|auto|track)\b/.test(lowerName) || (avgR > 140 && avgG < 80 && avgB < 80)) {
              detectedCategory = 'motorsport';
            } else if (/\b(coffee|latte|espresso|cup|brew)\b/.test(lowerName) || (avgR > 100 && avgG > 60 && avgB < 60 && avgR > avgB * 1.5)) {
              detectedCategory = 'coffee';
            } else if (/\b(math|equation|paper|doc|calc)\b/.test(lowerName) || (edgeDensity > 0.35 && (brightness > 180 || brightness < 60))) {
              detectedCategory = 'math';
            } else if (/\b(dog|cat|pet)\b/.test(lowerName)) {
              detectedCategory = 'animal';
            } else if (/\b(portrait|face|selfie)\b/.test(lowerName)) {
              detectedCategory = 'portrait';
            } else if (avgG > avgR && avgG > avgB) {
              detectedCategory = 'landscape';
            }
          }

          resolve({
            base64: compressedBase64,
            width: originalWidth,
            height: originalHeight,
            aspectRatio: originalWidth > originalHeight ? 'Landscape' : originalWidth < originalHeight ? 'Portrait' : 'Square',
            dominantColor,
            brightness,
            edgeDensity,
            detectedCategory,
            fileName: file.name,
            mimeType: file.type || 'image/jpeg',
          });
        } catch (err) {
          reject(err);
        }
      };
      img.onerror = reject;
      img.src = e.target?.result as string;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
