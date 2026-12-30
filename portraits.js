import { maxGalleryPhotoBytes, maxPortraitBytes } from "./model.js";

function encodeCanvas(canvas, type, quality) {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

function readImageData(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener("load", () => resolve(reader.result));
    reader.addEventListener("error", () => reject(new Error("사진을 준비하지 못했습니다.")));
    reader.readAsDataURL(blob);
  });
}

async function resizedPhotoDataUrl(file, maxBytes, sizes) {
  const source = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = source;
    try {
      await image.decode();
    } catch {
      throw new Error("사진을 열지 못했습니다. JPG, PNG 또는 WebP 파일을 선택해주세요.");
    }

    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");
    if (!context || !image.naturalWidth || !image.naturalHeight) {
      throw new Error("사진을 준비하지 못했습니다.");
    }

    for (const { edge, quality } of sizes) {
      const scale = Math.min(1, edge / Math.max(image.naturalWidth, image.naturalHeight));
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      context.imageSmoothingQuality = "high";
      context.fillStyle = "#fff";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, 0, 0, canvas.width, canvas.height);

      const webp = await encodeCanvas(canvas, "image/webp", quality);
      const photo = webp?.type === "image/webp" ? webp : await encodeCanvas(canvas, "image/jpeg", quality);
      if (photo?.size && photo.size <= maxBytes) return await readImageData(photo);
    }
    throw new Error("이 사진을 웹에 맞게 줄이지 못했습니다. 크기가 작은 사진을 선택해주세요.");
  } finally {
    URL.revokeObjectURL(source);
  }
}

export function portraitDataUrl(file) {
  return resizedPhotoDataUrl(file, maxPortraitBytes, [
    { edge: 384, quality: .84 },
    { edge: 320, quality: .77 },
    { edge: 256, quality: .68 },
    { edge: 192, quality: .6 },
  ]);
}

export function galleryPhotoDataUrl(file) {
  return resizedPhotoDataUrl(file, maxGalleryPhotoBytes, [
    { edge: 1440, quality: .86 },
    { edge: 1280, quality: .8 },
    { edge: 1080, quality: .74 },
    { edge: 900, quality: .68 },
    { edge: 720, quality: .64 },
  ]);
}
