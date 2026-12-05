import { router } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  Pressable,
  ScrollView,
  type ScrollViewInstance,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";

import { PortalHeader } from "../components/portal/portal-header";
import { PortalSymbol, type PortalSymbolName } from "../components/portal/portal-symbol";
import { PortalColors, PortalLayout } from "../constants/portal-theme";
import { publicServiceCatalog } from "../constants/service-catalog";
import { supabase } from "../lib/supabase";

type SectionName = "about" | "services" | "officials" | "news" | "contact";

const sections: { id: SectionName; label: string }[] = [
  { id: "about", label: "About" },
  { id: "services", label: "Services" },
  { id: "officials", label: "Officials" },
  { id: "news", label: "News" },
  { id: "contact", label: "Contact" },
];

export default function PublicHomeScreen() {
  const { width } = useWindowDimensions();
  const wide = width >= 1040;
  const scrollRef = useRef<ScrollViewInstance | null>(null);
  const sectionOffsets = useRef<Partial<Record<SectionName, number>>>({});
  const [hasSession, setHasSession] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    let isActive = true;
    supabase.auth.getSession().then(({ data }) => {
      if (isActive) setHasSession(Boolean(data.session));
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setHasSession(Boolean(session));
    });

    return () => {
      isActive = false;
      subscription.unsubscribe();
    };
  }, []);

  function visitSection(section: SectionName) {
    setMobileMenuOpen(false);
    scrollRef.current?.scrollTo({
      y: sectionOffsets.current[section] ?? 0,
      animated: true,
    });
  }

  function recordSection(section: SectionName, y: number) {
    sectionOffsets.current[section] = y;
  }

  function navLink(section: SectionName, label: string) {
    return (
      <Pressable
        key={section}
        onPress={() => visitSection(section)}
        style={styles.navLink}
        accessibilityRole="button"
      >
        <Text style={styles.navLinkText}>{label}</Text>
      </Pressable>
    );
  }

  function goToLogin() {
    setMobileMenuOpen(false);
    router.push("/login");
  }

  function goToSignup() {
    setMobileMenuOpen(false);
    router.push("/signup");
  }

  function goToDashboard() {
    setMobileMenuOpen(false);
    router.push("/dashboard");
  }

  function goToDocumentRequest(documentType: string) {
    setMobileMenuOpen(false);

    if (hasSession) {
      router.push({
        pathname: "/request-document",
        params: { document: documentType },
      });
      return;
    }

    router.push({
      pathname: "/login",
      params: { returnTo: "document-request", document: documentType },
    });
  }

  const desktopActions = hasSession ? (
    <Pressable
      style={styles.primaryNavButton}
      onPress={goToDashboard}
      accessibilityRole="button"
    >
      <Text style={styles.primaryNavButtonText}>Resident dashboard</Text>
    </Pressable>
  ) : (
    <>
      <Pressable
        style={styles.signInButton}
        onPress={goToLogin}
        accessibilityRole="button"
      >
        <Text style={styles.signInButtonText}>Log in</Text>
      </Pressable>
      <Pressable
        style={styles.primaryNavButton}
        onPress={goToSignup}
        accessibilityRole="button"
      >
        <Text style={styles.primaryNavButtonText}>Create account</Text>
      </Pressable>
    </>
  );

  const mobileMenu = (
    <View style={styles.mobileMenuContent}>
      <View style={styles.mobileNavLinks}>
        {sections.map(({ id, label }) => navLink(id, label))}
      </View>
      <View style={styles.mobileActions}>
        {hasSession ? (
          <Pressable
            style={styles.primaryNavButton}
            onPress={goToDashboard}
            accessibilityRole="button"
          >
            <Text style={styles.primaryNavButtonText}>Resident dashboard</Text>
          </Pressable>
        ) : (
          <>
            <Pressable
              style={styles.signInButton}
              onPress={goToLogin}
              accessibilityRole="button"
            >
              <Text style={styles.signInButtonText}>Resident login</Text>
            </Pressable>
            <Pressable
              style={styles.primaryNavButton}
              onPress={goToSignup}
              accessibilityRole="button"
            >
              <Text style={styles.primaryNavButtonText}>Register</Text>
            </Pressable>
          </>
        )}
      </View>
    </View>
  );

  return (
    <View style={styles.screen}>
      <PortalHeader
        wide={wide}
        actions={
          wide ? (
            desktopActions
          ) : (
            <Pressable
              style={styles.menuButton}
              onPress={() => setMobileMenuOpen((open) => !open)}
              accessibilityRole="button"
              accessibilityLabel={mobileMenuOpen ? "Close menu" : "Open menu"}
            >
              <PortalSymbol
                name={mobileMenuOpen ? "close" : "menu"}
                size={22}
                color={PortalColors.forest}
              />
            </Pressable>
          )
        }
        mobileMenu={!wide && mobileMenuOpen ? mobileMenu : undefined}
      >
        {sections.map(({ id, label }) => navLink(id, label))}
      </PortalHeader>

      <ScrollView
        ref={scrollRef}
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.heroWrap, wide && styles.heroWrapWide]}>
          <View style={[styles.hero, wide && styles.heroWide]}>
            <View style={styles.heroCopy}>
              <View style={styles.eyebrow}>
                <View style={styles.eyebrowDot} />
                <Text style={styles.eyebrowText}>
                  BARANGAY POBLACION · TALISAY CITY, CEBU
                </Text>
              </View>
              <Text style={[styles.heroTitle, wide && styles.heroTitleWide]}>
                Public service, <Text style={styles.heroTitleAccent}>closer to home.</Text>
              </Text>
              <Text style={styles.heroDescription}>
                A simpler way for residents to request barangay documents, send
                community concerns, and follow their submissions online.
              </Text>
              <View style={[styles.heroActions, width < 480 && styles.heroActionsStacked]}>
                <Pressable
                  style={styles.heroPrimaryButton}
                  onPress={goToSignup}
                  accessibilityRole="button"
                >
                  <Text style={styles.heroPrimaryText}>Create resident account</Text>
                  <PortalSymbol name="arrow" size={17} color={PortalColors.white} />
                </Pressable>
                <Pressable
                  style={styles.heroSecondaryButton}
                  onPress={() => visitSection("services")}
                  accessibilityRole="button"
                >
                  <Text style={styles.heroSecondaryText}>Explore services</Text>
                </Pressable>
              </View>
              <View style={styles.heroTrustRow}>
                <PortalSymbol name="shield" size={17} color={PortalColors.gold} />
                <Text style={styles.heroTrustText}>
                  Resident access for Barangay Poblacion
                </Text>
              </View>
            </View>

            <View style={styles.heroArtwork}>
              <View style={styles.artworkCircleLarge} />
              <View style={styles.artworkCircleSmall} />
              <View
                style={[
                  styles.artworkTopLabel,
                  !wide && styles.artworkTopLabelStacked,
                ]}
              >
                <View style={styles.artworkTopIcon}>
                  <PortalSymbol name="home" size={19} color={PortalColors.white} />
                </View>
                <View>
                  <Text style={styles.artworkOverline}>eBARANGAY</Text>
                  <Text style={styles.artworkLabel}>Poblacion services</Text>
                </View>
              </View>
              <View style={styles.artworkServiceCard}>
                <Text style={styles.artworkCardTitle}>Online, at your pace</Text>
                <ArtworkService icon="document" label="Document requests" />
                <ArtworkService icon="complaint" label="Community concerns" />
                <ArtworkService icon="status" label="Request status" />
              </View>
              <View style={styles.artworkBadge}>
                <PortalSymbol name="check" size={18} color={PortalColors.forest} />
              </View>
            </View>
          </View>
        </View>

        <View
          style={[styles.introBand, styles.sectionWidth, wide && styles.introBandWide]}
          onLayout={(event) => recordSection("about", event.nativeEvent.layout.y)}
        >
          <View style={styles.introText}>
            <Text style={styles.sectionEyebrow}>ABOUT THE BARANGAY</Text>
            <Text style={styles.sectionTitle}>
              A digital front door for Poblacion residents.
            </Text>
            <Text style={styles.bodyText}>
              Barangay Poblacion is in Talisay City, Cebu. eBarangay brings the
              resident services already available in this portal into one clear,
              convenient place.
            </Text>
          </View>
          <View style={styles.introNote}>
            <View style={styles.introIcon}>
              <PortalSymbol name="people" size={24} color={PortalColors.green} />
            </View>
            <Text style={styles.introNoteTitle}>Built around resident needs</Text>
            <Text style={styles.introNoteText}>
              Request documents, report concerns, and return to your account to
              review each submission.
            </Text>
          </View>
        </View>

        <View
          style={styles.servicesSection}
          onLayout={(event) => recordSection("services", event.nativeEvent.layout.y)}
        >
          <View style={[styles.sectionWidth, styles.servicesInner]}>
            <View style={styles.sectionIntro}>
              <Text style={styles.sectionEyebrow}>AVAILABLE SERVICES</Text>
              <Text style={styles.sectionTitle}>Services for everyday needs</Text>
              <Text style={styles.bodyText}>
                Start online, then follow your submission from your resident account.
              </Text>
            </View>
            <View
              style={[
                styles.serviceGrid,
                width >= 700 && styles.serviceGridTablet,
                wide && styles.serviceGridDesktop,
              ]}
            >
              {publicServiceCatalog.map((service) => (
                <PublicServiceCard
                  key={service.name}
                  icon={service.icon}
                  title={service.name}
                  description={service.description}
                  actionLabel={service.actionLabel}
                  available={service.available}
                  availabilityNote={service.availabilityNote}
                  tablet={width >= 700}
                  desktop={wide}
                  onPress={() => {
                    if (service.documentType) {
                      goToDocumentRequest(service.documentType);
                    }
                  }}
                />
              ))}
            </View>

            <View style={[styles.residentTools, wide && styles.residentToolsWide]}>
              <View style={styles.residentToolsCopy}>
                <Text style={styles.sectionEyebrow}>MORE ONLINE SERVICES</Text>
                <Text style={styles.residentToolsTitle}>
                  Other resident portal tools
                </Text>
                <Text style={styles.residentToolsDescription}>
                  Submit a community concern or check the status of your submissions.
                </Text>
              </View>
              <View style={styles.residentToolsActions}>
                <Pressable
                  style={styles.residentToolButton}
                  onPress={() =>
                    hasSession ? router.push("/submit-complaint") : goToLogin()
                  }
                  accessibilityRole="button"
                >
                  <PortalSymbol name="complaint" size={17} color={PortalColors.green} />
                  <Text style={styles.residentToolButtonText}>Submit a concern</Text>
                </Pressable>
                <Pressable
                  style={styles.residentToolButton}
                  onPress={hasSession ? goToDashboard : goToLogin}
                  accessibilityRole="button"
                >
                  <PortalSymbol name="status" size={17} color={PortalColors.green} />
                  <Text style={styles.residentToolButtonText}>Track submissions</Text>
                </Pressable>
              </View>
            </View>
          </View>
        </View>

        <View
          style={[
            styles.officialsSection,
            styles.sectionWidth,
            wide && styles.officialsSectionWide,
          ]}
          onLayout={(event) => recordSection("officials", event.nativeEvent.layout.y)}
        >
          <View style={styles.officialsArtwork}>
            <View style={styles.officialsIcon}>
              <PortalSymbol name="people" size={34} color={PortalColors.green} />
            </View>
            <View style={styles.officialsDecorationOne} />
            <View style={styles.officialsDecorationTwo} />
          </View>
          <View style={styles.officialsCopy}>
            <Text style={styles.sectionEyebrow}>BARANGAY LEADERSHIP</Text>
            <Text style={styles.sectionTitle}>Meet your barangay officials</Text>
            <Text style={styles.bodyText}>
              Official names and profiles will be added after they are verified
              by Barangay Poblacion. This portal does not publish unconfirmed
              profiles.
            </Text>
            <View style={styles.verifiedNote}>
              <PortalSymbol name="shield" size={18} color={PortalColors.green} />
              <Text style={styles.verifiedNoteText}>
                Official information is shared only after verification.
              </Text>
            </View>
          </View>
        </View>

        <View
          style={styles.newsSection}
          onLayout={(event) => recordSection("news", event.nativeEvent.layout.y)}
        >
          <View style={[styles.sectionWidth, styles.newsInner]}>
            <View style={styles.newsHeading}>
              <View style={styles.newsIcon}>
                <PortalSymbol name="news" size={23} color={PortalColors.green} />
              </View>
              <View style={styles.newsCopy}>
                <Text style={styles.sectionEyebrow}>NEWS & ANNOUNCEMENTS</Text>
                <Text style={styles.sectionTitle}>Updates from Poblacion</Text>
              </View>
            </View>
            <View style={styles.announcementCard}>
              <Text style={styles.announcementTitle}>
                Verified announcements will appear here.
              </Text>
              <Text style={styles.bodyText}>
                No official announcements have been added to this portal yet.
                Please check back for updates published by the barangay.
              </Text>
            </View>
          </View>
        </View>

        <View
          style={[styles.contactSection, styles.sectionWidth, wide && styles.contactSectionWide]}
          onLayout={(event) => recordSection("contact", event.nativeEvent.layout.y)}
        >
          <View style={styles.contactCopy}>
            <Text style={styles.sectionEyebrow}>CONTACT & LOCATION</Text>
            <Text style={styles.sectionTitle}>Connect with your barangay</Text>
            <Text style={styles.bodyText}>
              Visit information and verified contact channels will be published
              here when provided by Barangay Poblacion.
            </Text>
          </View>
          <View style={styles.locationCard}>
            <View style={styles.locationIcon}>
              <PortalSymbol name="location" size={23} color={PortalColors.white} />
            </View>
            <Text style={styles.locationLabel}>BARANGAY</Text>
            <Text style={styles.locationTitle}>Poblacion</Text>
            <Text style={styles.locationText}>Talisay City, Cebu</Text>
          </View>
        </View>

        <View style={styles.footer}>
          <View style={[styles.footerInner, styles.sectionWidth]}>
            <Text style={styles.footerBrand}>eBarangay</Text>
            <Text style={styles.footerText}>
              A resident services portal for Barangay Poblacion, Talisay City, Cebu.
            </Text>
            <Text style={styles.footerSmall}>© eBarangay · Barangay Poblacion</Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

function ArtworkService({
  icon,
  label,
}: {
  icon: "document" | "complaint" | "status";
  label: string;
}) {
  return (
    <View style={styles.artworkServiceRow}>
      <View style={styles.artworkServiceIcon}>
        <PortalSymbol name={icon} size={15} color={PortalColors.green} />
      </View>
      <Text style={styles.artworkServiceText}>{label}</Text>
      <PortalSymbol name="arrow" size={14} color={PortalColors.muted} />
    </View>
  );
}

function PublicServiceCard({
  icon,
  title,
  description,
  actionLabel,
  available,
  availabilityNote,
  tablet,
  desktop,
  onPress,
}: {
  icon: PortalSymbolName;
  title: string;
  description: string;
  actionLabel: string;
  available: boolean;
  availabilityNote?: string;
  tablet: boolean;
  desktop: boolean;
  onPress: () => void;
}) {
  return (
    <View
      style={[
        styles.publicServiceCard,
        tablet && styles.publicServiceCardTablet,
        desktop && styles.publicServiceCardDesktop,
      ]}
    >
      <View style={styles.publicServiceTop}>
        <View style={styles.publicServiceIcon}>
          <PortalSymbol name={icon} size={22} color={PortalColors.green} />
        </View>
        {!available ? (
          <View style={styles.serviceStatusBadge}>
            <Text style={styles.serviceStatusText}>Not online yet</Text>
          </View>
        ) : null}
      </View>
      <Text style={styles.publicServiceTitle}>{title}</Text>
      <Text style={styles.publicServiceDescription}>{description}</Text>
      <View style={styles.publicServiceFooter}>
        <Pressable
          style={[
            styles.publicServiceAction,
            !available && styles.publicServiceActionDisabled,
          ]}
          onPress={onPress}
          disabled={!available}
          accessibilityRole="button"
          accessibilityState={{ disabled: !available }}
          accessibilityLabel={
            available ? `${actionLabel}: ${title}` : `${title} is not available online yet`
          }
        >
          <Text
            style={[
              styles.publicServiceActionText,
              !available && styles.publicServiceActionTextDisabled,
            ]}
          >
            {actionLabel}
          </Text>
          <PortalSymbol
            name="arrow"
            size={16}
            color={available ? PortalColors.white : PortalColors.muted}
          />
        </Pressable>
        {availabilityNote ? (
          <Text style={styles.serviceAvailabilityNote}>{availabilityNote}</Text>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: PortalColors.white,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 0,
  },
  navLink: {
    paddingVertical: 8,
    paddingHorizontal: 2,
  },
  navLinkText: {
    color: PortalColors.forest,
    fontSize: 13,
    fontWeight: "700",
  },
  signInButton: {
    paddingVertical: 11,
    paddingHorizontal: 13,
    borderRadius: 12,
  },
  signInButtonText: {
    color: PortalColors.forest,
    fontSize: 13,
    fontWeight: "700",
  },
  primaryNavButton: {
    backgroundColor: PortalColors.green,
    paddingVertical: 12,
    paddingHorizontal: 15,
    borderRadius: 12,
  },
  primaryNavButtonText: {
    color: PortalColors.white,
    fontSize: 13,
    fontWeight: "800",
  },
  menuButton: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: PortalColors.greenSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  mobileMenuContent: {
    gap: 15,
  },
  mobileNavLinks: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 4,
  },
  mobileActions: {
    flexDirection: "row",
    gap: 10,
    paddingTop: 3,
  },
  heroWrap: {
    backgroundColor: PortalColors.greenMist,
    padding: 16,
  },
  heroWrapWide: {
    paddingVertical: 35,
    paddingHorizontal: 30,
  },
  hero: {
    width: "100%",
    maxWidth: PortalLayout.maxWidth,
    minHeight: 450,
    alignSelf: "center",
    backgroundColor: PortalColors.forest,
    borderRadius: 28,
    padding: 24,
    overflow: "hidden",
    gap: 26,
  },
  heroWide: {
    flexDirection: "row",
    alignItems: "center",
    padding: 56,
    minHeight: 480,
  },
  heroCopy: {
    flex: 1,
    alignItems: "flex-start",
    zIndex: 1,
  },
  eyebrow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    marginBottom: 21,
  },
  eyebrowDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: PortalColors.gold,
  },
  eyebrowText: {
    color: "#D7E4DA",
    fontSize: 10,
    letterSpacing: 1.4,
    fontWeight: "800",
  },
  heroTitle: {
    color: PortalColors.white,
    fontSize: 42,
    lineHeight: 49,
    fontWeight: "800",
    letterSpacing: -1.3,
    maxWidth: 600,
  },
  heroTitleWide: {
    fontSize: 56,
    lineHeight: 63,
  },
  heroTitleAccent: {
    color: "#C9DCCF",
  },
  heroDescription: {
    color: "#E0E9E2",
    fontSize: 16,
    lineHeight: 25,
    marginTop: 18,
    maxWidth: 540,
  },
  heroActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginTop: 26,
  },
  heroActionsStacked: {
    width: "100%",
    alignItems: "stretch",
    flexDirection: "column",
  },
  heroPrimaryButton: {
    minHeight: 49,
    backgroundColor: PortalColors.green,
    paddingHorizontal: 17,
    borderRadius: 13,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 11,
  },
  heroPrimaryText: {
    color: PortalColors.white,
    fontSize: 13,
    fontWeight: "800",
  },
  heroSecondaryButton: {
    minHeight: 49,
    paddingHorizontal: 16,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.28)",
    alignItems: "center",
    justifyContent: "center",
  },
  heroSecondaryText: {
    color: PortalColors.white,
    fontSize: 13,
    fontWeight: "700",
  },
  heroTrustRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 25,
  },
  heroTrustText: {
    color: "#CCDBD0",
    fontSize: 12,
    fontWeight: "600",
  },
  heroArtwork: {
    flex: 0.85,
    minHeight: 300,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  artworkCircleLarge: {
    width: 285,
    height: 285,
    borderRadius: 145,
    borderWidth: 1,
    borderColor: "rgba(212,180,106,0.55)",
    position: "absolute",
  },
  artworkCircleSmall: {
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: "rgba(255,255,255,0.05)",
    position: "absolute",
  },
  artworkTopLabel: {
    position: "absolute",
    top: 8,
    left: 0,
    zIndex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "rgba(255,255,255,0.11)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.14)",
    padding: 10,
    borderRadius: 14,
  },
  artworkTopLabelStacked: {
    position: "relative",
    top: 0,
    left: 0,
    alignSelf: "flex-start",
    marginBottom: 16,
  },
  artworkTopIcon: {
    width: 35,
    height: 35,
    borderRadius: 12,
    backgroundColor: PortalColors.green,
    alignItems: "center",
    justifyContent: "center",
  },
  artworkOverline: {
    color: "#CFDDD2",
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 1,
  },
  artworkLabel: {
    color: PortalColors.white,
    fontSize: 12,
    fontWeight: "700",
    marginTop: 3,
  },
  artworkServiceCard: {
    width: "100%",
    maxWidth: 340,
    backgroundColor: PortalColors.white,
    borderRadius: 20,
    padding: 20,
    shadowColor: "#00170D",
    shadowOpacity: 0.24,
    shadowRadius: 26,
    shadowOffset: { width: 0, height: 12 },
    elevation: 7,
  },
  artworkCardTitle: {
    color: PortalColors.ink,
    fontSize: 16,
    fontWeight: "800",
    marginBottom: 9,
  },
  artworkServiceRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 9,
    borderTopWidth: 1,
    borderTopColor: PortalColors.border,
  },
  artworkServiceIcon: {
    width: 28,
    height: 28,
    borderRadius: 9,
    backgroundColor: PortalColors.greenSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  artworkServiceText: {
    color: PortalColors.ink,
    flex: 1,
    fontSize: 12,
    fontWeight: "600",
  },
  artworkBadge: {
    position: "absolute",
    right: 4,
    bottom: 11,
    width: 43,
    height: 43,
    borderRadius: 22,
    backgroundColor: PortalColors.gold,
    borderWidth: 4,
    borderColor: PortalColors.forest,
    alignItems: "center",
    justifyContent: "center",
  },
  sectionWidth: {
    width: "100%",
    maxWidth: PortalLayout.maxWidth,
    alignSelf: "center",
    paddingHorizontal: 20,
  },
  introBand: {
    flexDirection: "column",
    gap: 24,
    paddingVertical: 60,
  },
  introBandWide: {
    flexDirection: "row",
    alignItems: "center",
    gap: 70,
  },
  introText: {
    flex: 1,
  },
  sectionEyebrow: {
    color: PortalColors.green,
    fontSize: 10,
    letterSpacing: 1.5,
    fontWeight: "800",
    marginBottom: 10,
  },
  sectionTitle: {
    color: PortalColors.ink,
    fontSize: 29,
    lineHeight: 36,
    fontWeight: "800",
    letterSpacing: -0.6,
  },
  bodyText: {
    color: PortalColors.muted,
    fontSize: 14,
    lineHeight: 23,
    marginTop: 13,
  },
  introNote: {
    flex: 1,
    minWidth: 260,
    backgroundColor: PortalColors.greenMist,
    borderWidth: 1,
    borderColor: PortalColors.border,
    borderRadius: 18,
    padding: 22,
  },
  introIcon: {
    width: 45,
    height: 45,
    borderRadius: 15,
    backgroundColor: PortalColors.white,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 15,
  },
  introNoteTitle: {
    color: PortalColors.ink,
    fontSize: 16,
    fontWeight: "800",
  },
  introNoteText: {
    color: PortalColors.muted,
    fontSize: 13,
    lineHeight: 20,
    marginTop: 8,
  },
  servicesSection: {
    backgroundColor: PortalColors.greenMist,
    paddingVertical: 58,
  },
  servicesInner: {},
  sectionIntro: {
    marginBottom: 24,
    maxWidth: 610,
  },
  serviceGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 15,
    alignItems: "stretch",
  },
  serviceGridTablet: {
    alignItems: "stretch",
  },
  serviceGridDesktop: {
    justifyContent: "flex-start",
  },
  publicServiceCard: {
    width: "100%",
    minHeight: 246,
    backgroundColor: PortalColors.white,
    padding: 20,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: PortalColors.border,
    shadowColor: PortalColors.forest,
    shadowOpacity: 0.05,
    shadowRadius: 15,
    shadowOffset: { width: 0, height: 6 },
    elevation: 2,
  },
  publicServiceCardTablet: {
    width: "48%",
    minWidth: 250,
    flexGrow: 1,
  },
  publicServiceCardDesktop: {
    width: "31%",
    minWidth: 270,
    flexGrow: 1,
  },
  publicServiceTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
    gap: 10,
  },
  publicServiceIcon: {
    width: 46,
    height: 46,
    borderRadius: 15,
    backgroundColor: PortalColors.greenSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  serviceStatusBadge: {
    backgroundColor: PortalColors.greenMist,
    borderRadius: 9,
    paddingHorizontal: 9,
    paddingVertical: 6,
  },
  serviceStatusText: {
    color: PortalColors.muted,
    fontSize: 10,
    fontWeight: "700",
  },
  publicServiceTitle: {
    color: PortalColors.ink,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: "800",
  },
  publicServiceDescription: {
    flex: 1,
    color: PortalColors.muted,
    fontSize: 13,
    lineHeight: 20,
    marginTop: 8,
  },
  publicServiceFooter: {
    marginTop: 18,
  },
  publicServiceAction: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    minHeight: 43,
    paddingHorizontal: 13,
    borderRadius: 11,
    backgroundColor: PortalColors.green,
  },
  publicServiceActionDisabled: {
    backgroundColor: PortalColors.greenSoft,
  },
  publicServiceActionText: {
    color: PortalColors.white,
    fontSize: 12,
    fontWeight: "800",
  },
  publicServiceActionTextDisabled: {
    color: PortalColors.muted,
  },
  serviceAvailabilityNote: {
    color: PortalColors.muted,
    fontSize: 10,
    lineHeight: 15,
    marginTop: 7,
  },
  residentTools: {
    flexDirection: "column",
    gap: 18,
    backgroundColor: PortalColors.white,
    borderWidth: 1,
    borderColor: PortalColors.border,
    borderRadius: 18,
    padding: 20,
    marginTop: 18,
  },
  residentToolsWide: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  residentToolsCopy: {
    flex: 1,
  },
  residentToolsTitle: {
    color: PortalColors.ink,
    fontSize: 18,
    fontWeight: "800",
  },
  residentToolsDescription: {
    color: PortalColors.muted,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 5,
  },
  residentToolsActions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 9,
  },
  residentToolButton: {
    minHeight: 43,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderWidth: 1,
    borderColor: PortalColors.border,
    backgroundColor: PortalColors.greenMist,
    paddingHorizontal: 12,
    borderRadius: 11,
  },
  residentToolButtonText: {
    color: PortalColors.forest,
    fontSize: 11,
    fontWeight: "800",
  },
  officialsSection: {
    flexDirection: "column",
    alignItems: "center",
    gap: 28,
    paddingVertical: 64,
  },
  officialsSectionWide: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 70,
  },
  officialsArtwork: {
    width: 230,
    height: 220,
    borderRadius: 28,
    backgroundColor: PortalColors.greenSoft,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  officialsIcon: {
    width: 84,
    height: 84,
    borderRadius: 28,
    backgroundColor: PortalColors.white,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 1,
  },
  officialsDecorationOne: {
    position: "absolute",
    width: 128,
    height: 128,
    borderRadius: 64,
    borderWidth: 1,
    borderColor: "#C6D9CB",
  },
  officialsDecorationTwo: {
    position: "absolute",
    width: 170,
    height: 170,
    borderRadius: 85,
    borderWidth: 1,
    borderColor: "#D4E2D7",
  },
  officialsCopy: {
    flex: 1,
    width: "100%",
  },
  verifiedNote: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: PortalColors.greenSoft,
    borderRadius: 12,
    padding: 13,
    marginTop: 18,
  },
  verifiedNoteText: {
    color: PortalColors.forest,
    fontSize: 12,
    fontWeight: "700",
    flex: 1,
  },
  newsSection: {
    backgroundColor: PortalColors.greenMist,
    paddingVertical: 56,
  },
  newsInner: {
    gap: 22,
  },
  newsHeading: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  newsIcon: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: PortalColors.white,
    alignItems: "center",
    justifyContent: "center",
  },
  newsCopy: {
    flex: 1,
  },
  announcementCard: {
    backgroundColor: PortalColors.white,
    borderWidth: 1,
    borderColor: PortalColors.border,
    borderRadius: 18,
    padding: 22,
  },
  announcementTitle: {
    color: PortalColors.ink,
    fontSize: 16,
    fontWeight: "800",
  },
  contactSection: {
    flexDirection: "column",
    gap: 30,
    paddingVertical: 62,
  },
  contactSectionWide: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  contactCopy: {
    flex: 1,
  },
  locationCard: {
    width: "100%",
    maxWidth: 370,
    backgroundColor: PortalColors.forest,
    borderRadius: 20,
    padding: 22,
  },
  locationIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: PortalColors.green,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 19,
  },
  locationLabel: {
    color: "#C9D8CD",
    fontSize: 10,
    letterSpacing: 1.4,
    fontWeight: "800",
  },
  locationTitle: {
    color: PortalColors.white,
    fontSize: 24,
    fontWeight: "800",
    marginTop: 5,
  },
  locationText: {
    color: "#E0E9E2",
    fontSize: 14,
    marginTop: 4,
  },
  footer: {
    backgroundColor: PortalColors.greenDark,
    paddingVertical: 30,
  },
  footerInner: {
    gap: 6,
  },
  footerBrand: {
    color: PortalColors.white,
    fontSize: 17,
    fontWeight: "800",
  },
  footerText: {
    color: "#CEDBD1",
    fontSize: 12,
    lineHeight: 18,
  },
  footerSmall: {
    color: "#AFC2B5",
    fontSize: 11,
    marginTop: 10,
  },
});
