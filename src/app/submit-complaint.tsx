import { Picker } from "@react-native-picker/picker";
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

const complaintCategories = [
  "Noise Disturbance",
  "Neighborhood Dispute",
  "Public Safety",
  "Sanitation and Waste",
  "Road or Street Concern",
  "Other",
];

export default function SubmitComplaintScreen() {
  const { width } = useWindowDimensions();
  const wide = width >= 980;
  const gridWide = width >= 700;
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState(complaintCategories[0]);
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  async function handleSubmit() {
    if (!title.trim() || !category || !description.trim() || !location.trim()) {
      setErrorMessage("Please complete all required fields.");
      return;
    }

    setSubmitting(true);
    setErrorMessage("");

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        setErrorMessage("Your session has expired. Please sign in again.");
        return;
      }

      const { error } = await supabase.from("complaints").insert({
        resident_id: user.id,
        title: title.trim(),
        category,
        description: description.trim(),
        location: location.trim(),
        status: "Submitted",
      });

      if (error) {
        setErrorMessage(`Submission failed: ${error.message}`);
        return;
      }

      setSuccess(true);
    } catch {
      setErrorMessage("Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  const dashboardAction = (
    <Pressable
      style={styles.headerAction}
      onPress={() => router.replace("/dashboard")}
      accessibilityRole="button"
    >
      <Text style={styles.headerActionText}>Dashboard</Text>
    </Pressable>
  );

  if (success) {
    return (
      <View style={styles.screen}>
        <PortalHeader wide={wide} actions={dashboardAction} />
        <ScrollView contentContainerStyle={styles.successContent}>
          <View style={styles.successCard}>
            <View style={styles.successIcon}>
              <PortalSymbol name="check" size={30} color={PortalColors.green} />
            </View>
            <Text style={styles.successEyebrow}>CONCERN RECEIVED</Text>
            <Text style={styles.successTitle}>Your complaint is submitted</Text>
            <Text style={styles.successDescription}>
              Your concern has been sent for review. You can follow its status
              from your complaints list.
            </Text>

            <View style={styles.successDetails}>
              <Text style={styles.successLabel}>COMPLAINT TITLE</Text>
              <Text style={styles.successComplaint}>{title}</Text>
            </View>

            <Pressable
              style={styles.submitButton}
              onPress={() => router.replace("/my-complaints")}
              accessibilityRole="button"
            >
              <Text style={styles.submitButtonText}>View my complaints</Text>
              <PortalSymbol name="arrow" size={17} color={PortalColors.white} />
            </Pressable>
            <Pressable
              style={styles.secondaryButton}
              onPress={() => router.replace("/dashboard")}
              accessibilityRole="button"
            >
              <Text style={styles.secondaryButtonText}>Back to dashboard</Text>
            </Pressable>
          </View>
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <PortalHeader wide={wide} actions={dashboardAction} />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.page}>
          <View style={styles.pageIntro}>
            <Text style={styles.eyebrow}>RESIDENT SERVICES</Text>
            <Text style={styles.title}>Submit a complaint</Text>
            <Text style={styles.subtitle}>
              Share a community concern with clear, accurate details.
            </Text>
          </View>

          <View style={styles.formCard}>
            <View style={styles.formHeading}>
              <View style={styles.headingIcon}>
                <PortalSymbol name="complaint" size={20} color={PortalColors.green} />
              </View>
              <View style={styles.headingCopy}>
                <Text style={styles.sectionTitle}>Complaint details</Text>
                <Text style={styles.sectionDescription}>
                  Fields marked with an asterisk are required.
                </Text>
              </View>
              <View style={styles.secureBadge}>
                <PortalSymbol name="shield" size={15} color={PortalColors.green} />
                <Text style={styles.secureBadgeText}>Resident portal</Text>
              </View>
            </View>

            <View style={styles.fieldGrid}>
              <View style={[styles.field, gridWide && styles.fieldWide]}>
                <Text style={styles.label}>Complaint title *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Enter a short title"
                  placeholderTextColor={PortalColors.muted}
                  value={title}
                  onChangeText={setTitle}
                  maxLength={120}
                  editable={!submitting}
                />
              </View>

              <View style={[styles.field, gridWide && styles.fieldWide]}>
                <Text style={styles.label}>Complaint category *</Text>
                <View style={styles.pickerContainer}>
                  <Picker
                    selectedValue={category}
                    onValueChange={setCategory}
                    enabled={!submitting}
                    style={styles.picker}
                  >
                    {complaintCategories.map((item) => (
                      <Picker.Item key={item} label={item} value={item} />
                    ))}
                  </Picker>
                </View>
              </View>

              <View style={styles.field}>
                <Text style={styles.label}>Description *</Text>
                <TextInput
                  style={[styles.input, styles.multiline]}
                  placeholder="Describe what happened, including relevant details"
                  placeholderTextColor={PortalColors.muted}
                  value={description}
                  onChangeText={setDescription}
                  multiline
                  textAlignVertical="top"
                  maxLength={3000}
                  editable={!submitting}
                />
                <Text style={styles.characterHint}>
                  {description.length}/3000 characters
                </Text>
              </View>

              <View style={styles.field}>
                <Text style={styles.label}>Incident location *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Enter the street, purok, or location"
                  placeholderTextColor={PortalColors.muted}
                  value={location}
                  onChangeText={setLocation}
                  maxLength={250}
                  editable={!submitting}
                />
                <Text style={styles.fieldHint}>
                  Include a nearby landmark if it helps identify the location.
                </Text>
              </View>
            </View>

            <View style={styles.privacyNote}>
              <PortalSymbol name="shield" size={16} color={PortalColors.green} />
              <Text style={styles.privacyText}>
                Submit only accurate information related to your concern.
              </Text>
            </View>

            {errorMessage ? (
              <View style={styles.errorBox} accessibilityRole="alert">
                <PortalSymbol name="close" size={17} color={PortalColors.danger} />
                <Text style={styles.errorText}>{errorMessage}</Text>
              </View>
            ) : null}

            <Pressable
              style={[styles.submitButton, submitting && styles.disabledButton]}
              onPress={handleSubmit}
              disabled={submitting}
              accessibilityRole="button"
            >
              {submitting ? (
                <View style={styles.loadingButtonContent}>
                  <ActivityIndicator color={PortalColors.white} />
                  <Text style={styles.submitButtonText}>Submitting...</Text>
                </View>
              ) : (
                <>
                  <Text style={styles.submitButtonText}>Submit complaint</Text>
                  <PortalSymbol name="arrow" size={17} color={PortalColors.white} />
                </>
              )}
            </Pressable>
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
  content: {
    paddingHorizontal: 18,
    paddingTop: 30,
    paddingBottom: 48,
  },
  page: {
    width: "100%",
    maxWidth: 960,
    alignSelf: "center",
    gap: 18,
  },
  pageIntro: {
    paddingHorizontal: 4,
    marginBottom: 2,
  },
  eyebrow: {
    color: PortalColors.green,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.5,
    marginBottom: 7,
  },
  title: {
    color: PortalColors.ink,
    fontSize: 31,
    lineHeight: 38,
    fontWeight: "800",
  },
  subtitle: {
    color: PortalColors.muted,
    fontSize: 14,
    lineHeight: 21,
    marginTop: 7,
  },
  formCard: {
    backgroundColor: PortalColors.white,
    borderWidth: 1,
    borderColor: PortalColors.border,
    borderRadius: 20,
    padding: 22,
    shadowColor: PortalColors.forest,
    shadowOpacity: 0.05,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 2,
  },
  formHeading: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 22,
  },
  headingIcon: {
    width: 44,
    height: 44,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: PortalColors.greenSoft,
  },
  headingCopy: {
    flex: 1,
  },
  sectionTitle: {
    color: PortalColors.ink,
    fontSize: 17,
    fontWeight: "800",
  },
  sectionDescription: {
    color: PortalColors.muted,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 3,
  },
  secureBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: PortalColors.greenSoft,
    paddingHorizontal: 9,
    paddingVertical: 7,
    borderRadius: 9,
  },
  secureBadgeText: {
    color: PortalColors.forest,
    fontSize: 10,
    fontWeight: "700",
  },
  fieldGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 16,
  },
  field: {
    width: "100%",
  },
  fieldWide: {
    width: "48%",
    flexGrow: 1,
  },
  label: {
    color: PortalColors.ink,
    fontSize: 12,
    fontWeight: "700",
    marginBottom: 7,
  },
  input: {
    width: "100%",
    minHeight: 49,
    backgroundColor: "#FBFCFB",
    borderWidth: 1,
    borderColor: PortalColors.border,
    borderRadius: 11,
    paddingHorizontal: 13,
    paddingVertical: 12,
    color: PortalColors.ink,
    fontSize: 14,
  },
  multiline: {
    minHeight: 140,
  },
  pickerContainer: {
    minHeight: 49,
    justifyContent: "center",
    backgroundColor: "#FBFCFB",
    borderWidth: 1,
    borderColor: PortalColors.border,
    borderRadius: 11,
    overflow: "hidden",
  },
  picker: {
    width: "100%",
    color: PortalColors.ink,
  },
  characterHint: {
    color: PortalColors.muted,
    fontSize: 10,
    textAlign: "right",
    marginTop: 5,
  },
  fieldHint: {
    color: PortalColors.muted,
    fontSize: 11,
    marginTop: 6,
  },
  privacyNote: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: PortalColors.greenSoft,
    borderRadius: 11,
    padding: 12,
    marginTop: 18,
  },
  privacyText: {
    flex: 1,
    color: PortalColors.forest,
    fontSize: 11,
    lineHeight: 16,
  },
  errorBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    backgroundColor: PortalColors.dangerSoft,
    borderWidth: 1,
    borderColor: "#F1C8C5",
    borderRadius: 11,
    padding: 12,
    marginTop: 16,
  },
  errorText: {
    flex: 1,
    color: PortalColors.danger,
    fontSize: 13,
    lineHeight: 19,
  },
  submitButton: {
    minHeight: 51,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    backgroundColor: PortalColors.green,
    paddingHorizontal: 18,
    borderRadius: 12,
    marginTop: 18,
  },
  disabledButton: {
    opacity: 0.62,
  },
  submitButtonText: {
    color: PortalColors.white,
    fontSize: 14,
    fontWeight: "800",
  },
  loadingButtonContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  headerAction: {
    backgroundColor: PortalColors.greenSoft,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 11,
  },
  headerActionText: {
    color: PortalColors.forest,
    fontSize: 13,
    fontWeight: "800",
  },
  successContent: {
    flexGrow: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  successCard: {
    width: "100%",
    maxWidth: 520,
    backgroundColor: PortalColors.white,
    borderWidth: 1,
    borderColor: PortalColors.border,
    borderRadius: 22,
    padding: 26,
    alignItems: "center",
    shadowColor: PortalColors.forest,
    shadowOpacity: 0.06,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 2,
  },
  successIcon: {
    width: 64,
    height: 64,
    borderRadius: 22,
    backgroundColor: PortalColors.greenSoft,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 17,
  },
  successEyebrow: {
    color: PortalColors.green,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.4,
  },
  successTitle: {
    color: PortalColors.ink,
    fontSize: 24,
    fontWeight: "800",
    textAlign: "center",
    marginTop: 7,
  },
  successDescription: {
    color: PortalColors.muted,
    fontSize: 14,
    lineHeight: 21,
    textAlign: "center",
    marginTop: 8,
    marginBottom: 20,
  },
  successDetails: {
    width: "100%",
    backgroundColor: PortalColors.greenMist,
    borderWidth: 1,
    borderColor: PortalColors.border,
    borderRadius: 13,
    padding: 15,
    marginBottom: 5,
  },
  successLabel: {
    color: PortalColors.muted,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1,
    marginBottom: 5,
  },
  successComplaint: {
    color: PortalColors.ink,
    fontSize: 14,
    fontWeight: "700",
  },
  secondaryButton: {
    padding: 14,
    marginTop: 7,
  },
  secondaryButtonText: {
    color: PortalColors.green,
    fontSize: 13,
    fontWeight: "800",
  },
});
