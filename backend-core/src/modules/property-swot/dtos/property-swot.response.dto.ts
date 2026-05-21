export class SwotAnalysisResponseDTO {
  id: number;
  propertyId: number;
  strengths: string[];
  weaknesses: string[];
  opportunities: string[];
  threats: string[];
  instructions: string | null;
  isCustom: boolean;
  createdAt: Date;
  updatedAt: Date;
}
