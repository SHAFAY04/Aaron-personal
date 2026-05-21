export enum ReportStatusEnum {
  failed = 10,
  draft = 20,
  ready = 30,
  completed = 40,
}

export enum SourceTypeEnum {
  database = "database",
  web= "web",
  document = "document",
}

export enum MediaStatusEnum {
  pending = 10,
  uploading = 20,
  thumbnail_processing = 30,
  ready = 50,
  processing = 60,
  active = 70,
  failed = 100,
  markedForDeletion=150,
  deleted = 200,
  }

  export enum MediaTypeEnum {
  other = 0,
  image = 10,
  profile_pic = 20,
  video = 30,
  audio = 40,
  document = 50,
  txt = 51,
  pdf = 52,
  word = 53,
  archive = 100
  }

  export enum PropertyDocumentStatusEnum {
    ready_for_processing = 10,
    processing = 15,
    completed = 20,
  }

export enum PropertyViewSectionEnum {
 basicInfo = 10,
 location = 20,
 lotInformation = 30,
 zoningInformation = 40,
 assessmentAndTaxInformation = 50,
 mortgageInformation = 60,
 permittedLandUses = 70,
 developmentControls = 80,
}

export enum SortEnum {
  DESC = "DESC",
  ASC = "ASC"
}

export const PropertyDocumentStatusLabels: Record<string, string> = {
  ready_for_processing: "Ready for Processing",
  processing: "Processing",
  completed: "Completed",
};

export const PropertyViewSectionLabels: Record<PropertyViewSectionEnum, string> = {
  [PropertyViewSectionEnum.basicInfo]: "Basic Info",
  [PropertyViewSectionEnum.location]: "Location",
  [PropertyViewSectionEnum.lotInformation]: "Lot Information",
  [PropertyViewSectionEnum.zoningInformation]: "Zoning Information",
  [PropertyViewSectionEnum.assessmentAndTaxInformation]: "Assessment & Tax Information",
  [PropertyViewSectionEnum.mortgageInformation]: "Mortgage Information",
  [PropertyViewSectionEnum.permittedLandUses]: "Permitted Land Uses",
  [PropertyViewSectionEnum.developmentControls]: "Development Controls",
};

export enum GetPropertyDetailStatusEnum {
  active = 10,
  fetching = 20,
  failed = 30,
  inactive = 40,
}