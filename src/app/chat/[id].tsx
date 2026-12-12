import {
  dummyConversationData,
  dummyMessages,
  dummyUserProfile,
  dummyUsers,
} from "@/assets/assets";
import { Colors } from "@/assets/constants/Colors";
import { styles } from "@/assets/styles/ChatScreen.styles";
import Avatar from "@/components/Avatar";
import Bubble from "@/components/Bubble";
import { Ionicons } from "@expo/vector-icons";
import { Platform } from "expo";
import * as ImagePicker from "expo-image-picker";
import { LinearGradient } from "expo-linear-gradient";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import formatTime from "../../utils/formatTime";
import { api, useApp } from "@/context/AppContext";
import { Message } from "@/types";

const ChatScreen = () => {
  const router = useRouter();
  // let { auth, messages, users, selectedConversation, typingUsers } = {
  //   auth: { user: dummyUserProfile },
  //   messages: dummyMessages,
  //   users: dummyUsers,
  //   selectedConversation: dummyConversationData[0],
  //   typingUsers: {
  //     [dummyUsers[0]._id]: true,
  //   },
  // };
  let {
    auth,
    messages,
    users,
    selectedConversation,
    typingUsers,
    setConversations,
    setMessages,
    sendWsEvent,
    setSelectedConversation,
  } = useApp();
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(false);
  const [mediaUri, setMediaUri] = useState<string | null>(null);
  const [mediaMime, setMediaMime] = useState<string>("image/jpeg");
  const [mediaName, setMediaName] = useState<string | null>(null);
  const flatListRef = useRef<FlatList>(null);
  const typingTimerRef = useRef<ReturnType<typeof setTimeout>>(null);
  const { id } = useLocalSearchParams<{ id: string }>();

  const partner = selectedConversation?.participant;

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    const fetchMessages = () => {
      api
        .get(`/api/messages/conversation/${id}/messages`)
        .then(({ data }) => {
          if (data.success) {
            setMessages(data.messages);
            setLoading(false);
          }
        })
        .catch(() => {
          setTimeout(fetchMessages, 1000);
        });
    };
    fetchMessages();
  }, [id]);

  useEffect(() => {
    if (messages.length > 0) {
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 100);
    }
  }, [messages]);

  const deleteChat = () => {
    const msg = "Delete this chat? This canot be undone.";
    Alert.alert("Delete Chat", msg, [
      { text: "Cancle", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          try {
            const { data } = await api.delete(
              `/api/messages/conversations/${selectedConversation?._id}`,
            );
            if (data.success) {
              setConversations((prev) =>
                prev.filter((c) => c._id !== selectedConversation?._id),
              );
              setSelectedConversation(null);
              router.back();
            }
          } catch (error) {
            Alert.alert("Error", "Messages failed to delete");
          }
        },
      },
    ]);
  };

  const pickMedia = async () => {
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
    });
    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      setMediaUri(asset.uri);
      setMediaMime(asset.mimeType || "image/jpeg");
      setMediaName(
        asset.fileName ||
          (asset.mimeType?.startsWith("video") ? "video.mp4" : "photo,jpeg"),
      );
    }
  };

  const handleTyping = (val: string) => {
    setText(val);
    const target = { receviverId: partner?._id };
    if (!target.receviverId) return;
    sendWsEvent({ type: "typing", ...target, isTyping: true });
    if (typingTimerRef.current) {
      clearTimeout(typingTimerRef.current);
      typingTimerRef.current = setTimeout(() => {
        sendWsEvent({ type: "typing", ...target, isTyping: false });
      }, 1500);
    }
  };

  const send = async () => {
    if ((!text.trim() && !mediaUri) || !selectedConversation) return;
    setSending(true);
    // setTimeout(() => {
    //   setSending(false);
    //   setText("");
    //   setMediaUri(null);
    // }, 500);

    try {
      const formData = new FormData();
      formData.append("receiverId", partner!._id);
      if (text.trim()) formData.append("text", text.trim());
      if (mediaUri) {
        formData.append("file", {
          uri: mediaUri,
          type: mediaMime,
          name: mediaName,
        } as any);
      }
      const { data } = await api.post<{ success: boolean; message: Message }>(
        "/api/messages/send",
        formData,
        {
          headers: { "Content-Type": "multipart/form_data" },
        },
      );
      if (data.success) {
        setMessages((prev) => [...prev, data.message]);
        const target = { receiverId: partner!._id };
        sendWsEvent({ type: "message", ...target, payload: data.message });
        setText("");
        setMediaUri(null);
      }
    } catch (error: any) {
      console.error("Error sending Message: ", error);
      Alert.alert(
        "Error",
        error?.message?.data?.message || "Failed to send message",
      );
    } finally {
      setLoading(false);
    }
  };
  const typingEntries = Object.entries(typingUsers).filter(
    ([uid, isTyping]) => {
      if (!isTyping || uid === auth.user?._id) return false;
      return partner?._id === uid;
    },
  );

  if (!selectedConversation) {
    return (
      <SafeAreaView style={styles.safe}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={24} color={Colors.onSurface} />
        </TouchableOpacity>
        <View style={styles.emptyState}>
          <Ionicons
            name="chatbubble-outline"
            size={52}
            color={Colors.outlineVariant}
          />
          <Text style={styles.emptyText}>Conversation Not Found</Text>
        </View>
      </SafeAreaView>
    );
  }

  const headerName = partner!.name;
  const headerAvatar = partner!.avatar;
  const headerSub = partner!.isOnline
    ? "Online"
    : partner?.lastSeen
      ? `Last seen ${formatTime(partner.lastSeen)}`
      : "Offline";
  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={24} color={Colors.onSurface} />
        </TouchableOpacity>
        <Avatar
          name={headerName}
          src={headerAvatar}
          size={38}
          online={partner?.isOnline}
        />
        <View style={styles.headerInfo}>
          <Text style={styles.headerName}>
            {headerName}
            <Text style={styles.headerHandle}>@{partner?.handle}</Text>
          </Text>
          <Text
            style={[
              styles.headerSub,
              partner?.isOnline && { color: Colors.online },
            ]}
          >
            {headerSub}
          </Text>
        </View>

        <View style={styles.headerActions}>
          <TouchableOpacity style={styles.backBtn} onPress={() => {}}>
            <Ionicons
              name="call-outline"
              size={20}
              color={Colors.onSurfaceVariant}
            />
          </TouchableOpacity>
          <TouchableOpacity style={styles.backBtn} onPress={() => {}}>
            <Ionicons
              name="videocam-outline"
              size={20}
              color={Colors.onSurface}
            />
          </TouchableOpacity>
          <TouchableOpacity style={styles.backBtn} onPress={deleteChat}>
            <Ionicons name="trash-outline" size={20} color={Colors.onSurface} />
          </TouchableOpacity>
        </View>
      </View>
      <KeyboardAvoidingView
        style={styles.kav}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={Platform.OS === "ios" ? 90 : 0}
      >
        {loading ? (
          <ActivityIndicator style={{ flex: 1 }} color={Colors.primary} />
        ) : (
          <FlatList
            data={messages}
            keyExtractor={(m) => m._id}
            contentContainerStyle={styles.messageList}
            renderItem={({ item: msg, index }) => {
              const isMine = msg.sender === auth.user?._id;
              const prev = messages[index - 1];
              const showGap = !prev || prev.sender !== msg.sender;
              return (
                <View style={showGap && index > 0 ? { marginTop: 10 } : {}}>
                  <Bubble isMine={isMine} msg={msg} />
                </View>
              );
            }}
            onContentSizeChange={() =>
              flatListRef.current?.scrollToEnd({ animated: false })
            }
            ref={flatListRef}
          />
        )}

        {typingEntries.length > 0 && (
          <View style={styles.typingRow}>
            {typingEntries.map(([uid]) => {
              const u = users?.find((x) => x._id === uid) || partner;
              return (
                <Text style={styles.typingText} key={uid}>
                  {u?.name || "Someone"} is typing...
                </Text>
              );
            })}
          </View>
        )}

        <View style={styles.inputBar}>
          {mediaUri && (
            <View style={styles.mediaPreview}>
              <Image source={{ uri: mediaUri }} style={styles.mediaThumb} />
              <TouchableOpacity
                style={styles.mediaRemove}
                onPress={() => setMediaUri(null)}
              >
                <Ionicons name="close-circle" size={20} color="#fff" />
              </TouchableOpacity>
            </View>
          )}
          <View style={styles.inputRow}>
            <TouchableOpacity style={styles.attachBtn} onPress={pickMedia}>
              <Ionicons
                name="image-outline"
                size={22}
                color={Colors.onSurfaceVariant}
              />
            </TouchableOpacity>
            <TextInput
              style={styles.textInput}
              value={text}
              onChangeText={handleTyping}
              placeholder="Message..."
              placeholderTextColor={Colors.outlineVariant}
              multiline
              maxLength={2000}
            />
            <TouchableOpacity
              disabled={(!text.trim() && !mediaUri) || sending}
              activeOpacity={0.85}
              onPress={send}
            >
              <LinearGradient
                colors={[Colors.primary, Colors.primaryContainer]}
                style={[
                  styles.sendBtn,
                  !text.trim() && !mediaUri && styles.sendBtnDisabled,
                ]}
              >
                {sending ? (
                  <ActivityIndicator color="#fff" size="small" />
                ) : (
                  <Ionicons name="send" size={16} color="#ff" />
                )}
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

export default ChatScreen;
