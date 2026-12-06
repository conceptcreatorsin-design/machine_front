
export const MAX_MEDIA_SIZE = 100 * 1024 * 1024;

export const MAX_UPLOAD_TIMEOUT = 15 * 60 * 1000;

export const validateMedia = (media) => {
  if (!media || !media.uri) {
    throw new Error("Please select a media file.");
  }

  if (media.fileSize != null && media.fileSize > MAX_MEDIA_SIZE) {
    throw new Error("Media size cannot exceed 100 MB.");
  }

  const mimeType = media.mimeType || "application/octet-stream";

  const allowedTypes = [
    "image/jpeg",
    "image/jpg",
    "image/png",
    "image/webp",
    "video/mp4",
    "video/quicktime",
  ];

  if (!allowedTypes.includes(mimeType)) {
    throw new Error("Unsupported media format.");
  }

  const fileName =
    media.fileName ||
    media.uri.split("/").pop()?.split("?")[0] ||
    `upload-${Date.now()}`;

  return {
    uri: media.uri,
    fileName,
    mimeType,
    file: media.file,
    fileSize: media.fileSize,
  };
};
