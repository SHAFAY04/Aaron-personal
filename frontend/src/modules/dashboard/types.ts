export interface DashboardStatsResponse {
  clientCount: number,
  propertyCount: number,
  reportsCount: number,
}

export interface RecentPropertyResponse {
  propertyId: string;
  data: {
    core:{
      basicInfo: {
        parcelId?: {value?: string;};
      },
      location: {
        address?: {value?: string;};
        city?: {value?: string;};
        county?: {value?: string;};
        state?: {value?: string;};
      },
      zoningInformation: {
        zoningDistrict?: {value?: string;};
      },
    },
      conflicts?: {
        chainOfTitle?: [
          {
            reference?: {
              mediaId?: number;
              chip?: string;
              link?: string;
            };
            data: Record<string, string | null>[];
          }
        ];
        fields:[
          {
            key: string;
            status: "conflict" | "match" | "web_only" | "db_only";
            values?: {
              tag: string;
              value: string | null;
              reference?: {
                mediaId?: number;
                chip?: string;
                link?: string;
              };
            }[];


          }
        ]
    }
  }
};