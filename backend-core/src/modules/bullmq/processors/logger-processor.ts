import { Processor, WorkerHost } from "@nestjs/bullmq";
import { Job } from "bullmq";

@Processor('console-logger-queue')
export class LoggerProcessor extends WorkerHost{

    constructor() {
        super()
     }
    
    async process(job: Job, token?: string): Promise<any> {
        console.log(`Job Logger | ${job.id}`)
    }
}