import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Brackets, In, IsNull, Not } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsWhere, Repository } from 'typeorm';
import { ClientModel } from './entities/client.entity';
import { ClientReportDocumentModel } from './entities/client-report-document.entity';
import {
  PropertyReportModel,
  ReportStatusEnum,
} from '../property-report/entities/property-report.entity';
import { PropertyReportDocumentModel } from '../property-report-document/entities/property-report-document.entity';
import {
  MailRecipientRequest,
  MailReportToClientRequest,
} from './dtos/client-mail.dto';
import { EmailTemplateEnum } from '../mail/dtos/SendEmail.Request.dto';
import { MailService } from '../mail/mail.service';
import { PuppeteerPdfService } from '../puppeteer-pdf/puppeteer-pdf.service';
import momentTz from 'moment-timezone';
import { PropertyReportDocumentService } from '../property-report-document/property-report-document.service';
import { REPORT_CONFIG, ReportTypeEnum } from 'src/constants/report.constant';
import { getObjectBuffer, getPresignedUrl } from 'src/helpers/S3.helper';
import {
  ClientListingRequest,
  ClientListingSortBy,
} from './dtos/client-listing.request';
import { SortDirection } from 'src/modules/base/base.request';
import { deliveryRangeFromFilters } from 'src/helpers/client-listing.helper';
import {
  mapClientListingItemFromRawRow,
  mapToClientPaginatedResponse,
  mapClientReportDeliveryListingItems,
} from 'src/helpers/mappers/client.mapper';
import {
  CLIENT_REPORT_INTERNAL_MAIL_RECIPIENTS,
  normalizeEmail,
  parseExcludedEmails,
} from 'src/helpers/util.helper';

@Injectable()
export class ClientService {
  private readonly excludedEmails = parseExcludedEmails();
  private static readonly DEFAULT_REPORT_ATTACHMENT_BASE_NAME = 'report';
  private static readonly REPORT_ATTACHMENT_CONTENT_TYPE = 'application/pdf';

  constructor(
    @InjectRepository(ClientModel)
    private readonly clientRepo: Repository<ClientModel>,
    @InjectRepository(ClientReportDocumentModel)
    private readonly crdRepo: Repository<ClientReportDocumentModel>,
    @InjectRepository(PropertyReportModel)
    private readonly propertyReportRepo: Repository<PropertyReportModel>,
    @InjectRepository(PropertyReportDocumentModel)
    private readonly propertyReportDocumentRepo: Repository<PropertyReportDocumentModel>,
    private readonly mailerService: MailService,
    private readonly puppeteerPdfService: PuppeteerPdfService,
    private readonly propertyReportDocumentService: PropertyReportDocumentService,
  ) {}

  async findClientById(id: number): Promise<ClientModel | null> {
    return this.clientRepo.findOne({ where: { id } });
  }

  async upsertClient(email: string, name: string): Promise<ClientModel> {
    const normEmail = normalizeEmail(email);
    let client = await this.clientRepo.findOne({
      where: { email: normEmail },
    });
    if (client) {
      if (name && client.name !== name) {
        client.name = name;
      }
      client = await this.clientRepo.save(client);
      return client;
    }
    try {
      const created = this.clientRepo.create({ email: normEmail, name });
      return await this.clientRepo.save(created);
    } catch (err: any) {
      if (err.code === '23505') {
        const existing = await this.clientRepo.findOne({
          where: { email: normEmail },
        });
        if (existing) {
          if (name && existing.name !== name) {
            existing.name = name;
            return this.clientRepo.save(existing);
          }
          return existing;
        }
      }
      throw err;
    }
  }

  shouldTrackRecipient(email: string): boolean {
    return !this.excludedEmails.has(normalizeEmail(email));
  }

  private buildReportPdfFilename(baseName?: string): string {
    const cleanedBaseName = (baseName ?? '')
      .replace(/[^a-zA-Z0-9 _.-]/g, '')
      .trim()
      .replace(/\s+/g, '_');

    const fallback = ClientService.DEFAULT_REPORT_ATTACHMENT_BASE_NAME;
    const finalBaseName = cleanedBaseName || fallback;
    return `${finalBaseName}.pdf`;
  }

  private getFilenameFromS3Path(path?: string): string | undefined {
    if (!path) return undefined;
    const normalized = path.trim();
    if (!normalized) return undefined;

    const parts = normalized.split('/');
    const lastPart = parts[parts.length - 1]?.trim();
    return lastPart || undefined;
  }

  async mailToClient(payload: MailReportToClientRequest): Promise<void> {
    let { context, to, cc, bcc, fromEmail, subject } = payload;
    cc = [];
    bcc = [];
    fromEmail = process.env.EMAIL_DEFAULT_FROM as string;
    subject = 'Property Report By Landwise!';

    const whereParams: FindOptionsWhere<PropertyReportModel> = {};
    if (payload.id) whereParams.id = payload.id;
    else if (payload.propertyId) whereParams.propertyId = payload.propertyId;
    else throw new NotFoundException('id or propertyId required!');

    const report = await this.propertyReportRepo.findOne({
      where: whereParams,
      relations: [
        'property',
        'property.propertyInfos',
        'property.propertyInfos.address',
      ],
    });

    if (!report || !report.htmlContent) {
      throw new BadRequestException('Report doesnt exist!');
    }
    if (report.reportStatus != ReportStatusEnum.completed) {
      throw new BadRequestException('Report is not completed yet!');
    }

    const reportType = payload.reportType ?? ReportTypeEnum.Insight;
    const reportConfig = REPORT_CONFIG[reportType];
    if (!reportConfig) {
      throw new BadRequestException('Invalid report type');
    }

    const version = report.version ?? 1;

    const addr = report.property?.propertyInfos?.[0]?.address;
    if (!addr?.address) {
      throw new BadRequestException(
        'Report property is missing address data (propertyInfos / address).',
      );
    }
    const property_address = addr.address;
    const county = addr.county ?? '';

    let prd =
      await this.propertyReportDocumentService.findByPropertyReportIdAndVersion(
        report.id,
        version,
      );

    let pdfBuffer: Buffer;
    let createdNewPropertyReportDocument = false;
    let storedMediaPath: string | undefined;

    if (!prd) {
      const raw = await this.puppeteerPdfService.htmlToPdf(report.htmlContent);
      pdfBuffer = Buffer.from(raw);
      prd = await this.propertyReportDocumentService.createForVersion({
        propertyReportId: report.id,
        version,
        pdfBuffer,
        propertyAddressSnapshot: property_address,
        reportTypeSnapshot: reportType,
        reportTitleSnapshot: reportConfig.title,
      });
      createdNewPropertyReportDocument = true;
      storedMediaPath = prd.media?.filePath;
    } else {
      const path = prd.media?.filePath;
      if (!path) {
        throw new BadRequestException('Stored report PDF is missing media');
      }
      storedMediaPath = path;
      pdfBuffer = await getObjectBuffer(path);
    }

    const current_year = String(new Date().getFullYear());
    const report_date = momentTz(report.updatedAt).format('Do MMM, YYYY');
    const logo_url = 'https://www.landwisenwa.com/footer-logo.png';
    const template = EmailTemplateEnum.Content_Generated;
    const reportFileName =
      this.getFilenameFromS3Path(storedMediaPath) ??
      this.buildReportPdfFilename(property_address);

    const recipients: MailRecipientRequest[] = [
      ...(to ?? []),
      ...(CLIENT_REPORT_INTERNAL_MAIL_RECIPIENTS as MailRecipientRequest[]),
    ];

    const prdId = prd.id;
    let recordedTrackedDelivery = false;

    for (const recipient of recipients) {
      await this.mailerService.sendTemplateEmail({
        context: {
          current_year,
          report_filename: reportFileName,
          report_date,
          property_address,
          county,
          logo_url,
          to_name: recipient.name,
        },
        to: [recipient.email],
        cc,
        bcc,
        fromEmail,
        subject,
        template,
        attachments: [
          {
            filename: reportFileName,
            contentType: ClientService.REPORT_ATTACHMENT_CONTENT_TYPE,
            content: pdfBuffer,
          },
        ],
      });

      if (this.shouldTrackRecipient(recipient.email)) {
        const client = await this.upsertClient(recipient.email, recipient.name);
        const displayName =
          recipient.reportDisplayName?.trim() || property_address;

        const existingClientReportDoc = await this.crdRepo.findOne({
          where: {
            clientId: client.id,
            propertyReportDocumentId: prdId,
          },
        });
        const now = new Date();
        if (existingClientReportDoc) {
          existingClientReportDoc.sentAt = now;
          if (displayName) {
            existingClientReportDoc.reportDisplayName = displayName;
          }
          await this.crdRepo.save(existingClientReportDoc);
        } else {
          const row = this.crdRepo.create({
            clientId: client.id,
            propertyReportDocumentId: prdId,
            sentAt: now,
            reportDisplayName: displayName,
          });
          await this.crdRepo.save(row);
        }
        recordedTrackedDelivery = true;
      }
    }

    // Run after client_report_document rows exist for this send; otherwise a brand-new PRD has refCount 0 and would be wrongly removed.
    await this.propertyReportDocumentService.softDeleteOrphansForPropertyReport(
      report.id,
      {
        excludePropertyReportDocumentIds:
          createdNewPropertyReportDocument && !recordedTrackedDelivery
            ? [prdId]
            : undefined,
      },
    );
  }

  /**
   * Paginated client directory with optional name/email search and optional
   * delivery window (`filters.startDate` / `filters.endDate` on report sends).
   */
  async listClientsPaginated(payload: ClientListingRequest) {
    const { page, size, search } = payload;
    const skip = (page - 1) * size;
    const searchTerm = search?.trim();

    // Resolved UTC bounds from optional nested filters (validated by ClientListingRequest).
    const range = deliveryRangeFromFilters(payload.filters);

    // Per-client aggregates over client_report_document rows (delivery stats).
    // When `range` is set, only deliveries in [start, end] are counted so counts
    // and last-sent line up with the calendar filter.
    const deliveryStatsSubQuery = this.crdRepo
      .createQueryBuilder('crd')
      .select('crd.clientId', 'client_id')
      .addSelect('COUNT(crd.id)', 'cnt')
      .addSelect('MAX(crd.sentAt)', 'last_sent')
      .where('crd.deletedAt IS NULL')
      .groupBy('crd.clientId');

    if (range) {
      deliveryStatsSubQuery
        .andWhere('crd.sentAt >= :ds', { ds: range.start })
        .andWhere('crd.sentAt <= :de', { de: range.end });
    }

    const countQb = this.clientRepo
      .createQueryBuilder('c')
      .where('c.deletedAt IS NULL');
    if (searchTerm) {
      countQb.andWhere('(c.email ILIKE :search OR c.name ILIKE :search)', {
        search: `%${searchTerm}%`,
      });
    }
    // With a delivery window we only count clients that have ≥1 send in range:
    // inner-join the aggregated subquery so clients outside the window drop out.
    if (range) {
      countQb
        .innerJoin(
          '(' + deliveryStatsSubQuery.getQuery() + ')',
          'aggc',
          'aggc.client_id = c.id',
        )
        .setParameters(deliveryStatsSubQuery.getParameters());
    }
    const total = await countQb.getCount();

    let listQb = this.clientRepo.createQueryBuilder('c');
    // No date filter: left join so clients with zero deliveries still appear (zeros/nulls).
    // Date filter: inner join so we only list clients with activity in the window.
    if (range) {
      listQb = listQb.innerJoin(
        '(' + deliveryStatsSubQuery.getQuery() + ')',
        'agg',
        'agg.client_id = c.id',
      );
    } else {
      listQb = listQb.leftJoin(
        '(' + deliveryStatsSubQuery.getQuery() + ')',
        'agg',
        'agg.client_id = c.id',
      );
    }
    // Resolve sort column; default to lastReportSentAt DESC (preserves legacy behaviour).
    const sortDir: 'ASC' | 'DESC' =
      payload.sortOrder === SortDirection.ASC ? 'ASC' : 'DESC';
    const sortColumnMap: Record<ClientListingSortBy, string> = {
      [ClientListingSortBy.ID]: 'c.id',
      [ClientListingSortBy.NAME]: 'c.name',
      [ClientListingSortBy.EMAIL]: 'c.email',
      [ClientListingSortBy.CREATED_AT]: 'c.createdAt',
      [ClientListingSortBy.REPORTS_SENT_COUNT]:
        'CAST(COALESCE(agg.cnt, 0) AS INTEGER)',
      [ClientListingSortBy.LAST_REPORT_SENT_AT]: 'agg.last_sent',
    };
    const sortColumn =
      sortColumnMap[payload.sortBy ?? ClientListingSortBy.LAST_REPORT_SENT_AT];
    // NULL-safe ordering: NULLable columns (last_sent) push NULLs to the end regardless of direction.
    const nullsPos =
      payload.sortBy === ClientListingSortBy.LAST_REPORT_SENT_AT ||
      payload.sortBy == null
        ? ('NULLS LAST' as const)
        : undefined;

    listQb = listQb
      .setParameters(deliveryStatsSubQuery.getParameters())
      .where('c.deletedAt IS NULL')
      .select('c.id', 'id')
      .addSelect('c.email', 'email')
      .addSelect('c.name', 'name')
      .addSelect('c.createdAt', 'createdAt')
      .addSelect('c.updatedAt', 'updatedAt')
      .addSelect('CAST(COALESCE(agg.cnt, 0) AS INTEGER)', 'reportsSentCount')
      .addSelect('agg.last_sent', 'lastReportSentAt')
      .orderBy(sortColumn, sortDir, nullsPos)
      .addOrderBy('c.id', 'DESC')
      .offset(skip)
      .limit(size);

    if (searchTerm) {
      listQb.andWhere('(c.email ILIKE :search OR c.name ILIKE :search)', {
        search: `%${searchTerm}%`,
      });
    }

    const rows =
      await listQb.getRawMany<Record<string, string | number | Date | null>>();
    const items = rows.map((row) => mapClientListingItemFromRawRow(row));

    return mapToClientPaginatedResponse(items, total, page, size);
  }

  /**
   * Paginated report deliveries for one client. Optional `filters` restrict rows by
   * delivery time `crd.sentAt`. Optional `sort` is `ASC` | `DESC` on `sentAt` (default DESC).
   */
  async listClientReportsPaginated(
    clientId: number,
    payload: ClientListingRequest,
  ) {
    const client = await this.clientRepo.findOne({ where: { id: clientId } });
    if (!client) throw new NotFoundException('Client not found');

    const { page, size, search } = payload;
    const skip = (page - 1) * size;
    const searchTerm = search?.trim();
    const range = deliveryRangeFromFilters(payload.filters);
    const sentAtSortDir = payload.sort === SortDirection.ASC ? 'ASC' : 'DESC';

    const qb = this.crdRepo
      .createQueryBuilder('crd')
      .where('crd.client_id = :clientId', { clientId })
      .andWhere('crd.deletedAt IS NULL')
      .orderBy('crd.sentAt', sentAtSortDir);

    if (range) {
      qb.andWhere('crd.sentAt >= :ds', { ds: range.start }).andWhere(
        'crd.sentAt <= :de',
        { de: range.end },
      );
    }

    if (searchTerm) {
      const s = `%${searchTerm}%`;
      qb.andWhere(
        new Brackets((w) => {
          w.where('crd.reportDisplayName ILIKE :search', { search: s }).orWhere(
            `EXISTS (SELECT 1 FROM property_report_document prd WHERE prd.id = crd.property_report_document_id AND (prd.property_address_snapshot ILIKE :search OR prd.report_title_snapshot ILIKE :search OR prd.report_type_snapshot ILIKE :search))`,
          );
        }),
      );
    }

    const total = await qb.clone().getCount();
    const deliveries = await qb.skip(skip).take(size).getMany();

    const prdIds = [
      ...new Set(deliveries.map((d) => d.propertyReportDocumentId)),
    ];
    if (prdIds.length > 0) {
      const prds = await this.propertyReportDocumentRepo.find({
        where: { id: In(prdIds) },
        relations: ['media', 'propertyReport'],
      });
      const prdById = new Map(prds.map((p) => [p.id, p]));
      for (const d of deliveries) {
        const prd = prdById.get(d.propertyReportDocumentId);
        if (prd) {
          d.propertyReportDocument = prd;
        }
      }
    }

    const items = await mapClientReportDeliveryListingItems(deliveries);

    return mapToClientPaginatedResponse(items, total, page, size);
  }

  async getPresignedUrlForDelivery(
    clientReportDocumentId: number,
  ): Promise<{ url: string }> {
    const row = await this.crdRepo.findOne({
      where: { id: clientReportDocumentId },
      relations: ['propertyReportDocument', 'propertyReportDocument.media'],
    });
    if (!row?.propertyReportDocument?.media) {
      throw new NotFoundException('Delivery or media not found');
    }
    const media = row.propertyReportDocument.media;
    const url = await getPresignedUrl(media);
    return { url };
  }

  async resendDelivery(clientReportDocumentId: number): Promise<void> {
    const row = await this.crdRepo.findOne({
      where: { id: clientReportDocumentId },
      relations: [
        'client',
        'propertyReportDocument',
        'propertyReportDocument.media',
        'propertyReportDocument.propertyReport',
        'propertyReportDocument.propertyReport.property',
        'propertyReportDocument.propertyReport.property.propertyInfos',
        'propertyReportDocument.propertyReport.property.propertyInfos.address',
      ],
    });
    if (!row?.client || !row.propertyReportDocument?.media) {
      throw new NotFoundException('Delivery not found');
    }

    const report = row.propertyReportDocument.propertyReport;
    const property_address =
      report.property?.propertyInfos?.[0]?.address?.address ?? '';
    const county = report.property?.propertyInfos?.[0]?.address?.county ?? '';

    const pdfBuffer = await getObjectBuffer(
      row.propertyReportDocument.media.filePath,
    );

    const current_year = String(new Date().getFullYear());
    const report_date = momentTz(report.updatedAt).format('Do MMM, YYYY');
    const logo_url = 'https://www.landwisenwa.com/footer-logo.png';
    const template = EmailTemplateEnum.Content_Generated;
    const fromEmail = process.env.EMAIL_DEFAULT_FROM as string;
    const subject = 'Property Report By Landwise!';
    const reportFileName =
      this.getFilenameFromS3Path(row.propertyReportDocument.media.filePath) ??
      this.buildReportPdfFilename(property_address);

    await this.mailerService.sendTemplateEmail({
      context: {
        current_year,
        report_filename: reportFileName,
        report_date,
        property_address,
        county,
        logo_url,
        to_name: row.client.name,
      },
      to: [row.client.email],
      cc: [],
      bcc: [],
      fromEmail,
      subject,
      template,
      attachments: [
        {
          filename: reportFileName,
          contentType: ClientService.REPORT_ATTACHMENT_CONTENT_TYPE,
          content: pdfBuffer,
        },
      ],
    });

    row.sentAt = new Date();
    await this.crdRepo.save(row);
  }

  // ─── CRUD methods ─────────────────────────────────────────────────────

  async createClient(email: string, name: string): Promise<ClientModel> {
    const normEmail = normalizeEmail(email);
    const existing = await this.clientRepo.findOne({
      where: { email: normEmail },
    });
    if (existing) {
      throw new ConflictException('A client with this email already exists');
    }
    try {
      let client = this.clientRepo.create({ email: normEmail, name });
      client = await this.clientRepo.save(client);
      return client;
    } catch (err: any) {
      if (err.code === '23505') {
        throw new ConflictException('A client with this email already exists');
      }
      throw err;
    }
  }

  async updateClient(
    clientId: number,
    data: { email?: string; name?: string },
  ): Promise<ClientModel> {
    const client = await this.clientRepo.findOne({ where: { id: clientId } });
    if (!client) throw new NotFoundException('Client not found');

    if (data.email) {
      const normEmail = normalizeEmail(data.email);
      if (normEmail !== client.email) {
        const taken = await this.clientRepo.findOne({
          where: { email: normEmail, id: Not(clientId), deletedAt: IsNull() },
        });
        if (taken) {
          throw new ConflictException(
            'A client with this email already exists',
          );
        }
        client.email = normEmail;
      }
    }
    if (data.name) {
      client.name = data.name;
    }

    return this.clientRepo.save(client);
  }

  async deleteClient(clientId: number): Promise<void> {
    const client = await this.clientRepo.findOne({ where: { id: clientId } });
    if (!client) throw new NotFoundException('Client not found');

    // Fetch all bridge rows for this client
    const bridgeRows = await this.crdRepo.find({
      where: { clientId },
    });

    const prdIds = [
      ...new Set(bridgeRows.map((r) => r.propertyReportDocumentId)),
    ];

    // Soft-delete all bridge rows
    if (bridgeRows.length > 0) {
      await this.crdRepo.softRemove(bridgeRows);
    }

    // Clean up orphaned PDFs
    if (prdIds.length > 0) {
      await this.propertyReportDocumentService.softDeleteOrphansByDocumentIds(
        prdIds,
      );
    }

    // Soft-delete the client
    await this.clientRepo.softDelete({ id: clientId });
  }

  async deleteClientReportDocument(
    clientReportDocumentId: number,
  ): Promise<void> {
    const row = await this.crdRepo.findOne({
      where: { id: clientReportDocumentId },
    });
    if (!row) throw new NotFoundException('Report delivery not found');

    const prdId = row.propertyReportDocumentId;

    await this.crdRepo.softDelete({ id: clientReportDocumentId });

    await this.propertyReportDocumentService.softDeleteOrphansByDocumentIds([
      prdId,
    ]);
  }

  async searchClients(
    query: string,
  ): Promise<{ id: number; name: string; email: string }[]> {
    const searchTerm = query?.trim();
    if (!searchTerm) return [];

    const rows = await this.clientRepo
      .createQueryBuilder('c')
      .where('c.deletedAt IS NULL')
      .andWhere('(c.email ILIKE :s OR c.name ILIKE :s)', {
        s: `%${searchTerm}%`,
      })
      .orderBy('c.name', 'ASC')
      .limit(10)
      .getMany();

    return rows.map((r) => ({ id: r.id, name: r.name, email: r.email }));
  }
}
