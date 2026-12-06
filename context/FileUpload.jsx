
import ImageCropPreview from "@/app/Profile/ImageCropPreview";
import { useMediaLibraryPermissions } from "expo-image-picker";
import * as ImagePicker from "expo-image-picker";
import { createContext, useContext, useState } from "react";
import { Toast } from "toastify-react-native";


export const FileUpload = createContext();

export const FileUploadProvider = ({ children }) => {
  // Existing permission handling
  const [status, requestPermission] = useMediaLibraryPermissions();

  // Existing media state
  const [media, setMedia] = useState([]);

  // New crop preview state
  const [pendingImage, setPendingImage] = useState(null);
  const [cropType, setCropType] = useState("normal");

  const MAX_FILE_SIZE = 100 * 1024 * 1024;

  // Existing file size handling
  const getFileSize = async (asset) => {
    if (asset.fileSize != null) {
      return asset.fileSize;
    }

    if (asset.file?.size != null) {
      return asset.file.size;
    }

    if (asset?.uri) {
      const response = await fetch(asset.uri);
      const blob = await response.blob();
      return blob.size;
    }

    return 0;
  };

  const upload = async (type) => {
    try {
      // Permission handling
      if (!status?.granted) {
        const { granted } = await requestPermission();

        if (!granted) {
          alert("Permission is required to access media library.");
          return;
        }
      }

      const isBanner = type === "banner";

      // Open existing device gallery
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images", "videos"],
        allowsEditing: false,
        quality: 1,
        allowsMultipleSelection: false,
      });

      if (result.canceled) return;

      const asset = result.assets[0];

      // Check original media size
      const fileSize = await getFileSize(asset);

      if (fileSize > MAX_FILE_SIZE) {
        Toast.info(
          "Media size exceeds 100MB. Please upload media within 100MB",
          {
            duration: 2000,
            position: "top",
          }
        );

        return;
      }

      // Videos continue directly without cropping
      const isVideo =
        asset.type === "video" ||
        asset.mimeType?.startsWith("video/");

      if (isVideo) {
        setMedia([asset]);
        return;
      }

      // Images open the custom crop preview
      setCropType(isBanner ? "banner" : "normal");
      setPendingImage(asset);

    } catch (error) {
      console.error("Media selection error:", error);

      Toast.error("Unable to select media. Please try again.");
    }
  };

  // Called after the user confirms the crop
  const handleCropApply = async (croppedAsset) => {
    try {
      const fileSize = await getFileSize(croppedAsset);

      // Validate cropped image size too
      if (fileSize > MAX_FILE_SIZE) {
        Toast.info(
          "Media size exceeds 100MB. Please upload media within 100MB",
          {
            duration: 2000,
            position: "top",
          }
        );

        return false;
      }

      // Store only the cropped image
      setMedia([
        {
          ...croppedAsset,
          fileSize,
        },
      ]);

      setPendingImage(null);

      return true;

    } catch (error) {
      console.error("Cropped image error:", error);

      Toast.error("Unable to process image. Please try again.");

      return false;
    }
  };

  const handleCropCancel = () => {
    setPendingImage(null);
  };

  return (
    <FileUpload.Provider
      value={{
        upload,
        media,
        setMedia,
      }}
    >
      {children}

      {/* Crop preview appears after selecting an image */}
      <ImageCropPreview
        asset={pendingImage}
        type={cropType}
        onCancel={handleCropCancel}
        onApply={handleCropApply}
      />
    </FileUpload.Provider>
  );
};

export const useFileUploadContext = () => useContext(FileUpload);
