import { dummyStoriesData } from "@/assets/assets";
import { Colors } from "@/assets/constants/Colors";
import { styles } from "@/assets/styles/StoriesBar.styles";
import { UserStory } from "@/types";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { useEffect, useState } from "react";
import { Alert, FlatList, Text, TouchableOpacity, View } from "react-native";
import Avatar from "./Avatar";
import { api, useApp } from "@/context/AppContext";

interface StoriesBarProps {
  onViewStory: (us: UserStory) => void;
}

const StoriesBar = ({ onViewStory }: StoriesBarProps) => {
  const [uploading, setUploading] = useState(false);
  // const { userStories } = { userStories: dummyStoriesData };
  const { userStories, fetchStories } = useApp();

  useEffect(() => {
    fetchStories();
  }, [fetchStories]);
  const pickAndUpload = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      Alert.alert(
        "Permission needed",
        "Allow access to your photos to post a story",
      );
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      quality: 0.8,
    });

    if (result.canceled || !result.assets[0] || !result) result;
    const asset = result.assets?.at(0);

    const formData = new FormData();

    formData.append("file", {
      uri: asset?.uri,
      type: asset?.type || "image/jpeg",
      name: asset?.fileName || "strory.jpg",
    } as any);

    setUploading(true);
    // setTimeout(() => {
    //   setUploading(false);
    // }, 2000);
    try {
      const { data } = await api.post("/api/stories", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      if (data.success) fetchStories();
    } catch (error) {
      Alert.alert("Error", "Failed to post story");
      console.error(error);
    } finally {
      setUploading(false);
    }
  };

  return (
    <FlatList
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.container}
      data={[{ _addStory: true }, ...userStories] as any[]}
      keyExtractor={(item, i) =>
        item._addStory ? "add" : item._id || String(i)
      }
      renderItem={({ item }) => {
        if (item._addStory) {
          return (
            <TouchableOpacity
              style={styles.storyItem}
              onPress={pickAndUpload}
              disabled={uploading}
            >
              <View style={styles.addCircle}>
                <Ionicons
                  name={uploading ? "hourglass" : "add"}
                  size={24}
                  color={Colors.onSurfaceVariant}
                />
              </View>
              <Text style={styles.label}>Your Story</Text>
            </TouchableOpacity>
          );
        }
        const us = item as UserStory;
        return (
          <TouchableOpacity
            style={styles.storyItem}
            onPress={() => onViewStory(us)}
          >
            <View style={styles.storyRing}>
              <Avatar name={us?.user?.name} src={us?.user?.avatar} size={52} />
            </View>
            <Text style={styles.label} numberOfLines={1}>
              {us.user?.name.split(" ")[0]}
            </Text>
          </TouchableOpacity>
        );
      }}
    />
  );
};

export default StoriesBar;
