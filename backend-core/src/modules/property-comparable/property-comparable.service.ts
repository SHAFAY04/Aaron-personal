import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { PropertyComparableModel } from './entities/property-comparable.entity';
import { PropertyModel } from '../property/entities/property.entity';
import { PropertyViewModel } from '../property/entities/property-view.entity';
import { ComparableListingRequest } from '../realestateapi/realestateapi.request';
import { RealestateapiService } from '../realestateapi/realestateapi.service';
import { MapToComparablePropertyListResponse } from 'src/helpers/mapping.helper';
import { PropertyRequest } from '../property/property.request';
import { PropertyHelperService } from '../property-helper/property-helper.service';
import { normalizePropertyType } from 'src/helpers/property-type-normalize.helper';
import { ListingResponse } from '../base/base.response';
import { mapToPropertyTypesListing } from 'src/helpers/mapping.helper';
import { ComparableListingByPropertyRequest } from './dtos/property-comparable.request.dto';

@Injectable()
export class PropertyComparableService {
  constructor(
    @InjectRepository(PropertyComparableModel)
    private readonly _propertyComparableModelRepository: Repository<PropertyComparableModel>,
    @InjectRepository(PropertyModel)
    private readonly _propertyModelRepository: Repository<PropertyModel>,
    @InjectRepository(PropertyViewModel)
    private readonly _propertyViewModelRepository: Repository<PropertyViewModel>,
    private readonly _realestateapiService: RealestateapiService,
    private readonly _propertyHelperService: PropertyHelperService,
  ) {}

  async getComparableListing(payload: ComparableListingByPropertyRequest) {

    let relations = ['propertyInfos','lotInfos']
    if (payload.includePolygon) {
      relations.push('parcelBoundaries')
    }
    
    const property = await this._propertyModelRepository.findOne({
      where: { id: payload.propertyId },
      relations: relations,
    });

    if (!property) {
      throw new NotFoundException(
        `Property not found with given propertyId ${payload.propertyId}`,
      );
    }

    const existingComparables =
      await this._propertyComparableModelRepository.find({
        where: { propertyId: payload.propertyId },
      });
    const comparablesMap = new Map<number, boolean>();

    if (existingComparables.length > 0) {
      for (let entry of existingComparables) {
        comparablesMap.set(entry.comparableId, entry.isActive);
      }

      const cachedProperties: PropertyModel[] = [];
      for (const entry of existingComparables) {
        const comp = await this._propertyHelperService.fetchPropertyDataV2(
          { propertyId: entry.comparableId } as PropertyRequest,
          true,
        );
        if (comp) cachedProperties.push(comp);
      }
      const filtered = this.applyComparableFilters(cachedProperties, payload);
      // Mark comparable as fetched in property_view
      await this._propertyViewModelRepository.update(
        { propertyId: payload.propertyId },
        { isComparableFetched: true },
      );
      let result = MapToComparablePropertyListResponse(filtered, comparablesMap);
      
      if (!payload.includePolygon) {
        result = result.map((res) => {
          delete (res as any).polygon;
          return res;
        });
      }
      return result;
    }

    const comparablePayload = new ComparableListingRequest();
    comparablePayload.propertyType = property.propertyType;
    comparablePayload.buildingAreaInSquareFoot =
      Number(property.propertyInfos?.[0]?.buildingSquareFeet) || 0;
    comparablePayload.lastSalePrice = Number(property.lastSalePrice) || 0;
    comparablePayload.latitude =
      Number(property.propertyInfos?.[0]?.latitude) || 0;
    comparablePayload.longitude =
      Number(property.propertyInfos?.[0]?.longitude) || 0;

    const comparableListing =
      await this._realestateapiService.comparableListing(comparablePayload);

    const comparableListingProperties: any[] = [];
    for (const item of comparableListing.data) {
      const isSubjectProperty =
        item.id && `${item.id}` === `${property.realEstatePropertyId ?? ''}`;

      if (item.id && !isSubjectProperty) {
        const currentComparableProperty =
          await this._propertyHelperService.fetchPropertyDataV2(
            {
              realestatePropertyId: Number.parseInt(item.id),
            } as PropertyRequest,
            true,
          );
        comparableListingProperties.push(currentComparableProperty);
      }
    }

    let propertyComparables: PropertyComparableModel[] = [];
    for (const comp of comparableListingProperties) {
      const entry = this._propertyComparableModelRepository.create({
        propertyId: payload.propertyId,
        comparableId: comp.id,
        isActive: false,
      });

      propertyComparables.push(entry);
      comparablesMap.set(comp.id, false);
    }
    await this._propertyComparableModelRepository.save(propertyComparables);
    // Mark comparable as fetched in property_view
    await this._propertyViewModelRepository.update(
      { propertyId: payload.propertyId },
      { isComparableFetched: true },
    );

    const filtered = this.applyComparableFilters(
      comparableListingProperties,
      payload,
    );
    return MapToComparablePropertyListResponse(filtered, comparablesMap);
  }

  private applyComparableFilters(
    properties: PropertyModel[],
    filters?: ComparableListingByPropertyRequest,
  ): PropertyModel[] {
    if (!filters) return properties;

    const normalizedType = normalizePropertyType(
      filters.comparablePropertyType,
    );
    const fromBound = this.parseComparableDateBound(
      filters.comparableSaleDateFrom,
      false,
    );
    // When only saleDateFrom is provided (no saleDateTo), treat as exact single-day match
    const toBound = filters.comparableSaleDateTo
      ? this.parseComparableDateBound(filters.comparableSaleDateTo, true)
      : fromBound
        ? this.parseComparableDateBound(filters.comparableSaleDateFrom, true)
        : null;
    const searchLower = filters.search?.trim()?.toLowerCase();

    if (
      !normalizedType &&
      fromBound == null &&
      toBound == null &&
      !searchLower
    ) {
      return properties;
    }

    return properties.filter((p) => {
      if (normalizedType) {
        const t = normalizePropertyType(p.propertyType);
        if (t !== normalizedType) return false;
      }
      if (fromBound != null || toBound != null) {
        const sale = this.getLastSaleDateForFilter(p);
        if (!sale) return false;
        if (fromBound != null && sale < fromBound) return false;
        if (toBound != null && sale > toBound) return false;
      }
      if (searchLower) {
        const address = (
          p.propertyInfos?.[0]?.address?.address ?? ''
        ).toLowerCase();
        if (!address.includes(searchLower)) return false;
      }
      return true;
    });
  }

  private getLastSaleDateForFilter(property: PropertyModel): Date | null {
    const fromRelation = property.lastSales?.[0]?.saleDate;
    if (fromRelation) {
      const d =
        fromRelation instanceof Date
          ? fromRelation
          : new Date(fromRelation as string);
      return Number.isNaN(d.getTime()) ? null : d;
    }
    if (property.lastSaleDate) {
      const d = new Date(property.lastSaleDate);
      return Number.isNaN(d.getTime()) ? null : d;
    }
    return null;
  }

  /**
   * Inclusive day bounds in UTC: `from` starts at 00:00:00.000, `to` ends at 23:59:59.999.
   */
  private parseComparableDateBound(
    raw: string | undefined,
    endOfDay: boolean,
  ): Date | null {
    if (!raw?.trim()) return null;
    const s = raw.trim();
    const ymd = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
    if (ymd) {
      const y = Number(ymd[1]);
      const m = Number(ymd[2]);
      const d = Number(ymd[3]);
      if (endOfDay) {
        return new Date(Date.UTC(y, m - 1, d, 23, 59, 59, 999));
      }
      return new Date(Date.UTC(y, m - 1, d, 0, 0, 0, 0));
    }
    const parsed = new Date(s);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }

  async updateComparableListingStatus(
    propertyId: number,
    comparablePropertyIds: number[],
  ) {
    if (!comparablePropertyIds || comparablePropertyIds.length === 0) {
      await this._propertyComparableModelRepository.update(
        { propertyId },
        { isActive: false },
      );
      return true;
    }

    const ids = comparablePropertyIds.map((id) => Number(id));

    await this._propertyComparableModelRepository.update(
      {
        propertyId,
      },
      {
        isActive: false,
      },
    );

    await this._propertyComparableModelRepository.update(
      {
        propertyId,
        comparableId: In(ids),
      },
      {
        isActive: true,
      },
    );

    return true;
  }

  async softDeleteByPropertyId(propertyId: number) {
    await this._propertyComparableModelRepository.softDelete({ propertyId });
  }

  async getComparableListingPropertyTypes(payload: {
    page: number;
    size: number;
    search?: string;
  }): Promise<ListingResponse<string[]>> {
    const q = payload.search?.trim();
    const skip = (payload.page - 1) * payload.size;
    const params: any[] = [];
    let i = 1;
    let whereSearchSql = '';
    if (q) {
      whereSearchSql = `AND property_type ILIKE $${i++}`;
      params.push(`%${q}%`);
    }
    const limitSql = `LIMIT $${i++}`;
    params.push(payload.size);
    const offsetSql = `OFFSET $${i++}`;
    params.push(skip);

    const totalParams = q ? [`%${q}%`] : [];
    const totalRows: { total: string }[] =
      await this._propertyModelRepository.query(
        `
      SELECT COUNT(*)::int AS total
      FROM (
        SELECT DISTINCT property_type AS type
        FROM property
        WHERE deleted_at IS NULL
          AND property_type IS NOT NULL
          AND TRIM(property_type) <> ''
          ${q ? `AND property_type ILIKE $1` : ``}
      ) sub
      `,
        totalParams,
      );
    const total = Number(totalRows?.[0]?.total ?? 0);

    const rows: { type: string }[] = await this._propertyModelRepository.query(
      `
      SELECT DISTINCT property_type AS type
      FROM property
      WHERE deleted_at IS NULL
        AND property_type IS NOT NULL
        AND TRIM(property_type) <> ''
        ${whereSearchSql}
      ORDER BY property_type
      ${limitSql}
      ${offsetSql}
      `,
      params,
    );
    const sorted = rows
      .map((r) => r.type)
      .filter((t) => t != null && String(t).trim() !== '')
      .sort((a, b) => a.localeCompare(b));
    return mapToPropertyTypesListing(sorted, total, payload.page, payload.size);
  }
}
