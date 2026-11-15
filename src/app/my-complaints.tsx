import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    Pressable,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from "react-native";
import { supabase } from "../lib/supabase";

type Complaint = {
  id: string;
  title: string;
  category: string;
  description: string;
  location: string;
  status: string;
  created_at: string;
};

export default function MyComplaintsScreen() {
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadComplaints = useCallback(async () => {
    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        Alert.alert(
          "Session Required",
          "Please sign in again to view your complaints.",
        );
        router.replace("/login");
        return;
      }

      const { data, error } = await supabase
        .from("complaints")
        .select(
          "id, title, category, description, location, status, created_at",
        )
        .eq("resident_id", user.id)
        .order("created_at", { ascending: false });

      if (error) {
        Alert.alert("Unable to Load Complaints", error.message);
        return;
      }

      setComplaints((data ?? []) as Complaint[]);
    } catch {
      Alert.alert(
        "Error",
        "Something went wrong while loading your complaints.",
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      loadComplaints();
    }, [loadComplaints]),
  );

  function refreshComplaints() {
    setRefreshing(true);
    loadComplaints();
  }

  function getStatusColor(status: string) {
    switch (status) {
      case "Resolved":
        return "#176B45";
      case "Rejected":
        return "#B42318";
      case "In Progress":
        return "#175CD3";
      case "Under Review":
        return "#B54708";
      default:
        return "#53645B";
    }
  }

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#176B45" />
        <Text style={styles.loadingText}>Loading your complaints...</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={refreshComplaints}
          colors={["#176B45"]}
        />
      }
    >
      <Text style={styles.heading}>My Complaints</Text>
      <Text style={styles.subtitle}>
        View the complaints you have submitted and check their status.
      </Text>

      <View style={styles.summaryCard}>
        <Text style={styles.summaryLabel}>Total Complaints</Text>
        <Text style={styles.summaryNumber}>{complaints.length}</Text>
      </View>

      {complaints.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyTitle}>No Complaints Yet</Text>
          <Text style={styles.emptyDescription}>
            Your submitted complaints will appear here.
          </Text>

          <Pressable
            style={styles.primaryButton}
            onPress={() => router.push("/submit-complaint")}
          >
            <Text style={styles.primaryButtonText}>+ Submit a Complaint</Text>
          </Pressable>
        </View>
      ) : (
        complaints.map((complaint) => (
          <View key={complaint.id} style={styles.complaintCard}>
            <Text style={styles.complaintTitle}>{complaint.title}</Text>

            <Text style={styles.category}>{complaint.category}</Text>

            <View
              style={[
                styles.statusBadge,
                {
                  borderColor: getStatusColor(complaint.status),
                },
              ]}
            >
              <Text
                style={[
                  styles.statusText,
                  { color: getStatusColor(complaint.status) },
                ]}
              >
                {complaint.status}
              </Text>
            </View>

            <Text style={styles.detailLabel}>Description</Text>
            <Text style={styles.detailText}>{complaint.description}</Text>

            <Text style={styles.detailLabel}>Incident Location</Text>
            <Text style={styles.detailText}>{complaint.location}</Text>

            <Text style={styles.dateText}>
              Submitted: {new Date(complaint.created_at).toLocaleString()}
            </Text>
          </View>
        ))
      )}

      <Pressable
        style={styles.primaryButton}
        onPress={() => router.push("/submit-complaint")}
      >
        <Text style={styles.primaryButtonText}>+ Submit a Complaint</Text>
      </Pressable>

      <Pressable
        style={styles.secondaryButton}
        onPress={() => router.replace("/dashboard")}
      >
        <Text style={styles.secondaryButtonText}>Back to Dashboard</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F3F7F4",
  },
  content: {
    padding: 24,
    paddingTop: 40,
    paddingBottom: 40,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#F3F7F4",
  },
  loadingText: {
    marginTop: 12,
    color: "#53645B",
    fontSize: 15,
  },
  heading: {
    fontSize: 28,
    fontWeight: "700",
    color: "#176B45",
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 15,
    lineHeight: 22,
    color: "#53645B",
    marginBottom: 24,
  },
  summaryCard: {
    backgroundColor: "#FFFFFF",
    padding: 20,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#DCE7DF",
    marginBottom: 20,
  },
  summaryLabel: {
    color: "#53645B",
    fontSize: 14,
  },
  summaryNumber: {
    color: "#176B45",
    fontSize: 32,
    fontWeight: "700",
    marginTop: 6,
  },
  emptyCard: {
    backgroundColor: "#FFFFFF",
    padding: 22,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#DCE7DF",
    alignItems: "center",
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 19,
    fontWeight: "700",
    color: "#183C2A",
    marginBottom: 8,
  },
  emptyDescription: {
    fontSize: 14,
    color: "#53645B",
    textAlign: "center",
    lineHeight: 21,
    marginBottom: 18,
  },
  complaintCard: {
    backgroundColor: "#FFFFFF",
    padding: 18,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#DCE7DF",
    marginBottom: 16,
  },
  complaintTitle: {
    fontSize: 19,
    fontWeight: "700",
    color: "#183C2A",
    marginBottom: 6,
  },
  category: {
    fontSize: 14,
    color: "#53645B",
    marginBottom: 12,
  },
  statusBadge: {
    alignSelf: "flex-start",
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginBottom: 16,
  },
  statusText: {
    fontSize: 13,
    fontWeight: "700",
  },
  detailLabel: {
    fontSize: 13,
    fontWeight: "700",
    color: "#183C2A",
    marginTop: 10,
    marginBottom: 4,
  },
  detailText: {
    fontSize: 14,
    lineHeight: 21,
    color: "#53645B",
  },
  dateText: {
    fontSize: 12,
    color: "#64746A",
    marginTop: 16,
  },
  primaryButton: {
    backgroundColor: "#176B45",
    padding: 15,
    borderRadius: 10,
    alignItems: "center",
    marginTop: 8,
  },
  primaryButtonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700",
  },
  secondaryButton: {
    borderWidth: 1,
    borderColor: "#176B45",
    padding: 14,
    borderRadius: 10,
    alignItems: "center",
    marginTop: 12,
  },
  secondaryButtonText: {
    color: "#176B45",
    fontSize: 15,
    fontWeight: "600",
  },
});
