import { useCopilotAction } from "@copilotkit/react-core";
import type { Parameter } from "@copilotkit/shared";
import { useRef } from "react";
import { PropertyDetailActions } from "./types";
import { executeFreeFormWebSearchTool } from "@/modules/websearch-chat/freeFormWebSearchFrontendTool";
import { ActiveTab, SWOTAnalysis, SWOTItem } from "@/types";

const PARAMS_SWITCH_TAB: Parameter[] = [
  {
    name: "tab",
    type: "string",
    description: 'Tab name to switch to: "detail", "conflicts", "comparable", or "swot".',
    required: true,
  },
];

const PARAMS_OPEN_CUSTOM_FIELD_DRAWER: Parameter[] = [
  {
    name: "openCustomFieldDrawer",
    type: "boolean",
    description: "Trigger to open the custom field drawer.",
    required: true,
  },
];

const PARAMS_RUN_FREE_FORM_WEB_SEARCH: Parameter[] = [
  {
    name: "query",
    type: "string",
    description:
      "Single self-contained web search string. Include addresses and any " +
      "disambiguation. For broad property / public-records research, build a " +
      "rich query (ownership, liens, permits, taxes, news, market signals, " +
      "etc.) — do not default to a minimal owner+parcel+zoning checklist.",
    required: true,
  },
];

const PARAMS_GENERATE_SWOT: Parameter[] = [
  {
    name: "instructions",
    type: "string",
    description: "Optional instructions or focus areas for the SWOT generation.",
    required: false,
  },
];

const PARAMS_SWOT_EDIT: Parameter[] = [
  { name: "section", type: "string", required: true, description: "SWOT section: strengths, weaknesses, opportunities, or threats" },
  { name: "itemId", type: "string", required: true, description: "The SWOT item id or index to edit" },
  { name: "newValue", type: "string", required: true, description: "The new text for the SWOT item" },
];

const PARAMS_SWOT_ADD: Parameter[] = [
  { name: "section", type: "string", required: true, description: "SWOT section: strengths, weaknesses, opportunities, or threats" },
  { name: "itemText", type: "string", required: true, description: "The text for the new SWOT item" },
];

const PARAMS_SWOT_DELETE: Parameter[] = [
  { name: "section", type: "string", required: true, description: "SWOT section: strengths, weaknesses, opportunities, or threats" },
  { name: "itemId", type: "string", required: true, description: "The SWOT item id or index to delete" },
];

const PARAMS_UPDATE_PROPERTY_FIELD: Parameter[] = [
  {
    name: "sectionId",
    type: "string",
    description: 'The section id that contains the field (e.g. "basic-info", "location").',
    required: true,
  },
  {
    name: "fieldName",
    type: "string",
    description: 'The field name / key to update (e.g. "zoningDistrict", "propertyType").',
    required: true,
  },
  {
    name: "newValue",
    type: "string",
    description: "The new value to set for the field.",
    required: true,
  },
];

const PARAMS_DELETE_PROPERTY_FIELD: Parameter[] = [
  {
    name: "sectionId",
    type: "string",
    description: 'The section id that contains the field (e.g. "basic-info", "location").',
    required: true,
  },
  {
    name: "fieldName",
    type: "string",
    description: 'The field name / key to delete (e.g. "zoningDistrict", "propertyType").',
    required: true,
  },
];

const PARAMS_ADD_CUSTOM_FIELD: Parameter[] = [
  {
    name: "sectionId",
    type: "string",
    description: 'Optional target section id (e.g. "basic-info", "location").',
    required: false,
  },
  {
    name: "fieldName",
    type: "string",
    description: "Optional custom field label/name. Leave empty to open a blank Add Custom Field dialog.",
    required: false,
  },
  {
    name: "fieldValue",
    type: "string",
    description: "Initial value for the custom field.",
    required: false,
  },
];

const PARAMS_EDIT_CUSTOM_FIELD: Parameter[] = [
  {
    name: "sectionId",
    type: "string",
    description: 'Optional section id for the existing custom field (e.g. "basic-info", "location").',
    required: false,
  },
  {
    name: "fieldName",
    type: "string",
    description: "Existing custom field name/label.",
    required: true,
  },
  {
    name: "fieldValue",
    type: "string",
    description: "New value for the custom field.",
    required: true,
  },
];

const PARAMS_EDIT_TABLE_ROW: Parameter[] = [
  {
    name: "sectionId",
    type: "string",
    description: 'The section id that contains the table (e.g. "ownership-history").',
    required: true,
  },
  {
    name: "rowIndex",
    type: "string",
    description: "The row number to edit; accepts 1-based values (1 = first row) or 0 for the first row.",
    required: true,
  },
  {
    name: "fieldName",
    type: "string",
    description: 'The field name/key to update in the row (e.g. "seller", "price").',
    required: true,
  },
  {
    name: "newValue",
    type: "string",
    description: "The new value to set for the specified field in the row.",
    required: true,
  },
];

const PARAMS_DELETE_TABLE_ROW: Parameter[] = [
  {
    name: "sectionId",
    type: "string",
    description: 'The section id that contains the table (e.g. "ownership-history").',
    required: true,
  },
  {
    name: "rowIndex",
    type: "string",
    description: "The row number to delete; accepts 1-based values (1 = first row) or 0 for the first row.",
    required: true,
  },
];

const PARAMS_SECTION_ID_ONLY: Parameter[] = [
  {
    name: "sectionId",
    type: "string",
    description: "The section id to target.",
    required: true,
  },
];

const PARAMS_EDIT_CONFLICT: Parameter[] = [
  {
    name: "fieldName",
    type: "string",
    description: 'The conflict field key to edit (e.g. "zoningDistrict").',
    required: true,
  },
  {
    name: "resolutionValue",
    type: "string",
    description: "The edited value to stage for this conflict.",
    required: true,
  },
];

const PARAMS_RESOLVE_CONFLICT: Parameter[] = [
  {
    name: "fieldName",
    type: "string",
    description: 'The field name/key that has the conflict (e.g. "zoningDistrict").',
    required: true,
  },
  {
    name: "resolutionValue",
    type: "string",
    description: "The value to resolve the conflict with.",
    required: true,
  },
];

const PARAMS_RESOLVE_ALL_CONFLICTS: Parameter[] = [
  {
    name: "resolutions",
    type: "object",
    description: 'An object mapping field names/keys to resolution values (e.g. { "zoningDistrict": "Residential" }).',
    required: true,
  },
];

const PARAMS_RESOLVE_ALL_CONFLICTS_BY_SOURCE: Parameter[] = [
  {
    name: "source",
    type: "string",
    description:
      'The single source to use for resolving EVERY unresolved conflict. ' +
      'Must be one of: "database", "web", "document". ' +
      'Use this whenever the user asks to resolve all conflicts using one source ' +
      '(e.g. "resolve all using database", "use web values for everything", ' +
      '"keep the database values"). Do NOT ask the user for per-field values in that case.',
    required: true,
  },
];

const PARAMS_DISCARD_CONFLICT: Parameter[] = [
  {
    name: "fieldName",
    type: "string",
    description: 'The field name/key conflict to discard (e.g. "zoningDistrict").',
    required: true,
  },
];

const PARAMS_DISCARD_ALL_CONFLICTS: Parameter[] = [
  { name: "discardAllConflicts", type: "boolean", description: "Trigger to discard all conflicts.", required: true },
];

const isSwotSection = (value: string): value is keyof SWOTAnalysis =>
  ["strengths", "weaknesses", "opportunities", "threats"].includes(value);

const toValidIndex = (value: string | number): number | null => {
  const parsed = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(parsed) || parsed < 0) return null;
  return Math.trunc(parsed);
};

const toZeroBasedRowIndex = (value: string | number): number | null => {
  const parsed = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(parsed) || parsed < 0) return null;
  const index = Math.trunc(parsed);
  return index === 0 ? 0 : index - 1;
};

const parseSwotDeleteSelector = (value: string): { mode: "single" | "first" | "last"; countOrIndex: number } | null => {
  const trimmed = String(value ?? "").trim().toLowerCase();
  if (!trimmed) return null;

  const single = toValidIndex(trimmed);
  if (single !== null) return { mode: "single", countOrIndex: single };

  const firstMatch = trimmed.match(/^first\s+(\d+)$/);
  if (firstMatch) {
    const count = toValidIndex(firstMatch[1]);
    if (count !== null && count > 0) return { mode: "first", countOrIndex: count };
  }

  const lastMatch = trimmed.match(/^last\s+(\d+)$/);
  if (lastMatch) {
    const count = toValidIndex(lastMatch[1]);
    if (count !== null && count > 0) return { mode: "last", countOrIndex: count };
  }

  return null;
};

export type PropertyCopilotWebSearchActionOptions = {
  isWebSearchEnabled?: () => boolean;
  onWebSearchRequestLifecycle?: (pending: boolean) => void;
  onApprovalRequired?: (request: PropertyCopilotApprovalRequest) => void;
  hasGeneratedSwot?: () => boolean;
  hasConflicts?: () => boolean;
};

export type PropertyCopilotApprovalRequest = {
  title: string;
  description: string;
  onApprove: () => void;
  onReject?: () => void;
  approvedResponse?: string;
  rejectedResponse?: string;
  followUpAfterDecision?: boolean;
};

const getReadOnlyMutationError = (fieldName: string, action: "edited" | "deleted") =>
  `"${fieldName}" is read-only and cannot be ${action}.`;

const getConflictMissingError = (fieldName: string) =>
  `No unresolved conflict named "${fieldName}" exists for this property.`;

export function usePropertyCopilotActions(
  actions: PropertyDetailActions,
  webSearchActionOptions?: PropertyCopilotWebSearchActionOptions,
  setChatbot?: () => void,
) {
  const actionsRef = useRef(actions);
  actionsRef.current = actions;

  const webSearchOptsRef = useRef(webSearchActionOptions);
  webSearchOptsRef.current = webSearchActionOptions;

  function registerApprovalAction<TArgs extends Record<string, unknown>>({
    name,
    description,
    parameters,
    title,
    prompt,
    approvedResponse,
    rejectedResponse,
    prepare,
    execute,
  }: {
    name: string;
    description: string;
    parameters: Parameter[];
    title: string;
    prompt: string;
    approvedResponse?: string;
    rejectedResponse?: string;
    prepare: (raw: Record<string, unknown>) => {
      args?: TArgs;
      error?: string;
      followUpQuestion?: string;
      overrideTitle?: string;
      overridePrompt?: string;
      approvedResponse?: string;
      rejectedResponse?: string;
      followUpAfterDecision?: boolean;
    };
    execute: (args: TArgs) => void;
  }) {
    useCopilotAction({
      name,
      description,
      parameters,
      handler(args) {
        const prepared = prepare((args ?? {}) as Record<string, unknown>);
        if (prepared.followUpQuestion) {
          return prepared.followUpQuestion;
        }
        if (prepared.error || !prepared.args) {
          return prepared.error ?? "Unable to prepare this action.";
        }

        webSearchOptsRef.current?.onApprovalRequired?.({
          title: prepared.overrideTitle ?? title,
          description: prepared.overridePrompt ?? prompt,
          onApprove: () => execute(prepared.args as TArgs),
          approvedResponse: prepared.approvedResponse ?? approvedResponse,
          rejectedResponse: prepared.rejectedResponse ?? rejectedResponse,
          followUpAfterDecision: prepared.followUpAfterDecision,
        });

        return "This action is pending to be approved or reject.";
      },
    });
  }

  registerApprovalAction<{ tab: ActiveTab }>({
    name: "switchTab",
    description:
      "Switch the active tab visible on the Property Detail page. " +
      "Available tabs: detail, conflicts, comparable, swot.",
    parameters: PARAMS_SWITCH_TAB,
    title: "Confirm tab switch",
    prompt: "Switch to the selected tab?",
    approvedResponse: "Switched to the requested tab.",
    rejectedResponse: "Action rejected. No changes were made.",
    prepare(raw) {
      const tab = String(raw.tab ?? "").trim() as ActiveTab;
      const validTabs: ActiveTab[] = ["detail", "conflicts", "comparable", "swot"];
      if (!validTabs.includes(tab)) {
        return { error: "Invalid tab. Use detail, conflicts, comparable, or swot." };
      }
      return { args: { tab } };
    },
    execute({ tab }) {
      actionsRef.current.onSetActiveTab(tab);
    },
  });

  registerApprovalAction<{ openCustomFieldDrawer: true }>({
    name: "openCustomFieldDrawer",
    description: "Switch to the Detail tab and open the custom field drawer.",
    parameters: PARAMS_OPEN_CUSTOM_FIELD_DRAWER,
    title: "Confirm custom field drawer",
    prompt: "Open the custom field drawer on the Detail tab?",
    approvedResponse: "Opened the custom field drawer.",
    rejectedResponse: "Action rejected. No changes were made.",
    prepare() {
      return { args: { openCustomFieldDrawer: true } };
    },
    execute() {
      actionsRef.current.onSetActiveTab("detail");
      setChatbot?.();
      actionsRef.current.onOpenCustomFieldDrawer();
    },
  });

  useCopilotAction({
    name: "runFreeFormWebSearch",
    description:
      "Run a live web search on the public internet (no property id). " +
      "Use when the user needs current or external facts not fully in app readables. " +
      "Pass `query` as one self-contained string — only that string is sent to the API; " +
      "fold thread context (addresses, names) into it. " +
      "For broad / public-records / diligence intent, build a comprehensive query " +
      "(parties, parcel/APN, liens, judgments, permits, assessments, news, environmental, " +
      "neighborhood/market signals) — not a minimal field checklist. " +
      "If the user only refers to ‘this one’ / ‘that property’ with no locatable address " +
      "or name, ask for a concrete location in chat instead of calling this tool.",
    parameters: PARAMS_RUN_FREE_FORM_WEB_SEARCH,
    async handler(args) {
      const { query } = args as { query: string };
      const allow = webSearchOptsRef.current?.isWebSearchEnabled?.() ?? true;
      if (!allow) {
        return (
          "_Web search is off._ Turn on **Web search** in the composer to query the live web, " +
          "or ask using property data and uploaded documents only."
        );
      }
      try {
        webSearchOptsRef.current?.onWebSearchRequestLifecycle?.(true);
        try {
          return await executeFreeFormWebSearchTool({ query });
        } catch (error) {
          const message =
            error instanceof Error && error.message.trim()
              ? error.message.trim()
              : "Web search request failed.";
          return `Web search is temporarily unavailable: ${message}`;
        }
      } finally {
        webSearchOptsRef.current?.onWebSearchRequestLifecycle?.(false);
      }
    },
  });

  registerApprovalAction<{ open: true }>({
    name: "generateSWOT",
    description:
      "Generate or regenerate a SWOT analysis for this property. " +
      "Optionally provide special instructions for the AI model.",
    parameters: PARAMS_GENERATE_SWOT,
    title: "Confirm SWOT generation",
    prompt: "Open the generate/regenerate SWOT dialog?",
    approvedResponse: "Generated SWOT request started.",
    rejectedResponse: "Action rejected. No changes were made.",
    prepare() {
      return { args: { open: true } };
    },
    execute() {
      actionsRef.current.onSetActiveTab("swot");
      actionsRef.current.onOpenRegenerateSWOTDialog();
    },
  });

  registerApprovalAction<{
    section: keyof SWOTAnalysis;
    itemId: string;
    newValue: string;
    index: number;
  }>({
    name: "edit_swot_item",
    description: "Create a pending SWOT item edit",
    parameters: PARAMS_SWOT_EDIT,
    title: "Confirm SWOT item edit",
    prompt: "Apply this SWOT edit?",
    approvedResponse: "Updated SWOT item successfully.",
    rejectedResponse: "Action rejected. No changes were made.",
    prepare(raw) {
      actionsRef.current.onSetActiveTab("swot");
      const hasGeneratedSwot = webSearchOptsRef.current?.hasGeneratedSwot?.() ?? false;
      if (!hasGeneratedSwot) {
        return {
          error: "There is no SWOT analysis generated at the moment.",
        };
      }

      const section = String(raw.section ?? "").trim();
      const itemId = String(raw.itemId ?? "").trim();
      const newValue = String(raw.newValue ?? "").trim();
      if (!section) return { error: "Please specify the SWOT section." };
      if (!itemId) return { error: "Please provide the SWOT item id to edit." };
      if (!newValue) return { error: "Please provide the updated SWOT text." };
      if (!isSwotSection(section)) {
        return { error: "Invalid SWOT section. Use strengths, weaknesses, opportunities, or threats." };
      }
      const index = toValidIndex(itemId);
      if (index === null) return { error: "Please provide a valid non-negative SWOT item index." };
      return { args: { section, itemId, newValue, index } };
    },
    execute({ section, itemId, newValue, index }) {
      actionsRef.current.onSetActiveTab("swot");
      const nextItem: SWOTItem = { id: itemId, text: newValue };
      actionsRef.current.onEditSWOTItem(section, index, nextItem);
    },
  });

  registerApprovalAction<{ section: keyof SWOTAnalysis; itemText: string }>({
    name: "add_swot_item",
    description: "Create a pending SWOT item addition",
    parameters: PARAMS_SWOT_ADD,
    title: "Confirm SWOT item addition",
    prompt: "Add this SWOT item?",
    approvedResponse: "Added SWOT item successfully.",
    rejectedResponse: "Action rejected. No changes were made.",
    prepare(raw) {
      actionsRef.current.onSetActiveTab("swot");
      const hasGeneratedSwot = webSearchOptsRef.current?.hasGeneratedSwot?.() ?? false;
      if (!hasGeneratedSwot) {
        return {
          error: "There is no SWOT analysis generated at the moment.",
        };
      }

      const section = String(raw.section ?? "").trim();
      const itemText = String(raw.itemText ?? "").trim();
      if (!section) return { error: "Please specify the SWOT section." };
      if (!itemText) return { error: "Please provide the text for the new SWOT item." };
      if (!isSwotSection(section)) {
        return { error: "Invalid SWOT section. Use strengths, weaknesses, opportunities, or threats." };
      }
      return { args: { section, itemText } };
    },
    execute({ section, itemText }) {
      actionsRef.current.onSetActiveTab("swot");
      actionsRef.current.onAddSWOTItem(section, {
        id: `pending-${Date.now()}`,
        text: itemText,
      });
    },
  });

  registerApprovalAction<{
    section: keyof SWOTAnalysis;
    indexes?: number[];
    rangeMode?: "first" | "last";
    rangeCount?: number;
  }>({
    name: "delete_swot_item",
    description: "Create a pending SWOT item deletion",
    parameters: PARAMS_SWOT_DELETE,
    title: "Confirm SWOT item deletion",
    prompt: "Delete this SWOT item?",
    approvedResponse: "Deleted SWOT item successfully.",
    rejectedResponse: "Action rejected. No changes were made.",
    prepare(raw) {
      actionsRef.current.onSetActiveTab("swot");
      const hasGeneratedSwot = webSearchOptsRef.current?.hasGeneratedSwot?.() ?? false;
      if (!hasGeneratedSwot) {
        return {
          error: "There is no SWOT analysis generated at the moment.",
        };
      }

      const section = String(raw.section ?? "").trim();
      const itemId = String(raw.itemId ?? "").trim();
      if (!section) return { error: "Please specify the SWOT section." };
      if (!itemId) return { error: "Please provide the SWOT item id to delete." };
      if (!isSwotSection(section)) {
        return { error: "Invalid SWOT section. Use strengths, weaknesses, opportunities, or threats." };
      }
      const parsed = parseSwotDeleteSelector(itemId);
      if (!parsed) return { error: "Please provide a valid SWOT selector (index, \"first N\", or \"last N\")." };

      if (parsed.mode === "single") {
        return { args: { section, indexes: [parsed.countOrIndex] } };
      }

      if (parsed.mode === "first") {
        return {
          args: {
            section,
            rangeMode: "first",
            rangeCount: parsed.countOrIndex,
          },
          approvedResponse: `Deleted first ${parsed.countOrIndex} SWOT item(s).`,
        };
      }

      return {
        args: {
          section,
          rangeMode: "last",
          rangeCount: parsed.countOrIndex,
        },
        approvedResponse: `Deleted last ${parsed.countOrIndex} SWOT item(s).`,
      };
    },
    execute({ section, indexes, rangeMode, rangeCount }) {
      actionsRef.current.onSetActiveTab("swot");
      if (rangeMode && rangeCount) {
        actionsRef.current.onDeleteSWOTItemsByRange?.(section, rangeMode, rangeCount);
        return;
      }
      const sorted = [...(indexes ?? [])].sort((a, b) => b - a);
      sorted.forEach((index) => actionsRef.current.onDeleteSWOTItem(section, index));
    },
  });

  registerApprovalAction<{ sectionId: string; fieldName: string; newValue: string }>({
    name: "editPropertyField",
    description:
      "Edit a property field value. Requires human approval before applying. " +
      "Provide the section id that contains the field (e.g. basic-info, location), " +
      "the field name/key to update (e.g. zoningDistrict, propertyType), and the new value.",
    parameters: PARAMS_UPDATE_PROPERTY_FIELD,
    title: "Confirm property update",
    prompt: "Are you sure you want to update this property field?",
    approvedResponse: "Updated property field successfully.",
    rejectedResponse: "Action rejected. No changes were made.",
    prepare(raw) {
      const sectionId = String(raw.sectionId ?? "").trim();
      const fieldName = String(raw.fieldName ?? "").trim();
      const newValue = String(raw.newValue ?? "").trim();

      if (!fieldName) return { error: "Please provide fieldName." };

      const target = actionsRef.current.resolveFieldTarget?.(sectionId, fieldName);
      if (target && !target.exists) {
        return {
          error: target.error ?? `No such field found: "${fieldName}".`,
        };
      }
      if (target?.readOnly) {
        return {
          error: getReadOnlyMutationError(fieldName, "edited"),
        };
      }

      // Switch immediately so the user can preview field values before approval.
      actionsRef.current.onSetActiveTab("detail");
      if (fieldName) {
        actionsRef.current.onPreviewDetailFieldAction?.(sectionId, fieldName);
      }

      return { args: { sectionId, fieldName, newValue } };
    },
    execute({ sectionId, fieldName, newValue }) {
      actionsRef.current.onSetActiveTab("detail");
      actionsRef.current.onEditField?.(sectionId, fieldName, newValue);
    },
  });

  registerApprovalAction<{ sectionId: string; fieldName: string }>({
    name: "deletePropertyField",
    description:
      "Delete a property field. Requires human approval before applying. " +
      "Provide the section id that contains the field (e.g. basic-info, location) and the field name/key to delete (e.g. zoningDistrict, propertyType).",
    parameters: PARAMS_DELETE_PROPERTY_FIELD,
    title: "Confirm property field deletion",
    prompt: "Are you sure you want to delete this property field?",
    approvedResponse: "Deleted property field successfully.",
    rejectedResponse: "Action rejected. No changes were made.",
    prepare(raw) {
      const sectionId = String(raw.sectionId ?? "").trim();
      const fieldName = String(raw.fieldName ?? "").trim();

      if (!fieldName) return { error: "Please provide fieldName." };

      const target = actionsRef.current.resolveFieldTarget?.(sectionId, fieldName);
      if (target && !target.exists) {
        return {
          error: target.error ?? `No such field found: "${fieldName}".`,
        };
      }
      if (target?.readOnly) {
        return {
          error: getReadOnlyMutationError(fieldName, "deleted"),
        };
      }

      // Switch immediately so the user can preview field values before approval.
      actionsRef.current.onSetActiveTab("detail");
      if (fieldName) {
        actionsRef.current.onPreviewDetailFieldAction?.(sectionId, fieldName);
      }

      return { args: { sectionId, fieldName } };
    },
    execute({ sectionId, fieldName }) {
      actionsRef.current.onSetActiveTab("detail");
      actionsRef.current.onDeleteField?.(sectionId, fieldName);
    },
  });

  registerApprovalAction<{ sectionId?: string; fieldName: string; fieldValue?: string }>({
    name: "addCustomField",
    description:
      "Open the Add Custom Field dialog through the property-detail custom-field pipeline. " +
      "Use this immediately when the user asks to add a custom field. The approved action opens the dialog prefilled with the requested field name/value and preserves duplicate checks.",
    parameters: PARAMS_ADD_CUSTOM_FIELD,
    title: "Confirm custom field addition",
    prompt: "Open the Add Custom Field dialog for this new field?",
    approvedResponse: "Opened the Add Custom Field dialog.",
    rejectedResponse: "Action rejected. No changes were made.",
    prepare(raw) {
      const sectionId = String(raw.sectionId ?? "").trim();
      const fieldName = String(raw.fieldName ?? "").trim();
      const fieldValue = String(raw.fieldValue ?? "").trim();
      actionsRef.current.onSetActiveTab("detail");
      return { args: { sectionId: sectionId || undefined, fieldName, fieldValue } };
    },
    execute({ sectionId, fieldName, fieldValue }) {
      actionsRef.current.onSetActiveTab("detail");
      actionsRef.current.onRequestAddCustomField?.({
        sectionId: sectionId || "",
        fieldLabel: fieldName,
        fieldValue: fieldValue || "",
      });
    },
  });

  registerApprovalAction<{ sectionId?: string; fieldName: string; fieldValue: string }>({
    name: "editCustomField",
    description:
      "Edit an existing custom field directly in the property-detail section state. " +
      "Use the section inventory for section ids, including excess value sections from web and document sources.",
    parameters: PARAMS_EDIT_CUSTOM_FIELD,
    title: "Confirm custom field edit",
    prompt: "Apply this custom field update?",
    approvedResponse: "Updated custom field successfully.",
    rejectedResponse: "Action rejected. No changes were made.",
    prepare(raw) {
      const sectionId = String(raw.sectionId ?? "").trim();
      const fieldName = String(raw.fieldName ?? "").trim();
      const fieldValue = String(raw.fieldValue ?? "").trim();
      actionsRef.current.onSetActiveTab("detail");
      if (!fieldName) return { error: "Please provide fieldName." };
      if (!fieldValue) return { error: "Please provide fieldValue." };
      return { args: { sectionId: sectionId || undefined, fieldName, fieldValue } };
    },
    execute({ sectionId, fieldName, fieldValue }) {
      actionsRef.current.onSetActiveTab("detail");
      actionsRef.current.onRequestEditCustomField?.({
        sectionId,
        fieldName,
        fieldValue,
      });
    },
  });

  registerApprovalAction<{
    sectionId: string;
    rowIndex: number;
    fieldName: string;
    newValue: string;
  }>({
    name: "editTableRow",
    description:
      "Edit a row in a table. Requires human approval before applying. " +
      "Provide the section id that contains the table, including core, excess web, or excess document sections, the row index, the field name/key to update, and the new value.",
    parameters: PARAMS_EDIT_TABLE_ROW,
    title: "Confirm table row edit",
    prompt: "Are you sure you want to edit this table row?",
    approvedResponse: "Updated table row successfully.",
    rejectedResponse: "Action rejected. No changes were made.",
    prepare(raw) {
      const sectionId = String(raw.sectionId ?? "").trim();
      const fieldName = String(raw.fieldName ?? "").trim();
      const newValue = String(raw.newValue ?? "").trim();
      const rowIndex = toZeroBasedRowIndex(String(raw.rowIndex ?? ""));
      actionsRef.current.onSetActiveTab("detail");
      if (!sectionId || !fieldName) return { error: "Please provide sectionId and fieldName." };
      if (rowIndex === null) return { error: "Please provide a valid non-negative row index." };
      return { args: { sectionId, rowIndex, fieldName, newValue } };
    },
    execute({ sectionId, rowIndex, fieldName, newValue }) {
      actionsRef.current.onSetActiveTab("detail");
      actionsRef.current.onEditRow?.(sectionId, rowIndex, fieldName, newValue);
    },
  });

  registerApprovalAction<{ sectionId: string; rowIndex: number }>({
    name: "deleteTableRow",
    description:
      "Delete a row from a table. Requires human approval before applying. " +
      "Provide the section id that contains the table, including core, excess web, or excess document sections, and the row index to delete.",
    parameters: PARAMS_DELETE_TABLE_ROW,
    title: "Confirm table row deletion",
    prompt: "Are you sure you want to delete this table row?",
    approvedResponse: "Deleted table row successfully.",
    rejectedResponse: "Action rejected. No changes were made.",
    prepare(raw) {
      const sectionId = String(raw.sectionId ?? "").trim();
      const rowIndex = toZeroBasedRowIndex(String(raw.rowIndex ?? ""));
      actionsRef.current.onSetActiveTab("detail");
      if (!sectionId) return { error: "Please provide sectionId." };
      if (rowIndex === null) return { error: "Please provide a valid non-negative row index." };
      return { args: { sectionId, rowIndex } };
    },
    execute({ sectionId, rowIndex }) {
      actionsRef.current.onSetActiveTab("detail");
      actionsRef.current.onDeleteRow?.(sectionId, rowIndex);
    },
  });

  registerApprovalAction<{ sectionId: string }>({
    name: "addTableRow",
    description: "Add a row to a table. Requires human approval before applying. Works for core, excess web, and excess document table sections.",
    parameters: PARAMS_SECTION_ID_ONLY,
    title: "Confirm table row addition",
    prompt: "Add a new table row?",
    approvedResponse: "Added table row successfully.",
    rejectedResponse: "Action rejected. No changes were made.",
    prepare(raw) {
      const sectionId = String(raw.sectionId ?? "").trim();
      actionsRef.current.onSetActiveTab("detail");
      if (!sectionId) return { error: "Please provide sectionId." };
      return { args: { sectionId } };
    },
    execute({ sectionId }) {
      actionsRef.current.onSetActiveTab("detail");
      actionsRef.current.onAddRow?.(sectionId);
    },
  });

  registerApprovalAction<{ sectionId: string }>({
    name: "deleteTable",
    description: "Delete an entire table section. Requires human approval before applying. Works for core, excess web, and excess document table sections.",
    parameters: PARAMS_SECTION_ID_ONLY,
    title: "Confirm table deletion",
    prompt: "Delete this table section?",
    approvedResponse: "Deleted table section successfully.",
    rejectedResponse: "Action rejected. No changes were made.",
    prepare(raw) {
      const sectionId = String(raw.sectionId ?? "").trim();
      actionsRef.current.onSetActiveTab("detail");
      if (!sectionId) return { error: "Please provide sectionId." };
      return { args: { sectionId } };
    },
    execute({ sectionId }) {
      actionsRef.current.onSetActiveTab("detail");
      actionsRef.current.onDeleteTable?.(sectionId);
    },
  });

  registerApprovalAction<{ fieldName: string; resolutionValue: string }>({
    name: "editConflict",
    description: "Edit a single conflict value. Provide the field name and the value to stage.",
    parameters: PARAMS_EDIT_CONFLICT,
    title: "Confirm conflict edit",
    prompt: "Apply this edited conflict value?",
    approvedResponse: "Edited conflict value successfully.",
    rejectedResponse: "Action rejected. No changes were made.",
    prepare(raw) {
      const fieldName = String(raw.fieldName ?? "").trim();
      const resolutionValue = String(raw.resolutionValue ?? "").trim();
      actionsRef.current.onSetActiveTab("conflicts");
      if (!fieldName) return { error: "Please provide fieldName." };
      const target = actionsRef.current.resolveConflictTarget?.(fieldName);
      if (target && !target.exists) {
        return { error: target.error ?? getConflictMissingError(fieldName) };
      }
      if (target?.isResolved) {
        return { error: target.error ?? getConflictMissingError(fieldName) };
      }
      return { args: { fieldName: target?.resolvedFieldName ?? fieldName, resolutionValue } };
    },
    execute({ fieldName, resolutionValue }) {
      actionsRef.current.onSetActiveTab("conflicts");
      actionsRef.current.onEditConflict?.(fieldName, resolutionValue);
    },
  });

  registerApprovalAction<{ fieldName: string; resolutionValue: string }>({
    name: "resolveConflict",
    description:
      "Resolve a single data conflict. Provide the field name/key that has the conflict and the resolution value to apply.",
    parameters: PARAMS_RESOLVE_CONFLICT,
    title: "Confirm conflict resolution",
    prompt: "Resolve this conflict with the provided value?",
    approvedResponse: "Resolved conflict successfully.",
    rejectedResponse: "Action rejected. No changes were made.",
    prepare(raw) {
      const fieldName = String(raw.fieldName ?? "").trim();
      const resolutionValue = String(raw.resolutionValue ?? "").trim();
      actionsRef.current.onSetActiveTab("conflicts");
      if (!fieldName) return { error: "Please provide fieldName." };
      const target = actionsRef.current.resolveConflictTarget?.(fieldName);
      if (target && !target.exists) {
        return { error: target.error ?? getConflictMissingError(fieldName) };
      }
      if (target?.isResolved) {
        return { error: target.error ?? getConflictMissingError(fieldName) };
      }
      return { args: { fieldName: target?.resolvedFieldName ?? fieldName, resolutionValue } };
    },
    execute({ fieldName, resolutionValue }) {
      actionsRef.current.onSetActiveTab("conflicts");
      actionsRef.current.onResolveConflict({ [fieldName]: resolutionValue });
    },
  });

  registerApprovalAction<{ resolutions: Record<string, string> }>({
    name: "resolveAllConflicts",
    description:
      "Resolve all data conflicts at once when the user has specified explicit per-field values. " +
      "Provide an object where keys are field names/keys that have conflicts and values are the resolution values to apply. " +
      "Do NOT use this action when the user wants to resolve everything using a single source (database / web / document); " +
      "use `resolveAllConflictsBySource` for that case instead.",
    parameters: PARAMS_RESOLVE_ALL_CONFLICTS,
    title: "Confirm resolve all conflicts",
    prompt: "Resolve all conflicts with the provided values?",
    approvedResponse: "Resolved all requested conflicts.",
    rejectedResponse: "Action rejected. No changes were made.",
    prepare(raw) {
      const resolutions = (raw.resolutions ?? {}) as Record<string, string>;
      actionsRef.current.onSetActiveTab("conflicts");
      const hasConflicts = webSearchOptsRef.current?.hasConflicts?.() ?? false;
      if (!hasConflicts) return { error: "No conflicts found for this property." };
      if (!resolutions || typeof resolutions !== "object") {
        return { error: "Please provide a valid resolutions object." };
      }

      const normalizedEntries = Object.entries(resolutions)
        .map(([fieldName, value]) => [String(fieldName ?? "").trim(), String(value ?? "").trim()] as const)
        .filter(([fieldName, value]) => fieldName.length > 0 && value.length > 0);

      if (normalizedEntries.length === 0) {
        return {
          error: "Please provide at least one non-empty resolution value.",
        };
      }

      return {
        args: {
          resolutions: Object.fromEntries(normalizedEntries),
        },
        followUpAfterDecision: true,
      };
    },
    execute({ resolutions }) {
      actionsRef.current.onSetActiveTab("conflicts");
      actionsRef.current.onResolveAllConflicts?.(resolutions);
    },
  });

  registerApprovalAction<{ source: string }>({
    name: "resolveAllConflictsBySource",
    description:
      "Resolve every unresolved data conflict by picking the same source for all of them. " +
      'Use this whenever the user asks to resolve all conflicts using one source — e.g. ' +
      '"resolve all using database", "use web values for all", "keep document values for everything". ' +
      "Do NOT ask the user for per-field values in that case; just call this action with the source.",
    parameters: PARAMS_RESOLVE_ALL_CONFLICTS_BY_SOURCE,
    title: "Confirm resolve all conflicts by source",
    prompt: "Resolve all conflicts using the selected source?",
    approvedResponse: "Resolved all conflicts using the requested source.",
    rejectedResponse: "Action rejected. No changes were made.",
    prepare(raw) {
      actionsRef.current.onSetActiveTab("conflicts");
      const hasConflicts = webSearchOptsRef.current?.hasConflicts?.() ?? false;
      if (!hasConflicts) return { error: "No conflicts found for this property." };

      const normalized = String(raw.source ?? "").trim().toLowerCase();
      const validSources = ["database", "web", "document"];
      if (!validSources.includes(normalized)) {
        return { error: 'Invalid source. Use "database", "web", or "document".' };
      }
      return { args: { source: normalized } };
    },
    execute({ source }) {
      actionsRef.current.onSetActiveTab("conflicts");
      actionsRef.current.onResolveAllConflictsBySource?.(source);
    },
  });

  registerApprovalAction<{ fieldName: string }>({
    name: "discardConflicts",
    description:
      "Discard a single data conflict. Provide the field name/key that has the conflict to discard.",
    parameters: PARAMS_DISCARD_CONFLICT,
    title: "Confirm conflict discard",
    prompt: "Discard this conflict?",
    approvedResponse: "Discarded conflict successfully.",
    rejectedResponse: "Action rejected. No changes were made.",
    prepare(raw) {
      const fieldName = String(raw.fieldName ?? "").trim();
      actionsRef.current.onSetActiveTab("conflicts");
      if (!fieldName) return { error: "Please provide fieldName." };
      const target = actionsRef.current.resolveConflictTarget?.(fieldName);
      if (target && !target.exists) {
        return { error: target.error ?? getConflictMissingError(fieldName) };
      }
      if (target?.isResolved) {
        return { error: target.error ?? getConflictMissingError(fieldName) };
      }
      return { args: { fieldName: target?.resolvedFieldName ?? fieldName } };
    },
    execute({ fieldName }) {
      actionsRef.current.onSetActiveTab("conflicts");
      actionsRef.current.onDiscardConflicts?.(fieldName);
    },
  });

  registerApprovalAction<{ discardAll: true }>({
    name: "discardAllConflicts",
    description: "Discard all data conflicts at once.",
    parameters: PARAMS_DISCARD_ALL_CONFLICTS,
    title: "Confirm discard all conflicts",
    prompt: "Discard all conflicts?",
    approvedResponse: "Discarded all conflicts successfully.",
    rejectedResponse: "Action rejected. No changes were made.",
    prepare() {
      actionsRef.current.onSetActiveTab("conflicts");
      const hasConflicts = webSearchOptsRef.current?.hasConflicts?.() ?? false;
      if (!hasConflicts) return { error: "No conflicts found for this property." };
      return { args: { discardAll: true } };
    },
    execute() {
      actionsRef.current.onSetActiveTab("conflicts");
      actionsRef.current.onDiscardAllConflicts?.();
    },
  });
}
