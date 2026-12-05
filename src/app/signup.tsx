import { Picker } from "@react-native-picker/picker";
import { router } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from "react-native";
import { PortalHeader } from "../components/portal/portal-header";
import { PortalSymbol } from "../components/portal/portal-symbol";
import { PortalColors, PortalLayout } from "../constants/portal-theme";
import { supabase } from "../lib/supabase";

const sections = [
  "Personal Information",
  "Address",
  "Identification",
  "Account Details",
];

const purokOptions = [
  { label: "Purok 1 (Takway)", value: "Purok 1 (Takway)" },
  { label: "Purok 2 (Kamansi 1)", value: "Purok 2 (Kamansi 1)" },
  { label: "Purok 2 (Kamansi 2)", value: "Purok 2 (Kamansi 2)" },
  { label: "Purok 3 (Agbati)", value: "Purok 3 (Agbati)" },
  { label: "Purok Repolyo", value: "Purok Repolyo" },
  { label: "Purok Carrots", value: "Purok Carrots" },
  { label: "Purok Okra", value: "Purok Okra" },
  { label: "Purok Tauge", value: "Purok Tauge" },
  { label: "Purok Talong", value: "Purok Talong" },
  { label: "Purok Sayote", value: "Purok Sayote" },
];

const validIdOptions = [
  { label: "Philippine National ID", value: "Philippine National ID" },
  { label: "Passport", value: "Passport" },
  { label: "Driver's License", value: "Driver's License" },
  { label: "UMID", value: "UMID" },
  { label: "SSS ID", value: "SSS ID" },
  { label: "GSIS ID", value: "GSIS ID" },
  { label: "PhilHealth ID", value: "PhilHealth ID" },
  { label: "Voter's ID", value: "Voter's ID" },
  { label: "Postal ID", value: "Postal ID" },
  { label: "PRC ID", value: "PRC ID" },
  { label: "Senior Citizen ID", value: "Senior Citizen ID" },
  { label: "PWD ID", value: "PWD ID" },
  { label: "Other Government-Issued ID", value: "Other Government-Issued ID" },
];

export default function SignupScreen() {
  const { width } = useWindowDimensions();
  const wide = width >= 980;
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState<"success" | "error">(
    "success",
  );

  const [form, setForm] = useState({
    full_name: "",
    date_of_birth: "",
    gender: "",
    civil_status: "",
    barangay: "Poblacion",
    municipality: "Talisay City",
    purok_zone: "",
    years_in_barangay: "",
    street_address: "",
    valid_id_type: "",
    id_serial_number: "",
    cedula_number: "",
    voter_status: "",
    mobile_number: "",
    emergency_contact_person: "",
    emergency_contact_number: "",
    username: "",
    email: "",
    password: "",
  });

  function updateField(fieldName: keyof typeof form, value: string) {
    setForm((previous) => ({
      ...previous,
      [fieldName]: value,
    }));
  }

  function field(
    key: keyof typeof form,
    label: string,
    placeholder: string,
    options: {
      secure?: boolean;
      keyboard?: "default" | "email-address" | "phone-pad" | "numeric";
      optional?: boolean;
    } = {},
  ) {
    return (
      <View key={key} style={[styles.field, wide && styles.fieldWide]}>
        <Text style={styles.label}>
          {label}
          {options.optional ? " (Optional)" : ""}
        </Text>

        <TextInput
          style={[styles.input, options.secure && styles.passwordInput]}
          value={form[key]}
          onChangeText={(value) => updateField(key, value)}
          placeholder={placeholder}
          secureTextEntry={options.secure && !showPassword}
          keyboardType={options.keyboard ?? "default"}
          autoCapitalize={
            options.keyboard === "email-address" || options.secure
              ? "none"
              : "words"
          }
          editable={!loading}
        />
        {options.secure ? (
          <Pressable
            style={styles.passwordVisibility}
            onPress={() => setShowPassword((visible) => !visible)}
            accessibilityRole="button"
            accessibilityLabel={showPassword ? "Hide password" : "Show password"}
          >
            <PortalSymbol
              name={showPassword ? "eyeOff" : "eye"}
              size={19}
              color={PortalColors.muted}
            />
          </Pressable>
        ) : null}
      </View>
    );
  }

  function dropdown(
    key: "purok_zone" | "valid_id_type",
    label: string,
    placeholder: string,
    options: { label: string; value: string }[],
  ) {
    return (
      <View style={[styles.field, wide && styles.fieldWide]} key={key}>
        <Text style={styles.label}>{label}</Text>

        <View style={styles.pickerContainer}>
          <Picker
            selectedValue={form[key]}
            onValueChange={(value) => updateField(key, value)}
            enabled={!loading}
            style={styles.picker}
          >
            <Picker.Item label={placeholder} value="" />
            {options.map((option) => (
              <Picker.Item
                key={option.value}
                label={option.label}
                value={option.value}
              />
            ))}
          </Picker>
        </View>
      </View>
    );
  }

  function validateStep() {
    let required: (keyof typeof form)[] = [];

    if (step === 0) {
      required = ["full_name", "gender", "civil_status"];
    } else if (step === 1) {
      required = ["purok_zone", "street_address", "years_in_barangay"];
    } else if (step === 2) {
      required = ["valid_id_type", "id_serial_number"];
    } else {
      required = ["mobile_number", "username", "email", "password"];
    }

    if (required.some((key) => !form[key].trim())) {
      setMessageType("error");
      setMessage("Please complete all required fields before continuing.");
      return false;
    }

    if (step === 0 && form.date_of_birth.trim()) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(form.date_of_birth)) {
        setMessageType("error");
        setMessage("Enter date of birth in YYYY-MM-DD format.");
        return false;
      }

      const [year, month, day] = form.date_of_birth.split("-").map(Number);

      const date = new Date(Date.UTC(year, month - 1, day));

      if (
        Number.isNaN(date.getTime()) ||
        date.getUTCFullYear() !== year ||
        date.getUTCMonth() !== month - 1 ||
        date.getUTCDate() !== day
      ) {
        setMessageType("error");
        setMessage("Please enter a valid date of birth.");
        return false;
      }

      if (date.getTime() > Date.now()) {
        setMessageType("error");
        setMessage("Date of birth cannot be in the future.");
        return false;
      }
    }

    if (step === 1 && !/^\d+$/.test(form.years_in_barangay.trim())) {
      setMessageType("error");
      setMessage("Years in Barangay must be a whole number.");
      return false;
    }

    if (step === 3) {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
        setMessageType("error");
        setMessage("Please enter a valid email address.");
        return false;
      }

      if (form.password.length < 6) {
        setMessageType("error");
        setMessage("Your password must contain at least 6 characters.");
        return false;
      }
    }

    setMessage("");
    return true;
  }

  function nextStep() {
    if (!validateStep()) return;

    setMessage("");
    setStep((previous) => Math.min(previous + 1, 3));
  }

  async function handleSignup() {
    if (!validateStep()) return;

    setLoading(true);
    setMessage("");

    try {
      const { data, error } = await supabase.auth.signUp({
        email: form.email.trim(),
        password: form.password,
        options: {
          data: {
            full_name: form.full_name.trim(),
            date_of_birth: form.date_of_birth || null,
            gender: form.gender.trim(),
            civil_status: form.civil_status.trim(),
            barangay: form.barangay.trim(),
            municipality: form.municipality.trim(),
            purok_zone: form.purok_zone.trim(),
            years_in_barangay: form.years_in_barangay.trim(),
            street_address: form.street_address.trim(),
            valid_id_type: form.valid_id_type.trim(),
            id_serial_number: form.id_serial_number.trim(),
            cedula_number: form.cedula_number.trim() || null,
            voter_status: form.voter_status.trim() || null,
            mobile_number: form.mobile_number.trim(),
            emergency_contact_person:
              form.emergency_contact_person.trim() || null,
            emergency_contact_number:
              form.emergency_contact_number.trim() || null,
            username: form.username.trim(),
          },
        },
      });

      if (error) {
        setMessageType("error");
        setMessage(error.message);
        return;
      }

      if (!data.session) {
        setMessageType("success");
        setMessage(
          "Registration submitted! Check your email to confirm your account before signing in.",
        );
        return;
      }

      setMessageType("success");
      setMessage("Account created! Opening your dashboard...");
      router.replace("/dashboard");
    } catch (error) {
      setMessageType("error");
      setMessage(
        error instanceof Error
          ? error.message
          : "Unable to register. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={styles.screen}>
      <PortalHeader
        wide={wide}
        actions={
          <Pressable
            style={styles.headerButton}
            onPress={() => router.push("/login")}
            accessibilityRole="button"
          >
            <Text style={styles.headerButtonText}>Resident login</Text>
          </Pressable>
        }
      />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={[styles.page, wide && styles.pageWide]}>
          <View style={[styles.introPanel, wide && styles.introPanelWide]}>
            <Text style={styles.introEyebrow}>JOIN EBARANGAY</Text>
            <Text style={styles.introTitle}>Create your resident account.</Text>
            <Text style={styles.introDescription}>
              Complete the four sections to access online services for Barangay
              Poblacion, Talisay City, Cebu.
            </Text>
            <View style={styles.introDivider} />
            <View style={styles.introDetail}>
              <PortalSymbol name="location" size={18} color={PortalColors.gold} />
              <Text style={styles.introDetailText}>Barangay Poblacion · Talisay City, Cebu</Text>
            </View>
            <View style={styles.introDetail}>
              <PortalSymbol name="shield" size={18} color={PortalColors.gold} />
              <Text style={styles.introDetailText}>
                Use your legal name and an email you can access.
              </Text>
            </View>
          </View>

          <View style={styles.formCard}>
            <View style={styles.formHeadingRow}>
              <View style={styles.formHeadingCopy}>
                <Text style={styles.formEyebrow}>RESIDENT REGISTRATION</Text>
                <Text style={styles.title}>Create your account</Text>
              </View>
              <View style={styles.stepBadge}>
                <Text style={styles.stepBadgeText}>{String(step + 1).padStart(2, "0")}</Text>
                <Text style={styles.stepBadgeTotal}>/ 04</Text>
              </View>
            </View>

            <Text style={styles.formNote}>
              Your information is used to create your resident account. Review
              each section before submitting.
            </Text>

            <View style={styles.progressRow}>
              {sections.map((section, index) => (
                <View
                  key={section}
                  style={[
                    styles.progressSegment,
                    index <= step && styles.progressActive,
                  ]}
                />
              ))}
            </View>

            <Text style={styles.stepText}>SECTION {step + 1} OF 4</Text>
            <Text style={styles.sectionTitle}>{sections[step]}</Text>

            <View style={styles.fieldGrid}>
      {step === 0 && (
        <>
          {field("full_name", "Full Legal Name", "Enter your full name")}
          {field("date_of_birth", "Date of Birth", "YYYY-MM-DD (optional)", {
            optional: true,
          })}
          {field("gender", "Gender", "Enter your gender")}
          {field("civil_status", "Civil Status", "Enter your civil status")}
        </>
      )}

      {step === 1 && (
        <>
          {field("barangay", "Barangay", "Poblacion")}
          {field("municipality", "Municipality / City", "Talisay City")}

          {dropdown(
            "purok_zone",
            "Purok / Zone",
            "Select your Purok / Zone",
            purokOptions,
          )}

          {field(
            "years_in_barangay",
            "Years in Barangay",
            "Enter number of years",
            { keyboard: "numeric" },
          )}

          {field("street_address", "Street Address", "House number and street")}
        </>
      )}

      {step === 2 && (
        <>
          {dropdown(
            "valid_id_type",
            "Valid ID Type",
            "Select your valid ID",
            validIdOptions,
          )}

          {field(
            "id_serial_number",
            "ID Serial Number",
            "Enter ID serial number",
          )}

          {field("cedula_number", "Cedula Number", "Enter cedula number", {
            optional: true,
          })}

          {field("voter_status", "Voter Status", "Enter voter status", {
            optional: true,
          })}
        </>
      )}

      {step === 3 && (
        <>
          {field("mobile_number", "Mobile Number", "Enter mobile number", {
            keyboard: "phone-pad",
          })}

          {field(
            "emergency_contact_person",
            "Emergency Contact Person",
            "Enter contact person's name",
            { optional: true },
          )}

          {field(
            "emergency_contact_number",
            "Emergency Contact Number",
            "Enter contact number",
            { keyboard: "phone-pad", optional: true },
          )}

          {field("username", "Username", "Choose a username")}

          {field("email", "Email Address", "Enter your email", {
            keyboard: "email-address",
          })}

          {field("password", "Password", "At least 6 characters", {
            secure: true,
            keyboard: "default",
          })}
        </>
      )}
            </View>

      {message ? (
        <Text
          accessibilityRole="alert"
          style={[
            styles.message,
            messageType === "success"
              ? styles.successMessage
              : styles.errorMessage,
          ]}
        >
          {message}
        </Text>
      ) : null}

      <View style={styles.buttons}>
        {step > 0 && (
          <Pressable
            style={styles.backButton}
            onPress={() => {
              setMessage("");
              setStep((previous) => previous - 1);
            }}
            disabled={loading}
          >
            <Text style={styles.backButtonText}>Back</Text>
          </Pressable>
        )}

        {step < 3 ? (
          <Pressable
            style={styles.button}
            onPress={nextStep}
            disabled={loading}
          >
            <Text style={styles.buttonText}>Continue</Text>
          </Pressable>
        ) : (
          <Pressable
            style={[styles.button, loading && styles.disabledButton]}
            onPress={handleSignup}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.buttonText}>Create Account</Text>
            )}
          </Pressable>
        )}
      </View>

      <Pressable
        style={styles.linkButton}
        onPress={() => router.replace("/login")}
        disabled={loading}
      >
        <Text style={styles.linkText}>Already have an account? Sign In</Text>
      </Pressable>
          </View>
        </View>
      </ScrollView>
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
  scrollContent: {
    flexGrow: 1,
    padding: 16,
    paddingBottom: 36,
  },
  page: {
    width: "100%",
    maxWidth: PortalLayout.maxWidth,
    alignSelf: "center",
    gap: 16,
  },
  pageWide: {
    flexDirection: "row",
    alignItems: "stretch",
    gap: 24,
  },
  introPanel: {
    backgroundColor: PortalColors.forest,
    borderRadius: 22,
    padding: 22,
    overflow: "hidden",
    minHeight: 210,
  },
  introPanelWide: {
    flex: 0.85,
    minHeight: 640,
    padding: 30,
    justifyContent: "center",
  },
  introEyebrow: {
    color: PortalColors.gold,
    fontSize: 10,
    letterSpacing: 1.4,
    fontWeight: "800",
    marginBottom: 12,
  },
  introTitle: {
    color: PortalColors.white,
    fontSize: 24,
    lineHeight: 31,
    fontWeight: "800",
    maxWidth: 360,
  },
  introDescription: {
    color: "#D8E4DB",
    fontSize: 13,
    lineHeight: 20,
    marginTop: 9,
  },
  introDivider: {
    height: 1,
    backgroundColor: "rgba(255,255,255,0.2)",
    marginVertical: 17,
  },
  introDetail: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    marginTop: 9,
  },
  introDetailText: {
    color: "#E4ECE6",
    fontSize: 12,
    lineHeight: 18,
    flex: 1,
  },
  formCard: {
    flex: 1.6,
    backgroundColor: PortalColors.white,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: PortalColors.border,
    padding: 21,
    shadowColor: PortalColors.forest,
    shadowOpacity: 0.05,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 2,
  },
  formHeadingRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  formHeadingCopy: {
    flex: 1,
  },
  formEyebrow: {
    color: PortalColors.green,
    fontSize: 10,
    letterSpacing: 1.3,
    fontWeight: "800",
    marginBottom: 6,
  },
  title: {
    color: PortalColors.ink,
    fontSize: 25,
    lineHeight: 31,
    fontWeight: "800",
  },
  stepBadge: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 3,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: PortalColors.greenSoft,
  },
  stepBadgeText: {
    color: PortalColors.green,
    fontSize: 16,
    fontWeight: "800",
  },
  stepBadgeTotal: {
    color: PortalColors.muted,
    fontSize: 10,
    fontWeight: "700",
  },
  formNote: {
    color: PortalColors.muted,
    fontSize: 12,
    lineHeight: 19,
    marginTop: 9,
  },
  progressRow: {
    flexDirection: "row",
    gap: 6,
    marginTop: 19,
  },
  progressSegment: {
    flex: 1,
    height: 5,
    borderRadius: 5,
    backgroundColor: "#DFE8E1",
  },
  progressActive: {
    backgroundColor: PortalColors.green,
  },
  stepText: {
    color: PortalColors.muted,
    marginTop: 17,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1,
  },
  sectionTitle: {
    fontSize: 19,
    fontWeight: "800",
    color: PortalColors.ink,
    marginTop: 5,
    marginBottom: 15,
  },
  fieldGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  field: {
    width: "100%",
    marginBottom: 3,
    position: "relative",
  },
  fieldWide: {
    width: "48%",
    minWidth: 220,
    flexGrow: 1,
  },
  label: {
    fontSize: 12,
    fontWeight: "700",
    color: PortalColors.ink,
    marginBottom: 7,
  },
  input: {
    width: "100%",
    minHeight: 48,
    backgroundColor: "#FBFCFB",
    borderWidth: 1,
    borderColor: PortalColors.border,
    borderRadius: 11,
    paddingHorizontal: 13,
    paddingVertical: 11,
    fontSize: 14,
    color: PortalColors.ink,
  },
  passwordInput: {
    paddingRight: 50,
  },
  passwordVisibility: {
    position: "absolute",
    right: 3,
    top: 24,
    width: 44,
    height: 46,
    alignItems: "center",
    justifyContent: "center",
  },
  pickerContainer: {
    backgroundColor: "#FBFCFB",
    borderWidth: 1,
    borderColor: PortalColors.border,
    borderRadius: 11,
    overflow: "hidden",
    justifyContent: "center",
    minHeight: 48,
  },
  picker: {
    width: "100%",
    color: PortalColors.ink,
  },
  message: {
    padding: 12,
    borderRadius: 10,
    marginTop: 14,
    fontSize: 13,
    lineHeight: 19,
  },
  successMessage: {
    backgroundColor: PortalColors.greenSoft,
    color: PortalColors.green,
  },
  errorMessage: {
    backgroundColor: PortalColors.dangerSoft,
    color: PortalColors.danger,
  },
  buttons: {
    flexDirection: "row",
    gap: 11,
    marginTop: 20,
  },
  button: {
    flex: 1,
    minHeight: 48,
    backgroundColor: PortalColors.green,
    paddingHorizontal: 14,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  backButton: {
    flex: 1,
    minHeight: 48,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: PortalColors.green,
    alignItems: "center",
    justifyContent: "center",
  },
  backButtonText: {
    color: PortalColors.green,
    fontWeight: "800",
    fontSize: 13,
  },
  disabledButton: {
    opacity: 0.65,
  },
  buttonText: {
    color: PortalColors.white,
    fontSize: 13,
    fontWeight: "800",
  },
  linkButton: {
    padding: 13,
    alignItems: "center",
    marginTop: 5,
  },
  linkText: {
    color: PortalColors.green,
    fontWeight: "700",
    textAlign: "center",
    fontSize: 12,
  },
  headerButton: {
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 11,
    backgroundColor: PortalColors.greenSoft,
  },
  headerButtonText: {
    color: PortalColors.forest,
    fontSize: 13,
    fontWeight: "800",
  },
});
