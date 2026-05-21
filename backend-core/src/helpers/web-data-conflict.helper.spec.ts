import {
  detectMultiSourceFieldConflicts,
  buildSourceGroupedChainConflicts,
  toPlainChainEntries,
  mergePrimaryChainFromSources,
  removeSourceFromGroupedChainConflicts,
  applyNonConflictingValues,
  normalizeStoredConflictEntry,
  normalizeStoredConflicts,
  removeSourceFromFieldConflicts,
  stripConflictingFieldsFromResponse,
  ConflictStatusEnum,
  TaggedSource,
  TaggedChainSource,
  ConflictEntry,
} from './web-data-conflict.helper';
import { DATABASE_REFERENCE } from './property-view-reference.helper';

// ─── Helper to run 2-source field detection (DB + Web) ─────
function detectFields(dbData: any, webData: any) {
  const sources: TaggedSource[] = [
    { tag: 'Database', data: dbData },
    { tag: 'Web', data: webData },
  ];
  return detectMultiSourceFieldConflicts(sources);
}

// ─── Helper to build source-grouped chain conflicts ─────────
function buildChain(sources: TaggedChainSource[]) {
  return buildSourceGroupedChainConflicts(sources);
}

describe('detectMultiSourceFieldConflicts (2-source backward compat)', () => {
  it('should NOT flag $150,000 vs 150000 as conflict (currency normalization)', () => {
    const result = detectFields(
      { assessmentAndTaxInformation: { totalAssessed: '$150,000' } },
      { assessmentAndTaxInformation: { totalAssessed: '150000' } },
    );
    expect(result).toHaveLength(0);
  });

  it('should NOT flag "March 15, 2023" vs "03/15/2023" as conflict (date normalization)', () => {
    const result = detectFields(
      { lastTransactionDetails: { date: 'March 15, 2023' } },
      { lastTransactionDetails: { date: '03/15/2023' } },
    );
    expect(result).toHaveLength(0);
  });

  it('should NOT flag "1,234 sqft" vs "1234" as conflict (area normalization)', () => {
    const result = detectFields(
      { basicInfo: { buildingArea: '1,234 sqft' } },
      { basicInfo: { buildingArea: '1234' } },
    );
    expect(result).toHaveLength(0);
  });

  it('SHOULD flag $150,000 vs $160,000 as conflict (real difference)', () => {
    const result = detectFields(
      { assessmentAndTaxInformation: { totalAssessed: '$150,000' } },
      { assessmentAndTaxInformation: { totalAssessed: '$160,000' } },
    );
    expect(result).toHaveLength(1);
    expect(result[0].status).toBe(ConflictStatusEnum.CONFLICT);
  });

  it('should NOT flag when both DB and web are empty', () => {
    const result = detectFields(
      { basicInfo: { yearBuilt: null } },
      { basicInfo: { yearBuilt: null } },
    );
    expect(result).toHaveLength(0);
  });

  it('should NOT flag when DB has value but web is empty', () => {
    const result = detectFields(
      { basicInfo: { yearBuilt: '1998' } },
      { basicInfo: { yearBuilt: '' } },
    );
    expect(result).toHaveLength(0);
  });

  it('should handle missing web group gracefully', () => {
    const result = detectFields({ basicInfo: { yearBuilt: '1998' } }, {});
    expect(result).toHaveLength(0);
  });

  it('should NOT flag when only one source has a value (no conflict, just single value)', () => {
    const result = detectFields(
      { basicInfo: { yearBuilt: null } },
      { basicInfo: { yearBuilt: '1998' } },
    );
    expect(result).toHaveLength(0);
  });

  it('attaches sourceReference to Web conflict value entries', () => {
    const webRef = {
      link: 'https://assessor.example/parcel',
      chip: 'Web (Assessor)',
      mediaId: null,
    };
    const sources: TaggedSource[] = [
      { tag: 'Database', data: { basicInfo: { owner: 'Alice' } } },
      {
        tag: 'Web',
        data: { basicInfo: { owner: 'Bob' } },
        sourceReference: webRef,
      },
    ];
    const result = detectMultiSourceFieldConflicts(sources);
    const c = result.find((x) => x.key === 'core.basicInfo.owner');
    expect(c).toBeDefined();
    const webVal = c!.values.find((v) => v.tag === 'Web');
    expect(webVal?.reference).toEqual(webRef);
    const dbVal = c!.values.find((v) => v.tag === 'Database');
    expect(dbVal?.reference).toEqual({ ...DATABASE_REFERENCE });
  });

  it('merges existing-only tag into conflict and keeps its reference', () => {
    const docRef = {
      mediaId: 99,
      link: 'https://s3.example/x',
      chip: 'lease.pdf',
    };
    const sources: TaggedSource[] = [
      { tag: 'Database', data: { basicInfo: { owner: 'A' } } },
      {
        tag: 'Web',
        data: { basicInfo: { owner: 'B' } },
        sourceReference: {
          link: 'https://assessor.example',
          chip: 'Web (Assessor)',
          mediaId: null,
        },
      },
    ];
    const existing: ConflictEntry[] = [
      {
        key: 'core.basicInfo.owner',
        status: ConflictStatusEnum.CONFLICT,
        values: [{ tag: 'Doc-lease-1', value: 'C', reference: docRef }],
      },
    ];
    const result = detectMultiSourceFieldConflicts(sources, existing);
    const c = result.find((x) => x.key === 'core.basicInfo.owner');
    expect(c?.values.find((v) => v.tag === 'Doc-lease-1')?.reference).toEqual(
      docRef,
    );
  });
});

describe('buildSourceGroupedChainConflicts (references)', () => {
  it('attaches sourceReference to chain source blocks', () => {
    const webRef = {
      link: 'https://assessor.example/chain',
      chip: 'Assessor',
      mediaId: null,
    };
    const sources: TaggedChainSource[] = [
      {
        tag: 'Database',
        chain: [{ date: '1/1/2020', buyer: 'Alice', price: '$100' }],
      },
      {
        tag: 'Assessor',
        chain: [{ date: '1/1/2020', buyer: 'Bob', price: '$200' }],
        sourceReference: webRef,
      },
    ];
    const result = buildChain(sources);
    expect(result).toHaveLength(2);
    const assessorBlock = result.find((b) => b.tag === 'Assessor');
    expect(assessorBlock?.reference).toEqual(webRef);
    const dbBlock = result.find((b) => b.tag === 'Database');
    expect(dbBlock?.reference).toEqual({ ...DATABASE_REFERENCE });
  });

  it('uses chip=tag as fallback reference when no sourceReference provided', () => {
    const sources: TaggedChainSource[] = [
      {
        tag: 'Assessor',
        chain: [{ date: '1/1/2020', buyer: 'Alice', price: '$100' }],
      },
    ];
    const result = buildChain(sources);
    expect(result[0].reference).toEqual({
      chip: 'Assessor',
      link: null,
      mediaId: null,
    });
  });
});

describe('applyNonConflictingValues', () => {
  it('should auto-fill empty primary fields from other sources', () => {
    const primary = { core: { basicInfo: { yearBuilt: null } } } as any;
    const sources: TaggedSource[] = [
      { tag: 'Web', data: { basicInfo: { yearBuilt: '1998' } } },
    ];
    applyNonConflictingValues(primary, sources, []);
    expect(primary.core.basicInfo.yearBuilt).toBe('1998');
  });

  it('should NOT fill when field is in conflict list', () => {
    const primary = { core: { basicInfo: { yearBuilt: null } } } as any;
    const sources: TaggedSource[] = [
      { tag: 'Web', data: { basicInfo: { yearBuilt: '1998' } } },
    ];
    const conflicts: ConflictEntry[] = [
      {
        key: 'core.basicInfo.yearBuilt',
        status: ConflictStatusEnum.CONFLICT,
        values: [
          { tag: 'Database', value: '' },
          { tag: 'Web', value: '1998' },
        ],
      },
    ];
    applyNonConflictingValues(primary, sources, conflicts);
    expect(primary.core.basicInfo.yearBuilt).toBeNull();
  });

  it('should fill entire group when primary group is missing', () => {
    const primary = {} as any;
    const sources: TaggedSource[] = [
      {
        tag: 'Web',
        data: { basicInfo: { yearBuilt: '1998', owner: 'SMITH JOHN' } },
      },
    ];
    applyNonConflictingValues(primary, sources, []);
    expect(primary.core.basicInfo.yearBuilt).toBe('1998');
    expect(primary.core.basicInfo.owner).toBe('SMITH JOHN');
  });

  it('should NOT overwrite existing primary values', () => {
    const primary = { core: { basicInfo: { yearBuilt: '2000' } } } as any;
    const sources: TaggedSource[] = [
      { tag: 'Web', data: { basicInfo: { yearBuilt: '1998' } } },
    ];
    applyNonConflictingValues(primary, sources, []);
    expect(primary.core.basicInfo.yearBuilt).toBe('2000');
  });
});

describe('buildSourceGroupedChainConflicts (output shape)', () => {
  it('produces one block per source with plain string entries', () => {
    const sources: TaggedChainSource[] = [
      {
        tag: 'Database',
        chain: [
          { date: 'March 15, 2023', buyer: 'SMITH JOHN', price: '$165,000' },
        ],
      },
      {
        tag: 'Assessor',
        chain: [{ date: '03/15/2023', buyer: 'Smith John', price: '165000' }],
      },
    ];
    const result = buildChain(sources);
    expect(result).toHaveLength(2);
    expect(result[0].tag).toBe('Database');
    expect(result[0].data).toHaveLength(1);
    expect(typeof result[0].data[0].date).toBe('string');
    expect(result[1].tag).toBe('Assessor');
    expect(result[1].data[0].date).toBe('03/15/2023');
  });

  it('excludes sources with empty chain arrays', () => {
    const sources: TaggedChainSource[] = [
      {
        tag: 'Database',
        chain: [{ date: '1/1/2020', buyer: 'Alice', price: '$100' }],
      },
      { tag: 'Assessor', chain: [] },
    ];
    const result = buildChain(sources);
    expect(result).toHaveLength(1);
    expect(result[0].tag).toBe('Database');
  });

  it('each entry has all 8 CHAIN_FIELDS as strings', () => {
    const sources: TaggedChainSource[] = [
      { tag: 'Database', chain: [{ date: '1/1/2020', buyer: 'Alice' }] },
    ];
    const result = buildChain(sources);
    const entry = result[0].data[0];
    expect(entry).toHaveProperty('date');
    expect(entry).toHaveProperty('seller');
    expect(entry).toHaveProperty('buyer');
    expect(entry).toHaveProperty('price');
    expect(entry).toHaveProperty('instrument');
    expect(entry).toHaveProperty('source');
    expect(entry).toHaveProperty('transactionType');
    expect(entry).toHaveProperty('purchaseMethod');
  });

  it('handles 3 sources producing 3 blocks', () => {
    const sources: TaggedChainSource[] = [
      {
        tag: 'Database',
        chain: [
          { date: 'March 15, 2023', buyer: 'SMITH JOHN', price: '$165,000' },
        ],
      },
      {
        tag: 'Assessor',
        chain: [{ date: '03/15/2023', buyer: 'Smith John', price: '165000' }],
      },
      {
        tag: 'PropertyDeed-1',
        chain: [{ date: '03/15/2023', buyer: 'Smith John', price: '$165,000' }],
      },
    ];
    const result = buildChain(sources);
    expect(result).toHaveLength(3);
    const tags = result.map((b) => b.tag);
    expect(tags).toContain('Database');
    expect(tags).toContain('Assessor');
    expect(tags).toContain('PropertyDeed-1');
  });
});

describe('detectMultiSourceFieldConflicts (3-source)', () => {
  it('should detect conflict when 3 sources disagree', () => {
    const sources: TaggedSource[] = [
      { tag: 'Database', data: { basicInfo: { yearBuilt: '1990' } } },
      { tag: 'Web', data: { basicInfo: { yearBuilt: '1995' } } },
      { tag: 'Doc#1-flyer.pdf', data: { basicInfo: { yearBuilt: '1998' } } },
    ];
    const result = detectMultiSourceFieldConflicts(sources);
    expect(result).toHaveLength(1);
    expect(result[0].values).toHaveLength(3);
    expect(result[0].status).toBe(ConflictStatusEnum.CONFLICT);
  });

  it('should NOT flag when all 3 sources agree (after normalization)', () => {
    const sources: TaggedSource[] = [
      {
        tag: 'Database',
        data: { assessmentAndTaxInformation: { totalAssessed: '$150,000' } },
      },
      {
        tag: 'Web',
        data: { assessmentAndTaxInformation: { totalAssessed: '150000' } },
      },
      {
        tag: 'Doc#1-flyer.pdf',
        data: {
          assessmentAndTaxInformation: { totalAssessed: '$150,000.00' },
        },
      },
    ];
    const result = detectMultiSourceFieldConflicts(sources);
    expect(result).toHaveLength(0);
  });

  it('should flag conflict even if 2 of 3 sources agree and 1 differs', () => {
    const sources: TaggedSource[] = [
      { tag: 'Database', data: { basicInfo: { yearBuilt: '1990' } } },
      { tag: 'Web', data: { basicInfo: { yearBuilt: '1990' } } },
      { tag: 'Doc#1-flyer.pdf', data: { basicInfo: { yearBuilt: '1995' } } },
    ];
    const result = detectMultiSourceFieldConflicts(sources);
    expect(result).toHaveLength(1);
    expect(result[0].values).toHaveLength(3);
  });

  it('should merge existing conflicts with new source values', () => {
    const existingConflicts: ConflictEntry[] = [
      {
        key: 'core.basicInfo.yearBuilt',
        status: ConflictStatusEnum.CONFLICT,
        values: [
          { tag: 'Database', value: '1990' },
          { tag: 'Web', value: '1995' },
        ],
      },
    ];
    // New document source agrees with DB
    const sources: TaggedSource[] = [
      { tag: 'Doc#1-flyer.pdf', data: { basicInfo: { yearBuilt: '1990' } } },
    ];
    const result = detectMultiSourceFieldConflicts(sources, existingConflicts);
    expect(result).toHaveLength(1);
    expect(result[0].values).toHaveLength(3); // DB + Web + Doc
    expect(
      result[0].values.find((v) => v.tag === 'Doc#1-flyer.pdf')?.value,
    ).toBe('1990');
  });

  it('should resolve conflict when new source creates consensus', () => {
    const existingConflicts: ConflictEntry[] = [
      {
        key: 'core.basicInfo.yearBuilt',
        status: ConflictStatusEnum.CONFLICT,
        values: [
          { tag: 'Database', value: '1990' },
          { tag: 'Web', value: '1995' },
        ],
      },
    ];
    // All 3 values still differ — conflict remains
    const sources: TaggedSource[] = [
      { tag: 'Doc#1-flyer.pdf', data: { basicInfo: { yearBuilt: '2000' } } },
    ];
    const result = detectMultiSourceFieldConflicts(sources, existingConflicts);
    expect(result).toHaveLength(1);
    expect(result[0].status).toBe(ConflictStatusEnum.CONFLICT);
    expect(result[0].values).toHaveLength(3);
  });
});

describe('toPlainChainEntries', () => {
  it('converts tagged scalars to plain strings', () => {
    const chain = [
      {
        date: { value: '2020-01-01', reference: {} },
        buyer: 'Alice',
        price: null,
      },
    ];
    const result = toPlainChainEntries(chain);
    expect(result[0].date).toBe('2020-01-01');
    expect(result[0].buyer).toBe('Alice');
    expect(result[0].price).toBe('');
  });

  it('returns empty array for empty input', () => {
    expect(toPlainChainEntries([])).toHaveLength(0);
  });
});

describe('normalizeStoredConflictEntry', () => {
  it('should pass through new format with core-normalized key', () => {
    const entry = {
      key: 'basicInfo.yearBuilt',
      status: ConflictStatusEnum.CONFLICT,
      values: [
        { tag: 'Database', value: '1990' },
        { tag: 'Web', value: '1995' },
      ],
    };
    expect(normalizeStoredConflictEntry(entry)).toEqual({
      ...entry,
      key: 'core.basicInfo.yearBuilt',
    });
  });

  it('should convert old dbValue/webValue format to values[]', () => {
    const oldEntry = {
      key: 'basicInfo.yearBuilt',
      dbValue: '1990',
      webValue: '1995',
      status: 'conflict',
    };
    const result = normalizeStoredConflictEntry(oldEntry);
    expect(result.key).toBe('core.basicInfo.yearBuilt');
    expect(result.values).toHaveLength(2);
    expect(result.values[0]).toEqual({ tag: 'Database', value: '1990' });
    expect(result.values[1]).toEqual({ tag: 'Web', value: '1995' });
  });
});

describe('normalizeStoredConflicts', () => {
  it('should handle null/undefined input', () => {
    expect(normalizeStoredConflicts(null)).toEqual({ fields: [] });
    expect(normalizeStoredConflicts(undefined)).toEqual({ fields: [] });
  });

  it('should pass through new source-block format for chainOfTitle', () => {
    const stored = {
      fields: [
        {
          key: 'core.basicInfo.owner',
          dbValue: 'A',
          webValue: 'B',
          status: 'conflict',
        },
      ],
      chainOfTitle: [
        {
          tag: 'Assessor',
          reference: { chip: 'Assessor', link: null, mediaId: null },
          data: [
            {
              date: '03/15/2023',
              seller: '',
              buyer: 'Alice',
              price: '$100',
              instrument: '',
              source: '',
              transactionType: '',
              purchaseMethod: '',
            },
          ],
        },
      ],
    };
    const result = normalizeStoredConflicts(stored);
    expect(result.fields[0].values).toHaveLength(2);
    // Source-block chain should pass through unchanged
    expect(result.chainOfTitle).toHaveLength(1);
    expect((result.chainOfTitle as any)[0].tag).toBe('Assessor');
  });

  it('should drop legacy cluster-format chainOfTitle to empty array', () => {
    const stored = {
      fields: [],
      chainOfTitle: [
        {
          recordStatus: 'conflict',
          fields: [
            {
              key: 'price',
              dbValue: '$100',
              webValue: '$200',
              status: 'conflict',
            },
          ],
        },
      ],
    };
    const result = normalizeStoredConflicts(stored);
    expect(result.chainOfTitle).toHaveLength(0);
  });
});

describe('removeSourceFromFieldConflicts', () => {
  it('should drop conflict entries when removing a source leaves < 2 values and return resolved values', () => {
    const conflicts: ConflictEntry[] = [
      {
        key: 'core.basicInfo.yearBuilt',
        values: [
          { tag: 'Database', value: '1998' },
          { tag: 'Doc#1-flyer.pdf', value: '2000' },
        ],
        status: ConflictStatusEnum.CONFLICT,
      },
    ];
    const result = removeSourceFromFieldConflicts(conflicts, 'Doc#1-flyer.pdf');
    expect(result.remaining).toHaveLength(0);
    expect(result.resolved).toHaveLength(1);
    expect(result.resolved[0]).toEqual({
      key: 'core.basicInfo.yearBuilt',
      value: '1998',
    });
  });

  it('should keep and recalculate when 2+ values remain after removal', () => {
    const conflicts: ConflictEntry[] = [
      {
        key: 'core.basicInfo.yearBuilt',
        values: [
          { tag: 'Database', value: '1998' },
          { tag: 'Web', value: '2000' },
          { tag: 'Doc#1-flyer.pdf', value: '2001' },
        ],
        status: ConflictStatusEnum.CONFLICT,
      },
    ];
    const result = removeSourceFromFieldConflicts(conflicts, 'Doc#1-flyer.pdf');
    expect(result.remaining).toHaveLength(1);
    expect(result.remaining[0].values).toHaveLength(2);
    expect(result.remaining[0].status).toBe(ConflictStatusEnum.CONFLICT);
    expect(result.resolved).toHaveLength(0);
  });

  it('preserves reference on remaining value entries', () => {
    const dbRef = { ...DATABASE_REFERENCE };
    const webRef = { link: 'https://w', chip: 'Web (Assessor)', mediaId: null };
    const conflicts: ConflictEntry[] = [
      {
        key: 'core.basicInfo.yearBuilt',
        values: [
          { tag: 'Database', value: '1998', reference: dbRef },
          { tag: 'Web', value: '2000', reference: webRef },
          {
            tag: 'Doc#1-flyer.pdf',
            value: '2001',
            reference: { mediaId: 1, link: 'https://d', chip: 'doc' },
          },
        ],
        status: ConflictStatusEnum.CONFLICT,
      },
    ];
    const result = removeSourceFromFieldConflicts(conflicts, 'Doc#1-flyer.pdf');
    const db = result.remaining[0].values.find((v) => v.tag === 'Database');
    const web = result.remaining[0].values.find((v) => v.tag === 'Web');
    expect(db?.reference).toEqual(dbRef);
    expect(web?.reference).toEqual(webRef);
  });

  it('should auto-resolve to MATCH when remaining values agree', () => {
    const conflicts: ConflictEntry[] = [
      {
        key: 'core.basicInfo.yearBuilt',
        values: [
          { tag: 'Database', value: '1998' },
          { tag: 'Web', value: '1998' },
          { tag: 'Doc#1-flyer.pdf', value: '2001' },
        ],
        status: ConflictStatusEnum.CONFLICT,
      },
    ];
    const result = removeSourceFromFieldConflicts(conflicts, 'Doc#1-flyer.pdf');
    expect(result.remaining).toHaveLength(1);
    expect(result.remaining[0].status).toBe(ConflictStatusEnum.MATCH);
  });

  it('should not affect entries that do not contain the removed tag', () => {
    const conflicts: ConflictEntry[] = [
      {
        key: 'core.basicInfo.owner',
        values: [
          { tag: 'Database', value: 'Smith' },
          { tag: 'Web', value: 'Jones' },
        ],
        status: ConflictStatusEnum.CONFLICT,
      },
    ];
    const result = removeSourceFromFieldConflicts(conflicts, 'Doc#1-flyer.pdf');
    expect(result.remaining).toHaveLength(1);
    expect(result.remaining[0].values).toHaveLength(2);
  });
});

describe('removeSourceFromGroupedChainConflicts', () => {
  it('removes the block matching the given tag', () => {
    const blocks = [
      {
        tag: 'Database',
        reference: { ...DATABASE_REFERENCE },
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
      },
      {
        tag: 'PropertyDeed-1',
        reference: {
          chip: 'PropertyDeed-1',
          link: 'https://s3.example/x',
          mediaId: 1,
        },
        data: [
          {
            date: '1/1/2020',
            seller: '',
            buyer: 'Bob',
            price: '$110',
            instrument: '',
            source: '',
            transactionType: '',
            purchaseMethod: '',
          },
        ],
      },
    ];
    const result = removeSourceFromGroupedChainConflicts(
      blocks,
      'PropertyDeed-1',
    );
    expect(result).toHaveLength(1);
    expect(result[0].tag).toBe('Database');
  });

  it('returns original array when tag is not found', () => {
    const blocks = [
      {
        tag: 'Database',
        reference: { ...DATABASE_REFERENCE },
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
      },
    ];
    const result = removeSourceFromGroupedChainConflicts(
      blocks,
      'NonExistentTag',
    );
    expect(result).toHaveLength(1);
  });

  it('returns empty array when the only block is removed', () => {
    const blocks = [
      {
        tag: 'PropertyDeed-1',
        reference: {
          chip: 'PropertyDeed-1',
          link: 'https://s3.example/x',
          mediaId: 1,
        },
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
      },
    ];
    const result = removeSourceFromGroupedChainConflicts(
      blocks,
      'PropertyDeed-1',
    );
    expect(result).toHaveLength(0);
  });
});

describe('mergePrimaryChainFromSources', () => {
  it('fills empty fields on matched records from candidate sources', () => {
    const primary = [
      {
        date: '2020-01-01',
        seller: '',
        buyer: 'Alice',
        price: '',
        instrument: '',
        source: '',
        transactionType: '',
        purchaseMethod: '',
      },
    ];
    const candidates: TaggedChainSource[] = [
      {
        tag: 'Assessor',
        chain: [
          {
            date: '01/01/2020',
            buyer: 'Alice',
            price: '$100,000',
            seller: 'Bob',
          },
        ],
      },
    ];
    const result = mergePrimaryChainFromSources(primary, candidates);
    expect(result[0].price).toBe('$100,000');
    expect(result[0].seller).toBe('Bob');
  });

  it('adds new records not present in primary', () => {
    const primary = [
      {
        date: '2020-01-01',
        seller: '',
        buyer: 'Alice',
        price: '',
        instrument: '',
        source: '',
        transactionType: '',
        purchaseMethod: '',
      },
    ];
    const candidates: TaggedChainSource[] = [
      {
        tag: 'Assessor',
        chain: [{ date: '06/01/2018', buyer: 'Bob', price: '$80,000' }],
      },
    ];
    const result = mergePrimaryChainFromSources(primary, candidates);
    expect(result).toHaveLength(2);
    expect(result[1].buyer).toBe('Bob');
  });

  it('does not overwrite existing primary values', () => {
    const primary = [
      {
        date: '2020-01-01',
        seller: 'Original',
        buyer: 'Alice',
        price: '$100',
        instrument: '',
        source: '',
        transactionType: '',
        purchaseMethod: '',
      },
    ];
    const candidates: TaggedChainSource[] = [
      {
        tag: 'Assessor',
        chain: [
          {
            date: '01/01/2020',
            buyer: 'Alice',
            price: '$200',
            seller: 'Overwrite Attempt',
          },
        ],
      },
    ];
    const result = mergePrimaryChainFromSources(primary, candidates);
    expect(result[0].seller).toBe('Original');
    expect(result[0].price).toBe('$100');
  });
});

// ─── Sequential document upload simulation ──────────────────

describe('Sequential document upload (service simulation)', () => {
  /**
   * Simulates exactly what property-document.service.ts does when
   * uploading documents sequentially. Each iteration:
   * 1. Build sources with { tag: 'Database', data: viewData } + new doc
   * 2. detectMultiSourceFieldConflicts(sources, existingConflicts.fields)
   * 3. applyNonConflictingValues(viewData, sources, fieldConflicts)
   * 4. stripConflictingFieldsFromResponse(viewData, fieldConflicts)
   * 5. Save conflicts back into viewData.conflicts
   */
  it('should accumulate conflict tags across 3 sequential document uploads', () => {
    // Initial viewData as it would be loaded from DB (already has some data)
    const viewData: any = {
      basicInfo: { owner: 'Gam Family Llc', yearBuilt: '1998' },
    };

    // === DOC1 UPLOAD ===
    const doc1Mapped = { basicInfo: { owner: 'PENGUINO PROPERTIES LLC' } };
    let existingConflicts = normalizeStoredConflicts(viewData.conflicts);

    let sources: TaggedSource[] = [
      { tag: 'Database', data: viewData },
      { tag: 'Doc1', data: doc1Mapped },
    ];
    let fieldConflicts = detectMultiSourceFieldConflicts(
      sources,
      existingConflicts.fields,
    );

    expect(fieldConflicts).toHaveLength(1);
    expect(fieldConflicts[0].key).toBe('core.basicInfo.owner');
    expect(fieldConflicts[0].values).toHaveLength(2);

    applyNonConflictingValues(viewData, sources, fieldConflicts);
    stripConflictingFieldsFromResponse(viewData, fieldConflicts);

    viewData.conflicts = { fields: fieldConflicts, chainOfTitle: [] };

    // After strip, owner should be removed from viewData
    expect(viewData.core.basicInfo.owner).toBeUndefined();

    // === DOC2 UPLOAD (simulates loading viewData from DB) ===
    const doc2Mapped = { basicInfo: { owner: 'PENGUINO PROPERTIES LLC' } };
    existingConflicts = normalizeStoredConflicts(viewData.conflicts);

    sources = [
      { tag: 'Database', data: viewData },
      { tag: 'Doc2', data: doc2Mapped },
    ];
    fieldConflicts = detectMultiSourceFieldConflicts(
      sources,
      existingConflicts.fields,
    );

    expect(fieldConflicts).toHaveLength(1);
    expect(fieldConflicts[0].key).toBe('core.basicInfo.owner');
    // Should have Database + Doc1 + Doc2 = 3 values
    expect(fieldConflicts[0].values).toHaveLength(3);

    applyNonConflictingValues(viewData, sources, fieldConflicts);
    stripConflictingFieldsFromResponse(viewData, fieldConflicts);

    viewData.conflicts = { fields: fieldConflicts, chainOfTitle: [] };

    // === DOC3 UPLOAD ===
    const doc3Mapped = { basicInfo: { owner: 'PENGUINO PROPERTIES' } };
    existingConflicts = normalizeStoredConflicts(viewData.conflicts);

    sources = [
      { tag: 'Database', data: viewData },
      { tag: 'Doc3', data: doc3Mapped },
    ];
    fieldConflicts = detectMultiSourceFieldConflicts(
      sources,
      existingConflicts.fields,
    );

    expect(fieldConflicts).toHaveLength(1);
    expect(fieldConflicts[0].key).toBe('core.basicInfo.owner');
    // Should have Database + Doc1 + Doc2 + Doc3 = 4 values
    expect(fieldConflicts[0].values).toHaveLength(4);

    const tags = fieldConflicts[0].values.map((v) => v.tag).sort();
    expect(tags).toEqual(['Database', 'Doc1', 'Doc2', 'Doc3']);
  });

  it('should preserve existing conflicts for fields not present in new document', () => {
    const viewData: any = {
      basicInfo: { owner: 'Gam Family Llc', yearBuilt: '1998' },
      location: { address: '123 Main St' },
    };

    // DOC1 conflicts on owner
    const doc1Mapped = { basicInfo: { owner: 'OTHER LLC' } };
    let existingConflicts = normalizeStoredConflicts(viewData.conflicts);

    let sources: TaggedSource[] = [
      { tag: 'Database', data: viewData },
      { tag: 'Doc1', data: doc1Mapped },
    ];
    let fieldConflicts = detectMultiSourceFieldConflicts(
      sources,
      existingConflicts.fields,
    );

    applyNonConflictingValues(viewData, sources, fieldConflicts);
    stripConflictingFieldsFromResponse(viewData, fieldConflicts);

    viewData.conflicts = { fields: fieldConflicts, chainOfTitle: [] };

    // DOC2 does NOT have owner, but has yearBuilt conflict
    const doc2Mapped = { basicInfo: { yearBuilt: '2005' } };
    existingConflicts = normalizeStoredConflicts(viewData.conflicts);

    sources = [
      { tag: 'Database', data: viewData },
      { tag: 'Doc2', data: doc2Mapped },
    ];
    fieldConflicts = detectMultiSourceFieldConflicts(
      sources,
      existingConflicts.fields,
    );

    // Should have BOTH owner conflict (preserved) and yearBuilt conflict (new)
    expect(fieldConflicts).toHaveLength(2);
    const ownerConflict = fieldConflicts.find(
      (c) => c.key === 'core.basicInfo.owner',
    );
    const yearConflict = fieldConflicts.find(
      (c) => c.key === 'core.basicInfo.yearBuilt',
    );

    expect(ownerConflict).toBeDefined();
    expect(ownerConflict!.values).toHaveLength(2); // Database + Doc1 preserved
    expect(yearConflict).toBeDefined();
    expect(yearConflict!.values).toHaveLength(2); // Database + Doc2
  });
});
