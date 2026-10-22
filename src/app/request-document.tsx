import { router } from "expo-router";
import { useState } from "react";
import {
    Alert,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";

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

  function handleSubmit() {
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

    Alert.alert(
      "Request Prepared",
      `Document: ${selectedDocument}\nName: ${fullName.trim()}\nPurpose: ${purpose.trim()}\n\nThis request has not been saved yet.`,
      [
        {
          text: "OK",
          onPress: () => {
            setSelectedDocument("");
            setFullName("");
            setPurpose("");
          },
        },
      ],
    );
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
        />

        <TouchableOpacity style={styles.submitButton} onPress={handleSubmit}>
          <Text style={styles.submitButtonText}>Review Request</Text>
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
  submitButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "bold",
  },
});
