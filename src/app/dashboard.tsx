import { router } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from "react-native";
import { supabase } from "../lib/supabase";
import { PortalHeader } from "../components/portal-header";
import { PortalSymbol, type PortalSymbolName } from "../components/portal-symbol";
import { PortalColors, PortalLayout } from "../constants/portal-theme";

export default function DashboardScreen() {
  const { width } = useWindowDimensions();
  const wide = width >= 980;
  const [loading, setLoading] = useState(true);
  const [userEmail, setUserEmail] = useState("");
  const [residentName, setResidentName] = useState("");
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");

  useEffect(() => {
    let isActive = true;

    void supabase.auth
      .getUser()
      .then(({ data: { user }, error }) => {
        if (!isActive) return;
        if (error || !user) {
          router.replace("/login");
          return;
        }

        setUserEmail(user.email ?? "");
        setResidentName(user.user_metadata?.full_name ?? "");
      })
      .catch(() => {
        if (isActive) router.replace("/login");
      })
      .finally(() => {
        if (isActive) setLoading(false);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) {
        router.replace("/login");
      } else {
        setUserEmail(session.user.email ?? "");
        setResidentName(session.user.user_metadata?.full_name ?? "");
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

  function handleSubmitComplaint() {
    router.push("/submit-complaint");
  }

  function handleViewComplaints() {
    router.push("/my-complaints");
  }

  function handleViewDocumentRequests() {
    router.push("/my-document-requests");
  }

  function handleLogout() {
    setLogoutError("");
    setShowLogoutConfirm(true);
  }

  async function confirmLogout() {
    if (loggingOut) return;

    setLoggingOut(true);
    setLogoutError("");

    try {
      const { error } = await supabase.auth.signOut();

      if (error) {
        setLogoutError(error.message);
        return;
      }

      setShowLogoutConfirm(false);
      router.replace("/login");
    } catch {
      setLogoutError("Something went wrong. Please try again.");
    } finally {
      setLoggingOut(false);
    }
  }

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#176B45" />
        <Text style={styles.loadingText}>Loading dashboard...</Text>
      </View>
    );
  }

  const firstName = residentName.trim().split(/\s+/)[0] || "Resident";

  return (
    <>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.scrollContent}
      >
        <PortalHeader
          wide={wide}
          actions={
            <Pressable
              style={styles.publicSiteButton}
              onPress={() => router.push("/")}
              accessibilityRole="button"
            >
              <Text style={styles.publicSiteButtonText}>Public website</Text>
            </Pressable>
          }
        />

        <View style={[styles.content, wide && styles.contentWide]}>
          <View style={[styles.hero, wide && styles.heroWide]}>
            <View style={styles.heroCopy}>
              <View style={styles.eyebrow}>
                <View style={styles.eyebrowDot} />
                <Text style={styles.eyebrowText}>RESIDENT PORTAL</Text>
              </View>
              <Text style={[styles.welcome, wide && styles.welcomeWide]}>
                Welcome back, {firstName}
              </Text>
              <Text style={styles.heroDescription}>
                Your barangay services, requests, and community concerns in one
                place.
              </Text>
              <Pressable
                style={styles.heroButton}
                onPress={handleRequest}
                accessibilityRole="button"
              >
                <Text style={styles.heroButtonText}>Start a request</Text>
                <PortalSymbol name="arrow" size={18} color={PortalColors.white} />
              </Pressable>
            </View>

            <View style={styles.heroVisual}>
              <View style={styles.visualHalo} />
              <View style={styles.visualCard}>
                <View style={styles.visualCardHeader}>
                  <View style={styles.visualMark}>
                    <PortalSymbol name="home" size={19} color={PortalColors.white} />
                  </View>
                  <View>
                    <Text style={styles.visualOverline}>POBLACION</Text>
                    <Text style={styles.visualTitle}>Resident services</Text>
                  </View>
                </View>
                <View style={styles.visualDivider} />
                <View style={styles.visualListRow}>
                  <PortalSymbol name="document" size={18} color={PortalColors.green} />
                  <Text style={styles.visualListText}>Document requests</Text>
                  <PortalSymbol name="check" size={15} color={PortalColors.green} />
                </View>
                <View style={styles.visualListRow}>
                  <PortalSymbol name="complaint" size={18} color={PortalColors.green} />
                  <Text style={styles.visualListText}>Community concerns</Text>
                  <PortalSymbol name="check" size={15} color={PortalColors.green} />
                </View>
              </View>
              <View style={styles.floatingSeal}>
                <PortalSymbol name="shield" size={25} color={PortalColors.forest} />
              </View>
            </View>
          </View>

          <View style={[styles.mainGrid, wide && styles.mainGridWide]}>
            <View style={styles.mainColumn}>
              <View style={styles.sectionHeadingRow}>
                <View>
                  <Text style={styles.sectionEyebrow}>YOUR SERVICES</Text>
                  <Text style={styles.sectionTitle}>What would you like to do?</Text>
                </View>
              </View>

              <View style={[styles.serviceGrid, width >= 600 && styles.serviceGridWide]}>
                <ServiceCard
                  icon="document"
                  title="Request a document"
                  description="Apply for a barangay certificate online."
                  actionLabel="Start request"
                  onPress={handleRequest}
                  featured
                  wide={width >= 600}
                />
                <ServiceCard
                  icon="complaint"
                  title="Submit a complaint"
                  description="Send a community concern for review."
                  actionLabel="Report a concern"
                  onPress={handleSubmitComplaint}
                  wide={width >= 600}
                />
                <ServiceCard
                  icon="status"
                  title="My complaints"
                  description="Review your submitted concerns and status."
                  actionLabel="View complaints"
                  onPress={handleViewComplaints}
                  wide={width >= 600}
                />
                <ServiceCard
                  icon="document"
                  title="My document requests"
                  description="Check the progress of your requests."
                  actionLabel="View requests"
                  onPress={handleViewDocumentRequests}
                  wide={width >= 600}
                />
              </View>
            </View>

            <View style={styles.sideColumn}>
              <View style={styles.profileCard}>
                <View style={styles.sideCardHeading}>
                  <View style={styles.sideIcon}>
                    <PortalSymbol name="person" size={20} color={PortalColors.green} />
                  </View>
                  <Text style={styles.sideCardTitle}>Your profile</Text>
                </View>
                <Text style={styles.profileName}>{residentName || "Resident account"}</Text>
                <Text style={styles.profileEmail}>{userEmail}</Text>
                <View style={styles.profileBadge}>
                  <PortalSymbol name="shield" size={15} color={PortalColors.green} />
                  <Text style={styles.profileBadgeText}>Signed in securely</Text>
                </View>
                <Pressable
                  style={styles.logoutButton}
                  onPress={handleLogout}
                  accessibilityRole="button"
                >
                  <Text style={styles.logoutButtonText}>Log out</Text>
                </Pressable>
              </View>

              <View style={styles.noticeCard}>
                <View style={styles.sideCardHeading}>
                  <View style={styles.noticeIcon}>
                    <PortalSymbol name="bell" size={20} color={PortalColors.forest} />
                  </View>
                  <Text style={styles.sideCardTitle}>Notifications</Text>
                </View>
                <Text style={styles.noticeText}>
                  A notification feed is not connected yet. Check your request
                  and complaint pages for their latest status.
                </Text>
                <Pressable
                  style={styles.noticeLink}
                  onPress={handleViewDocumentRequests}
                  accessibilityRole="button"
                >
                  <Text style={styles.noticeLinkText}>View request updates</Text>
                  <PortalSymbol name="arrow" size={16} color={PortalColors.green} />
                </Pressable>
              </View>
            </View>
          </View>
        </View>
      </ScrollView>

      <Modal
        visible={showLogoutConfirm}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (!loggingOut) {
            setShowLogoutConfirm(false);
          }
        }}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Log Out?</Text>

            <Text style={styles.modalMessage}>
              Are you sure you want to log out of your eBarangay account?
            </Text>

            {logoutError !== "" && (
              <Text style={styles.logoutError}>{logoutError}</Text>
            )}

            <TouchableOpacity
              style={[
                styles.confirmLogoutButton,
                loggingOut && styles.disabledButton,
              ]}
              onPress={confirmLogout}
              disabled={loggingOut}
            >
              <Text style={styles.confirmLogoutText}>
                {loggingOut ? "Logging Out..." : "Yes, Log Out"}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.cancelLogoutButton}
              onPress={() => {
                setShowLogoutConfirm(false);
                setLogoutError("");
              }}
              disabled={loggingOut}
            >
              <Text style={styles.cancelLogoutText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </>
  );
}

type ServiceCardProps = {
  icon: PortalSymbolName;
  title: string;
  description: string;
  actionLabel: string;
  onPress: () => void;
  featured?: boolean;
  wide: boolean;
};

function ServiceCard({
  icon,
  title,
  description,
  actionLabel,
  onPress,
  featured = false,
  wide,
}: ServiceCardProps) {
  return (
    <Pressable
      style={[
        styles.serviceCard,
        wide && styles.serviceCardWide,
        featured && styles.featuredServiceCard,
      ]}
      onPress={onPress}
      accessibilityRole="button"
    >
      <View style={[styles.serviceIcon, featured && styles.featuredServiceIcon]}>
        <PortalSymbol
          name={icon}
          size={22}
          color={featured ? PortalColors.white : PortalColors.green}
        />
      </View>
      <Text style={[styles.serviceTitle, featured && styles.featuredServiceTitle]}>
        {title}
      </Text>
      <Text style={[styles.serviceDescription, featured && styles.featuredServiceDescription]}>
        {description}
      </Text>
      <View style={styles.serviceAction}>
        <Text style={[styles.serviceActionText, featured && styles.featuredServiceTitle]}>
          {actionLabel}
        </Text>
        <PortalSymbol
          name="arrow"
          size={16}
          color={featured ? PortalColors.white : PortalColors.green}
        />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: PortalColors.greenMist,
  },
  scrollContent: {
    paddingBottom: 48,
  },
  content: {
    width: "100%",
    maxWidth: PortalLayout.maxWidth,
    alignSelf: "center",
    paddingHorizontal: 20,
    paddingTop: 22,
  },
  contentWide: {
    paddingHorizontal: 30,
    paddingTop: 32,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: PortalColors.greenMist,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 15,
    color: PortalColors.green,
  },
  publicSiteButton: {
    paddingVertical: 10,
    paddingHorizontal: 15,
    borderRadius: 12,
    backgroundColor: PortalColors.greenSoft,
  },
  publicSiteButtonText: {
    color: PortalColors.forest,
    fontWeight: "700",
    fontSize: 13,
  },
  hero: {
    overflow: "hidden",
    backgroundColor: PortalColors.forest,
    borderRadius: 26,
    padding: 24,
    marginBottom: 28,
    gap: 18,
  },
  heroWide: {
    flexDirection: "row",
    alignItems: "center",
    padding: 38,
    gap: 28,
  },
  heroCopy: {
    flex: 1,
    alignItems: "flex-start",
  },
  eyebrow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 17,
  },
  eyebrowDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: PortalColors.gold,
  },
  eyebrowText: {
    color: "#C7D8CC",
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 1.5,
  },
  welcome: {
    color: PortalColors.white,
    fontSize: 31,
    fontWeight: "800",
    lineHeight: 39,
    marginBottom: 12,
  },
  welcomeWide: {
    fontSize: 40,
    lineHeight: 48,
  },
  heroDescription: {
    color: "#DDE8E0",
    fontSize: 15,
    lineHeight: 23,
    maxWidth: 480,
  },
  heroButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 18,
    paddingVertical: 13,
    borderRadius: 12,
    backgroundColor: PortalColors.green,
    marginTop: 22,
  },
  heroButtonText: {
    color: PortalColors.white,
    fontWeight: "700",
    fontSize: 14,
  },
  heroVisual: {
    minHeight: 210,
    justifyContent: "center",
    alignItems: "center",
    position: "relative",
  },
  visualHalo: {
    width: 220,
    height: 220,
    borderRadius: 120,
    backgroundColor: "rgba(255,255,255,0.07)",
    position: "absolute",
  },
  visualCard: {
    width: "100%",
    maxWidth: 365,
    backgroundColor: PortalColors.white,
    borderRadius: 18,
    padding: 18,
    shadowColor: "#00170D",
    shadowOpacity: 0.18,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 10 },
    elevation: 5,
  },
  visualCardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  visualMark: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: PortalColors.green,
    alignItems: "center",
    justifyContent: "center",
  },
  visualOverline: {
    color: PortalColors.muted,
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 1.1,
  },
  visualTitle: {
    color: PortalColors.ink,
    fontSize: 15,
    fontWeight: "700",
    marginTop: 4,
  },
  visualDivider: {
    height: 1,
    backgroundColor: PortalColors.border,
    marginVertical: 15,
  },
  visualListRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 8,
  },
  visualListText: {
    flex: 1,
    color: PortalColors.ink,
    fontSize: 12,
    fontWeight: "600",
  },
  floatingSeal: {
    position: "absolute",
    top: 2,
    right: 18,
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: PortalColors.white,
    borderWidth: 1,
    borderColor: PortalColors.gold,
    alignItems: "center",
    justifyContent: "center",
  },
  mainGrid: {
    gap: 22,
  },
  mainGridWide: {
    flexDirection: "row",
    alignItems: "flex-start",
  },
  mainColumn: {
    flex: 1.7,
  },
  sideColumn: {
    flex: 0.9,
    gap: 16,
  },
  sectionHeadingRow: {
    marginBottom: 15,
  },
  sectionEyebrow: {
    color: PortalColors.green,
    fontSize: 10,
    letterSpacing: 1.3,
    fontWeight: "800",
    marginBottom: 7,
  },
  sectionTitle: {
    color: PortalColors.ink,
    fontSize: 22,
    fontWeight: "800",
    letterSpacing: -0.35,
  },
  serviceGrid: {
    gap: 14,
  },
  serviceGridWide: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  serviceCard: {
    width: "100%",
    minHeight: 205,
    backgroundColor: PortalColors.white,
    borderWidth: 1,
    borderColor: PortalColors.border,
    borderRadius: 18,
    padding: 18,
    shadowColor: PortalColors.forest,
    shadowOpacity: 0.04,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 5 },
    elevation: 1,
  },
  serviceCardWide: {
    width: "48%",
    minWidth: 220,
    flexGrow: 1,
  },
  featuredServiceCard: {
    backgroundColor: PortalColors.green,
    borderColor: PortalColors.green,
  },
  serviceIcon: {
    width: 43,
    height: 43,
    borderRadius: 14,
    backgroundColor: PortalColors.greenSoft,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },
  featuredServiceIcon: {
    backgroundColor: "rgba(255,255,255,0.15)",
  },
  serviceTitle: {
    color: PortalColors.ink,
    fontSize: 16,
    fontWeight: "800",
  },
  featuredServiceTitle: {
    color: PortalColors.white,
  },
  serviceDescription: {
    color: PortalColors.muted,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 7,
    flex: 1,
  },
  featuredServiceDescription: {
    color: "#DFECE2",
  },
  serviceAction: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 16,
  },
  serviceActionText: {
    color: PortalColors.green,
    fontSize: 12,
    fontWeight: "800",
  },
  profileCard: {
    backgroundColor: PortalColors.white,
    borderWidth: 1,
    borderColor: PortalColors.border,
    borderRadius: 18,
    padding: 19,
  },
  sideCardHeading: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 16,
  },
  sideIcon: {
    width: 38,
    height: 38,
    borderRadius: 13,
    backgroundColor: PortalColors.greenSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  sideCardTitle: {
    color: PortalColors.ink,
    fontSize: 15,
    fontWeight: "800",
  },
  profileName: {
    color: PortalColors.ink,
    fontSize: 17,
    fontWeight: "800",
  },
  profileEmail: {
    color: PortalColors.muted,
    fontSize: 12,
    marginTop: 5,
  },
  profileBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    alignSelf: "flex-start",
    backgroundColor: PortalColors.greenSoft,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 18,
    marginTop: 15,
  },
  profileBadgeText: {
    color: PortalColors.green,
    fontSize: 11,
    fontWeight: "700",
  },
  logoutButton: {
    borderTopWidth: 1,
    borderTopColor: PortalColors.border,
    marginTop: 17,
    paddingTop: 14,
    alignItems: "flex-start",
  },
  logoutButtonText: {
    color: PortalColors.muted,
    fontSize: 13,
    fontWeight: "700",
  },
  noticeCard: {
    backgroundColor: "#EAF1EB",
    borderRadius: 18,
    padding: 19,
  },
  noticeIcon: {
    width: 38,
    height: 38,
    borderRadius: 13,
    backgroundColor: PortalColors.white,
    alignItems: "center",
    justifyContent: "center",
  },
  noticeText: {
    color: PortalColors.muted,
    fontSize: 12,
    lineHeight: 19,
  },
  noticeLink: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 15,
    paddingTop: 13,
    borderTopWidth: 1,
    borderTopColor: "#D4E1D6",
  },
  noticeLinkText: {
    color: PortalColors.green,
    fontSize: 12,
    fontWeight: "800",
  },
  modalOverlay: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(10, 24, 17, 0.58)",
    padding: 24,
  },
  modalCard: {
    width: "100%",
    maxWidth: 420,
    backgroundColor: PortalColors.white,
    borderRadius: 20,
    padding: 26,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: "800",
    color: PortalColors.forest,
    marginBottom: 12,
    textAlign: "center",
  },
  modalMessage: {
    fontSize: 15,
    color: PortalColors.muted,
    textAlign: "center",
    marginBottom: 20,
    lineHeight: 22,
  },
  logoutError: {
    color: PortalColors.danger,
    marginBottom: 12,
    textAlign: "center",
  },
  confirmLogoutButton: {
    backgroundColor: PortalColors.green,
    padding: 15,
    borderRadius: 12,
    alignItems: "center",
    marginBottom: 10,
  },
  confirmLogoutText: {
    color: PortalColors.white,
    fontSize: 15,
    fontWeight: "800",
  },
  cancelLogoutButton: {
    backgroundColor: PortalColors.greenSoft,
    padding: 14,
    borderRadius: 12,
    alignItems: "center",
  },
  cancelLogoutText: {
    color: PortalColors.forest,
    fontSize: 14,
    fontWeight: "700",
  },
  disabledButton: {
    opacity: 0.6,
  },
});
