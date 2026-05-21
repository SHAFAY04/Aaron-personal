/// <reference types="jest" />
import {
  buildAssessorWebDataEnvelope,
  DATABASE_REFERENCE,
  extractSourceUrlFromScraperPayload,
  getChainEntries,
  isTaggedLeafContainer,
  isTaggedScalar,
  setChainEntries,
  unwrapCoreScalar,
  wrapCoreWithDatabaseReferences,
  wrapTaggedScalar,
} from './property-view-reference.helper';

describe('property-view-reference.helper', () => {
  it('wrapTaggedScalar uses Database reference by default', () => {
    const t = wrapTaggedScalar('hello');
    expect(t.value).toBe('hello');
    expect(t.reference.chip).toBe(DATABASE_REFERENCE.chip);
    expect(t.reference.mediaId).toBeNull();
    expect(t.reference.link).toBeNull();
  });

  it('unwrapCoreScalar reads tagged value and plain string', () => {
    expect(unwrapCoreScalar(wrapTaggedScalar('x'))).toBe('x');
    expect(unwrapCoreScalar('plain')).toBe('plain');
    expect(unwrapCoreScalar(undefined)).toBe('');
  });

  it('isTaggedScalar detects tagged object', () => {
    expect(isTaggedScalar(wrapTaggedScalar('a'))).toBe(true);
    expect(isTaggedScalar('a')).toBe(false);
    expect(isTaggedScalar({ value: 'a' })).toBe(false);
  });

  it('wrapCoreWithDatabaseReferences tags scalar leaves and sets chainOfTitle as wrapped shape', () => {
    const core: Record<string, unknown> = {
      basicInfo: { owner: 'Bob', parcelId: '123' },
      chainOfTitle: [
        {
          date: '1/1/2020',
          seller: 'S',
          buyer: '',
          price: '',
          instrument: '',
          source: '',
          transactionType: '',
          purchaseMethod: '',
        },
      ],
    };
    wrapCoreWithDatabaseReferences(core);
    expect(isTaggedScalar((core.basicInfo as any).owner)).toBe(true);
    expect(unwrapCoreScalar((core.basicInfo as any).owner)).toBe('Bob');
    // chainOfTitle is now a wrapped shape { data, reference }
    const chain = core.chainOfTitle as any;
    expect(chain).toHaveProperty('data');
    expect(chain).toHaveProperty('reference');
    expect(Array.isArray(chain.data)).toBe(true);
    expect(chain.data[0].date).toBe('1/1/2020');
    expect(chain.reference).toEqual(DATABASE_REFERENCE);
  });

  it('wrapCoreWithDatabaseReferences converts legacy bare array chainOfTitle to wrapped shape', () => {
    const core: Record<string, unknown> = {
      basicInfo: { owner: 'Alice' },
      chainOfTitle: [
        {
          date: '6/1/2018',
          seller: '',
          buyer: 'Alice',
          price: '$80,000',
          instrument: '',
          source: '',
          transactionType: '',
          purchaseMethod: '',
        },
      ],
    };
    wrapCoreWithDatabaseReferences(core);
    const chain = core.chainOfTitle as any;
    expect(chain.data).toHaveLength(1);
    expect(chain.data[0].price).toBe('$80,000');
    expect(chain.reference).toEqual(DATABASE_REFERENCE);
  });

  it('wrapCoreWithDatabaseReferences does not recurse into tagged leaves when value is not a string', () => {
    const ref = { ...DATABASE_REFERENCE };
    const core: Record<string, unknown> = {
      basicInfo: {
        owner: { reference: { ...ref }, value: 42 as unknown as string },
      },
      chainOfTitle: [],
    };
    wrapCoreWithDatabaseReferences(core);
    const owner = (core.basicInfo as Record<string, unknown>).owner as Record<
      string,
      unknown
    >;
    expect(owner.reference).toEqual(ref);
    expect(owner.value).toBe('42');
    expect(isTaggedScalar(owner)).toBe(true);
  });

  it('unwrapCoreScalar reads numeric value on tagged leaf container', () => {
    const leaf = {
      reference: { ...DATABASE_REFERENCE },
      value: 7,
    };
    expect(isTaggedLeafContainer(leaf)).toBe(true);
    expect(isTaggedScalar(leaf as any)).toBe(false);
    expect(unwrapCoreScalar(leaf)).toBe('7');
  });

  it('buildAssessorWebDataEnvelope nests data and reference', () => {
    const e = buildAssessorWebDataEnvelope(
      { A: 1 } as any,
      'https://example.com/p',
    );
    expect(e.assessor.reference.link).toBe('https://example.com/p');
    expect(e.assessor.data).toEqual({ A: 1 });
  });

  it('extractSourceUrlFromScraperPayload reads root sourceUrl', () => {
    expect(
      extractSourceUrlFromScraperPayload({ sourceUrl: '  https://x  ' }),
    ).toBe('https://x');
    expect(extractSourceUrlFromScraperPayload({})).toBeNull();
  });

  describe('getChainEntries / setChainEntries', () => {
    it('getChainEntries returns data array from wrapped shape', () => {
      const wrapped = {
        data: [
          {
            date: '1/1/2020',
            seller: '',
            buyer: 'Alice',
            price: '$100',
            instrument: '',
            source: '',
            transactionType: '',
            purchaseMethod: '',
          },
        ],
        reference: DATABASE_REFERENCE,
      };
      const entries = getChainEntries(wrapped);
      expect(entries).toHaveLength(1);
      expect(entries[0].buyer).toBe('Alice');
    });

    it('getChainEntries returns bare array as-is for legacy format', () => {
      const bare = [{ date: '1/1/2020', buyer: 'Bob' }];
      const entries = getChainEntries(bare);
      expect(entries).toHaveLength(1);
      expect(entries[0].buyer).toBe('Bob');
    });

    it('getChainEntries returns empty array for undefined', () => {
      expect(getChainEntries(undefined)).toHaveLength(0);
    });

    it('setChainEntries writes wrapped { data, reference } onto core', () => {
      const core: Record<string, unknown> = {};
      const entries = [
        {
          date: '1/1/2020',
          seller: '',
          buyer: 'Alice',
          price: '$100',
          instrument: '',
          source: '',
          transactionType: '',
          purchaseMethod: '',
        },
      ];
      setChainEntries(core, entries, DATABASE_REFERENCE);
      const chain = core.chainOfTitle as any;
      expect(chain.data).toEqual(entries);
      expect(chain.reference).toEqual(DATABASE_REFERENCE);
    });
  });
});
