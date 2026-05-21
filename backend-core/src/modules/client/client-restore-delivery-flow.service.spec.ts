import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ClientService } from './client.service';
import { ClientModel } from './entities/client.entity';
import { ClientReportDocumentModel } from './entities/client-report-document.entity';
import { PropertyReportDocumentModel } from '../property-report-document/entities/property-report-document.entity';
import {
  PropertyReportModel,
  ReportStatusEnum,
} from '../property-report/entities/property-report.entity';
import { MailService } from '../mail/mail.service';
import { PuppeteerPdfService } from '../puppeteer-pdf/puppeteer-pdf.service';
import { PropertyReportDocumentService } from '../property-report-document/property-report-document.service';
import * as S3Helper from 'src/helpers/S3.helper';

interface ClientRow {
  id: number;
  email: string;
  name: string;
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date | null;
}

interface CrdRow {
  id: number;
  clientId: number;
  propertyReportDocumentId: number;
  sentAt: Date;
  reportDisplayName?: string | null;
  deletedAt?: Date | null;
}

/**
 * Flow against ClientService with in-memory repo mocks (mirrors TypeORM: no withDeleted,
 * no recover):
 *
 * 1) createClient → 2) mail v1 → 3) bump report version → 4) mail v2 → 5) deleteClient
 * → 6) createClient same email (new DB row; previous row stays soft-deleted)
 * → 7) mail v2 again → 8) listClientsPaginated
 *
 * Expect: exactly one active client in listing; two client rows total in store
 * (one deleted); one active delivery on the new client id (old deliveries remain on
 * the deleted client id).
 */
describe('ClientService delivery flow (delete client, recreate email, resend)', () => {
  let service: ClientService;
  const clients: ClientRow[] = [];
  const crds: CrdRow[] = [];
  const prdByReportAndVersion = new Map<string, { id: number; media: { filePath: string } }>();
  let nextClientId = 1;
  let nextCrdId = 1;
  let nextPrdId = 1;

  const report: PropertyReportModel = {
    id: 1,
    propertyId: 42,
    htmlContent: '<html>report</html>',
    version: 1,
    reportStatus: ReportStatusEnum.completed,
    property: {
      propertyInfos: [{ address: { address: '1 Oak St', county: 'King' } }],
    },
    updatedAt: new Date(),
  } as PropertyReportModel;

  const chainMethods = [
    'where',
    'andWhere',
    'innerJoin',
    'leftJoin',
    'setParameters',
    'select',
    'addSelect',
    'orderBy',
    'addOrderBy',
    'offset',
    'limit',
  ] as const;

  function makeChainedQb() {
    const qb: Record<string, jest.Mock> = {};
    for (const m of chainMethods) {
      qb[m] = jest.fn().mockImplementation(() => qb);
    }
    return qb;
  }

  beforeEach(async () => {
    clients.length = 0;
    crds.length = 0;
    prdByReportAndVersion.clear();
    nextClientId = 1;
    nextCrdId = 1;
    nextPrdId = 1;
    report.version = 1;

    const clientRepo = {
      create: jest.fn((x: Partial<ClientRow>) => ({ ...x })),
      save: jest.fn(async (c: Partial<ClientRow> & { id?: number }) => {
        if (!c.id) {
          const row: ClientRow = {
            id: nextClientId++,
            email: c.email as string,
            name: c.name as string,
            createdAt: c.createdAt ?? new Date(),
            updatedAt: new Date(),
          };
          clients.push(row);
          return row as ClientModel;
        }
        const i = clients.findIndex((x) => x.id === c.id);
        if (i >= 0) {
          clients[i] = { ...clients[i], ...c } as ClientRow;
          return clients[i] as ClientModel;
        }
        clients.push(c as ClientRow);
        return c as ClientModel;
      }),
      findOne: jest.fn(async (opts: { where: Record<string, unknown> }) => {
        const w = opts.where;
        if ('id' in w && w.id != null) {
          const found = clients.find((c) => c.id === w.id);
          if (!found || found.deletedAt) return null;
          return found;
        }
        if ('email' in w && typeof w.email === 'string') {
          return (
            clients.find((c) => c.email === w.email && !c.deletedAt) ?? null
          );
        }
        return null;
      }),
      softDelete: jest.fn(async ({ id }: { id: number }) => {
        const c = clients.find((x) => x.id === id);
        if (c) c.deletedAt = new Date();
      }),
      query: jest.fn().mockResolvedValue([{ cnt: 0 }]),
      createQueryBuilder: jest.fn(),
    };

    const crdRepo = {
      create: jest.fn((x: Partial<CrdRow>) => ({ ...x })),
      save: jest.fn(async (row: Partial<CrdRow> & { id?: number }) => {
        if (!row.id) {
          const full: CrdRow = {
            id: nextCrdId++,
            clientId: row.clientId as number,
            propertyReportDocumentId: row.propertyReportDocumentId as number,
            sentAt: row.sentAt as Date,
            reportDisplayName: row.reportDisplayName,
          };
          crds.push(full);
          return full;
        }
        const i = crds.findIndex((r) => r.id === row.id);
        if (i >= 0) crds[i] = { ...crds[i], ...row } as CrdRow;
        else crds.push(row as CrdRow);
        return crds.find((r) => r.id === row.id) as CrdRow;
      }),
      findOne: jest.fn(
        async (opts: {
          where: { clientId: number; propertyReportDocumentId: number };
        }) => {
          const { clientId, propertyReportDocumentId } = opts.where;
          return (
            crds.find(
              (r) =>
                r.clientId === clientId &&
                r.propertyReportDocumentId === propertyReportDocumentId &&
                !r.deletedAt,
            ) ?? null
          );
        },
      ),
      find: jest.fn(async (opts: { where: { clientId: number } }) => {
        const clientId = opts.where.clientId;
        return crds.filter((r) => r.clientId === clientId && !r.deletedAt);
      }),
      softRemove: jest.fn(async (rows: CrdRow[]) => {
        for (const r of rows) {
          const x = crds.find((c) => c.id === r.id);
          if (x) x.deletedAt = new Date();
        }
      }),
      softDelete: jest.fn(),
      createQueryBuilder: jest.fn(() => ({
        select: jest.fn().mockReturnThis(),
        addSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        groupBy: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getQuery: jest.fn().mockReturnValue('(SELECT 1)'),
        getParameters: jest.fn().mockReturnValue({}),
      })),
    };

    const propertyReportRepo = {
      findOne: jest.fn(async () => report),
    };

    const prdService = {
      findByPropertyReportIdAndVersion: jest.fn(
        async (propertyReportId: number, version: number) =>
          prdByReportAndVersion.get(`${propertyReportId}_${version}`) ?? null,
      ),
      createForVersion: jest.fn(async (dto: { propertyReportId: number; version: number }) => {
        const id = ++nextPrdId;
        const prd = {
          id,
          media: { filePath: `reports/pr-${id}.pdf` },
          propertyReportId: dto.propertyReportId,
          version: dto.version,
        };
        prdByReportAndVersion.set(`${dto.propertyReportId}_${dto.version}`, prd);
        return prd;
      }),
      softDeleteOrphansForPropertyReport: jest.fn().mockResolvedValue(undefined),
      softDeleteOrphansByDocumentIds: jest.fn().mockResolvedValue(undefined),
    };

    const propertyReportDocumentRepo = {
      find: jest.fn().mockResolvedValue([]),
    };

    clientRepo.createQueryBuilder = jest.fn().mockImplementation(() => {
      const qb = makeChainedQb();
      qb.getCount = jest.fn(async () => clients.filter((c) => !c.deletedAt).length);
      qb.getRawMany = jest.fn(async () =>
        clients
          .filter((c) => !c.deletedAt)
          .map((c) => {
            const active = crds.filter((r) => r.clientId === c.id && !r.deletedAt);
            const last =
              active.length > 0
                ? new Date(
                    Math.max(...active.map((r) => new Date(r.sentAt).getTime())),
                  )
                : null;
            return {
              id: String(c.id),
              email: c.email,
              name: c.name,
              createdAt: c.createdAt,
              updatedAt: c.updatedAt,
              reportsSentCount: String(active.length),
              lastReportSentAt: last,
            };
          }),
      );
      return qb;
    });

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ClientService,
        { provide: getRepositoryToken(ClientModel), useValue: clientRepo },
        {
          provide: getRepositoryToken(ClientReportDocumentModel),
          useValue: crdRepo,
        },
        {
          provide: getRepositoryToken(PropertyReportModel),
          useValue: propertyReportRepo,
        },
        {
          provide: getRepositoryToken(PropertyReportDocumentModel),
          useValue: propertyReportDocumentRepo,
        },
        { provide: MailService, useValue: { sendTemplateEmail: jest.fn() } },
        {
          provide: PuppeteerPdfService,
          useValue: {
            htmlToPdf: jest.fn().mockResolvedValue([37, 80, 68, 70]),
          },
        },
        {
          provide: PropertyReportDocumentService,
          useValue: prdService,
        },
      ],
    }).compile();

    service = module.get(ClientService);
  });

  it('same email after delete creates a new client id; listing shows one active client and one delivery', async () => {
    const getBuf = jest
      .spyOn(S3Helper, 'getObjectBuffer')
      .mockResolvedValue(Buffer.from('%PDF'));

    const recipient = { email: 'buyer@flow.test', name: 'Buyer' };
    const mailPayload = {
      propertyId: report.propertyId,
      to: [recipient],
    };

    try {
      const created = await service.createClient(recipient.email, recipient.name);
      expect(created.id).toBeDefined();

      await service.mailToClient(mailPayload as never);
      expect(crds.filter((r) => !r.deletedAt)).toHaveLength(1);

      report.version = 2;
      await service.mailToClient(mailPayload as never);
      expect(crds.filter((r) => !r.deletedAt)).toHaveLength(2);

      await service.deleteClient(created.id);
      expect(clients.filter((c) => !c.deletedAt)).toHaveLength(0);
      expect(crds.filter((r) => !r.deletedAt)).toHaveLength(0);

      await service.createClient(recipient.email, recipient.name);
      expect(clients.filter((c) => !c.deletedAt)).toHaveLength(1);
      expect(clients.length).toBe(2);
      expect(clients.filter((c) => c.deletedAt)).toHaveLength(1);
      expect(crds.filter((r) => !r.deletedAt)).toHaveLength(0);

      await service.mailToClient(mailPayload as never);
      expect(crds.filter((r) => !r.deletedAt)).toHaveLength(1);
      const activeClientsAfterResend = clients.filter((c) => !c.deletedAt);
      expect(activeClientsAfterResend).toHaveLength(1);
      expect(activeClientsAfterResend[0].id).not.toBe(created.id);

      const listing = await service.listClientsPaginated({
        page: 1,
        size: 10,
        search: '',
      } as never);

      expect(listing.total).toBe(1);
      expect(listing.data).toHaveLength(1);
      expect(listing.data[0].email).toBe(recipient.email);
      expect(listing.data[0].reportsSentCount).toBe(1);
      expect(listing.data[0].id).toBe(activeClientsAfterResend[0].id);
    } finally {
      getBuf.mockRestore();
    }
  });
});
