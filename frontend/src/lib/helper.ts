import { MediaStatusEnum, MediaTypeEnum, PropertyDocumentStatusEnum, PropertyDocumentStatusLabels } from "@/constants/enums";
import { useAuth } from "@/hooks/useAuth";
import { ComparablePropertyResponse } from "@/modules/property-detail";
import type { PropertyReference, ReferencedSectionData, ReferencedValue, TransactionRecord } from "@/types";
import { useCallback } from "react";
import { toast } from "react-toastify";

export const userInitials = () => {
  const { user } = useAuth();
  const initials = user?.fullname
    .split(' ')
    .filter(Boolean)
    .map((namePart) => namePart[0])
    .join('')
    .toUpperCase();
  return initials.slice(0, 2);
};

export const formatDate = (dateString: string) => {
  const date = new Date(dateString);
  const day = date.getDate();
  const year = date.getFullYear();
  const month = date.toLocaleString('en-US', { month: 'short' });
  return `${month} ${day}, ${year}`;
};

export const formatPrice = (price: number): string => price.toLocaleString();

export const formatDisplayDate = (value: unknown): string => {
  const text = String(value ?? '').trim();
  if (!text) return 'N/A';
  if (text === 'N/A') return text;
  if (/^[A-Za-z]+\s+\d{1,2}'\d{4}$/.test(text)) return text;

  const parsed = new Date(text);
  if (Number.isNaN(parsed.getTime())) return text;

  const month = parsed.toLocaleString('en-US', { month: 'long' });
  const day = parsed.getDate();
  const year = parsed.getFullYear();
  return `${month} ${day},${year}`;
};

export const humanizeKey = (key: string) =>
  key
    .replace(/([A-Z])/g, ' $1')
    .replace(/[_-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^./, (c) => c.toUpperCase());

export const getTransactionCellText = (value: unknown): string => {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    const candidate = value as { value?: unknown };
    if (Object.prototype.hasOwnProperty.call(candidate, 'value')) {
      return String(candidate.value ?? '');
    }
  }
  return String(value ?? '');
};

export const EMPTY_CHAIN_ROW: TransactionRecord = {
  date: '',
  transactionType: '',
  price: '',
  pricePerSF: '',
  seller: '',
  buyer: '',
  instrument: '',
  source: '',
  purchaseMethod: '',
};

export const hasMeaningfulChainRow = (row: TransactionRecord) =>
  Object.values(row).some((value) => {
    const text = getTransactionCellText(value).trim();
    return text.length > 0 && text.toLowerCase() !== 'n/a';
  });

export const isChainOfTitleConflict = (conflict: unknown) =>
  String((conflict as { field?: unknown })?.field ?? "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "") === "chainoftitle";

export const chainConflictHasMeaningfulRows = (conflict: unknown) => {
  const sources = (conflict as { sources?: Array<{ value?: unknown }> })?.sources ?? [];
  return sources.some(
    (src) =>
      Array.isArray(src?.value) &&
      (src.value as TransactionRecord[]).some((row) => hasMeaningfulChainRow(row)),
  );
};

export const formatDownloadDate = () =>
  new Date().toLocaleDateString("en-US", { month: "2-digit", day: "2-digit", year: "2-digit" }).replace(/\//g, "");

export const getMediaTypeForFile = (fileName: string): string => {
  const ext = fileName.split(".").pop()?.toLowerCase();
  switch (ext) {
    case "pdf": return String(MediaTypeEnum.pdf);
    case "doc":
    case "docx": return String(MediaTypeEnum.word);
    default: return String(MediaTypeEnum.document);
  }
};

export const getPropertyDocumentStatusMeta = (
  status?: PropertyDocumentStatusEnum
) => {
  switch (status) {
    case PropertyDocumentStatusEnum.ready_for_processing:
      return {
        label: 'Ready for Processing',
        color: 'bg-forest-450 text-white',
      };
    case PropertyDocumentStatusEnum.processing:
      return {
        label: 'Processing',
        color: 'bg-ash-200 text-ash-700',
      };
    case PropertyDocumentStatusEnum.completed:
      return {
        label: 'Completed',
        color: 'bg-success-100 text-success-800',
      };
    default:
      return {
        label: 'Unknown',
        color: 'bg-ash-200 text-ash-700',
      };
  }
};

export const formatDateTime = (dateString: string) => {
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return dateString;
  const month = date.toLocaleString('en-US', { month: 'long' });
  const day = date.getDate();
  const year = date.getFullYear();
  const time = date.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
  });
  return `${month} ${day}, ${year} at ${time}`;
}

export const ALLOWED_DOC_EXTENSIONS = new Set([".pdf", ".doc", ".docx"]);

export const StatusLabelToKey = Object.fromEntries(
  Object.keys(PropertyDocumentStatusEnum)
    .filter((key) => isNaN(Number(key)))
    .map((key) => [PropertyDocumentStatusLabels[key] ?? key, key]),
);

export const formatLabel = (value = "") => value.replace(/([a-z0-9])([A-Z])/g, "$1 $2").replace(/[_-]/g, " ").replace(/\s+/g, " ").trim().replace(/^./, (char) => char.toUpperCase());

const isRecord = (value: unknown): value is Record<string, unknown> => Boolean(value) && typeof value === "object" && !Array.isArray(value);

export const isReferencedValue = (value: unknown): value is ReferencedValue => isRecord(value) && "value" in value;

export const isReferencedSectionData = (value: unknown): value is ReferencedSectionData => isRecord(value) && "data" in value;

export const extractReference = (value: unknown): PropertyReference | undefined => {
  if (isReferencedValue(value) || isReferencedSectionData(value)) return value.reference;

  return undefined;
};


export const extractReferenceValue = <T = unknown>(value: unknown): T | unknown => {
  if (isReferencedValue(value)) return value.value;
  if (isReferencedSectionData(value)) return value.data;
  return value;
};

export const buildReportPdfFilename = ({
  propertyId,
  address,
  city,
  state,
}: {
  propertyId?: string | number;
  address?: string;
  city?: string;
  state?: string;
}) => {
  const idPart = propertyId == null ? "" : String(propertyId);
  const addressPart = String(address ?? "").trim() || idPart || "report";
  const locationPart = city || state ? `, ${city || ""} ${state || ""}`.trim() : "";
  return `LW ${formatDownloadDate()} - ${addressPart}${locationPart}.pdf`;
};

export const downloadBlobAsFile = ({
  data,
  filename,
  mimeType = "application/octet-stream",
}: {
  data: Blob | BlobPart;
  filename: string;
  mimeType?: string;
}) => {
  const blob = data instanceof Blob ? data : new Blob([data], { type: mimeType });
  const url = window.URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();

  link.remove();
  window.URL.revokeObjectURL(url);
};
