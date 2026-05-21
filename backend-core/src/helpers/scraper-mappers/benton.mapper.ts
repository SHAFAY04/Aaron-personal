/**
 * Deterministic mapper for Benton County scraper data.
 *
 * Maps the known BentonScrapedDataDTO JSON structure into the
 * PropertyDetailResponseV2 field groups + webData for excess information.
 */

const NA_VALUES = new Set(['', 'N/A', 'n/a', 'null', 'undefined', 'None']);

function val(v: any): string | undefined {
  if (v == null) return undefined;
  const s = String(v).trim();
  return NA_VALUES.has(s) ? undefined : s || undefined;
}

function fmtCurrency(raw: string | undefined): string | undefined {
  if (!raw) return undefined;
  const num = Number(raw.replace(/[$,]/g, ''));
  if (isNaN(num)) return undefined;
  return `$${num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function fmtNumber(raw: string | undefined): string | undefined {
  if (!raw) return undefined;
  const num = Number(raw.replace(/[,]/g, ''));
  if (isNaN(num)) return undefined;
  return num.toLocaleString('en-US');
}

function fmtDate(raw: string | undefined): string | undefined {
  if (!raw) return undefined;
  const d = new Date(raw);
  if (isNaN(d.getTime())) return undefined;
  return d.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: '2-digit',
  });
}

export function mapBentonScraperData(raw: any): Record<string, any> {
  const basicRaw = raw?.basic_info;
  const valuation = raw?.valuation_information;
  const salesHistory: any[] = raw?.sales_history ?? [];
  const landDivisions: any[] = raw?.land_divisions ?? [];
  const firstLandDivision = landDivisions.length > 0 ? landDivisions[0] : null;
  const residential = raw?.residential_improvements;

  const core: Record<string, any> = {};

  // --- basicInfo ---
  const basicInfo: Record<string, any> = {};
  if (val(basicRaw?.parcel_number))
    basicInfo.parcelId = val(basicRaw.parcel_number);
  if (val(residential?.occupancy_type))
    basicInfo.occupancy = val(residential.occupancy_type);
  if (val(residential?.year_built))
    basicInfo.yearBuilt = val(residential.year_built);
  if (val(residential?.living_area_total_square_feet))
    basicInfo.buildingArea = fmtNumber(
      val(residential.living_area_total_square_feet),
    );
  if (val(firstLandDivision?.land_type))
    basicInfo.propertyType = val(firstLandDivision.land_type);
  if (val(basicRaw?.total_acres))
    basicInfo.siteArea = `${val(basicRaw.total_acres)} acres`;
  if (Object.keys(basicInfo).length > 0) core.basicInfo = basicInfo;

  // --- location ---
  const location: Record<string, any> = {};
  if (val(basicRaw?.property_address))
    location.address = val(basicRaw.property_address);
  if (val(basicRaw?.county_name)) location.county = val(basicRaw.county_name);
  if (val(basicRaw?.legal_description))
    location.legalDescription = val(basicRaw.legal_description);
  if (Object.keys(location).length > 0) core.location = location;

  // --- lotInformation ---
  const lotInfo: Record<string, any> = {};
  if (landDivisions.length > 0) {
    if (val(firstLandDivision?.front_width)) {
      lotInfo.lotWidth = `${val(firstLandDivision.front_width)} ft`;
      lotInfo.frontage = lotInfo.lotWidth;
    }
    if (val(firstLandDivision?.depth_1))
      lotInfo.lotDepth = `${val(firstLandDivision.depth_1)} ft`;
  }
  if (Object.keys(lotInfo).length > 0) core.lotInformation = lotInfo;

  // --- zoningInformation ---
  const zoning: Record<string, any> = {};
  if (Object.keys(zoning).length > 0) core.zoningInformation = zoning;

  // --- assessmentAndTaxInformation ---
  const tax: Record<string, any> = {};
  if (val(valuation?.land_assessed))
    tax.landValue = fmtCurrency(val(valuation.land_assessed));
  if (val(valuation?.land_appraised))
    tax.marketLandValue = fmtCurrency(val(valuation.land_appraised));
  if (val(valuation?.improvements_assessed))
    tax.buildingValue = fmtCurrency(val(valuation.improvements_assessed));
  if (val(valuation?.improvements_appraised))
    tax.marketImprovementValue = fmtCurrency(
      val(valuation.improvements_appraised),
    );
  if (val(valuation?.total_value_assessed))
    tax.totalAssessed = fmtCurrency(val(valuation.total_value_assessed));
  if (val(valuation?.total_value_appraised))
    tax.marketValue = fmtCurrency(val(valuation.total_value_appraised));
  if (val(valuation?.estimated_taxes_assessed))
    tax.taxesDue = fmtCurrency(val(valuation.estimated_taxes_assessed));
  if (val(valuation?.assessment_year))
    tax.assessmentYear = val(valuation.assessment_year);
  if (Object.keys(tax).length > 0) core.assessmentAndTaxInformation = tax;

  // --- chainOfTitle ---
  if (salesHistory.length > 0) {
    core.chainOfTitle = salesHistory
      .map((sh) => {
        const entry: Record<string, any> = {};
        if (val(sh.sold)) entry.date = fmtDate(val(sh.sold));
        if (val(sh.grantor)) entry.seller = val(sh.grantor);
        if (val(sh.grantee)) entry.buyer = val(sh.grantee);
        if (val(sh.price)) entry.price = fmtCurrency(val(sh.price));
        if (val(sh.deed_type)) entry.instrument = val(sh.deed_type);

        const book = val(sh.book);
        const page = val(sh.page);
        if (book && page) entry.source = `Book ${book}, Page ${page}`;
        else if (book) entry.source = `Book ${book}`;

        return entry;
      })
      .filter((e) => Object.keys(e).length > 0);
  }

  const result: Record<string, any> = { core };

  // --- webData (excess data) ---
  const webData: Record<string, any> = {};

  if (val(basicRaw?.homestead_parcel))
    webData['Homestead Parcel'] = val(basicRaw.homestead_parcel);
  if (val(basicRaw?.school_district))
    webData['School District'] = val(basicRaw.school_district);

  if (residential) {
    const bldg: Record<string, string> = {};
    const fields: [string, string][] = [
      ['living_area_1st_floor', '1st Floor Area'],
      ['living_area_2nd_floor', '2nd Floor Area'],
      ['living_area_total_square_feet', 'Total Living Area'],
      ['basement_unfinished', 'Basement Unfinished'],
      ['basement_finished_with_partitions', 'Basement Finished (Partitions)'],
      [
        'basement_finished_without_partitions',
        'Basement Finished (No Partitions)',
      ],
      ['basement_total_square_feet', 'Basement Total'],
      ['grade', 'Grade'],
      ['story_height', 'Story Height'],
      ['effective_age', 'Effective Age'],
      ['construction_type', 'Construction Type'],
      ['roof_type', 'Roof Type'],
      ['heat_ac', 'Heat/AC'],
      ['fireplace', 'Fireplace'],
      ['bathrooms', 'Bathrooms'],
      ['foundation_type', 'Foundation Type'],
      ['floor_type', 'Floor Type'],
    ];
    for (const [key, label] of fields) {
      const v = val(residential[key]);
      if (v) bldg[label] = v;
    }
    if (Object.keys(bldg).length > 0)
      webData['Residential Improvements'] = bldg;

    if (residential.additive_items?.length > 0) {
      const items = residential.additive_items
        .map((ai: any) => {
          const row: Record<string, string> = {};
          if (val(ai.additive_item)) row['Item'] = val(ai.additive_item)!;
          if (val(ai.quantity)) row['Quantity'] = val(ai.quantity)!;
          if (val(ai.size)) row['Size'] = val(ai.size)!;
          if (val(ai.description)) row['Description'] = val(ai.description)!;
          return Object.keys(row).length > 0 ? row : null;
        })
        .filter(Boolean);
      if (items.length > 0) webData['Additive Items'] = items;
    }

    if (residential.outbuildings_and_yards_improvements?.length > 0) {
      const items = residential.outbuildings_and_yards_improvements
        .map((ob: any) => {
          const row: Record<string, string> = {};
          if (val(ob.obyi_item)) row['Item'] = val(ob.obyi_item)!;
          if (val(ob.quantity)) row['Quantity'] = val(ob.quantity)!;
          if (val(ob.size)) row['Size'] = val(ob.size)!;
          if (val(ob.description)) row['Description'] = val(ob.description)!;
          return Object.keys(row).length > 0 ? row : null;
        })
        .filter(Boolean);
      if (items.length > 0)
        webData['Outbuildings and Yard Improvements'] = items;
    }
  }

  if (landDivisions.length > 0) {
    const items = landDivisions
      .map((ld) => {
        const row: Record<string, string> = {};
        if (val(ld.land_type)) row['Land Type'] = val(ld.land_type)!;
        if (val(ld.quantity)) row['Quantity'] = val(ld.quantity)!;
        if (val(ld.front_width)) row['Front Width'] = val(ld.front_width)!;
        if (val(ld.rear_width)) row['Rear Width'] = val(ld.rear_width)!;
        if (val(ld.depth_1)) row['Depth 1'] = val(ld.depth_1)!;
        if (val(ld.depth_2)) row['Depth 2'] = val(ld.depth_2)!;
        return Object.keys(row).length > 0 ? row : null;
      })
      .filter(Boolean);
    if (items.length > 0) webData['Land Divisions'] = items;
  }

  if (Object.keys(webData).length > 0) result.webData = webData;

  return result;
}
