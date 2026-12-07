import { styles } from "@/assets/styles/AuthScreen.styles";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { ScrollView } from "react-native-gesture-handler";
import { SafeAreaView } from "react-native-safe-area-context";

import { Colors } from "@/assets/constants/Colors";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { SvgXml } from "react-native-svg";
import {
  isClerkAPIResponseError,
  useClerk,
  useSignIn,
  useSignUp,
} from "@clerk/expo";
import { ClerkAPIError } from "@clerk/expo/types";

type Mode = "login" | "register";

const SVG_MARKUP = `<svg width="44" height="31" viewBox="0 0 44 31" fill="none" xmlns="http://www.w3.org/2000/svg">
  <path d="M29.825 11.829 18.797.805a2.75 2.75 0 0 0-3.89 0L.806 14.9a2.75 2.75 0 0 0 0 3.89l11.028 11.023a2.75 2.75 0 0 0 3.89 0l14.1-14.094a2.75 2.75 0 0 0 0-3.889" fill="#d4d4d8"/>
  <path d="M42.892 11.829 31.863.805a2.75 2.75 0 0 0-3.89 0L13.873 14.9a2.75 2.75 0 0 0 0 3.89L24.9 29.811a2.75 2.75 0 0 0 3.89 0l14.1-14.094a2.75 2.75 0 0 0 0-3.889" fill="#27272a"/>
</svg>
`;

const AuthScreen = () => {
  const { signIn } = useSignIn();
  const { signUp } = useSignUp();
  const { setActive } = useClerk();
  const [mode, setMode] = useState<Mode>("login");
  const [name, setName] = useState("");
  const [handle, setHandle] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [verificationCode, setVerificationCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [verifyingMode, setVerifyingMode] = useState<Mode | "login_mfa">(
    "register",
  );

  const router = useRouter();

  const handleSubmit = async () => {
    // setTimeout(() => {
    //   setLoading(false);
    //   setVerifying(true);
    // }, 1500);
    if (!email.trim() || !password.trim())
      return Alert.alert("Validation", "Please Fill all the feilds");
    if (mode === "register" && (!name.trim() || !handle.trim()))
      return Alert.alert("Validation", "Please fill all the feilds");
    setLoading(true);
    try {
      if (mode === "login") {
        if (!signIn) return;
        const result = await signIn.create({
          identifier: email,
          password,
        });
        if (result.error) {
          throw result.error;
        }
        if (signIn.status === "complete") {
          await setActive({ session: signIn.createdSessionId });
          router.replace("/(tabs)");
        } else if (signIn.status === "needs_first_factor" && signIn.emailCode) {
          await signIn.emailCode.sendCode();
          setVerifyingMode("login");
          setVerifying(true);
        } else if (signIn.status === "needs_second_factor" && signIn.mfa) {
          await signIn.mfa.sendEmailCode();
          setVerifyingMode("login_mfa");
          setVerifying(true);
        }
      } else {
        if (!signUp) return;
        const spaceIdx = name.trim().indexOf(" ");
        const firstName =
          spaceIdx !== -1 ? name.trim().substring(0, spaceIdx) : name.trim();
        const lastName =
          spaceIdx !== -1 ? name.trim().substring(spaceIdx + 1) : "";
        const result = await signUp.create({
          emailAddress: email,
          password,
          firstName,
          lastName,
          username: handle.toLowerCase().replace(/\s/g, ""),
        });
        if (result.error) throw result.error;
        const sendResult = await signUp.verifications.sendEmailCode();
        if (sendResult.error) throw sendResult.error;
        setVerifyingMode("register");
        setVerifying(true);
      }
    } catch (error: any) {
      Alert.alert(
        "Authentication Error ",
        error.errors[0].message || error.message || "Something Went wrong",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async () => {
    // setLoading(true);
    // setTimeout(() => {
    //   setLoading(false);
    //   router.replace("/(tabs)");
    // }, 1500);
    if (!verificationCode.trim())
      return Alert.alert("validation", "Please enter the Verification code");
    setLoading(true);
    try {
      if (verifyingMode === "register") {
        if (!signUp) return;
        const result = await signUp.verifications.verifyEmailCode({
          code: verificationCode,
        });
        if (result.error) throw result.error;

        if (signUp.status === "complete") {
          await setActive({ session: signUp.createdSessionId });
          router.replace("/(tabs)");
        } else {
          Alert.alert(
            "Verificaion Failed",
            "Please check the code and tery again.",
          );
        }
      } else {
        if (!signIn) return;
        if (verifyingMode === "login_mfa") {
          await signIn.mfa.verifyEmailCode({
            code: verificationCode,
          });
        } else {
          await signIn.emailCode.verifyCode({
            code: verificationCode,
          });
        }
        if (signIn.status === "complete") {
          await setActive({ session: signIn.createdSessionId });
          router.replace("/(tabs)");
        } else {
          Alert.alert(
            "Verificaion Failed",
            "Please check the code and tery again.",
          );
        }
      }
    } catch (error: any) {
      Alert.alert(
        "Verificaion Failed",
        error.errors[0].message || error.message || "Something went wrong",
      );
    } finally {
      setLoading(true);
    }
  };

  if (verifying) {
    return (
      <SafeAreaView style={styles.safe}>
        <KeyboardAvoidingView
          style={styles.kav}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <ScrollView
            contentContainerStyle={styles.scroll}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.logoRow}>
              <LinearGradient
                colors={[Colors.primaryContainer, Colors.primary]}
                style={styles.logoBox}
              >
                <SvgXml xml={SVG_MARKUP} width={"50%"} height={"50%"} />
              </LinearGradient>
              <Text style={styles.appName}>Messanger</Text>
            </View>
            <Text style={styles.heading}>Verify Email</Text>
            <Text style={styles.subheading}>
              We have sent a 6 digit verification code to {email}
            </Text>

            <View style={styles.form}>
              <View style={styles.field}>
                <Text style={styles.fieldLabel}>Verification Code</Text>
                <TextInput
                  style={styles.input}
                  value={verificationCode}
                  onChangeText={setVerificationCode}
                  placeholder="Enter 6 Digit code"
                  placeholderTextColor={Colors.outlineVariant}
                  keyboardType="number-pad"
                  autoCapitalize="none"
                />
              </View>
              {/* Togle View */}
              <View style={styles.toggleRow}>
                <Text style={styles.toggleText}>Did not receive the Text</Text>
                <TouchableOpacity onPress={() => setVerifying(false)}>
                  <Text style={styles.toggleLink}>Go back</Text>
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                disabled={loading}
                activeOpacity={0.88}
                style={styles.btnWrapper}
                onPress={handleVerify}
              >
                <LinearGradient
                  colors={[Colors.primary, Colors.primaryContainer]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.btn}
                >
                  {loading ? (
                    <ActivityIndicator color={Colors.primary} size={"small"} />
                  ) : (
                    <>
                      <Text style={styles.btnText}>Verify Code</Text>
                      <Ionicons
                        name="arrow-forward"
                        size={18}
                        color={Colors.onPrimary}
                      />
                    </>
                  )}
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    );
  }
  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={styles.kav}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.logoRow}>
            <LinearGradient
              colors={[Colors.primaryContainer, Colors.primary]}
              style={styles.logoBox}
            >
              <SvgXml xml={SVG_MARKUP} width={"50%"} height={"50%"} />
            </LinearGradient>
            <Text style={styles.appName}>Messanger</Text>
          </View>
          <Text style={styles.heading}>
            {mode === "login" ? "Welcome Back" : "Create Account"}
          </Text>
          <Text style={styles.subheading}>
            {mode === "login"
              ? "Sign In to continue Chatting"
              : "Fill in your Details to get started"}
          </Text>

          <View style={styles.form}>
            {mode === "register" && (
              <>
                <View style={styles.field}>
                  <Text style={styles.fieldLabel}>Full Name</Text>
                  <TextInput
                    style={styles.input}
                    value={name}
                    onChangeText={setName}
                    placeholder="Your Name"
                    placeholderTextColor={Colors.outlineVariant}
                    autoCapitalize="words"
                  />
                </View>
                <View style={styles.field}>
                  <Text style={styles.fieldLabel}>Username Handle</Text>
                  <View style={styles.handleRow}>
                    <Text style={styles.atSign}>@</Text>
                    <TextInput
                      style={styles.handleInput}
                      value={handle}
                      onChangeText={(v) =>
                        setHandle(v.toLocaleLowerCase().replace(/\s/g, ""))
                      }
                      placeholder="username"
                      placeholderTextColor={Colors.outlineVariant}
                      autoCapitalize="none"
                    />
                  </View>
                </View>
              </>
            )}
            <View style={styles.field}>
              <Text style={styles.fieldLabel}>Email</Text>
              <TextInput
                style={styles.input}
                value={email}
                onChangeText={setEmail}
                placeholder="example@email.com"
                placeholderTextColor={Colors.outlineVariant}
                autoCapitalize="none"
              />
            </View>
            <View style={styles.field}>
              <Text style={styles.fieldLabel}>Password</Text>
              <TextInput
                style={styles.input}
                value={password}
                onChangeText={setPassword}
                placeholder="****"
                placeholderTextColor={Colors.outlineVariant}
                secureTextEntry
              />
              {/* Togle View */}
              <View style={styles.toggleRow}>
                <Text style={styles.toggleText}>
                  {mode === "login"
                    ? "Don't have an account?"
                    : "Already have an account"}
                </Text>
                <TouchableOpacity
                  onPress={() =>
                    setMode(mode === "login" ? "register" : "login")
                  }
                >
                  <Text style={styles.toggleLink}>
                    {mode === "login" ? "Register" : "Login"}
                  </Text>
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                disabled={loading}
                activeOpacity={0.88}
                style={styles.btnWrapper}
                onPress={handleSubmit}
              >
                <LinearGradient
                  colors={[Colors.primary, Colors.primaryContainer]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.btn}
                >
                  {loading ? (
                    <ActivityIndicator color={Colors.primary} size={"small"} />
                  ) : (
                    <>
                      <Text style={styles.btnText}>
                        {mode === "login" ? "Sign In" : "Create Account"}
                      </Text>
                      <Ionicons
                        name="arrow-forward"
                        size={18}
                        color={Colors.onPrimary}
                      />
                    </>
                  )}
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

export default AuthScreen;
