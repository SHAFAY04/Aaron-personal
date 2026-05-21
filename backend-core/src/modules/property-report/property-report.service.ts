import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PuppeteerPdfService } from '../puppeteer-pdf/puppeteer-pdf.service';
import { PropertyRequest } from '../property/property.request';
import {
  ReportGenRequest,
  ReportListingRequest,
  ReportListingSortBy,
  SaveReportRequest,
} from './dtos/property-report.dto';
import { SortDirection } from '../base/base.request';
import { REPORT_CONFIG } from 'src/constants/report.constant';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import {
  MapToPropertyListingWithPaginationResponse,
  MapToPropertyReportListingResponse,
  MapToReportDataMapConfig,
} from 'src/helpers/mapping.helper';
import { OpenaiManagerService } from '../openai-manager/openai-manager.service';
import momentTz from 'moment-timezone';
import {
  PropertyReportModel,
  ReportStatusEnum,
} from './entities/property-report.entity';
import { PropertyViewModel } from '../property/entities/property-view.entity';
import { PropertyComparableModel } from '../property-comparable/entities/property-comparable.entity';
import { PropertySwotModel } from '../property-swot/entities/property-swot.entity';
import { PropertyModel } from '../property/entities/property.entity';
import { PropertyHelperService } from '../property-helper/property-helper.service';
import { PropertyComparableService } from '../property-comparable/property-comparable.service';
import { ComparableListingByPropertyRequest } from '../property-comparable/dtos/property-comparable.request.dto';
import { ReportDataMapConfig } from 'src/dtos/report-data-map-config.dto';

@Injectable()
export class PropertyReportService {
  constructor(
    @InjectRepository(PropertyReportModel)
    private _propertyReportModelRepository: Repository<PropertyReportModel>,
    @InjectRepository(PropertyViewModel)
    private _propertyViewModelRepository: Repository<PropertyViewModel>,
    @InjectRepository(PropertyComparableModel)
    private _propertyComparableModelRepository: Repository<PropertyComparableModel>,
    @InjectRepository(PropertySwotModel)
    private _propertySwotModelRepository: Repository<PropertySwotModel>,
    private readonly _propertyHelperService: PropertyHelperService,
    private readonly _propertyComparableService: PropertyComparableService,
    private readonly _puppeteerPdfService: PuppeteerPdfService,
    private readonly _openaiManagerService: OpenaiManagerService,
  ) {}

  async reportView(payload: ReportGenRequest) {
    if (!payload.propertyId) {
      throw new BadRequestException('propertyId is required');
    }

    const report = await this._propertyReportModelRepository.findOne({
      where: {
        propertyId: payload.propertyId,
      },
    });

    const propertyView = await this._propertyViewModelRepository.findOne({
      where: { propertyId: payload.propertyId },
    });
    if (!propertyView)
      throw new NotFoundException('No existing propertyView found!');

    let propertyComparable =
      await this._propertyComparableModelRepository.findOne({
        where: { propertyId: payload.propertyId },
        order: { updatedAt: 'DESC' },
      });
    let propertySwot = await this._propertySwotModelRepository.findOne({
      where: { propertyId: payload.propertyId },
    });
    if (
      !!report &&
      !!report.htmlContent &&
      report.updatedAt?.valueOf() > propertyView.updatedAt?.valueOf() &&
      report.updatedAt?.valueOf() >
        (propertyComparable?.updatedAt?.valueOf() ?? 0) &&
      report.updatedAt?.valueOf() > (propertySwot?.updatedAt?.valueOf() ?? 0)
    ) {
      console.log(
        `reportView: returning CACHED report (report.updatedAt=${String(report.updatedAt)} > propertyView.updatedAt=${String(propertyView.updatedAt)})`,
      );
      return report.htmlContent;
    }

    console.log(
      `reportView: REGENERATING report (report.updatedAt=${String(report?.updatedAt ?? 'none')}, propertyView.updatedAt=${String(propertyView.updatedAt)})`,
    );

    const property = await this._propertyHelperService.fetchPropertyDataV2(
      { propertyId: payload.propertyId } as PropertyRequest,
      true,
    );

    // 2. Validate report type
    const reportConfig = REPORT_CONFIG[payload.reportType];
    if (!reportConfig) throw new ConflictException('Invalid report type');

    // 3. Gen html with template
    let templateData = await this.propertyDataTemplating(
      propertyView,
      property,
    );
    const html = await this._puppeteerPdfService.renderTemplateFile(
      reportConfig.templatePath,
      templateData,
    );
    const propertyReport = await this.savePropertyReport(
      html,
      propertyView.propertyId,
      report?.id ?? null,
    );

    return html;
  }

  async reportGen(payload: ReportGenRequest) {
    if (!payload.propertyId) {
      throw new BadRequestException('propertyId is required');
    }

    const report = await this._propertyReportModelRepository.findOne({
      where: {
        propertyId: payload.propertyId,
      },
    });

    const propertyView = await this._propertyViewModelRepository.findOne({
      where: { propertyId: payload.propertyId },
    });
    if (!propertyView)
      throw new NotFoundException('No existing propertyView found!');

    let propertyComparable =
      await this._propertyComparableModelRepository.findOne({
        where: { propertyId: payload.propertyId },
        order: { updatedAt: 'DESC' },
      });
    let propertySwot = await this._propertySwotModelRepository.findOne({
      where: { propertyId: payload.propertyId },
    });

    if (
      !!report &&
      !!report.htmlContent &&
      report?.updatedAt?.valueOf() > propertyView.updatedAt?.valueOf() &&
      report.updatedAt?.valueOf() >
        (propertyComparable?.updatedAt?.valueOf() ?? 0) &&
      report.updatedAt?.valueOf() > (propertySwot?.updatedAt?.valueOf() ?? 0)
    ) {
      return this._puppeteerPdfService.htmlToPdf(report.htmlContent);
    }

    const property = await this._propertyHelperService.fetchPropertyDataV2(
      { propertyId: payload.propertyId } as PropertyRequest,
      true,
    );

    // 2. Validate report type
    const reportConfig = REPORT_CONFIG[payload.reportType];
    if (!reportConfig) throw new ConflictException('Invalid report type');

    // 3. Gen html with template
    let templateData = await this.propertyDataTemplating(
      propertyView,
      property,
    );
    const html = await this._puppeteerPdfService.renderTemplateFile(
      reportConfig.templatePath,
      templateData,
    );
    const propertyReport = await this.savePropertyReport(
      html,
      propertyView.propertyId,
      report?.id ?? null,
    );
    return this._puppeteerPdfService.htmlToPdf(html);
  }

  async propertyDataTemplating(
    propertyView: PropertyViewModel,
    property: PropertyModel,
  ) {
    let result = MapToReportDataMapConfig(propertyView, property);

    let aiData: any = {};
    try {
      aiData = await this._openaiManagerService.getReportConclusion(
        propertyView.data,
      );
      console.log(
        'OpenAI report conclusion response keys:',
        aiData ? Object.keys(aiData) : 'null',
      );
    } catch (err: any) {
      console.error('OpenAI getReportConclusion failed:', err?.message ?? err);
    }

    if (aiData && !aiData.error) {
      if (
        Array.isArray(aiData.highlights_ph) &&
        aiData.highlights_ph.length > 0
      ) {
        const listItems = aiData.highlights_ph
          .map((item) => `<li>\n${item}\n</li>`)
          .join('\n');
        result.highlights_ph = `
          <h3>Highlights</h3>
            <div class="callout-box">
              <ul class="highlights-list">
                ${listItems}
              </ul>
            </div>`;
      } else {
        console.warn(
          'OpenAI highlights_ph is not an array or empty:',
          typeof aiData.highlights_ph,
          aiData.highlights_ph,
        );
      }

      if (aiData.analysis_ph) result.analysis_ph = aiData.analysis_ph;
      if (aiData.landwise_score_ph)
        result.landwise_score_ph = aiData.landwise_score_ph;
      if (aiData.landwise_summary_ph)
        result.landwise_summary_ph = aiData.landwise_summary_ph;
    } else {
      console.warn(
        'OpenAI returned error or empty response:',
        JSON.stringify(aiData).slice(0, 500),
      );
    }

    if (result.zoneomics_plu_present) {
      result.permitted_land_uses_section_ph =
        this.buildPermittedLandUsesSection(result);
    }
    if (result.zoneomics_dev_present) {
      result.development_controls_section_ph =
        this.buildDevelopmentControlsSection(result);
    }

    //Build swot section
    const swotSection = await this.buildSwotSection(property);
    if (swotSection) {
      result.swot_section_ph = swotSection;
    }

    // Build comparable properties section (keep mapper-built fallback if no active comps)
    const freshComps = await this.buildComparableSection(property);
    if (freshComps) {
      result.comparable_section_ph = freshComps;
    }

    return result;
  }

  /** Pairs flat strings into two-column data-table rows (for Zoneomics PLU tables). */
  private pairStringsToPluTableRows(items: string[]): string {
    if (!items?.length) return '';
    const rows: string[] = [];
    for (let i = 0; i < items.length; i += 2) {
      const a = items[i];
      const b = items[i + 1];
      if (b !== undefined) rows.push(`<tr><td>${a}</td><td>${b}</td></tr>`);
      else rows.push(`<tr><td colspan="2">${a}</td></tr>`);
    }
    return rows.join('\n');
  }

  /** Call only when `result.zoneomics_plu_present` (set in report mapper). */
  private buildPermittedLandUsesSection(data: ReportDataMapConfig): string {
    const apn = data.apn_ph ?? 'N/A';
    const hasAsOfRight = (data.plu_as_of_right_items?.length ?? 0) > 0;
    const hasConditional = (data.plu_conditional_uses_items?.length ?? 0) > 0;

    const asOfRightTable = hasAsOfRight
      ? `
      <table class="data-table report-plu-splittable-table">
        <thead>
          <tr><th colspan="2" class="table-header">As of right — permitted without special approval</th></tr>
        </thead>
        <tbody>
${this.pairStringsToPluTableRows(data.plu_as_of_right_items ?? [])}
        </tbody>
      </table>`
      : '';

    const conditionalTable = hasConditional
      ? `
      <table class="data-table report-plu-splittable-table"${hasAsOfRight ? ' style="margin-top:10px"' : ''}>
        <thead>
          <tr><th colspan="2" style="background:#7a4f28;color:#fff;">Conditional use — requires conditional use permit (CUP)</th></tr>
        </thead>
        <tbody>
${this.pairStringsToPluTableRows(data.plu_conditional_uses_items ?? [])}
        </tbody>
      </table>`
      : '';

    const prohibitedTable =
      data.plu_has_prohibited && data.plu_prohibited_items?.length
        ? `
      <table class="data-table report-plu-splittable-table" style="margin-top:10px">
        <thead>
          <tr><th colspan="2" style="background:#7a1f1f;color:#fff;">Prohibited — not permitted in this district</th></tr>
        </thead>
        <tbody>
${this.pairStringsToPluTableRows(data.plu_prohibited_items)}
        </tbody>
      </table>`
        : '';

    const pills = (data.plu_permission_pills ?? [])
      .map(
        (p) => `
          <div class="perm-pill ${p.cssClass}">
            <div class="perm-pill-label">${p.label}</div>
            <div class="perm-pill-status">${p.statusText}</div>
          </div>`,
      )
      .join('');

    return `  <div class="page" data-landwise-content-split="1">
    <div class="page-header">
      <h3>Land Use & Development Regulations</h3>
      <div class="parcel-id">APN: ${apn}</div>
    </div>
    <div class="content-page">
      <h3>Permitted Land Uses</h3>
${asOfRightTable}
${conditionalTable}
${prohibitedTable}
      <div class="permissions-section" style="margin-top:30px">
        <h3>Use Permissions Summary</h3>
        <div class="section-divider"></div>
        <div class="permissions-grid">
${pills}
        </div>
      </div>
    </div>
    <div class="page-footer">
      <div class="left">LANDWISE NWA | Professional Parcel Intelligence</div>
      <div class="center">www.landwisenwa.com | support@landwisenwa.com</div>
      <div class="right"></div>
    </div>
  </div>`;
  }

  /** Call only when `result.zoneomics_dev_present` (set in report mapper). */
  private buildDevelopmentControlsSection(data: ReportDataMapConfig): string {
    const apn = data.apn_ph ?? 'N/A';

    return `   <div class="page" data-landwise-content-split="1">

    <div class="page-header">
      <h3>Land Use & Development Regulations</h3>
      <div class="parcel-id">APN: ${apn}</div>
    </div>
    <div class="content-page">
    <h3 style="margin-bottom: 20px">Development Controls</h3>

    <table class="data-table report-dev-splittable-table">
      <tbody>
        <tr>
          <td style="background:#f0f0f0;font-weight:800;width:25%">Max FAR</td>
          <td>${data.dev_max_far_ph}</td>
          <td style="background:#f0f0f0;font-weight:800;width:25%">Max Density</td>
          <td>${data.dev_max_density_ph}</td>
        </tr>

        <tr>
          <td style="background:#f0f0f0;font-weight:800;">Max Coverage</td>
          <td>${data.dev_max_coverage_ph}</td>
          <td style="background:#f0f0f0;font-weight:800;">Max Height</td>
          <td>${data.dev_max_height_ph}</td>
        </tr>

        <tr>
          <td style="background:#f0f0f0;font-weight:800;">Impervious Coverage</td>
          <td>${data.dev_impervious_coverage_ph}</td>
          <td style="background:#f0f0f0;font-weight:800;">Landscaped/Open Space</td>
          <td>${data.dev_landscaped_open_space_ph}</td>
        </tr>

        <tr>
          <td style="background:#f0f0f0;font-weight:800;">Minimum Lot Area</td>
          <td colspan="3">
            ${data.dev_minimum_lot_area_ph}
          </td>
        </tr>

        <tr>
          <td style="background:#f0f0f0;font-weight:800;">Minimum Lot Width</td>
          <td colspan="3">
            ${data.dev_minimum_lot_width_ph}
          </td>
        </tr>

        <tr>
          <td style="background:#f0f0f0;font-weight:800;">Front Setback</td>
          <td colspan="3">
            ${data.dev_front_setback_ph}
          </td>
        </tr>

        <tr>
          <td style="background:#f0f0f0;font-weight:800;">Side Setback</td>
          <td colspan="3">
            ${data.dev_side_setback_ph}
          </td>
        </tr>

        <tr>
          <td style="background:#f0f0f0;font-weight:800;">Rear Setback</td>
          <td colspan="3">
            ${data.dev_rear_setback_ph}
          </td>
        </tr>

        <tr>
          <td style="background:#f0f0f0;font-weight:800;">Street Frontage</td>
          <td colspan="3">${data.dev_street_frontage_ph}</td>
        </tr>

        <tr>
          <td style="background:#f0f0f0;font-weight:800;">Building Coverage Rule</td>
          <td colspan="3">
            ${data.dev_building_coverage_rule_ph}
          </td>
        </tr>
      </tbody>
    </table>

    </div>
    <div class="page-footer">
      <div class="left">LANDWISE NWA | Professional Parcel Intelligence</div>
      <div class="center">www.landwisenwa.com | support@landwisenwa.com</div>
      <div class="right"></div>
    </div>
  </div>`;
  }

  private async buildSwotSection(
    property: PropertyModel,
  ): Promise<string | null> {
    let swot: PropertySwotModel | null = null;
    try {
      swot = await this._propertySwotModelRepository.findOne({
        where: { propertyId: property.id },
      });
    } catch (error: any) {
      console.error('SWOT section query failed:', error.message);
    }

    if (!swot) return null;

    const buildList = (items: string[], listClass: string) =>
      items.map((item) => `            <li>${item}</li>`).join('\n');

    const apn = property.lotInfos?.[0]?.apn ?? 'N/A';

    return `
  <div class="page report-page-swot">
    <div class="page-header">
      <h3>SWOT & Comparable Property Analysis</h3>
      <div class="parcel-id">APN: ${apn}</div>
    </div>

    <div class="content-page">
      <h3>SWOT Analysis</h3>
      <div class="c3-swot-dynamic">
        <div class="c3-swot-row">
          <div class="c3-quad s">
            <div class="c3-q-head">
              <span class="c3-letter">S</span>
              <span class="c3-word">Strengths</span>
              <span class="c3-count">${swot.strengths.length} items</span>
            </div>
            <ul class="c3-list c3-list-s">
${buildList(swot.strengths, 's')}
            </ul>
          </div>
          <div class="c3-quad w">
            <div class="c3-q-head">
              <span class="c3-letter">W</span>
              <span class="c3-word">Weaknesses</span>
              <span class="c3-count">${swot.weaknesses.length} items</span>
            </div>
            <ul class="c3-list c3-list-w">
${buildList(swot.weaknesses, 'w')}
            </ul>
          </div>
        </div>
        <div class="c3-swot-row">
          <div class="c3-quad o">
            <div class="c3-q-head">
              <span class="c3-letter">O</span>
              <span class="c3-word">Opportunities</span>
              <span class="c3-count">${swot.opportunities.length} items</span>
            </div>
            <ul class="c3-list c3-list-o">
${buildList(swot.opportunities, 'o')}
            </ul>
          </div>
          <div class="c3-quad t">
            <div class="c3-q-head">
              <span class="c3-letter">T</span>
              <span class="c3-word">Threats</span>
              <span class="c3-count">${swot.threats.length} items</span>
            </div>
            <ul class="c3-list c3-list-t">
${buildList(swot.threats, 't')}
            </ul>
          </div>
        </div>
      </div>
${
  swot.summary
    ? `      <div style="padding: 10px">
        <h3>SWOT Summary</h3>
        <p>${swot.summary}</p>
      </div>`
    : ''
}
    </div>
    <div class="page-footer">
      <div class="left">LANDWISE NWA | Professional Parcel Intelligence</div>
      <div class="center">www.landwisenwa.com | support@landwisenwa.com</div>
      <div class="right">Page 7</div>
    </div>
  </div>`;
  }

  private async buildComparableSection(
    property: PropertyModel,
  ): Promise<string | null> {
    const propertyInfo = property.propertyInfos?.[0];
    const lastSale = property.lastSales?.[0];

    const fmtNumber = (val: any) => {
      const num = Number(val);
      return !isNaN(num) && val != null ? num.toLocaleString('en-US') : 'N/A';
    };
    const fmtCurrency = (val: any) => {
      const num = Number(val);
      return !isNaN(num) && val != null
        ? `$${num.toLocaleString('en-US')}`
        : 'N/A';
    };
    const fmtPsf = (val: any) => {
      const num = Number(val);
      return !isNaN(num) && val != null
        ? `$${num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
        : 'N/A';
    };
    const fmtDate = (val: any) => {
      if (!val) return 'N/A';
      const d = momentTz(val);
      return d.isValid() ? d.format('MMM YYYY') : 'N/A';
    };

    const subjectRow = `
      <tr class="subj-row">
        <td><span class="td-tag">Subject</span></td>
        <td>${propertyInfo?.address?.address ?? 'N/A'}</td>
        <td>${propertyInfo?.propertyUse ?? property.propertyType ?? 'N/A'}</td>
        <td>${fmtNumber(propertyInfo?.buildingSquareFeet)} sqft</td>
        <td>${property.lotInfos?.[0]?.zoning ?? 'N/A'}</td>
        <td>${propertyInfo?.yearBuilt ?? 'N/A'}</td>
        <td>${fmtDate(lastSale?.saleDate ?? property.lastSaleDate)}</td>
        <td>${fmtCurrency(lastSale?.saleAmount ?? property.lastSalePrice)}</td>
        <td class="td-psf">${fmtPsf(propertyInfo?.pricePerSquareFoot)}</td>
      </tr>`;

    let compRows = '';
    try {
      if (property.id) {
        const comps =
          await this._propertyComparableService.getComparableListing({
            propertyId: property.id,
          } as ComparableListingByPropertyRequest);
        const filteredComps = comps.filter((comp) => comp.isActive);

        if (!filteredComps.length) {
          return null;
        }

        compRows = filteredComps
          .map(
            (comp, idx) => `
      <tr>
        <td><span class="td-tag">Comp ${String(idx + 1).padStart(2, '0')}</span></td>
        <td>${comp.address ?? 'N/A'}</td>
        <td>${comp.type ?? 'N/A'}</td>
        <td>${comp.buildingArea}</td>
        <td>${comp.zoning ?? 'N/A'}</td>
        <td>${comp.yearBuilt ?? 'N/A'}</td>
        <td>${comp.saleDate}</td>
        <td>${comp.salePrice}</td>
        <td class="td-psf">${comp.pricePerSF}</td>
      </tr>`,
          )
          .join('\n');
      }
    } catch (error: any) {
      console.error('Comparable listing for report failed:', error.message);
    }

    if (!compRows) {
      return null;
    }

    return `
    <div class="page" data-landwise-content-split="1">
      <div class="page-header">
        <h3>SWOT & Comparable Property Analysis</h3>
        <div class="parcel-id">APN: ${property.lotInfos?.[0]?.apn ?? 'N/A'}</div>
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
              <th>Zoning</th>
              <th>Yr Built</th>
              <th>Sale Date</th>
              <th>Sale Price</th>
              <th style="text-align:right;">$ / SF</th>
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
  }

  async savePropertyReport(
    htmlContent: string,
    propertyId: number,
    id?: number | null,
  ) {
    let propertyReport = new PropertyReportModel();
    let existing: PropertyReportModel | null = null;
    if (id) {
      existing = await this._propertyReportModelRepository.findOne({
        where: { id },
      });
      propertyReport = existing ?? propertyReport;
    }

    propertyReport.htmlContent = htmlContent;
    propertyReport.propertyId = propertyId;
    // Only new rows start at v1; do not reset version when regenerating HTML for an existing report.
    if (!existing) {
      propertyReport.version = 1;
    }

    propertyReport =
      await this._propertyReportModelRepository.save(propertyReport);
    return propertyReport;
  }

  async reportListing(payload: ReportListingRequest) {
    const { status, search, size, page } = payload;
    const reportQueryBuilder =
      this._propertyReportModelRepository.createQueryBuilder('pr');

    // Only join property (many-to-one). Joining multiple property collections
    // (lotInfos × propertyInfos) multiplies SQL rows and duplicates reports in results.
    reportQueryBuilder.leftJoinAndSelect(
      'pr.property',
      'p',
      'p.deletedAt IS NULL',
    );

    if (status) {
      reportQueryBuilder.andWhere('pr.status = :status', { status });
    }

    if (search) {
      reportQueryBuilder.andWhere(
        `EXISTS (
          SELECT 1 FROM property_info pi
          INNER JOIN address a ON a.id = pi.address_id AND a.deleted_at IS NULL
          WHERE pi.property_id = p.id
            AND pi.deleted_at IS NULL
            AND a.address ILIKE :searchAddr
        )`,
        { searchAddr: `%${search}%` },
      );
    }

    const sortColumnMap: Record<ReportListingSortBy, string> = {
      [ReportListingSortBy.ID]: 'pr.id',
      [ReportListingSortBy.CREATED_AT]: 'pr.createdAt',
      [ReportListingSortBy.UPDATED_AT]: 'pr.updatedAt',
    };
    const sortColumn =
      sortColumnMap[payload.sortBy ?? ReportListingSortBy.UPDATED_AT];
    const sortDir: 'ASC' | 'DESC' =
      payload.sortOrder === SortDirection.ASC ? 'ASC' : 'DESC';

    reportQueryBuilder.orderBy(sortColumn, sortDir);

    const skip = (page - 1) * size;
    reportQueryBuilder.skip(skip).take(size);

    try {
      const [pageRows, total] = await reportQueryBuilder.getManyAndCount();
      if (!pageRows.length) {
        return await MapToPropertyListingWithPaginationResponse(
          [],
          total,
          page,
          size,
        );
      }

      const ids = pageRows.map((r) => r.id);
      const enriched = await this._propertyReportModelRepository.find({
        where: { id: In(ids) },
        relations: {
          property: {
            lotInfos: true,
            propertyInfos: { address: true },
          },
        },
        relationLoadStrategy: 'query',
      });
      const byId = new Map(enriched.map((r) => [r.id, r]));
      const ordered = ids
        .map((id) => byId.get(id))
        .filter((r): r is PropertyReportModel => r != null);

      const mappedResult = await MapToPropertyReportListingResponse(ordered);
      return await MapToPropertyListingWithPaginationResponse(
        mappedResult,
        total,
        page,
        size,
      );
    } catch (error) {
      throw new ConflictException(error);
    }
  }

  async saveReport(payload: SaveReportRequest) {
    if (!payload.propertyId) {
      throw new BadRequestException(' propertyId is required');
    }
    try {
      const report = await this._propertyReportModelRepository.findOne({
        where: { propertyId: payload.propertyId },
      });

      if (!report) throw new NotFoundException('No existing report found!');

      const previousHtml = report.htmlContent;
      report.htmlContent = payload.htmlContent;
      report.reportStatus = payload.status;
      // Bump version once per real content change so mail uses v1, then v2, not v3 from double-save.
      if (payload.htmlContent !== previousHtml) {
        report.version = (report.version ? report.version : 0) + 1;
      }

      return await this._propertyReportModelRepository.save(report);
    } catch (error) {
      throw new ConflictException(error);
    }
  }
  async softDeleteByPropertyId(propertyId: number) {
    await this._propertyReportModelRepository.softDelete({ propertyId });
  }
}
