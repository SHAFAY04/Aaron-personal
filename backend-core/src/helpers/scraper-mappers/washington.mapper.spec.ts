import { mapWashingtonScraperData } from './washington.mapper';

const sampleRaw = {
  property_owner: {
    name: 'SMITH JOHN & JANE',
    mailing_address: '123 MAIN ST, FAYETTEVILLE AR 72701',
    owner_type: 'RESIDENTIAL',
    tax_district: '001',
    millage_rate: '66.30',
  },
  property_info: {
    physical_address: '456 OAK AVE, FAYETTEVILLE AR 72701',
    subdivision: 'ROLLING HILLS',
    block_lot: 'BLK 2 LOT 14',
    s_t_r: '16-16N-30W',
    size_acres: '0.71',
    legal: 'LOT 14 BLK 2 ROLLING HILLS',
  },
  market_and_assessed_values: {
    land: {
      estimated_market_value: '288950',
      full_accessed_20_percent_market_value: '57790',
      taxable_value: '57790',
    },
    building: {
      estimated_market_value: '325000',
      full_accessed_20_percent_market_value: '65000',
      taxable_value: '65000',
    },
    total: {
      estimated_market_value: '613950',
      full_accessed_20_percent_market_value: '122790',
      taxable_value: '122790',
    },
  },
  taxes: {
    note: 'Taxes are estimated',
    homestead_credit: '$350.00',
    estimated_taxes: '7892.50',
  },
  land: {
    land_use: 'RESIDENTIAL',
    size: '30904.000 Sq.Ft',
  },
  building_data: {
    age_yc: '2005',
    condition: 'Good',
    effective_age: '15',
    stories: '2',
    grade: 'B+',
    total_floor_area: '2850',
    primary_occupancy: 'Single Family',
    primary_heating_cooling: 'Central Heat & Air',
  },
  deed_transfers: [
    {
      deed_date: '04/15/2020',
      book: '2020',
      page: '12345',
      deed_type: 'WD',
      stamps: '$250.00',
      est_sale: '450000',
      grantee: 'SMITH JOHN;',
      code: 'A',
      type: 'Sale',
    },
    {
      deed_date: '08/20/2015',
      book: '2015',
      page: '67890',
      deed_type: 'QCD',
      stamps: '',
      est_sale: '0',
      grantee: 'JONES JAMES',
      code: 'B',
      type: 'Transfer',
    },
  ],
  structure_details: {
    foundation: 'Concrete Slab',
    roof_cover: 'Asphalt Shingle',
  },
  outbuildings_and_yard_improvements: [
    { item: 'Garage', type: 'Attached', size_dim: '600', quality: 'Good', age: '2005' },
  ],
  reappraisal_value_history: [
    { tax_year: '2024', total_value: '613950', total_assessed: '122790' },
    { tax_year: '2023', total_value: '580000', total_assessed: '116000' },
  ],
};

describe('mapWashingtonScraperData', () => {
  const result = mapWashingtonScraperData(sampleRaw);

  it('should map owner to basicInfo.owner', () => {
    expect(result.core.basicInfo.owner).toBe('SMITH JOHN & JANE');
  });

  it('should map owner_type to basicInfo.propertyType', () => {
    expect(result.core.basicInfo.propertyType).toBe('RESIDENTIAL');
  });

  it('should map age_yc to basicInfo.yearBuilt', () => {
    expect(result.core.basicInfo.yearBuilt).toBe('2005');
  });

  it('should map total_floor_area to basicInfo.buildingArea', () => {
    expect(result.core.basicInfo.buildingArea).toBe('2,850');
  });

  it('should map physical_address to location.address', () => {
    expect(result.core.location.address).toBe(
      '456 OAK AVE, FAYETTEVILLE AR 72701',
    );
  });

  it('should NOT map block_lot to parcelId', () => {
    expect(result.core.basicInfo?.parcelId).toBeUndefined();
  });

  it('should map info.legal to legalDescription', () => {
    expect(result.core.location.legalDescription).toBe('LOT 14 BLK 2 ROLLING HILLS');
  });

  it('should put subdivision, block_lot, s_t_r in webData Property Info', () => {
    expect(result.webData['Property Info']).toEqual({
      'Subdivision': 'ROLLING HILLS',
      'Block / Lot': 'BLK 2 LOT 14',
      'S-T-R': '16-16N-30W',
    });
  });

  it('should put mailing_address, tax_district, millage_rate in webData Property Owner', () => {
    expect(result.webData['Property Owner']).toEqual({
      'Mailing Address': '123 MAIN ST, FAYETTEVILLE AR 72701',
      'Tax District': '001',
      'Millage Rate': '66.30',
    });
  });

  it('should map lot size to basicInfo.siteArea', () => {
    expect(result.core.basicInfo.siteArea).toBe('0.71 acres (30,904 sqft)');
  });

  describe('assessmentAndTaxInformation', () => {
    const tax = result.core.assessmentAndTaxInformation;

    it('should map full assessed (20% market) land value to landValue (ASSESSED)', () => {
      expect(tax.landValue).toBe('$57,790.00');
    });

    it('should map estimated_market_value land to marketLandValue (MARKET)', () => {
      expect(tax.marketLandValue).toBe('$288,950.00');
    });

    it('should map full assessed (20% market) building value to buildingValue (ASSESSED)', () => {
      expect(tax.buildingValue).toBe('$65,000.00');
    });

    it('should map estimated_market_value building to marketImprovementValue (MARKET)', () => {
      expect(tax.marketImprovementValue).toBe('$325,000.00');
    });

    it('should map full assessed (20% market) total to totalAssessed', () => {
      expect(tax.totalAssessed).toBe('$122,790.00');
    });

    it('should map estimated total to marketValue', () => {
      expect(tax.marketValue).toBe('$613,950.00');
    });

    it('should map estimated_taxes to taxesDue as currency', () => {
      expect(tax.taxesDue).toBe('$7,892.50');
    });
  });

  describe('chainOfTitle', () => {
    it('should map deed transfers to chain of title entries', () => {
      expect(result.core.chainOfTitle).toHaveLength(2);
    });

    it('should format deed_date as date string', () => {
      expect(result.core.chainOfTitle[0].date).toContain('2020');
    });

    it('should strip trailing semicolons from grantee', () => {
      expect(result.core.chainOfTitle[0].buyer).toBe('SMITH JOHN');
    });

    it('should format book + page as source', () => {
      expect(result.core.chainOfTitle[0].source).toBe('Book 2020, Page 12345');
    });

    it('should map deed_type to instrument', () => {
      expect(result.core.chainOfTitle[0].instrument).toBe('WD');
    });

    it('should map type to transactionType', () => {
      expect(result.core.chainOfTitle[0].transactionType).toBe('Sale');
    });
  });

  describe('webData (excess)', () => {
    it('should include Structure Details', () => {
      expect(result.webData['Structure Details']).toBeDefined();
      expect(result.webData['Structure Details']['Foundation']).toBe(
        'Concrete Slab',
      );
    });

    it('should include Building Data', () => {
      expect(result.webData['Building Data']).toBeDefined();
    });

    it('should include Outbuildings and Yard Improvements', () => {
      expect(result.webData['Outbuildings and Yard Improvements']).toHaveLength(1);
    });

    it('should include Reappraisal Value History', () => {
      expect(result.webData['Reappraisal Value History']).toHaveLength(2);
    });
  });

  it('should handle empty/minimal input gracefully', () => {
    const empty = mapWashingtonScraperData({});
    expect(empty).toEqual({ core: {} });
  });

  it('should handle null input gracefully', () => {
    const nullResult = mapWashingtonScraperData(null);
    expect(nullResult).toEqual({ core: {} });
  });
});
