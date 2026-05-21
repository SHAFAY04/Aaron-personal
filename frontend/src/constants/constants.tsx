import { getPropertyDocumentStatusMeta } from "@/lib/helper";
import { ComparableProperty, DataTableColumn, StatusEnumMap, SWOTAnalysis, TransactionRecord } from "@/types";
import { BarChart3, Building2, ClipboardList, FileBarChart, FileCheck, FileText, Globe, Landmark, LayoutGrid, MapPin, Radio, Scale, Search, TrendingUp, Upload, Users, Zap } from "lucide-react";
import { PropertyDocumentStatusEnum, ReportStatusEnum } from "./enums";
import { ComparablePropertyResponse } from "@/modules/property-detail";
import { ReportListingItem } from "@/modules/report/types";

export enum SearchType {
  A = "A",
  S = "S",
  C = "C",
  N = "N",
  G = "G",
  Z = "Z",
  T = "T",
  P = "P",
}

export const REPORT_TYPES = [
  {
    id: "insight",
    name: "Insight",
    subtitle: "Basic",
    description: "Essential property insights",
    icon: Zap,
    color: "blue",
    price: "Free"
  },
  {
    id: "pulse",
    name: "Pulse",
    subtitle: "Mid-Tier",
    description: "Comprehensive property analysis",
    icon: TrendingUp,
    color: "purple",
    price: "$49"
  },
  {
    id: "signal",
    name: "Signal",
    subtitle: "Premium",
    description: "Detailed premium report",
    icon: Radio,
    color: "amber",
    price: "$99",
    badge: "Premium"
  }
];

// Color utility function
export const getColorClasses = (color: string) => {
  const colors = {
    blue: {
      bg: "bg-white",
      border: "border-primary",
      text: "text-primary",
      ring: "ring-primary",
      button: "bg-primary hover:bg-primary/50"
    },
    purple: {
      bg: "bg-purple-50",
      border: "border-purple-200",
      text: "text-purple-600",
      ring: "ring-purple-500",
      button: "bg-purple-600 hover:bg-purple-700"
    },
    amber: {
      bg: "bg-amber-50",
      border: "border-amber-200",
      text: "text-amber-600",
      ring: "ring-amber-500",
      button: "bg-amber-600 hover:bg-amber-700"
    }
  };
  return colors[color as keyof typeof colors] || colors.blue;
};

export const COUNTIES = [
  { label: "Benton County", value: "Benton" },
  { label: "Washington County", value: "Washington" },
];

export const navigationItems = [
  { icon: LayoutGrid, label: "Dashboard", path: "/" },
  { icon: BarChart3, label: "Properties", path: "/properties" },
  { icon: FileText, label: "Reports", path: "/reports" },
  { icon: MapPin, label: "Maps", path: "/maps" },
  { icon: Upload, label: "Documents", path: "/documents" },
  { icon: Users, label: "Clients", path: "/clients" },
];

const YES_NO_STATUS_ENUM: StatusEnumMap = {
  Yes: { label: "Yes", variant: "danger" },
  No: { label: "No", variant: "success" },
};

const REPORT_STATUS_ENUM: StatusEnumMap = {
  [ReportStatusEnum.failed]: { label: "Failed", variant: "danger" },
  [ReportStatusEnum.draft]: { label: "Draft", variant: "warning" },
  [ReportStatusEnum.ready]: { label: "Ready", variant: "success" },
  [ReportStatusEnum.completed]: { label: "Completed", variant: "success" },
};

const PROPERTY_DOCUMENT_STATUS_ENUM: StatusEnumMap = {
  [PropertyDocumentStatusEnum.ready_for_processing]: {
    label:
      getPropertyDocumentStatusMeta(PropertyDocumentStatusEnum.ready_for_processing)?.label ??
      "Ready for Processing",
    variant: "warning",
  },
  [PropertyDocumentStatusEnum.processing]: {
    label: getPropertyDocumentStatusMeta(PropertyDocumentStatusEnum.processing)?.label ?? "Processing",
    variant: "warning",
  },
  [PropertyDocumentStatusEnum.completed]: {
    label: getPropertyDocumentStatusMeta(PropertyDocumentStatusEnum.completed)?.label ?? "Completed",
    variant: "success",
  },
};

export const propertyColumns = ({
  navigate,
  onSelectProperty,
  selectedProperties = [],
}: {
  navigate: (path: string) => void;
  onSelectProperty?: (id: string) => void;
  selectedProperties?: string[];
}): DataTableColumn<any>[] => [
    {
      header: "",
      width: "40px",
      type: "select",
      isSelected: (item) => selectedProperties?.includes(item.propertyId),
      onToggle: (item) => onSelectProperty?.(item.propertyId),
    },
    {
      header: "Property Name",
      width: "2fr",
      field: "propertyName",
      subField: "parcel",
      type: "icon-text",
      icon: <Building2 className="w-4 h-4 text-forest-420 flex-shrink-0" />,
      onClick: (property) => navigate(`/properties/${property.propertyId}`),
    },
    {
      header: "Location",
      width: "1.5fr",
      field: "location",
      type: "icon-text",
      icon: <MapPin className="w-3.5 h-3.5 text-forest-420 flex-shrink-0" />,
    },
    {
      header: "Type",
      width: "1.5fr",
      field: "type",
      type: "text",
      // className: "text-sm font-semibold text-forest-900 truncate",
    },
    {
      header: "Conflicts",
      width: "0.5fr",
      field: "conflicts",
      type: "status",
      statusEnum: YES_NO_STATUS_ENUM,
    },
    {
      header: "Created",
      width: "1.5fr",
      field: "createdAt",
      type: "dateTime",
      fallback: "—",
    },
    {
      header: "Last Updated",
      width: "1.5fr",
      field: "updatedAt",
      type: "dateTime",
      fallback: "—",
    },
  ];

export const REPORT_STATUS_LABELS: Record<ReportStatusEnum, string> = {
  [ReportStatusEnum.failed]: REPORT_STATUS_ENUM[ReportStatusEnum.failed]?.label ?? "Failed",
  [ReportStatusEnum.draft]: REPORT_STATUS_ENUM[ReportStatusEnum.draft]?.label ?? "Draft",
  [ReportStatusEnum.ready]: REPORT_STATUS_ENUM[ReportStatusEnum.ready]?.label ?? "Ready",
  [ReportStatusEnum.completed]: REPORT_STATUS_ENUM[ReportStatusEnum.completed]?.label ?? "Completed",
};

export const reportColumn = (handleViewReport: (report: ReportListingItem) => void): DataTableColumn<any>[] => [
  {
    header: "Property",
    width: "1.4fr",
    field: "address",
    type: "icon-text",
    icon: <FileText className="w-4 h-4 text-forest-420 flex-shrink-0" />,
    onClick: (report) => handleViewReport(report as ReportListingItem)
  },
  {
    header: "County",
    width: "0.8fr",
    field: "county",
    type: "text",
    fallback: "—",
  },
  {
    header: "State",
    width: "0.5fr",
    field: "state",
    type: "text",
    fallback: "—",
  },
  {
    header: "Status",
    width: "0.5fr",
    field: "status",
    type: "status",
    statusEnum: REPORT_STATUS_ENUM,
  },
  {
    header: "Created",
    width: "1fr",
    field: "createdAt",
    type: "dateTime",
    fallback: "—",
  },
  {
    header: "Last Updated",
    width: "1fr",
    field: "updatedAt",
    type: "dateTime",
    fallback: "—",
  },
];

export const allDocuments = [
  {
    id: 1,
    name: "College_Ave_Brochure.pdf",
    property: "2847 N College Ave",
    status: "Analyzed",
    isPrivate: false,
    uploaded: "Jan 26, 2026",
    type: "pdf",
    url: "#",
    size: "2.4 MB",
  },
  {
    id: 2,
    name: "Walton_Blvd_Marketing.pdf",
    property: "1200 SE Walton Blvd",
    status: "Processing",
    isPrivate: true,
    uploaded: "Jan 25, 2026",
    type: "pdf",
    url: "#",
    size: "1.8 MB",
  },
  {
    id: 3,
    name: "Site_Photos_Pinnacle.zip",
    property: "3501 S Pinnacle Hills Pkwy",
    status: "Analyzed",
    isPrivate: false,
    uploaded: "Jan 24, 2026",
    type: "zip",
    url: "#",
    size: "15.2 MB",
  },
  {
    id: 4,
    name: "Market_Survey_Q4_2025.pdf",
    property: "General",
    status: "Analyzed",
    isPrivate: true,
    uploaded: "Jan 23, 2026",
    type: "pdf",
    url: "#",
    size: "3.1 MB",
  },
  {
    id: 5,
    name: "Property_Photos_Joyce.jpg",
    property: "789 W Joyce Blvd",
    status: "Pending",
    isPrivate: false,
    uploaded: "Jan 22, 2026",
    type: "image",
    url: "#",
    size: "890 KB",
  },
  {
    id: 6,
    name: "Lease_Agreement_Template.pdf",
    property: "General",
    status: "Analyzed",
    isPrivate: true,
    uploaded: "Jan 21, 2026",
    type: "pdf",
    url: "#",
    size: "1.2 MB",
  },
  {
    id: 7,
    name: "Floor_Plans_College.pdf",
    property: "2847 N College Ave",
    status: "Analyzed",
    isPrivate: false,
    uploaded: "Jan 20, 2026",
    type: "pdf",
    url: "#",
    size: "5.6 MB",
  },
];

export const documentColumns = ({
  onSelectDocument,
  selectedDocuments,
}: {
  onSelectDocument?: (id: string) => void;
  selectedDocuments: string[];
}): DataTableColumn<any>[] => [
    {
      header: "",
      width: "40px",
      type: "select",
      isSelected: (item) => selectedDocuments.includes(String(item.id)),
      onToggle: (item) => onSelectDocument?.(String(item.id)),
    },
    {
      header: "Document Name",
      width: "1.6fr",
      field: "key",
      type: "icon-text",
      fallback: "-",
      onClick: (doc) => doc?.media?.viewUrl && window.open(doc.media.viewUrl, "_blank", "noopener,noreferrer")
    },
    {
      header: "Status",
      width: "1fr",
      field: "status",
      type: "status",
      statusEnum: PROPERTY_DOCUMENT_STATUS_ENUM,
    },
    {
      header: "Uploaded",
      width: "0.7fr",
      field: "createdAt",
      type: "dateTime",
      fallback: "-",
    },
  ];

export const clients = [
  {
    id: 1,
    name: "Avery Keller",
    email: "avery.keller@horizoncre.com",
    reports: 2,
    lastDelivery: "Jan 26, 2026",
    clientReports: [
      { id: 1, propertyId: "1", property: "2847 N College Ave", address: "2847 N College Ave", city: "Fayetteville", state: "AR", type: "Market Analysis", date: "Jan 26, 2026" },
      { id: 2, propertyId: "2", property: "1200 SE Walton Blvd", address: "1200 SE Walton Blvd", city: "Bentonville", state: "AR", type: "Site Report", date: "Jan 20, 2026" },
    ],
  },
  {
    id: 2,
    name: "Nora Patel",
    email: "nora.patel@crestline.com",
    reports: 1,
    lastDelivery: "Jan 25, 2026",
    clientReports: [
      { id: 3, propertyId: "3", property: "3501 S Pinnacle Hills Pkwy", address: "3501 S Pinnacle Hills Pkwy", city: "Rogers", state: "AR", type: "Investment Analysis", date: "Jan 25, 2026" },
    ],
  },
  {
    id: 3,
    name: "Miles Grant",
    email: "miles.grant@rivera-partners.com",
    reports: 3,
    lastDelivery: "Jan 24, 2026",
    clientReports: [
      { id: 4, propertyId: "4", property: "789 W Joyce Blvd", address: "789 W Joyce Blvd", city: "Fayetteville", state: "AR", type: "Market Analysis", date: "Jan 24, 2026" },
      { id: 5, propertyId: "5", property: "4200 N Shiloh Dr", address: "4200 N Shiloh Dr", city: "Fayetteville", state: "AR", type: "Site Report", date: "Jan 22, 2026" },
      { id: 6, propertyId: "1", property: "2847 N College Ave", address: "2847 N College Ave", city: "Fayetteville", state: "AR", type: "Investment Analysis", date: "Jan 18, 2026" },
    ],
  },
  {
    id: 4,
    name: "Jordan Hayes",
    email: "jordan.hayes@summit-re.com",
    reports: 4,
    lastDelivery: "Jan 23, 2026",
    clientReports: [
      { id: 7, propertyId: "3", property: "3501 S Pinnacle Hills Pkwy", address: "3501 S Pinnacle Hills Pkwy", city: "Rogers", state: "AR", type: "Market Analysis", date: "Jan 23, 2026" },
      { id: 8, propertyId: "4", property: "789 W Joyce Blvd", address: "789 W Joyce Blvd", city: "Fayetteville", state: "AR", type: "Site Report", date: "Jan 19, 2026" },
    ],
  },
  {
    id: 5,
    name: "Taylor Brooks",
    email: "taylor.brooks@northpoint.com",
    reports: 2,
    lastDelivery: "Jan 22, 2026",
    clientReports: [
      { id: 9, propertyId: "2", property: "1200 SE Walton Blvd", address: "1200 SE Walton Blvd", city: "Bentonville", state: "AR", type: "Investment Analysis", date: "Jan 22, 2026" },
    ],
  },
  {
    id: 6,
    name: "Riley Morgan",
    email: "riley.morgan@keystone-dev.com",
    reports: 1,
    lastDelivery: "Jan 21, 2026",
    clientReports: [
      { id: 10, propertyId: "5", property: "4200 N Shiloh Dr", address: "4200 N Shiloh Dr", city: "Fayetteville", state: "AR", type: "Market Analysis", date: "Jan 21, 2026" },
    ],
  },
];

export const clientColumns = (setDialog: (dialog) => void): DataTableColumn<any>[] => [
  {
    header: "Client Name",
    width: "1.2fr",
    field: "name",
    type: "icon-text",
    icon: <Users className="w-4 h-4 text-forest-420 shrink-0" />,
    onClick: (client) => setDialog({ type: "reports", data: client }),
  },
  {
    header: "Email",
    width: "1.4fr",
    field: "email",
    type: "text",
  },
  {
    header: "Reports Delivered",
    width: "0.6fr",
    field: "reportsSentCount",
    type: "text",
    // className: "text-sm text-forest-900",
  },
  {
    header: "Created",
    width: "1fr",
    field: "createdAt",
    type: "dateTime",
    fallback: "—",
  },
  {
    header: "Last Delivery",
    width: "1fr",
    field: "lastReportSentAt",
    type: "dateTime",
    fallback: "--",
  },
];

export const propertyDetailTabs = (unresolvedConflictsCount: number) => [
  {
    id: "detail" as const,
    label: "Detail",
    icon: <ClipboardList className="w-4 h-4" />,
    disabled: false,
  },
  {
    id: "conflicts" as const,
    label: "Conflicts",
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
        />
      </svg>
    ),
    badge: unresolvedConflictsCount > 0 ? unresolvedConflictsCount : null,
    disabled: unresolvedConflictsCount === 0,
  },
  {
    id: "comparable" as const,
    label: "Comparable Properties",
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7"
        />
      </svg>
    ),
    disabled: false,
  },
  {
    id: "swot" as const,
    label: "SWOT Analysis",
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
        />
      </svg>
    ),
    disabled: false,
  },
];

export const comparableColumns = ({ onSelectComparable, selectedComparables, handleViewOnMap }: { onSelectComparable?: (id: string) => void; selectedComparables: string[]; handleViewOnMap: (property: ComparablePropertyResponse) => void }): DataTableColumn<ComparablePropertyResponse>[] => [
  {
    header: "",
    width: "40px",
    type: "select",
    isSelected: (item) => selectedComparables.includes(String(item.id)),
    onToggle: (item) => onSelectComparable?.(String(item.id)),
  },
  {
    header: "Address",
    width: "minmax(200px, 2.5fr)",
    field: "address",
    type: "text",
    className: "font-medium text-forest-830",
  },
  {
    header: "Type",
    width: "minmax(130px, 1.5fr)",
    field: "type",
    type: "text",
    fallback: "—",
    className: "text-forest-830",
  },
  {
    header: "Building Area",
    width: "minmax(130px, 1.5fr)",
    field: "buildingArea",
    type: "text",
    format: "integer",
    fallback: "—",
    className: "text-forest-830",
    valueFormatter: (value, item) =>
      value !== null && value !== undefined && value !== ""
        ? String(value)
        : Number(item.buildingArea) > 0
          ? Number(item.buildingArea).toLocaleString()
          : "—",
  },
  {
    header: "Site Size",
    width: "minmax(130px, 1.5fr)",
    field: "siteSize",
    type: "text",
    format: "integer",
    fallback: "—",
    className: "text-forest-830",
    valueFormatter: (value, item) =>
      value !== null && value !== undefined && value !== ""
        ? String(value)
        : item.siteSize != null && Number(item.siteSize) > 0
          ? Number(item.siteSize).toLocaleString()
          : "—",
  },
  {
    header: "Sale Price",
    width: "minmax(130px, 1.5fr)",
    field: "salePrice",
    type: "text",
    format: "currency-0",
    fallback: "—",
    className: "font-medium text-forest-830",
    valueFormatter: (value, item) =>
      value !== null && value !== undefined && value !== ""
        ? String(value)
        : Number(item.salePrice) > 0
          ? Number(item.salePrice).toLocaleString("en-US", {
            style: "currency",
            currency: "USD",
            maximumFractionDigits: 0,
          })
          : Number(item.salePrice) === 0
            ? "$0"
            : "—",
  },
  {
    header: "Sale Date",
    width: "minmax(110px, 1.8fr)",
    field: "saleDate",
    type: "date",
    fallback: "—",
    className: "text-forest-830",
  },
  {
    header: "Price Per S/F",
    width: "minmax(110px, 1.2fr)",
    field: "pricePerSF",
    type: "text",
    format: "currency-2",
    fallback: "—",
    className: "text-forest-830",
    valueFormatter: (value, item) =>
      value !== null && value !== undefined && value !== ""
        ? String(value)
        : Number.isFinite(Number(item.pricePerSF))
          ? Number(item.pricePerSF).toLocaleString("en-US", {
            style: "currency",
            currency: "USD",
            maximumFractionDigits: 2,
          })
          : "—",
  },
  {
    header: "Zoning",
    width: "minmax(100px, 1fr)",
    field: "zoning",
    type: "text",
    fallback: "—",
    className: "text-forest-830",
  },
  {
    header: "Year Built",
    width: "minmax(100px, 1fr)",
    field: "yearBuilt",
    type: "text",
    fallback: "—",
    className: "text-forest-830",
  },
  {
    header: "View on Map",
    width: "120px",
    type: "button",
    buttonLabel: "View",
    buttonIcon: <MapPin className="w-4 h-4" />,
    onClick: (item) => handleViewOnMap(item),
  },
];

export const swotSections: { key: keyof SWOTAnalysis; label: string; color: string; icon: string; bgColor: string; accentColor: string }[] = [
  { key: "strengths", label: "Strengths", color: "green", icon: "💪", bgColor: "bg-emerald-50", accentColor: "border-emerald-200" },
  { key: "weaknesses", label: "Weaknesses", color: "red", icon: "⚠️", bgColor: "bg-red-50", accentColor: "border-red-200" },
  { key: "opportunities", label: "Opportunities", color: "blue", icon: "🚀", bgColor: "bg-blue-50", accentColor: "border-blue-200" },
  { key: "threats", label: "Threats", color: "orange", icon: "⛔", bgColor: "bg-amber-50", accentColor: "border-amber-200" },
];

export const CHAIN_COLUMNS: { header: string; key: keyof TransactionRecord; width?: string }[] = [
  { header: "Date", key: "date", width: "1.5fr" },
  { header: "Transaction Type", key: "transactionType", width: "1fr" },
  { header: "Price", key: "price", width: "0.5fr" },
  { header: "Price Per SF", key: "pricePerSF", width: "0.5fr" },
  { header: "Seller", key: "seller", width: "2fr" },
  { header: "Buyer", key: "buyer", width: "2fr" },
  { header: "Instrument", key: "instrument", width: "1fr" },
  { header: "Source", key: "source", width: "1fr" },
  { header: "Purchase Method", key: "purchaseMethod", width: "0.7fr" },
];


export const PROPERTY_LOADING_STEPS = [
  { icon: Building2, label: "Fetching property records" },
  { icon: MapPin, label: "Resolving location data" },
  { icon: FileBarChart, label: "Compiling assessment details" },
  { icon: TrendingUp, label: "Analyzing transaction history" },
  { icon: Scale, label: "Checking zoning & compliance" },
  { icon: Landmark, label: "Loading mortgage information" },
  { icon: Globe, label: "Extracting web data" },
];

export const PROPERTY_TIPS = [
  "Landwise cross-references county records with MLS data to ensure accuracy.",
  "You can generate Insight, Pulse, or Signal reports once the property loads.",
  "Use the SWOT tab to evaluate strengths, weaknesses, opportunities, and threats.",
  "Comparable properties are auto-matched based on location and building type.",
  "All edits are saved locally until you confirm with the Save button.",
  "Street View is available for most properties — check the toolbar above.",
];


export const REPORT_LOADING_STEPS = [
  { icon: Search, label: "Fetching property data" },
  { icon: ClipboardList, label: "Compiling assessment details" },
  { icon: FileCheck, label: "Generating report content" },
  { icon: FileBarChart, label: "Preparing final document" },
];

export const REPORT_TIPS = [
  "Landwise Pulse and Signal reports include comparable property analysis.",
  "You can edit the report content directly after it loads.",
  "Reports can be saved as drafts and finalized later.",
  "Use Save & Send to deliver the report directly to your client.",
  "Download a polished PDF version of any report with one click.",
  "Signal reports include advanced SWOT and market trend analysis.",
];

export const propertyDocumentColumns: DataTableColumn<any>[] = [
  {
    header: "Name",
    field: "name",
    width: "minmax(140px, 2fr)",
    type: "text",
    fallback: "—",
    valueFormatter: (value, row) => String(value ?? row?.media?.meta?.name ?? "—"),
  },
  {
    header: "Type",
    field: "media.meta.extension",
    width: "minmax(70px, 1fr)",
    type: "text",
    format: "uppercase",
    fallback: "—",
  },
  {
    header: "Size",
    field: "media.meta.size",
    width: "100px",
    type: "text",
    format: "size-kb",
    fallback: "—",
  },
  {
    header: "Status",
    field: "status",
    width: "150px",
    type: "status",
    statusEnum: PROPERTY_DOCUMENT_STATUS_ENUM,
  },
];