import { router } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { supabase } from "../lib/supabase";

const services = [
  "Barangay Clearance",
  "Certificate of Residency",
  "Certificate of Indigency",
  "Certificate of Good Moral Character",
];

export default function RequestDocumentScreen() {
  const [selectedDocument, setSelectedDocument] = useState("");
  const [fullName, setFullName] = useState("");
  const [purpose, setPurpose] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit() {
    if (!selectedDocument) {
      Alert.alert("Missing Document", "Please select a document.");
      return;
    }

    if (!fullName.trim() || !purpose.trim()) {
      Alert.alert(
        "Incomplete Form",
        "Please enter your full name and purpose.",
      );
      return;
    }

    if (isSubmitting) return;

    setIsSubmitting(true);

    try {
      // Get the currently signed-in resident.
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        Alert.alert(
          "Login Required",
          "Please sign in to your resident account before submitting a request.",
        );
        return;
      }

      // Save the request in Supabase.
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
        Alert.alert(
          "Submission Failed",
          `Your request was not saved. ${insertError.message}`,
        );
        return;
      }

      Alert.alert(
        "Request Submitted",
        "Your document request has been saved successfully.",
        [
          {
            text: "OK",
            onPress: () => {
              setSelectedDocument("");
              setFullName("");
              setPurpose("");
              router.back();
            },
          },
        ],
      );
    } catch (error) {
      console.error("Unexpected submission error:", error);
      Alert.alert(
        "Something Went Wrong",
        "We couldn't submit your request. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <ScrollView style={styles.container}>
      <TouchableOpacity onPress={() => router.back()}>
        <Text style={styles.backButton}>← Back</Text>
      </TouchableOpacity>

      <Text style={styles.title}>Request a Document</Text>
      <Text style={styles.subtitle}>
        Select a document and complete the form below.
      </Text>

      <Text style={styles.sectionTitle}>1. Select a Document</Text>

      {services.map((service) => (
        <TouchableOpacity
          key={service}
          style={[
            styles.serviceCard,
            selectedDocument === service && styles.selectedCard,
          ]}
          onPress={() => setSelectedDocument(service)}
          disabled={isSubmitting}
        >
          <Text style={styles.serviceName}>{service}</Text>
          <Text style={styles.selectionMark}>
            {selectedDocument === service ? "✓ Selected" : "Select"}
          </Text>
        </TouchableOpacity>
      ))}

      <View style={styles.form}>
        <Text style={styles.sectionTitle}>2. Your Information</Text>

        <Text style={styles.label}>Full Name</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter your full name"
          value={fullName}
          onChangeText={setFullName}
          autoCapitalize="words"
          editable={!isSubmitting}
        />

        <Text style={styles.label}>Purpose of Request</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          placeholder="Why do you need this document?"
          value={purpose}
          onChangeText={setPurpose}
          multiline
          numberOfLines={4}
          textAlignVertical="top"
          editable={!isSubmitting}
        />

        <TouchableOpacity
          style={[styles.submitButton, isSubmitting && styles.disabledButton]}
          onPress={handleSubmit}
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.submitButtonText}>Submit Request</Text>
          )}
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F3F7F4",
    padding: 20,
    paddingTop: 55,
  },
  backButton: {
    color: "#176B45",
    fontSize: 15,
    fontWeight: "600",
    marginBottom: 24,
  },
  title: {
    fontSize: 26,
    fontWeight: "bold",
    color: "#176B45",
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 15,
    color: "#587164",
    marginBottom: 24,
    lineHeight: 22,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#183C2A",
    marginBottom: 14,
  },
  serviceCard: {
    backgroundColor: "#FFFFFF",
    padding: 16,
    borderRadius: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#FFFFFF",
  },
  selectedCard: {
    borderColor: "#176B45",
    backgroundColor: "#E5F3EA",
  },
  serviceName: {
    fontSize: 15,
    fontWeight: "600",
    color: "#183C2A",
  },
  selectionMark: {
    color: "#176B45",
    fontSize: 13,
    marginTop: 6,
    fontWeight: "600",
  },
  form: {
    marginTop: 24,
    marginBottom: 40,
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    color: "#183C2A",
    marginBottom: 8,
  },
  input: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#D5E2D9",
    borderRadius: 10,
    padding: 14,
    fontSize: 15,
    marginBottom: 18,
  },
  textArea: {
    minHeight: 100,
  },
  submitButton: {
    backgroundColor: "#176B45",
    padding: 16,
    borderRadius: 10,
    alignItems: "center",
    marginTop: 4,
  },
  disabledButton: {
    opacity: 0.6,
  },
  submitButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "bold",
  },
});
