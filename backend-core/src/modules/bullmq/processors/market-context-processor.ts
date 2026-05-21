import { Processor, WorkerHost } from "@nestjs/bullmq";
import { HttpException, HttpStatus, Logger } from "@nestjs/common";
import { Job } from "bullmq";
import { BullmqService } from "../bullmq.service";
import axios, { isAxiosError } from "axios";
import { AppEnv } from "src/helpers/env.helper";
import { PropertyMarketContextDocumentModel, PropertyMarketContextDocumentStatusEnum } from "src/modules/market-context-document/entities/property-market-context-document.entity";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { MediaModel } from "src/modules/media/entities/media.entity";
import { MediaService } from "src/modules/media/media.service";

@Processor('market-context-queue')
export class MarketContextProcessor extends WorkerHost{

    private readonly logger = new Logger(
        BullmqService.name,
      );

    constructor(
        @InjectRepository(PropertyMarketContextDocumentModel)
        private readonly _propertyMarketContextDocumentRepository : Repository<PropertyMarketContextDocumentModel>,

        private readonly mediaService: MediaService,
    ) {
        super()
        this.baseUrl = AppEnv('BACKEND_AI_BASE_URL', 'http://localhost:8000');
        this.logger.log(
          `Knowledge base requests use BACKEND_AI_BASE_URL=${this.baseUrl} (POST /knowledge-base/ask). Copilot and POST /property-market-context-document/answer-query share this upstream.`,
        );
    
    }
    
    private baseUrl: string;

    
    async process(job: Job, token?: string): Promise<any> {
        
        console.log("Starting the market context document Process Upload Job",job.id)
        const { newDocumentId,mediaId} = job.data;
        let newDocument = await this._propertyMarketContextDocumentRepository.findOne({ where: { id: newDocumentId }}) as PropertyMarketContextDocumentModel
        const media = await this.mediaService.getMediaById(mediaId);
    
        try {
            const ingestResponse = await axios.post(
              `${this.baseUrl}/knowledge-base/ingest`,
              {
                preSignedUrl: media.url,
                fileName: newDocument?.key,
                fileId: media.id,
              },
              { headers: { 'Content-Type': 'application/json' }, timeout: 120_000 },
            );
      
            const kbFileId = ingestResponse.data?.file_id;
            this.logger.log(
              `Knowledge base ingestion completed: ${ingestResponse.data?.total_chunks ?? 0} chunks (file_id=${kbFileId})`,
            );
      
            // newDocument.key = kbFileId ?? mediaName;
            newDocument.status = PropertyMarketContextDocumentStatusEnum.completed;
            await this._propertyMarketContextDocumentRepository.save(newDocument);
          } catch (error) {
            this.logger.error('Knowledge base ingestion failed', error);
            newDocument.status = PropertyMarketContextDocumentStatusEnum.failed;
            await this._propertyMarketContextDocumentRepository.save(newDocument);
      
            if (isAxiosError(error)) {
              const status = error.response?.status ?? HttpStatus.BAD_GATEWAY;
              const detail = error.response?.data ?? error.message;
              throw new HttpException(
                { message: 'Knowledge base ingestion failed', detail },
                status,
              );
            }
            throw error;
          }
      
          return {
            skippedEmbeddingAndGraph: false,
            message: 'Document ingested into knowledge base successfully.',
            propertyMarketContextDocumentId: newDocument.id,
            mediaId,
          };
    }
}