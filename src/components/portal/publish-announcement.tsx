import { useRef, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { PortalColors } from "../../constants/portal-theme";
import { supabase } from "../../lib/supabase";

export function PublishAnnouncement() {
  const [expanded, setExpanded] = useState(false);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ text: string; error?: boolean }>();
  const submitting = useRef(false);

  async function publish() {
    if (submitting.current || !title.trim() || !body.trim()) return;
    submitting.current = true;
    setSaving(true);
    setFeedback(undefined);

    try {
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError || !user) throw new Error("Sign in again before publishing.");

      const { error } = await supabase.schema("public").from("announcements").insert({
        title: title.trim(),
        body: body.trim(),
        is_published: true,
        published_at: new Date().toISOString(),
        created_by: user.id,
      });
      if (error) throw new Error(error.message);
      setTitle("");
      setBody("");
      setExpanded(false);
      setFeedback({ text: "Announcement published. Residents can see it on their dashboard." });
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
          onPress={() => setExpanded((open) => !open)}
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
            <Text style={styles.buttonText}>{saving ? "Publishing…" : "Publish announcement"}</Text>
          </Pressable>
        </>
      )}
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
});
