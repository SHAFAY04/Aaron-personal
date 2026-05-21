import { useCopilotReadable } from '@copilotkit/react-core';
import { PropertyFieldSection, SWOTAnalysis } from '@/types';
import { ComparablePropertyResponse, PropertyDetailsData } from '@/modules/property-detail';
import { chainConflictHasMeaningfulRows, isChainOfTitleConflict } from '@/lib/helper';

interface PropertyCopilotContextProps {
  propertyData: PropertyDetailsData | undefined;
  propertyId: number | undefined;
  sections: PropertyFieldSection[];
  conflicts: unknown[];
  comparableProperties: ComparablePropertyResponse[];
  selectedComparables: string[];
  swotAnalysis: SWOTAnalysis | null;
  isGeneratingSWOT: boolean;
  activeTab: string;
}

/**
 * Registers readable context chunks so the CopilotKit agent has access to
 * the current property state without having to call any backend endpoint.
 *
 * Call this inside a component that is mounted inside <CopilotKit>.
 */
export function usePropertyCopilotContext({
  propertyData,
  propertyId: _propertyId,
  sections,
  conflicts,
  comparableProperties,
  selectedComparables,
  swotAnalysis,
  isGeneratingSWOT,
  activeTab,
}: PropertyCopilotContextProps) {
  const unresolvedConflicts = (conflicts ?? []).filter((conflict) => {
    if ((conflict as { isResolved?: boolean })?.isResolved) return false;
    if (isChainOfTitleConflict(conflict) && !chainConflictHasMeaningfulRows(conflict)) return false;
    return true;
  }) as Array<{ field?: string; label?: string }>;

  useCopilotReadable({
    description:
      '**Current listing on screen only.** Full structured record for the property open in this page (basic info, location, lot, zoning, taxes, mortgages, sales/title, assessor/web flags, conflicts, custom fields, etc.). Use when the user means *this* asset (“this property”, “here”, the address on screen). **Do not** treat this as the only valid topic: users often ask about **other markets, cities, deals, or generic research**—those answers come from **uploaded knowledge-base documents** (`lookupMarketContextDocuments`) and/or **web search**, not from forcing a match to this address.',
    value: JSON.stringify(propertyData ?? {}),
  });

  const conflictsContext = {
    count: conflicts.length,
    unresolvedCount: unresolvedConflicts.length,
    hasConflicts: unresolvedConflicts.length > 0,
    unresolvedFields: unresolvedConflicts.map((conflict) => ({
      field: conflict.field ?? "",
      label: conflict.label ?? conflict.field ?? "",
    })),
    message:
      unresolvedConflicts.length === 0
        ? 'No data conflicts detected.'
        : `${unresolvedConflicts.length} unresolved field(s) currently have conflicting values between the database and web-extracted data.`,
  };

  useCopilotReadable({
    description: 'Conflict status — whether there are fields with database vs web data disagreements.',
    value: JSON.stringify(conflictsContext),
  });

  const sectionInventory = sections.map((section) => {
    const aliases = Array.from(
      new Set(
        [
          section.id,
          section.dataPath,
          section.name,
          section.sourceDisplayName,
          section.sourceGroupName,
          [section.sourceDisplayName, section.sourceGroupName].filter(Boolean).join(' '),
          [section.sourceDisplayName, section.name].filter(Boolean).join(' '),
          [section.sourceGroupName, section.name].filter(Boolean).join(' '),
          [section.source, section.name].filter(Boolean).join(' '),
        ].filter(Boolean),
      ),
    );

    return {
      sectionId: section.id,
      dataPath: section.dataPath ?? '',
      name: section.name,
      sectionType: section.type,
      source: section.source ?? 'core',
      sourceDisplayName: section.sourceDisplayName ?? null,
      sourceGroupName: section.sourceGroupName ?? null,
      aliases,
      fieldNames: (section.fields ?? []).map((field) => field.name),
      fieldLabels: (section.fields ?? []).map((field) => field.label ?? field.name),
      isCustomFieldSection: (section.fields ?? []).some((field) => field.isCustomField),
      rowCount: Array.isArray(section.tableData) ? section.tableData.length : 0,
    };
  });

  useCopilotReadable({
    description:
      'Section inventory for property-detail editing. Use these section ids for edit/delete field, edit/add/delete row, and delete table actions. Includes core sections plus excess value sections from web and document sources, with aliases such as source display names and group names.',
    value: JSON.stringify(sectionInventory),
  });

  const comparablesContext = {
    total: comparableProperties.length,
    selectedCount: selectedComparables.length,
    selectedIds: selectedComparables,
    properties: comparableProperties.map((c) => ({
      id: c.id,
      address: c.address,
      propertyType: c.type ?? 'Unknown',
      salePriceLabel: c.salePrice ?? 'Unknown',
      saleDate: c.saleDate ?? 'Unknown',
      buildingAreaLabel: c.buildingArea ?? 'Unknown',
    })),
  };

  useCopilotReadable({
    description:
      'Comparable properties — total loaded, which are selected for the report, and a preview of the first 10 comps with address, type, sale price, and distance.',
    value: JSON.stringify(comparablesContext),
  });

  const swotContext = {
    isGenerated: Boolean(swotAnalysis),
    isGenerating: isGeneratingSWOT,
    strengthsCount: swotAnalysis?.strengths?.length ?? 0,
    weaknessesCount: swotAnalysis?.weaknesses?.length ?? 0,
    opportunitiesCount: swotAnalysis?.opportunities?.length ?? 0,
    threatsCount: swotAnalysis?.threats?.length ?? 0,
    strengths: swotAnalysis?.strengths?.map((i) => i.text) ?? [],
    weaknesses: swotAnalysis?.weaknesses?.map((i) => i.text) ?? [],
    opportunities: swotAnalysis?.opportunities?.map((i) => i.text) ?? [],
    threats: swotAnalysis?.threats?.map((i) => i.text) ?? [],
  };

  useCopilotReadable({
    description:
      'SWOT analysis status and content — whether a SWOT has been generated and what the current items are.',
    value: JSON.stringify(swotContext),
  });

  useCopilotReadable({
    description: 'Active tab currently visible to the user on the Property Detail page.',
    value: activeTab,
  });
}
