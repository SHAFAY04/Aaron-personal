import {
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import axios from 'axios';
import { FindOptionsWhere, Repository } from 'typeorm';
import { AppEnv } from 'src/helpers/env.helper';
import {
  MapToZoneomicsResponse,
  parseWktToLeaflet,
} from 'src/helpers/mapping.helper';
import { ZoneomicsModel } from './entities/zoneomics.entity';
import { ZoneDetailsRequest } from './zoneomics.request';
import { ZoneDetailsResponseDto } from './zoneomics.response';

@Injectable()
export class ZoneomicsService {
  private readonly logger = new Logger(ZoneomicsService.name);
  private baseUrl: string;
  private apiKey: string;

  constructor(
    @InjectRepository(ZoneomicsModel)
    private readonly zoneomicsRepo: Repository<ZoneomicsModel>,
  ) {
    this.baseUrl = AppEnv('ZONEOMICS_API_BASE_URL', 'ZONEOMICS_API_BASE_URL');
    this.apiKey = AppEnv('ZONEOMICS_API_KEY', 'ZONEOMICS_API_KEY');
  }

  private normalizeAddress(address: string | undefined): string | null {
    const trimmed = address?.trim();
    return trimmed ? trimmed.toLowerCase() : null;
  }

  async getZoneDetails(
    payload: ZoneDetailsRequest,
  ): Promise<ZoneDetailsResponseDto> {
    try {
      const addressKey = this.normalizeAddress(payload.address) as string
      //where options for the query address is a must in payload so address is first
      //lat long are optional
      const cacheOr: FindOptionsWhere<ZoneomicsModel>[] = [];
      if (addressKey) {
        cacheOr.push({ address: addressKey });
      }
      if (payload.lat != null && payload.lng != null) {
        cacheOr.push({
          latitude: payload.lat,
          longitude: payload.lng,
        });
      }

      if (cacheOr.length > 0) {
        const cached = await this.zoneomicsRepo.findOne({
          where: cacheOr,
        });
        if (cached?.data) {
          return cached.data;
        }
      }

      const response = await axios.get(`${this.baseUrl}/zoneDetail`, {
        params: {
          api_key: this.apiKey,
          address: payload.address,
          lat: payload.lat,
          lng: payload.lng,
          group_plu: payload.group_plu,
          replace_STF: payload.replace_STF ?? true,
          output_fields: 'parcels,geom,controls,gde-controls,plu',
        },
      });

      const raw = response.data?.data;

      if (!raw) {
        throw new Error('No data found in Zoneomics response');
      }

      this.logger.debug(
        `Zoneomics raw controls (API): ${JSON.stringify(
          (raw as { controls?: unknown })?.controls ?? null,
        )}`,
      );

      const result = MapToZoneomicsResponse(raw);

      this.logger.debug(
        `Zoneomics mapped controls (DTO): ${JSON.stringify(result.controls)}`,
      );

      const latitude = result.lat;
      const longitude = result.lng;

      const rawRecord: Record<string, unknown> =
        raw && typeof raw === 'object' && !Array.isArray(raw)
          ? { ...raw }
          : { value: raw as unknown };

      const dataPlain = JSON.parse(
        JSON.stringify(result),
      ) as ZoneDetailsResponseDto;

      const newRow = this.zoneomicsRepo.create({
        address:addressKey,
        latitude,
        longitude,
        rawData: rawRecord,
        data: dataPlain,
      });

      await this.zoneomicsRepo.save(newRow);

      return result;
    } catch (error) {
      throw new ConflictException(
        'Zoneomics API Error',
        error?.response?.data?.message ?? error.message,
      );
    }
  }

  async getPolygonVisualization(address: string) {
    const rawData = await this.getZoneDetails({ address });

    if (!rawData?.parcels || rawData.parcels.length === 0) {
      throw new NotFoundException(
        'No parcel boundaries found for this address',
      );
    }

    const polygons = rawData.parcels.map((parcel) => {
      return {
        boundary: parseWktToLeaflet(parcel.boundary),
        centroid: [rawData.lat, rawData.lng],
        address: address,
        zone: rawData.zone_details?.zone_code,
      };
    });

    return {
      success: true,
      count: polygons.length,
      data: polygons,
    };
  }
}
