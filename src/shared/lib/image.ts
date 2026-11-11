// 올리기 전에 브라우저에서 이미지를 줄인다(서버는 이미지를 줄이거나 다시 인코딩하지 않는다, 서버 docs/api/uploads.md "용도")

/** 고른 파일로 이미지를 만들지 못했다(HEIC를 열지 못하는 브라우저, 깨진 파일, 이미지가 아닌 파일, 인코딩 실패). 다른 파일을 골라야 한다 */
export class ImageDecodeError extends Error {}

export type DecodedImage = {
  source: CanvasImageSource;
  width: number;
  height: number;
  close: () => void;
};

/**
 * 파일을 그림으로 연다. EXIF 방향은 브라우저가 돌려 준다(createImageBitmap의 imageOrientation,
 * 그 옵션이 없거나 실패하는 브라우저는 img 요소: CSS 기본값 image-orientation from-image가 drawImage에도 적용된다)
 */
export async function decodeImage(file: File): Promise<DecodedImage> {
  try {
    const bitmap = await createImageBitmap(file, {
      imageOrientation: 'from-image',
    });
    const { width, height } = bitmap;
    return { source: bitmap, width, height, close: () => bitmap.close() };
  } catch {
    const url = URL.createObjectURL(file);
    try {
      const image = new Image();
      image.src = url;
      await image.decode();
      const { naturalWidth: width, naturalHeight: height } = image;
      return { source: image, width, height, close: () => {} };
    } catch {
      throw new ImageDecodeError();
    } finally {
      URL.revokeObjectURL(url);
    }
  }
}

/**
 * 그림의 (sx, sy, sw, sh) 부분을 width × height 캔버스 하나에 그려 JPEG로 만든다(원본 크기의 캔버스는 iOS Safari의 캔버스 면적 상한에 걸린다).
 * 투명한 부분은 흰 바탕이 된다(JPEG는 투명이 없다). 인코딩하지 못했거나 maxBytes를 넘으면 ImageDecodeError를 던진다
 */
export async function drawJpeg(
  image: DecodedImage,
  [sx, sy, sw, sh]: [number, number, number, number],
  width: number,
  height: number,
  maxBytes: number,
): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) throw new ImageDecodeError();
  context.fillStyle = '#fff';
  context.fillRect(0, 0, width, height);
  context.imageSmoothingQuality = 'high';
  context.drawImage(image.source, sx, sy, sw, sh, 0, 0, width, height);
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, 'image/jpeg', 0.9),
  );
  // JPEG를 만들지 못하는 브라우저는 PNG를 돌려준다. 신청한 종류와 달라 붙이기에서 거절되므로 여기서 끝낸다
  if (blob?.type !== 'image/jpeg' || blob.size > maxBytes)
    throw new ImageDecodeError();
  return blob;
}

/**
 * 비율을 지켜 긴 변을 maxSide 이하로 줄인 JPEG와 그 크기(서버가 이미지를 열지 않아 크기는 올리는 쪽이 잰다).
 * 열지 못했거나 인코딩하지 못했거나 maxBytes를 넘으면 ImageDecodeError를 던진다
 */
export async function fitJpeg(
  file: File,
  maxSide: number,
  maxBytes: number,
): Promise<{ blob: Blob; width: number; height: number }> {
  const image = await decodeImage(file);
  try {
    if (!image.width || !image.height) throw new ImageDecodeError();
    const scale = Math.min(1, maxSide / Math.max(image.width, image.height));
    const width = Math.max(1, Math.round(image.width * scale));
    const height = Math.max(1, Math.round(image.height * scale));
    const blob = await drawJpeg(
      image,
      [0, 0, image.width, image.height],
      width,
      height,
      maxBytes,
    );
    return { blob, width, height };
  } finally {
    image.close();
  }
}
