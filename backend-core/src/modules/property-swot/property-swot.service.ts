import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PropertySwotModel } from './entities/property-swot.entity';
import { PropertyModel } from '../property/entities/property.entity';
import { PropertyViewModel } from '../property/entities/property-view.entity';
import { OpenaiManagerService } from '../openai-manager/openai-manager.service';
import {
  GenerateSwotDTO,
  PatchSwotDTO,
} from './dtos/property-swot.request.dto';
import { ensurePropertyDetailCoreLayout } from 'src/helpers/property-detail-core-layout.helper';

@Injectable()
export class PropertySwotService {
  constructor(
    @InjectRepository(PropertySwotModel)
    private readonly _propertySwotRepository: Repository<PropertySwotModel>,
    @InjectRepository(PropertyModel)
    private readonly _propertyRepository: Repository<PropertyModel>,
    @InjectRepository(PropertyViewModel)
    private readonly _propertyViewRepository: Repository<PropertyViewModel>,
    private readonly _openaiManagerService: OpenaiManagerService,
  ) {}

  async generate(payload: GenerateSwotDTO) {
    const { propertyId, instructions, existingSwotData } = payload;

    const property = await this._propertyRepository.findOne({
      where: { id: propertyId },
    });
    if (!property) {
      throw new NotFoundException(`Property not found ${propertyId}.`);
    }

    // Get property view data as context for the prompt
    const propertyView = await this._propertyViewRepository.findOne({
      where: { propertyId },
    });
    if(!propertyView) {
      throw new NotFoundException(`Property view not found for property ${propertyId}.`);
    }

    const viewData: Record<string, any> = { ...propertyView.data };
    ensurePropertyDetailCoreLayout(viewData);
    const core = viewData.core ?? {};

    const tempData = {
      basicInfo: core.basicInfo,
      location: core.location,
      mortgageInformation: core.mortgageInformation,
      lotInfo: core.lotInformation,
      assessmentAndTaxInformation: core.assessmentAndTaxInformation,
      zoningInformation: core.zoningInformation,
      chainOfTitle: core.chainOfTitle,
      webData: viewData.webData,
      documentData: viewData.documentData,
      swotData: existingSwotData || '{}',
    };
    
    const propertyData = tempData
      ? JSON.stringify(tempData)
      : JSON.stringify({ propertyId });

    const swotResult =
      await this._openaiManagerService.getPropertySwotAnalysis(
        propertyData,
        instructions,
        existingSwotData,
      );

    const strengths = swotResult.strengths ?? [];
    const weaknesses = swotResult.weaknesses ?? [];
    const opportunities = swotResult.opportunities ?? [];
    const threats = swotResult.threats ?? [];
    const summary = swotResult.summary ?? null;

    // Find existing record or create new one
    let record = await this._propertySwotRepository.findOne({
      where: { propertyId },
    });

    if (record) {
      record.strengths = strengths;
      record.weaknesses = weaknesses;
      record.opportunities = opportunities;
      record.threats = threats;
      record.summary = summary;
      record.instructions = instructions ?? null;
      record.isCustom = false;
    } else {
      record = this._propertySwotRepository.create({
        propertyId,
        strengths,
        weaknesses,
        opportunities,
        threats,
        summary,
        instructions: instructions ?? null,
        isCustom: false,
      });
    }

    record=await this._propertySwotRepository.save(record);
    return record;
  }

  async patch(payload: PatchSwotDTO) {
    const { propertyId,isActive,  ...updates } = payload;

    let record = await this._propertySwotRepository.findOne({
      where: { propertyId },
    });
    if (!record) {
      throw new NotFoundException(`SWOT record not found for property ${propertyId}.`);
    }

    if (updates.strengths != null && updates.strengths.length>0) record.strengths = updates.strengths;
    if (updates.weaknesses != null && updates.weaknesses.length>0) record.weaknesses = updates.weaknesses;
    if (updates.opportunities != null && updates.opportunities.length>0) record.opportunities = updates.opportunities;
    if (updates.threats != null && updates.threats.length>0) record.threats = updates.threats;
    if (isActive != null) record.isActive = isActive;
    record.isCustom = true;

    record= await this._propertySwotRepository.save(record);
    return record;
  }

  async getByPropertyId(propertyId: number) {
    const record = await this._propertySwotRepository.findOne({
      where: { propertyId },
    }) ?? new PropertySwotModel();
    return record;
  }

  async softDeleteByPropertyId(propertyId: number) {
    await this._propertySwotRepository.softDelete({ propertyId });
  }
}
