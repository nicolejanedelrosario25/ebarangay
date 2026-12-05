import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";

import { PortalHeader } from "../components/portal/portal-header";
import { PortalSymbol } from "../components/portal/portal-symbol";
import { PortalColors, PortalLayout } from "../constants/portal-theme";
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
  const { width } = useWindowDimensions();
  const wide = width >= 980;
  const gridWide = width >= 760;
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const loadComplaints = useCallback(async () => {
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
        .from("complaints")
        .select("id, title, category, description, location, status, created_at")
        .eq("resident_id", user.id)
        .order("created_at", { ascending: false });

      if (error) {
        setErrorMessage("Unable to load your complaints. Please try again.");
        return;
      }

      setComplaints((data ?? []) as Complaint[]);
    } catch {
      setErrorMessage("Something went wrong while loading your complaints.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      void loadComplaints();
    }, [loadComplaints]),
  );

  function refreshComplaints() {
    setRefreshing(true);
    void loadComplaints();
  }

  function getStatusColors(status: string) {
    switch (status.toLowerCase()) {
      case "resolved":
      case "completed":
        return { text: PortalColors.green, background: PortalColors.greenSoft };
      case "rejected":
        return { text: PortalColors.danger, background: PortalColors.dangerSoft };
      case "in progress":
      case "under review":
        return { text: "#9A6700", background: "#FFF5D8" };
      default:
        return { text: PortalColors.muted, background: PortalColors.greenMist };
    }
  }

  function formatDate(date: string) {
    const parsedDate = new Date(date);
    if (Number.isNaN(parsedDate.getTime())) return "Date unavailable";

    return parsedDate.toLocaleString("en-PH", {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  }

  const resolvedCount = complaints.filter((complaint) => {
    const status = complaint.status.toLowerCase();
    return status === "resolved" || status === "completed";
  }).length;
  const closedCount = complaints.filter((complaint) =>
    ["resolved", "completed", "rejected"].includes(
      complaint.status.toLowerCase(),
    ),
  ).length;
  const openCount = complaints.length - closedCount;

  const dashboardAction = (
    <Pressable
      style={styles.headerAction}
      onPress={() => router.replace("/dashboard")}
      accessibilityRole="button"
    >
      <Text style={styles.headerActionText}>Dashboard</Text>
    </Pressable>
  );

  return (
    <View style={styles.screen}>
      <PortalHeader wide={wide} actions={dashboardAction} />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={refreshComplaints}
            tintColor={PortalColors.green}
            colors={[PortalColors.green]}
          />
        }
      >
        <View style={styles.page}>
          <View style={styles.pageHeading}>
            <View style={styles.pageHeadingCopy}>
              <Text style={styles.eyebrow}>RESIDENT PORTAL</Text>
              <Text style={styles.title}>My complaints</Text>
              <Text style={styles.subtitle}>
                Review the concerns you have submitted and check their latest status.
              </Text>
            </View>
            <Pressable
              style={styles.primaryButton}
              onPress={() => router.push("/submit-complaint")}
              accessibilityRole="button"
            >
              <PortalSymbol name="complaint" size={17} color={PortalColors.white} />
              <Text style={styles.primaryButtonText}>Submit a complaint</Text>
            </Pressable>
          </View>

          <View style={[styles.summaryGrid, gridWide && styles.summaryGridWide]}>
            <SummaryCard
              icon="complaint"
              label="Total complaints"
              value={loading ? "—" : String(complaints.length)}
            />
            <SummaryCard
              icon="status"
              label="Open concerns"
              value={loading ? "—" : String(openCount)}
            />
            <SummaryCard
              icon="check"
              label="Resolved"
              value={loading ? "—" : String(resolvedCount)}
            />
          </View>

          <View style={styles.listHeading}>
            <View>
              <Text style={styles.listTitle}>Your submissions</Text>
              <Text style={styles.listSubtitle}>
                {complaints.length === 1
                  ? "1 complaint"
                  : `${complaints.length} complaints`}
              </Text>
            </View>
            <Pressable
              style={styles.refreshButton}
              onPress={refreshComplaints}
              disabled={refreshing}
              accessibilityRole="button"
              accessibilityLabel="Refresh complaints"
            >
              {refreshing ? (
                <ActivityIndicator size="small" color={PortalColors.green} />
              ) : (
                <PortalSymbol name="status" size={17} color={PortalColors.green} />
              )}
            </Pressable>
          </View>

          {errorMessage ? (
            <View style={styles.errorCard} accessibilityRole="alert">
              <View style={styles.errorIcon}>
                <PortalSymbol name="close" size={17} color={PortalColors.danger} />
              </View>
              <View style={styles.errorCopy}>
                <Text style={styles.errorTitle}>Couldn’t load complaints</Text>
                <Text style={styles.errorText}>{errorMessage}</Text>
              </View>
              <Pressable
                style={styles.retryButton}
                onPress={() => void loadComplaints()}
                accessibilityRole="button"
              >
                <Text style={styles.retryText}>Try again</Text>
              </Pressable>
            </View>
          ) : loading ? (
            <View style={styles.loadingCard}>
              <ActivityIndicator size="large" color={PortalColors.green} />
              <Text style={styles.loadingText}>Loading your complaints...</Text>
            </View>
          ) : complaints.length === 0 ? (
            <View style={styles.emptyCard}>
              <View style={styles.emptyIcon}>
                <PortalSymbol name="complaint" size={25} color={PortalColors.green} />
              </View>
              <Text style={styles.emptyTitle}>No complaints yet</Text>
              <Text style={styles.emptyDescription}>
                Your submitted concerns will appear here so you can follow their status.
              </Text>
              <Pressable
                style={styles.primaryButton}
                onPress={() => router.push("/submit-complaint")}
                accessibilityRole="button"
              >
                <PortalSymbol name="complaint" size={17} color={PortalColors.white} />
                <Text style={styles.primaryButtonText}>Submit a complaint</Text>
              </Pressable>
            </View>
          ) : (
            <View style={styles.complaintGrid}>
              {complaints.map((complaint) => {
                const statusColors = getStatusColors(complaint.status || "Submitted");
                return (
                  <View
                    key={complaint.id}
                    style={[styles.complaintCard, gridWide && styles.complaintCardWide]}
                  >
                    <View style={styles.complaintCardHeader}>
                      <View style={styles.complaintIcon}>
                        <PortalSymbol
                          name="complaint"
                          size={18}
                          color={PortalColors.green}
                        />
                      </View>
                      <View
                        style={[
                          styles.statusBadge,
                          { backgroundColor: statusColors.background },
                        ]}
                      >
                        <View style={[styles.statusDot, { backgroundColor: statusColors.text }]} />
                        <Text style={[styles.statusText, { color: statusColors.text }]}>
                          {complaint.status || "Submitted"}
                        </Text>
                      </View>
                    </View>

                    <Text style={styles.complaintTitle}>{complaint.title}</Text>
                    <View style={styles.categoryPill}>
                      <Text style={styles.categoryText}>{complaint.category}</Text>
                    </View>
                    <Text style={styles.descriptionText}>{complaint.description}</Text>

                    <View style={styles.detailRow}>
                      <PortalSymbol
                        name="location"
                        size={15}
                        color={PortalColors.muted}
                      />
                      <Text style={styles.detailText}>{complaint.location}</Text>
                    </View>
                    <View style={styles.cardFooter}>
                      <PortalSymbol name="status" size={14} color={PortalColors.muted} />
                      <Text style={styles.dateText}>
                        Submitted {formatDate(complaint.created_at)}
                      </Text>
                    </View>
                  </View>
                );
              })}
            </View>
          )}

          <Pressable
            style={styles.secondaryButton}
            onPress={() => router.replace("/dashboard")}
            accessibilityRole="button"
          >
            <PortalSymbol name="home" size={16} color={PortalColors.forest} />
            <Text style={styles.secondaryButtonText}>Back to dashboard</Text>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}

function SummaryCard({
  icon,
  label,
  value,
}: {
  icon: "complaint" | "status" | "check";
  label: string;
  value: string;
}) {
  return (
    <View style={styles.summaryCard}>
      <View style={styles.summaryIcon}>
        <PortalSymbol name={icon} size={18} color={PortalColors.green} />
      </View>
      <Text style={styles.summaryValue}>{value}</Text>
      <Text style={styles.summaryLabel}>{label}</Text>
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
    paddingTop: 28,
    paddingBottom: 42,
  },
  page: {
    width: "100%",
    maxWidth: PortalLayout.maxWidth,
    alignSelf: "center",
  },
  pageHeading: {
    flexDirection: "column",
    gap: 18,
    marginBottom: 22,
  },
  pageHeadingCopy: {
    flex: 1,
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
  primaryButton: {
    minHeight: 47,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 9,
    backgroundColor: PortalColors.green,
    borderRadius: 12,
    paddingHorizontal: 16,
  },
  primaryButtonText: {
    color: PortalColors.white,
    fontSize: 13,
    fontWeight: "800",
  },
  summaryGrid: {
    flexDirection: "column",
    gap: 12,
    marginBottom: 30,
  },
  summaryGridWide: {
    flexDirection: "row",
  },
  summaryCard: {
    flex: 1,
    minHeight: 112,
    backgroundColor: PortalColors.white,
    borderWidth: 1,
    borderColor: PortalColors.border,
    borderRadius: 16,
    padding: 16,
    shadowColor: PortalColors.forest,
    shadowOpacity: 0.035,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 5 },
    elevation: 1,
  },
  summaryIcon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: PortalColors.greenSoft,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
  },
  summaryValue: {
    color: PortalColors.forest,
    fontSize: 25,
    fontWeight: "800",
  },
  summaryLabel: {
    color: PortalColors.muted,
    fontSize: 11,
    fontWeight: "600",
    marginTop: 3,
  },
  listHeading: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  listTitle: {
    color: PortalColors.ink,
    fontSize: 19,
    fontWeight: "800",
  },
  listSubtitle: {
    color: PortalColors.muted,
    fontSize: 11,
    marginTop: 4,
  },
  refreshButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: PortalColors.white,
    borderWidth: 1,
    borderColor: PortalColors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  loadingCard: {
    minHeight: 210,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: PortalColors.white,
    borderWidth: 1,
    borderColor: PortalColors.border,
    borderRadius: 18,
    gap: 12,
  },
  loadingText: {
    color: PortalColors.muted,
    fontSize: 13,
  },
  emptyCard: {
    minHeight: 260,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: PortalColors.white,
    borderWidth: 1,
    borderColor: PortalColors.border,
    borderRadius: 18,
    padding: 24,
    shadowColor: PortalColors.forest,
    shadowOpacity: 0.04,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 5 },
    elevation: 1,
  },
  emptyIcon: {
    width: 54,
    height: 54,
    borderRadius: 18,
    backgroundColor: PortalColors.greenSoft,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },
  emptyTitle: {
    color: PortalColors.ink,
    fontSize: 18,
    fontWeight: "800",
    textAlign: "center",
  },
  emptyDescription: {
    color: PortalColors.muted,
    fontSize: 13,
    lineHeight: 20,
    textAlign: "center",
    maxWidth: 440,
    marginTop: 7,
    marginBottom: 18,
  },
  errorCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    backgroundColor: PortalColors.white,
    borderWidth: 1,
    borderColor: "#F1C8C5",
    borderRadius: 14,
    padding: 14,
  },
  errorIcon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: PortalColors.dangerSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  errorCopy: {
    flex: 1,
  },
  errorTitle: {
    color: PortalColors.danger,
    fontSize: 12,
    fontWeight: "800",
  },
  errorText: {
    color: PortalColors.muted,
    fontSize: 11,
    lineHeight: 16,
    marginTop: 3,
  },
  retryButton: {
    paddingHorizontal: 7,
    paddingVertical: 8,
  },
  retryText: {
    color: PortalColors.green,
    fontSize: 12,
    fontWeight: "800",
  },
  complaintGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 14,
  },
  complaintCard: {
    width: "100%",
    backgroundColor: PortalColors.white,
    borderWidth: 1,
    borderColor: PortalColors.border,
    borderRadius: 17,
    padding: 17,
    shadowColor: PortalColors.forest,
    shadowOpacity: 0.04,
    shadowRadius: 13,
    shadowOffset: { width: 0, height: 5 },
    elevation: 1,
  },
  complaintCardWide: {
    width: "48%",
    minWidth: 320,
    flexGrow: 1,
  },
  complaintCardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    marginBottom: 14,
  },
  complaintIcon: {
    width: 38,
    height: 38,
    borderRadius: 13,
    backgroundColor: PortalColors.greenSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  statusBadge: {
    minHeight: 28,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderRadius: 9,
    paddingHorizontal: 9,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusText: {
    fontSize: 10,
    fontWeight: "800",
  },
  complaintTitle: {
    color: PortalColors.ink,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: "800",
  },
  categoryPill: {
    alignSelf: "flex-start",
    backgroundColor: PortalColors.greenMist,
    borderRadius: 8,
    paddingHorizontal: 9,
    paddingVertical: 5,
    marginTop: 8,
  },
  categoryText: {
    color: PortalColors.forest,
    fontSize: 10,
    fontWeight: "700",
  },
  descriptionText: {
    color: PortalColors.muted,
    fontSize: 12,
    lineHeight: 19,
    marginTop: 13,
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 7,
    marginTop: 14,
  },
  detailText: {
    color: PortalColors.ink,
    fontSize: 11,
    lineHeight: 16,
    flex: 1,
  },
  cardFooter: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    borderTopWidth: 1,
    borderTopColor: PortalColors.border,
    paddingTop: 12,
    marginTop: 14,
  },
  dateText: {
    color: PortalColors.muted,
    fontSize: 10,
    flex: 1,
  },
  secondaryButton: {
    alignSelf: "center",
    minHeight: 43,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: 14,
    marginTop: 24,
    borderRadius: 11,
    backgroundColor: PortalColors.greenSoft,
  },
  secondaryButtonText: {
    color: PortalColors.forest,
    fontSize: 12,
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
});
