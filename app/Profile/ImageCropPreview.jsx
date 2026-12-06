import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  View,
  Text,
  Image,
  Modal,
  Pressable,
  PanResponder,
  StyleSheet,
  ActivityIndicator,
  useWindowDimensions,
  Platform,
} from "react-native";
import * as ImageManipulator from "expo-image-manipulator";

// Independent corner resize handler
const CropHandle = ({ corner, crop, ratio, bounds, onChange }) => {
  const cropRef = useRef(crop);
  const changeRef = useRef(onChange);
  const start = useRef(crop);

  useEffect(() => {
    cropRef.current = crop;
    changeRef.current = onChange;
  }, [crop, onChange]);

  const responder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderTerminationRequest: () => false,

        onPanResponderGrant: () => {
          start.current = cropRef.current;
        },

        onPanResponderMove: (_, { dx, dy }) => {
          const c = start.current;
          if (!c) return;

          const left = corner.includes("l");
          const top = corner.includes("t");

          // Keep the opposite corner fixed
          const anchorX = left ? c.x + c.width : c.x;
          const anchorY = top ? c.y + c.height : c.y;

          const changeX = dx * (left ? -1 : 1);
          const changeY = dy * (top ? -1 : 1) * ratio;

          // Restrict resizing to the image boundaries
          const maxWidth = Math.max(
            0,
            Math.min(
              left ? anchorX : bounds.width - anchorX,
              (top ? anchorY : bounds.height - anchorY) * ratio,
            ),
          );

          const minWidth = Math.min(60, maxWidth);
          const nextWidth = Math.max(
            minWidth,
            Math.min(maxWidth, c.width + (changeX + changeY) / 2),
          );

          const nextHeight = nextWidth / ratio;

          changeRef.current({
            x: left ? anchorX - nextWidth : anchorX,
            y: top ? anchorY - nextHeight : anchorY,
            width: nextWidth,
            height: nextHeight,
          });
        },
      }),
    [corner, ratio, bounds.width, bounds.height],
  );

  const positions = {
    tl: { left: -20, top: -20 },
    tr: { right: -20, top: -20 },
    bl: { left: -20, bottom: -20 },
    br: { right: -20, bottom: -20 },
  };

  return (
    <View
      {...responder.panHandlers}
      style={[styles.handleTouch, positions[corner]]}
    >
      <View style={styles.handleDot} />
    </View>
  );
};

const ImageCropPreview = ({ asset, type, onCancel, onApply }) => {
  const { width: sw, height: sh } = useWindowDimensions();
  const [crop, setCrop] = useState(null);
  const [loading, setLoading] = useState(false);

  const ratio = type === "banner" ? 16 / 9 : 1;
  const iw = asset?.width || 1;
  const ih = asset?.height || 1;

  const scale = Math.min(
    Math.min(sw - 40, 500) / iw,
    Math.max(150, sh - 230) / ih,
  );

  const W = iw * scale;
  const H = ih * scale;

  const cropRef = useRef(null);
  const moveStart = useRef(null);

  const updateCrop = (next) => {
    cropRef.current = next;
    setCrop(next);
  };

  // Initialize crop in the center
  useEffect(() => {
    if (!asset) return;

    const width = Math.min(W * 0.9, H * 0.9 * ratio);
    const height = width / ratio;

    updateCrop({
      x: (W - width) / 2,
      y: (H - height) / 2,
      width,
      height,
    });
  }, [asset?.uri, W, H, ratio]);

  // Move crop only from the inner area
  const moveResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderTerminationRequest: () => false,

        onPanResponderGrant: () => {
          moveStart.current = cropRef.current;
        },

        onPanResponderMove: (_, { dx, dy }) => {
          const c = moveStart.current;
          if (!c) return;

          updateCrop({
            ...c,
            x: Math.max(0, Math.min(W - c.width, c.x + dx)),
            y: Math.max(0, Math.min(H - c.height, c.y + dy)),
          });
        },
      }),
    [W, H],
  );

  // Generate the actual cropped image
  const applyCrop = async () => {
    const c = cropRef.current;
    if (!c || loading) return;

    try {
      setLoading(true);

      const originX = Math.max(0, Math.floor(c.x / scale));
      const originY = Math.max(0, Math.floor(c.y / scale));

      const result = await ImageManipulator.manipulateAsync(
        asset.uri,
        [
          {
            crop: {
              originX,
              originY,
              width: Math.max(
                1,
                Math.min(iw - originX, Math.round(c.width / scale)),
              ),
              height: Math.max(
                1,
                Math.min(ih - originY, Math.round(c.height / scale)),
              ),
            },
          },
        ],
        { compress: 1, format: ImageManipulator.SaveFormat.JPEG },
      );

      let file;

      if (Platform.OS === "web") {
        const blob = await (await fetch(result.uri)).blob();
        file = new File([blob], "cropped-image.jpg", {
          type: "image/jpeg",
        });
      }

      await onApply({
        ...asset,
        uri: result.uri,
        width: result.width,
        height: result.height,
        fileSize: file?.size,
        fileName: "cropped-image.jpg",
        mimeType: "image/jpeg",
        type: "image",
        file,
      });
    } catch (error) {
      console.error("Crop failed:", error);
      alert("Unable to crop image. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  if (!asset) return null;

  return (
    <Modal
      visible={!!asset}
      animationType="fade"
      presentationStyle="fullScreen"
      statusBarTranslucent
      onRequestClose={onCancel}
    >
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>Crop image</Text>
          <View style={styles.ratioBadge}>
            <Text style={styles.ratioText}>
              {ratio === 1 ? "1 : 1 POST" : "16 : 9 BANNER"}
            </Text>
          </View>
        </View>

        <View style={styles.preview}>
          <View style={{ width: W, height: H }}>
            <Image
              source={{ uri: asset.uri }}
              resizeMode="stretch"
              style={{ width: W, height: H }}
            />

            {crop && (
              <>
                {/* Dark area outside crop */}
                <View
                  pointerEvents="none"
                  style={[
                    styles.shade,
                    { left: 0, top: 0, width: W, height: crop.y },
                  ]}
                />

                <View
                  pointerEvents="none"
                  style={[
                    styles.shade,
                    {
                      left: 0,
                      top: crop.y + crop.height,
                      width: W,
                      height: H - crop.y - crop.height,
                    },
                  ]}
                />

                <View
                  pointerEvents="none"
                  style={[
                    styles.shade,
                    {
                      left: 0,
                      top: crop.y,
                      width: crop.x,
                      height: crop.height,
                    },
                  ]}
                />

                <View
                  pointerEvents="none"
                  style={[
                    styles.shade,
                    {
                      left: crop.x + crop.width,
                      top: crop.y,
                      width: W - crop.x - crop.width,
                      height: crop.height,
                    },
                  ]}
                />

                {/* Crop frame - no responder on this parent */}
                <View
                  style={[
                    styles.frame,
                    {
                      left: crop.x,
                      top: crop.y,
                      width: crop.width,
                      height: crop.height,
                    },
                  ]}
                >
                  {/* Only the inner area moves the crop */}
                  <View
                    {...moveResponder.panHandlers}
                    style={styles.moveArea}
                  />

                  {/* Grid */}
                  <View pointerEvents="none" style={styles.gridV1} />
                  <View pointerEvents="none" style={styles.gridV2} />
                  <View pointerEvents="none" style={styles.gridH1} />
                  <View pointerEvents="none" style={styles.gridH2} />

                  {/* Four independent resize corners */}
                  {["tl", "tr", "bl", "br"].map((corner) => (
                    <CropHandle
                      key={corner}
                      corner={corner}
                      crop={crop}
                      ratio={ratio}
                      bounds={{ width: W, height: H }}
                      onChange={updateCrop}
                    />
                  ))}
                </View>
              </>
            )}
          </View>
        </View>

        <Text style={styles.hint}>
          Drag inside to move · Drag any corner to resize
        </Text>

        <View style={styles.footer}>
          <Pressable
            onPress={onCancel}
            disabled={loading}
            style={styles.cancel}
          >
            <Text style={styles.cancelText}>Cancel</Text>
          </Pressable>

          <Pressable
            onPress={applyCrop}
            disabled={!crop || loading}
            style={styles.confirm}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.confirmText}>Use image</Text>
            )}
          </Pressable>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#111827",
    paddingTop: Platform.OS === "android" ? 40 : 55,
    paddingBottom: 22,
  },
  header: {
    alignItems: "center",
    padding: 16,
    gap: 9,
  },
  title: {
    fontSize: 20,
    fontWeight: "700",
    color: "#fff",
  },
  ratioBadge: {
    backgroundColor: "#263449",
    paddingHorizontal: 13,
    paddingVertical: 6,
    borderRadius: 20,
  },
  ratioText: {
    color: "#93c5fd",
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1,
  },
  preview: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
  },
  shade: {
    position: "absolute",
    backgroundColor: "rgba(0,0,0,0.62)",
  },
  frame: {
    position: "absolute",
    borderWidth: 1.5,
    borderColor: "#fff",
    zIndex: 10,
    elevation: 10,
  },
  moveArea: {
    position: "absolute",
    left: 22,
    right: 22,
    top: 22,
    bottom: 22,
    zIndex: 1,
  },
  gridV1: {
    position: "absolute",
    left: "33.33%",
    top: 0,
    bottom: 0,
    width: 1,
    backgroundColor: "rgba(255,255,255,0.4)",
  },
  gridV2: {
    position: "absolute",
    left: "66.66%",
    top: 0,
    bottom: 0,
    width: 1,
    backgroundColor: "rgba(255,255,255,0.4)",
  },
  gridH1: {
    position: "absolute",
    top: "33.33%",
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: "rgba(255,255,255,0.4)",
  },
  gridH2: {
    position: "absolute",
    top: "66.66%",
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: "rgba(255,255,255,0.4)",
  },
  handleTouch: {
    position: "absolute",
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 30,
    elevation: 30,
  },
  handleDot: {
    width: 25,
    height: 25,
    borderRadius: 13,
    backgroundColor: "#fff",
    borderWidth: 3,
    borderColor: "#3b82f6",
  },
  hint: {
    textAlign: "center",
    color: "#9ca3af",
    fontSize: 12,
    padding: 15,
  },
  footer: {
    flexDirection: "row",
    paddingHorizontal: 20,
    gap: 12,
  },
  cancel: {
    flex: 1,
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#475569",
    alignItems: "center",
    justifyContent: "center",
  },
  cancelText: {
    color: "#e2e8f0",
    fontWeight: "600",
  },
  confirm: {
    flex: 1,
    height: 48,
    borderRadius: 12,
    backgroundColor: "#2563eb",
    alignItems: "center",
    justifyContent: "center",
  },
  confirmText: {
    color: "#fff",
    fontWeight: "700",
  },
});

export default ImageCropPreview;
