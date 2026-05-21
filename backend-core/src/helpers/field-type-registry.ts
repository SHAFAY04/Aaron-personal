import {
  currencyMatch,
  dateMatch,
  areaMatch,
  textMatch,
  numberMatch,
  booleanMatch,
  addressMatch,
  ownerNameMatch,
} from './value-normalizer';

export type FieldType =
  | 'currency'
  | 'date'
  | 'area'
  | 'text'
  | 'number'
  | 'boolean'
  | 'address'
  | 'ownerName';

/**
 * Registry mapping each conflict-detectable field to its data type.
 * The correct normalizer is always used for each field, eliminating
 * false positives from formatting differences.
 */
export const FIELD_TYPE_REGISTRY: Record<string, FieldType> = {
  // basicInfo
  'basicInfo.propertyType': 'text',
  'basicInfo.parcelId': 'text',
  'basicInfo.owner': 'ownerName',
  'basicInfo.occupancy': 'text',
  'basicInfo.siteArea': 'area',
  'basicInfo.buildingArea': 'area',
  'basicInfo.yearBuilt': 'number',
  'basicInfo.liens': 'text',
  'basicInfo.judgments': 'text',
  'basicInfo.currentMlsStatus': 'text',

  // // lastTransactionDetails
  // 'lastTransactionDetails.date': 'date',
  // 'lastTransactionDetails.transactionType': 'text',
  // 'lastTransactionDetails.price': 'currency',
  // 'lastTransactionDetails.pricePerSf': 'currency',
  // 'lastTransactionDetails.seller': 'text',
  // 'lastTransactionDetails.buyer': 'text',
  // 'lastTransactionDetails.instrument': 'text',
  // 'lastTransactionDetails.source': 'text',
  // 'lastTransactionDetails.purchaseMethod': 'text',

  // location
  'location.address': 'address',
  'location.county': 'text',
  'location.censusTract': 'text',
  'location.censusBlock': 'text',
  'location.legalDescription': 'text',
  'location.nearbyLandmarks': 'text',

  // lotInformation
  'lotInformation.lotWidth': 'number',
  'lotInformation.lotDepth': 'number',
  'lotInformation.frontage': 'number',
  'lotInformation.elevation': 'number',
  'lotInformation.floodplain': 'text',

  // zoningInformation
  'zoningInformation.zoningDistrict': 'text',
  'zoningInformation.landUse': 'text',
  'zoningInformation.propertyUse': 'text',
  'zoningInformation.frontSetback': 'text',
  'zoningInformation.parking': 'text',
  'zoningInformation.propertyClass': 'text',

  // assessmentAndTaxInformation
  'assessmentAndTaxInformation.assessmentYear': 'number',
  'assessmentAndTaxInformation.landValue': 'currency',
  'assessmentAndTaxInformation.buildingValue': 'currency',
  'assessmentAndTaxInformation.totalAssessed': 'currency',
  'assessmentAndTaxInformation.marketValue': 'currency',
  'assessmentAndTaxInformation.taxesDue': 'currency',
  'assessmentAndTaxInformation.taxYear': 'number',
  'assessmentAndTaxInformation.marketLandValue': 'currency',
  'assessmentAndTaxInformation.marketImprovementValue': 'currency',

  // mortgageInformation
  'mortgageInformation.currentMortgageBalance': 'currency',
  'mortgageInformation.mortgageHolder': 'text',
  'mortgageInformation.monthlyPayment': 'currency',
  'mortgageInformation.loanType': 'text',
  'mortgageInformation.equityPosition': 'currency',
  'mortgageInformation.estimatedEquity': 'currency',

  // chainOfTitle per-field types (used by chain-of-title comparison)
  'chainOfTitle.date': 'date',
  'chainOfTitle.seller': 'text',
  'chainOfTitle.buyer': 'text',
  'chainOfTitle.price': 'currency',
  'chainOfTitle.instrument': 'text',
  'chainOfTitle.source': 'text',
  'chainOfTitle.transactionType': 'text',
  'chainOfTitle.purchaseMethod': 'text',
};

/**
 * Get the type-aware match function for a given field key.
 * Falls back to text comparison for unknown fields.
 */
/** Conflict keys use `core.group.field`; registry keys are `group.field`. */
function resolveRegistryFieldKey(fieldKey: string): string {
  return fieldKey.startsWith('core.') ? fieldKey.slice(5) : fieldKey;
}

export function getMatcherForField(
  fieldKey: string,
): (a: any, b: any) => boolean {
  const lookupKey = resolveRegistryFieldKey(fieldKey);
  const type = FIELD_TYPE_REGISTRY[lookupKey] ?? 'text';
  switch (type) {
    case 'currency':
      return currencyMatch;
    case 'date':
      return dateMatch;
    case 'area':
      return areaMatch;
    case 'number':
      return numberMatch;
    case 'boolean':
      return booleanMatch;
    case 'address':
      return addressMatch;
    case 'ownerName':
      return ownerNameMatch;
    case 'text':
    default:
      return textMatch;
  }
}
