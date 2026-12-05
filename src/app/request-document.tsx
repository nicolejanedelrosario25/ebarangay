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
import {
  documentRequestOptions,
  getDocumentRequestLabel,
} from "../constants/service-catalog";
import { PortalColors } from "../constants/portal-theme";
import { supabase } from "../lib/supabase";

export default function RequestDocumentScreen() {
  const { width } = useWindowDimensions();
  const { document } = useLocalSearchParams<{ document?: string }>();
  const wide = width >= 980;
  const gridWide = width >= 700;
  const initialDocument =
    documentRequestOptions.find((option) => option.value === document)?.value ?? "";
  const [selectedDocument, setSelectedDocument] = useState(initialDocument);
  const [fullName, setFullName] = useState("");
  const [purpose, setPurpose] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  async function handleSubmit() {
    if (!selectedDocument) {
      setErrorMessage("Please select a document.");
      return;
    }

    if (!fullName.trim() || !purpose.trim()) {
      setErrorMessage("Please enter your full name and purpose.");
      return;
    }

    if (isSubmitting) return;

    setIsSubmitting(true);
    setErrorMessage("");

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        setErrorMessage("You must be logged in to submit a document request.");
        return;
      }

      const { error: insertError } = await supabase
        .from("document_requests")
        .insert({
          document_type: selectedDocument,
          full_name: fullName.trim(),
          purpose: purpose.trim(),
          user_id: user.id,
        });

      if (insertError) {
        console.error("Request submission failed:", insertError.message);
        setErrorMessage(
          `Your request could not be saved: ${insertError.message}`,
        );
        return;
      }

      setSuccess(true);
    } catch (error) {
      console.error("Unexpected submission error:", error);
      setErrorMessage("Something went wrong. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleAnotherRequest() {
    setSelectedDocument("");
    setFullName("");
    setPurpose("");
    setErrorMessage("");
    setSuccess(false);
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
            <Text style={styles.successEyebrow}>REQUEST RECEIVED</Text>
            <Text style={styles.successTitle}>Your request is submitted</Text>
            <Text style={styles.successMessage}>
              Your document request has been saved for barangay review.
            </Text>

            <View style={styles.successDetails}>
              <Text style={styles.successLabel}>DOCUMENT REQUESTED</Text>
              <Text style={styles.successDocument}>
                {getDocumentRequestLabel(selectedDocument)}
              </Text>
            </View>

            <Pressable
              style={styles.submitButton}
              onPress={() => router.replace("/dashboard")}
              accessibilityRole="button"
            >
              <Text style={styles.submitButtonText}>Back to dashboard</Text>
              <PortalSymbol name="arrow" size={17} color={PortalColors.white} />
            </Pressable>
            <Pressable
              style={styles.secondaryButton}
              onPress={handleAnotherRequest}
              accessibilityRole="button"
            >
              <Text style={styles.secondaryButtonText}>Submit another request</Text>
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
            <Text style={styles.title}>Request a document</Text>
            <Text style={styles.subtitle}>
              Choose a document and tell us what you need it for.
            </Text>
          </View>

          <View style={styles.sectionCard}>
            <View style={styles.sectionHeading}>
              <View style={styles.stepIcon}>
                <PortalSymbol name="document" size={19} color={PortalColors.green} />
              </View>
              <View style={styles.sectionHeadingCopy}>
                <Text style={styles.sectionTitle}>Choose a document</Text>
                <Text style={styles.sectionDescription}>
                  Select one document type to continue.
                </Text>
              </View>
              <View style={styles.stepBadge}>
                <Text style={styles.stepBadgeText}>01</Text>
                <Text style={styles.stepBadgeTotal}>/ 02</Text>
              </View>
            </View>

            <View style={styles.serviceGrid}>
              {documentRequestOptions.map((service) => {
                const isSelected = selectedDocument === service.value;
                return (
                  <Pressable
                    key={service.value}
                    style={[
                      styles.serviceCard,
                      gridWide && styles.serviceCardWide,
                      isSelected && styles.selectedCard,
                    ]}
                    onPress={() => {
                      setSelectedDocument(service.value);
                      setErrorMessage("");
                    }}
                    disabled={isSubmitting}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: isSelected, disabled: isSubmitting }}
                  >
                    <View
                      style={[
                        styles.serviceIcon,
                        isSelected && styles.serviceIconSelected,
                      ]}
                    >
                      <PortalSymbol
                        name="document"
                        size={18}
                        color={isSelected ? PortalColors.white : PortalColors.green}
                      />
                    </View>
                    <View style={styles.serviceCopy}>
                      <Text style={styles.serviceName}>{service.label}</Text>
                      <Text
                        style={[
                          styles.selectionMark,
                          isSelected && styles.selectionMarkSelected,
                        ]}
                      >
                        {isSelected ? "Selected" : "Choose this document"}
                      </Text>
                    </View>
                    <View
                      style={[
                        styles.selectionIndicator,
                        isSelected && styles.selectionIndicatorSelected,
                      ]}
                    >
                      {isSelected ? (
                        <PortalSymbol name="check" size={15} color={PortalColors.white} />
                      ) : null}
                    </View>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={styles.sectionCard}>
            <View style={styles.sectionHeading}>
              <View style={styles.stepIcon}>
                <PortalSymbol name="person" size={19} color={PortalColors.green} />
              </View>
              <View style={styles.sectionHeadingCopy}>
                <Text style={styles.sectionTitle}>Your information</Text>
                <Text style={styles.sectionDescription}>
                  Enter the name and purpose for this request.
                </Text>
              </View>
              <View style={styles.stepBadge}>
                <Text style={styles.stepBadgeText}>02</Text>
                <Text style={styles.stepBadgeTotal}>/ 02</Text>
              </View>
            </View>

            <View style={styles.fieldGrid}>
              <View style={styles.field}>
                <Text style={styles.label}>Full name</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Enter your full name"
                  placeholderTextColor={PortalColors.muted}
                  value={fullName}
                  onChangeText={setFullName}
                  autoCapitalize="words"
                  editable={!isSubmitting}
                />
              </View>
              <View style={styles.field}>
                <Text style={styles.label}>Purpose of request</Text>
                <TextInput
                  style={[styles.input, styles.textArea]}
                  placeholder="Why do you need this document?"
                  placeholderTextColor={PortalColors.muted}
                  value={purpose}
                  onChangeText={setPurpose}
                  multiline
                  numberOfLines={4}
                  textAlignVertical="top"
                  editable={!isSubmitting}
                />
              </View>
            </View>

            {errorMessage ? (
              <View style={styles.errorBox} accessibilityRole="alert">
                <PortalSymbol name="close" size={17} color={PortalColors.danger} />
                <Text style={styles.errorText}>{errorMessage}</Text>
              </View>
            ) : null}

            <Pressable
              style={[styles.submitButton, isSubmitting && styles.disabledButton]}
              onPress={handleSubmit}
              disabled={isSubmitting}
              accessibilityRole="button"
            >
              {isSubmitting ? (
                <ActivityIndicator color={PortalColors.white} />
              ) : (
                <>
                  <Text style={styles.submitButtonText}>Submit request</Text>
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
    maxWidth: 1000,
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
  sectionCard: {
    backgroundColor: PortalColors.white,
    borderWidth: 1,
    borderColor: PortalColors.border,
    borderRadius: 20,
    padding: 20,
    shadowColor: PortalColors.forest,
    shadowOpacity: 0.04,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 1,
  },
  sectionHeading: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 18,
  },
  stepIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: PortalColors.greenSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  sectionHeadingCopy: {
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
  stepBadge: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 3,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 11,
    backgroundColor: PortalColors.greenSoft,
  },
  stepBadgeText: {
    color: PortalColors.green,
    fontSize: 14,
    fontWeight: "800",
  },
  stepBadgeTotal: {
    color: PortalColors.muted,
    fontSize: 10,
    fontWeight: "700",
  },
  serviceGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  serviceCard: {
    width: "100%",
    minHeight: 76,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 13,
    borderWidth: 1,
    borderColor: PortalColors.border,
    borderRadius: 14,
    backgroundColor: "#FBFCFB",
  },
  serviceCardWide: {
    width: "48%",
    minWidth: 280,
    flexGrow: 1,
  },
  selectedCard: {
    borderColor: PortalColors.green,
    backgroundColor: PortalColors.greenSoft,
  },
  serviceIcon: {
    width: 40,
    height: 40,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: PortalColors.greenSoft,
  },
  serviceIconSelected: {
    backgroundColor: PortalColors.green,
  },
  serviceCopy: {
    flex: 1,
  },
  serviceName: {
    color: PortalColors.ink,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "700",
  },
  selectionMark: {
    color: PortalColors.muted,
    fontSize: 11,
    marginTop: 4,
  },
  selectionMarkSelected: {
    color: PortalColors.green,
    fontWeight: "700",
  },
  selectionIndicator: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: "#BCCBC0",
    alignItems: "center",
    justifyContent: "center",
  },
  selectionIndicatorSelected: {
    backgroundColor: PortalColors.green,
    borderColor: PortalColors.green,
  },
  fieldGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 14,
  },
  field: {
    width: "100%",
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
  textArea: {
    minHeight: 112,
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
    color: PortalColors.danger,
    fontSize: 13,
    lineHeight: 19,
    flex: 1,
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
    maxWidth: 500,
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
  successMessage: {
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
  successDocument: {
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
