import { mapBentonScraperData } from './benton.mapper';

const sampleRaw = {
  basic_info: {
    parcel_number: '01-12345-000',
    county_name: 'BENTON',
    property_address: '789 ELM ST, BENTONVILLE AR 72712',
    mailing_address: '789 ELM ST, BENTONVILLE AR 72712',
    total_acres: '0.45',
    legal_description: 'LOT 5 BLK 3 CEDAR HEIGHTS',
    school_district: 'Bentonville',
    homestead_parcel: 'Yes',
  },
  valuation_information: {
    land_appraised: '180000',
    land_assessed: '36000',
    improvements_appraised: '320000',
    improvements_assessed: '64000',
    total_value_appraised: '500000',
    total_value_assessed: '100000',
    estimated_taxes_assessed: '6500.00',
    assessment_year: '2024',
  },
  residential_improvements: {
    living_area_total_square_feet: '2400',
    year_built: '2010',
    occupancy_type: 'Single Family',
    grade: 'B',
    story_height: '1.5',
    construction_type: 'Frame',
    roof_type: 'Composition',
    heat_ac: 'Central',
    bathrooms: '3',
    additive_items: [
      { additive_item: 'Deck', quantity: '1', size: '200', description: 'Wood' },
    ],
    outbuildings_and_yards_improvements: [
      { obyi_item: 'Shed', quantity: '1', size: '120', description: 'Metal' },
    ],
  },
  land_divisions: [
    {
      land_type: 'Residential',
      quantity: '1',
      front_width: '75',
      depth_1: '120',
    },
  ],
  sales_history: [
    {
      sold: '06/10/2019',
      price: '385000',
      grantor: 'DOE JAMES',
      grantee: 'SMITH JOHN',
      book: '2019',
      page: '54321',
      deed_type: 'WD',
    },
  ],
};

describe('mapBentonScraperData', () => {
  const result = mapBentonScraperData(sampleRaw);

  it('should map parcel_number to basicInfo.parcelId', () => {
    expect(result.core.basicInfo.parcelId).toBe('01-12345-000');
  });

  it('should map occupancy_type to occupancy', () => {
    expect(result.core.basicInfo.occupancy).toBe('Single Family');
  });

  it('should map year_built from residential_improvements', () => {
    expect(result.core.basicInfo.yearBuilt).toBe('2010');
  });

  it('should map land_type to propertyType', () => {
    expect(result.core.basicInfo.propertyType).toBe('Residential');
  });

  it('should map property_address to location.address', () => {
    expect(result.core.location.address).toBe('789 ELM ST, BENTONVILLE AR 72712');
  });

  it('should map county_name to location.county', () => {
    expect(result.core.location.county).toBe('BENTON');
  });

  it('should map legal_description', () => {
    expect(result.core.location.legalDescription).toBe(
      'LOT 5 BLK 3 CEDAR HEIGHTS',
    );
  });

  describe('assessmentAndTaxInformation', () => {
    const tax = result.core.assessmentAndTaxInformation;

    it('should map land_assessed to landValue', () => {
      expect(tax.landValue).toBe('$36,000.00');
    });

    it('should map land_appraised to marketLandValue', () => {
      expect(tax.marketLandValue).toBe('$180,000.00');
    });

    it('should map improvements_assessed to buildingValue', () => {
      expect(tax.buildingValue).toBe('$64,000.00');
    });

    it('should map improvements_appraised to marketImprovementValue', () => {
      expect(tax.marketImprovementValue).toBe('$320,000.00');
    });

    it('should map total_value_assessed to totalAssessed', () => {
      expect(tax.totalAssessed).toBe('$100,000.00');
    });

    it('should map total_value_appraised to marketValue', () => {
      expect(tax.marketValue).toBe('$500,000.00');
    });

    it('should map estimated_taxes_assessed to taxesDue', () => {
      expect(tax.taxesDue).toBe('$6,500.00');
    });

    it('should map assessment_year', () => {
      expect(tax.assessmentYear).toBe('2024');
    });
  });

  describe('chainOfTitle', () => {
    it('should map sales_history entries', () => {
      expect(result.core.chainOfTitle).toHaveLength(1);
    });

    it('should map grantor to seller', () => {
      expect(result.core.chainOfTitle[0].seller).toBe('DOE JAMES');
    });

    it('should map grantee to buyer', () => {
      expect(result.core.chainOfTitle[0].buyer).toBe('SMITH JOHN');
    });

    it('should format price as currency', () => {
      expect(result.core.chainOfTitle[0].price).toBe('$385,000.00');
    });

    it('should format book + page as source', () => {
      expect(result.core.chainOfTitle[0].source).toBe('Book 2019, Page 54321');
    });
  });

  describe('lotInformation', () => {
    it('should map total_acres to basicInfo.siteArea', () => {
      expect(result.core.basicInfo.siteArea).toBe('0.45 acres');
    });

    it('should map front_width from land_divisions', () => {
      expect(result.core.lotInformation.lotWidth).toBe('75 ft');
    });

    it('should map depth_1 from land_divisions', () => {
      expect(result.core.lotInformation.lotDepth).toBe('120 ft');
    });
  });

  describe('webData (excess)', () => {
    it('should include Residential Improvements', () => {
      expect(result.webData['Residential Improvements']).toBeDefined();
    });

    it('should include Additive Items', () => {
      expect(result.webData['Additive Items']).toHaveLength(1);
    });

    it('should include Outbuildings and Yard Improvements', () => {
      expect(
        result.webData['Outbuildings and Yard Improvements'],
      ).toHaveLength(1);
    });

    it('should include Land Divisions', () => {
      expect(result.webData['Land Divisions']).toHaveLength(1);
    });
  });

  it('should handle empty input gracefully', () => {
    expect(mapBentonScraperData({})).toEqual({ core: {} });
  });

  it('should handle null input gracefully', () => {
    expect(mapBentonScraperData(null)).toEqual({ core: {} });
  });
});
