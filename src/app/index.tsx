import { router } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { supabase } from "../lib/supabase";

export default function HomeScreen() {
  const [checkingAuth, setCheckingAuth] = useState(true);

  const services = [
    "Barangay Clearance",
    "Certificate of Residency",
    "Certificate of Indigency",
    "Certificate of Good Moral Character",
  ];

  useEffect(() => {
    let isActive = true;

    async function checkSession() {
      const { data, error } = await supabase.auth.getSession();

      if (!isActive) return;

      if (error || !data.session) {
        router.replace("/login");
        return;
      }

      setCheckingAuth(false);
    }

    checkSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!isActive) return;

      if (!session) {
        router.replace("/login");
      } else {
        setCheckingAuth(false);
      }
    });

    return () => {
      isActive = false;
      subscription.unsubscribe();
    };
  }, []);

  function handleRequest() {
    router.push("/request-document");
  }

  async function handleLogout() {
    const { error } = await supabase.auth.signOut();

    if (error) {
      alert(`Unable to sign out: ${error.message}`);
    } else {
      router.replace("/login");
    }
  }

  if (checkingAuth) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#176B45" />
        <Text style={styles.loadingText}>Checking your account...</Text>
      </View>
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

      <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
        <Text style={styles.logoutButtonText}>Sign Out</Text>
      </TouchableOpacity>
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
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#F3F7F4",
  },
  loadingText: {
    color: "#176B45",
    marginTop: 12,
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
  logoutButton: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#176B45",
    padding: 14,
    borderRadius: 10,
    alignItems: "center",
    marginTop: 12,
    marginBottom: 30,
  },
  logoutButtonText: {
    color: "#176B45",
    fontWeight: "bold",
  },
});
