import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

export default function HomeScreen() {
  const services = [
    "Barangay Clearance",
    "Certificate of Residency",
    "Certificate of Indigency",
    "Certificate of Good Moral Character",
  ];

  function handleRequest() {
    Alert.alert(
      "eBarangay",
      "The document request feature will be added in our next lesson.",
    );
  }

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>eBarangay</Text>
      <Text style={styles.subtitle}>Barangay Services Portal</Text>

      <View style={styles.welcomeCard}>
        <Text style={styles.heading}>Hello, Resident!</Text>
        <Text style={styles.description}>
          Access barangay services and track your requests conveniently.
        </Text>

        <TouchableOpacity style={styles.button} onPress={handleRequest}>
          <Text style={styles.buttonText}>+ Request a Document</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.sectionTitle}>Available Services</Text>

      {services.map((service) => (
        <View key={service} style={styles.serviceCard}>
          <Text style={styles.serviceName}>{service}</Text>
        </View>
      ))}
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
  title: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#176B45",
  },
  subtitle: {
    fontSize: 14,
    color: "#587164",
    marginBottom: 24,
  },
  welcomeCard: {
    backgroundColor: "#176B45",
    padding: 20,
    borderRadius: 16,
    marginBottom: 28,
  },
  heading: {
    color: "#FFFFFF",
    fontSize: 24,
    fontWeight: "bold",
    marginBottom: 10,
  },
  description: {
    color: "#FFFFFF",
    fontSize: 15,
    marginBottom: 20,
    lineHeight: 23,
  },
  button: {
    backgroundColor: "#FFFFFF",
    padding: 14,
    borderRadius: 10,
    alignItems: "center",
  },
  buttonText: {
    color: "#176B45",
    fontWeight: "bold",
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#183C2A",
    marginBottom: 14,
  },
  serviceCard: {
    backgroundColor: "#FFFFFF",
    padding: 18,
    borderRadius: 12,
    marginBottom: 12,
  },
  serviceName: {
    fontSize: 16,
    fontWeight: "600",
    color: "#183C2A",
  },
});
