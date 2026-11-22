import { dummyUsers } from "@/assets/assets";
import { Colors } from "@/assets/constants/Colors";
import { styles } from "@/assets/styles/SearchScreen.styles";
import Avatar from "@/components/Avatar";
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
import type { User as IUser } from "../../types";

const search = () => {
  const [search, setSearch] = useState("");
  const [users, setUsers] = useState<IUser[]>([]);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const fetchUsers = async () => {
    setLoading(true);
    setTimeout(() => {
      setUsers(dummyUsers);
      setLoading(false);
    }, 1000);
  };

  useEffect(() => {
    const timer = setTimeout(fetchUsers, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const startChat = async (user: IUser) => {
    router.push(`/chat/${user._id}`);
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.header}>
        <Text style={styles.title}>Search</Text>
      </View>

      <View style={styles.searchRow}>
        <Ionicons name="search" size={16} color={Colors.outlineVariant} />
        <TextInput
          style={styles.searchInput}
          value={search}
          onChangeText={setSearch}
          placeholder="Search by name, email or handle"
          placeholderTextColor={Colors.outlineVariant}
          autoCapitalize="none"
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

      {loading ? (
        <ActivityIndicator style={{ marginTop: 40 }} color={Colors.primary} />
      ) : (
        <FlatList
          data={users}
          keyExtractor={(u) => u._id}
          contentContainerStyle={styles.list}
          renderItem={({ item: u }) => (
            <TouchableOpacity
              style={styles.userRow}
              onPress={() => startChat(u)}
              activeOpacity={0.7}
            >
              <Avatar
                name={u.name}
                src={u.avatar}
                size={44}
                online={u.isOnline}
              />
              <View style={styles.userInfo}>
                <View style={styles.nameRow}>
                  <Text style={styles.userName}>{u.name}</Text>
                  <Text style={styles.userHandle}>@{u.handle}</Text>
                </View>
                <Text style={styles.userEmail} numberOfLines={1}>
                  {u.email}
                </Text>
              </View>
            </TouchableOpacity>
          )}
          ListEmptyComponent={
            <Text style={styles.empty}>
              {search ? "No users Found" : "Search For People to chat with"}
            </Text>
          }
        />
      )}
    </SafeAreaView>
  );
};

export default search;
