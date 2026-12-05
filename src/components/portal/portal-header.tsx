import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import { PortalColors, PortalLayout } from "../../constants/portal-theme";
import { PortalBrand } from "./portal-brand";

type PortalHeaderProps = {
  wide: boolean;
  children?: ReactNode;
  actions?: ReactNode;
  mobileMenu?: ReactNode;
};

export function PortalHeader({
  wide,
  children,
  actions,
  mobileMenu,
}: PortalHeaderProps) {
  return (
    <View style={styles.header}>
      <View style={[styles.row, wide && styles.wideRow]}>
        <PortalBrand compact={!wide} />
        {wide ? <View style={styles.navigation}>{children}</View> : null}
        <View style={styles.actions}>{actions}</View>
      </View>
      {!wide && mobileMenu ? (
        <View style={styles.mobileMenu}>{mobileMenu}</View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    backgroundColor: PortalColors.white,
    borderBottomWidth: 1,
    borderBottomColor: PortalColors.border,
    zIndex: 2,
  },
  row: {
    width: "100%",
    maxWidth: PortalLayout.maxWidth,
    minHeight: 72,
    alignSelf: "center",
    paddingHorizontal: 20,
    paddingVertical: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 16,
  },
  wideRow: {
    paddingHorizontal: 30,
    minHeight: 82,
  },
  navigation: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 24,
  },
  actions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  mobileMenu: {
    borderTopWidth: 1,
    borderTopColor: PortalColors.border,
    backgroundColor: PortalColors.white,
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 16,
  },
});
