import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from "react-native";

import { PortalHeader } from "../components/portal/portal-header";
import { PortalSymbol } from "../components/portal/portal-symbol";
import { documentRequestOptions } from "../constants/service-catalog";
import { PortalColors } from "../constants/portal-theme";
import { supabase } from "../lib/supabase";

export default function LoginScreen() {
  const { width } = useWindowDimensions();
  const { returnTo, document } = useLocalSearchParams<{
    returnTo?: string;
    document?: string;
  }>();
  const wide = width >= 900;
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState("");

  async function handleLogin() {
    if (!email.trim() || !password) {
      setMessage("Enter your email address and password to continue.");
      return;
    }

    setLoading(true);
    setMessage("");

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        setMessage(error.message);
        return;
      }

      const role = data.user?.app_metadata?.role;
      if (role === "staff" || role === "admin") {
        router.replace("/staff-dashboard");
        return;
      }

      const requestedDocument = documentRequestOptions.find(
        (option) => option.value === document,
      );

      if (returnTo === "document-request" && requestedDocument) {
        router.replace({
          pathname: "/request-document",
          params: { document: requestedDocument.value },
        });
      } else {
        router.replace("/dashboard");
      }
    } catch {
      setMessage("Unable to sign in right now. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={styles.screen}>
      <PortalHeader
        wide={wide}
        actions={
          <>
            <Pressable
              style={styles.headerLink}
              onPress={() => router.push("/")}
              accessibilityRole="button"
            >
              <Text style={styles.headerLinkText}>Public website</Text>
            </Pressable>
            <Pressable
              style={styles.headerButton}
              onPress={() => router.push("/signup")}
              accessibilityRole="button"
            >
              <Text style={styles.headerButtonText}>Create account</Text>
            </Pressable>
          </>
        }
      />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={[styles.layout, wide && styles.layoutWide]}>
          <View style={[styles.storyPanel, wide && styles.storyPanelWide]}>
            <View style={styles.storyOrbitOne} />
            <View style={styles.storyOrbitTwo} />
            <View style={styles.storyContent}>
              <Text style={styles.storyEyebrow}>RESIDENT ACCESS</Text>
              <Text style={styles.storyTitle}>Barangay services, made easier.</Text>
              <Text style={styles.storyDescription}>
                Sign in to manage your document requests and community
                submissions for Barangay Poblacion.
              </Text>

              <View style={styles.storyServiceList}>
                <View style={styles.storyServiceRow}>
                  <View style={styles.storyIcon}>
                    <PortalSymbol name="document" size={18} color={PortalColors.white} />
                  </View>
                  <Text style={styles.storyServiceText}>Request barangay documents</Text>
                </View>
                <View style={styles.storyServiceRow}>
                  <View style={styles.storyIcon}>
                    <PortalSymbol name="complaint" size={18} color={PortalColors.white} />
                  </View>
                  <Text style={styles.storyServiceText}>Follow your submissions</Text>
                </View>
              </View>

              <View style={styles.storyLocation}>
                <PortalSymbol name="location" size={16} color={PortalColors.gold} />
                <Text style={styles.storyLocationText}>Talisay City, Cebu</Text>
              </View>
            </View>
            <View style={styles.storyDecorativeMark}>
              <PortalSymbol name="home" size={34} color={PortalColors.white} />
            </View>
          </View>

          <View style={styles.formColumn}>
            <View style={styles.formCard}>
              <View style={styles.formIcon}>
                <PortalSymbol name="person" size={23} color={PortalColors.green} />
              </View>
              <Text style={styles.formEyebrow}>WELCOME BACK</Text>
              <Text style={styles.title}>Resident login</Text>
              <Text style={styles.formDescription}>
                Use the email address and password linked to your eBarangay account.
              </Text>

              {message ? (
                <View style={styles.messageBox} accessibilityRole="alert">
                  <Text style={styles.messageText}>{message}</Text>
                </View>
              ) : null}

              <Text style={styles.label}>Email address</Text>
              <TextInput
                style={styles.input}
                placeholder="name@example.com"
                placeholderTextColor="#829087"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
                textContentType="emailAddress"
                editable={!loading}
                returnKeyType="next"
              />

              <View style={styles.passwordLabelRow}>
                <Text style={styles.label}>Password</Text>
                <Pressable
                  onPress={() => router.push("/forgot-password")}
                  disabled={loading}
                  accessibilityRole="button"
                >
                  <Text style={styles.forgotLink}>Forgot password?</Text>
                </Pressable>
              </View>
              <View style={styles.passwordField}>
                <TextInput
                  style={styles.passwordInput}
                  placeholder="Enter your password"
                  placeholderTextColor="#829087"
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={!showPassword}
                  autoComplete="current-password"
                  textContentType="password"
                  editable={!loading}
                  onSubmitEditing={handleLogin}
                  returnKeyType="go"
                />
                <Pressable
                  style={styles.visibilityButton}
                  onPress={() => setShowPassword((visible) => !visible)}
                  accessibilityRole="button"
                  accessibilityLabel={showPassword ? "Hide password" : "Show password"}
                >
                  <PortalSymbol
                    name={showPassword ? "eyeOff" : "eye"}
                    size={20}
                    color={PortalColors.muted}
                  />
                </Pressable>
              </View>

              <Pressable
                style={[styles.submitButton, loading && styles.disabledButton]}
                onPress={handleLogin}
                disabled={loading}
                accessibilityRole="button"
              >
                {loading ? (
                  <ActivityIndicator color={PortalColors.white} />
                ) : (
                  <>
                    <Text style={styles.submitButtonText}>Sign in securely</Text>
                    <PortalSymbol name="arrow" size={17} color={PortalColors.white} />
                  </>
                )}
              </Pressable>

              <View style={styles.registerRow}>
                <Text style={styles.registerPrompt}>New to eBarangay?</Text>
                <Pressable
                  onPress={() => router.push("/signup")}
                  disabled={loading}
                  accessibilityRole="button"
                >
                  <Text style={styles.registerLink}>Create an account</Text>
                </Pressable>
              </View>
            </View>

            <View style={styles.privacyNote}>
              <PortalSymbol name="shield" size={16} color={PortalColors.green} />
              <Text style={styles.privacyText}>
                Your sign-in is handled by the eBarangay resident portal.
              </Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: PortalColors.greenMist,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    padding: 16,
    justifyContent: "center",
  },
  layout: {
    width: "100%",
    maxWidth: 980,
    alignSelf: "center",
    gap: 18,
  },
  layoutWide: {
    flexDirection: "row",
    alignItems: "stretch",
    gap: 28,
  },
  headerLink: {
    padding: 10,
  },
  headerLinkText: {
    color: PortalColors.forest,
    fontSize: 13,
    fontWeight: "700",
  },
  headerButton: {
    backgroundColor: PortalColors.green,
    paddingHorizontal: 15,
    paddingVertical: 11,
    borderRadius: 11,
  },
  headerButtonText: {
    color: PortalColors.white,
    fontSize: 13,
    fontWeight: "800",
  },
  storyPanel: {
    minHeight: 210,
    backgroundColor: PortalColors.forest,
    borderRadius: 22,
    padding: 23,
    overflow: "hidden",
    position: "relative",
  },
  storyPanelWide: {
    flex: 1,
    minHeight: 520,
    padding: 34,
    justifyContent: "center",
  },
  storyContent: {
    zIndex: 1,
    maxWidth: 430,
  },
  storyEyebrow: {
    color: PortalColors.gold,
    fontSize: 10,
    letterSpacing: 1.5,
    fontWeight: "800",
    marginBottom: 13,
  },
  storyTitle: {
    color: PortalColors.white,
    fontSize: 25,
    lineHeight: 32,
    fontWeight: "800",
    maxWidth: 360,
  },
  storyDescription: {
    color: "#D5E2D8",
    fontSize: 13,
    lineHeight: 20,
    marginTop: 10,
    maxWidth: 390,
  },
  storyServiceList: {
    gap: 11,
    marginTop: 22,
  },
  storyServiceRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  storyIcon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: "rgba(255,255,255,0.13)",
    alignItems: "center",
    justifyContent: "center",
  },
  storyServiceText: {
    color: PortalColors.white,
    fontSize: 12,
    fontWeight: "600",
  },
  storyLocation: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 26,
  },
  storyLocationText: {
    color: "#D5E2D8",
    fontSize: 12,
    fontWeight: "700",
  },
  storyOrbitOne: {
    position: "absolute",
    right: -95,
    top: -85,
    width: 260,
    height: 260,
    borderRadius: 130,
    borderWidth: 1,
    borderColor: "rgba(212,180,106,0.32)",
  },
  storyOrbitTwo: {
    position: "absolute",
    right: -42,
    top: -30,
    width: 155,
    height: 155,
    borderRadius: 78,
    backgroundColor: "rgba(255,255,255,0.05)",
  },
  storyDecorativeMark: {
    display: "none",
    position: "absolute",
    width: 78,
    height: 78,
    borderRadius: 26,
    right: 38,
    bottom: 42,
    borderWidth: 1,
    borderColor: "rgba(212,180,106,0.55)",
    alignItems: "center",
    justifyContent: "center",
    transform: [{ rotate: "12deg" }],
  },
  formColumn: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  formCard: {
    width: "100%",
    maxWidth: 510,
    backgroundColor: PortalColors.white,
    borderRadius: 22,
    padding: 23,
    borderWidth: 1,
    borderColor: PortalColors.border,
    shadowColor: PortalColors.forest,
    shadowOpacity: 0.06,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 2,
  },
  formIcon: {
    width: 45,
    height: 45,
    borderRadius: 15,
    backgroundColor: PortalColors.greenSoft,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  formEyebrow: {
    color: PortalColors.green,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.4,
    marginBottom: 6,
  },
  title: {
    color: PortalColors.ink,
    fontSize: 28,
    fontWeight: "800",
    letterSpacing: -0.5,
  },
  formDescription: {
    color: PortalColors.muted,
    fontSize: 13,
    lineHeight: 20,
    marginTop: 8,
    marginBottom: 22,
  },
  messageBox: {
    backgroundColor: PortalColors.dangerSoft,
    borderWidth: 1,
    borderColor: "#F1C8C5",
    borderRadius: 11,
    padding: 12,
    marginBottom: 15,
  },
  messageText: {
    color: PortalColors.danger,
    fontSize: 13,
    lineHeight: 19,
  },
  label: {
    color: PortalColors.ink,
    fontSize: 13,
    fontWeight: "700",
    marginBottom: 8,
  },
  input: {
    height: 50,
    backgroundColor: "#FBFCFB",
    borderWidth: 1,
    borderColor: PortalColors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    color: PortalColors.ink,
    fontSize: 14,
    marginBottom: 17,
  },
  passwordLabelRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  forgotLink: {
    color: PortalColors.green,
    fontSize: 12,
    fontWeight: "800",
    marginBottom: 8,
  },
  passwordField: {
    minHeight: 50,
    backgroundColor: "#FBFCFB",
    borderWidth: 1,
    borderColor: PortalColors.border,
    borderRadius: 12,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 20,
  },
  passwordInput: {
    flex: 1,
    height: 50,
    paddingHorizontal: 14,
    color: PortalColors.ink,
    fontSize: 14,
  },
  visibilityButton: {
    width: 48,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
  },
  submitButton: {
    minHeight: 51,
    backgroundColor: PortalColors.green,
    borderRadius: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  submitButtonText: {
    color: PortalColors.white,
    fontSize: 14,
    fontWeight: "800",
  },
  disabledButton: {
    opacity: 0.65,
  },
  registerRow: {
    flexDirection: "row",
    justifyContent: "center",
    flexWrap: "wrap",
    gap: 5,
    marginTop: 20,
  },
  registerPrompt: {
    color: PortalColors.muted,
    fontSize: 12,
  },
  registerLink: {
    color: PortalColors.green,
    fontSize: 12,
    fontWeight: "800",
  },
  privacyNote: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    paddingVertical: 15,
    paddingHorizontal: 8,
  },
  privacyText: {
    color: PortalColors.muted,
    fontSize: 11,
  },
});
