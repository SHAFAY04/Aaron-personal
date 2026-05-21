export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

/** BCC-style internal recipients for property-report mail; also used for tracking exclusion. */
export const CLIENT_REPORT_INTERNAL_MAIL_RECIPIENTS: ReadonlyArray<{
  email: string;
  name: string;
}> = [
  // { email: 'osama.ahmed@kodertal.com', name: 'Osama' },
  // { email: 'rushan.khan@kodertal.com', name: 'Rushan' },
];

// Move to env later
const CLIENT_REPORT_TRACKING_EXCLUDE_HARDCODED =
  CLIENT_REPORT_INTERNAL_MAIL_RECIPIENTS.map((r) => r.email);

/** Emails that receive the report mail but are not upserted into client tracking. */
export function parseExcludedEmails(): Set<string> {
  const raw = process.env.CLIENT_REPORT_TRACKING_EXCLUDE_EMAILS ?? '';
  const fromEnv = raw
    .split(',')
    .map((s) => normalizeEmail(s))
    .filter(Boolean);
  return new Set(
    [...CLIENT_REPORT_TRACKING_EXCLUDE_HARDCODED, ...fromEnv].map(
      normalizeEmail,
    ),
  );
}

export function GetEnumValueList(giveEnum: any): any[] {
  let allValues: any = [];

  for (let x in giveEnum) {
    allValues.push(x);
  }

  return allValues;
}

export async function sleep(sec: number) {
  return new Promise((resolve) => setTimeout(resolve, sec * 1000));
}

export function cleanObject<T = any>(
  obj: T,
  options: {
    removeEmptyStrings?: boolean;
    removeZeros?: boolean;
    removableValues?: any[];
  } = {},
): T {
  const {
    removeEmptyStrings = false,
    removeZeros = false,
    removableValues = [],
  } = options;

  function shouldRemove(value: any): boolean {
    if (value === null) return true;
    if (removeEmptyStrings && value === '') return true;
    if (removeZeros && value === 0) return true;
    if (removableValues.length > 0 && removableValues.includes(value))
      return true;
    return false;
  }

  function clean(value: any): any {
    if (Array.isArray(value)) {
      const cleaned = value
        .filter((item) => !shouldRemove(item))
        .map((item) => clean(item))
        .filter((item) => {
          if (Array.isArray(item) && item.length === 0) return false;
          if (
            item !== null &&
            typeof item === 'object' &&
            !Array.isArray(item) &&
            Object.keys(item).length === 0
          )
            return false;
          return true;
        });
      return cleaned;
    }

    if (value !== null && typeof value === 'object') {
      const cleaned: Record<string, any> = {};
      for (const key of Object.keys(value)) {
        const propValue = value[key];
        if (shouldRemove(propValue)) continue;
        const cleanedValue = clean(propValue);
        if (Array.isArray(cleanedValue) && cleanedValue.length === 0) continue;
        if (
          cleanedValue !== null &&
          typeof cleanedValue === 'object' &&
          !Array.isArray(cleanedValue) &&
          Object.keys(cleanedValue).length === 0
        )
          continue;
        cleaned[key] = cleanedValue;
      }
      return cleaned;
    }

    return value;
  }

  return clean(obj);
}

export const dummyRawScrapedDataObj = {
  property_owner: {
    name: 'RUDKO, FRANCES HOWELL',
    mailing_address: `3000 N MARKET AVE STE B 
                                                FAYETTEVILLE, AR 72703-3507`,
    owner_type: '(CI) Comm. Impr.',
    tax_district: '(011) FAYETTEVILLE SCH, FAY',
    millage_rate: '57.10',
    extra_fields: {},
  },
  property_info: {
    physical_address: '3000  N MARKET  AVE',
    subdivision: 'COLLEGE MARKET ADD',
    block_lot: 'N/A / 001',
    s_t_r: '35-17-30',
    size_acres: 'N/A',
    legal: 'N/A',
    extra_fields: {},
  },
  market_and_assessed_values: {
    land: {
      estimated_market_value: '288,950',
      full_accessed_20_percent_market_value: '57,790',
      taxable_value: '57,790',
    },
    building: {
      estimated_market_value: '901,050',
      full_accessed_20_percent_market_value: '180,210',
      taxable_value: '180,210',
    },
    total: {
      estimated_market_value: '1,190,000',
      full_accessed_20_percent_market_value: '238,000',
      taxable_value: '238,000',
    },
  },
  taxes: {
    note: `Note: Tax amounts are estimates only. Contact the 
                county/parish tax collector for exact amounts.`,
    homestead_credit: '0',
    estimated_taxes: '13,590',
    extra_fields: {},
  },
  land: {
    land_use: 'N/A',
    size: '30904.000 Sq.Ft',
    extra_fields: {},
  },
  deed_transfers: [
    {
      deed_date: '4/4/2011',
      book: '2011',
      page: '9537',
      deed_type: 'Redem Deed',
      stamps: 'N/A',
      est_sale: 'N/A',
      grantee: 'RUDKO, FRANCES HOWELL;',
      code: 'N/A',
      type: 'Improved',
    },
    {
      deed_date: '8/30/2007',
      book: '2007',
      page: '33852',
      deed_type: 'Redem Deed',
      stamps: 'N/A',
      est_sale: 'N/A',
      grantee: 'RUDKO, FRANCES HOWELL',
      code: 'N/A',
      type: 'N/A',
    },
    {
      deed_date: '6/12/1987',
      book: '1229',
      page: '316',
      deed_type: 'Warr. Deed',
      stamps: '0.00',
      est_sale: '$0',
      grantee: 'RUDKO, FRANCES HOWELL',
      code: 'N/A',
      type: 'N/A',
    },
    {
      deed_date: '5/14/1985',
      book: '1149',
      page: '533',
      deed_type: 'Quit Claim',
      stamps: '0.00',
      est_sale: '$0',
      grantee: 'RUDKO, FRANCES H',
      code: 'N/A',
      type: 'Improved',
    },
  ],
  structure_details: {
    business_name: 'Rolling Hills Professional Bldg',
    number_of_units: '5',
    total_floor_area: '5786',
    site_work: 'Prep;',
    floor_cover: 'N/A',
    foundation: 'N/A',
    ceilings: '01',
    floor_structure: 'N/A',
    interior_finish: 'N/A',
    structure_frame: 'MasonPil',
    insulation: 'N/A',
    exterior_walls: 'N/A, Pilaster',
    appliances: '00',
    ext_wall_load: 'LoadBear',
    plumbing: `Lavatory  
Water.Cl  
WaterHtr`,
    roof_structure: 'N/A',
    electrical: `Avg.B  
Qual.2`,
    roof_cover: 'N/A',
    misc: `02  
08  
  
09  
01`,
    extra_fields: {},
  },
  building_data: {
    age_yc: '1976',
    condition: 'Good',
    effective_age: '28',
    stories: '1',
    grade: 'C3',
    avg_floor_area: '5786',
    common_wall: 'N/A',
    avg_perimeter: '452',
    total_floor_area: '5786',
    no_floors: '1',
    total_height: '10',
    avg_floor_height: '10',
    unit_multiplier: '1',
    primary_occupancy: 'Office Buildings - Comm. (70%)',
    primary_heating_cooling: 'WrmCl Air (100%)',
    secondary_occupancy: 'Office Buildings - Medical (30%)',
    secondary_heating_cooling: 'N/A',
    extra_fields: {},
  },
  outbuildings_and_yard_improvements: [
    {
      item: 'Canopies',
      type: 'WOOD',
      size_dim: '968',
      unit_multi: 'N/A',
      quality: 'N/A',
      age: 'N/A',
    },
    {
      item: 'Fence, Metal',
      type: 'WIRON4',
      size_dim: '180',
      unit_multi: 'N/A',
      quality: 'N/A',
      age: 'N/A',
    },
    {
      item: 'Paving',
      type: 'CONC',
      size_dim: '10000',
      unit_multi: 'N/A',
      quality: 'N/A',
      age: 'N/A',
    },
    {
      item: 'Paving',
      type: 'CONCAG',
      size_dim: '968',
      unit_multi: 'N/A',
      quality: 'N/A',
      age: 'N/A',
    },
    {
      item: 'Retaining Wall',
      type: 'CONCBR',
      size_dim: '4 x 198',
      unit_multi: 'N/A',
      quality: 'N/A',
      age: 'N/A',
    },
    {
      item: 'SIGN',
      type: 'NCV',
      size_dim: 'N/A',
      unit_multi: 'N/A',
      quality: 'N/A',
      age: 'N/A',
    },
    {
      item: 'Signs, Metal Painted',
      type: 'SFACE',
      size_dim: '12',
      unit_multi: '2',
      quality: 'N/A',
      age: 'N/A',
    },
    {
      item: 'Walls, Masonry',
      type: 'N/A',
      size_dim: 'N/A',
      unit_multi: 'N/A',
      quality: 'N/A',
      age: 'N/A',
    },
    {
      item: 'DUMPST',
      type: 'N/A',
      size_dim: 'N/A',
      unit_multi: 'N/A',
      quality: 'N/A',
      age: 'N/A',
    },
  ],
  reappraisal_value_history: [
    {
      tax_year: '2025',
      total_value: '1,190,000.00',
      total_assessed: '224,978.00',
    },
    {
      tax_year: '2024',
      total_value: '1,190,000.00',
      total_assessed: '207,696.00',
    },
    {
      tax_year: '2023',
      total_value: '1,190,000.00',
      total_assessed: '190,414.00',
    },
    {
      tax_year: '2022',
      total_value: '942,200.00',
      total_assessed: '172,822.00',
    },
    {
      tax_year: '2021',
      total_value: '942,200.00',
      total_assessed: '159,528.00',
    },
    {
      tax_year: '2020',
      total_value: '942,200.00',
      total_assessed: '146,234.00',
    },
    {
      tax_year: '2019',
      total_value: '664,700.00',
      total_assessed: '132,940.00',
    },
    {
      tax_year: '2018',
      total_value: '664,700.00',
      total_assessed: '132,940.00',
    },
    {
      tax_year: '2017',
      total_value: '664,700.00',
      total_assessed: '132,940.00',
    },
    {
      tax_year: '2016',
      total_value: '664,700.00',
      total_assessed: '132,940.00',
    },
    {
      tax_year: '2015',
      total_value: '664,700.00',
      total_assessed: '132,940.00',
    },
  ],
};
