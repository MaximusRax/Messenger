import { dummyUserProfile } from "@/assets/assets";
import { Colors } from "@/assets/constants/Colors";
import { styles } from "@/assets/styles/ProfileScreen.styles";
import Avatar from "@/components/Avatar";
import { api, useApp } from "@/context/AppContext";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { LinearGradient } from "expo-linear-gradient";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const profile = () => {
  // const { auth } = { auth: { user: dummyUserProfile } };

  const { auth, logout, updateUser } = useApp();

  const user = auth.user;
  const [editMode, setEditMode] = useState(false);
  const [profileName, setProfileName] = useState(auth.user?.name || "");
  const [profileHandle, setProfileHandle] = useState(auth.user?.handle || "");
  const [profileBio, setProfileBio] = useState(auth.user?.bio || "");
  const [avatarUri, setAvatarUri] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [savedAvatar, setSavedAvatar] = useState<string | null>(
    user?.avatar || null,
  );

  const displayAvatar = avatarUri || savedAvatar || user?.avatar;

  const pickAvatar = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== ImagePicker.PermissionStatus.GRANTED) {
      Alert.alert(
        "Permission needed",
        "Allow access to your photos to change avatar",
      );
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      quality: 0.8,
      allowsEditing: true,
      aspect: [1, 1],
    });
    if (!result.canceled && result.assets[0]) {
      setAvatarUri(result.assets[0].uri);
    }
  };
  const saveProfile = async () => {
    setLoading(true);
    // setTimeout(() => {
    //   setEditMode(false);
    //   setAvatarUri(null);
    //   setLoading(false);
    // }, 2000);
    try {
      const formData = new FormData();
      formData.append("name", profileName);
      formData.append("handle", profileHandle);
      formData.append("bio", profileBio);
      if (avatarUri)
        formData.append("avatar", {
          uri: avatarUri,
          type: "iamge/jpeg",
          name: "avatar.jpg",
        } as any);
      const { data } = await api.put("/api/users/profile", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      if (data.success) {
        await updateUser(data.user);
        if (data.user.avatar) setSavedAvatar(data.user.avatar);
        Alert.alert("Success", "Profile Updated!");
        setEditMode(false);
        setAvatarUri(null);
      }
    } catch (error: any) {
      Alert.alert(
        "Error ",
        error?.message?.data?.message || "Failed to update profile",
      );
    }
  };
  const handleLogout = async () => {
    Alert.alert("Sign Out", "Are you sure you want to sign out?", [
      {
        text: "Cancel",
        style: "cancel",
      },
      { text: "Sign Out", style: "destructive", onPress: logout },
    ]);
  };
  const getUser = async () => {
    try {
      const { data } = await api.get("/api/users/profile");
      setProfileName(data.user.name);
      setProfileHandle(data.user.handle);
      setProfileBio(data.user.bio);
      if (data.user.avatar) {
        setSavedAvatar(data.user.avatar);
        setAvatarUri(null);
      }
    } catch (error: any) {
      console.error("Error geting user:", error.message);
    }
  };
  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.header}>
          <Text style={styles.title}>Profile</Text>
          {!editMode && (
            <TouchableOpacity
              style={styles.editBtn}
              onPress={() => setEditMode(true)}
            >
              <Ionicons name="pencil" size={16} color={Colors.primary} />
              <Text style={styles.editBtnText}>Edit</Text>
            </TouchableOpacity>
          )}
        </View>
        <View style={styles.avatarSection}>
          <TouchableOpacity
            onPress={editMode ? pickAvatar : undefined}
            activeOpacity={editMode ? 0.7 : 1}
          >
            <View style={styles.avatarWrapper}>
              <Avatar name={user?.name || "?"} src={displayAvatar} size={100} />
              {editMode && (
                <View style={styles.cameraOverlay}>
                  <Ionicons name="camera" size={16} color={"#fff"} />
                </View>
              )}
            </View>
          </TouchableOpacity>
          {!editMode && (
            <View>
              <View style={styles.userInfo}>
                <Text style={styles.userName}>{profileName}</Text>
                <Text style={styles.userHandle}>@{profileHandle}</Text>
                <Text style={styles.userEmail}>{user?.email}</Text>
                {user?.bio && <Text style={styles.userBio}>{profileBio}</Text>}
              </View>
            </View>
          )}
        </View>
        {editMode && (
          <View style={styles.form}>
            <View style={styles.field}>
              <Text style={styles.fieldLabel}>Name</Text>
              <TextInput
                style={styles.input}
                value={profileName}
                onChangeText={setProfileName}
                placeholder="Your Name"
                placeholderTextColor={Colors.outlineVariant}
                autoCapitalize="words"
              />
            </View>
            <View style={styles.field}>
              <Text style={styles.fieldLabel}>Handle</Text>
              <View style={styles.handleRow}>
                <Text style={styles.atSign}>@</Text>
                <TextInput
                  style={[styles.input, styles.handleInput]}
                  value={profileHandle}
                  onChangeText={(v) =>
                    setProfileHandle(v.toLowerCase().replace(/\s/g, ""))
                  }
                  placeholder="username"
                  placeholderTextColor={Colors.outlineVariant}
                  autoCapitalize="none"
                />
              </View>
            </View>

            <View style={styles.field}>
              <Text style={styles.fieldLabel}>Bio</Text>
              <TextInput
                style={[styles.input, styles.bioInput]}
                value={profileBio}
                onChangeText={setProfileBio}
                placeholder="Tell us about yourself"
                placeholderTextColor={Colors.outlineVariant}
                multiline
                numberOfLines={3}
              />
            </View>
            <TouchableOpacity
              style={styles.saveWrapper}
              onPress={saveProfile}
              disabled={loading}
              activeOpacity={0.88}
            >
              <LinearGradient
                colors={[Colors.primary, Colors.primaryContainer]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.saveBtn}
              >
                {loading ? (
                  <ActivityIndicator color={Colors.primary} />
                ) : (
                  <Text style={styles.saveBtnText}>Save Changes</Text>
                )}
              </LinearGradient>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.cancelBtn}
              onPress={() => {
                setEditMode(false);
                setAvatarUri(null);
              }}
            >
              <Text style={styles.cancelBtnText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        )}

        {!editMode && (
          <View style={styles.optionsSection}>
            <TouchableOpacity style={styles.optionRow}>
              <View style={styles.optionIcon}>
                <Ionicons
                  name="settings-outline"
                  size={20}
                  color={Colors.onSurfaceVariant}
                />
              </View>
              <Text style={styles.optionText}>Settings</Text>
              <Ionicons
                name="chevron-forward"
                size={16}
                color={Colors.outlineVariant}
              />
            </TouchableOpacity>
            <TouchableOpacity style={styles.optionRow}>
              <View style={styles.optionIcon}>
                <Ionicons
                  name="notifications-outline"
                  size={20}
                  color={Colors.onSurfaceVariant}
                />
              </View>
              <Text style={styles.optionText}>Notifications</Text>
              <Ionicons
                name="chevron-forward"
                size={16}
                color={Colors.outlineVariant}
              />
            </TouchableOpacity>
            <TouchableOpacity style={styles.optionRow}>
              <View style={styles.optionIcon}>
                <Ionicons
                  name="lock-closed-outline"
                  size={20}
                  color={Colors.onSurfaceVariant}
                />
              </View>
              <Text style={styles.optionText}>Privacy & Security</Text>
              <Ionicons
                name="chevron-forward"
                size={16}
                color={Colors.outlineVariant}
              />
            </TouchableOpacity>
            <TouchableOpacity style={styles.optionRow}>
              <View style={styles.optionIcon}>
                <Ionicons
                  name="help-circle-outline"
                  size={20}
                  color={Colors.onSurfaceVariant}
                />
              </View>
              <Text style={styles.optionText}>Help & Support</Text>
              <Ionicons
                name="chevron-forward"
                size={16}
                color={Colors.outlineVariant}
              />
            </TouchableOpacity>
          </View>
        )}

        <View style={styles.signOutSection}>
          <TouchableOpacity style={styles.signOutBtn} onPress={handleLogout}>
            <Ionicons name="log-out-outline" size={18} color={Colors.error} />
            <Text style={styles.signOutText}>Sign Out</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

export default profile;
