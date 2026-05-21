import { MediaStatusEnum, MediaTypeEnum } from 'src/modules/media/entities/media.entity';
import { ClientReportDocumentModel } from 'src/modules/client/entities/client-report-document.entity';
import { PropertyReportDocumentModel } from 'src/modules/property-report-document/entities/property-report-document.entity';
import { MediaModel } from 'src/modules/media/entities/media.entity';
import {
  mapClientListingItemFromRawRow,
  mapToClientPaginatedResponse,
  mapClientReportDeliveryListingItem,
} from './client.mapper';
import * as mediaMapper from './media.mapper';

jest.mock('./media.mapper', () => ({
  MapToMediaResponse: jest.fn(),
}));

describe('client.mapper', () => {
  beforeEach(() => {
    jest.mocked(mediaMapper.MapToMediaResponse).mockResolvedValue({
      id: 99,
      url: 'https://signed.example/test',
      viewUrl: 'https://signed.example/test',
      downloadUrl: 'https://signed.example/test',
      meta: { name: 'report.pdf' },
      type: MediaTypeEnum.pdf,
      status: MediaStatusEnum.active,
    });
  });

  describe('mapClientListingItemFromRawRow', () => {
    it('maps raw query row to ClientListingItemResponse', () => {
      const row = {
        id: '1',
        email: 'a@b.com',
        name: 'Ann',
        createdAt: new Date('2020-01-01'),
        updatedAt: new Date('2020-01-02'),
        reportsSentCount: '3',
        lastReportSentAt: new Date('2020-02-01'),
      };
      const r = mapClientListingItemFromRawRow(row);
      expect(r.id).toBe(1);
      expect(r.email).toBe('a@b.com');
      expect(r.name).toBe('Ann');
      expect(r.reportsSentCount).toBe(3);
      expect(r.lastReportSentAt).toEqual(row.lastReportSentAt);
    });

    it('handles null lastReportSentAt', () => {
      const r = mapClientListingItemFromRawRow({
        id: 2,
        email: 'x@y.com',
        name: 'X',
        createdAt: new Date(),
        updatedAt: new Date(),
        reportsSentCount: 0,
        lastReportSentAt: null,
      });
      expect(r.lastReportSentAt).toBeNull();
    });
  });

  describe('mapToClientPaginatedResponse', () => {
    it('fills ListingResponse', () => {
      const items = [{ id: 1 } as never];
      const res = mapToClientPaginatedResponse(items, 100, 2, 10);
      expect(res.total).toBe(100);
      expect(res.currentPage).toBe(2);
      expect(res.pageSize).toBe(10);
      expect(res.data).toBe(items);
      expect(res.hasPrevPage).toBe(true);
      expect(res.hasNextPage).toBe(true);
    });
  });

  describe('mapClientReportDeliveryListingItem', () => {
    it('maps delivery with media via MapToMediaResponse', async () => {
      const media = { id: 5 } as MediaModel;
      const prd = {
        propertyAddressSnapshot: '1 Main',
        reportTitleSnapshot: 'Title',
        reportTypeSnapshot: 'Insight',
        version: 2,
        propertyReportId: 10,
        media,
      } as PropertyReportDocumentModel;

      const delivery = {
        id: 20,
        sentAt: new Date(),
        reportDisplayName: 'Custom',
        propertyReportDocumentId: 30,
        propertyReportDocument: prd,
      } as ClientReportDocumentModel;

      const r = await mapClientReportDeliveryListingItem(delivery);
      expect(r.clientReportDocumentId).toBe(20);
      expect(r.propertyReportDocumentId).toBe(30);
      expect(r.reportDisplayName).toBe('Custom');
      expect(r.media.url).toBe('https://signed.example/test');
      expect(mediaMapper.MapToMediaResponse).toHaveBeenCalledWith(media);
    });

    it('falls back reportDisplayName to address snapshot', async () => {
      const media = { id: 5 } as MediaModel;
      const prd = {
        propertyAddressSnapshot: '99 Oak',
        reportTitleSnapshot: 'T',
        reportTypeSnapshot: 'Insight',
        version: 1,
        propertyReportId: 1,
        media,
      } as PropertyReportDocumentModel;

      const delivery = {
        id: 1,
        sentAt: new Date(),
        reportDisplayName: null,
        propertyReportDocumentId: 2,
        propertyReportDocument: prd,
      } as ClientReportDocumentModel;

      const r = await mapClientReportDeliveryListingItem(delivery);
      expect(r.reportDisplayName).toBe('99 Oak');
    });
  });
});
