import {
  MapToGetMarketContextDocumentResponse,
  MapToMarketContextDocumentListing,
} from './property-market-context-document.mapper';
import { MapToMediaResponse } from './media.mapper';

jest.mock('./media.mapper', () => ({
  MapToMediaResponse: jest.fn(),
}));

describe('property-market-context-document.mapper', () => {
  const mockedMapToMediaResponse = jest.mocked(MapToMediaResponse);

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('MapToGetMarketContextDocumentResponse maps createdAt', async () => {
    const createdAt = new Date('2026-04-03T11:12:13.000Z');
    const mediaResponse = { id: 7, filePath: 'docs/a.pdf' };
    mockedMapToMediaResponse.mockResolvedValue(mediaResponse as never);

    const document: any = {
      id: 10,
      key: 'kb-file-1',
      status: 20,
      createdAt,
      media: { id: 7 },
    };

    const result = await MapToGetMarketContextDocumentResponse(document);

    expect(result.id).toBe(10);
    expect(result.key).toBe('kb-file-1');
    expect(result.status).toBe(20);
    expect(result.media).toEqual(mediaResponse);
    expect(result.createdAt).toBe(createdAt);
  });

  it('MapToMarketContextDocumentListing maps each item including createdAt', async () => {
    const mediaResponse = { id: 1 };
    mockedMapToMediaResponse.mockResolvedValue(mediaResponse as never);

    const firstCreatedAt = new Date('2026-04-01T00:00:00.000Z');
    const secondCreatedAt = new Date('2026-04-02T00:00:00.000Z');

    const docs: any[] = [
      { id: 1, key: 'a', status: 20, createdAt: firstCreatedAt, media: {} },
      { id: 2, key: 'b', status: 15, createdAt: secondCreatedAt, media: {} },
    ];

    const result = await MapToMarketContextDocumentListing(docs);

    expect(result).toHaveLength(2);
    expect(result[0].createdAt).toBe(firstCreatedAt);
    expect(result[1].createdAt).toBe(secondCreatedAt);
  });
});
