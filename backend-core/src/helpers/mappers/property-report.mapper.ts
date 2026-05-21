import { PropertyReportModel } from 'src/modules/property-report/entities/property-report.entity';
import { PropertyReportResponse } from 'src/modules/property/property.response';
import { ListingResponse } from 'src/modules/base/base.response';

export async function MapToPropertyReportResponse(report: PropertyReportModel) {
  let result = new PropertyReportResponse();

  //Property report table
  // result.htmlContent = report.htmlContent;
  result.id = report.id;
  result.propertyId = report.propertyId;
  result.isCustom = report.isCustom;
  result.version = report.version;
  result.status = report.reportStatus;
  result.createdAt = report.createdAt;
  result.updatedAt = report.updatedAt;

  //lot infos table
  result.apn = report.property?.lotInfos?.[0]?.apn ?? null;
  //address table
  const addr = report.property?.propertyInfos?.[0]?.address;
  result.address = addr?.address ?? null;
  result.state = addr?.state ?? null;
  result.county = addr?.county ?? null;
  result.zip = addr?.zip ?? null;

  return result;
}
export async function MapToPropertyReportListingResponse(
  reports: PropertyReportModel[],
) {
  const result = await Promise.all(
    reports.map((report) => MapToPropertyReportResponse(report)),
  );
  return result;
}

export async function MapToPropertyListingWithPaginationResponse(
  paginatedReports: PropertyReportResponse[],
  total: number,
  page: number,
  size: number,
) {
  const result = new ListingResponse<PropertyReportResponse[]>();
  result.currentPage = page;
  result.data = paginatedReports;
  result.pageSize = size;
  result.total = total;
  result.hasPrevPage = page > 1;
  result.hasNextPage = page * size < total;

  return result;
}
