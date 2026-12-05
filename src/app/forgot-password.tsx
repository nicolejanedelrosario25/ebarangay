import * as Linking from "expo-linking";
import { router } from "expo-router";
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
import { PortalColors } from "../constants/portal-theme";
import { supabase } from "../lib/supabase";

export default function ForgotPasswordScreen() {
  const { width } = useWindowDimensions();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [message, setMessage] = useState("");

  async function sendResetLink() {
    if (!email.trim()) {
      setMessage("Enter the email address linked to your account.");
      return;
    }

    setLoading(true);
    setMessage("");

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(
        email.trim(),
        { redirectTo: Linking.createURL("reset-password") },
      );

      if (error) {
        setMessage(error.message);
        return;
      }

      setSent(true);
    } catch {
      setMessage("Unable to send a reset link right now. Please try again.");
    } finally {
      setLoading(false);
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
            <Text style={styles.headerButtonText}>Back to login</Text>
          </Pressable>
        }
      />
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        <View style={styles.card}>
          <View style={styles.iconBox}>
            <PortalSymbol name="mail" size={23} color={PortalColors.green} />
          </View>
          <Text style={styles.eyebrow}>ACCOUNT RECOVERY</Text>
          <Text style={styles.title}>{sent ? "Check your email" : "Reset your password"}</Text>
          <Text style={styles.description}>
            {sent
              ? "If an account exists for this address, Supabase will send a secure password reset link. Open it on this device to choose a new password."
              : "Enter the email address for your resident account and we will send a secure reset link."}
          </Text>

          {message ? (
            <View style={styles.errorBox} accessibilityRole="alert">
              <Text style={styles.errorText}>{message}</Text>
            </View>
          ) : null}

          {!sent ? (
            <>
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
                editable={!loading}
              />
              <Pressable
                style={[styles.submitButton, loading && styles.disabledButton]}
                onPress={sendResetLink}
                disabled={loading}
                accessibilityRole="button"
              >
                {loading ? (
                  <ActivityIndicator color={PortalColors.white} />
                ) : (
                  <Text style={styles.submitText}>Send reset link</Text>
                )}
              </Pressable>
            </>
          ) : (
            <View style={styles.sentNote}>
              <PortalSymbol name="shield" size={18} color={PortalColors.green} />
              <Text style={styles.sentNoteText}>
                Password reset is handled securely by Supabase Auth.
              </Text>
            </View>
          )}

          <Pressable
            style={styles.loginLink}
            onPress={() => router.replace("/login")}
            accessibilityRole="button"
          >
            <Text style={styles.loginLinkText}>Return to resident login</Text>
          </Pressable>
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
    fontSize: 27,
    fontWeight: "800",
  },
  description: {
    color: PortalColors.muted,
    fontSize: 14,
    lineHeight: 21,
    marginTop: 10,
    marginBottom: 22,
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
  sentNote: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: PortalColors.greenSoft,
    padding: 14,
    borderRadius: 12,
  },
  sentNoteText: {
    color: PortalColors.forest,
    fontSize: 12,
    lineHeight: 18,
    flex: 1,
  },
  loginLink: {
    alignSelf: "center",
    padding: 15,
    marginTop: 8,
  },
  loginLinkText: {
    color: PortalColors.green,
    fontSize: 13,
    fontWeight: "700",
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
