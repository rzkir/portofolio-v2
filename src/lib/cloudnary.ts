const UPLOAD_MARKER = "/image/upload/";

/** Sisipkan transform Cloudinary tepat setelah `/image/upload/`. */
export function cloudinary(url: string, transform: string): string {
  const index = url.indexOf(UPLOAD_MARKER);
  if (index === -1) return url;

  const rest = url.slice(index + UPLOAD_MARKER.length);
  if (rest.startsWith(`${transform}/`)) return url;

  return `${url.slice(0, index + UPLOAD_MARKER.length)}${transform}/${rest}`;
}
