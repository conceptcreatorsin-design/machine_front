import { useCallback, useRef, useState } from "react";
import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";
import { Toast } from "toastify-react-native";

import { validateMedia, MAX_UPLOAD_TIMEOUT } from "../utils/mediaUploadUtil";

const API_URL = "https://api.machinestreets.com";

// Replace these with your production API URL configuration.
// Keep this consistent with your existing useApi configuration.

const useMediaUpload = () => {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const xhrRef = useRef(null);
  const uploadingRef = useRef(false);

  const uploadMedia = useCallback(
    async ({ media, description = "", type = "posts" }) => {
      if (uploadingRef.current) {
        throw new Error("An upload is already in progress.");
      }

      if (!media || media.length === 0) {
        throw new Error("Please select media to upload.");
      }

      // This endpoint currently creates one Post per request.
      if (media.length !== 1) {
        throw new Error("Please upload one media file at a time.");
      }

      const asset = validateMedia(media[0]);

      uploadingRef.current = true;
      setIsUploading(true);
      setUploadProgress(0);

      const formData = new FormData();

      formData.append("type", type);

      if (type === "posts") {
        formData.append("description", description);
      }

      let xhr;

      try {
        if (Platform.OS === "web") {
          let webFile = asset.file;

          // Expo ImagePicker normally supplies asset.file on web.
          // Fallback for other web media sources.
          if (!webFile) {
            const response = await fetch(asset.uri);

            if (!response.ok) {
              throw new Error("Unable to read the selected media.");
            }

            const blob = await response.blob();

            webFile = new File([blob], asset.fileName, {
              type: asset.mimeType || blob.type,
            });
          }

          if (webFile.size > 100 * 1024 * 1024) {
            throw new Error("Media size cannot exceed 100 MB.");
          }

          formData.append("media", webFile, asset.fileName);
        } else {
          formData.append("media", {
            uri: asset.uri,
            name: asset.fileName,
            type: asset.mimeType,
          });
        }

        let token = null;

        if (Platform.OS !== "web") {
          token = await SecureStore.getItemAsync("token");
        }

        const result = await new Promise((resolve, reject) => {
          xhr = new XMLHttpRequest();
          xhrRef.current = xhr;

          xhr.open("POST", `${API_URL}/api/postUpload`);

          xhr.timeout = MAX_UPLOAD_TIMEOUT;

          xhr.withCredentials = Platform.OS === "web";

          xhr.setRequestHeader("Accept", "application/json");

          if (token) {
            xhr.setRequestHeader("Authorization", `Bearer ${token}`);
          }

          // Never manually set Content-Type here.
          // XMLHttpRequest must generate the multipart boundary.

          xhr.upload.onprogress = (event) => {
            if (event.lengthComputable && event.total > 0) {
              const percentage = Math.min(
                99,
                Math.round((event.loaded / event.total) * 100),
              );

              setUploadProgress(percentage);
            }
          };

          xhr.onload = () => {
            let response;

            try {
              response = xhr.responseText ? JSON.parse(xhr.responseText) : {};
            } catch {
              reject(new Error("Invalid server response."));
              return;
            }

            if (xhr.status >= 200 && xhr.status < 300) {
              resolve(response);
              return;
            }

            const error = new Error(
              response?.message || `Upload failed with status ${xhr.status}.`,
            );

            error.status = xhr.status;
            reject(error);
          };

          xhr.onerror = () => {
            reject(
              new Error(
                "Network error. Please check your internet connection.",
              ),
            );
          };

          xhr.ontimeout = () => {
            reject(
              new Error(
                "Upload timed out. Please try again with a stable connection.",
              ),
            );
          };

          xhr.onabort = () => {
            const error = new Error("Upload cancelled by user.");
            error.name = "AbortError";
            error.code = "UPLOAD_CANCELLED";

            reject(error);
          };

          xhr.send(formData);
        });

        setUploadProgress(100);

        Toast.success(result?.message || "Media uploaded successfully.", {
          duration: 3000,
          position: "top",
        });

        return result;
      } catch (error) {
        const isCancelled =
          error?.name === "AbortError" || error?.code === "UPLOAD_CANCELLED";

        if (!isCancelled) {
          console.error("Media upload error:", error);

          Toast.error(error.message || "Media upload failed.", {
            duration: 4000,
            position: "top",
          });
        }

        throw error;
      } finally {
        if (xhrRef.current === xhr) {
          xhrRef.current = null;
        }

        uploadingRef.current = false;
        setIsUploading(false);
      }
    },
    [],
  );

  const cancelUpload = useCallback(() => {
    if (xhrRef.current) {
      xhrRef.current.abort();
    }
  }, []);

  return {
    uploadMedia,
    cancelUpload,
    isUploading,
    uploadProgress,
  };
};

export default useMediaUpload;
