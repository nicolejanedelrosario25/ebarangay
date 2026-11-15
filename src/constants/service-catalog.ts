export const documentRequestOptions = [
  { label: "Barangay Clearance", value: "Barangay Clearance" },
  { label: "Barangay Residency", value: "Certificate of Residency" },
  { label: "Barangay Indigency", value: "Certificate of Indigency" },
  { label: "Barangay Business Clearance", value: "Barangay Business Clearance" },
  {
    label: "Certificate of Good Moral Character",
    value: "Certificate of Good Moral Character",
  },
] as const;

export function getDocumentRequestLabel(value: string) {
  return (
    documentRequestOptions.find((option) => option.value === value)?.label ?? value
  );
}

type ServiceIcon = "document" | "home" | "people" | "complaint" | "shield";

type PublicService = {
  name: string;
  description: string;
  icon: ServiceIcon;
  actionLabel: "Request Now" | "Schedule Now";
  documentType?: string;
  available: boolean;
  availabilityNote?: string;
};

export const publicServiceCatalog: PublicService[] = [
  {
    name: "Barangay Clearance",
    description: "Submit a request for a barangay clearance through the resident portal.",
    icon: "document",
    actionLabel: "Request Now",
    documentType: "Barangay Clearance",
    available: true,
  },
  {
    name: "Barangay Residency",
    description: "Submit a request for barangay residency documentation.",
    icon: "home",
    actionLabel: "Request Now",
    documentType: "Certificate of Residency",
    available: true,
  },
  {
    name: "Barangay Indigency",
    description: "Submit a request for a barangay indigency certificate.",
    icon: "people",
    actionLabel: "Request Now",
    documentType: "Certificate of Indigency",
    available: true,
  },
  {
    name: "Barangay Business Clearance",
    description: "Submit a request for barangay business clearance.",
    icon: "document",
    actionLabel: "Request Now",
    documentType: "Barangay Business Clearance",
    available: true,
  },
  {
    name: "Blotters Report",
    description: "An online blotter report workflow is not available in the portal yet.",
    icon: "complaint",
    actionLabel: "Request Now",
    available: false,
    availabilityNote: "A separate form and database workflow are needed.",
  },
  {
    name: "Vaccination",
    description: "Online vaccination appointment scheduling is not available yet.",
    icon: "shield",
    actionLabel: "Schedule Now",
    available: false,
    availabilityNote: "A scheduling workflow and supporting data are needed.",
  },
  {
    name: "Certificate of Good Moral Character",
    description: "Submit a request for a Certificate of Good Moral Character.",
    icon: "shield",
    actionLabel: "Request Now",
    documentType: "Certificate of Good Moral Character",
    available: true,
  },
];
