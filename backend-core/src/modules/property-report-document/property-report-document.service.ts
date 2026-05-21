import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Not, Repository } from 'typeorm';
import { PropertyReportDocumentModel } from './entities/property-report-document.entity';
import { ClientReportDocumentModel } from '../client/entities/client-report-document.entity';
import { MediaService } from '../media/media.service';
import { CreatePropertyReportDocumentForVersionDto } from './dtos/property-report-document.dto';

@Injectable()
export class PropertyReportDocumentService {
  constructor(
    @InjectRepository(PropertyReportDocumentModel)
    private readonly prdRepo: Repository<PropertyReportDocumentModel>,
    @InjectRepository(ClientReportDocumentModel)
    private readonly crdRepo: Repository<ClientReportDocumentModel>,

    private readonly mediaService: MediaService,
  ) {}

  async findByPropertyReportIdAndVersion(
    propertyReportId: number,
    version: number,
  ): Promise<PropertyReportDocumentModel | null> {
    const prd = await this.prdRepo.findOne({
      where: { propertyReportId, version },
      relations: ['media'],
      // withDeleted: true,
    });
    // if (prd && prd.deletedAt) {
    //   await this.prdRepo.recover(prd);
    // }
    return prd;
  }

  async findById(id: number): Promise<PropertyReportDocumentModel | null> {
    return this.prdRepo.findOne({
      where: { id },
      relations: ['media'],
    });
  }

  async createForVersion(
    params: CreatePropertyReportDocumentForVersionDto,
  ): Promise<PropertyReportDocumentModel> {
    const media = await this.mediaService.createBackendPdfUpload(
      params.pdfBuffer,
      'report.pdf',
      params.propertyAddressSnapshot,
      params.version,
    );
    const row = this.prdRepo.create({
      propertyReportId: params.propertyReportId,
      mediaId: media.id,
      version: params.version,
      propertyAddressSnapshot: params.propertyAddressSnapshot,
      reportTypeSnapshot: params.reportTypeSnapshot,
      reportTitleSnapshot: params.reportTitleSnapshot,
    });
    return this.prdRepo.save(row);
  }

  /**
   * Removes stored PDF rows (and marks media) when no client delivery references them.
   * @param excludePropertyReportDocumentIds Skip these ids (e.g. a row just created before junction inserts exist).
   */
  async softDeleteOrphansForPropertyReport(
    propertyReportId: number,
    options?: { excludePropertyReportDocumentIds?: number[] },
  ): Promise<void> {
    const excludeIds = options?.excludePropertyReportDocumentIds ?? [];
    const where =
      excludeIds.length > 0
        ? { propertyReportId, id: Not(In(excludeIds)) }
        : { propertyReportId };
    const docs = await this.prdRepo.find({ where });
    for (const doc of docs) {
      const refCount = await this.crdRepo.count({
        where: { propertyReportDocumentId: doc.id },
      });
      if (refCount === 0) {
        await this.prdRepo.softDelete({ id: doc.id });
        await this.mediaService.markForDeletionById(doc.mediaId);
      }
    }
  }

  /**
   * Checks an explicit list of PropertyReportDocument ids and soft-deletes any
   * that have zero remaining ClientReportDocument references (non-deleted).
   */
  async softDeleteOrphansByDocumentIds(
    propertyReportDocumentIds: number[],
  ): Promise<void> {
    if (propertyReportDocumentIds.length === 0) return;

    const docs = await this.prdRepo.find({
      where: { id: In(propertyReportDocumentIds) },
    });

    for (const doc of docs) {
      const refCount = await this.crdRepo.count({
        where: { propertyReportDocumentId: doc.id },
      });
      if (refCount === 0) {
        await this.prdRepo.softDelete({ id: doc.id });
        await this.mediaService.markForDeletionById(doc.mediaId);
      }
    }
  }
}
