import { router, useFocusEffect } from "expo-router";
import Head from "expo-router/head";
import { useCallback, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from "react-native";

import { PortalHeader } from "../components/portal/portal-header";
import { PublishAnnouncement } from "../components/portal/publish-announcement";
import { PortalColors, PortalLayout } from "../constants/portal-theme";
import { supabase } from "../lib/supabase";

export default function StaffAnnouncementsScreen() {
  const { width } = useWindowDimensions();
  const [access, setAccess] = useState<"checking" | "granted" | "denied" | "error">("checking");

  useFocusEffect(useCallback(() => {
    let active = true;
    setAccess("checking");
    void supabase.auth.getUser().then(({ data, error }) => {
      if (!active) return;
      if (error || !data.user) {
        if (!error || error.name === "AuthSessionMissingError") router.replace("/login");
        else setAccess("error");
        return;
      }
      const role = data.user.app_metadata?.role;
      setAccess(role === "staff" || role === "admin" ? "granted" : "denied");
    }).catch(() => {
      if (active) setAccess("error");
    });
    return () => { active = false; };
  }, []));

  return (
    <View style={styles.screen}>
      <Head><title>Staff Announcements | eBarangay</title></Head>
      <PortalHeader wide={width >= 900} />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.scroll}>
        <View style={styles.page}>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.replace(access === "denied" ? "/dashboard" : "/staff-dashboard")}
            style={styles.back}
          >
            <Text style={styles.backText}>← {access === "denied" ? "Resident dashboard" : "Staff dashboard"}</Text>
          </Pressable>
          <View style={styles.hero}>
            <Text accessibilityRole="header" style={styles.title}>Manage announcements</Text>
            <Text style={styles.subtitle}>Publish notices, update their content, or unpublish them from the resident dashboard.</Text>
          </View>
          {access === "granted" && <PublishAnnouncement />}
          {access === "checking" && <ActivityIndicator color={PortalColors.green} />}
          {access === "denied" && <Text style={styles.backText}>Staff access is required.</Text>}
          {access === "error" && <Text style={styles.backText}>Unable to verify staff access. Reopen this page to try again.</Text>}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: PortalColors.greenMist },
  scroll: { padding: 18, paddingBottom: 40 },
  page: { width: "100%", maxWidth: PortalLayout.maxWidth, alignSelf: "center", gap: 16 },
  back: { alignSelf: "flex-start", paddingVertical: 13 },
  backText: { color: PortalColors.green, fontSize: 14, fontWeight: "700" },
  hero: { backgroundColor: PortalColors.forest, padding: 24, borderRadius: 20, gap: 8 },
  title: { color: PortalColors.white, fontSize: 28, fontWeight: "800" },
  subtitle: { color: PortalColors.greenSoft, fontSize: 14, lineHeight: 21 },
});
