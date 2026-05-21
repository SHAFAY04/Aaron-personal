import { ConflictException, HttpException, Injectable } from '@nestjs/common';
import { AppEnv } from 'src/helpers/env.helper';
import axios from 'axios';
import { sleep } from 'src/helpers/util.helper';
import * as PreciselyAPINodeJS from 'preciselyapis-client';
import { ByAddressRequest, ByLocationRequest } from './precisely.request';

@Injectable()
export class PreciselyService {
  private apiKey: string;
  private apiSecret: string;
  private oAuth: PreciselyAPINodeJS.OAuth;

  constructor() {
    this.apiKey = AppEnv('PRECISELY_API_KEY', 'PRECISELY_API_KEY');
    this.apiSecret = AppEnv('PRECISELY_API_SECRET', 'PRECISELY_API_SECRET');
    this.oAuth = new PreciselyAPINodeJS.OAuth();
    this.oAuth.oAuthApiKey = this.apiKey;
    this.oAuth.oAuthSecret = this.apiSecret;
  }

  async getRiskFloodByAddress(payload: ByAddressRequest) {
    const rawCreds = await this.oAuth.getOAuthCredentials();
    const creds = rawCreds.body;

    let aaa =
      'https://api.precisely.com/risks/v1/flood/byaddress?address=5089 Central Dr, Springdale, AR 72762&includeZoneDesc=Y&includeGeometry=N';

    let risksService = new PreciselyAPINodeJS.RisksServiceApi(creds);
    let result = await risksService.getFloodRiskByAddress(
      payload.address, // address
      'Y', // includeZoneDesc
      'N', // includeGeometry
    );

    return result?.data ?? null;
  }

  async getPOIsByAddress(payload: ByAddressRequest) {
    const rawCreds = await this.oAuth.getOAuthCredentials();
    const creds = rawCreds.body;

    let aaa =
      'https://api.precisely.com/places/v1/poi/byaddress?address=5089 Central Dr, Springdale, AR 72762&country=USA&searchRadius=1.5&searchRadiusUnit=miles&maxCandidates=3&sortBy=relevance&page=1';

    let placesService = new PreciselyAPINodeJS.PlacesServiceApi(creds);
    let result = await placesService.getPOIsByAddress(
      payload.address, // address
      'USA', // country
      undefined, // name
      undefined, // type
      undefined, // categoryCode
      undefined, // sicCode
      '3', // maxCandidates
      '1.5', // searchRadius
      'miles', // searchRadiusUnit
      undefined, // travelTime
      undefined, // travelTimeUnit
      undefined, // travelDistance
      undefined, // travelDistanceUnit
      undefined, // travelMode
      'relevance', // sortBy
      undefined, // fuzzyOnName
      '1', // page
    );

    return result?.data ?? null;
  }

  async getParcelBoundaryByAddress(payload: ByAddressRequest) {
    const rawCreds = await this.oAuth.getOAuthCredentials();
    const creds = rawCreds.body;

    let propertyInformationService =
      new PreciselyAPINodeJS.PropertyInformationServiceApi(creds);
    let result = await propertyInformationService.getParcelBoundaryByAddress(
      payload.address,
    );

    return result?.data ?? null;
  }

  async getParcelBoundaryByLocation(payload: ByLocationRequest) {
    const rawCreds = await this.oAuth.getOAuthCredentials();
    const creds = rawCreds.body;

    let propertyInformationService =
      new PreciselyAPINodeJS.PropertyInformationServiceApi(creds);
    let result = await propertyInformationService.getParcelBoundaryByLocation(
      payload.longitude,
      payload.latitude,
    );

    return result?.data ?? null;
  }

  async getPropertyInformation(payload: ByAddressRequest) {
    const rawCreds = await this.oAuth.getOAuthCredentials();
    const creds = rawCreds.body;

    let propertyInformationService =
      new PreciselyAPINodeJS.PropertyInformationServiceApi(creds);
    let attributes = [
      'propZoning',
      // 'assessedYear',
      // 'assessedLandValue',
      'taxDocType',
      'taxSalesPrice',
      'taxSalesPriceCode',
      'salesDate',
      'recDocNumber',
      'owners',
      // 'marketValueImp',
    ];
    let result =
      await propertyInformationService.getPropertyAttributesByAddress(
        payload.address,
        attributes.join(','),
      );

    return result?.data ?? null;
  }

  async propertySearch(payload) {}
}
