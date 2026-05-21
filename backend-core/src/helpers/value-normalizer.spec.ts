import {
  isEmptyValue,
  normalizeCurrency,
  currencyMatch,
  normalizeDate,
  dateMatch,
  normalizeArea,
  areaMatch,
  normalizeText,
  textMatch,
  normalizeNumber,
  numberMatch,
  normalizeBoolean,
  booleanMatch,
  normalizeAddress,
  addressMatch,
  normalizeOwnerName,
  ownerNameMatch,
  numberMatchWithTolerance,
} from './value-normalizer';

describe('isEmptyValue', () => {
  it.each([null, undefined, '', ' ', 'N/A', 'n/a', ' N/A '])(
    'should return true for %p',
    (val) => {
      expect(isEmptyValue(val)).toBe(true);
    },
  );

  it.each([0, false, 'hello', '0', '$0'])(
    'should return false for %p',
    (val) => {
      expect(isEmptyValue(val)).toBe(false);
    },
  );
});

describe('normalizeCurrency / currencyMatch', () => {
  it('should parse "$150,000" to 150000', () => {
    expect(normalizeCurrency('$150,000')).toBe(150000);
  });

  it('should parse "150000" to 150000', () => {
    expect(normalizeCurrency('150000')).toBe(150000);
  });

  it('should parse "$13,017.09" to 13017.09', () => {
    expect(normalizeCurrency('$13,017.09')).toBeCloseTo(13017.09);
  });

  it('should return null for "N/A"', () => {
    expect(normalizeCurrency('N/A')).toBeNull();
  });

  it('should return null for empty string', () => {
    expect(normalizeCurrency('')).toBeNull();
  });

  it('should match $150,000 vs 150000', () => {
    expect(currencyMatch('$150,000', '150000')).toBe(true);
  });

  it('should match $13,017.09 vs $13,017 (< $1 tolerance)', () => {
    expect(currencyMatch('$13,017.09', '$13,017')).toBe(true);
  });

  it('should NOT match $150,000 vs $160,000', () => {
    expect(currencyMatch('$150,000', '$160,000')).toBe(false);
  });

  it('should match null vs null', () => {
    expect(currencyMatch(null, null)).toBe(true);
  });

  it('should NOT match null vs $100', () => {
    expect(currencyMatch(null, '$100')).toBe(false);
  });
});

describe('normalizeDate / dateMatch', () => {
  it('should parse "March 15, 2023" to "2023-03-15"', () => {
    expect(normalizeDate('March 15, 2023')).toBe('2023-03-15');
  });

  it('should parse "03/15/2023" to "2023-03-15"', () => {
    expect(normalizeDate('03/15/2023')).toBe('2023-03-15');
  });

  it('should parse "2023-03-15" to "2023-03-15"', () => {
    expect(normalizeDate('2023-03-15')).toBe('2023-03-15');
  });

  it('should strip ordinal suffixes: "March 15th, 2023"', () => {
    expect(normalizeDate('March 15th, 2023')).toBe('2023-03-15');
  });

  it('should return null for "N/A"', () => {
    expect(normalizeDate('N/A')).toBeNull();
  });

  it('should return null for invalid date', () => {
    expect(normalizeDate('not a date')).toBeNull();
  });

  it('should match "March 15, 2023" vs "03/15/2023"', () => {
    expect(dateMatch('March 15, 2023', '03/15/2023')).toBe(true);
  });

  it('should NOT match "March 15, 2023" vs "March 16, 2023"', () => {
    expect(dateMatch('March 15, 2023', 'March 16, 2023')).toBe(false);
  });
});

describe('normalizeArea / areaMatch', () => {
  it('should parse "1,234 sqft" to 1234', () => {
    expect(normalizeArea('1,234 sqft')).toBe(1234);
  });

  it('should parse "1234" to 1234', () => {
    expect(normalizeArea('1234')).toBe(1234);
  });

  it('should parse "0.5 acres" to 0.5', () => {
    expect(normalizeArea('0.5 acres')).toBe(0.5);
  });

  it('should parse "1,234 sq ft" to 1234', () => {
    expect(normalizeArea('1,234 sq ft')).toBe(1234);
  });

  it('should match "1,234 sqft" vs "1234"', () => {
    expect(areaMatch('1,234 sqft', '1234')).toBe(true);
  });

  it('should NOT match "1,234 sqft" vs "5678"', () => {
    expect(areaMatch('1,234 sqft', '5678')).toBe(false);
  });
});

describe('normalizeText / textMatch', () => {
  it('should lowercase and trim', () => {
    expect(normalizeText('  SMITH JOHN  ')).toBe('smith john');
  });

  it('should collapse whitespace', () => {
    expect(normalizeText('SMITH   JOHN')).toBe('smith john');
  });

  it('should strip punctuation', () => {
    expect(normalizeText("SMITH, JOHN")).toBe('smith john');
  });

  it('should return null for "N/A"', () => {
    expect(normalizeText('N/A')).toBeNull();
  });

  it('should match "SMITH JOHN" vs "smith john"', () => {
    expect(textMatch('SMITH JOHN', 'smith john')).toBe(true);
  });

  it('should match "SMITH, JOHN" vs "SMITH JOHN"', () => {
    expect(textMatch('SMITH, JOHN', 'SMITH JOHN')).toBe(true);
  });

  it('should NOT match "SMITH JOHN" vs "DOE JANE"', () => {
    expect(textMatch('SMITH JOHN', 'DOE JANE')).toBe(false);
  });
});

describe('normalizeNumber / numberMatch', () => {
  it('should parse "1,234" to 1234', () => {
    expect(normalizeNumber('1,234')).toBe(1234);
  });

  it('should parse "1998" to 1998', () => {
    expect(normalizeNumber('1998')).toBe(1998);
  });

  it('should match "1,234" vs "1234"', () => {
    expect(numberMatch('1,234', '1234')).toBe(true);
  });

  it('should NOT match "1234" vs "5678"', () => {
    expect(numberMatch('1234', '5678')).toBe(false);
  });
});

describe('normalizeBoolean / booleanMatch', () => {
  it.each([
    ['true', true],
    ['yes', true],
    ['1', true],
    ['false', false],
    ['no', false],
    ['0', false],
  ])('should normalize %p to %p', (input, expected) => {
    expect(normalizeBoolean(input)).toBe(expected);
  });

  it('should return null for "N/A"', () => {
    expect(normalizeBoolean('N/A')).toBeNull();
  });

  it('should match "yes" vs "true"', () => {
    expect(booleanMatch('yes', 'true')).toBe(true);
  });

  it('should NOT match "yes" vs "no"', () => {
    expect(booleanMatch('yes', 'no')).toBe(false);
  });
});

describe('normalizeAddress / addressMatch', () => {
  it('should strip city/state/zip after comma', () => {
    expect(normalizeAddress('123 N Main St, Fayetteville, AR 72701')).toBe(
      '123 n main st',
    );
  });

  it('should normalize "North" to "n", "Street" to "st"', () => {
    expect(normalizeAddress('123 North Main Street')).toBe('123 n main st');
  });

  it('should match addresses differing only in city/state/zip', () => {
    expect(
      addressMatch(
        '123 N Main St, Fayetteville, AR 72701',
        '123 N Main St',
      ),
    ).toBe(true);
  });

  it('should match with different abbreviation styles', () => {
    expect(
      addressMatch('123 North Main Street', '123 N Main St'),
    ).toBe(true);
  });

  it('should NOT match different street numbers', () => {
    expect(addressMatch('123 Main St', '456 Main St')).toBe(false);
  });

  it('should handle null/empty values', () => {
    expect(addressMatch(null, null)).toBe(true);
    expect(addressMatch(null, '123 Main St')).toBe(false);
  });
});

describe('normalizeOwnerName / ownerNameMatch', () => {
  it('should normalize "SMITH, JOHN PAUL" to sorted tokens', () => {
    const result = normalizeOwnerName('SMITH, JOHN PAUL');
    expect(result).toEqual(['john', 'paul', 'smith']);
  });

  it('should normalize "John Paul Smith" to sorted tokens', () => {
    const result = normalizeOwnerName('John Paul Smith');
    expect(result).toEqual(['john', 'paul', 'smith']);
  });

  it('should match "SMITH, JOHN" vs "John Smith"', () => {
    expect(ownerNameMatch('SMITH, JOHN', 'John Smith')).toBe(true);
  });

  it('should match "SMITH, JOHN PAUL" vs "John Smith" (subset)', () => {
    expect(ownerNameMatch('SMITH, JOHN PAUL', 'John Smith')).toBe(true);
  });

  it('should strip suffixes like Jr, III', () => {
    expect(ownerNameMatch('SMITH JR', 'SMITH')).toBe(true);
  });

  it('should NOT match completely different names', () => {
    expect(ownerNameMatch('SMITH, JOHN', 'DOE, JANE')).toBe(false);
  });

  it('should handle null/empty values', () => {
    expect(ownerNameMatch(null, null)).toBe(true);
    expect(ownerNameMatch(null, 'SMITH')).toBe(false);
  });
});

describe('numberMatchWithTolerance', () => {
  it('should match 30884 vs 30904 within 1% tolerance', () => {
    expect(numberMatchWithTolerance('30,884', '30,904', 0.01)).toBe(true);
  });

  it('should NOT match 100 vs 200 within 1% tolerance', () => {
    expect(numberMatchWithTolerance('100', '200', 0.01)).toBe(false);
  });

  it('should handle exact match', () => {
    expect(numberMatchWithTolerance('1000', '1000')).toBe(true);
  });

  it('should handle null values', () => {
    expect(numberMatchWithTolerance(null, null)).toBe(true);
    expect(numberMatchWithTolerance(null, '100')).toBe(false);
  });
});

describe('areaMatch with 1% tolerance', () => {
  it('should match 30,884 vs 30,904 (0.06% diff)', () => {
    expect(areaMatch('30,884', '30,904')).toBe(true);
  });

  it('should NOT match 30,000 vs 35,000 (16.7% diff)', () => {
    expect(areaMatch('30000', '35000')).toBe(false);
  });
});
