import { ConflictException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ClientModel } from '../client/entities/client.entity';
import { Repository } from 'typeorm';
import { PropertyReportModel } from '../property-report/entities/property-report.entity';
import { PropertyViewModel } from '../property/entities/property-view.entity';
import { DashboardStatsResponse} from './dtos/dashboard-stats.response';
import { PropertyService } from '../property/property.service';
import { PropertyRequest } from '../property/property.request';

@Injectable()
export class DashboardStatsService {

    constructor(
        @InjectRepository(ClientModel)
        private readonly _clientModelRepository: Repository<ClientModel>,
        @InjectRepository(PropertyReportModel)
        private readonly _propertyReportModelRepository: Repository<PropertyReportModel>,
        @InjectRepository(PropertyViewModel)
        private readonly _propertyViewModelRepository: Repository<PropertyViewModel>,


        private readonly _propertyService:PropertyService
    ) { }

    async getDashboardStats():Promise<DashboardStatsResponse> {

        let clientCount;
        let propertyCount;
        let reportsCount;

        try {
            clientCount = await this._clientModelRepository.count()
        } catch (error) {
            throw new ConflictException("Error getting clients count", error.message)
        }
        try {
            reportsCount = await this._propertyReportModelRepository.count()
        } catch (error) {
            throw new ConflictException("Error getting total reports generated count", error.message)
        }
        try {
            propertyCount = await this._propertyViewModelRepository.count()
        } catch (error) {
            throw new ConflictException("Error getting total properties analyzed count", error.message)
        }

        return {clientCount,propertyCount,reportsCount}

    }

    async getRecentPropertyAnalyzedDetails()
    {
        let lastPropertyDetails:any= {}

        try {
            let lastPropertyAnalyzed = await this._propertyViewModelRepository.findOne({ where: {}, order: { createdAt: "DESC" } })
            if(lastPropertyAnalyzed)
                lastPropertyDetails = await this._propertyService.getPropertyViewDetails({ propertyId: lastPropertyAnalyzed.propertyId } as PropertyRequest)
            
            
        } catch (error) {
            throw new ConflictException("Error getting recent property analyzed", error.message)
        }

    
            return lastPropertyDetails
        
        
    }
    
}
