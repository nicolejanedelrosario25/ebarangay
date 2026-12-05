import { Link } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { PortalColors } from "../../constants/portal-theme";

type PortalBrandProps = {
  compact?: boolean;
};

export function PortalBrand({ compact = false }: PortalBrandProps) {
  return (
    <Link href="/" asChild>
      <Pressable style={styles.brand} accessibilityRole="link">
        <View style={styles.mark}>
          <Text style={styles.markText}>eB</Text>
          <View style={styles.markAccent} />
        </View>
        <View>
          <Text style={styles.name}>eBarangay</Text>
          {!compact ? (
            <Text style={styles.location}>POBLACION · TALISAY CITY, CEBU</Text>
          ) : null}
        </View>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  brand: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
  },
  mark: {
    width: 44,
    height: 44,
    borderRadius: 15,
    backgroundColor: PortalColors.forest,
    borderWidth: 1,
    borderColor: PortalColors.gold,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  markText: {
    color: PortalColors.white,
    fontSize: 16,
    fontWeight: "800",
    letterSpacing: -1,
  },
  markAccent: {
    position: "absolute",
    width: 4,
    height: 17,
    borderRadius: 3,
    right: 8,
    top: 12,
    backgroundColor: PortalColors.gold,
  },
  name: {
    color: PortalColors.forest,
    fontSize: 17,
    fontWeight: "800",
    letterSpacing: -0.3,
  },
  location: {
    color: PortalColors.muted,
    fontSize: 9,
    fontWeight: "700",
    letterSpacing: 0.75,
    marginTop: 3,
  },
});
