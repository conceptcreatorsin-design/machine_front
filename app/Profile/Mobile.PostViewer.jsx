
import React, { useEffect, useRef, useState } from "react";

import {
  View,
  Image,
  Text,
  Pressable,
  ScrollView,
  Platform,
} from "react-native";

import VideoGridItem from "./VideoGridItem";
import CommentSection from "./CommentSection";
import PostFooterIcons from "./PostFooterIcons";
import DeleteIcon from "./DeleteIcon";

import Ionicons from "@expo/vector-icons/Ionicons";
import { GestureDetector } from "react-native-gesture-handler";
import { AntDesign } from "@expo/vector-icons";
import Animated from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";

const MobilePostViewer = React.memo((props) => {
  const {
    type,
    postDelete,
    comment,
    setComment,
    userId,
    user,
    postModal,
    handleLike,
    isDesktop,
    setModal,
    modal,
    screenHeight,
    insets,
    share,
    setSelectedMechanic,
    animatedStyle,
    doubleTap,
    handleTap,
  } = props;

  const [currentIndex, setCurrentIndex] = useState(
    typeof postModal === "number" ? postModal : 0
  );

  const [deleteIcon, setDeleteIcon] = useState("");
  const [heartPostId, setHeartPostId] = useState(null);

  // Store actual Y positions of every post.
  const [postOffsets, setPostOffsets] = useState({});

  const scrollViewRef = useRef(null);

  const ITEM_HEIGHT =
    Platform.OS === "ios"
      ? (screenHeight - (insets.top + insets.bottom)) * 0.9
      : screenHeight * 0.9;

  const posts = user?.posts || [];

  // Reset measured positions when the displayed post collection changes.
  useEffect(() => {
    setPostOffsets({});
  }, [user?._id, posts.length]);

  // Keep the selected index synchronized with PostGrid.
  useEffect(() => {
    const selectedIndex =
      typeof postModal === "number" ? postModal : 0;

    if (selectedIndex < 0 || selectedIndex >= posts.length) {
      return;
    }

    setCurrentIndex(selectedIndex);
  }, [postModal, posts.length]);

  // Navigate to the selected post using its actual position.
  useEffect(() => {
    const selectedIndex =
      typeof postModal === "number" ? postModal : 0;

    if (
      selectedIndex < 0 ||
      selectedIndex >= posts.length
    ) {
      return;
    }

    const targetY = postOffsets[selectedIndex];

    if (typeof targetY !== "number" || !scrollViewRef.current) {
      return;
    }

    scrollViewRef.current.scrollTo({
      y: targetY,
      animated: false,
    });

  }, [postModal, postOffsets, posts.length]);

  // Measure the actual position of each post.
  const handlePostLayout = (index, event) => {
    const y = event.nativeEvent.layout.y;

    setPostOffsets((previous) => {
      if (previous[index] === y) {
        return previous;
      }

      return {
        ...previous,
        [index]: y,
      };
    });
  };

  // Find the post closest to the current scroll position.
  const handleScroll = ({ nativeEvent }) => {
    const offsetY = nativeEvent.contentOffset.y;

    let nearestIndex = currentIndex;
    let nearestDistance = Infinity;

    Object.entries(postOffsets).forEach(([index, position]) => {
      const distance = Math.abs(position - offsetY);

      if (distance < nearestDistance) {
        nearestDistance = distance;
        nearestIndex = Number(index);
      }
    });

    if (
      nearestIndex !== currentIndex &&
      nearestIndex >= 0 &&
      nearestIndex < posts.length
    ) {
      setCurrentIndex(nearestIndex);
    }
  };

  const renderMobilePost = (item, index) => (
    <View
      key={item._id || index}
      onLayout={(event) => handlePostLayout(index, event)}
      style={{
        minHeight: ITEM_HEIGHT,
        width: "100%",
        backgroundColor: "white",
      }}
    >
      {/* Header */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          paddingHorizontal: 16,
          borderBottomWidth: 1,
          borderBottomColor: "#e5e5e5",
          height: ITEM_HEIGHT * 0.1,
          width: "100%",
          backgroundColor: "white",
        }}
      >
        {user?.profileImage ? (
          <Image
            source={{
              uri: `https://api.machinestreets.com/api/mediaDownload/${user.profileImage}`,
            }}
            style={{
              height: 48,
              width: 48,
              borderRadius: 24,
              resizeMode: "cover",
              marginRight: 12,
            }}
          />
        ) : (
          <Ionicons
            name="person-circle-outline"
            size={48}
            color="gray"
          />
        )}

        <Text
          style={{
            color: "black",
            fontWeight: "600",
            fontSize: 16,
            marginLeft: 20,
          }}
        >
          {user?.username}
        </Text>

        <DeleteIcon
          deleteIcon={deleteIcon}
          type={type}
          item={item}
          postDelete={postDelete}
          setDeleteIcon={setDeleteIcon}
          isDesktop={isDesktop}
        />
      </View>

      {/* Media */}
      <GestureDetector gesture={doubleTap}>
        <Pressable
          onPress={() => {
            setHeartPostId(null);

            setTimeout(() => {
              setHeartPostId(item._id);
            }, 0);

            handleTap(item);
          }}
          style={{
            height: ITEM_HEIGHT * 0.75,
            width: "100%",
            backgroundColor: "black",
            overflow: "hidden",
            justifyContent: "center",
            alignItems: "center",
          }}
        >
          {item?.contentType === "video" ? (
            <VideoGridItem
              source={`https://api.machinestreets.com/api/mediaDownload/${item?.media}`}
              page="pvm"
              isVisible={index === currentIndex}
            />
          ) : (
            <Image
              source={{
                uri: `https://api.machinestreets.com/api/mediaDownload/${item?.media}`,
              }}
              style={{
                width: "100%",
                height: "100%",
                backgroundColor: "lightgray",
              }}
              resizeMode="contain"
            />
          )}

          {/* Heart Animation */}
          {heartPostId === item._id && (
            <Animated.View
              key={`${item._id}-${Date.now()}`}
              pointerEvents="none"
              style={[
                {
                  position: "absolute",
                  top: "40%",
                  left: "40%",
                },
                animatedStyle,
              ]}
            >
              <AntDesign
                name="heart"
                size={100}
                color="red"
              />
            </Animated.View>
          )}
        </Pressable>
      </GestureDetector>

      {/* Footer */}
      <View
        style={{
          minHeight: ITEM_HEIGHT * 0.15,
          width: "100%",
          paddingHorizontal: 16,
          paddingVertical: 12,
          borderTopWidth: 1,
          borderTopColor: "#e5e5e5",
        }}
      >
        <PostFooterIcons
          item={item}
          userId={userId}
          user={user}
          setModal={setModal}
          handleLike={handleLike}
          share={share}
          setSelectedMechanic={setSelectedMechanic}
        />

        {item?.bio && (
          <Text
            style={{
              color: "black",
              paddingHorizontal: 16,
              paddingBottom: 8,
              marginTop: 2,
            }}
          >
            {item.bio}
          </Text>
        )}
      </View>
    </View>
  );

  return (
    <SafeAreaView
      style={{
        flex: 1,
        backgroundColor: "white",
      }}
    >
      <ScrollView
        ref={scrollViewRef}
        pagingEnabled={false}
        scrollEnabled={modal !== "comment"}
        showsVerticalScrollIndicator={false}
        onScroll={handleScroll}
        scrollEventThrottle={16}
      >
        {posts.map((item, index) =>
          renderMobilePost(item, index)
        )}

        {modal === "comment" && (
          <CommentSection
            setModal={setModal}
            handleLike={handleLike}
            comment={comment}
            setComment={setComment}
            post={posts[currentIndex]}
            comments={posts[currentIndex]?.comments}
            screenHeight={screenHeight}
            insets={insets}
          />
        )}
      </ScrollView>
    </SafeAreaView>
  );
});

export default MobilePostViewer;
