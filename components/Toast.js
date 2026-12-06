
import React from "react";
import ToastManager from "toastify-react-native";
import { View, Text, StyleSheet } from "react-native";

const toastConfig = {
  success: (props) => (
    <View
      pointerEvents="box-none"
      style={[styles.toast, { backgroundColor: "#4CAF50" }]}
    >
      <Text style={styles.title}>{props.text1}</Text>
      {props.text2 && (
        <Text style={styles.subtitle}>{props.text2}</Text>
      )}
    </View>
  ),

  error: (props) => (
    <View
      pointerEvents="box-none"
      style={[styles.toast, { backgroundColor: "#F44336" }]}
    >
      <Text style={styles.title}>{props.text1}</Text>
      {props.text2 && (
        <Text style={styles.subtitle}>{props.text2}</Text>
      )}
    </View>
  ),

  info: (props) => (
    <View
      pointerEvents="box-none"
      style={[styles.toast, { backgroundColor: "#2196F3" }]}
    >
      <Text style={styles.title}>{props.text1}</Text>
      {props.text2 && (
        <Text style={styles.subtitle}>{props.text2}</Text>
      )}
    </View>
  ),
};

const AppToast = () => {
  return (
    <ToastManager
      config={toastConfig}
      useModal={false}
      position="top"
      duration={3000}
    />
  );
};

export default AppToast;

const styles = StyleSheet.create({
  toast: {
    padding: 16,
    borderRadius: 12,
    maxWidth: 400,
    alignSelf: "center",
  },
  title: {
    color: "white",
    fontWeight: "bold",
  },
  subtitle: {
    color: "white",
    marginTop: 4,
  },
});
