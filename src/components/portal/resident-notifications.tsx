import AsyncStorage from "@react-native-async-storage/async-storage";
import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { PortalSymbol } from "./portal-symbol";
import { PortalColors } from "../../constants/portal-theme";
import { supabase } from "../../lib/supabase";

type ResidentNotification = {
  id: string;
  title: string;
  message: string;
  created_at: string;
};

export function ResidentNotifications({
  onViewRequests,
}: {
  onViewRequests: () => void;
}) {
  const [notifications, setNotifications] = useState<ResidentNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [databaseReady, setDatabaseReady] = useState(true);
  const [showSettings, setShowSettings] = useState(false);
  const [readState, setReadState] = useState({ key: "", through: "" });

  const loadNotifications = useCallback(async () => {
    setLoading(true);

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        setNotifications([]);
        return;
      }

      const key = `resident-notifications-read-through:${user.id}`;
      const through = await AsyncStorage.getItem(key).catch(() => null);
      setReadState({ key, through: through ?? "" });

      const { data, error } = await supabase
        .from("resident_notifications")
        .select("id, title, message, created_at")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(3);

      if (error) {
        setDatabaseReady(false);
        setNotifications([]);
        return;
      }

      setDatabaseReady(true);
      setNotifications((data ?? []) as ResidentNotification[]);
    } catch {
      setDatabaseReady(false);
      setNotifications([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadNotifications();
    }, [loadNotifications]),
  );

  function viewRequests() {
    const through = notifications[0]?.created_at;
    if (readState.key && through && isUnread(through)) {
      setReadState({ ...readState, through });
      void AsyncStorage.setItem(readState.key, through).catch(() => {});
    }
    onViewRequests();
  }

  function isUnread(createdAt: string) {
    return !readState.through || Date.parse(createdAt) > Date.parse(readState.through);
  }

  const hasUnread = notifications.some(({ created_at }) => isUnread(created_at));

  return (
    <View style={[styles.card, hasUnread && styles.unreadCard]}>
      <View style={styles.heading}>
        <View style={styles.icon}>
          <PortalSymbol name="bell" size={19} color={PortalColors.forest} />
        </View>
        <Text style={styles.title}>Notifications</Text>
        {hasUnread && <Text style={styles.unreadBadge}>New updates</Text>}
      </View>

      {loading ? (
        <View style={styles.loading}>
          <ActivityIndicator size="small" color={PortalColors.green} />
          <Text style={styles.emptyText}>Checking request updates...</Text>
        </View>
      ) : notifications.length ? (
        <View style={styles.list}>
          {notifications.map((notification) => (
            <View key={notification.id} style={styles.item}>
              <Text style={styles.itemTitle}>
                {isUnread(notification.created_at) ? "New · " : ""}
                {notification.title}
              </Text>
              <Text style={styles.itemMessage}>{notification.message}</Text>
              <Text style={styles.itemDate}>{formatDate(notification.created_at)}</Text>
            </View>
          ))}
        </View>
      ) : (
        <Text style={styles.emptyText}>
          {databaseReady
            ? "No request updates yet. Staff status changes will appear here."
            : "Request notifications will appear here after the staff workflow is set up."}
        </Text>
      )}

      <Pressable
        style={styles.link}
        onPress={viewRequests}
        accessibilityRole="button"
      >
        <Text style={styles.linkText}>View document requests</Text>
        <PortalSymbol name="arrow" size={15} color={PortalColors.green} />
      </Pressable>
      <Pressable
        style={styles.link}
        onPress={() => setShowSettings((visible) => !visible)}
        accessibilityRole="button"
        accessibilityState={{ expanded: showSettings }}
      >
        <Text style={styles.linkText}>Notification settings</Text>
      </Pressable>
      {showSettings && (
        <View style={[styles.item, styles.settings]}>
          <Text style={styles.itemTitle}>In-app document request updates · On</Text>
          <Text style={styles.itemMessage}>
            Status updates appear here. Email and push alerts are unavailable.
            Opening document requests from this card marks these updates as read on this device.
          </Text>
        </View>
      )}
    </View>
  );
}

function formatDate(date: string) {
  const parsedDate = new Date(date);
  if (Number.isNaN(parsedDate.getTime())) return "Date unavailable";

  return parsedDate.toLocaleString("en-PH", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: PortalColors.greenSoft,
    borderRadius: 18,
    padding: 19,
  },
  unreadCard: {
    backgroundColor: "#FFF5D8",
  },
  unreadBadge: {
    backgroundColor: "#754700",
    color: "#FFFFFF",
    borderRadius: 12,
    paddingHorizontal: 9,
    paddingVertical: 4,
    fontSize: 11,
    fontWeight: "800",
  },
  heading: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 10,
    marginBottom: 14,
  },
  icon: {
    width: 38,
    height: 38,
    borderRadius: 13,
    backgroundColor: PortalColors.white,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    color: PortalColors.ink,
    fontSize: 15,
    fontWeight: "800",
  },
  loading: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    paddingVertical: 5,
  },
  emptyText: {
    color: PortalColors.muted,
    fontSize: 11,
    lineHeight: 17,
  },
  list: {
    gap: 9,
  },
  item: {
    padding: 11,
    backgroundColor: PortalColors.white,
    borderRadius: 11,
  },
  itemTitle: {
    color: PortalColors.forest,
    fontSize: 11,
    fontWeight: "800",
  },
  settings: {
    marginTop: 10,
  },
  itemMessage: {
    color: PortalColors.ink,
    fontSize: 10,
    lineHeight: 15,
    marginTop: 4,
  },
  itemDate: {
    color: PortalColors.muted,
    fontSize: 9,
    marginTop: 5,
  },
  link: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 15,
    paddingTop: 13,
    borderTopWidth: 1,
    borderTopColor: "#D4E1D6",
  },
  linkText: {
    color: PortalColors.green,
    fontSize: 11,
    fontWeight: "800",
  },
});
