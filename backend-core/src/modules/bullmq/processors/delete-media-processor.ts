import { Processor, WorkerHost } from "@nestjs/bullmq";
import { Job } from "bullmq";
import { MediaService } from "src/modules/media/media.service";

@Processor('delete-media-queue')
export class DeleteMediaProcessor extends WorkerHost{

    constructor(
        private readonly mediaService: MediaService
    ) {
        super()
     }
    
    async process(job: Job, token?: string): Promise<any> {
        
        console.log("Deleting stale(older than 24 hours) markedForDeletion media",job.id)
        return this.mediaService.deleteFinal();
    }
}