import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import { supabase } from "../lib/supabase";

export default function SupabaseTestScreen() {
  const [message, setMessage] = useState("Testing connection...");

  useEffect(() => {
    async function testConnection() {
      const { error } = await supabase
        .from("document_requests")
        .select("id")
        .limit(1);

      if (error) {
        setMessage(`Connection test failed: ${error.message}`);
      } else {
        setMessage("Supabase connection successful!");
      }
    }

    testConnection();
  }, []);

  return (
    <View
      style={{
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        padding: 24,
      }}
    >
      <Text>{message}</Text>
    </View>
  );
}
