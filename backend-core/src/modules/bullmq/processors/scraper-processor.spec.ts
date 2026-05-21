import axios from 'axios';
import { ScraperProcessor } from './scraper-processor';
import {
  ExternalInfoStatusEnum,
  SourceTypeEnum,
} from 'src/modules/property/entities/property-external-info.entity';

jest.mock('axios');
jest.mock('src/helpers/env.helper', () => ({
  AppEnv: jest.fn(() => 'http://localhost:8000'),
}));
jest.mock('src/helpers/scraper-mappers', () => ({
  mapWashingtonScraperData: jest.fn(),
  mapBentonScraperData: jest.fn(),
}));
jest.mock('src/helpers/web-data-conflict.helper', () => ({
  detectMultiSourceFieldConflicts: jest.fn(() => []),
  applyNonConflictingValues: jest.fn(),
  hasAnyChainConflict: jest.fn(() => false),
  mergePrimaryChainFromSources: jest.fn(() => []),
  toPlainChainEntries: jest.fn(() => []),
  buildSourceGroupedChainConflicts: jest.fn(() => []),
  stripConflictingFieldsFromResponse: jest.fn(),
}));
jest.mock('src/helpers/property-view-reference.helper', () => ({
  getChainEntries: jest.fn(() => []),
  setChainEntries: jest.fn(),
  extractSourceUrlFromScraperPayload: jest.fn(() => 'https://source.example'),
  buildAssessorWebDataEnvelope: jest.fn((data, link) => ({ assessor: { data, link } })),
}));
jest.mock('src/helpers/property-view-conflicts.helper', () => ({
  computeHasConflictsFromPropertyViewData: jest.fn(() => false),
}));
jest.mock('src/helpers/property-type-normalize.helper', () => ({
  extractNormalizedPropertyTypeFromViewPayload: jest.fn(() => null),
}));

const mockedAxios = axios as jest.Mocked<typeof axios>;

describe('ScraperProcessor', () => {
  const externalInfoRepository = {
    findOne: jest.fn(),
    save: jest.fn(),
    update: jest.fn(),
  };
  const propertyViewRepository = {
    findOne: jest.fn(),
    save: jest.fn(),
  };

  let processor: ScraperProcessor;

  beforeEach(() => {
    jest.clearAllMocks();
    processor = new ScraperProcessor(
      externalInfoRepository as any,
      propertyViewRepository as any,
    );
  });

  it('marks external info failed when mapper returns null', async () => {
    const { mapWashingtonScraperData } = jest.requireMock(
      'src/helpers/scraper-mappers',
    );

    propertyViewRepository.findOne.mockResolvedValue({
      propertyId: 7,
      data: { core: {} },
    });
    externalInfoRepository.findOne.mockResolvedValue({
      propertyId: 7,
      sourceType: SourceTypeEnum.scraper,
    });
    mapWashingtonScraperData.mockReturnValue(null);
    mockedAxios.get.mockResolvedValue({ data: { any: 'payload' } } as any);

    await processor.process({
      id: 'job-1',
      data: { propertyId: 7, county: 'washington', apn: 'abc' },
    } as any);

    expect(externalInfoRepository.save).toHaveBeenCalledWith(
      expect.objectContaining({
        status: ExternalInfoStatusEnum.failed,
        sourceType: SourceTypeEnum.scraper,
      }),
    );
    expect(propertyViewRepository.save).toHaveBeenCalled();
  });

  it('saves merged property view on successful scrape', async () => {
    const { mapWashingtonScraperData } = jest.requireMock(
      'src/helpers/scraper-mappers',
    );

    propertyViewRepository.findOne.mockResolvedValue({
      propertyId: 11,
      data: { core: {}, conflicts: { fields: [] } },
    });
    externalInfoRepository.findOne.mockResolvedValue({
      propertyId: 11,
      sourceType: SourceTypeEnum.scraper,
    });
    mapWashingtonScraperData.mockReturnValue({
      core: { chainOfTitle: { data: [], reference: {} } },
      webData: { lotSize: '1000' },
    });
    mockedAxios.get.mockResolvedValue({ data: { any: 'payload' } } as any);

    await processor.process({
      id: 'job-2',
      data: { propertyId: 11, county: 'washington', apn: 'xyz' },
    } as any);

    expect(externalInfoRepository.save).toHaveBeenCalledWith(
      expect.objectContaining({
        status: ExternalInfoStatusEnum.active,
        sourceType: SourceTypeEnum.scraper,
      }),
    );
    expect(propertyViewRepository.save).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          isAssessorDataFetched: true,
          webData: expect.any(Object),
        }),
      }),
    );
  });

  it('preserves existing web-search webData blocks when merging assessor', async () => {
    const { mapWashingtonScraperData } = jest.requireMock(
      'src/helpers/scraper-mappers',
    );
    const loopnetBlock = {
      data: { zoning: 'X' },
      reference: { chip: 'Web (loopnet)', link: 'https://loopnet.example/' },
    };

    propertyViewRepository.findOne.mockResolvedValue({
      propertyId: 22,
      data: {
        core: {},
        conflicts: { fields: [], chainOfTitle: [] },
        webData: { loopnet: loopnetBlock },
      },
    });
    externalInfoRepository.findOne.mockResolvedValue({
      propertyId: 22,
      sourceType: SourceTypeEnum.scraper,
    });
    mapWashingtonScraperData.mockReturnValue({
      core: { chainOfTitle: { data: [], reference: {} } },
      webData: { siteArea: '1 acre' },
    });
    mockedAxios.get.mockResolvedValue({ data: { any: 'payload' } } as any);

    await processor.process({
      id: 'job-3',
      data: { propertyId: 22, county: 'washington', apn: 'xyz' },
    } as any);

    const saveCall = propertyViewRepository.save.mock.calls[0][0];
    expect(saveCall.data.webData).toMatchObject({
      loopnet: loopnetBlock,
      assessor: expect.any(Object),
    });
  });
});
