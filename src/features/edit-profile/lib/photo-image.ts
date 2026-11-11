// 프로필 사진을 올리기 전에 브라우저에서 줄인다(서버는 이미지를 줄이거나 다시 인코딩하지 않는다, 서버 docs/api/uploads.md "용도")
import { decodeImage, drawJpeg, ImageDecodeError } from '@/shared/lib';

/** 긴 변(정사각이라 한 변)의 최대 픽셀 */
const SIDE = 1024;

/** 서버의 PROFILE_IMAGE 최대(5MB, MB는 1024×1024바이트) */
const PHOTO_MAX_BYTES = 5 * 1024 * 1024;

/**
 * 가운데를 정사각으로 잘라 한 변 1024 이하로 줄인 JPEG.
 * 열지 못했거나 인코딩하지 못했거나 5MB를 넘으면 ImageDecodeError를 던진다
 */
export async function squareJpeg(file: File): Promise<Blob> {
  const image = await decodeImage(file);
  try {
    const crop = Math.min(image.width, image.height);
    if (!crop) throw new ImageDecodeError();
    const side = Math.min(crop, SIDE);
    return await drawJpeg(
      image,
      [(image.width - crop) / 2, (image.height - crop) / 2, crop, crop],
      side,
      side,
      PHOTO_MAX_BYTES,
    );
  } finally {
    image.close();
  }
}
