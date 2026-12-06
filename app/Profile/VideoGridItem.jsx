import FadeSlideView from "@/components/FadeSlideView";
import { MaterialIcons } from "@expo/vector-icons";
import { useVideoPlayer, VideoView } from "expo-video";
import { useEffect, useRef, useState } from "react";
import { Platform, Pressable, View } from "react-native";

const VideoGridItem = ({ source, page, isVisible, setPostModal }) => {
  const player = useVideoPlayer(source, (player) => {
    player.loop = true;
    player.muted = false;
  });

  const [showControls, setShowControls] = useState(false);
  const [isMuted, setIsMuted] = useState(false);

  const controlsTimeout = useRef(null);

  // Play or pause when the current video changes.
  useEffect(() => {
    if (isVisible) {
      player.replay();
    } else {
      player.pause();
      player.currentTime = 0;
    }

    return () => {
      if (controlsTimeout.current) {
        clearTimeout(controlsTimeout.current);
      }
    };
  }, [isVisible, player]);

  // Pause when the app goes into the background.
  useEffect(() => {
    if (Platform.OS === "web") return;

    const subscription = require("react-native").AppState.addEventListener(
      "change",
      (nextAppState) => {
        if (nextAppState !== "active") {
          player.pause();
        } else if (isVisible) {
          player.play();
        }
      },
    );

    return () => subscription.remove();
  }, [isVisible, player]);

  const handleTap = () => {
    if (page !== "pvm") {
      setPostModal?.();
      return;
    }

    if (player.playing) {
      player.pause();
    } else {
      player.play();
    }

    setShowControls(true);

    if (controlsTimeout.current) {
      clearTimeout(controlsTimeout.current);
    }

    controlsTimeout.current = setTimeout(() => {
      setShowControls(false);
    }, 2000);
  };

  const toggleMute = () => {
    const nextMuted = !isMuted;

    player.muted = nextMuted;
    setIsMuted(nextMuted);
  };

  return (
    <View
      style={{
        width: "100%",
        height: "100%",
        backgroundColor: "black",
        overflow: "hidden",
        position: "relative",
      }}
    >
      <VideoView
        player={player}
        style={{
          width: "100%",
          height: "100%",
          backgroundColor: "black",
        }}
        nativeControls={false}
        contentFit="contain"
        crossOrigin="use-credentials"
      />

      {/* Video interaction layer */}
      <Pressable
        onPress={handleTap}
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
        }}
      >
        {showControls && (
          <View
            pointerEvents="none"
            style={{
              position: "absolute",
              top: "50%",
              left: "50%",
              transform: [{ translateX: -28 }, { translateY: -28 }],
              backgroundColor: "rgba(0,0,0,0.5)",
              borderRadius: 30,
              padding: 10,
            }}
          >
            <FadeSlideView>
              <MaterialIcons
                name={player.playing ? "pause" : "play-arrow"}
                size={36}
                color="white"
              />
            </FadeSlideView>
          </View>
        )}
      </Pressable>

      {page === "pvm" && (
        <Pressable
          onPress={toggleMute}
          style={{
            position: "absolute",
            bottom: 16,
            right: 16,
            backgroundColor: "rgba(0,0,0,0.6)",
            borderRadius: 25,
            padding: 10,
            zIndex: 10,
            elevation: 10,
          }}
        >
          <MaterialIcons
            name={isMuted ? "volume-off" : "volume-up"}
            size={24}
            color="white"
          />
        </Pressable>
      )}
    </View>
  );
};

export default VideoGridItem;
