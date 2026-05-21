import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
import { Authorized } from 'src/decorators/authorize.decorator';
import { ClientService } from './client.service';
import { MailReportToClientRequest } from './dtos/client-mail.dto';
import { ClientListingRequest } from './dtos/client-listing.request';
import { CreateClientDto } from './dtos/create-client.dto';
import { UpdateClientDto } from './dtos/update-client.dto';

@Authorized()
@Controller('client')
export class ClientController {
  constructor(private readonly clientService: ClientService) {}

  @Post()
  async createClient(@Body() payload: CreateClientDto) {
    return this.clientService.createClient(payload.email, payload.name);
  }

  @Get('search')
  async searchClients(@Query('q') q: string) {
    return this.clientService.searchClients(q);
  }

  @Post('mail-to-client')
  async mailToClient(@Body() payload: MailReportToClientRequest) {
    await this.clientService.mailToClient(payload);
    return { success: true };
  }

  @Post('listing')
  async listClients(@Body() payload: ClientListingRequest) {
    return this.clientService.listClientsPaginated(payload);
  }

  @Patch(':clientId')
  async updateClient(
    @Param('clientId', ParseIntPipe) clientId: number,
    @Body() payload: UpdateClientDto,
  ) {
    return this.clientService.updateClient(clientId, payload);
  }

  @Delete(':clientId')
  async deleteClient(@Param('clientId', ParseIntPipe) clientId: number) {
    await this.clientService.deleteClient(clientId);
    return { success: true };
  }

  @Post(':clientId/reports-listing')
  async listClientReports(
    @Param('clientId', ParseIntPipe) clientId: number,
    @Body() payload: ClientListingRequest,
  ) {
    return this.clientService.listClientReportsPaginated(clientId, payload);
  }

  @Get('report-delivery/:clientReportDocumentId/presigned-url')
  async presignedUrl(
    @Param('clientReportDocumentId', ParseIntPipe) clientReportDocumentId: number,
  ) {
    return this.clientService.getPresignedUrlForDelivery(clientReportDocumentId);
  }

  @Post('report-delivery/:clientReportDocumentId/resend')
  async resend(
    @Param('clientReportDocumentId', ParseIntPipe) clientReportDocumentId: number,
  ) {
    await this.clientService.resendDelivery(clientReportDocumentId);
    return { success: true };
  }

  @Delete('report-delivery/:clientReportDocumentId')
  async deleteReportDelivery(
    @Param('clientReportDocumentId', ParseIntPipe) clientReportDocumentId: number,
  ) {
    await this.clientService.deleteClientReportDocument(clientReportDocumentId);
    return { success: true };
  }
}
