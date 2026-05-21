import { Building2, Eye, ShieldAlert, Trash2 } from "lucide-react";
import { useCallback, useState } from "react";
import { useNavigate } from "react-router-dom";
import {GenerateReportDialog} from "@/pages/reports/components";
import { propertyColumns } from "@/constants/constants";
import { DataTable, FilterDropdown, SearchInput, PageTitle } from "@/components/common";
import { PropertyListingItem, useDeleteProperty, useGetPropertyListing, useInfiniteLocations, useInfinitePropertyTypes } from "@/modules/property-detail";
import { ConfirmDialog } from "@/components/ui";
import { toast } from "react-toastify";
import { useDebounceCallback } from "@/hooks/useDebounceCallback";
import { SortEnum } from "@/constants/enums";

const DEFAULT_ITEMS_PER_PAGE = 5;

export default function PropertiesPage() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [filters, setFilters] = useState({
    type: "All Types",
    location: "All Locations",
    conflict: "All",
  });
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(DEFAULT_ITEMS_PER_PAGE);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [dialog, setDialog] = useState<{type: "report" | "delete" | "deleteAll" | null;data?: PropertyListingItem[]}>({type: null,});
  const [selectedProperties, setSelectedProperties] = useState<string[]>([]);
  const [listingSort, setListingSort] = useState<{ sortBy?: string; sort?: SortEnum }>({});

  const [typeSearch, setTypeSearch] = useState("");
  const { data: typesData, isPending: isTypesPending, fetchNextPage: fetchMoreTypes, hasNextPage: hasMoreTypes } = useInfinitePropertyTypes(typeSearch);
  const typeOptions = typesData?.pages.flatMap(p => p.data) ?? [];
  const debouncedTypeSearch = useDebounceCallback(useCallback((v: string) => setTypeSearch(v), []), 300);

  const [locationSearch, setLocationSearch] = useState("");
  const { data: locationsData, isPending: isLocationsPending, fetchNextPage: fetchMoreLocations, hasNextPage: hasMoreLocations } = useInfiniteLocations(locationSearch);
  const locationItems = locationsData?.pages.flatMap(p => p.data) ?? [];
  const debouncedLocationSearch = useDebounceCallback(useCallback((v: string) => setLocationSearch(v), []), 300);

  const { mutate: deleteProperty, isPending: isDeletePending } = useDeleteProperty();

  const { data: propertyListingData, isPending: isPropertyListingPending } = useGetPropertyListing({
    search: searchQuery,
    ...(
      !searchQuery &&
      (filters.location === "All Locations") &&
      (filters?.type === "All Types") && { page: currentPage }
    ),
    size: itemsPerPage,
    page: currentPage,
    ...(listingSort.sortBy && listingSort.sort
      ? { sortBy: listingSort.sortBy, sortOrder: listingSort.sort }
      : {}),
    type: filters?.type === "All Types" ? undefined : filters.type,
    location: filters?.location === "All Locations" ? undefined : filters.location,
    hasConflicts: filters?.conflict === "Has Conflicts" ? true : filters?.conflict === "No Conflicts" ? false : undefined,
  });

  const handleFilterChange = (filterId: string, value: string) => {
    setOpenDropdown(null);
    
    setFilters(prev => {
      const newFilters = { ...prev };
      
      switch (filterId) {
        case "type":
          newFilters.type = value;
          break;
        case "location":
          newFilters.location = value;
          break;
        case "conflict":
          newFilters.conflict = value;
          break;
      }
      
      return newFilters;
    });
  };

  const handleViewDetails = (property) => {
    const propertyId = property.propertyId;
    navigate(`/properties/${propertyId}`, {
      state: {
        propertyData: {
          address: property?.name,
          parcel: property?.parcel,
          type: property?.type,
          subtype: property?.subtype,
          location: property?.location,
        },
      },
    });
  };

  const handleResolveConflicts = (property) => {
    const propertyId = property.propertyId;
    navigate(`/properties/${propertyId}`, {
      state: {
        activeTab: "conflicts",
      },
    });
  };

  const getLocationCount = (location: string) => {
    if (location === "All Locations") return null;
    return locationItems.find(loc => loc.location === location)?.count || 0;
  };

  const filterConfigs = [
    {
      id: "type",
      label: "Type",
      value: filters?.type,
      options: ["All Types", ...typeOptions],
      onSelect: (value: string) => handleFilterChange("type", value),
      width: "w-[140px]",
      dropdownWidth: "w-56",
      searchable: true,
      onSearchChange: debouncedTypeSearch,
      isPending: isTypesPending,
      hasMore: hasMoreTypes,
      onLoadMore: fetchMoreTypes,
    },
    {
      id: "location",
      label: "Location",
      value: filters?.location,
      options: ["All Locations", ...locationItems.map(loc => loc.location)],
      onSelect: (value: string) => handleFilterChange("location", value),
      width: "w-[150px]",
      dropdownWidth: "w-64",
      getOptionCount: getLocationCount,
      searchable: true,
      onSearchChange: debouncedLocationSearch,
      isPending: isLocationsPending,
      hasMore: hasMoreLocations,
      onLoadMore: fetchMoreLocations,
    },
    {
      id: "conflict",
      label: "Conflict Status",
      value: filters?.conflict,
      options: ["All", "Has Conflicts", "No Conflicts"],
      onSelect: (value: string) => handleFilterChange("conflict", value),
      width: "w-[150px]",
      dropdownWidth: "w-[150px]",
    }
  ];

  const handleDeleteProperty = () => {
    deleteProperty([Number(dialog.data?.[0]?.propertyId)],{
      onSuccess: () => {
        toast.success("Property deleted successfully");
        setDialog(null);
      },
      onError: () => {
        setDialog(null);
      }
    });
  };

  const handleDeleteAllProperties = () => {
    deleteProperty(selectedProperties.map(Number), {
      onSuccess: () => {
        toast.success("All properties deleted successfully");
        setDialog(null);
        setSelectedProperties([]);
      },
    });
  };
  const onSelectProperty = (propertyId: string) => {
    setSelectedProperties(prev => prev.includes(propertyId) ? prev.filter(id => id !== propertyId) : [...prev, propertyId]);
  };

  return (
    <>
      <div className="flex-1 overflow-auto">
        <div className="px-6 py-5 space-y-5">
        <PageTitle title="Properties" description="Analyze and generate reports for your properties" buttonText="Find Property" onButtonClick={() => setDialog({ type: "report", })} ButtonIcon={Building2} />


        <div className="mb-5 bg-white border border-forest-200 rounded-xl p-3 flex flex-wrap items-center gap-3">
          <SearchInput
            value={searchQuery}
            onChange={setSearchQuery}
            placeholder="Search by property name"
          />

          {/* Filters */}
          {filterConfigs?.map((filter) => (
            <FilterDropdown
              key={filter.id}
              label={filter.label}
              value={filter.value}
              options={filter.options}
              onSelect={filter.onSelect}
              isOpen={openDropdown === filter.id}
              onToggle={() => setOpenDropdown(openDropdown === filter.id ? null : filter.id)}
              width={filter.width}
              dropdownWidth={filter.dropdownWidth}
              getOptionCount={filter.getOptionCount}
              searchable={filter.searchable}
              onSearchChange={filter.onSearchChange}
              isPending={filter.isPending}
              hasMore={filter.hasMore}
              onLoadMore={filter.onLoadMore}
            />
          ))}
        </div>

        <DataTable
          actionButtons={ selectedProperties.length > 0 && [
            {
              label: "Delete All",
              icon: Trash2,
              onClick: () => setDialog({type: "deleteAll", data: propertyListingData?.data?.filter(property => selectedProperties.includes(property.propertyId))}),
              variant: "outline",
              className: "text-danger-500 border-danger-500 hover:bg-danger-50",
            }
          ]}
          title="All Properties"
          count={propertyListingData?.total}
          listingSort={{
            ...listingSort,
            onChange: (next) => {
              setListingSort(next);
              setCurrentPage(1);
            },
          }}
          columns={propertyColumns({
            navigate,
            onSelectProperty,
            selectedProperties,
          })}
          selectedRowKeys={new Set(selectedProperties)}
          onSelectedRowKeysChange={(next) => setSelectedProperties(Array.from(next))}
          data={propertyListingData?.data}
          getRowKey={(property) => property.propertyId}
          emptyState={selectedProperties.length > 0 ? "No properties selected" : searchQuery.trim() ? "No properties found matching your filters." : "No properties available."}
          rowActions={[
            {
              label: "View Property",
              icon: <Eye className="w-4 h-4 text-forest-420" />,
              onClick: (property) => handleViewDetails(property),
            },
            {
              label: "Resolve Conflicts",
              icon: <ShieldAlert className="w-4 h-4 text-forest-420" />,
              onClick: (property) => handleResolveConflicts(property),
              disabled: (property) => property.conflicts == "No",
            },
            {
              label: "Delete Property",
              icon: <Trash2 className="w-4 h-4 text-danger-500" />,
              onClick: (property) => setDialog({type: "delete", data: [property]}),
              className: "text-danger-500 hover:bg-danger-50",
            }
          ]}
          isLoading={isPropertyListingPending || (isLocationsPending && locationItems.length === 0)}
          pagination={{
            currentPage,
            totalPages: Math.ceil((propertyListingData?.total || 0) / itemsPerPage),
            totalItems: propertyListingData?.total || 0,
            itemsPerPage,
            onPageChange: (page) => setCurrentPage(page),
            onRowsPerPageChange: (rows) => {
              setItemsPerPage(rows);
              setCurrentPage(1);
            },
          }}
        />
        </div>
      </div>
      
      <GenerateReportDialog
      title="Find Property"
      description="Start searching property"
      propertyForm={true}
        open={dialog?.type === "report"}
        onOpenChange={(open) =>
          setDialog(open ? { type: "report" } : { type: null })
        }
        onGenerateReport={(data) => {
          setDialog({ type: null });
      
          const propertyId = data?.realestatePropertyId ?? data?.propertyId;
      
          navigate(`/properties/${propertyId}`, {
            state: {
              propertyData: data,
              realestatePropertyId: data?.realestatePropertyId,
            },
          });
        }}
      />

      <ConfirmDialog
        open={ dialog?.type === "delete" || dialog?.type === "deleteAll"}
        isLoading={isDeletePending}
        onOpenChange={(open) => setDialog(open ? { type: "delete" } : { type: null })}
        title={dialog?.type === "delete" ? "Delete Property" : "Delete All Properties"}
        description={dialog?.type === "delete" ? "Are you sure you want to delete this property? This action cannot be undone." : "Are you sure you want to delete all properties? This action cannot be undone."}
        confirmText="Delete"
        cancelText="Cancel"
        variant="danger"
        onConfirm={dialog?.type === "delete" ? handleDeleteProperty : handleDeleteAllProperties}
      />
    </>
  );
}