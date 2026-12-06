import { BlurView } from "expo-blur";
import {
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Icon from "react-native-vector-icons/MaterialIcons";

import VideoGridItem from "./VideoGridItem";
import { useAppContext } from "@/context/AppContext";
import Loading from "@/components/Loading";

const UploadPopUp = ({
  isDesktop,
  media,
  description,
  setDescription,
  handleMediaupload,
  onRequestClose,
  isUploading,
  uploadProgress,
  cancelUpload,
}) => {
  const type = media?.[0]?.mimeType?.split("/")[0];
  const { isLoading } = useAppContext();

  return (
    <Modal
      visible={true}
      animationType="fade"
      transparent={true}
      statusBarTranslucent={true}
      onRequestClose={onRequestClose}
    >
      <KeyboardAvoidingView
        style={styles.overlay}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={0}
      >
        <BlurView intensity={30} tint="dark" style={styles.blurContainer}>
          <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
            <View
              style={[
                styles.modalContainer,
                {
                  width: isDesktop ? 500 : "90%",
                },
              ]}
            >
              {/* Close Button */}
              <Pressable
                style={styles.closeButton}
                onPress={onRequestClose}
                hitSlop={8}
              >
                <Icon name="close" size={20} color="black" />
              </Pressable>

              {/* Scrollable Content */}
              <ScrollView
                style={styles.contentScroll}
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                keyboardDismissMode={
                  Platform.OS === "ios" ? "interactive" : "on-drag"
                }
                nestedScrollEnabled
                automaticallyAdjustKeyboardInsets={Platform.OS === "ios"}
              >
                {/* Image Preview */}
                {type === "image" && (
                  <Image
                    source={{ uri: media[0]?.uri }}
                    style={styles.imagePreview}
                    resizeMode="contain"
                  />
                )}

                {/* Video Preview */}
                {type === "video" && (
                  <View style={styles.videoPreview}>
                    <VideoGridItem source={media[0]?.uri} page="pvm" />
                  </View>
                )}

                {/* Description */}
                <TextInput
                  placeholder="Enter description"
                  placeholderTextColor="#9ca3af"
                  value={description}
                  onChangeText={setDescription}
                  maxLength={100}
                  multiline
                  textAlignVertical="top"
                  style={styles.textInput}
                  returnKeyType="default"
                  blurOnSubmit={false}
                />

                {/* Character Count */}
                <Text style={styles.characterCount}>
                  {description?.length || 0}/100
                </Text>

                {/* Upload Progress */}

                {isUploading && (
                  <View style={styles.progressContainer}>
                    <View style={styles.progressHeader}>
                      <Text style={styles.progressLabel}>
                        Uploading media...
                      </Text>

                      <Text style={styles.progressPercentage}>
                        {uploadProgress}%
                      </Text>
                    </View>

                    <View style={styles.progressTrack}>
                      <View
                        style={[
                          styles.progressFill,
                          { width: `${uploadProgress}%` },
                        ]}
                      />
                    </View>

                    <Pressable
                      onPress={cancelUpload}
                      style={styles.cancelUploadButton}
                    >
                      <Text style={styles.cancelUploadText}>Cancel upload</Text>
                    </Pressable>
                  </View>
                )}

                {/* Upload Button */}

                <Pressable
                  onPress={handleMediaupload}
                  disabled={isUploading}
                  style={[
                    styles.uploadButton,
                    isUploading && styles.disabledButton,
                  ]}
                >
                  <Text style={styles.uploadText}>
                    {isUploading ? "Uploading..." : "Upload"}
                  </Text>
                </Pressable>
              </ScrollView>
            </View>
          </SafeAreaView>
        </BlurView>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  progressContainer: {
    marginTop: 16,
    width: "100%",
  },

  progressHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },

  progressLabel: {
    fontSize: 13,
    color: "#475569",
    fontWeight: "500",
  },

  progressPercentage: {
    fontSize: 13,
    color: "#16a34a",
    fontWeight: "700",
  },

  progressTrack: {
    width: "100%",
    height: 8,
    backgroundColor: "#e2e8f0",
    borderRadius: 10,
    overflow: "hidden",
  },

  progressFill: {
    height: "100%",
    backgroundColor: "#16a34a",
    borderRadius: 10,
  },

  cancelUploadButton: {
    alignSelf: "center",
    paddingVertical: 10,
    paddingHorizontal: 16,
  },

  cancelUploadText: {
    color: "#dc2626",
    fontSize: 13,
    fontWeight: "600",
  },

  overlay: {
    flex: 1,
  },

  blurContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },

  safeArea: {
    flex: 1,
    width: "100%",
    justifyContent: "center",
    alignItems: "center",
  },

  modalContainer: {
    backgroundColor: "#ffffff",
    borderRadius: 20,
    padding: 16,
    paddingTop: 48,
    maxHeight: "90%",
    flexShrink: 1,
    position: "relative",
    overflow: "hidden",

    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 8,
    },
    shadowOpacity: 0.15,
    shadowRadius: 15,
    elevation: 12,
  },

  contentScroll: {
    width: "100%",
    flexShrink: 1,
  },

  scrollContent: {
    paddingBottom: 12,
    flexGrow: 0,
  },

  closeButton: {
    position: "absolute",
    top: 10,
    right: 10,
    zIndex: 10,
    elevation: 10,
    backgroundColor: "#f1f5f9",
    borderRadius: 20,
    width: 34,
    height: 34,
    justifyContent: "center",
    alignItems: "center",
  },

  imagePreview: {
    width: "100%",
    height: 240,
    borderRadius: 14,
    marginTop: 4,
    backgroundColor: "#f8fafc",
  },

  videoPreview: {
    width: "100%",
    height: 220,
    marginTop: 4,
    borderRadius: 14,
    overflow: "hidden",
    backgroundColor: "#000",
    flexShrink: 0,
  },

  textInput: {
    width: "100%",
    borderWidth: 1,
    borderColor: "#e2e8f0",
    backgroundColor: "#f8fafc",
    borderRadius: 12,
    padding: 14,
    height: 100,
    fontSize: 15,
    color: "#1e293b",
    marginTop: 16,
  },

  characterCount: {
    fontSize: 11,
    color: "#94a3b8",
    textAlign: "right",
    marginTop: 5,
  },

  uploadButton: {
    backgroundColor: "#16a34a",
    padding: 12,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 14,
    alignSelf: "center",
    width: 192,
    height: 48,
  },

  disabledButton: {
    opacity: 0.7,
  },

  uploadText: {
    color: "#ffffff",
    fontWeight: "700",
    fontSize: 16,
  },
});

export default UploadPopUp;
