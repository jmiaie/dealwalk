const JPEG = new Set(["image/jpeg", "image/jpg"]);
const PNG = new Set(["image/png"]);

export function isSupportedPhoto(file: { type: string; name: string }): boolean {
  const type = file.type.toLowerCase();
  if (JPEG.has(type) || PNG.has(type)) {
    return true;
  }
  if (type) {
    return false;
  }
  const name = file.name.toLowerCase();
  return name.endsWith(".jpg") || name.endsWith(".jpeg") || name.endsWith(".png");
}

export function unsupportedPhotoMessage(): string {
  return "Use a JPEG or PNG photo. Other file types are not sent to the on-device model.";
}

export function photoFileError(file: { type: string; name: string; size: number }): string | null {
  if (!isSupportedPhoto(file)) {
    return unsupportedPhotoMessage();
  }
  if (file.size === 0) {
    return "That file is empty.";
  }
  if (file.size > 12_000_000) {
    return "That photo is over 12 MB. Choose a smaller JPEG or PNG.";
  }
  return null;
}
