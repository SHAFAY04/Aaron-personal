import { wrapTaggedScalar } from './property-view-reference.helper';
import {
  extractNormalizedPropertyTypeFromViewPayload,
  filterPropertyTypeStringsBySearch,
  normalizePropertyType,
} from './property-type-normalize.helper';

describe('normalizePropertyType', () => {
  it('title-cases words and collapses whitespace', () => {
    expect(normalizePropertyType('  Single Family  ')).toBe('Single Family');
    expect(normalizePropertyType('OFFICE PROPERTY')).toBe('Office Property');
    expect(normalizePropertyType('Office property')).toBe('Office Property');
    expect(normalizePropertyType('A B C')).toBe('A B C');
  });

  it('returns null for empty', () => {
    expect(normalizePropertyType('')).toBeNull();
    expect(normalizePropertyType('   ')).toBeNull();
    expect(normalizePropertyType(undefined)).toBeNull();
  });
});

describe('filterPropertyTypeStringsBySearch', () => {
  it('returns all when search empty', () => {
    expect(
      filterPropertyTypeStringsBySearch(['Office Property', 'Retail'], '  '),
    ).toEqual(['Office Property', 'Retail']);
  });

  it('filters case-insensitive substring', () => {
    expect(
      filterPropertyTypeStringsBySearch(
        ['Office Property', 'OTHER', 'Retail'],
        'office',
      ),
    ).toEqual(['Office Property']);
  });
});

describe('extractNormalizedPropertyTypeFromViewPayload', () => {
  it('reads core.basicInfo.propertyType.value', () => {
    expect(
      extractNormalizedPropertyTypeFromViewPayload({
        core: { basicInfo: { propertyType: { value: 'duplex style' } } },
      }),
    ).toBe('Duplex Style');
  });

  it('falls back to core.lotInformation.propertyType.value', () => {
    expect(
      extractNormalizedPropertyTypeFromViewPayload({
        core: {
          basicInfo: {},
          lotInformation: { propertyType: { value: ' retail unit ' } },
        },
      }),
    ).toBe('Retail Unit');
  });

  it('unwraps tagged scalar propertyType', () => {
    expect(
      extractNormalizedPropertyTypeFromViewPayload({
        core: {
          basicInfo: {
            propertyType: wrapTaggedScalar('office'),
          },
        },
      }),
    ).toBe('Office');
  });
});
