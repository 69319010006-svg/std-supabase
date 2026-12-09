const MAX_SIZE_BYTES = 800 * 1024; // 800 KB

/**
 * Compresses an image file to a JPEG Blob with size <= 800 KB.
 */
export async function compressImageToBlob(file: File): Promise<Blob> {
  const img = await loadImage(file);

  let width = img.width;
  let height = img.height;

  const maxDim = 1280;
  if (width > maxDim || height > maxDim) {
    const ratio = Math.min(maxDim / width, maxDim / height);
    width = Math.round(width * ratio);
    height = Math.round(height * ratio);
  }

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('ไม่สามารถสร้าง Canvas สำหรับย่อรูปได้');

  let quality = 0.85;
  let blob: Blob | null = null;

  for (let attempt = 0; attempt < 10; attempt++) {
    canvas.width = width;
    canvas.height = height;
    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    blob = await canvasToBlob(canvas, quality);
    if (blob.size <= MAX_SIZE_BYTES) {
      return blob;
    }

    if (quality > 0.4) {
      quality -= 0.15;
    } else {
      width = Math.round(width * 0.75);
      height = Math.round(height * 0.75);
    }
  }

  if (!blob) throw new Error('ไม่สามารถบีบอัดรูปภาพได้');
  return blob;
}

function canvasToBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (b) => {
        if (b) resolve(b);
        else reject(new Error('ไม่สามารถแปลงรูปภาพเป็น Blob ได้'));
      },
      'image/jpeg',
      quality
    );
  });
}

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('ไม่สามารถอ่านไฟล์รูปภาพได้'));
      img.src = reader.result as string;
    };
    reader.onerror = () => reject(new Error('ไม่สามารถเปิดไฟล์ได้'));
    reader.readAsDataURL(file);
  });
}
