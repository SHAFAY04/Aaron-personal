import { InjectQueue } from "@nestjs/bullmq";
import { Injectable, OnModuleInit } from "@nestjs/common";
import { Queue } from "bullmq";
import { AppEnv } from "src/helpers/env.helper";
import { DELETE_MEDIA_JOB_REPEAT_TIME_IN_MS, LOGGER_JOB_REPEAT_TIME_IN_MS } from "./constant.bullmq";
import { v4 as uuidv4 } from 'uuid';
@Injectable()
export class BullmqService implements OnModuleInit {
    constructor(
        @InjectQueue('console-logger-queue') private readonly consoleLoggerQueue: Queue,
        @InjectQueue('delete-media-queue') private readonly deleteMediaQueue: Queue,
        @InjectQueue('market-context-queue') private readonly marketContextQueue: Queue,
        @InjectQueue('scraper-queue') private readonly scraperQueue: Queue,
        @InjectQueue('web-search-queue') private readonly webSearchQueue: Queue,
        @InjectQueue('ocr-queue') private readonly ocrQueue: Queue,
    ) {}

    async enqueueBackendAiRagCall( newDocumentId:number,mediaId:number ) {
        return this.marketContextQueue.add(
          'backendai-rag-job',
          {newDocumentId,mediaId},
          {
            attempts: 3,
            backoff: { type: 'exponential', delay: 5000 },
            removeOnComplete: true,
              removeOnFail: 1000,
              jobId: `backendai-rag-job-${uuidv4()}`
            },
        );
      }

    async enqueueWebSearchCall(propertyId: number) {
        return this.webSearchQueue.add(
          'web-search-job',
          { propertyId },
          {
            attempts: 3,
            backoff: { type: 'exponential', delay: 5000 },
            removeOnComplete: true,
              removeOnFail: 1000,
              jobId: `web-search-job-${propertyId}-${uuidv4()}`
            },
        );
      }
    async enqueueOcrCall(newDocumentId:number,propertyId:number,mediaId:number) {
        return this.ocrQueue.add(
          'ocr-job',
          {newDocumentId,propertyId,mediaId},
          {
            attempts: 3,
            backoff: { type: 'exponential', delay: 5000 },
            removeOnComplete: true,
              removeOnFail: 1000,
              jobId: `ocr-job-${uuidv4()}`
            },
        );
      }
    async enqueueBackendAiScraperCall(
      propertyId: number,
      county: string,
      apn: string,
    ) {
        return this.scraperQueue.add(
          'backendai-scraper-job',
          { propertyId, county, apn },
          {
            attempts: 3,
            backoff: { type: 'exponential', delay: 5000 },
            removeOnComplete: true,
              removeOnFail: 1000,
              jobId: `backendai-scraper-job-${propertyId}-${uuidv4()}`
            },
        );
      }

    async onModuleInit() {
        await this.consoleLoggerQueue.obliterate({
            force: true
        })
        await this.deleteMediaQueue.obliterate({
            force: true
        })
        await this.consoleLoggerQueue.add('console-logger-job', {}, {
            repeat: {
                every:LOGGER_JOB_REPEAT_TIME_IN_MS
                // immediately: true,
            },
            jobId: 'console-logger-job-id',
        });
        await this.deleteMediaQueue.add('delete-media-job', {}, {
            repeat: {
                every:DELETE_MEDIA_JOB_REPEAT_TIME_IN_MS
                // immediately: true,
            },
            jobId: 'delete-media-job-id',
        });

    }
}