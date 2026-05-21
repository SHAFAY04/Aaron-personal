import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { ClientService } from './client.service';
import { ClientModel } from './entities/client.entity';
import { ClientReportDocumentModel } from './entities/client-report-document.entity';
import { PropertyReportModel } from '../property-report/entities/property-report.entity';
import { PropertyReportDocumentModel } from '../property-report-document/entities/property-report-document.entity';
import { ReportStatusEnum } from '../property-report/entities/property-report.entity';
import { MailService } from '../mail/mail.service';
import { PuppeteerPdfService } from '../puppeteer-pdf/puppeteer-pdf.service';
import { PropertyReportDocumentService } from '../property-report-document/property-report-document.service';
import { EmailTemplateEnum } from '../mail/dtos/SendEmail.Request.dto';
import { CLIENT_REPORT_INTERNAL_MAIL_RECIPIENTS } from 'src/helpers/util.helper';
import { SortDirection } from 'src/modules/base/base.request';
import { ClientListingSortBy } from './dtos/client-listing.request';
import * as S3Helper from 'src/helpers/S3.helper';

describe('ClientService', () => {
  let service: ClientService;
  let clientRepo: {
    findOne: jest.Mock;
    create: jest.Mock;
    save: jest.Mock;
    query: jest.Mock;
    softDelete: jest.Mock;
    softRemove: jest.Mock;
  };
  let crdRepo: {
    findOne: jest.Mock;
    find: jest.Mock;
    create: jest.Mock;
    save: jest.Mock;
    softRemove: jest.Mock;
    softDelete: jest.Mock;
  };
  let propertyReportRepo: { findOne: jest.Mock };
  let mailer: { sendTemplateEmail: jest.Mock };
  let puppeteer: { htmlToPdf: jest.Mock };
  let prdService: {
    findByPropertyReportIdAndVersion: jest.Mock;
    createForVersion: jest.Mock;
    softDeleteOrphansForPropertyReport: jest.Mock;
    softDeleteOrphansByDocumentIds: jest.Mock;
  };
  let propertyReportDocumentRepo: { find: jest.Mock };

  const mockReport = (
    overrides: Partial<PropertyReportModel> = {},
  ): PropertyReportModel =>
    ({
      id: 1,
      propertyId: 9,
      htmlContent: '<html/>',
      version: 2,
      reportStatus: ReportStatusEnum.completed,
      property: {
        propertyInfos: [{ address: { address: '1 Oak St', county: 'X' } }],
      },
      updatedAt: new Date(),
      ...overrides,
    }) as PropertyReportModel;

  beforeEach(async () => {
    clientRepo = {
      findOne: jest.fn(),
      create: jest.fn((x) => x),
      save: jest.fn((x) => Promise.resolve({ id: 1, ...x })),
      query: jest.fn().mockResolvedValue([{ cnt: 0 }]),
      softDelete: jest.fn().mockResolvedValue(undefined),
      softRemove: jest.fn().mockResolvedValue(undefined),
    };
    crdRepo = {
      findOne: jest.fn(),
      find: jest.fn().mockResolvedValue([]),
      create: jest.fn((x) => x),
      save: jest.fn(),
      softRemove: jest.fn().mockResolvedValue(undefined),
      softDelete: jest.fn().mockResolvedValue(undefined),
    };
    propertyReportRepo = {
      findOne: jest.fn(),
    };
    mailer = { sendTemplateEmail: jest.fn().mockResolvedValue(undefined) };
    puppeteer = { htmlToPdf: jest.fn().mockResolvedValue([37, 80, 68, 70]) };
    prdService = {
      findByPropertyReportIdAndVersion: jest.fn(),
      createForVersion: jest.fn(),
      softDeleteOrphansForPropertyReport: jest.fn(),
      softDeleteOrphansByDocumentIds: jest.fn(),
    };
    propertyReportDocumentRepo = {
      find: jest.fn().mockResolvedValue([]),
    };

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
        { provide: MailService, useValue: mailer },
        { provide: PuppeteerPdfService, useValue: puppeteer },
        {
          provide: PropertyReportDocumentService,
          useValue: prdService,
        },
      ],
    }).compile();

    service = module.get(ClientService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('shouldTrackRecipient', () => {
    it('returns false when normalized email is in the excluded set', () => {
      (service as unknown as { excludedEmails: Set<string> }).excludedEmails =
        new Set(['internal@corp.test']);
      expect(service.shouldTrackRecipient('Internal@Corp.Test')).toBe(false);
    });

    it('returns true for normal client emails', () => {
      expect(service.shouldTrackRecipient('buyer@example.com')).toBe(true);
    });
  });

  describe('upsertClient', () => {
    it('creates client when email not found', async () => {
      clientRepo.findOne.mockResolvedValue(null);
      await service.upsertClient('  A@B.COM  ', 'Ann');
      expect(clientRepo.create).toHaveBeenCalledWith({
        email: 'a@b.com',
        name: 'Ann',
      });
    });

    it('does not duplicate when email exists', async () => {
      clientRepo.findOne.mockResolvedValue({
        id: 3,
        email: 'a@b.com',
        name: 'Old',
      });
      await service.upsertClient('a@b.com', 'New');
      expect(clientRepo.save).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'New' }),
      );
    });

    it('inserts a new client when no active row exists for that email (TypeORM excludes soft-deleted)', async () => {
      clientRepo.findOne.mockResolvedValue(null);
      clientRepo.save.mockResolvedValueOnce({
        id: 5,
        email: 'a@b.com',
        name: 'NewName',
      } as never);

      await service.upsertClient('a@b.com', 'NewName');

      expect(clientRepo.create).toHaveBeenCalledWith({
        email: 'a@b.com',
        name: 'NewName',
      });
      expect(clientRepo.save).toHaveBeenCalled();
    });
  });

  describe('createClient', () => {
    it('creates new client when email does not exist', async () => {
      clientRepo.findOne.mockResolvedValue(null);
      await service.createClient('test@example.com', 'Test');
      expect(clientRepo.create).toHaveBeenCalledWith({
        email: 'test@example.com',
        name: 'Test',
      });
      expect(clientRepo.save).toHaveBeenCalled();
    });

    it('throws ConflictException when active client with same email exists', async () => {
      clientRepo.findOne.mockResolvedValue({
        id: 1,
        email: 'test@example.com',
        name: 'Existing',
        deletedAt: undefined,
      });
      await expect(
        service.createClient('test@example.com', 'New'),
      ).rejects.toThrow(ConflictException);
    });

    it('creates a new row when findOne returns null (only soft-deleted client shares that email in DB)', async () => {
      clientRepo.findOne.mockResolvedValue(null);
      await service.createClient('ghost@test.com', 'Visible');
      expect(clientRepo.create).toHaveBeenCalledWith({
        email: 'ghost@test.com',
        name: 'Visible',
      });
      expect(clientRepo.save).toHaveBeenCalled();
    });
  });

  describe('updateClient', () => {
    it('updates name when provided', async () => {
      clientRepo.findOne.mockResolvedValue({
        id: 1,
        email: 'a@b.com',
        name: 'Old',
      });
      await service.updateClient(1, { name: 'New' });
      expect(clientRepo.save).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'New' }),
      );
    });

    it('throws NotFoundException when client does not exist', async () => {
      clientRepo.findOne.mockResolvedValue(null);
      await expect(service.updateClient(999, { name: 'X' })).rejects.toThrow(
        NotFoundException,
      );
    });

    it('throws ConflictException when email taken by another active client', async () => {
      clientRepo.findOne
        .mockResolvedValueOnce({ id: 1, email: 'old@test.com', name: 'A' })
        .mockResolvedValueOnce({ id: 2, email: 'taken@test.com', name: 'B' });
      await expect(
        service.updateClient(1, { email: 'taken@test.com' }),
      ).rejects.toThrow(ConflictException);
    });

    it('allows updating email when not taken by another', async () => {
      clientRepo.findOne
        .mockResolvedValueOnce({ id: 1, email: 'old@test.com', name: 'A' })
        .mockResolvedValueOnce(null);
      await service.updateClient(1, { email: 'new@test.com' });
      expect(clientRepo.save).toHaveBeenCalledWith(
        expect.objectContaining({ email: 'new@test.com' }),
      );
    });
  });

  describe('deleteClient', () => {
    it('soft-deletes client and bridge rows, then runs orphan cleanup', async () => {
      clientRepo.findOne.mockResolvedValue({ id: 1 });
      crdRepo.find.mockResolvedValue([
        { clientId: 1, propertyReportDocumentId: 10 },
        { clientId: 1, propertyReportDocumentId: 20 },
      ]);

      await service.deleteClient(1);

      expect(crdRepo.softRemove).toHaveBeenCalledWith([
        { clientId: 1, propertyReportDocumentId: 10 },
        { clientId: 1, propertyReportDocumentId: 20 },
      ]);
      expect(prdService.softDeleteOrphansByDocumentIds).toHaveBeenCalledWith([
        10, 20,
      ]);
      expect(clientRepo.softDelete).toHaveBeenCalledWith({ id: 1 });
    });

    it('throws NotFoundException when client does not exist', async () => {
      clientRepo.findOne.mockResolvedValue(null);
      await expect(service.deleteClient(999)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('handles client with no bridge rows', async () => {
      clientRepo.findOne.mockResolvedValue({ id: 1 });
      crdRepo.find.mockResolvedValue([]);

      await service.deleteClient(1);

      expect(crdRepo.softRemove).not.toHaveBeenCalled();
      expect(prdService.softDeleteOrphansByDocumentIds).not.toHaveBeenCalled();
      expect(clientRepo.softDelete).toHaveBeenCalledWith({ id: 1 });
    });
  });

  describe('deleteClientReportDocument', () => {
    it('soft-deletes bridge row and runs orphan cleanup', async () => {
      crdRepo.findOne.mockResolvedValue({
        id: 5,
        propertyReportDocumentId: 30,
      });

      await service.deleteClientReportDocument(5);

      expect(crdRepo.softDelete).toHaveBeenCalledWith({ id: 5 });
      expect(prdService.softDeleteOrphansByDocumentIds).toHaveBeenCalledWith([
        30,
      ]);
    });

    it('throws NotFoundException when row not found', async () => {
      crdRepo.findOne.mockResolvedValue(null);
      await expect(service.deleteClientReportDocument(999)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('searchClients', () => {
    it('returns empty array for blank query', async () => {
      const result = await service.searchClients('   ');
      expect(result).toEqual([]);
    });

    it('searches by name or email and returns mapped results', async () => {
      const mockQb = {
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        getMany: jest
          .fn()
          .mockResolvedValue([
            { id: 1, name: 'Alice', email: 'alice@test.com' },
          ]),
      };
      (
        clientRepo as unknown as { createQueryBuilder: jest.Mock }
      ).createQueryBuilder = jest.fn().mockReturnValue(mockQb);

      const result = await service.searchClients('alice');

      expect(mockQb.andWhere).toHaveBeenCalledWith(
        '(c.email ILIKE :s OR c.name ILIKE :s)',
        { s: '%alice%' },
      );
      expect(mockQb.limit).toHaveBeenCalledWith(10);
      expect(result).toEqual([
        { id: 1, name: 'Alice', email: 'alice@test.com' },
      ]);
    });
  });

  describe('resendDelivery', () => {
    it('sends PDF with filename and contentType metadata', async () => {
      const getBuf = jest
        .spyOn(S3Helper, 'getObjectBuffer')
        .mockResolvedValue(Buffer.from('%PDF'));
      const row = {
        id: 99,
        client: { name: 'Buyer', email: 'buyer@example.com' },
        propertyReportDocument: {
          media: { filePath: 'path/to/report.pdf' },
          propertyReport: mockReport(),
        },
      };
      crdRepo.findOne.mockResolvedValue(row);

      try {
        await service.resendDelivery(99);

        expect(mailer.sendTemplateEmail).toHaveBeenCalledTimes(1);
        const payload = mailer.sendTemplateEmail.mock.calls[0][0];
        expect(payload.template).toBe(EmailTemplateEnum.Content_Generated);
        expect(payload.attachments?.[0]?.filename).toBe('report.pdf');
        expect(payload.attachments?.[0]?.contentType).toBe('application/pdf');
        expect(crdRepo.save).toHaveBeenCalledWith(
          expect.objectContaining({ id: 99 }),
        );
      } finally {
        getBuf.mockRestore();
      }
    });
  });

  describe('mailToClient', () => {
    it('throws when report missing', async () => {
      propertyReportRepo.findOne.mockResolvedValue(null);
      await expect(
        service.mailToClient({
          propertyId: 1,
          to: [{ email: 'a@b.com', name: 'A' }],
        } as never),
      ).rejects.toThrow(BadRequestException);
    });

    it('throws when report not completed', async () => {
      propertyReportRepo.findOne.mockResolvedValue(
        mockReport({ reportStatus: ReportStatusEnum.draft }),
      );
      await expect(
        service.mailToClient({
          propertyId: 1,
          to: [{ email: 'a@b.com', name: 'A' }],
        } as never),
      ).rejects.toThrow(BadRequestException);
    });

    it('generates PDF when no document exists for current version', async () => {
      propertyReportRepo.findOne.mockResolvedValue(mockReport());
      prdService.findByPropertyReportIdAndVersion.mockResolvedValue(null);
      prdService.createForVersion.mockResolvedValue({ id: 50 } as never);

      await service.mailToClient({
        propertyId: 9,
        to: [{ email: 'a@b.com', name: 'A' }],
      } as never);

      expect(puppeteer.htmlToPdf).toHaveBeenCalled();
      expect(prdService.createForVersion).toHaveBeenCalled();
      expect(mailer.sendTemplateEmail).toHaveBeenCalledTimes(
        1 + CLIENT_REPORT_INTERNAL_MAIL_RECIPIENTS.length,
      );
      for (const call of mailer.sendTemplateEmail.mock.calls) {
        expect(call[0].template).toBe(EmailTemplateEnum.Content_Generated);
        expect(call[0].attachments?.[0]?.filename).toBe('1_Oak_St.pdf');
        expect(call[0].attachments?.[0]?.contentType).toBe('application/pdf');
      }
      expect(
        prdService.softDeleteOrphansForPropertyReport,
      ).toHaveBeenCalledTimes(1);
      expect(
        prdService.softDeleteOrphansForPropertyReport,
      ).toHaveBeenCalledWith(
        1,
        expect.objectContaining({
          excludePropertyReportDocumentIds: undefined,
        }),
      );
    });

    it('runs orphan cleanup after deliveries so new PRD is not removed; excludes new PRD if only non-tracked recipients', async () => {
      propertyReportRepo.findOne.mockResolvedValue(mockReport());
      prdService.findByPropertyReportIdAndVersion.mockResolvedValue(null);
      prdService.createForVersion.mockResolvedValue({ id: 50 } as never);

      await service.mailToClient({
        propertyId: 9,
        to: [],
      } as never);

      expect(mailer.sendTemplateEmail).toHaveBeenCalledTimes(
        CLIENT_REPORT_INTERNAL_MAIL_RECIPIENTS.length,
      );
      for (const call of mailer.sendTemplateEmail.mock.calls) {
        expect(call[0].template).toBe(EmailTemplateEnum.Content_Generated);
        expect(call[0].attachments?.[0]?.filename).toBe('1_Oak_St.pdf');
        expect(call[0].attachments?.[0]?.contentType).toBe('application/pdf');
      }
      expect(
        prdService.softDeleteOrphansForPropertyReport,
      ).toHaveBeenCalledWith(
        1,
        expect.objectContaining({
          excludePropertyReportDocumentIds: [50],
        }),
      );
    });

    it('calls orphan cleanup after reusing existing PRD (no exclude for new row)', async () => {
      const getBuf = jest
        .spyOn(S3Helper, 'getObjectBuffer')
        .mockResolvedValue(Buffer.from('%PDF'));
      propertyReportRepo.findOne.mockResolvedValue(mockReport());
      prdService.findByPropertyReportIdAndVersion.mockResolvedValue({
        id: 40,
        media: { filePath: 'path/to/property-report-v2.pdf' },
      } as never);

      try {
        await service.mailToClient({
          propertyId: 9,
          to: [{ email: 'buyer@example.com', name: 'B' }],
        } as never);

        expect(puppeteer.htmlToPdf).not.toHaveBeenCalled();
        expect(prdService.createForVersion).not.toHaveBeenCalled();
        expect(mailer.sendTemplateEmail).toHaveBeenCalledTimes(
          1 + CLIENT_REPORT_INTERNAL_MAIL_RECIPIENTS.length,
        );
        for (const call of mailer.sendTemplateEmail.mock.calls) {
          expect(call[0].template).toBe(EmailTemplateEnum.Content_Generated);
          expect(call[0].attachments?.[0]?.filename).toBe(
            'property-report-v2.pdf',
          );
          expect(call[0].attachments?.[0]?.contentType).toBe('application/pdf');
        }
        expect(
          prdService.softDeleteOrphansForPropertyReport,
        ).toHaveBeenCalledWith(
          1,
          expect.objectContaining({
            excludePropertyReportDocumentIds: undefined,
          }),
        );
      } finally {
        getBuf.mockRestore();
      }
    });

    it('creates a new client_report_document when findOne finds no active bridge row', async () => {
      const getBuf = jest
        .spyOn(S3Helper, 'getObjectBuffer')
        .mockResolvedValue(Buffer.from('%PDF'));
      propertyReportRepo.findOne.mockResolvedValue(mockReport());
      prdService.findByPropertyReportIdAndVersion.mockResolvedValue({
        id: 40,
        media: { filePath: 'path/to/property-report-v2.pdf' },
      } as never);

      crdRepo.findOne.mockResolvedValue(null);

      try {
        await service.mailToClient({
          propertyId: 9,
          to: [{ email: 'buyer@example.com', name: 'B' }],
        } as never);

        expect(crdRepo.findOne).toHaveBeenCalledWith({
          where: { clientId: 1, propertyReportDocumentId: 40 },
        });
        expect(crdRepo.create).toHaveBeenCalled();
        expect(crdRepo.save).toHaveBeenCalled();
      } finally {
        getBuf.mockRestore();
      }
    });

    it('updates sentAt on an existing active client_report_document (same client + PRD)', async () => {
      const getBuf = jest
        .spyOn(S3Helper, 'getObjectBuffer')
        .mockResolvedValue(Buffer.from('%PDF'));
      propertyReportRepo.findOne.mockResolvedValue(mockReport());
      prdService.findByPropertyReportIdAndVersion.mockResolvedValue({
        id: 40,
        media: { filePath: 'path/to/property-report-v2.pdf' },
      } as never);

      const existingBridge = {
        id: 12,
        clientId: 1,
        propertyReportDocumentId: 40,
        sentAt: new Date('2020-01-01'),
        reportDisplayName: '1 Oak St',
      };
      crdRepo.findOne.mockResolvedValue(existingBridge);

      try {
        await service.mailToClient({
          propertyId: 9,
          to: [{ email: 'buyer@example.com', name: 'B' }],
        } as never);

        expect(crdRepo.findOne).toHaveBeenCalledWith({
          where: { clientId: 1, propertyReportDocumentId: 40 },
        });
        expect(crdRepo.create).not.toHaveBeenCalled();
        expect(crdRepo.save).toHaveBeenCalledWith(
          expect.objectContaining({
            id: 12,
            propertyReportDocumentId: 40,
          }),
        );
      } finally {
        getBuf.mockRestore();
      }
    });
  });

  describe('listClientsPaginated', () => {
    it('applies delivery window to aggregate subquery when filters.startDate and endDate are set', async () => {
      const crdAndWhere = jest.fn().mockReturnThis();
      const crdQb = {
        select: jest.fn().mockReturnThis(),
        addSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        groupBy: jest.fn().mockReturnThis(),
        andWhere: crdAndWhere,
        getQuery: jest.fn().mockReturnValue('(SELECT 1)'),
        getParameters: jest.fn().mockReturnValue({
          ds: new Date('2026-04-01T00:00:00.000Z'),
          de: new Date('2026-04-05T23:59:59.999Z'),
        }),
      };
      (
        crdRepo as unknown as { createQueryBuilder: jest.Mock }
      ).createQueryBuilder = jest.fn().mockReturnValue(crdQb);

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
      ];
      const makeClientQb = (terminal: 'count' | 'list') => {
        const qb: Record<string, jest.Mock> = {};
        for (const m of chainMethods) {
          qb[m] = jest.fn().mockImplementation(() => qb);
        }
        qb.getCount = jest.fn().mockResolvedValue(1);
        qb.getRawMany = jest.fn().mockResolvedValue([
          {
            id: '1',
            email: 'a@b.com',
            name: 'A',
            createdAt: new Date(),
            updatedAt: new Date(),
            reportsSentCount: '1',
            lastReportSentAt: new Date(),
          },
        ]);
        if (terminal === 'count') {
          delete qb.getRawMany;
        } else {
          delete qb.getCount;
        }
        return qb;
      };

      const countQb = makeClientQb('count');
      const listQb = makeClientQb('list');
      (
        clientRepo as unknown as { createQueryBuilder: jest.Mock }
      ).createQueryBuilder = jest
        .fn()
        .mockReturnValueOnce(countQb)
        .mockReturnValueOnce(listQb);

      const payload = {
        page: 1,
        size: 10,
        search: '',
        filters: { startDate: '2026-04-01', endDate: '2026-04-05' },
      };

      const result = await service.listClientsPaginated(payload);

      expect(crdAndWhere).toHaveBeenCalledWith('crd.sentAt >= :ds', {
        ds: new Date('2026-04-01T00:00:00.000Z'),
      });
      expect(crdAndWhere).toHaveBeenCalledWith('crd.sentAt <= :de', {
        de: new Date('2026-04-05T23:59:59.999Z'),
      });
      expect(countQb.innerJoin).toHaveBeenCalled();
      expect(listQb.innerJoin).toHaveBeenCalled();
      expect(countQb.getCount).toHaveBeenCalled();
      expect(listQb.getRawMany).toHaveBeenCalled();
      expect(listQb.offset).toHaveBeenCalledWith(0);
      expect(listQb.limit).toHaveBeenCalledWith(10);
      expect(result.total).toBe(1);
      expect(result.data).toHaveLength(1);
      expect(result.currentPage).toBe(1);
      expect(result.pageSize).toBe(10);
    });

    it('includes clients with zero deliveries when no date filters are provided', async () => {
      const crdQb = {
        select: jest.fn().mockReturnThis(),
        addSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        groupBy: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getQuery: jest.fn().mockReturnValue('(SELECT 1)'),
        getParameters: jest.fn().mockReturnValue({}),
      };
      (
        crdRepo as unknown as { createQueryBuilder: jest.Mock }
      ).createQueryBuilder = jest.fn().mockReturnValue(crdQb);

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
      ];
      const makeClientQb = (terminal: 'count' | 'list') => {
        const qb: Record<string, jest.Mock> = {};
        for (const m of chainMethods) {
          qb[m] = jest.fn().mockImplementation(() => qb);
        }
        qb.getCount = jest.fn().mockResolvedValue(1);
        qb.getRawMany = jest.fn().mockResolvedValue([
          {
            id: '6',
            email: 'newguy@example.com',
            name: 'New Guy',
            createdAt: new Date(),
            updatedAt: new Date(),
            reportsSentCount: 0,
            lastReportSentAt: null,
          },
        ]);
        if (terminal === 'count') {
          delete qb.getRawMany;
        } else {
          delete qb.getCount;
        }
        return qb;
      };

      const countQb = makeClientQb('count');
      const listQb = makeClientQb('list');
      (
        clientRepo as unknown as { createQueryBuilder: jest.Mock }
      ).createQueryBuilder = jest
        .fn()
        .mockReturnValueOnce(countQb)
        .mockReturnValueOnce(listQb);

      const result = await service.listClientsPaginated({
        page: 1,
        size: 10,
        search: '',
      } as never);

      expect(countQb.leftJoin).not.toHaveBeenCalled();
      expect(listQb.leftJoin).toHaveBeenCalled();
      expect(listQb.innerJoin).not.toHaveBeenCalled();
      expect(result.total).toBe(1);
      expect(result.data).toHaveLength(1);
      expect(result.data[0]).toEqual(
        expect.objectContaining({
          email: 'newguy@example.com',
          reportsSentCount: 0,
          lastReportSentAt: null,
        }),
      );
    });
  });

  describe('listClientReportsPaginated', () => {
    it('throws when client does not exist', async () => {
      clientRepo.findOne.mockResolvedValue(null);
      await expect(
        service.listClientReportsPaginated(999, {
          page: 1,
          size: 10,
          search: '',
        }),
      ).rejects.toThrow(NotFoundException);
    });

    it('filters by delivery sent_at when filters.startDate and endDate are set', async () => {
      clientRepo.findOne.mockResolvedValue({ id: 2 } as never);
      const cloneQb = { getCount: jest.fn().mockResolvedValue(2) };
      const qb: Record<string, jest.Mock> = {
        innerJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        clone: jest.fn().mockReturnValue(cloneQb),
        skip: jest.fn().mockReturnThis(),
        take: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue([]),
      };
      (
        crdRepo as unknown as { createQueryBuilder: jest.Mock }
      ).createQueryBuilder = jest.fn().mockReturnValue(qb);

      await service.listClientReportsPaginated(2, {
        page: 1,
        size: 10,
        search: '',
        filters: { startDate: '2026-04-13', endDate: '2026-04-13' },
      });

      expect(qb.andWhere).toHaveBeenCalledWith('crd.sentAt >= :ds', {
        ds: new Date('2026-04-13T00:00:00.000Z'),
      });
      expect(qb.andWhere).toHaveBeenCalledWith('crd.sentAt <= :de', {
        de: new Date('2026-04-13T23:59:59.999Z'),
      });
      expect(cloneQb.getCount).toHaveBeenCalled();
      expect(qb.skip).toHaveBeenCalledWith(0);
      expect(qb.take).toHaveBeenCalledWith(10);
      expect(qb.orderBy).toHaveBeenCalledWith('crd.sentAt', 'DESC');
    });

    it('orders by sentAt ASC when sort is ASC', async () => {
      clientRepo.findOne.mockResolvedValue({ id: 1 } as never);
      const cloneQb = { getCount: jest.fn().mockResolvedValue(0) };
      const qb: Record<string, jest.Mock> = {
        innerJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        clone: jest.fn().mockReturnValue(cloneQb),
        skip: jest.fn().mockReturnThis(),
        take: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue([]),
      };
      (
        crdRepo as unknown as { createQueryBuilder: jest.Mock }
      ).createQueryBuilder = jest.fn().mockReturnValue(qb);

      await service.listClientReportsPaginated(1, {
        page: 1,
        size: 10,
        search: '',
        sort: SortDirection.ASC,
      });

      expect(qb.orderBy).toHaveBeenCalledWith('crd.sentAt', 'ASC');
    });
  });

  /**
   * Query-builder behavior for `listClientsPaginated`, including optional
   * delivery window (`filters`) and name/email `search`.
   */
  describe('listClientsPaginated', () => {
    function mockSubqueryChain() {
      const self: Record<string, jest.Mock | (() => string) | (() => object)> =
        {};
      const chain = [
        'select',
        'addSelect',
        'where',
        'andWhere',
        'groupBy',
      ] as const;
      for (const k of chain) {
        const fn = jest.fn();
        fn.mockReturnValue(self);
        self[k] = fn;
      }
      self.getQuery = jest.fn().mockReturnValue('(SELECT 1)');
      self.getParameters = jest.fn().mockReturnValue({});
      return self as typeof self & {
        getQuery: jest.Mock;
        getParameters: jest.Mock;
        andWhere: jest.Mock;
        select: jest.Mock;
      };
    }

    function mockClientChain(
      final: 'getCount' | 'getRawMany',
      resolved: number | Record<string, unknown>[],
    ) {
      const self: Record<string, jest.Mock> = {};
      const chain = [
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
      for (const k of chain) {
        const fn = jest.fn();
        fn.mockReturnValue(self);
        self[k] = fn;
      }
      self[final] = jest.fn().mockResolvedValue(resolved);
      return self as typeof self & {
        getCount?: jest.Mock;
        getRawMany?: jest.Mock;
        innerJoin: jest.Mock;
        leftJoin: jest.Mock;
        andWhere: jest.Mock;
      };
    }

    let crdQb: ReturnType<typeof mockSubqueryChain>;
    let countQb: ReturnType<typeof mockClientChain>;
    let listQb: ReturnType<typeof mockClientChain>;

    beforeEach(() => {
      crdQb = mockSubqueryChain();
      (crdRepo as { createQueryBuilder?: jest.Mock }).createQueryBuilder = jest
        .fn()
        .mockReturnValue(crdQb);

      countQb = mockClientChain('getCount', 3);
      listQb = mockClientChain('getRawMany', []);
      let n = 0;
      (clientRepo as { createQueryBuilder?: jest.Mock }).createQueryBuilder =
        jest.fn().mockImplementation(() => (n++ === 0 ? countQb : listQb));
    });

    it('without delivery date filter: left-joins agg and does not constrain subquery by sent_at', async () => {
      await service.listClientsPaginated({ page: 1, size: 10, search: '' });
      expect(listQb.leftJoin).toHaveBeenCalled();
      expect(listQb.innerJoin).not.toHaveBeenCalled();
      expect(countQb.innerJoin).not.toHaveBeenCalled();
      expect(crdQb.andWhere).not.toHaveBeenCalled();
    });

    it('with delivery window: inner-joins for count and list, and scopes subquery by sent_at', async () => {
      await service.listClientsPaginated({
        page: 1,
        size: 10,
        search: '',
        filters: { startDate: '2026-04-01', endDate: '2026-04-05' },
      });
      expect(crdQb.andWhere).toHaveBeenCalledTimes(2);
      expect(crdQb.andWhere).toHaveBeenNthCalledWith(1, 'crd.sentAt >= :ds', {
        ds: new Date('2026-04-01T00:00:00.000Z'),
      });
      expect(crdQb.andWhere).toHaveBeenNthCalledWith(2, 'crd.sentAt <= :de', {
        de: new Date('2026-04-05T23:59:59.999Z'),
      });
      expect(countQb.innerJoin).toHaveBeenCalled();
      expect(listQb.innerJoin).toHaveBeenCalled();
      expect(listQb.leftJoin).not.toHaveBeenCalled();
    });

    it('applies search ILIKE to count and list query builders', async () => {
      await service.listClientsPaginated({
        page: 1,
        size: 10,
        search: '  acme  ',
      });
      expect(countQb.andWhere).toHaveBeenCalledWith(
        '(c.email ILIKE :search OR c.name ILIKE :search)',
        { search: '%acme%' },
      );
      expect(listQb.andWhere).toHaveBeenCalledWith(
        '(c.email ILIKE :search OR c.name ILIKE :search)',
        { search: '%acme%' },
      );
    });

    it('applies offset and limit from page and size', async () => {
      await service.listClientsPaginated({ page: 3, size: 7, search: '' });
      expect(listQb.offset).toHaveBeenCalledWith(14);
      expect(listQb.limit).toHaveBeenCalledWith(7);
    });

    it('combines delivery window with search: inner joins, sent_at bounds, and ILIKE on both QBs', async () => {
      await service.listClientsPaginated({
        page: 1,
        size: 10,
        search: 'bob',
        filters: { startDate: '2026-04-01', endDate: '2026-04-05' },
      });
      expect(crdQb.andWhere).toHaveBeenCalledTimes(2);
      expect(countQb.innerJoin).toHaveBeenCalled();
      expect(listQb.innerJoin).toHaveBeenCalled();
      expect(countQb.andWhere).toHaveBeenCalledWith(
        '(c.email ILIKE :search OR c.name ILIKE :search)',
        { search: '%bob%' },
      );
      expect(listQb.andWhere).toHaveBeenCalledWith(
        '(c.email ILIKE :search OR c.name ILIKE :search)',
        { search: '%bob%' },
      );
    });

    it('uses parsed ISO datetimes for sent_at when filters are not date-only', async () => {
      await service.listClientsPaginated({
        page: 1,
        size: 10,
        search: '',
        filters: {
          startDate: '2026-04-01T08:00:00.000Z',
          endDate: '2026-04-05T18:30:00.000Z',
        },
      });
      expect(crdQb.andWhere).toHaveBeenNthCalledWith(1, 'crd.sentAt >= :ds', {
        ds: new Date('2026-04-01T08:00:00.000Z'),
      });
      expect(crdQb.andWhere).toHaveBeenNthCalledWith(2, 'crd.sentAt <= :de', {
        de: new Date('2026-04-05T18:30:00.000Z'),
      });
    });

    it('returns paginated response with mapped listing rows and total from count query', async () => {
      const rawRow = {
        id: '42',
        email: 'client@example.com',
        name: 'Client',
        createdAt: new Date('2024-01-01T00:00:00.000Z'),
        updatedAt: new Date('2024-06-01T00:00:00.000Z'),
        reportsSentCount: '3',
        lastReportSentAt: new Date('2026-04-03T12:00:00.000Z'),
      };
      (listQb.getRawMany as jest.Mock).mockResolvedValue([rawRow]);
      (countQb.getCount as jest.Mock).mockResolvedValue(99);

      const result = await service.listClientsPaginated({
        page: 2,
        size: 15,
        search: '',
      });

      expect(result.currentPage).toBe(2);
      expect(result.pageSize).toBe(15);
      expect(result.total).toBe(99);
      expect(result.data).toHaveLength(1);
      expect(result.data[0]).toMatchObject({
        id: 42,
        email: 'client@example.com',
        name: 'Client',
        reportsSentCount: 3,
      });
    });

    it('propagates subquery parameters to count and list joins via setParameters', async () => {
      crdQb.getParameters = jest.fn().mockReturnValue({ ds: 'x', de: 'y' });
      await service.listClientsPaginated({
        page: 1,
        size: 10,
        search: '',
        filters: { startDate: '2026-04-01', endDate: '2026-04-02' },
      });
      expect(countQb.setParameters).toHaveBeenCalledWith({ ds: 'x', de: 'y' });
      expect(listQb.setParameters).toHaveBeenCalledWith({ ds: 'x', de: 'y' });
    });

    // ─── sortBy / sortOrder ─────────────────────────────────────────────

    it('defaults to lastReportSentAt DESC NULLS LAST when no sortBy/sortOrder given', async () => {
      await service.listClientsPaginated({ page: 1, size: 10, search: '' });
      expect(listQb.orderBy).toHaveBeenCalledWith(
        'agg.last_sent',
        'DESC',
        'NULLS LAST',
      );
      expect(listQb.addOrderBy).toHaveBeenCalledWith('c.id', 'DESC');
    });

    it('sorts by name DESC when sortBy=name with no sortOrder', async () => {
      await service.listClientsPaginated({
        page: 1,
        size: 10,
        search: '',
        sortBy: ClientListingSortBy.NAME,
      });
      expect(listQb.orderBy).toHaveBeenCalledWith('c.name', 'DESC', undefined);
    });

    it('sorts by email ASC when sortBy=email and sortOrder=ASC', async () => {
      await service.listClientsPaginated({
        page: 1,
        size: 10,
        search: '',
        sortBy: ClientListingSortBy.EMAIL,
        sortOrder: SortDirection.ASC,
      });
      expect(listQb.orderBy).toHaveBeenCalledWith('c.email', 'ASC', undefined);
    });

    it('sorts by createdAt ASC when sortBy=createdAt and sortOrder=ASC', async () => {
      await service.listClientsPaginated({
        page: 1,
        size: 10,
        search: '',
        sortBy: ClientListingSortBy.CREATED_AT,
        sortOrder: SortDirection.ASC,
      });
      expect(listQb.orderBy).toHaveBeenCalledWith(
        'c.createdAt',
        'ASC',
        undefined,
      );
    });

    it('sorts by reportsSentCount DESC when sortBy=reportsSentCount', async () => {
      await service.listClientsPaginated({
        page: 1,
        size: 10,
        search: '',
        sortBy: ClientListingSortBy.REPORTS_SENT_COUNT,
      });
      expect(listQb.orderBy).toHaveBeenCalledWith(
        'CAST(COALESCE(agg.cnt, 0) AS INTEGER)',
        'DESC',
        undefined,
      );
    });

    it('sorts by id DESC when sortBy=id', async () => {
      await service.listClientsPaginated({
        page: 1,
        size: 10,
        search: '',
        sortBy: ClientListingSortBy.ID,
      });
      expect(listQb.orderBy).toHaveBeenCalledWith('c.id', 'DESC', undefined);
    });

    it('sorts by id ASC when sortBy=id and sortOrder=ASC', async () => {
      await service.listClientsPaginated({
        page: 1,
        size: 10,
        search: '',
        sortBy: ClientListingSortBy.ID,
        sortOrder: SortDirection.ASC,
      });
      expect(listQb.orderBy).toHaveBeenCalledWith('c.id', 'ASC', undefined);
    });

    it('applies NULLS LAST when sortBy=lastReportSentAt explicitly with default sort direction', async () => {
      await service.listClientsPaginated({
        page: 1,
        size: 10,
        search: '',
        sortBy: ClientListingSortBy.LAST_REPORT_SENT_AT,
      });
      expect(listQb.orderBy).toHaveBeenCalledWith(
        'agg.last_sent',
        'DESC',
        'NULLS LAST',
      );
    });

    it('applies NULLS LAST and ASC direction when sortBy=lastReportSentAt and sortOrder=ASC', async () => {
      await service.listClientsPaginated({
        page: 1,
        size: 10,
        search: '',
        sortBy: ClientListingSortBy.LAST_REPORT_SENT_AT,
        sortOrder: SortDirection.ASC,
      });
      expect(listQb.orderBy).toHaveBeenCalledWith(
        'agg.last_sent',
        'ASC',
        'NULLS LAST',
      );
    });

    it('uses ASC direction for default column when sortOrder=ASC and no sortBy', async () => {
      await service.listClientsPaginated({
        page: 1,
        size: 10,
        search: '',
        sortOrder: SortDirection.ASC,
      });
      expect(listQb.orderBy).toHaveBeenCalledWith(
        'agg.last_sent',
        'ASC',
        'NULLS LAST',
      );
    });

    it('does not apply NULLS LAST for non-nullable columns (id, name, email, createdAt, reportsSentCount)', async () => {
      for (const sortBy of [
        ClientListingSortBy.ID,
        ClientListingSortBy.NAME,
        ClientListingSortBy.EMAIL,
        ClientListingSortBy.CREATED_AT,
        ClientListingSortBy.REPORTS_SENT_COUNT,
      ] as const) {
        // reset mocks for each iteration
        crdQb = mockSubqueryChain();
        (crdRepo as { createQueryBuilder?: jest.Mock }).createQueryBuilder =
          jest.fn().mockReturnValue(crdQb);
        countQb = mockClientChain('getCount', 0);
        listQb = mockClientChain('getRawMany', []);
        let n = 0;
        (clientRepo as { createQueryBuilder?: jest.Mock }).createQueryBuilder =
          jest.fn().mockImplementation(() => (n++ === 0 ? countQb : listQb));

        await service.listClientsPaginated({
          page: 1,
          size: 10,
          search: '',
          sortBy,
        });
        const [, , nullsArg] = (listQb.orderBy as jest.Mock).mock.calls[0];
        expect(nullsArg).toBeUndefined();
      }
    });
  });
});
