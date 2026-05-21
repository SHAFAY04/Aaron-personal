import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ILike, In, Repository } from 'typeorm';
import { CustomFieldModel } from './entities/custom-field.entity';
import {
  CreateCustomFieldRequest,
  CustomFieldListingRequest,
} from './dtos/custom-field.request.dto';

@Injectable()
export class CustomFieldService {
  constructor(
    @InjectRepository(CustomFieldModel)
    private readonly _customFieldRepository: Repository<CustomFieldModel>,
  ) {}

  async create(payload: CreateCustomFieldRequest) {
    // const normalizedKey = CustomFieldService.toTitleCase(payload.keyName);
    const existing = await this._customFieldRepository.findOne({
      where: { keyName: ILike(payload.keyName), section: payload.section },
    });
    if (existing) {
      throw new ConflictException(
        `Custom field "${payload.keyName}" already exists for this section`,
      );
    }
    return this._customFieldRepository.save(
      this._customFieldRepository.create({
        keyName: payload.keyName,
        section: payload.section,
      }),
    );
  }

  async validateFieldIds(ids: number[]): Promise<CustomFieldModel[]> {
    if (!ids.length) return [];
    const uniqueIds = [...new Set(ids)];
    const records = await this._customFieldRepository.find({
      where: { id: In(uniqueIds) },
    });
    if (records.length !== uniqueIds.length) {
      const foundIds = new Set(records.map((r) => r.id));
      const missing = uniqueIds.filter((id) => !foundIds.has(id));
      throw new BadRequestException(
        `Custom field(s) not found: ${missing.join(', ')}`,
      );
    }
    return records;
  }

  async listing(payload: CustomFieldListingRequest) {
    const qb = this._customFieldRepository.createQueryBuilder('cf');

    if (payload.section != null) {
      qb.andWhere('cf.section = :section', { section: payload.section });
    }

    if (payload.search) {
      qb.andWhere('cf.key_name ILIKE :search', {
        search: `%${payload.search}%`,
      });
    }

    qb.orderBy('cf.key_name', 'ASC');

    const skip = (payload.page - 1) * payload.size;
    qb.skip(skip).take(payload.size);

    const [data, total] = await qb.getManyAndCount();
    return { data, total, page: payload.page, size: payload.size };
  }

  async delete(id: number) {
    await this._customFieldRepository.delete(id);
    return { success: true };
  }
}
