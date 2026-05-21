import { Processor, WorkerHost } from "@nestjs/bullmq";
import { Job } from "bullmq";
import { WebsearchService } from "src/modules/websearch/websearch.service";

@Processor('web-search-queue')
export class WebSearchProcessor extends WorkerHost {

    constructor(
        private readonly websearchService: WebsearchService
    ) {
        super()
    }
    
    async process(job: Job, token?: string): Promise<any> {
        
        console.log("Running web-search enrichment in background", job.id)
        const { propertyId } = job.data as { propertyId: number };
        return this.websearchService.searchPropertyDetailsOnline(propertyId);
    }
}
