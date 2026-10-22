import { ScrollView, StyleSheet, Text, View } from "react-native";

const requests = [
  {
    id: "BR-2026-0001",
    service: "Barangay Clearance",
    date: "October 20, 2026",
    status: "Under Review",
  },
  {
    id: "BR-2026-0002",
    service: "Certificate of Residency",
    date: "October 18, 2026",
    status: "Ready for Pickup",
  },
  {
    id: "BR-2026-0003",
    service: "Certificate of Indigency",
    date: "October 16, 2026",
    status: "Processing",
  },
];

function getStatusColor(status: string) {
  switch (status) {
    case "Ready for Pickup":
      return "#15803D";
    case "Under Review":
      return "#B45309";
    case "Processing":
      return "#1D4ED8";
    case "Completed":
      return "#475569";
    case "Rejected":
      return "#B91C1C";
    default:
      return "#64748B";
  }
}

export default function MyRequestsScreen() {
  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>My Requests</Text>
      <Text style={styles.subtitle}>
        View and track your barangay document requests.
      </Text>

      <View style={styles.summaryCard}>
        <Text style={styles.summaryLabel}>Total Requests</Text>
        <Text style={styles.summaryNumber}>{requests.length}</Text>
      </View>

      <Text style={styles.sectionTitle}>Request History</Text>

      {requests.map((request) => (
        <View key={request.id} style={styles.requestCard}>
          <Text style={styles.serviceName}>{request.service}</Text>

          <Text style={styles.reference}>Reference: {request.id}</Text>

          <Text style={styles.date}>Submitted: {request.date}</Text>

          <View
            style={[
              styles.statusBadge,
              {
                backgroundColor: getStatusColor(request.status),
              },
            ]}
          >
            <Text style={styles.statusText}>{request.status}</Text>
          </View>
        </View>
      ))}

      <Text style={styles.note}>
        These are sample requests for demonstration. Actual requests will be
        loaded from Supabase later.
      </Text>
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
    fontSize: 15,
    color: "#587164",
    marginTop: 8,
    marginBottom: 24,
    lineHeight: 22,
  },
  summaryCard: {
    backgroundColor: "#176B45",
    padding: 20,
    borderRadius: 14,
    marginBottom: 28,
  },
  summaryLabel: {
    color: "#FFFFFF",
    fontSize: 15,
  },
  summaryNumber: {
    color: "#FFFFFF",
    fontSize: 34,
    fontWeight: "bold",
    marginTop: 6,
  },
  sectionTitle: {
    color: "#183C2A",
    fontSize: 21,
    fontWeight: "bold",
    marginBottom: 14,
  },
  requestCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 18,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: "#E1EAE3",
  },
  serviceName: {
    fontSize: 17,
    fontWeight: "bold",
    color: "#183C2A",
    marginBottom: 10,
  },
  reference: {
    color: "#587164",
    fontSize: 13,
    marginBottom: 6,
  },
  date: {
    color: "#587164",
    fontSize: 13,
    marginBottom: 14,
  },
  statusBadge: {
    alignSelf: "flex-start",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
  },
  statusText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "bold",
  },
  note: {
    color: "#64748B",
    fontSize: 12,
    lineHeight: 19,
    marginTop: 8,
    marginBottom: 30,
  },
});
