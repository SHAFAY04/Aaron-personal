import { Test, TestingModule } from '@nestjs/testing';
import { ClientController } from './client.controller';
import { ClientService } from './client.service';
import { SortDirection } from 'src/modules/base/base.request';
import { ClientListingSortBy } from './dtos/client-listing.request';

describe('ClientController', () => {
  let controller: ClientController;
  let clientService: jest.Mocked<
    Pick<
      ClientService,
      | 'mailToClient'
      | 'listClientsPaginated'
      | 'listClientReportsPaginated'
      | 'getPresignedUrlForDelivery'
      | 'resendDelivery'
      | 'createClient'
      | 'searchClients'
      | 'updateClient'
      | 'deleteClient'
      | 'deleteClientReportDocument'
    >
  >;

  beforeEach(async () => {
    clientService = {
      mailToClient: jest.fn().mockResolvedValue(undefined),
      listClientsPaginated: jest.fn().mockResolvedValue({ data: [], total: 0 }),
      listClientReportsPaginated: jest
        .fn()
        .mockResolvedValue({ data: [], total: 0 }),
      getPresignedUrlForDelivery: jest
        .fn()
        .mockResolvedValue({ url: 'https://s3' }),
      resendDelivery: jest.fn().mockResolvedValue(undefined),
      createClient: jest
        .fn()
        .mockResolvedValue({ id: 1, email: 'a@b.com', name: 'A' }),
      searchClients: jest.fn().mockResolvedValue([]),
      updateClient: jest
        .fn()
        .mockResolvedValue({ id: 1, email: 'a@b.com', name: 'Updated' }),
      deleteClient: jest.fn().mockResolvedValue(undefined),
      deleteClientReportDocument: jest.fn().mockResolvedValue(undefined),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [ClientController],
      providers: [{ provide: ClientService, useValue: clientService }],
    }).compile();

    controller = module.get(ClientController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('mailToClient', () => {
    it('delegates to service', async () => {
      const payload = {
        propertyId: 1,
        to: [{ email: 'a@b.com', name: 'A' }],
      } as never;
      await controller.mailToClient(payload);
      expect(clientService.mailToClient).toHaveBeenCalledWith(payload);
    });
  });

  describe('listClients', () => {
    it('passes pagination body', async () => {
      await controller.listClients({ page: 2, size: 5, search: 'x' });
      expect(clientService.listClientsPaginated).toHaveBeenCalledWith({
        page: 2,
        size: 5,
        search: 'x',
      });
    });

    it('passes optional delivery date filters', async () => {
      const body = {
        page: 1,
        size: 10,
        search: '',
        filters: { startDate: '2026-04-01', endDate: '2026-04-05' },
      };
      await controller.listClients(body);
      expect(clientService.listClientsPaginated).toHaveBeenCalledWith(body);
    });

    it('passes sortBy and sortOrder to service', async () => {
      const body = {
        page: 1,
        size: 10,
        search: '',
        sortBy: ClientListingSortBy.NAME,
        sortOrder: SortDirection.DESC,
      };
      await controller.listClients(body);
      expect(clientService.listClientsPaginated).toHaveBeenCalledWith(body);
    });

    it('passes sortBy alone (no sortOrder) to service', async () => {
      const body = {
        page: 1,
        size: 10,
        search: '',
        sortBy: ClientListingSortBy.EMAIL,
      };
      await controller.listClients(body);
      expect(clientService.listClientsPaginated).toHaveBeenCalledWith(body);
    });

    it('passes sortOrder alone (no sortBy) to service', async () => {
      const body = {
        page: 1,
        size: 10,
        search: '',
        sortOrder: SortDirection.ASC,
      };
      await controller.listClients(body);
      expect(clientService.listClientsPaginated).toHaveBeenCalledWith(body);
    });

    it('passes sortBy=lastReportSentAt with sortOrder=ASC to service', async () => {
      const body = {
        page: 1,
        size: 10,
        search: '',
        sortBy: ClientListingSortBy.LAST_REPORT_SENT_AT,
        sortOrder: SortDirection.ASC,
      };
      await controller.listClients(body);
      expect(clientService.listClientsPaginated).toHaveBeenCalledWith(body);
    });
  });

  describe('listClientReports', () => {
    it('passes body with optional delivery date filters', async () => {
      const body = {
        page: 1,
        size: 10,
        search: '',
        filters: { startDate: '2026-04-01', endDate: '2026-04-07' },
        sort: SortDirection.ASC,
      };
      await controller.listClientReports(3, body);
      expect(clientService.listClientReportsPaginated).toHaveBeenCalledWith(
        3,
        body,
      );
    });
  });

  describe('presignedUrl', () => {
    it('returns url from service', async () => {
      const r = await controller.presignedUrl(12);
      expect(clientService.getPresignedUrlForDelivery).toHaveBeenCalledWith(12);
      expect(r).toEqual({ url: 'https://s3' });
    });
  });

  describe('createClient', () => {
    it('delegates to service with email and name', async () => {
      const result = await controller.createClient({
        email: 'a@b.com',
        name: 'A',
      });
      expect(clientService.createClient).toHaveBeenCalledWith('a@b.com', 'A');
      expect(result).toEqual({ id: 1, email: 'a@b.com', name: 'A' });
    });
  });

  describe('searchClients', () => {
    it('passes query string to service', async () => {
      clientService.searchClients.mockResolvedValue([
        { id: 1, name: 'Alice', email: 'alice@test.com' },
      ]);
      const result = await controller.searchClients('alice');
      expect(clientService.searchClients).toHaveBeenCalledWith('alice');
      expect(result).toHaveLength(1);
    });
  });

  describe('updateClient', () => {
    it('passes clientId and payload to service', async () => {
      await controller.updateClient(1, { name: 'Updated', email: 'new@b.com' });
      expect(clientService.updateClient).toHaveBeenCalledWith(1, {
        name: 'Updated',
        email: 'new@b.com',
      });
    });
  });

  describe('deleteClient', () => {
    it('delegates to service and returns success', async () => {
      const result = await controller.deleteClient(1);
      expect(clientService.deleteClient).toHaveBeenCalledWith(1);
      expect(result).toEqual({ success: true });
    });
  });

  describe('deleteReportDelivery', () => {
    it('delegates to service and returns success', async () => {
      const result = await controller.deleteReportDelivery(5);
      expect(clientService.deleteClientReportDocument).toHaveBeenCalledWith(5);
      expect(result).toEqual({ success: true });
    });
  });

  describe('resend', () => {
    it('delegates to service and returns success', async () => {
      const result = await controller.resend(3);
      expect(clientService.resendDelivery).toHaveBeenCalledWith(3);
      expect(result).toEqual({ success: true });
    });
  });
});
