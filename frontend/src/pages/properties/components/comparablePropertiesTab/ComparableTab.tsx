import { useState } from "react";
import { Building2, Check, Info } from "lucide-react";
import { StreetViewState } from "@/types";
import { Button } from "@/components/ui";
import { AlertBanner, DataTable, DateRangeFilter, FilterDropdown, Loader, SearchInput } from "@/components/common";
import { comparableColumns } from "@/constants/constants";
import { ComparableDrawer, StreetViewModal } from "@/pages/properties/components";
import { ComparablePropertyResponse, PropertyDetailsData } from "@/modules/property-detail";
import { useInfiniteComparablePropertyTypes } from "@/modules/property-detail";
import { useDebounceCallback } from "@/hooks/useDebounceCallback";

interface ComparableTabProps {
  comparables?: ComparablePropertyResponse[];
  onSelectComparable?: (id: string) => void;
  selectedComparables?: string[];
  comparableStartDate?: string;
  comparableEndDate?: string;
  onComparableDateChange: (value: { startDate?: string; endDate?: string }) => void;
  subjectProperty: PropertyDetailsData | null;
  onSetComparable?: (comparableId: string, value: boolean) => void;
  isComparablesLoading: boolean;
  search?: string;
  setSearch?: (value: string) => void;
  typeFilter?: string;
  setTypeFilter?: (value: string) => void;
  comparableSearch?: boolean;
  onFindComparables?: () => void;
  isSearchingComparable?: boolean;
}

export default function ComparableTab({
  comparables = [],
  onSelectComparable,
  selectedComparables = [],
  comparableStartDate,
  comparableEndDate,
  onComparableDateChange,
  subjectProperty,
  onSetComparable,
  isComparablesLoading,
  search,
  setSearch,
  typeFilter,
  setTypeFilter,
  comparableSearch = false,
  onFindComparables,
  isSearchingComparable = false,
}: ComparableTabProps) {

  const [compTypeSearch, setCompTypeSearch] = useState("");
  const { data: compTypesData, isPending: isCompTypesPending, isFetchingNextPage: isFetchingMoreCompTypes, fetchNextPage: fetchMoreCompTypes, hasNextPage: hasMoreCompTypes } = useInfiniteComparablePropertyTypes(compTypeSearch);
  const compTypeOptions = compTypesData?.pages.flatMap(p => p.data) ?? [];
  const debouncedCompTypeSearch = useDebounceCallback((v: string) => setCompTypeSearch(v), 300);

  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerIds, setDrawerIds] = useState<string[]>([]);
  const [streetView, setStreetView] = useState<StreetViewState>({ isOpen: false, address: "" });


  const handleViewOnMap = (property: ComparablePropertyResponse) => {
    setStreetView({
      isOpen: true,
      address: property.address,
      coordinates: { lat: Number(property.latitude), lng: Number(property.longitude) },
    });
  };

  const filterConfigs = [
    {
      id: "type",
      label: "Type",
      value: typeFilter,
      options: ["All Types", ...compTypeOptions],
      onSelect: (v: string) => { setTypeFilter(v); setOpenDropdown(null); },
      width: "w-[160px]",
      dropdownWidth: "w-64",
      searchable: true,
      onSearchChange: debouncedCompTypeSearch,
      isPending: isCompTypesPending || isFetchingMoreCompTypes,
      hasMore: hasMoreCompTypes,
      onLoadMore: fetchMoreCompTypes,
    },
  ];

  return (
    <div className="p-6">
      {!comparableSearch ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <div className="bg-forest-50 rounded-full w-20 h-20 flex items-center justify-center mb-6">
            <Building2 className="w-10 h-10 text-forest-700" />
          </div>
          <h3 className="text-lg font-semibold text-forest-830 mb-2">Find Comparable Properties</h3>
          <p className="text-sm text-forest-420 mb-6 max-w-md">
            Discover properties with similar building size, sale price, and location within a 5-meter radius of the subject property.
          </p>
          <Button onClick={onFindComparables} className="px-8">
            Find Comparable Properties
          </Button>
        </div>
      ) : (
        <>
          <div className="mb-4">
            <AlertBanner
              className="bg-blue-50 border-blue-200"
              icon={<Info className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />}
              title="Comparable Selection Method"
              titleClassName="text-blue-900"
              description="Comparable properties are determined based on building size similarity, last sale price, and proximity to the selected property within a 5-meter radius."
              descriptionClassName="text-blue-800"
            />
          </div>
          <div className="mb-5 bg-white border border-forest-200 rounded-xl p-3 flex flex-wrap items-center gap-3">
            <SearchInput value={search} onChange={setSearch} placeholder="Search by address" />
            {filterConfigs.map(f => (
              <FilterDropdown
                key={f.id}
                label={f.label}
                value={f.value}
                options={f.options}
                onSelect={f.onSelect}
                isOpen={openDropdown === f.id}
                onToggle={() => setOpenDropdown(prev => prev === f.id ? null : f.id)}
                width={f.width}
                dropdownWidth={f.dropdownWidth}
                searchable={f.searchable}
                onSearchChange={f.onSearchChange}
                isPending={f.isPending}
                hasMore={f.hasMore}
                onLoadMore={f.onLoadMore}
              />
            ))}
            <DateRangeFilter
              label="Sale Date"
              isOpen={openDropdown === "saleDate"}
              onToggle={() => setOpenDropdown(prev => prev === "saleDate" ? null : "saleDate")}
              startDate={comparableStartDate}
              endDate={comparableEndDate}
              onDateChange={onComparableDateChange}
              disableFutureDates
              width="w-[190px]"
              dropdownWidth="w-[430px]"
            />
          </div>

          {isSearchingComparable ? (
            <Loader fullScreen={false} className="h-62.5 flex items-center justify-center" />
          ) : (
            <div className="bg-white">
              <DataTable
                title={
                  <div className="flex justify-between items-center w-full">
                    <div>
                      <h3 className="text-lg font-semibold text-forest-830">Comparable Properties</h3>
                      <p className="text-sm text-forest-420 mt-1">
                        {comparables.length} propert{comparables.length !== 1 ? "ies" : "y"} found
                      </p>
                    </div>
                  </div>
                }
                actionButtons={selectedComparables.length > 0 && [
                  {
                    label: "Compare Selected",
                    icon: Check,
                    onClick: () => { setDrawerIds(selectedComparables); setDrawerOpen(true); },
                    variant: "primary",
                    className: "flex items-center gap-2 text-xs font-medium px-3 py-2",
                  },
                ]}
                isLoading={isComparablesLoading}
                data={comparables}
                columns={comparableColumns({ onSelectComparable, selectedComparables, handleViewOnMap })}
                selectedRowKeys={new Set(selectedComparables)}
                onSelectedRowKeysChange={(next) => {
                  const nextValues = Array.from(next);
                  const previous = new Set(selectedComparables);
                  const nextSet = new Set(nextValues);

                  selectedComparables.forEach((id) => {
                    if (!nextSet.has(id)) onSelectComparable?.(id);
                  });
                  nextValues.forEach((id) => {
                    if (!previous.has(id)) onSelectComparable?.(id);
                  });
                }}
                getRowKey={p => p.id}
                emptyState="No comparable properties found"
                rowClassName="items-center px-4 py-3 border-b border-forest-130 last:border-b-0 hover:bg-ash-50/50 transition-colors overfow-x-auto"
              />
            </div>
          )}

          <ComparableDrawer
            isOpen={drawerOpen}
            onClose={() => { setDrawerOpen(false); setDrawerIds([]); }}
            subjectProperty={subjectProperty}
            comparisonIds={drawerIds}
            acceptedComparableIds={selectedComparables}
            comparableProperties={comparables}
            onSetComparable={(comparableId, value) => onSetComparable?.(comparableId, value)}
            onAcceptAll={() => drawerIds.forEach((id) => onSetComparable?.(id, true))}
            onRejectAll={() => drawerIds.forEach((id) => onSetComparable?.(id, false))}
          />

          <StreetViewModal
            isOpen={streetView.isOpen}
            onClose={() => setStreetView({ isOpen: false, address: "" })}
            address={streetView.address}
            initialCoordinates={streetView.coordinates}
            comparableProperties={comparables}
            openMode="street-only"
            onFindComparables={!comparableSearch ? onFindComparables : undefined}
          />
        </>
      )}
    </div>
  );
}