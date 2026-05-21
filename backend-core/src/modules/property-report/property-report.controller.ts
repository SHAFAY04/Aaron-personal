import { Body, Controller, Patch, Post, Res } from '@nestjs/common';
import { ApiResponse } from '@nestjs/swagger';
import type { Response } from 'express';
import { Readable } from 'stream';
import { Authorized } from 'src/decorators/authorize.decorator';
import { PropertyReportService } from './property-report.service';
import { ReportGenRequest, ReportListingRequest, SaveReportRequest } from './dtos/property-report.dto';

@Authorized()
@Controller('property-report')
export class PropertyReportController {
  constructor(private readonly _propertyReportService: PropertyReportService) {}

  @Post('report-view')
  async reportView(@Body() payload: ReportGenRequest) {
    return await this._propertyReportService.reportView(payload);
  }

  @ApiResponse({
    status: 200,
    description: 'Generated PDF report.',
    content: {
      'application/pdf': {
        schema: { type: 'string', format: 'binary' },
      },
    },
  })
  @Post('report-gen')
  async reportGen(
    @Body() payload: ReportGenRequest,
    @Res({ passthrough: false }) res: Response,
  ) {
    const pdfBytes = await this._propertyReportService.reportGen(payload);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename="report.pdf"');

    const stream = new Readable();
    stream.push(pdfBytes);
    stream.push(null);

    stream.pipe(res);
  }

  @Post('report-listing')
  async reportListing(@Body() payload: ReportListingRequest) {
    return await this._propertyReportService.reportListing(payload);
  }

  @ApiResponse({
    status: 200,
    description: 'saved new html content for the report',
  })
  @Patch('save-report')
  async saveReport(@Body() payload: SaveReportRequest) {
    return await this._propertyReportService.saveReport(payload);
  }
}
