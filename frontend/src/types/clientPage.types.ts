import { clients } from "@/constants/constants";

export type Client = typeof clients[number];
export type ClientReport = Client["clientReports"][number];

export type ViewerConfig = {
  propertyId: string;
  reportType: string;
  address?: string;
  city?: string;
  state?: string;
} | null;