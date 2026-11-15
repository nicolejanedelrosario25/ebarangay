import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import {
    ActivityIndicator,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { supabase } from "../lib/supabase";
import { getDocumentRequestLabel } from "../constants/service-catalog";

type DocumentRequest = {
  id: number | string;
  document_type: string;
  full_name: string | null;
  purpose: string | null;
  status: string | null;
  created_at: string | null;
};

export default function MyDocumentRequestsScreen() {
  const [requests, setRequests] = useState<DocumentRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const loadRequests = useCallback(async (showLoading = false) => {
    if (showLoading) {
      setLoading(true);
    }
    setErrorMessage("");

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        router.replace("/login");
        return;
      }

      const { data, error } = await supabase
        .from("document_requests")
        .select("id, document_type, full_name, purpose, status, created_at")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (error) {
        setErrorMessage(
          "Unable to load your document requests. Please try again.",
        );
        return;
      }

      setRequests((data ?? []) as DocumentRequest[]);
    } catch {
      setErrorMessage(
        "Unable to load your document requests. Please try again.",
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadRequests(true);
    }, [loadRequests]),
  );

  async function handleRefresh() {
    setRefreshing(true);
    await loadRequests();
  }

  function formatDate(date: string | null) {
    if (!date) {
      return "Date unavailable";
    }

    const submittedDate = new Date(date);
    if (Number.isNaN(submittedDate.getTime())) {
      return "Date unavailable";
    }

    return submittedDate.toLocaleDateString("en-PH", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  }

  function getStatusColor(status: string) {
    switch (status.toLowerCase()) {
      case "approved":
      case "ready for pickup":
      case "completed":
        return "#176B45";
      case "rejected":
        return "#D9534F";
      case "under review":
      case "processing":
        return "#B7791F";
      default:
        return "#64746A";
    }
  }

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#176B45" />
        <Text style={styles.loadingText}>
          Loading your document requests...
        </Text>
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
          onRefresh={handleRefresh}
          colors={["#176B45"]}
        />
      }
    >
      <TouchableOpacity onPress={() => router.back()}>
        <Text style={styles.backButton}>← Back</Text>
      </TouchableOpacity>

      <Text style={styles.title}>My Document Requests</Text>
      <Text style={styles.subtitle}>
        View your submitted document requests and their current status.
      </Text>

      {errorMessage !== "" && (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{errorMessage}</Text>
          <TouchableOpacity onPress={() => void loadRequests(true)}>
            <Text style={styles.retryText}>Try Again</Text>
          </TouchableOpacity>
        </View>
      )}

      {requests.length === 0 && errorMessage === "" ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyTitle}>No Document Requests Yet</Text>
          <Text style={styles.emptyMessage}>
            You have not submitted any document requests. Your requests will
            appear here once you submit one.
          </Text>

          <TouchableOpacity
            style={styles.button}
            onPress={() => router.push("/request-document")}
          >
            <Text style={styles.buttonText}>+ Request a Document</Text>
          </TouchableOpacity>
        </View>
      ) : (
        requests.map((request) => (
          <View key={request.id} style={styles.requestCard}>
            <Text style={styles.documentName}>
              {getDocumentRequestLabel(request.document_type)}
            </Text>

            <View style={styles.statusRow}>
              <Text style={styles.statusLabel}>Status</Text>
              <Text
                style={[
                  styles.statusText,
                  { color: getStatusColor(request.status || "Pending") },
                ]}
              >
                {request.status || "Pending"}
              </Text>
            </View>

            <View style={styles.divider} />

            <Text style={styles.detailLabel}>Date Submitted</Text>
            <Text style={styles.detailText}>
              {formatDate(request.created_at)}
            </Text>

            <Text style={styles.detailLabel}>Full Name</Text>
            <Text style={styles.detailText}>
              {request.full_name || "Not provided"}
            </Text>

            <Text style={styles.detailLabel}>Purpose</Text>
            <Text style={styles.detailText}>
              {request.purpose || "Not provided"}
            </Text>
          </View>
        ))
      )}

      <TouchableOpacity
        style={styles.dashboardButton}
        onPress={() => router.replace("/dashboard")}
      >
        <Text style={styles.dashboardButtonText}>Back to Dashboard</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F3F7F4",
  },
  content: {
    padding: 20,
    paddingTop: 55,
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
    fontSize: 15,
    color: "#176B45",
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
  requestCard: {
    backgroundColor: "#FFFFFF",
    padding: 18,
    borderRadius: 12,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: "#DCE7DF",
  },
  documentName: {
    fontSize: 17,
    fontWeight: "bold",
    color: "#183C2A",
    marginBottom: 14,
  },
  statusRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  statusLabel: {
    fontSize: 14,
    color: "#64746A",
  },
  statusText: {
    fontSize: 14,
    fontWeight: "bold",
  },
  divider: {
    height: 1,
    backgroundColor: "#DCE7DF",
    marginVertical: 14,
  },
  detailLabel: {
    fontSize: 13,
    color: "#64746A",
    marginTop: 10,
    marginBottom: 4,
  },
  detailText: {
    fontSize: 15,
    color: "#183C2A",
  },
  emptyCard: {
    backgroundColor: "#FFFFFF",
    padding: 22,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#DCE7DF",
    alignItems: "center",
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#176B45",
    marginBottom: 10,
    textAlign: "center",
  },
  emptyMessage: {
    fontSize: 14,
    lineHeight: 21,
    color: "#587164",
    textAlign: "center",
    marginBottom: 20,
  },
  button: {
    width: "100%",
    backgroundColor: "#176B45",
    padding: 14,
    borderRadius: 10,
    alignItems: "center",
  },
  buttonText: {
    color: "#FFFFFF",
    fontWeight: "bold",
    fontSize: 15,
  },
  errorBox: {
    backgroundColor: "#FDECEC",
    borderColor: "#D9534F",
    borderWidth: 1,
    borderRadius: 10,
    padding: 14,
    marginBottom: 16,
  },
  errorText: {
    color: "#B42318",
    fontSize: 14,
  },
  retryText: {
    color: "#176B45",
    fontWeight: "bold",
    marginTop: 10,
  },
  dashboardButton: {
    backgroundColor: "#176B45",
    padding: 16,
    borderRadius: 10,
    alignItems: "center",
    marginTop: 12,
  },
  dashboardButtonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "bold",
  },
});
