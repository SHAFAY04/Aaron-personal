import { PropertyModel } from 'src/modules/property/entities/property.entity';
import { ReportDataMapConfig } from 'src/dtos/report-data-map-config.dto';
import {
  GeoJsonPolygonCoordinates,
  ParcelBoundaryMapDetailsDto,
} from 'src/dtos/parcel-boundary-map.dto';
import {
  PropertyViewData,
  PropertyViewModel,
} from 'src/modules/property/entities/property-view.entity';
import momentTz from 'moment-timezone';
import { ensurePropertyDetailCoreLayout } from '../property-detail-core-layout.helper';
import {
  BasicInfoResponse,
  DevelopmentControlsResponse,
  PermittedLandUsesResponse,
} from 'src/modules/property/property.response';
import { getChainEntries } from '../property-view-reference.helper';
import { ParcelBoundaryModel } from 'src/modules/property/entities/parcel-boundary.entity';

/** Read tagged scalar leaf `.value` (empty → N/A). Booleans and numbers stringify safely. */
function gv(
  obj: Record<string, { value?: unknown } | undefined> | null | undefined,
  key: string,
): string {
  if (!obj) return 'N/A';
  const v = obj[key]?.value;
  if (v === null || v === undefined) return 'N/A';
  if (typeof v === 'boolean') return v ? 'true' : 'false';
  if (typeof v === 'number' && !Number.isNaN(v)) return String(v);
  if (typeof v === 'string') {
    const s = v.trim();
    return s.length ? s : 'N/A';
  }
  return 'N/A';
}

export function mapParcelBoundaryMapDetails(
  parcelBoundary: ParcelBoundaryModel,
): ParcelBoundaryMapDetailsDto {
  let center_coordinates: number[];
  if (parcelBoundary?.center?.coordinates) {
    center_coordinates = parcelBoundary.center.coordinates;
  } else {
    center_coordinates = [];
  }

  let coordinates: GeoJsonPolygonCoordinates;
  if (parcelBoundary?.geometry?.coordinates) {
    coordinates = parcelBoundary.geometry.coordinates;
  } else {
    coordinates = [];
  }

  return {
    center_coordinates,
    coordinates,
  } as ParcelBoundaryMapDetailsDto;
}

function pluListItems(block: { data?: string[] } | undefined): string[] {
  if (!block?.data?.length) return [];
  return block.data.map((s) => String(s).trim()).filter((s) => s.length > 0);
}

/** Raw `.value` from a tagged leaf (booleans preserved). */
function taggedLeafValue(
  obj: Record<string, { value?: unknown } | undefined> | null | undefined,
  key: string,
): unknown {
  if (!obj) return undefined;
  return obj[key]?.value;
}

/**
 * Maps stored PLU permission to pill CSS: allowed (green), not-allowed (red), not-specified (gray).
 * Accepts boolean true/false, strings NA/N/A/true/false/Yes/No, or null.
 */
function pillFromTriState(raw: unknown, label: string) {
  if (raw === true) {
    return { label, cssClass: 'allowed', statusText: 'Permitted' };
  }
  if (raw === false) {
    return { label, cssClass: 'not-allowed', statusText: 'Not Allowed' };
  }
  if (typeof raw === 'string') {
    const t = raw.trim();
    const u = t.toUpperCase();
    if (u === 'TRUE' || u === 'YES') {
      return { label, cssClass: 'allowed', statusText: 'Permitted' };
    }
    if (u === 'FALSE' || u === 'NO') {
      return { label, cssClass: 'not-allowed', statusText: 'Not Allowed' };
    }
    if (u === 'NA' || u === 'N/A' || t === '') {
      return { label, cssClass: 'not-specified', statusText: 'Not Specified' };
    }
    if (u === 'PERMITTED') {
      return { label, cssClass: 'allowed', statusText: 'Permitted' };
    }
    if (u === 'NOT ALLOWED' || u === 'NOT_ALLOWED') {
      return { label, cssClass: 'not-allowed', statusText: 'Not Allowed' };
    }
    return { label, cssClass: 'not-specified', statusText: t };
  }
  if (raw === null || raw === undefined) {
    return { label, cssClass: 'not-specified', statusText: 'Not Specified' };
  }
  return { label, cssClass: 'not-specified', statusText: 'Not Specified' };
}

function buildPluPermissionPills(plu: PermittedLandUsesResponse | undefined) {
  const rows: Array<{ label: string; key: keyof PermittedLandUsesResponse }> = [
    { label: 'Single Family', key: 'singleFamilyPermitted' },
    { label: 'Two Family', key: 'twoFamilyPermitted' },
    { label: 'Multi Family', key: 'multiFamilyPermitted' },
    { label: 'Commercial Uses', key: 'commercialUsesPermitted' },
    { label: 'Industrial Uses', key: 'industrialUsesPermitted' },
    { label: 'ADU (Local)', key: 'aduLocalPermitted' },
    { label: 'ADU (State)', key: 'aduStatePermitted' },
    { label: 'Short Term Rentals', key: 'shortTermRentalsPermitted' },
  ];
  const rec = plu as unknown as Record<string, { value?: unknown }> | undefined;
  return rows.map(({ label, key }) =>
    pillFromTriState(taggedLeafValue(rec, key as string), label),
  );
}

function gvDev(
  dev: DevelopmentControlsResponse | undefined,
  key: keyof DevelopmentControlsResponse,
): string {
  if (!dev) return 'N/A';
  return gv(
    dev as unknown as Record<string, { value?: string }>,
    key as string,
  );
}

/** Read a plain-string field from a chain-of-title entry (Record<string, string>). */
function gvChain(
  entry: Record<string, string> | null | undefined,
  key: string,
): string {
  if (!entry) return 'N/A';
  const v = entry[key];
  if (!v || !v.trim()) return 'N/A';
  return v.trim();
}

function joinHtmlLines(parts: string[]): string {
  const cleaned = parts
    .map((p) => p.trim())
    .filter((p) => p.length > 0 && p !== 'N/A');
  return cleaned.length ? cleaned.join('<br>') : 'N/A';
}

export function deriveCurrentMlsStatus(property) {
  if (property.mlsStatus) return property.mlsStatus;
  if (property.mlsActive) return 'ACTIVE';
  if (property.mlsPending) return 'PENDING';
  if (property.mlsSold) return 'SOLD';
  if (property.mlsCancelled) return 'CANCELLED';
  if (property.mlsFailed) return 'FAILED';
  return 'OFF_MARKET'; // safer than N/A
}

export function MapToReportDataMapConfig(
  propertyView: PropertyViewModel,
  property: PropertyModel,
) {
  let result = new ReportDataMapConfig();
  const d: Record<string, any> = { ...propertyView.data };
  ensurePropertyDetailCoreLayout(d);
  const c = d.core ?? {};
  const basic = c.basicInfo;
  const loc = c.location;
  const lot = c.lotInformation;
  const zon = c.zoningInformation;
  const tax = c.assessmentAndTaxInformation;
  const mort = c.mortgageInformation;
  const chainOfTitle = getChainEntries(c.chainOfTitle);
  const comps = d.comparableListing ?? [];

  const propertyInfo = property?.propertyInfos?.[0] ?? null;
  const address = propertyInfo?.address ?? null;
  const ownerInfo = property?.ownerInfos?.[0] ?? null;
  const demographic = property?.demographics?.[0] ?? null;
  const parcelBoundary = property?.parcelBoundaries?.[0] ?? null;
  const curMortgage = property?.currentMortgages?.length
    ? property.currentMortgages[0]
    : null;

  const now = momentTz();

  // all
  result.apn_ph = gv(basic, 'parcelId');
  result.address_base_ph = gv(loc, 'address');
  result.city_ph = address?.city ?? 'N/A';
  result.state_ph = address?.state ?? 'N/A';
  result.county_ph = gv(loc, 'county');
  result.zip_ph = address?.zip ?? 'N/A';
  result.zoning_ph = gv(zon, 'zoningDistrict');
  result.lot_area_ph = gv(lot, 'lotSquareFeet');
  result.latitude_ph = gv(basic, 'latitude');
  result.longitude_ph = gv(basic, 'longitude');

  // cover page
  result.cover_pg_address_base_ph = result.address_base_ph;
  result.cover_pg_city_ph = result.city_ph;
  result.cover_pg_state_ph = result.state_ph;
  result.cover_pg_zip_ph = result.zip_ph;
  result.report_gen_date_ph = now.format('MMMM D, YYYY');

  // toc
  // <<< none >>>

  // property summary
  result.property_type_ph = gv(basic, 'propertyType');
  result.parcel_id_ph = result.apn_ph;
  result.owner_ph = gv(basic, 'owner');
  result.occupancy_ph = gv(basic, 'occupancy');
  result.site_area_ph = gv(basic, 'siteArea');
  result.building_area_ph = gv(basic, 'buildingArea');
  result.zoning_code_ph = result.zoning_ph;
  result.year_built_ph = gv(basic, 'yearBuilt');
  result.liens_ph = gv(basic, 'liens');
  result.judgements_ph = gv(basic, 'judgments');
  result.summary_county_ph = result.county_ph;
  result.current_mls_status_ph = gv(basic, 'currentMlsStatus');

  // highlights
  // result.highlights_ph is being handled at OpenAI Mapping

  // location profile
  result.location_address_base_ph = result.address_base_ph;
  result.location_city_ph = result.city_ph;
  result.location_state_ph = result.state_ph;
  result.location_zip_ph = result.zip_ph;
  result.location_county_ph = result.county_ph;
  result.census_tract_ph = gv(loc, 'censusTract');
  result.census_block_ph = gv(loc, 'censusBlock');
  result.legal_description_ph = gv(loc, 'legalDescription');
  result.nearby_landmarks_ph = gv(loc, 'nearbyLandmarks');

  // land profile
  result.lot_size_ph = gv(lot, 'lotSize');
  result.lot_square_feet_ph = result.lot_area_ph;
  result.lot_width_feet_ph = gv(lot, 'lotWidth');
  result.lot_depth_feet_ph = gv(lot, 'lotDepth');
  result.frontage_feet_ph = gv(lot, 'frontage');
  result.elevation_feet_ph = gv(lot, 'elevation');
  result.floodplain_ph = gv(lot, 'floodplain');

  // zoning
  result.zoning_district_ph = result.zoning_ph;
  result.land_use_ph = gv(zon, 'landUse');
  result.property_use_ph = gv(zon, 'propertyUse');
  result.front_setback_ph = gv(zon, 'frontSetback');
  result.parking_ph = gv(zon, 'parking');
  result.zoning_apn_ph = result.apn_ph;
  result.property_class_ph = gv(zon, 'propertyClass');

  // assessed value
  result.assessment_year_ph = gv(tax, 'assessmentYear');
  result.land_value_ph = gv(tax, 'landValue');
  result.building_value_ph = gv(tax, 'buildingValue');
  result.total_assessed_ph = gv(tax, 'totalAssessed');
  result.market_value_ph = gv(tax, 'marketValue');
  result.taxes_due_ph = gv(tax, 'taxesDue');
  result.tax_year_ph = gv(tax, 'taxYear');
  result.market_land_value_ph = gv(tax, 'marketLandValue');
  result.market_improvement_value_ph = gv(tax, 'marketImprovementValue');

  // mortgage information
  result.current_mortgage_balance_ph = gv(mort, 'currentMortgageBalance');
  result.mortgage_holder_ph = gv(mort, 'mortgageHolder');
  result.monthly_payment_ph = gv(mort, 'monthlyPayment');
  result.loan_type_ph = gv(mort, 'loanType');
  result.equity_position_pct_ph = gv(mort, 'equityPosition'); // TODO: rename to equityPositionPct
  result.estimated_equity_ph = gv(mort, 'estimatedEquity');

  // Highlights & Intelligence Summary - AI Populated (will be filled by templating method)
  result.highlights_ph = result.highlights_ph ?? 'N/A';
  result.analysis_ph = result.analysis_ph ?? 'N/A';
  result.landwise_score_ph = result.landwise_score_ph ?? 'N/A';
  result.landwise_summary_ph = result.landwise_summary_ph ?? 'N/A';

  // others
  // result.comparable_section_ph is being handled at templating method due to its complexity
  result.copyright_year_ph = now.format('YYYY');

  // Parcel Boundary / Map
  const mapDetails = mapParcelBoundaryMapDetails(parcelBoundary);
  result.center_coordinates = mapDetails.center_coordinates.reverse();
  result.coordinates = mapDetails.coordinates;

  // Sale Information (from chainOfTitle)
  const lastTx = chainOfTitle.length > 0 ? chainOfTitle[0] : null;
  if (lastTx) {
    const lastSaleSection = `
      <h3>Last Transaction Details</h3>
      <table class="data-table">
        <tbody>
          <tr>
            <td style="background: #f0f0f0; font-weight: 800; width: 25%;">Date</td>
            <td>${gvChain(lastTx, 'date')}</td>
            <td style="background: #f0f0f0; font-weight: 800; width: 25%;">Transaction Type</td>
            <td>${gvChain(lastTx, 'transactionType')}</td>
          </tr>
          <tr>
            <td style="background: #f0f0f0; font-weight: 800; width: 25%">Price</td>
            <td>${gvChain(lastTx, 'price')}</td>
            <td style="background: #f0f0f0; font-weight: 800; width: 25%">Seller</td>
            <td>${gvChain(lastTx, 'seller')}</td>
          </tr>
          <tr>
            <td style="background: #f0f0f0; font-weight: 800; width: 25%">Buyer</td>
            <td>${gvChain(lastTx, 'buyer')}</td>
            <td style="background: #f0f0f0; font-weight: 800; width: 25%">Instrument</td>
            <td>${gvChain(lastTx, 'instrument')}</td>
          </tr>
          <tr>
            <td style="background: #f0f0f0; font-weight: 800; width: 25%">Source</td>
            <td>${gvChain(lastTx, 'source')}</td>
            <td style="background: #f0f0f0; font-weight: 800; width: 25%">Purchase Method</td>
            <td>${gvChain(lastTx, 'purchaseMethod')}</td>
          </tr>
        </tbody>
      </table>
    `;

    if (chainOfTitle.length > 1) {
      const chainOfTitleRows = chainOfTitle
        .map(
          (entry) => `
                <tr>
                  <td>${gvChain(entry, 'date')}</td>
                  <td>${gvChain(entry, 'seller')}</td>
                  <td>${gvChain(entry, 'buyer')}</td>
                  <td>${gvChain(entry, 'price')}</td>
                  <td>${gvChain(entry, 'instrument')}</td>
                  <td>${gvChain(entry, 'source')}</td>
                </tr>
              `,
        )
        .join('\n');

      const chainOfTitleSection = `
        <div class="report-cot-chain-wrap">
          <h3>Chain of Title</h3>
          <table class="data-table report-cot-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Seller</th>
                <th>Buyer</th>
                <th>Price</th>
                <th>Instrument</th>
                <th>Source</th>
              </tr>
            </thead>
            <tbody>
              ${chainOfTitleRows}
            </tbody>
          </table>
        </div>
      `;

      result.sale_section_ph = `
        ${chainOfTitleSection}
        <br />
        <div class="report-cot-last-tx">
        ${lastSaleSection}
        </div>
      `;
    } else {
      result.sale_section_ph = `
        <div class="report-cot-last-tx">
        ${lastSaleSection}
        </div>
      `;
    }
  }

  // Comparable Properties Section
  const fmtNumber = (val: any) => {
    const num = Number(val);
    return !isNaN(num) && val != null && val !== ''
      ? num.toLocaleString('en-US')
      : 'N/A';
  };
  const fmtCurrency = (val: any) => {
    const num = Number(val);
    return !isNaN(num) && val != null && val !== '' && num !== 0
      ? `$${num.toLocaleString('en-US')}`
      : 'N/A';
  };
  const fmtPsf = (val: any) => {
    const num = Number(val);
    return !isNaN(num) && val != null && val !== '' && num !== 0
      ? `$${num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
      : 'N/A';
  };
  const fmtDate = (val: any) => {
    if (!val || val === 'N/A') return 'N/A';
    const parsed = new Date(val);
    if (isNaN(parsed.getTime())) return 'N/A';
    return momentTz(parsed).format('MMM YYYY');
  };

  const subjectRow = `
    <tr class="subj-row">
      <td><span class="td-tag">Subject</span></td>
      <td>${gv(loc, 'address')}</td>
      <td>${(() => {
        const pu = gv(zon, 'propertyUse');
        return pu !== 'N/A' ? pu : gv(basic, 'propertyType');
      })()}</td>
      <td>${fmtNumber(basic?.buildingArea?.value)}</td>
      <td>${gv(basic, 'yearBuilt')}</td>
      <td>${fmtDate(lastTx?.date)}</td>
      <td>${fmtCurrency(lastTx?.price)}</td>
      <!-- <td class="td-psf">${'N/A'}</td> -->
    </tr>`;

  if (comps.length > 0) {
    const compRows = comps
      .map(
        (comp, idx) => `
    <tr>
      <td><span class="td-tag">Comp ${String(idx + 1).padStart(2, '0')}</span></td>
      <td>${comp.address ?? 'N/A'}</td>
      <td>${comp.type ?? 'N/A'}</td>
      <td>${fmtNumber(comp.buildingArea)}</td>
      <td>${comp.yearBuilt ?? 'N/A'}</td>
      <td>${fmtDate(comp.saleDate)}</td>
      <td>${fmtCurrency(comp.salePrice)}</td>
      <!-- <td class="td-psf">${fmtPsf(comp.pricePerSF)}</td> -->
    </tr>`,
      )
      .join('\n');

    result.comparable_section_ph = `
  <div class="page">
    <div class="page-header">
      <h3>SWOT & Comparable Property Analysis</h3>
      <div class="parcel-id">APN: ${result.apn_ph}</div>
    </div>
    <div class="content-page">
    <h3 style="margin-bottom: 20px">Comparable Property Analysis</h3>
    <div class="c3-comps">
    <table class="c3-tbl">
      <thead>
        <tr>
          <th>ID</th>
          <th>Address</th>
          <th>Type</th>
          <th>Bldg SF</th>
          <th>Yr Built</th>
          <th>Sale Date</th>
          <th>Sale Price</th>
          <!-- <th style="text-align:right;">$ / SF</th> -->
        </tr>
      </thead>
      <tbody>
        ${subjectRow}
        ${compRows}
      </tbody>
    </table>
    </div>
    </div>
    <div class="page-footer">
      <div class="left">LANDWISE NWA | Professional Parcel Intelligence</div>
      <div class="center">www.landwisenwa.com | support@landwisenwa.com</div>
      <div class="right">Page 7</div>
    </div>
  </div>`;
  } else {
    result.comparable_section_ph = '';
  }

  const plu = c.permittedLandUses as PermittedLandUsesResponse | undefined;
  const dev = c.developmentControls as DevelopmentControlsResponse | undefined;

  result.zoneomics_plu_present = plu != null;
  result.zoneomics_dev_present = dev != null;

  result.plu_as_of_right_items = pluListItems(plu?.asOfRight);
  result.plu_conditional_uses_items = pluListItems(plu?.conditionalUses);
  result.plu_prohibited_items = pluListItems(plu?.prohibited);
  result.plu_has_prohibited = result.plu_prohibited_items.length > 0;
  result.plu_permission_pills = buildPluPermissionPills(plu);

  const minLand = gvDev(dev, 'minLandscapedSpacePercentage');
  const openSp = gvDev(dev, 'openSpacePercentage');
  const privOpen = gvDev(dev, 'privateOpenSpacePercentage');
  result.dev_landscaped_open_space_ph = joinHtmlLines([
    minLand !== 'N/A' ? `Min landscaped: ${minLand}` : '',
    openSp !== 'N/A' ? `Open space: ${openSp}` : '',
    privOpen !== 'N/A' ? `Private open space: ${privOpen}` : '',
  ]);

  const lotArea = gvDev(dev, 'minimumLotAreaSqFt');
  const hillLotArea = gvDev(dev, 'hillsideOverlayDistrictLotAreaMinimumSqFt');
  result.dev_minimum_lot_area_ph = joinHtmlLines([
    lotArea !== 'N/A' ? lotArea : '',
    hillLotArea !== 'N/A'
      ? `Hillside overlay min lot area: ${hillLotArea}`
      : '',
  ]);

  const lotW = gvDev(dev, 'minimumLotWidthFt');
  const hillW = gvDev(dev, 'hillsideOverlayDistrictLotMinimumWidthFt');
  result.dev_minimum_lot_width_ph = joinHtmlLines([
    lotW !== 'N/A' ? lotW : '',
    hillW !== 'N/A' ? `Hillside overlay min lot width: ${hillW}` : '',
  ]);

  const sideStd = gvDev(dev, 'minimumSideSetbackFt');
  const sy1 = gvDev(dev, 'minSideYardAtLeastOneFt');
  const syB = gvDev(dev, 'minSideYardBothFt');
  result.dev_side_setback_ph = joinHtmlLines([
    sideStd !== 'N/A' ? `Standard: ${sideStd}` : '',
    sy1 !== 'N/A' ? `Min side yard (at least one ft): ${sy1}` : '',
    syB !== 'N/A' ? `Min side yard (both ft): ${syB}` : '',
  ]);

  const maxCov = gvDev(dev, 'maxCoverage');
  const minBldg = gvDev(dev, 'minimumBuildingAreaSqFt');
  result.dev_building_coverage_rule_ph = joinHtmlLines([
    maxCov !== 'N/A' ? `Max coverage: ${maxCov}` : '',
    minBldg !== 'N/A' ? `Minimum building area: ${minBldg}` : '',
  ]);

  result.dev_max_far_ph = gvDev(dev, 'maxFar');
  result.dev_max_density_ph = gvDev(dev, 'maxDensityDuPerAcre');
  result.dev_max_coverage_ph = gvDev(dev, 'maxCoverage');
  result.dev_max_height_ph = gvDev(dev, 'maximumBuildingHeightFt');
  result.dev_impervious_coverage_ph = gvDev(
    dev,
    'maxImperviousCoveragePercentage',
  );
  result.dev_front_setback_ph = gvDev(dev, 'minimumFrontSetbackFt');
  result.dev_rear_setback_ph = gvDev(dev, 'minimumRearSetbackFt');
  result.dev_street_frontage_ph = gvDev(dev, 'minimumBuildableStreetFrontage');

  result.swot_section_ph = '';
  result.permitted_land_uses_section_ph = '';
  result.development_controls_section_ph = '';

  return result;
}
