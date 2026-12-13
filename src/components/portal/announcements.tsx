import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View, useWindowDimensions } from "react-native";

import { PortalColors } from "../../constants/portal-theme";
import { supabase } from "../../lib/supabase";
import { PortalSymbol } from "./portal-symbol";

type Announcement = { id: string; title: string; body: string; published_at: string | null };
type AnnouncementState =
  | { status: "loading" | "error" }
  | { status: "ready"; rows: Announcement[] };

export function Announcements() {
  const { width } = useWindowDimensions();
  const [state, setState] = useState<AnnouncementState>({ status: "loading" });

  useFocusEffect(
    useCallback(() => {
      let active = true;

      async function loadAnnouncements() {
        setState({ status: "loading" });
        try {
          const { data, error } = await supabase
            .schema("public")
            .from("announcements")
            .select("id, title, body, published_at")
            .eq("is_published", true)
            .order("published_at", { ascending: false, nullsFirst: false });

          if (error) throw error;
          if (active) setState({ status: "ready", rows: data ?? [] });
        } catch {
          if (active) setState({ status: "error" });
        }
      }

      void loadAnnouncements();
      return () => {
        active = false;
      };
    }, []),
  );

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.icon}>
          <PortalSymbol name="complaint" size={22} color={PortalColors.green} />
        </View>
        <Text accessibilityRole="header" style={styles.heading}>Announcements</Text>
      </View>
      {state.status === "loading" && <ActivityIndicator color={PortalColors.green} />}
      {state.status === "error" && (
        <Text style={styles.body}>Unable to load announcements. Try reopening the dashboard.</Text>
      )}
      {state.status === "ready" && (
        state.rows.length === 0
          ? <Text style={styles.body}>No announcements have been published yet.</Text>
          : <View style={styles.grid}>
            {state.rows.map((row) => (
              <View key={row.id} style={[styles.item, width >= 850 && styles.desktopItem]}>
                {row.published_at && (
                  <Text style={styles.date}>
                    {new Date(row.published_at).toLocaleDateString("en-PH", {
                      year: "numeric", month: "short", day: "numeric", timeZone: "Asia/Manila",
                    })}
                  </Text>
                )}
                <Text style={styles.title}>{row.title}</Text>
                <Text style={styles.body}>{row.body}</Text>
              </View>
            ))}
          </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: PortalColors.white,
    borderColor: PortalColors.border,
    borderWidth: 1,
    borderRadius: 18,
    padding: 19,
    gap: 10,
  },
  header: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 4 },
  icon: { width: 42, height: 42, borderRadius: 13, backgroundColor: PortalColors.greenSoft, alignItems: "center", justifyContent: "center" },
  heading: { color: PortalColors.forest, fontSize: 19, fontWeight: "800" },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  item: { width: "100%", backgroundColor: PortalColors.greenSoft, borderRadius: 12, padding: 14, gap: 6 },
  desktopItem: { width: "48%", flexGrow: 1 },
  date: { color: PortalColors.forest, fontSize: 12, fontWeight: "600" },
  title: { color: PortalColors.ink, fontSize: 16, fontWeight: "700" },
  body: { color: PortalColors.muted, fontSize: 14, lineHeight: 21 },
});
