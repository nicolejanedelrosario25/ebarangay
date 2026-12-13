import { useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { PortalColors } from "../../constants/portal-theme";
import { supabase } from "../../lib/supabase";

type Notice = { id: string; title: string; body: string; is_published: boolean };

export function PublishAnnouncement() {
  const [expanded, setExpanded] = useState(false);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ text: string; error?: boolean }>();
  const submitting = useRef(false);
  const [history, setHistory] = useState<Notice[]>([]);
  const [historyStatus, setHistoryStatus] = useState<"loading" | "ready" | "error">("loading");
  const [editing, setEditing] = useState<string>();
  const [confirmDelete, setConfirmDelete] = useState<string>();

  const loadHistory = useCallback(async () => {
    setHistoryStatus("loading");
    try {
      const { data, error } = await supabase.schema("public").from("announcements")
        .select("id, title, body, is_published")
        .order("created_at", { ascending: false });
      if (error) throw error;
      setHistory(data ?? []);
      setHistoryStatus("ready");
    } catch {
      setHistoryStatus("error");
    }
  }, []);

  useFocusEffect(useCallback(() => { void loadHistory(); }, [loadHistory]));

  async function changeNotice(notice: Notice, remove: boolean) {
    if (submitting.current) return;
    submitting.current = true;
    setSaving(true);
    setFeedback(undefined);
    try {
      const table = supabase.schema("public").from("announcements");
      const now = new Date().toISOString();
      const query = remove ? table.delete() : table.update({
        is_published: !notice.is_published,
        published_at: notice.is_published ? null : now,
        updated_at: now,
      });
      const { error } = await query.eq("id", notice.id).select("id").single();
      if (error) throw new Error(error.message);
      setConfirmDelete(undefined);
      setFeedback({ text: remove ? "Announcement deleted." : "Publication status updated." });
      await loadHistory();
    } catch (error) {
      setFeedback({ text: error instanceof Error ? error.message : "Unable to update the announcement.", error: true });
    } finally {
      submitting.current = false;
      setSaving(false);
    }
  }

  async function publish() {
    if (submitting.current || !title.trim() || !body.trim()) return;
    submitting.current = true;
    setSaving(true);
    setFeedback(undefined);

    try {
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError || !user) throw new Error("Sign in again before publishing.");

      const table = supabase.schema("public").from("announcements");
      const fields = { title: title.trim(), body: body.trim() };
      const { error } = editing
        ? await table.update({ ...fields, updated_at: new Date().toISOString() })
            .eq("id", editing).select("id").single()
        : await table.insert({
        ...fields,
        is_published: true,
        published_at: new Date().toISOString(),
        created_by: user.id,
      });
      if (error) throw new Error(error.message);
      setTitle("");
      setBody("");
      setExpanded(false);
      setFeedback({ text: editing ? "Changes saved." : "Announcement published." });
      setEditing(undefined);
      await loadHistory();
    } catch (error) {
      setFeedback({
        text: error instanceof Error ? error.message : "Unable to publish. Try again.",
        error: true,
      });
    } finally {
      submitting.current = false;
      setSaving(false);
    }
  }

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Text accessibilityRole="header" style={styles.heading}>Announcements</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded, disabled: saving }}
          disabled={saving}
          onPress={() => {
            setEditing(undefined);
            setTitle("");
            setBody("");
            setExpanded(!expanded);
          }}
          style={styles.secondary}
        >
          <Text style={styles.label}>{expanded ? "Close editor" : "New announcement"}</Text>
        </Pressable>
      </View>
      {expanded && (
        <>
          <Text style={styles.label}>Title</Text>
          <TextInput accessibilityLabel="Announcement title" style={styles.input}
            value={title} onChangeText={setTitle} maxLength={160} editable={!saving} />
          <Text style={styles.label}>Message</Text>
          <TextInput accessibilityLabel="Announcement message" style={[styles.input, styles.message]}
            value={body} onChangeText={setBody} maxLength={5000} editable={!saving} multiline />
          <Pressable
            accessibilityRole="button"
            disabled={saving || !title.trim() || !body.trim()}
            onPress={() => void publish()}
            style={[styles.primary, (saving || !title.trim() || !body.trim()) && styles.disabled]}
          >
            <Text style={styles.buttonText}>{saving ? "Saving…" : editing ? "Save changes" : "Publish announcement"}</Text>
          </Pressable>
        </>
      )}
      <Text accessibilityRole="header" style={styles.heading}>Announcement history</Text>
      {historyStatus === "loading" && <Text style={styles.label}>Loading announcements…</Text>}
      {historyStatus === "error" && (
        <Pressable accessibilityRole="button" onPress={() => void loadHistory()} style={styles.secondary}>
          <Text style={styles.label}>Unable to load history. Retry</Text>
        </Pressable>
      )}
      {historyStatus === "ready" && history.length === 0 && <Text style={styles.label}>No announcements yet.</Text>}
      {historyStatus === "ready" && history.map((notice) => (
        <View key={notice.id} style={styles.historyItem}>
          <View style={styles.actions}>
            <Text accessibilityRole="header" style={styles.noticeTitle}>{notice.title}</Text>
            <Text style={[styles.badge, notice.is_published && styles.publishedBadge]}>
              {notice.is_published ? "Published" : "Unpublished"}
            </Text>
          </View>
          <Text numberOfLines={2}>{notice.body}</Text>
          {confirmDelete === notice.id ? (
            <>
              <Text style={styles.error}>Permanently delete this announcement?</Text>
              <View style={styles.actions}>
                <Pressable accessibilityRole="button" disabled={saving} style={styles.secondary} onPress={() => setConfirmDelete(undefined)}>
                  <Text style={styles.label}>Cancel</Text>
                </Pressable>
                <Pressable accessibilityRole="button" disabled={saving} style={styles.secondary} onPress={() => void changeNotice(notice, true)}>
                  <Text style={styles.error}>Confirm delete</Text>
                </Pressable>
              </View>
            </>
          ) : (
            <View style={styles.actions}>
              <Pressable accessibilityRole="button" disabled={saving} style={styles.secondary} onPress={() => {
                setEditing(notice.id);
                setTitle(notice.title);
                setBody(notice.body);
                setExpanded(true);
                setFeedback({ text: `Editing “${notice.title}” in the editor above.` });
              }}>
                <Text style={styles.label}>Edit</Text>
              </Pressable>
              <Pressable accessibilityRole="button" disabled={saving} style={styles.secondary} onPress={() => void changeNotice(notice, false)}>
                <Text style={styles.label}>{notice.is_published ? "Unpublish" : "Publish"}</Text>
              </Pressable>
              <Pressable accessibilityRole="button" disabled={saving || editing === notice.id} style={styles.secondary} onPress={() => setConfirmDelete(notice.id)}>
                <Text style={styles.error}>Delete</Text>
              </Pressable>
            </View>
          )}
        </View>
      ))}
      {feedback && (
        <Text accessibilityRole="alert" style={[styles.label, feedback.error && styles.error]}>
          {feedback.text}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: PortalColors.white, borderColor: PortalColors.border,
    borderWidth: 1, borderRadius: 18, padding: 18, gap: 10, marginBottom: 16,
  },
  header: {
    flexDirection: "row", flexWrap: "wrap", alignItems: "center",
    justifyContent: "space-between", gap: 10,
  },
  heading: { color: PortalColors.forest, fontSize: 18, fontWeight: "800" },
  label: { color: PortalColors.ink, fontSize: 14, fontWeight: "600" },
  secondary: { backgroundColor: PortalColors.greenSoft, padding: 12, borderRadius: 10 },
  input: {
    minHeight: 46, borderWidth: 1, borderColor: PortalColors.border,
    borderRadius: 10, padding: 12, color: PortalColors.ink, fontSize: 15,
  },
  message: { minHeight: 105, textAlignVertical: "top" },
  primary: {
    alignSelf: "flex-start", backgroundColor: PortalColors.green, borderRadius: 10, padding: 12,
  },
  disabled: { opacity: 0.5 },
  buttonText: { color: PortalColors.white, fontWeight: "700" },
  error: { color: PortalColors.danger },
  historyItem: {
    borderWidth: 1, borderColor: PortalColors.border, borderRadius: 12,
    backgroundColor: PortalColors.greenMist, padding: 14, gap: 10,
  },
  noticeTitle: { color: PortalColors.ink, fontSize: 16, fontWeight: "700", flexShrink: 1 },
  badge: {
    backgroundColor: PortalColors.white, color: PortalColors.muted, fontWeight: "700",
    fontSize: 12, borderRadius: 10, paddingHorizontal: 8, paddingVertical: 4,
  },
  publishedBadge: { backgroundColor: PortalColors.greenSoft, color: PortalColors.green },
  actions: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8 },
});
