import { createClient } from "@supabase/supabase-js";

const supabaseUrl =
  process.env.EXPO_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
const supabaseSecretKey =
  process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
const staffEmail = process.env.STAFF_EMAIL?.trim();
const staffPassword = process.env.STAFF_PASSWORD;

if (!supabaseUrl || !supabaseSecretKey || !staffEmail) {
  console.error(
    "Set the Supabase URL, SUPABASE_SECRET_KEY (or SUPABASE_SERVICE_ROLE_KEY), and STAFF_EMAIL in .env.staff.local.",
  );
  process.exitCode = 1;
} else {
  const supabase = createClient(supabaseUrl, supabaseSecretKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });

  async function findUserByEmail(email) {
    const normalizedEmail = email.toLowerCase();
    const perPage = 1000;

    for (let page = 1; ; page += 1) {
      const { data, error } = await supabase.auth.admin.listUsers({
        page,
        perPage,
      });

      if (error) throw error;

      const existingUser = data.users.find(
        (user) => user.email?.toLowerCase() === normalizedEmail,
      );

      if (existingUser) return existingUser;
      if (data.users.length < perPage) return null;
    }
  }

  try {
    const existingUser = await findUserByEmail(staffEmail);

    if (existingUser) {
      const existingRole = existingUser.app_metadata?.role;

      if (existingRole === "admin") {
        console.log("This account already has admin access; it was left unchanged.");
      } else if (existingRole === "staff") {
        console.log("This account already has the staff role.");
      } else {
        const { error } = await supabase.auth.admin.updateUserById(
          existingUser.id,
          {
            app_metadata: {
              ...existingUser.app_metadata,
              role: "staff",
            },
          },
        );

        if (error) throw error;
        console.log("Staff role assigned to the existing account.");
      }
    } else {
      if (!staffPassword) {
        throw new Error(
          "STAFF_PASSWORD is required to create a new staff account. Use a temporary password and share it securely.",
        );
      }

      const { error } = await supabase.auth.admin.createUser({
        email: staffEmail,
        password: staffPassword,
        email_confirm: true,
        app_metadata: {
          role: "staff",
        },
      });

      if (error) throw error;
      console.log("Staff account created with the trusted staff role.");
    }

    console.log("Have the staff member sign out and sign in again to refresh access.");
  } catch (error) {
    console.error(
      "Staff account setup failed:",
      error instanceof Error ? error.message : "Unknown Supabase error.",
    );
    process.exitCode = 1;
  }
}
