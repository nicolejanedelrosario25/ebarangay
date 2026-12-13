import { Picker } from "@react-native-picker/picker";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from "react-native";

import { PortalHeader } from "../components/portal/portal-header";
import { PortalSymbol } from "../components/portal/portal-symbol";
import { getDocumentRequestLabel } from "../constants/service-catalog";
import { PortalColors, PortalLayout } from "../constants/portal-theme";
import { supabase } from "../lib/supabase";

type DocumentRequest = {
  id: number | string;
  document_type: string;
  full_name: string | null;
  purpose: string | null;
  status: string | null;
  created_at: string | null;
};

type Complaint = {
  id: number | string;
  resident_id: string;
  title: string;
  category: string;
  description: string;
  location: string;
  status: string | null;
  created_at: string | null;
};

type RequestStatusEvent = {
  id: string;
  actor_role: string;
  previous_status: string | null;
  new_status: string;
  staff_note: string | null;
  created_at: string;
};

type StaffData = {
  documents: DocumentRequest[];
  complaints: Complaint[];
  documentCount: number;
  complaintCount: number;
};

type StaffTab = "documents" | "complaints";
type FilterOption = { label: string; value: string };

function hasStaffAccess(role: unknown) {
  return role === "staff" || role === "admin";
}

const documentStatuses = [
  "Pending",
  "Under Review",
  "Processing",
  "Approved",
  "Ready for pickup",
  "Completed",
  "Rejected",
];

const complaintStatuses = [
  "Submitted",
  "Under Review",
  "In Progress",
  "Resolved",
  "Rejected",
];

const documentWorkflowSteps = documentStatuses.filter(
  (status) => status !== "Rejected",
);

const RECENT_RECORD_LIMIT = 100;

async function fetchStaffData(): Promise<StaffData> {
  const [documentResult, complaintResult] = await Promise.all([
    supabase
      .from("document_requests")
      .select("id, document_type, full_name, purpose, status, created_at", {
        count: "exact",
      })
      .order("created_at", { ascending: false })
      .range(0, RECENT_RECORD_LIMIT - 1),
    supabase
      .from("complaints")
      .select(
        "id, resident_id, title, category, description, location, status, created_at",
        { count: "exact" },
      )
      .order("created_at", { ascending: false })
      .range(0, RECENT_RECORD_LIMIT - 1),
  ]);

  if (documentResult.error) throw documentResult.error;
  if (complaintResult.error) throw complaintResult.error;

  return {
    documents: (documentResult.data ?? []) as DocumentRequest[],
    complaints: (complaintResult.data ?? []) as Complaint[],
    documentCount: documentResult.count ?? documentResult.data?.length ?? 0,
    complaintCount: complaintResult.count ?? complaintResult.data?.length ?? 0,
  };
}

function formatDate(date: string | null) {
  if (!date) return "Date unavailable";
  const parsedDate = new Date(date);
  if (Number.isNaN(parsedDate.getTime())) return "Date unavailable";

  return parsedDate.toLocaleString("en-PH", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export default function StaffDashboardScreen() {
  const { width } = useWindowDimensions();
  const wide = width >= 980;
  const cardWide = width >= 760;
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [authorized, setAuthorized] = useState(false);
  const [accessDenied, setAccessDenied] = useState(false);
  const [staffEmail, setStaffEmail] = useState("");
  const [selectedRequest, setSelectedRequest] =
    useState<DocumentRequest | null>(null);
  const [pendingStatus, setPendingStatus] = useState("Pending");
  const [staffNote, setStaffNote] = useState("");
  const [requestHistory, setRequestHistory] = useState<RequestStatusEvent[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState("");
  const [documents, setDocuments] = useState<DocumentRequest[]>([]);
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [documentCount, setDocumentCount] = useState(0);
  const [complaintCount, setComplaintCount] = useState(0);
  const [activeTab, setActiveTab] = useState<StaffTab>("documents");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [serviceFilter, setServiceFilter] = useState("all");
  const [errorMessage, setErrorMessage] = useState("");
  const [noticeMessage, setNoticeMessage] = useState("");
  const [savingRecord, setSavingRecord] = useState("");

  useEffect(() => {
    let isActive = true;

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) {
        router.replace("/login");
        return;
      }

      if (!hasStaffAccess(session.user.app_metadata?.role)) {
        setAccessDenied(true);
        setAuthorized(false);
        setLoading(false);
      }
    });

    supabase.auth
      .getUser()
      .then(async ({ data: { user }, error }) => {
        if (!isActive) return;
        if (error || !user) {
          router.replace("/login");
          return;
        }

        if (!hasStaffAccess(user.app_metadata?.role)) {
          setAccessDenied(true);
          setLoading(false);
          return;
        }

        setStaffEmail(user.email ?? "");
        setAuthorized(true);

        try {
          const data = await fetchStaffData();
          if (!isActive) return;
          setDocuments(data.documents);
          setComplaints(data.complaints);
          setDocumentCount(data.documentCount);
          setComplaintCount(data.complaintCount);
          setErrorMessage("");
        } catch (error) {
          if (isActive) {
            setErrorMessage(
              error instanceof Error
                ? error.message
                : "Unable to load staff records. Check the staff RLS policies.",
            );
          }
        } finally {
          if (isActive) setLoading(false);
        }
      })
      .catch(() => {
        if (!isActive) return;
        setErrorMessage("Unable to verify your staff access.");
        setLoading(false);
      });

    return () => {
      isActive = false;
      subscription.unsubscribe();
    };
  }, []);

  async function refreshDashboard() {
    if (!authorized) return;
    setRefreshing(true);
    setErrorMessage("");
    setNoticeMessage("");

    try {
      const data = await fetchStaffData();
      setDocuments(data.documents);
      setComplaints(data.complaints);
      setDocumentCount(data.documentCount);
      setComplaintCount(data.complaintCount);
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to refresh staff records. Please try again.",
      );
    } finally {
      setRefreshing(false);
    }
  }

  async function updateStatus(
    table: "document_requests" | "complaints",
    recordId: number | string,
    nextStatus: string,
    note = "",
  ): Promise<boolean> {
    const recordKey = `${table}-${recordId}`;
    setSavingRecord(recordKey);
    setErrorMessage("");
    setNoticeMessage("");

    const result =
      table === "document_requests"
        ? await supabase.rpc("staff_update_document_request", {
            p_request_id: String(recordId),
            p_status: nextStatus,
            p_staff_note: note.trim() || null,
          })
        : await supabase
            .from(table)
            .update({ status: nextStatus })
            .eq("id", recordId)
            .select("id")
            .maybeSingle();

    if (result.error || (table === "complaints" && !result.data)) {
      setErrorMessage(
        result.error
          ? `Status was not updated. Check the staff database setup. ${result.error.message}`
          : "Status was not updated. The record may be unavailable or staff access is not enabled.",
      );
      setSavingRecord("");
      return false;
    }

    if (table === "document_requests") {
      setDocuments((previous) =>
        previous.map((record) =>
          record.id === recordId ? { ...record, status: nextStatus } : record,
        ),
      );
    } else {
      setComplaints((previous) =>
        previous.map((record) =>
          record.id === recordId ? { ...record, status: nextStatus } : record,
        ),
      );
    }

    setNoticeMessage("Status updated.");
    setSavingRecord("");
    return true;
  }

  async function loadRequestHistory(requestId: number | string) {
    setHistoryLoading(true);
    setHistoryError("");

    const { data, error } = await supabase
      .from("document_request_status_history")
      .select("id, actor_role, previous_status, new_status, staff_note, created_at")
      .eq("request_id", String(requestId))
      .order("created_at", { ascending: false });

    if (error) {
      setHistoryError("Apply the staff workflow SQL in Supabase to enable request history.");
      setRequestHistory([]);
    } else {
      setRequestHistory((data ?? []) as RequestStatusEvent[]);
    }
    setHistoryLoading(false);
  }

  function openRequestDetails(record: DocumentRequest) {
    setSelectedRequest(record);
    setPendingStatus(record.status || "Pending");
    setStaffNote("");
    setErrorMessage("");
    setNoticeMessage("");
    void loadRequestHistory(record.id);
  }

  async function saveRequestChanges() {
    if (!selectedRequest || savingRecord) return;

    const saved = await updateStatus(
      "document_requests",
      selectedRequest.id,
      pendingStatus,
      staffNote,
    );
    if (!saved) return;

    setSelectedRequest((current) =>
      current ? { ...current, status: pendingStatus } : current,
    );
    setStaffNote("");
    await loadRequestHistory(selectedRequest.id);
  }

  function changeQueue(tab: StaffTab) {
    setActiveTab(tab);
    setStatusFilter("all");
    setServiceFilter("all");
  }

  const query = search.trim().toLowerCase();
  const documentTypes = Array.from(
    new Set(documents.map((record) => record.document_type).filter(Boolean)),
  );
  const complaintCategories = Array.from(
    new Set(complaints.map((record) => record.category).filter(Boolean)),
  );
  const filteredDocuments = documents.filter((record) =>
    [String(record.id), record.full_name, record.document_type, record.purpose, record.status]
      .filter(Boolean)
      .some((value) => value!.toLowerCase().includes(query)) &&
    (statusFilter === "all" ||
      (record.status || "Pending").toLowerCase() === statusFilter.toLowerCase()) &&
    (serviceFilter === "all" || record.document_type === serviceFilter),
  );
  const filteredComplaints = complaints.filter((record) =>
    [
      String(record.id),
      record.title,
      record.category,
      record.description,
      record.location,
      record.resident_id,
      record.status,
    ]
      .filter(Boolean)
      .some((value) => value!.toLowerCase().includes(query)) &&
    (statusFilter === "all" ||
      (record.status || "Submitted").toLowerCase() === statusFilter.toLowerCase()) &&
    (serviceFilter === "all" || record.category === serviceFilter),
  );

  const headerAction = (
    <Pressable
      style={styles.headerAction}
      onPress={async () => {
        const { error } = await supabase.auth.signOut();
        if (error) {
          setErrorMessage(error.message);
          return;
        }
        router.replace("/login");
      }}
      accessibilityRole="button"
    >
      <Text style={styles.headerActionText}>Log out</Text>
    </Pressable>
  );

  if (loading) {
    return (
      <View style={styles.loadingScreen}>
        <PortalHeader wide={wide} />
        <View style={styles.loadingContent}>
          <ActivityIndicator size="large" color={PortalColors.green} />
          <Text style={styles.loadingText}>Checking staff access...</Text>
        </View>
      </View>
    );
  }

  if (accessDenied || !authorized) {
    return (
      <View style={styles.screen}>
        <PortalHeader wide={wide} />
        <View style={styles.deniedContent}>
          <View style={styles.deniedCard}>
            <View style={styles.deniedIcon}>
              <PortalSymbol name="shield" size={26} color={PortalColors.danger} />
            </View>
            <Text style={styles.deniedTitle}>Staff access required</Text>
            <Text style={styles.deniedMessage}>
              This account does not have a server-managed staff role needed to view
              resident records.
            </Text>
            <Pressable
              style={styles.primaryButton}
              onPress={() => router.replace("/dashboard")}
              accessibilityRole="button"
            >
              <Text style={styles.primaryButtonText}>Return to dashboard</Text>
            </Pressable>
          </View>
        </View>
      </View>
    );
  }

  const visibleDocuments = activeTab === "documents" ? filteredDocuments : [];
  const visibleComplaints = activeTab === "complaints" ? filteredComplaints : [];

  return (
    <View style={styles.screen}>
      <PortalHeader wide={wide} actions={headerAction} />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={refreshDashboard}
            tintColor={PortalColors.green}
            colors={[PortalColors.green]}
          />
        }
      >
        <View style={styles.page}>
          <View style={styles.hero}>
            <View style={styles.heroCopy}>
              <View style={styles.eyebrowRow}>
                <View style={styles.eyebrowDot} />
                <Text style={styles.eyebrow}>STAFF WORKSPACE</Text>
              </View>
              <Text style={styles.title}>Service requests management</Text>
              <Text style={styles.subtitle}>
                Review resident document requests and community complaints.
              </Text>
              <Text style={styles.staffEmail}>{staffEmail}</Text>
            </View>
            <View style={styles.heroIcon}>
              <PortalSymbol name="shield" size={28} color={PortalColors.gold} />
            </View>
          </View>

          <Pressable
            accessibilityRole="button"
            onPress={() => router.push("/staff-announcements")}
            style={styles.announcementShortcut}
          >
            <PortalSymbol name="complaint" size={22} color={PortalColors.green} />
            <View style={styles.announcementShortcutCopy}>
              <Text style={styles.announcementShortcutTitle}>Manage announcements</Text>
              <Text style={styles.announcementShortcutDescription}>Publish notices and manage announcement history.</Text>
            </View>
            <PortalSymbol name="arrow" size={18} color={PortalColors.green} />
          </Pressable>
          <View style={[styles.metrics, cardWide && styles.metricsWide]}>
            <MetricCard
              icon="document"
              label="Document requests"
              value={loading ? "—" : String(documentCount)}
              note={`${documents.length} recent records loaded`}
            />
            <MetricCard
              icon="complaint"
              label="Complaints"
              value={loading ? "—" : String(complaintCount)}
              note={`${complaints.length} recent records loaded`}
            />
          </View>

          <View style={styles.sectionHeading}>
            <View>
              <Text style={styles.sectionTitle}>Resident submissions</Text>
              <Text style={styles.sectionSubtitle}>
                Review the latest 100 records in each queue and update their status.
              </Text>
            </View>
            <Pressable
              style={styles.refreshButton}
              onPress={refreshDashboard}
              disabled={refreshing}
              accessibilityRole="button"
              accessibilityLabel="Refresh staff dashboard"
            >
              {refreshing ? (
                <ActivityIndicator size="small" color={PortalColors.green} />
              ) : (
                <PortalSymbol name="status" size={17} color={PortalColors.green} />
              )}
            </Pressable>
          </View>

          <View style={styles.tabRow}>
            <QueueTabButton
              label="Service requests"
              count={documentCount}
              selected={activeTab === "documents"}
              onPress={() => changeQueue("documents")}
            />
            <QueueTabButton
              label="Complaints"
              count={complaintCount}
              selected={activeTab === "complaints"}
              onPress={() => changeQueue("complaints")}
            />
          </View>

          <View style={[styles.filterRow, wide && styles.filterRowWide]}>
            <View style={[styles.searchField, wide && styles.searchFieldWide]}>
              <PortalSymbol name="people" size={17} color={PortalColors.muted} />
              <TextInput
                style={styles.searchInput}
                placeholder={
                  activeTab === "documents"
                    ? "Search ref no., name, or purpose"
                    : "Search ref no., title, location, or resident ID"
                }
                placeholderTextColor={PortalColors.muted}
                value={search}
                onChangeText={setSearch}
                autoCapitalize="none"
                accessibilityLabel="Search submissions"
              />
            </View>
            <QueueFilter
              value={statusFilter}
              label="All statuses"
              options={[
                ...new Set([
                  ...(activeTab === "documents" ? documentStatuses : complaintStatuses),
                  ...(activeTab === "documents"
                    ? documents.map((record) => record.status || "Pending")
                    : complaints.map((record) => record.status || "Submitted")),
                ]),
              ].map((status) => ({ label: status, value: status }))}
              onChange={setStatusFilter}
            />
            <QueueFilter
              value={serviceFilter}
              label={activeTab === "documents" ? "All services" : "All categories"}
              options={(activeTab === "documents" ? documentTypes : complaintCategories).map(
                (value) => ({
                  label:
                    activeTab === "documents"
                      ? getDocumentRequestLabel(value)
                      : value,
                  value,
                }),
              )}
              onChange={setServiceFilter}
            />
          </View>

          {errorMessage ? (
            <View style={styles.errorCard} accessibilityRole="alert">
              <PortalSymbol name="close" size={17} color={PortalColors.danger} />
              <Text style={styles.errorText}>{errorMessage}</Text>
            </View>
          ) : null}
          {noticeMessage ? (
            <View style={styles.noticeCard}>
              <PortalSymbol name="check" size={16} color={PortalColors.green} />
              <Text style={styles.noticeText}>{noticeMessage}</Text>
            </View>
          ) : null}

          {activeTab === "documents" ? (
            visibleDocuments.length ? (
              wide ? (
                <DocumentRequestTable
                  records={visibleDocuments}
                  onManage={openRequestDetails}
                />
              ) : (
                <View style={styles.recordList}>
                {visibleDocuments.map((record) => (
                  <View key={record.id} style={styles.recordCard}>
                    <View style={styles.recordTop}>
                      <View style={styles.recordIcon}>
                        <PortalSymbol
                          name="document"
                          size={18}
                          color={PortalColors.green}
                        />
                      </View>
                      <View style={styles.recordHeading}>
                        <Text style={styles.recordTitle}>
                          {getDocumentRequestLabel(record.document_type)}
                        </Text>
                        <Text style={styles.recordMeta}>
                          {record.full_name || "Resident name unavailable"}
                        </Text>
                      </View>
                      <Text style={styles.recordDate}>{formatDate(record.created_at)}</Text>
                    </View>
                    <Text style={styles.recordDetailLabel}>Purpose</Text>
                    <Text style={styles.recordDetail}>
                      {record.purpose || "No purpose provided"}
                    </Text>
                    <View style={styles.recordBottom}>
                      <Text style={styles.statusLabel}>Request status</Text>
                      <Pressable
                        style={styles.manageButton}
                        onPress={() => openRequestDetails(record)}
                        accessibilityRole="button"
                      >
                        <PortalSymbol name="document" size={15} color={PortalColors.white} />
                        <Text style={styles.manageButtonText}>Manage request</Text>
                      </Pressable>
                    </View>
                  </View>
                ))}
                </View>
              )
            ) : (
              <EmptyQueueState
                title="No document requests found"
                message={search ? "Try a different search." : "New resident requests will appear here."}
              />
            )
          ) : visibleComplaints.length ? (
            <View style={styles.recordList}>
              {visibleComplaints.map((record) => (
                <View key={record.id} style={styles.recordCard}>
                  <View style={styles.recordTop}>
                    <View style={styles.recordIcon}>
                      <PortalSymbol
                        name="complaint"
                        size={18}
                        color={PortalColors.green}
                      />
                    </View>
                    <View style={styles.recordHeading}>
                      <Text style={styles.recordTitle}>{record.title}</Text>
                      <Text style={styles.recordMeta}>{record.category}</Text>
                    </View>
                    <Text style={styles.recordDate}>{formatDate(record.created_at)}</Text>
                  </View>
                  <Text style={styles.recordDetailLabel}>Description</Text>
                  <Text style={styles.recordDetail}>{record.description}</Text>
                  <View style={styles.complaintMeta}>
                    <PortalSymbol name="location" size={14} color={PortalColors.muted} />
                    <Text style={styles.recordMeta}>{record.location}</Text>
                  </View>
                  <Text style={styles.residentId}>Resident ID: {record.resident_id}</Text>
                  <View style={styles.recordBottom}>
                    <Text style={styles.statusLabel}>Complaint status</Text>
                    <StatusPicker
                      value={record.status || "Submitted"}
                      options={complaintStatuses}
                      disabled={savingRecord === `complaints-${record.id}`}
                      onChange={(status) =>
                        void updateStatus("complaints", record.id, status)
                      }
                    />
                  </View>
                </View>
              ))}
            </View>
          ) : (
            <EmptyQueueState
              title="No complaints found"
              message={search ? "Try a different search." : "New resident complaints will appear here."}
            />
          )}
        </View>
      </ScrollView>
      <Modal
        visible={selectedRequest !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedRequest(null)}
      >
        {selectedRequest ? (
          <View style={styles.modalBackdrop}>
            <Pressable
              style={StyleSheet.absoluteFill}
              onPress={() => setSelectedRequest(null)}
              accessibilityRole="button"
              accessibilityLabel="Close request details"
            />
            <View style={[styles.modalCard, cardWide && styles.modalCardWide]}>
              <View style={styles.modalHeader}>
                <View style={styles.modalHeaderIcon}>
                  <PortalSymbol name="document" size={21} color={PortalColors.gold} />
                </View>
                <View style={styles.modalHeaderCopy}>
                  <View style={styles.modalHeaderMeta}>
                    <Text style={styles.referenceBadge}>Ref #{selectedRequest.id}</Text>
                    <StatusChip status={selectedRequest.status || "Pending"} />
                  </View>
                  <Text style={styles.modalTitle}>
                    {getDocumentRequestLabel(selectedRequest.document_type)}
                  </Text>
                </View>
                <Pressable
                  style={styles.modalClose}
                  onPress={() => setSelectedRequest(null)}
                  accessibilityRole="button"
                  accessibilityLabel="Close details"
                >
                  <PortalSymbol name="close" size={19} color="#DCE9DF" />
                </Pressable>
              </View>

              <ScrollView
                style={styles.modalScroll}
                contentContainerStyle={styles.modalContent}
                keyboardShouldPersistTaps="handled"
              >
                <RequestWorkflowTracker status={selectedRequest.status || "Pending"} />

                <View style={[styles.modalInfoGrid, cardWide && styles.modalInfoGridWide]}>
                  <DetailPanel
                    icon="person"
                    title="Applicant information"
                    rows={[
                      { label: "Resident name", value: selectedRequest.full_name || "Not provided" },
                      { label: "Purpose", value: selectedRequest.purpose || "Not provided" },
                    ]}
                  />
                  <DetailPanel
                    icon="document"
                    title="Document request"
                    rows={[
                      { label: "Service requested", value: getDocumentRequestLabel(selectedRequest.document_type) },
                      { label: "Date submitted", value: formatDate(selectedRequest.created_at) },
                    ]}
                  />
                </View>

                <View style={styles.workflowControls}>
                  <View style={styles.workflowHeading}>
                    <View style={styles.workflowHeadingCopy}>
                      <Text style={styles.panelTitle}>Staff workflow controls</Text>
                      <Text style={styles.panelSubtitle}>
                        A status change is saved to the request history and sends an in-app update to the resident.
                      </Text>
                    </View>
                    <Text style={styles.staffRoleLabel}>STAFF</Text>
                  </View>
                  <Text style={styles.fieldLabel}>Update request status</Text>
                  <QueueFilter
                    value={pendingStatus}
                    label="Select a status"
                    options={documentStatuses.map((status) => ({
                      label: status,
                      value: status,
                    }))}
                    onChange={setPendingStatus}
                  />
                  <Text style={styles.fieldLabel}>Official staff note</Text>
                  <TextInput
                    style={styles.staffNoteInput}
                    value={staffNote}
                    onChangeText={setStaffNote}
                    placeholder="Optional internal note for the request history"
                    placeholderTextColor={PortalColors.muted}
                    multiline
                    textAlignVertical="top"
                    accessibilityLabel="Optional internal staff note"
                  />
                  {errorMessage ? (
                    <Text style={styles.modalErrorText}>{errorMessage}</Text>
                  ) : null}
                  {noticeMessage ? (
                    <Text style={styles.modalSuccessText}>{noticeMessage}</Text>
                  ) : null}
                  <View style={styles.modalActionRow}>
                    <Text style={styles.internalNoteHint}>
                      Notes are visible to staff only.
                    </Text>
                    <Pressable
                      style={[
                        styles.saveChangesButton,
                        (Boolean(savingRecord) ||
                          (pendingStatus === (selectedRequest.status || "Pending") &&
                            !staffNote.trim())) &&
                          styles.saveChangesButtonDisabled,
                      ]}
                      onPress={() => void saveRequestChanges()}
                      disabled={
                        Boolean(savingRecord) ||
                        (pendingStatus === (selectedRequest.status || "Pending") &&
                          !staffNote.trim())
                      }
                      accessibilityRole="button"
                    >
                      {savingRecord === `document_requests-${selectedRequest.id}` ? (
                        <ActivityIndicator size="small" color={PortalColors.white} />
                      ) : (
                        <PortalSymbol name="check" size={15} color={PortalColors.white} />
                      )}
                      <Text style={styles.saveChangesButtonText}>
                        {pendingStatus === (selectedRequest.status || "Pending")
                          ? "Save staff note"
                          : "Save & notify resident"}
                      </Text>
                    </Pressable>
                  </View>
                </View>

                <View style={styles.historySection}>
                  <Text style={styles.panelTitle}>
                    Request status history ({requestHistory.length})
                  </Text>
                  {historyLoading ? (
                    <View style={styles.historyLoading}>
                      <ActivityIndicator size="small" color={PortalColors.green} />
                      <Text style={styles.historyHint}>Loading saved updates...</Text>
                    </View>
                  ) : historyError ? (
                    <Text style={styles.historyHint}>{historyError}</Text>
                  ) : requestHistory.length ? (
                    <View style={styles.historyList}>
                      {requestHistory.map((event) => (
                        <View key={event.id} style={styles.historyItem}>
                          <StatusChip status={event.new_status} />
                          <View style={styles.historyCopy}>
                            <Text style={styles.historyActor}>
                              {event.actor_role === "resident"
                                ? "Resident submission"
                                : `${event.actor_role} update`}
                            </Text>
                            {event.previous_status ? (
                              <Text style={styles.historyTransition}>
                                {event.previous_status} → {event.new_status}
                              </Text>
                            ) : null}
                            {event.staff_note ? (
                              <Text style={styles.historyNote}>{event.staff_note}</Text>
                            ) : null}
                          </View>
                          <Text style={styles.historyDate}>
                            {formatDate(event.created_at)}
                          </Text>
                        </View>
                      ))}
                    </View>
                  ) : (
                    <Text style={styles.historyHint}>
                      No status changes have been saved for this request yet.
                    </Text>
                  )}
                </View>
              </ScrollView>

              <View style={styles.modalFooter}>
                <Text style={styles.modalCreatedDate}>
                  Submitted {formatDate(selectedRequest.created_at)}
                </Text>
                <Pressable
                  style={styles.closeDetailsButton}
                  onPress={() => setSelectedRequest(null)}
                  accessibilityRole="button"
                >
                  <Text style={styles.closeDetailsText}>Close details</Text>
                </Pressable>
              </View>
            </View>
          </View>
        ) : null}
      </Modal>
    </View>
  );
}

function MetricCard({
  icon,
  label,
  value,
  note,
}: {
  icon: "document" | "complaint";
  label: string;
  value: string;
  note: string;
}) {
  return (
    <View style={styles.metricCard}>
      <View style={styles.metricIcon}>
        <PortalSymbol name={icon} size={19} color={PortalColors.green} />
      </View>
      <View style={styles.metricCopy}>
        <Text style={styles.metricLabel}>{label}</Text>
        <Text style={styles.metricValue}>{value}</Text>
        <Text style={styles.metricNote}>{note}</Text>
      </View>
    </View>
  );
}

function QueueFilter({
  value,
  label,
  options,
  onChange,
}: {
  value: string;
  label: string;
  options: FilterOption[];
  onChange: (value: string) => void;
}) {
  return (
    <View style={styles.filterPicker}>
      <Picker
        selectedValue={value}
        onValueChange={(nextValue) => onChange(String(nextValue))}
        style={styles.filterPickerInput}
        accessibilityLabel={label}
      >
        <Picker.Item label={label} value="all" />
        {options.map((option) => (
          <Picker.Item
            key={option.value}
            label={option.label}
            value={option.value}
          />
        ))}
      </Picker>
    </View>
  );
}

function DocumentRequestTable({
  records,
  onManage,
}: {
  records: DocumentRequest[];
  onManage: (record: DocumentRequest) => void;
}) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator>
      <View style={styles.table}>
        <View style={[styles.tableRow, styles.tableHeaderRow]}>
          <Text style={[styles.tableHeading, styles.referenceColumn]}>REF. NO.</Text>
          <Text style={[styles.tableHeading, styles.residentColumn]}>RESIDENT APPLICANT</Text>
          <Text style={[styles.tableHeading, styles.serviceColumn]}>SERVICE REQUESTED</Text>
          <Text style={[styles.tableHeading, styles.purposeColumn]}>PURPOSE</Text>
          <Text style={[styles.tableHeading, styles.dateColumn]}>SUBMITTED</Text>
          <Text style={[styles.tableHeading, styles.statusColumn]}>STATUS</Text>
          <Text style={[styles.tableHeading, styles.actionColumn]}>ACTIONS</Text>
        </View>
        {records.map((record) => (
          <View key={record.id} style={[styles.tableRow, styles.tableBodyRow]}>
            <Text style={[styles.referenceText, styles.referenceColumn]}>
              #{record.id}
            </Text>
            <Text style={[styles.residentText, styles.residentColumn]}>
              {record.full_name || "Resident name unavailable"}
            </Text>
            <Text style={[styles.serviceText, styles.serviceColumn]}>
              {getDocumentRequestLabel(record.document_type)}
            </Text>
            <Text
              style={[styles.tableBodyText, styles.purposeColumn]}
              numberOfLines={2}
            >
              {record.purpose || "No purpose provided"}
            </Text>
            <Text style={[styles.tableBodyText, styles.dateColumn]}>
              {formatDate(record.created_at)}
            </Text>
            <View style={[styles.statusColumn, styles.tableStatus]}>
              <StatusChip status={record.status || "Pending"} />
            </View>
            <View style={[styles.actionColumn, styles.tableAction]}>
              <Pressable
                style={styles.manageButton}
                onPress={() => onManage(record)}
                accessibilityRole="button"
              >
                <PortalSymbol name="document" size={14} color={PortalColors.white} />
                <Text style={styles.manageButtonText}>Manage</Text>
              </Pressable>
            </View>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

function StatusChip({ status }: { status: string }) {
  const normalizedStatus = status.toLowerCase();
  const colors =
    ["approved", "ready for pickup", "completed", "resolved"].includes(
      normalizedStatus,
    )
      ? { text: PortalColors.green, background: PortalColors.greenSoft }
      : normalizedStatus === "rejected"
        ? { text: PortalColors.danger, background: PortalColors.dangerSoft }
        : ["under review", "processing", "in progress"].includes(
              normalizedStatus,
            )
          ? { text: "#8B6508", background: "#FFF2CF" }
          : { text: PortalColors.muted, background: PortalColors.greenMist };

  return (
    <View style={[styles.statusChip, { backgroundColor: colors.background }]}>
      <View style={[styles.statusDot, { backgroundColor: colors.text }]} />
      <Text style={[styles.statusChipText, { color: colors.text }]}>{status}</Text>
    </View>
  );
}

function RequestWorkflowTracker({ status }: { status: string }) {
  const currentStep = documentWorkflowSteps.findIndex(
    (step) => step.toLowerCase() === status.toLowerCase(),
  );

  return (
    <View style={styles.workflowTracker}>
      <Text style={styles.workflowTrackerTitle}>REQUEST WORKFLOW STATUS</Text>
      {status.toLowerCase() === "rejected" ? (
        <View style={styles.rejectedWorkflow}>
          <StatusChip status={status} />
          <Text style={styles.historyHint}>This request was marked as rejected.</Text>
        </View>
      ) : (
        <View style={styles.workflowSteps}>
          {documentWorkflowSteps.map((step, index) => {
            const isCurrent = currentStep === index;
            const isPast = currentStep >= 0 && index < currentStep;
            return (
              <View key={step} style={styles.workflowStep}>
                <View
                  style={[
                    styles.workflowNode,
                    (isPast || isCurrent) && styles.workflowNodeActive,
                    isCurrent && styles.workflowNodeCurrent,
                  ]}
                >
                  {isPast ? (
                    <PortalSymbol name="check" size={13} color={PortalColors.white} />
                  ) : (
                    <Text
                      style={[
                        styles.workflowNodeText,
                        (isPast || isCurrent) && styles.workflowNodeTextActive,
                      ]}
                    >
                      {index + 1}
                    </Text>
                  )}
                </View>
                <Text
                  style={[
                    styles.workflowStepLabel,
                    isCurrent && styles.workflowStepLabelCurrent,
                  ]}
                >
                  {step}
                </Text>
              </View>
            );
          })}
        </View>
      )}
      <Text style={styles.workflowCurrentText}>Current status: {status}</Text>
    </View>
  );
}

function DetailPanel({
  icon,
  title,
  rows,
}: {
  icon: "person" | "document";
  title: string;
  rows: { label: string; value: string }[];
}) {
  return (
    <View style={styles.detailPanel}>
      <View style={styles.detailPanelHeading}>
        <PortalSymbol name={icon} size={15} color={PortalColors.green} />
        <Text style={styles.detailPanelTitle}>{title}</Text>
      </View>
      {rows.map((row) => (
        <View key={row.label} style={styles.detailRow}>
          <Text style={styles.detailLabel}>{row.label}</Text>
          <Text style={styles.detailValue}>{row.value}</Text>
        </View>
      ))}
    </View>
  );
}

function QueueTabButton({
  label,
  count,
  selected,
  onPress,
}: {
  label: string;
  count: number;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      style={[styles.tabButton, selected && styles.tabButtonSelected]}
      onPress={onPress}
      accessibilityRole="tab"
      accessibilityState={{ selected }}
    >
      <Text style={[styles.tabButtonText, selected && styles.tabButtonTextSelected]}>
        {label}
      </Text>
      <Text style={[styles.tabCount, selected && styles.tabCountSelected]}>{count}</Text>
    </Pressable>
  );
}

function StatusPicker({
  value,
  options,
  disabled,
  onChange,
}: {
  value: string;
  options: string[];
  disabled: boolean;
  onChange: (value: string) => void;
}) {
  const availableOptions = options.includes(value) ? options : [value, ...options];

  return (
    <View style={[styles.pickerContainer, disabled && styles.disabledPicker]}>
      {disabled ? (
        <ActivityIndicator size="small" color={PortalColors.green} />
      ) : null}
      <Picker
        selectedValue={value}
        onValueChange={(nextValue) => {
          if (nextValue !== value) onChange(nextValue);
        }}
        enabled={!disabled}
        style={styles.picker}
        accessibilityLabel="Update record status"
      >
        {availableOptions.map((option) => (
          <Picker.Item key={option} label={option} value={option} />
        ))}
      </Picker>
    </View>
  );
}

function EmptyQueueState({ title, message }: { title: string; message: string }) {
  return (
    <View style={styles.emptyCard}>
      <View style={styles.emptyIcon}>
        <PortalSymbol name="document" size={22} color={PortalColors.green} />
      </View>
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptyMessage}>{message}</Text>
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
    paddingTop: 25,
    paddingBottom: 44,
  },
  page: {
    width: "100%",
    maxWidth: PortalLayout.maxWidth,
    alignSelf: "center",
  },
  hero: {
    minHeight: 175,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 20,
    backgroundColor: PortalColors.forest,
    borderRadius: 20,
    padding: 23,
    overflow: "hidden",
  },
  heroCopy: {
    flex: 1,
  },
  eyebrowRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 10,
  },
  eyebrowDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: PortalColors.gold,
  },
  eyebrow: {
    color: PortalColors.gold,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.4,
  },
  title: {
    color: PortalColors.white,
    fontSize: 27,
    lineHeight: 34,
    fontWeight: "800",
  },
  subtitle: {
    maxWidth: 650,
    color: "#D9E5DD",
    fontSize: 13,
    lineHeight: 20,
    marginTop: 5,
  },
  staffEmail: {
    color: "#B6CBBE",
    fontSize: 11,
    marginTop: 13,
  },
  heroIcon: {
    width: 62,
    height: 62,
    borderRadius: 21,
    backgroundColor: "rgba(255,255,255,0.1)",
    borderWidth: 1,
    borderColor: "rgba(212,180,106,0.55)",
    alignItems: "center",
    justifyContent: "center",
  },
  metrics: {
    flexDirection: "column",
    gap: 12,
    marginTop: 16,
  },
  metricsWide: {
    flexDirection: "row",
  },
  metricCard: {
    minHeight: 106,
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 13,
    backgroundColor: PortalColors.white,
    borderWidth: 1,
    borderColor: PortalColors.border,
    borderRadius: 16,
    padding: 17,
    shadowColor: PortalColors.forest,
    shadowOpacity: 0.035,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 5 },
    elevation: 1,
  },
  metricIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: PortalColors.greenSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  metricCopy: {
    flex: 1,
  },
  metricLabel: {
    color: PortalColors.muted,
    fontSize: 11,
    fontWeight: "700",
  },
  metricValue: {
    color: PortalColors.forest,
    fontSize: 24,
    fontWeight: "800",
    marginTop: 2,
  },
  metricNote: {
    color: PortalColors.muted,
    fontSize: 10,
    marginTop: 2,
  },
  sectionHeading: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    marginTop: 30,
    marginBottom: 14,
  },
  sectionTitle: {
    color: PortalColors.ink,
    fontSize: 19,
    fontWeight: "800",
  },
  sectionSubtitle: {
    color: PortalColors.muted,
    fontSize: 11,
    lineHeight: 17,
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
  tabRow: {
    flexDirection: "row",
    gap: 9,
    marginBottom: 12,
  },
  tabButton: {
    minHeight: 43,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 13,
    borderRadius: 11,
    backgroundColor: PortalColors.white,
    borderWidth: 1,
    borderColor: PortalColors.border,
  },
  tabButtonSelected: {
    backgroundColor: PortalColors.green,
    borderColor: PortalColors.green,
  },
  tabButtonText: {
    color: PortalColors.forest,
    fontSize: 11,
    fontWeight: "700",
  },
  tabButtonTextSelected: {
    color: PortalColors.white,
  },
  tabCount: {
    color: PortalColors.muted,
    fontSize: 10,
    fontWeight: "800",
  },
  tabCountSelected: {
    color: PortalColors.gold,
  },
  filterRow: {
    gap: 9,
    padding: 11,
    marginBottom: 14,
    backgroundColor: PortalColors.greenSoft,
    borderWidth: 1,
    borderColor: PortalColors.border,
    borderRadius: 15,
  },
  filterRowWide: {
    flexDirection: "row",
    alignItems: "center",
  },
  searchField: {
    minHeight: 46,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 13,
    backgroundColor: PortalColors.white,
    borderWidth: 1,
    borderColor: PortalColors.border,
    borderRadius: 11,
    marginBottom: 0,
  },
  searchFieldWide: {
    flex: 1.2,
    minWidth: 240,
  },
  filterPicker: {
    minHeight: 46,
    flex: 1,
    minWidth: 155,
    justifyContent: "center",
    backgroundColor: PortalColors.white,
    borderWidth: 1,
    borderColor: PortalColors.border,
    borderRadius: 11,
    overflow: "hidden",
  },
  filterPickerInput: {
    width: "100%",
    height: 46,
    color: PortalColors.forest,
    fontSize: 12,
  },
  searchInput: {
    flex: 1,
    minHeight: 44,
    color: PortalColors.ink,
    fontSize: 12,
  },
  recordList: {
    gap: 12,
  },
  table: {
    width: 1300,
    backgroundColor: PortalColors.white,
    borderWidth: 1,
    borderColor: PortalColors.border,
    borderRadius: 16,
    overflow: "hidden",
    shadowColor: PortalColors.forest,
    shadowOpacity: 0.04,
    shadowRadius: 13,
    shadowOffset: { width: 0, height: 5 },
    elevation: 1,
  },
  tableRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
  },
  tableHeaderRow: {
    minHeight: 45,
    backgroundColor: PortalColors.forest,
  },
  tableBodyRow: {
    minHeight: 68,
    borderTopWidth: 1,
    borderTopColor: PortalColors.border,
  },
  tableHeading: {
    color: "#DCE9DF",
    fontSize: 10,
    letterSpacing: 0.45,
    fontWeight: "800",
    paddingRight: 12,
  },
  referenceColumn: {
    width: 85,
  },
  residentColumn: {
    width: 190,
  },
  serviceColumn: {
    width: 210,
  },
  purposeColumn: {
    width: 280,
    paddingRight: 14,
  },
  dateColumn: {
    width: 150,
    paddingRight: 12,
  },
  statusColumn: {
    width: 170,
    paddingRight: 12,
  },
  actionColumn: {
    width: 200,
  },
  manageButton: {
    minHeight: 37,
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    paddingHorizontal: 13,
    borderRadius: 10,
    backgroundColor: PortalColors.green,
  },
  manageButtonText: {
    color: PortalColors.white,
    fontSize: 11,
    fontWeight: "800",
  },
  referenceText: {
    color: PortalColors.forest,
    fontSize: 12,
    fontWeight: "800",
  },
  residentText: {
    color: PortalColors.ink,
    fontSize: 12,
    fontWeight: "700",
    paddingRight: 12,
  },
  serviceText: {
    color: PortalColors.green,
    fontSize: 12,
    fontWeight: "800",
    paddingRight: 12,
  },
  tableBodyText: {
    color: PortalColors.muted,
    fontSize: 11,
    lineHeight: 16,
  },
  tableStatus: {
    justifyContent: "center",
  },
  tableAction: {
    justifyContent: "center",
  },
  statusChip: {
    minHeight: 26,
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderRadius: 15,
    paddingHorizontal: 9,
  },
  statusChipText: {
    fontSize: 10,
    fontWeight: "700",
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  recordCard: {
    backgroundColor: PortalColors.white,
    borderWidth: 1,
    borderColor: PortalColors.border,
    borderRadius: 16,
    padding: 17,
    shadowColor: PortalColors.forest,
    shadowOpacity: 0.035,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 5 },
    elevation: 1,
  },
  recordTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    marginBottom: 14,
  },
  recordIcon: {
    width: 39,
    height: 39,
    borderRadius: 13,
    backgroundColor: PortalColors.greenSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  recordHeading: {
    flex: 1,
  },
  recordTitle: {
    color: PortalColors.ink,
    fontSize: 14,
    lineHeight: 19,
    fontWeight: "800",
  },
  recordMeta: {
    color: PortalColors.muted,
    fontSize: 10,
    lineHeight: 15,
    marginTop: 3,
  },
  recordDate: {
    color: PortalColors.muted,
    fontSize: 9,
    textAlign: "right",
    maxWidth: 100,
  },
  recordDetailLabel: {
    color: PortalColors.muted,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.7,
    marginBottom: 4,
  },
  recordDetail: {
    color: PortalColors.ink,
    fontSize: 12,
    lineHeight: 19,
  },
  complaintMeta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 9,
  },
  residentId: {
    color: PortalColors.muted,
    fontSize: 9,
    marginTop: 8,
  },
  recordBottom: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: 10,
    borderTopWidth: 1,
    borderTopColor: PortalColors.border,
    paddingTop: 13,
    marginTop: 14,
  },
  statusLabel: {
    color: PortalColors.muted,
    fontSize: 11,
    fontWeight: "700",
  },
  pickerContainer: {
    minWidth: 175,
    minHeight: 42,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: PortalColors.greenMist,
    borderWidth: 1,
    borderColor: PortalColors.border,
    borderRadius: 10,
    paddingLeft: 7,
  },
  picker: {
    flex: 1,
    color: PortalColors.forest,
    fontSize: 11,
  },
  disabledPicker: {
    opacity: 0.6,
  },
  emptyCard: {
    minHeight: 220,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: PortalColors.white,
    borderWidth: 1,
    borderColor: PortalColors.border,
    borderRadius: 16,
    padding: 24,
  },
  emptyIcon: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: PortalColors.greenSoft,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  emptyTitle: {
    color: PortalColors.ink,
    fontSize: 16,
    fontWeight: "800",
    textAlign: "center",
  },
  emptyMessage: {
    color: PortalColors.muted,
    fontSize: 12,
    textAlign: "center",
    marginTop: 6,
  },
  errorCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: PortalColors.dangerSoft,
    borderWidth: 1,
    borderColor: "#F1C8C5",
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  errorText: {
    color: PortalColors.danger,
    fontSize: 11,
    lineHeight: 17,
    flex: 1,
  },
  noticeCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: PortalColors.greenSoft,
    borderRadius: 11,
    padding: 11,
    marginBottom: 12,
  },
  noticeText: {
    color: PortalColors.forest,
    fontSize: 11,
    flex: 1,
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
    fontSize: 12,
    fontWeight: "800",
  },
  announcementShortcut: {
    marginVertical: 16, padding: 16, flexDirection: "row", alignItems: "center",
    gap: 12, borderRadius: 16, backgroundColor: PortalColors.white,
    borderWidth: 1, borderColor: PortalColors.border,
  },
  announcementShortcutCopy: { flex: 1 },
  announcementShortcutTitle: { color: PortalColors.forest, fontSize: 16, fontWeight: "800" },
  announcementShortcutDescription: { color: PortalColors.muted, fontSize: 13, marginTop: 4 },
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
  loadingScreen: {
    flex: 1,
    backgroundColor: PortalColors.greenMist,
  },
  loadingContent: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  loadingText: {
    color: PortalColors.muted,
    fontSize: 13,
  },
  deniedContent: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
  },
  deniedCard: {
    width: "100%",
    maxWidth: 480,
    backgroundColor: PortalColors.white,
    borderWidth: 1,
    borderColor: PortalColors.border,
    borderRadius: 20,
    padding: 25,
    alignItems: "center",
  },
  deniedIcon: {
    width: 54,
    height: 54,
    borderRadius: 18,
    backgroundColor: PortalColors.dangerSoft,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },
  deniedTitle: {
    color: PortalColors.ink,
    fontSize: 20,
    fontWeight: "800",
    textAlign: "center",
  },
  deniedMessage: {
    color: PortalColors.muted,
    fontSize: 13,
    lineHeight: 20,
    textAlign: "center",
    marginTop: 8,
    marginBottom: 20,
  },
  modalBackdrop: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 16,
    backgroundColor: "rgba(9, 28, 19, 0.6)",
  },
  modalCard: {
    width: "100%",
    maxWidth: 620,
    maxHeight: "94%",
    backgroundColor: PortalColors.white,
    borderRadius: 20,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: PortalColors.border,
  },
  modalCardWide: {
    maxWidth: 980,
  },
  modalHeader: {
    minHeight: 82,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 18,
    paddingVertical: 14,
    backgroundColor: PortalColors.forest,
  },
  modalHeaderIcon: {
    width: 42,
    height: 42,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.1)",
    borderWidth: 1,
    borderColor: "rgba(212,180,106,0.45)",
  },
  modalHeaderCopy: {
    flex: 1,
  },
  modalHeaderMeta: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 8,
    marginBottom: 5,
  },
  referenceBadge: {
    color: PortalColors.gold,
    fontSize: 10,
    fontWeight: "800",
    backgroundColor: "rgba(212,180,106,0.12)",
    borderRadius: 6,
    paddingHorizontal: 7,
    paddingVertical: 4,
  },
  modalTitle: {
    color: PortalColors.white,
    fontSize: 17,
    lineHeight: 22,
    fontWeight: "800",
  },
  modalClose: {
    width: 34,
    height: 34,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 10,
  },
  modalScroll: {
    flexGrow: 0,
    flexShrink: 1,
  },
  modalContent: {
    gap: 14,
    padding: 16,
  },
  workflowTracker: {
    backgroundColor: PortalColors.greenMist,
    borderWidth: 1,
    borderColor: PortalColors.border,
    borderRadius: 16,
    padding: 15,
  },
  workflowTrackerTitle: {
    color: PortalColors.muted,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.7,
    marginBottom: 13,
  },
  workflowSteps: {
    flexDirection: "row",
    gap: 4,
  },
  workflowStep: {
    flex: 1,
    alignItems: "center",
    gap: 7,
  },
  workflowNode: {
    width: 28,
    height: 28,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 14,
    backgroundColor: "#E5E8E3",
  },
  workflowNodeActive: {
    backgroundColor: PortalColors.green,
  },
  workflowNodeCurrent: {
    borderWidth: 3,
    borderColor: "#C9D8CB",
  },
  workflowNodeText: {
    color: PortalColors.muted,
    fontSize: 10,
    fontWeight: "800",
  },
  workflowNodeTextActive: {
    color: PortalColors.white,
  },
  workflowStepLabel: {
    minHeight: 24,
    color: PortalColors.muted,
    fontSize: 9,
    lineHeight: 12,
    textAlign: "center",
  },
  workflowStepLabelCurrent: {
    color: PortalColors.forest,
    fontWeight: "800",
  },
  workflowCurrentText: {
    color: PortalColors.forest,
    fontSize: 11,
    fontWeight: "800",
    marginTop: 9,
  },
  rejectedWorkflow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 10,
  },
  modalInfoGrid: {
    gap: 12,
  },
  modalInfoGridWide: {
    flexDirection: "row",
  },
  detailPanel: {
    flex: 1,
    backgroundColor: PortalColors.greenMist,
    borderWidth: 1,
    borderColor: PortalColors.border,
    borderRadius: 16,
    paddingHorizontal: 15,
    paddingVertical: 13,
  },
  detailPanelHeading: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    marginBottom: 9,
  },
  detailPanelTitle: {
    color: PortalColors.forest,
    fontSize: 11,
    fontWeight: "800",
    textTransform: "uppercase",
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 12,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: PortalColors.border,
  },
  detailLabel: {
    color: PortalColors.muted,
    fontSize: 10,
    flex: 0.8,
  },
  detailValue: {
    color: PortalColors.ink,
    fontSize: 11,
    lineHeight: 16,
    fontWeight: "700",
    flex: 1.2,
    textAlign: "right",
  },
  workflowControls: {
    gap: 9,
    padding: 15,
    backgroundColor: PortalColors.greenSoft,
    borderWidth: 1,
    borderColor: PortalColors.border,
    borderRadius: 16,
  },
  workflowHeading: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 12,
    marginBottom: 2,
  },
  workflowHeadingCopy: {
    flex: 1,
  },
  panelTitle: {
    color: PortalColors.forest,
    fontSize: 13,
    fontWeight: "800",
  },
  panelSubtitle: {
    color: PortalColors.muted,
    fontSize: 10,
    lineHeight: 15,
    marginTop: 4,
  },
  staffRoleLabel: {
    color: PortalColors.green,
    fontSize: 9,
    letterSpacing: 0.7,
    fontWeight: "800",
  },
  fieldLabel: {
    color: PortalColors.ink,
    fontSize: 10,
    fontWeight: "800",
    marginTop: 4,
  },
  staffNoteInput: {
    minHeight: 76,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: PortalColors.ink,
    fontSize: 11,
    lineHeight: 16,
    backgroundColor: PortalColors.white,
    borderWidth: 1,
    borderColor: PortalColors.border,
    borderRadius: 11,
  },
  modalActionRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: 10,
    marginTop: 2,
  },
  internalNoteHint: {
    color: PortalColors.muted,
    fontSize: 10,
    flex: 1,
  },
  modalErrorText: {
    color: PortalColors.danger,
    fontSize: 10,
    lineHeight: 15,
  },
  modalSuccessText: {
    color: PortalColors.green,
    fontSize: 10,
    fontWeight: "700",
  },
  saveChangesButton: {
    minHeight: 40,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    paddingHorizontal: 13,
    borderRadius: 10,
    backgroundColor: PortalColors.green,
  },
  saveChangesButtonDisabled: {
    opacity: 0.5,
  },
  saveChangesButtonText: {
    color: PortalColors.white,
    fontSize: 10,
    fontWeight: "800",
  },
  historySection: {
    gap: 10,
    paddingVertical: 2,
  },
  historyLoading: {
    minHeight: 42,
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
  },
  historyHint: {
    color: PortalColors.muted,
    fontSize: 10,
    lineHeight: 15,
  },
  historyList: {
    borderWidth: 1,
    borderColor: PortalColors.border,
    borderRadius: 13,
    overflow: "hidden",
  },
  historyItem: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 10,
    padding: 11,
    backgroundColor: PortalColors.white,
    borderBottomWidth: 1,
    borderBottomColor: PortalColors.border,
  },
  historyCopy: {
    flex: 1,
    minWidth: 150,
  },
  historyActor: {
    color: PortalColors.ink,
    fontSize: 10,
    fontWeight: "800",
  },
  historyTransition: {
    color: PortalColors.muted,
    fontSize: 10,
    marginTop: 3,
  },
  historyNote: {
    color: PortalColors.muted,
    fontSize: 10,
    fontStyle: "italic",
    lineHeight: 15,
    marginTop: 3,
  },
  historyDate: {
    color: PortalColors.muted,
    fontSize: 9,
  },
  modalFooter: {
    minHeight: 58,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 9,
    backgroundColor: PortalColors.greenMist,
    borderTopWidth: 1,
    borderTopColor: PortalColors.border,
  },
  modalCreatedDate: {
    color: PortalColors.muted,
    fontSize: 10,
    flex: 1,
  },
  closeDetailsButton: {
    minHeight: 36,
    justifyContent: "center",
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: PortalColors.border,
    borderRadius: 10,
    backgroundColor: PortalColors.white,
  },
  closeDetailsText: {
    color: PortalColors.forest,
    fontSize: 10,
    fontWeight: "700",
  },
});
