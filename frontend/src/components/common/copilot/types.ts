/** Shared types for the CopilotKit property-detail integration module. */

import { ActiveTab, SWOTAnalysis, SWOTItem } from '@/types';

/** Arguments the agent passes when requesting an approval before mutating state. */
export interface CopilotApprovalArgs {
  title: string;
  description: string;
}

/** Result returned from the HITL approval card. */
export interface CopilotApprovalResult {
  approved: boolean;
}

/** Arguments for updating a single property field. */
export interface UpdateFieldArgs {
  sectionId: string;
  fieldName: string;
  newValue: string;
}

/** Arguments for adding a custom field to a section. */
export interface AddCustomFieldArgs {
  sectionId: string;
  fieldLabel: string;
  fieldValue: string;
}

export interface CustomFieldActionArgs {
  sectionId?: string;
  fieldName: string;
  fieldValue?: string;
}

export interface PropertyDetailActions {
  onSetActiveTab: (tab: ActiveTab) => void;
  onPreviewDetailFieldAction?: (sectionId: string, fieldName: string) => void;
  onOpenGenerateSWOTDialog: () => void;
  onOpenRegenerateSWOTDialog: () => void;  
  resolveFieldTarget?: (
    sectionId: string,
    fieldName: string,
  ) => {
    exists: boolean;
    readOnly: boolean;
    error?: string;
  };
  resolveConflictTarget?: (fieldName: string) => {
    exists: boolean;
    isResolved: boolean;
    error?: string;
    resolvedFieldName?: string;
  };
  onEditSWOTItem: (section: keyof SWOTAnalysis, index?: number, newItem?: SWOTItem) => void;
  onAddSWOTItem: (section: keyof SWOTAnalysis, newItem: SWOTItem) => void;
  onDeleteSWOTItem: (section: keyof SWOTAnalysis, index: number) => void;
  onDeleteSWOTItemsByRange?: (
    section: keyof SWOTAnalysis,
    mode: "first" | "last",
    count: number,
  ) => void;
  onEditField?: (sectionId: string, fieldName: string, newValue: string) => void;
  onDeleteField?: (sectionId: string, fieldName: string) => void;
  onRequestDeleteField?: (sectionId: string, fieldName: string) => void;
  onEditRow?: (sectionId: string, rowIndex: number, columnId: string, newValue: string) => void;
  onAddRow?: (sectionId: string) => void;
  onDeleteRow?: (sectionId: string, rowIndex: number) => void;
  onRequestDeleteRow?: (sectionId: string, rowIndex: number) => void;
  onDeleteTable?: (sectionId: string) => void;
  onRequestDeleteTable?: (sectionId: string) => void;
  onRequestDeleteSWOTItem?: (section: keyof SWOTAnalysis, index: number) => void;
  onRequestAddCustomField?: (args: AddCustomFieldArgs) => void;
  onRequestEditCustomField?: (args: CustomFieldActionArgs) => void;
  onOpenCustomFieldDrawer: () => void;
  onResolveConflict: (resolution: Record<string, string>) => void;
  onResolveAllConflicts?: (resolutions: Record<string, string>) => void;
  onResolveAllConflictsBySource?: (source: string) => void;
  onDiscardConflicts?: (fieldName: string) => void;
  onDiscardAllConflicts?: () => void;
  onEditConflict?: (field: string, resolution: string) => void;
}
