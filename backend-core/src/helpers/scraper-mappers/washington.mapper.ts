/**
 * Deterministic mapper for Washington County (actdatascout.com) scraper data.
 *
 * Maps the known WashingtonScrapedDataDTO JSON structure into the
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

function parseSqFt(raw: string | undefined): string | undefined {
  if (!raw) return undefined;
  const match = raw.replace(/,/g, '').match(/([\d.]+)/);
  if (!match) return undefined;
  return String(Math.round(Number(match[1])));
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

function cleanWebDataObject(obj: any): Record<string, string> | undefined {
  if (!obj || typeof obj !== 'object') return undefined;
  const result: Record<string, string> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (k === 'extra_fields') continue;
    const s = val(v as any);
    if (s) {
      const label = k
        .replace(/_/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase());
      result[label] = s;
    }
  }
  return Object.keys(result).length > 0 ? result : undefined;
}

export function mapWashingtonScraperData(raw: any): Record<string, any> {
  const owner = raw?.property_owner;
  const info = raw?.property_info;
  const mav = raw?.market_and_assessed_values;
  const taxes = raw?.taxes;
  const land = raw?.land;
  const building = raw?.building_data;
  const deedTransfers: any[] = raw?.deed_transfers ?? [];
  const structure = raw?.structure_details;
  const outbuildings: any[] = raw?.outbuildings_and_yard_improvements ?? [];
  const reappraisalHistory: any[] = raw?.reappraisal_value_history ?? [];

  const core: Record<string, any> = {};

  // --- basicInfo ---
  const basicInfo: Record<string, any> = {};
  if (val(owner?.name)) basicInfo.owner = val(owner.name);
  if (val(owner?.owner_type)) basicInfo.propertyType = val(owner.owner_type);
  if (val(building?.age_yc)) basicInfo.yearBuilt = val(building.age_yc);
  if (val(building?.total_floor_area))
    basicInfo.buildingArea = fmtNumber(val(building.total_floor_area));
  const acres = val(info?.size_acres);
  const sqft = parseSqFt(val(land?.size));
  if (acres && sqft) {
    basicInfo.siteArea = `${acres} acres (${Number(sqft).toLocaleString('en-US')} sqft)`;
  } else if (acres) {
    basicInfo.siteArea = `${acres} acres`;
  } else if (sqft) {
    basicInfo.siteArea = `${Number(sqft).toLocaleString('en-US')} sqft`;
  }
  if (Object.keys(basicInfo).length > 0) core.basicInfo = basicInfo;

  // --- location ---
  const location: Record<string, any> = {};
  if (val(info?.physical_address)) location.address = val(info.physical_address);
  if (val(info?.legal)) location.legalDescription = val(info.legal);
  if (Object.keys(location).length > 0) core.location = location;

  // --- lotInformation ---
  const lotInfo: Record<string, any> = {};
  if (Object.keys(lotInfo).length > 0) core.lotInformation = lotInfo;

  // --- assessmentAndTaxInformation ---
  const tax: Record<string, any> = {};
  if (val(mav?.land?.full_accessed_20_percent_market_value))
    tax.landValue = fmtCurrency(val(mav.land.full_accessed_20_percent_market_value));
  if (val(mav?.land?.estimated_market_value))
    tax.marketLandValue = fmtCurrency(val(mav.land.estimated_market_value));
  if (val(mav?.building?.full_accessed_20_percent_market_value))
    tax.buildingValue = fmtCurrency(val(mav.building.full_accessed_20_percent_market_value));
  if (val(mav?.building?.estimated_market_value))
    tax.marketImprovementValue = fmtCurrency(
      val(mav.building.estimated_market_value),
    );
  if (val(mav?.total?.full_accessed_20_percent_market_value))
    tax.totalAssessed = fmtCurrency(val(mav.total.full_accessed_20_percent_market_value));
  if (val(mav?.total?.estimated_market_value))
    tax.marketValue = fmtCurrency(val(mav.total.estimated_market_value));
  if (val(mav?.land?.taxable_value))
    tax.taxableLandValue = fmtCurrency(val(mav.land.taxable_value));
  if (val(mav?.building?.taxable_value))
    tax.taxableBuildingValue = fmtCurrency(val(mav.building.taxable_value));
  if (val(mav?.total?.taxable_value))
    tax.taxableTotalValue = fmtCurrency(val(mav.total.taxable_value));
  if (val(taxes?.estimated_taxes))
    tax.taxesDue = fmtCurrency(val(taxes.estimated_taxes));
  if (Object.keys(tax).length > 0) core.assessmentAndTaxInformation = tax;

  // --- chainOfTitle ---
  if (deedTransfers.length > 0) {
    core.chainOfTitle = deedTransfers
      .map((dt) => {
        const entry: Record<string, any> = {};
        if (val(dt.deed_date)) entry.date = fmtDate(val(dt.deed_date));
        if (val(dt.grantee)) entry.buyer = val(dt.grantee)!.replace(/;+$/, '');
        if (val(dt.est_sale)) entry.price = fmtCurrency(val(dt.est_sale));
        if (val(dt.deed_type)) entry.instrument = val(dt.deed_type);

        const book = val(dt.book);
        const page = val(dt.page);
        if (book && page) entry.source = `Book ${book}, Page ${page}`;
        else if (book) entry.source = `Book ${book}`;

        if (val(dt.type)) entry.transactionType = val(dt.type);
        return entry;
      })
      .filter((e) => Object.keys(e).length > 0);
  }

  const result: Record<string, any> = { core };

  // --- webData (excess data that doesn't map to known groups) ---
  const webData: Record<string, any> = {};

  const ownerExtra: Record<string, string> = {};
  if (val(owner?.mailing_address)) ownerExtra['Mailing Address'] = val(owner.mailing_address)!;
  if (val(owner?.tax_district)) ownerExtra['Tax District'] = val(owner.tax_district)!;
  if (val(owner?.millage_rate)) ownerExtra['Millage Rate'] = val(owner.millage_rate)!;
  if (Object.keys(ownerExtra).length > 0) webData['Property Owner'] = ownerExtra;

  const infoExtra: Record<string, string> = {};
  if (val(info?.subdivision)) infoExtra['Subdivision'] = val(info.subdivision)!;
  if (val(info?.block_lot)) infoExtra['Block / Lot'] = val(info.block_lot)!;
  if (val(info?.s_t_r)) infoExtra['S-T-R'] = val(info.s_t_r)!;
  if (Object.keys(infoExtra).length > 0) webData['Property Info'] = infoExtra;

  const structureClean = cleanWebDataObject(structure);
  if (structureClean) webData['Structure Details'] = structureClean;

  const buildingClean = cleanWebDataObject(building);
  if (buildingClean) webData['Building Data'] = buildingClean;

  if (outbuildings.length > 0) {
    const cleaned = outbuildings
      .map((ob) => {
        const row: Record<string, string> = {};
        if (val(ob.item)) row['Item'] = val(ob.item)!;
        if (val(ob.type)) row['Type'] = val(ob.type)!;
        if (val(ob.size_dim)) row['Size Dim'] = val(ob.size_dim)!;
        if (val(ob.unit_multi)) row['Unit Multi'] = val(ob.unit_multi)!;
        if (val(ob.quality)) row['Quality'] = val(ob.quality)!;
        if (val(ob.age)) row['Age'] = val(ob.age)!;
        return Object.keys(row).length > 0 ? row : null;
      })
      .filter(Boolean);
    if (cleaned.length > 0)
      webData['Outbuildings and Yard Improvements'] = cleaned;
  }

  if (reappraisalHistory.length > 0) {
    const cleaned = reappraisalHistory
      .map((rv) => {
        const row: Record<string, string> = {};
        if (val(rv.tax_year)) row['Tax Year'] = val(rv.tax_year)!;
        if (val(rv.total_value))
          row['Total Value'] = fmtCurrency(val(rv.total_value)) ?? val(rv.total_value)!;
        if (val(rv.total_assessed))
          row['Total Assessed'] = fmtCurrency(val(rv.total_assessed)) ?? val(rv.total_assessed)!;
        return Object.keys(row).length > 0 ? row : null;
      })
      .filter(Boolean);
    if (cleaned.length > 0)
      webData['Reappraisal Value History'] = cleaned;
  }

  if (Object.keys(webData).length > 0) result.webData = webData;

  return result;
}
