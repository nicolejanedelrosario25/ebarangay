import * as Linking from "expo-linking";
import { router } from "expo-router";
import { useEffect, useState } from "react";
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
import { PortalColors } from "../constants/portal-theme";
import { supabase } from "../lib/supabase";

export default function ResetPasswordScreen() {
  const { width } = useWindowDimensions();
  const incomingURL = Linking.useLinkingURL();
  const [restoringSession, setRestoringSession] = useState(true);
  const [sessionReady, setSessionReady] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let isActive = true;

    async function restoreRecoverySession() {
      setRestoringSession(true);
      setMessage("");

      try {
        if (incomingURL) {
          const [urlWithoutHash, hash = ""] = incomingURL.split("#");
          const query = urlWithoutHash.split("?")[1] ?? "";
          const queryParams = new URLSearchParams(query);
          const hashParams = new URLSearchParams(hash);
          const code = queryParams.get("code");
          const accessToken =
            hashParams.get("access_token") ?? queryParams.get("access_token");
          const refreshToken =
            hashParams.get("refresh_token") ?? queryParams.get("refresh_token");
          const authError =
            hashParams.get("error_description") ??
            queryParams.get("error_description");

          if (authError) {
            throw new Error(decodeURIComponent(authError.replace(/\+/g, " ")));
          }

          if (code) {
            const { error } = await supabase.auth.exchangeCodeForSession(code);
            if (error) throw error;
          } else if (accessToken && refreshToken) {
            const { error } = await supabase.auth.setSession({
              access_token: accessToken,
              refresh_token: refreshToken,
            });
            if (error) throw error;
          }
        }

        const { data, error } = await supabase.auth.getSession();
        if (error) throw error;

        if (isActive) {
          setSessionReady(Boolean(data.session));
          if (!data.session) {
            setMessage("This reset link is missing or has expired. Request a new one to continue.");
          }
        }
      } catch (error) {
        if (isActive) {
          setSessionReady(false);
          setMessage(
            error instanceof Error
              ? error.message
              : "Unable to verify this reset link. Request a new one to continue.",
          );
        }
      } finally {
        if (isActive) setRestoringSession(false);
      }
    }

    void restoreRecoverySession();
    return () => {
      isActive = false;
    };
  }, [incomingURL]);

  async function updatePassword() {
    if (password.length < 6) {
      setMessage("Your new password must contain at least 6 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setMessage("The passwords do not match.");
      return;
    }

    setSaving(true);
    setMessage("");
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) {
        setMessage(error.message);
        return;
      }
      router.replace("/dashboard");
    } catch {
      setMessage("Unable to update your password. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  const wide = width >= 800;

  return (
    <View style={styles.screen}>
      <PortalHeader
        wide={wide}
        actions={
          <Pressable
            style={styles.headerButton}
            onPress={() => router.push("/login")}
            accessibilityRole="button"
          >
            <Text style={styles.headerButtonText}>Resident login</Text>
          </Pressable>
        }
      />
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        <View style={styles.card}>
          <View style={styles.iconBox}>
            <PortalSymbol name="shield" size={23} color={PortalColors.green} />
          </View>
          <Text style={styles.eyebrow}>SECURE ACCOUNT RECOVERY</Text>
          <Text style={styles.title}>Choose a new password</Text>
          <Text style={styles.description}>
            Set a new password for your eBarangay resident account.
          </Text>

          {restoringSession ? (
            <View style={styles.loadingBox}>
              <ActivityIndicator color={PortalColors.green} />
              <Text style={styles.loadingText}>Verifying your reset link...</Text>
            </View>
          ) : sessionReady ? (
            <>
              {message ? (
                <View style={styles.errorBox} accessibilityRole="alert">
                  <Text style={styles.errorText}>{message}</Text>
                </View>
              ) : null}
              <Text style={styles.label}>New password</Text>
              <View style={styles.passwordField}>
                <TextInput
                  style={styles.passwordInput}
                  placeholder="At least 6 characters"
                  placeholderTextColor="#829087"
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={!showPassword}
                  autoComplete="new-password"
                  editable={!saving}
                />
                <Pressable
                  style={styles.visibilityButton}
                  onPress={() => setShowPassword((visible) => !visible)}
                  accessibilityRole="button"
                  accessibilityLabel={showPassword ? "Hide passwords" : "Show passwords"}
                >
                  <PortalSymbol
                    name={showPassword ? "eyeOff" : "eye"}
                    size={20}
                    color={PortalColors.muted}
                  />
                </Pressable>
              </View>
              <Text style={styles.label}>Confirm new password</Text>
              <TextInput
                style={styles.input}
                placeholder="Re-enter your new password"
                placeholderTextColor="#829087"
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                secureTextEntry={!showPassword}
                autoComplete="new-password"
                editable={!saving}
              />
              <Pressable
                style={[styles.submitButton, saving && styles.disabledButton]}
                onPress={updatePassword}
                disabled={saving}
                accessibilityRole="button"
              >
                {saving ? (
                  <ActivityIndicator color={PortalColors.white} />
                ) : (
                  <Text style={styles.submitText}>Update password</Text>
                )}
              </Pressable>
            </>
          ) : (
            <View>
              <View style={styles.errorBox} accessibilityRole="alert">
                <Text style={styles.errorText}>{message}</Text>
              </View>
              <Pressable
                style={styles.submitButton}
                onPress={() => router.replace("/forgot-password")}
                accessibilityRole="button"
              >
                <Text style={styles.submitText}>Request a new reset link</Text>
              </Pressable>
            </View>
          )}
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
  scrollContent: {
    flexGrow: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
  },
  card: {
    width: "100%",
    maxWidth: 480,
    backgroundColor: PortalColors.white,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: PortalColors.border,
    padding: 26,
    shadowColor: PortalColors.forest,
    shadowOpacity: 0.06,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 2,
  },
  iconBox: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: PortalColors.greenSoft,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 18,
  },
  eyebrow: {
    color: PortalColors.green,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.4,
    marginBottom: 7,
  },
  title: {
    color: PortalColors.ink,
    fontSize: 26,
    fontWeight: "800",
  },
  description: {
    color: PortalColors.muted,
    fontSize: 14,
    lineHeight: 21,
    marginTop: 10,
    marginBottom: 22,
  },
  loadingBox: {
    alignItems: "center",
    gap: 10,
    padding: 18,
  },
  loadingText: {
    color: PortalColors.muted,
    fontSize: 13,
  },
  errorBox: {
    backgroundColor: PortalColors.dangerSoft,
    borderWidth: 1,
    borderColor: "#F1C8C5",
    borderRadius: 11,
    padding: 12,
    marginBottom: 15,
  },
  errorText: {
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
  passwordField: {
    minHeight: 50,
    backgroundColor: "#FBFCFB",
    borderWidth: 1,
    borderColor: PortalColors.border,
    borderRadius: 12,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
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
  submitButton: {
    minHeight: 51,
    backgroundColor: PortalColors.green,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  submitText: {
    color: PortalColors.white,
    fontSize: 14,
    fontWeight: "800",
  },
  disabledButton: {
    opacity: 0.65,
  },
  headerButton: {
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 11,
    backgroundColor: PortalColors.greenSoft,
  },
  headerButtonText: {
    color: PortalColors.forest,
    fontSize: 13,
    fontWeight: "800",
  },
});
