// 프로필 사진을 올리기 전에 브라우저에서 줄인다(서버는 이미지를 줄이거나 다시 인코딩하지 않는다, 서버 docs/api/uploads.md "용도")

/** 긴 변(정사각이라 한 변)의 최대 픽셀 */
const SIDE = 1024;

/** 서버의 PROFILE_IMAGE 최대(5MB, MB는 1024×1024바이트) */
const PHOTO_MAX_BYTES = 5 * 1024 * 1024;

/** 고른 파일로 사진을 만들지 못했다(HEIC를 열지 못하는 브라우저, 깨진 파일, 이미지가 아닌 파일, 인코딩 실패). 다른 사진을 골라야 한다 */
export class PhotoDecodeError extends Error {}

/**
 * 파일을 그림으로 연다. EXIF 방향은 브라우저가 돌려 준다(createImageBitmap의 imageOrientation,
 * 그 옵션이 없거나 실패하는 브라우저는 img 요소: CSS 기본값 image-orientation from-image가 drawImage에도 적용된다)
 */
async function decode(file: File): Promise<{
  source: CanvasImageSource;
  width: number;
  height: number;
  close: () => void;
}> {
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
      throw new PhotoDecodeError();
    } finally {
      URL.revokeObjectURL(url);
    }
  }
}

/**
 * 가운데를 정사각으로 잘라 한 변 1024 이하로 줄인 JPEG. 자르기와 줄이기를 결과 크기의 캔버스 하나에서 한다
 * (원본 크기의 캔버스는 iOS Safari의 캔버스 면적 상한에 걸린다). 투명한 부분은 흰 바탕이 된다(JPEG는 투명이 없다).
 * 열지 못했거나 인코딩하지 못했거나 5MB를 넘으면 PhotoDecodeError를 던진다
 */
export async function squareJpeg(file: File): Promise<Blob> {
  const image = await decode(file);
  try {
    const crop = Math.min(image.width, image.height);
    if (!crop) throw new PhotoDecodeError();
    const side = Math.min(crop, SIDE);
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = side;
    const context = canvas.getContext('2d');
    if (!context) throw new PhotoDecodeError();
    context.fillStyle = '#fff';
    context.fillRect(0, 0, side, side);
    context.imageSmoothingQuality = 'high';
    context.drawImage(
      image.source,
      (image.width - crop) / 2,
      (image.height - crop) / 2,
      crop,
      crop,
      0,
      0,
      side,
      side,
    );
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/jpeg', 0.9),
    );
    // JPEG를 만들지 못하는 브라우저는 PNG를 돌려준다. 신청한 종류와 달라 붙이기에서 거절되므로 여기서 끝낸다
    if (blob?.type !== 'image/jpeg' || blob.size > PHOTO_MAX_BYTES)
      throw new PhotoDecodeError();
    return blob;
  } finally {
    image.close();
  }
}
