import { dummyConversationData } from "@/assets/assets";
import { Colors } from "@/assets/constants/Colors";
import { styles } from "@/assets/styles/MessagesScreen.styles";
import ConvoItem from "@/components/ConvoItem";
import StoriesBar from "@/components/StoriesBar";
import StoryViewer from "@/components/StoryViewer";
import { api, useApp } from "@/context/AppContext";
import { Conversation, UserStory } from "@/types";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const MessagesScreen = () => {
  // const [conversations, setConversations] = useState<Conversation[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [selectedStory, setSelectedStory] = useState<UserStory | null>(null);

  const {
    setSelectedConversation,
    conversations,
    setConversations,
    selectedConversation,
  } = useApp();

  const router = useRouter();

  const fetchConversations = () => {
    setLoading(true);
    // setTimeout(() => {
    //   setConversation(dummyConversationData as any);
    //   setLoading(false);
    // }, 1000);

    api
      .get<{ success: boolean; conversations: Conversation[] }>(
        "/api/messages/conversations",
      )
      .then(({ data }) => {
        if (data.success) setConversations(data.conversations);
        setLoading(false);
      })
      .catch(() => {
        setTimeout(fetchConversations, 1000);
      });
  };

  useEffect(() => {
    fetchConversations();
  }, []);

  const lowerSeach = search.toLowerCase();
  const filtered = search
    ? conversations.filter(
        (c) =>
          c.participant?.name.toLocaleLowerCase().includes(lowerSeach) ||
          c.participant?.handle.toLowerCase().includes(lowerSeach),
      )
    : conversations;

  const openConvo = (c: Conversation) => {
    setSelectedConversation(c);
    router.push(`/chat/${c._id}`);
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.header}>
        <Text style={styles.title}>Conversations</Text>
        <View style={styles.headerRight}>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{conversations.length}</Text>
          </View>
        </View>
      </View>

      <View style={styles.searchRow}>
        <Ionicons name="search" size={16} color={Colors.outlineVariant} />
        <TextInput
          style={styles.searchInput}
          value={search}
          onChangeText={setSearch}
          placeholder="Search Conversation..."
          placeholderTextColor={Colors.outlineVariant}
        />
        {search.length > 0 && (
          <TouchableOpacity onPress={() => setSearch("")}>
            <Ionicons
              name="close-circle"
              size={16}
              color={Colors.outlineVariant}
            />
          </TouchableOpacity>
        )}
      </View>
      <StoriesBar onViewStory={(us) => setSelectedStory(us)} />
      {selectedStory && (
        <StoryViewer
          userStory={selectedStory}
          onClose={() => setSelectedStory(null)}
        />
      )}
      <View style={styles.divider} />

      {loading ? (
        <ActivityIndicator style={{ marginTop: 40 }} color={Colors.primary} />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(c) => c._id}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => (
            <ConvoItem
              convo={item}
              selected={false}
              onPress={() => openConvo(item)}
            />
          )}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons
                name="chatbubble-outline"
                size={44}
                color={Colors.outlineVariant}
              />
              <Text style={styles.emptyTitle}>No Conversations yet</Text>
              <Text style={styles.emptySubtitle}>Go to search to start</Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
};

export default MessagesScreen;
