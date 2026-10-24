import { Picker } from "@react-native-picker/picker";
import { router } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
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
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);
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
      <View key={key} style={styles.field}>
        <Text style={styles.label}>
          {label}
          {options.optional ? " (Optional)" : ""}
        </Text>

        <TextInput
          style={styles.input}
          value={form[key]}
          onChangeText={(value) => updateField(key, value)}
          placeholder={placeholder}
          secureTextEntry={options.secure}
          keyboardType={options.keyboard ?? "default"}
          autoCapitalize={
            options.keyboard === "email-address" ? "none" : "words"
          }
          editable={!loading}
        />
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
      <View style={styles.field} key={key}>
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
      router.replace("/");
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
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={styles.brand}>eBarangay</Text>
      <Text style={styles.subtitle}>Resident Services Portal</Text>
      <Text style={styles.title}>Resident Registration</Text>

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

      <Text style={styles.stepText}>Step {step + 1} of 4</Text>
      <Text style={styles.sectionTitle}>{sections[step]}</Text>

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
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => {
              setMessage("");
              setStep((previous) => previous - 1);
            }}
            disabled={loading}
          >
            <Text style={styles.backButtonText}>Back</Text>
          </TouchableOpacity>
        )}

        {step < 3 ? (
          <TouchableOpacity
            style={styles.button}
            onPress={nextStep}
            disabled={loading}
          >
            <Text style={styles.buttonText}>Continue</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={[styles.button, loading && styles.disabledButton]}
            onPress={handleSignup}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.buttonText}>Create Account</Text>
            )}
          </TouchableOpacity>
        )}
      </View>

      <TouchableOpacity
        style={styles.linkButton}
        onPress={() => router.replace("/login")}
        disabled={loading}
      >
        <Text style={styles.linkText}>Already have an account? Sign In</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#F3F7F4",
  },
  container: {
    flexGrow: 1,
    padding: 24,
    paddingTop: 36,
    paddingBottom: 48,
  },
  brand: {
    fontSize: 30,
    fontWeight: "bold",
    color: "#176B45",
    textAlign: "center",
  },
  subtitle: {
    color: "#587164",
    textAlign: "center",
    marginTop: 5,
    marginBottom: 24,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#183C2A",
  },
  progressRow: {
    flexDirection: "row",
    gap: 6,
    marginTop: 20,
  },
  progressSegment: {
    flex: 1,
    height: 5,
    borderRadius: 5,
    backgroundColor: "#D5E2D9",
  },
  progressActive: {
    backgroundColor: "#176B45",
  },
  stepText: {
    color: "#587164",
    marginTop: 12,
    fontSize: 13,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#176B45",
    marginTop: 8,
    marginBottom: 20,
  },
  field: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    color: "#183C2A",
    marginBottom: 8,
  },
  input: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#D5E2D9",
    borderRadius: 10,
    padding: 14,
    fontSize: 16,
  },
  pickerContainer: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#D5E2D9",
    borderRadius: 10,
    overflow: "hidden",
    justifyContent: "center",
    minHeight: 52,
  },
  picker: {
    width: "100%",
    color: "#183C2A",
  },
  message: {
    padding: 12,
    borderRadius: 8,
    marginBottom: 14,
  },
  successMessage: {
    backgroundColor: "#DDF3E5",
    color: "#176B45",
  },
  errorMessage: {
    backgroundColor: "#FCE7E7",
    color: "#B42318",
  },
  buttons: {
    flexDirection: "row",
    gap: 12,
    marginTop: 8,
  },
  button: {
    flex: 1,
    backgroundColor: "#176B45",
    padding: 16,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  backButton: {
    flex: 1,
    padding: 16,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#176B45",
    alignItems: "center",
    justifyContent: "center",
  },
  backButtonText: {
    color: "#176B45",
    fontWeight: "bold",
  },
  disabledButton: {
    opacity: 0.7,
  },
  buttonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "bold",
  },
  linkButton: {
    padding: 16,
    alignItems: "center",
  },
  linkText: {
    color: "#176B45",
    fontWeight: "600",
    textAlign: "center",
  },
});
