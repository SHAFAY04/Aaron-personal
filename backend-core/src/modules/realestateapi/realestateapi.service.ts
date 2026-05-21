import { ConflictException, HttpException, Injectable } from '@nestjs/common';
import { AppEnv } from 'src/helpers/env.helper';
import {
  AutoCompleteRequest,
  ComparableListingRequest,
  PropertyDetailRequest,
  PropertySearchRequest,
} from './realestateapi.request';
import {
  AutoCompleteResponse,
  PropertyDetailResponse,
  PropertySearchApiWithParamsResponseDto,
} from './realestateapi.response';
import axios from 'axios';
import { sleep } from 'src/helpers/util.helper';
import PreciselyAPINodeJS from 'preciselyapis-client';
import { PreciselyService } from '../precisely/precisely.service';

@Injectable()
export class RealestateapiService {
  private baseUrl: string;
  private apiKey: string;

  constructor(private readonly _preciselyService: PreciselyService) {
    this.baseUrl = AppEnv(
      'REAL_ESTATE_API_BASE_URL',
      'REAL_ESTATE_API_BASE_URL',
    );
    this.apiKey = AppEnv('REAL_ESTATE_API_KEY', 'REAL_ESTATE_API_KEY');
  }

  async autoComplete(payload: AutoCompleteRequest) {
    let result = new AutoCompleteResponse();

    try {
      let response = await axios.post(`${this.baseUrl}/AutoComplete`, payload, {
        headers: {
          'x-api-key': this.apiKey,
        },
      });
      result = response.data;
    } catch (error) {
      throw new ConflictException('Auto Complete API Error', error);
    }

    return result;
  }

  async propertySearch(payload: PropertySearchRequest) {
    let result = new Array<AutoCompleteResponse>();

    try {
      let response = await axios.post(
        `${this.baseUrl}/PropertySearch`,
        payload,
        {
          headers: {
            'x-api-key': this.apiKey,
          },
        },
      );
      result = response.data;
    } catch (error) {
      throw new ConflictException(
        'Property Search API Error',
        error?.response?.data?.message ?? '',
      );
    }

    return result;
  }

  async propertyDetail(payload: PropertyDetailRequest) {
    const apiPayload: any = {
      ...payload,
    };
    if (payload.realestatePropertyId)
      apiPayload.id = payload.realestatePropertyId;
    delete apiPayload.realestatePropertyId;

    let result = {
      data: new PropertyDetailResponse(),
    };

    let dummyResponse: PropertyDetailResponse = {
      id: 202318988,
      MFH2to4: false,
      MFH5plus: false,
      absenteeOwner: true,
      adjustableRate: null,
      assumable: null,
      auction: false,
      equity: null,
      bankOwned: null,
      cashBuyer: true,
      cashSale: false,
      corporateOwned: false,
      death: false,
      deathTransfer: false,
      deedInLieu: false,
      equityPercent: 100,
      estimatedEquity: 19228,
      estimatedMortgageBalance: '0',
      estimatedMortgagePayment: '0',
      estimatedValue: 19228,
      floodZone: true,
      floodZoneDescription: 'AREA OF MINIMAL FLOOD HAZARD',
      floodZoneType: 'X',
      freeClear: true,
      highEquity: true,
      inStateAbsenteeOwner: true,
      inherited: false,
      investorBuyer: true,
      judgment: false,
      lastSaleDate: '2023-11-28',
      lastSalePrice: '425000',
      lastUpdateDate: '2025-10-22 00:00:00 UTC',
      lien: false,
      loanTypeCodeFirst: null,
      loanTypeCodeSecond: null,
      loanTypeCodeThird: null,
      maturityDateFirst: null,
      mlsActive: false,
      mlsCancelled: false,
      mlsDaysOnMarket: null,
      mlsFailed: false,
      mlsFailedDate: null,
      mlsHasPhotos: false,
      mlsLastSaleDate: null,
      mlsLastStatusDate: null,
      mlsListingDate: null,
      mlsListingPrice: null,
      mlsListingPricePerSquareFoot: null,
      mlsPending: false,
      mlsSold: false,
      mlsSoldPrice: null,
      mlsStatus: null,
      mlsTotalUpdates: null,
      mlsType: null,
      mobileHome: false,
      noticeType: null,
      openMortgageBalance: 0,
      outOfStateAbsenteeOwner: false,
      ownerOccupied: false,
      preForeclosure: false,
      privateLender: null,
      propertyType: 'OTHER',
      quitClaim: false,
      reapi_loaded_at: null,
      sheriffsDeed: false,
      spousalDeath: false,
      taxLien: false,
      trusteeSale: false,
      vacant: false,
      warrantyDeed: false,
      auctionInfo: {},
      currentMortgages: [],
      demographics: {
        fmrEfficiency: '810',
        fmrFourBedroom: '1500',
        fmrOneBedroom: '820',
        fmrThreeBedroom: '1250',
        fmrTwoBedroom: '940',
        fmrYear: '2023',
        hudAreaCode: 'METRO30780M30780',
        hudAreaName:
          'Little Rock-North Little Rock-Conway, AR HUD Metro FMR Area',
        medianIncome: '76810',
        suggestedRent: null,
      },
      foreclosureInfo: [],
      lastSale: {
        book: null,
        page: null,
        documentNumber: '2023-020887',
        armsLength: true,
        buyerNames: 'First Service Bank',
        documentType: 'Warranty Deed',
        documentTypeCode: 'DTWD',
        downPayment: 425000,
        ltv: 100,
        ownerIndividual: false,
        priorOwnerIndividual: null,
        priorOwnerMonthsOwned: null,
        purchaseMethod: 'Cash Purchase',
        recordingDate: '2023-11-28',
        saleAmount: 425000,
        saleDate: '2023-11-27T00:00:00.000Z',
        sellerNames: 'Northern Properties Inc',
        seqNo: 1,
        transactionType: "Non-Residential Arm's Length Transactions",
      },
      linkedProperties: {
        ids: ['186420508', '202318988', '188006601'],
        purchasedLast12mos: 1,
        purchasedLast6mos: 1,
        totalEquity: '45725',
        totalMortgageBalance: '573108',
        totalOwned: '3',
        totalValue: '118515',
      },
      lotInfo: {
        apn: '805-04861-000',
        apnUnformatted: '80504861000',
        censusBlock: '2023',
        censusBlockGroup: '3',
        censusTract: '010511',
        landUse: 'Commercial',
        legalDescription: 'PT NENE 2023-020887',
        legalSection: null,
        lotAcres: '0.27',
        lotNumber: null,
        lotSquareFeet: 11761,
        lotDepthFeet: 43.7,
        lotWidthFeet: 27.5,
        propertyClass:
          'The general use for the property is for commercial purposes',
        propertyUse: 'Office Bldg (General)',
        subdivision: null,
        zoning: null,
      },
      mlsHistory: [],
      mlsKeywords: {},
      mortgageHistory: [],
      neighborhood: {},
      ownerInfo: {
        absenteeOwner: true,
        companyName: null,
        corporateOwned: false,
        equity: null,
        inStateAbsenteeOwner: true,
        mailAddress: {
          address: '136 S Broadview St',
          addressFormat: 'S',
          carrierRoute: 'R008',
          city: 'Greenbrier',
          county: null,
          fips: '05125',
          house: '136',
          label: '136 S Broadview St, Greenbrier, AR 72058',
          preDirection: 'S',
          state: 'AR',
          street: 'Broadview',
          streetType: null,
          unit: null,
          unitType: null,
          zip: '72058',
          zip4: '9603',
        },
        outOfStateAbsenteeOwner: false,
        owner1FirstName: null,
        owner1FullName: 'First Service Bank',
        owner1LastName: 'First Service Bank',
        owner1Type: 'Individual',
        owner2FirstName: null,
        owner2FullName: null,
        owner2LastName: null,
        owner2Type: 'Other',
        ownerOccupied: false,
        ownershipLength: 24,
      },
      propertyInfo: {
        address: {
          address: '1911 Highway 5 N',
          carrierRoute: 'R027',
          city: 'Benton',
          congressionalDistrict: '02',
          county: 'Saline County',
          fips: '05125',
          house: '1911',
          jurisdiction: 'Saline County',
          label: '1911 Highway 5 N, Benton, AR 72019',
          preDirection: null,
          state: 'AR',
          street: 'Highway 5',
          streetType: null,
          unit: null,
          unitType: null,
          zip: '72019',
          zip4: '9022',
        },
        airConditioningAvailable: false,
        airConditioningType: null,
        attic: false,
        basementFinishedPercent: null,
        basementSquareFeet: 0,
        basementSquareFeetFinished: 0,
        basementSquareFeetUnfinished: 0,
        basementType: 'NO BASEMENT',
        bathrooms: null,
        bedrooms: null,
        breezeway: false,
        buildingCondition: null,
        buildingSquareFeet: 1056,
        buildingsCount: 0,
        carport: false,
        construction: null,
        deck: false,
        deckArea: 0,
        featureBalcony: false,
        fireplace: false,
        fireplaces: null,
        garageSquareFeet: 0,
        garageType: null,
        heatingFuelType: null,
        heatingType: null,
        hoa: null,
        interiorStructure: null,
        latitude: 34.61130993958546,
        livingSquareFeet: 1056,
        longitude: -92.53479997668565,
        lotSquareFeet: 11761,
        parcelAccountNumber: null,
        parkingSpaces: 0,
        partialBathrooms: 0,
        patio: false,
        patioArea: '0',
        plumbingFixturesCount: 0,
        pool: false,
        poolArea: 0,
        porchArea: null,
        porchType: null,
        pricePerSquareFoot: 402,
        propertyUse: 'Office Building',
        propertyUseCode: 169,
        roofConstruction: null,
        roofMaterial: null,
        roomsCount: 0,
        rvParking: false,
        safetyFireSprinklers: false,
        stories: 1,
        taxExemptionHomeownerFlag: false,
        unitsCount: 0,
        utilitiesSewageUsage: null,
        utilitiesWaterSource: null,
        yearBuilt: null,
      },
      saleHistory: [
        {
          book: null,
          page: null,
          documentNumber: '2023-020887',
          armsLength: true,
          buyerNames: 'First Service Bank',
          documentType: 'Warranty Deed',
          documentTypeCode: 'DTWD',
          downPayment: 425000,
          ltv: 100,
          ownerIndividual: false,
          purchaseMethod: 'Cash Purchase',
          recordingDate: '2023-11-28T00:00:00.000Z',
          saleAmount: 425000,
          saleDate: '2023-11-27T00:00:00.000Z',
          sellerNames: 'Northern Properties Inc',
          seqNo: 1,
          transactionType: "Non-Residential Arm's Length Transactions",
        },
      ],
      schools: [],
      taxInfo: {
        assessedImprovementValue: 8428,
        assessedLandValue: 10800,
        assessedValue: 19228,
        assessmentYear: 2025,
        estimatedValue: null,
        marketImprovementValue: 42140,
        marketLandValue: 54000,
        marketValue: 96140,
        propertyId: 202318988,
        taxAmount: '1040.23',
        taxDelinquentYear: null,
        year: 2024,
      },
    };

    try {
      let response = await axios.post(
        `${this.baseUrl}/PropertyDetail`,
        apiPayload,
        {
          headers: {
            'x-api-key': this.apiKey,
          },
        },
      );
      result = response.data;
      return result;
      await sleep(2); // simulate API delay
    } catch (error) {
      throw new ConflictException('Property Detail API Error', error);
    }

    // return dummyResponse;
  }

  async comparableListing(payload: ComparableListingRequest) {
    payload.size = 3;

    //calculating and allowing only max -15% of the current square foot
    //eg if current squareFoot is 11,800 then min will be 10,030
    let building_size_min =
      payload.buildingAreaInSquareFoot -
      payload.buildingAreaInSquareFoot * 0.15;

    //calculating and allowing only max +15% of the current square foot
    //eg if current squareFoot is 11,800 then max will be 13,570
    let building_size_max =
      payload.buildingAreaInSquareFoot +
      payload.buildingAreaInSquareFoot * 0.15;

    let last_sale_price_min =
      payload.lastSalePrice - payload.lastSalePrice * 0.15;
    let last_sale_price_max =
      payload.lastSalePrice + payload.lastSalePrice * 0.15;

    let propertySearchPayload = {
      //how many properties we want
      size: payload.size,
      searchType: 'A',

      //for finding the same propertyType
      // property_type: payload.propertyType,

      //for finding within 5 miles
      latitude: payload.latitude,
      longitude: payload.longitude,
      radius: 5,

      //for finding within min and max buildingArea range
      building_size_min: building_size_min,
      building_size_max: building_size_max,

      last_sale_price_min: last_sale_price_min,
      last_sale_price_max: last_sale_price_max,
    };

    try {
      let response = await axios.post(
        `${this.baseUrl}/PropertySearch`,
        propertySearchPayload,
        {
          headers: {
            'x-api-key': this.apiKey,
          },
        },
      );
      let result: PropertySearchApiWithParamsResponseDto = response.data;
      return result;
    } catch (error) {
      throw new ConflictException(
        'Property Search API Error',
        error?.response?.data?.message ?? '',
      );
    }
  }
}
