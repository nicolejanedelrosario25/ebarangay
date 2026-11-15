import { SymbolView } from "expo-symbols";

const symbols = {
  home: { ios: "house.fill", android: "home", web: "home" },
  document: { ios: "doc.text.fill", android: "description", web: "description" },
  complaint: {
    ios: "bubble.left.and.bubble.right.fill",
    android: "campaign",
    web: "campaign",
  },
  status: { ios: "clock.fill", android: "schedule", web: "schedule" },
  people: { ios: "person.2.fill", android: "groups", web: "groups" },
  news: { ios: "newspaper.fill", android: "article", web: "article" },
  location: { ios: "mappin.and.ellipse", android: "location_on", web: "location_on" },
  phone: { ios: "phone.fill", android: "call", web: "call" },
  mail: { ios: "envelope.fill", android: "mail", web: "mail" },
  arrow: { ios: "arrow.right", android: "arrow_forward", web: "arrow_forward" },
  shield: { ios: "checkmark.shield.fill", android: "verified_user", web: "verified_user" },
  person: { ios: "person.crop.circle.fill", android: "account_circle", web: "account_circle" },
  bell: { ios: "bell.fill", android: "notifications", web: "notifications" },
  menu: { ios: "line.3.horizontal", android: "menu", web: "menu" },
  close: { ios: "xmark", android: "close", web: "close" },
  eye: { ios: "eye", android: "visibility", web: "visibility" },
  eyeOff: { ios: "eye.slash", android: "visibility_off", web: "visibility_off" },
  check: { ios: "checkmark", android: "check", web: "check" },
} as const;

export type PortalSymbolName = keyof typeof symbols;

type PortalSymbolProps = {
  name: PortalSymbolName;
  size?: number;
  color?: string;
};

export function PortalSymbol({
  name,
  size = 22,
  color = "#176B45",
}: PortalSymbolProps) {
  return (
    <SymbolView
      name={symbols[name]}
      size={size}
      tintColor={color}
      fallback={null}
    />
  );
}
