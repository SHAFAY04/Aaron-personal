import { useState, useCallback, useMemo } from "react";
import { Search, MapPin, Loader2, X, Navigation, Eye } from "lucide-react";
import { useMap, Polygon } from "react-leaflet";
import L, { LatLngTuple } from "leaflet";
import "leaflet/dist/leaflet.css";
import { useNavigate } from "react-router-dom";
import { useAutoCompleteAddress } from "@/modules/report/queries";
import { useDebounceCallback } from "@/hooks/useDebounceCallback";
import { Button } from "@/components/ui";
import { SearchType } from "@/constants/constants";
import { useGetMapDetails, useGetComparablesMapDetails } from "@/modules/maps";
import { createPinIcon, PropertyMap } from "@/components/common";
import { StreetViewModal } from "@/pages/properties/components";
import type { PropertyMapMarker } from "@/components/common";
import { useEffect } from "react";

type AddressSuggestion = {
  id?: number | string;
  address?: string;
  label?: string;
  city?: string;
  state?: string;
  parcel?: string;
  apn?: string;
  type?: string;
  subtype?: string;
};

type PropertyMarker = {
  id: string;
  propertyId: number;
  parcel: string;
  zoning: string;
  type: string;
  subtype: string;
  address: string;
  position: LatLngTuple;
};

type SearchState = {
  input: string;
  suggestions: AddressSuggestion[];
  selected: AddressSuggestion | null;
};

type MapState = {
  center: LatLngTuple;
  subjectMarker: PropertyMarker | null;
  polygonPath: LatLngTuple[] | null;
  selectedPropertyId: number | null;
  showComparables: boolean;
};

const DEFAULT_CENTER: LatLngTuple = [47.6062, -122.3321];
const SUBJECT_MARKER_ICON = createPinIcon("var(--color-primary)", false);
const COMPARABLE_MARKER_ICON = createPinIcon("var(--color-warning-500)", false);

const INITIAL_SEARCH_STATE: SearchState = {
  input: "",
  suggestions: [],
  selected: null,
};

const INITIAL_MAP_STATE: MapState = {
  center: DEFAULT_CENTER,
  subjectMarker: null,
  polygonPath: null,
  selectedPropertyId: null,
  showComparables: false,
};

const getFieldValue = (field: unknown): string => {
  if (field == null) return "";
  if (typeof field === "object" && "value" in (field as Record<string, unknown>)) {
    const v = (field as { value?: unknown }).value;
    return v == null ? "" : String(v);
  }
  return String(field);
};

const extractPolygonPath = (polygon: any): LatLngTuple[] | null => {
  const coordinates = polygon?.coordinates;
  if (!Array.isArray(coordinates)) return null;

  const ring: unknown[] = Array.isArray(coordinates?.[0]?.[0]?.[0])
    ? coordinates[0][0]
    : Array.isArray(coordinates?.[0]?.[0])
    ? coordinates[0]
    : [];

  const path = ring.reduce<LatLngTuple[]>((acc, point) => {
    if (!Array.isArray(point) || point.length < 2) return acc;
    const lat = Number(point[0]);
    const lng = Number(point[1]);
    if (Number.isFinite(lat) && Number.isFinite(lng)) acc.push([lat, lng]);
    return acc;
  }, []);

  return path.length >= 3 ? path : null;
};

const extractComparableRows = (response: any): any[] => {
  if (!response) return [];
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.data)) return response.data;
  if (Array.isArray(response?.data?.data)) return response.data.data;
  if (Array.isArray(response?.items)) return response.items;
  return [];
};

const buildComparableMarker = (item: any): PropertyMarker | null => {
  const latitude = Number(item?.latitude);
  const longitude = Number(item?.longitude);
  const propertyId = item?.id;
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || propertyId == null) return null;
  return {
    id: `comparable-${item?.id ?? propertyId}`,
    propertyId,
    parcel: item?.apn || item?.parcel || "N/A",
    zoning: getFieldValue(item?.zoning) || "N/A",
    type: item?.type || "Comparable",
    subtype: item?.subtype || "N/A",
    address: item?.address || "Address unavailable",
    position: [latitude, longitude],
  };
};

function RecenterMap({ center }: { center: LatLngTuple }) {
  const map = useMap();
  useEffect(() => { map.flyTo(center, 14, { duration: 0.8 }); }, [center, map]);
  return null;
}

function FitMapData({ polygon, comparablePolygons, markers }: { polygon: LatLngTuple[] | null; comparablePolygons: LatLngTuple[][]; markers: LatLngTuple[] }) {
  const map = useMap();
  useEffect(() => {
    const points = [...(polygon ?? []), ...comparablePolygons.flat(), ...markers];
    if (points.length) map.fitBounds(L.latLngBounds(points), { padding: [40, 40] });
  }, [polygon, comparablePolygons, markers, map]);
  return null;
}

function PropertyPopupContent({
  property,
  onOpenStreetView,
  onViewProperty,
  onShowComparables,
  showComparableButton = false,
  isLoadingComparables = false,
}: {
  property: PropertyMarker;
  onOpenStreetView: (p: PropertyMarker) => void;
  onViewProperty: (p: PropertyMarker) => void;
  onShowComparables?: () => void;
  showComparableButton?: boolean;
  isLoadingComparables?: boolean;
}) {
  const isSubject = property.type === "Subject Property";

  return (
    <div className="min-w-60 space-y-3 rounded-xl bg-white p-1">
      <div className="flex items-center justify-between px-1">
        <div className="flex items-center gap-2">
          <span className={`h-2.5 w-2.5 rounded-full ${isSubject ? "bg-primary" : "bg-sand-400"}`} />
          <p className="text-xs font-semibold uppercase m-0! tracking-wide text-forest-520">
            {isSubject ? "Main Property" : "Comparable"}
          </p>
        </div>
        <span className="rounded-full bg-forest-80 px-1 text-[10px] font-semibold text-primary">Selected</span>
      </div>

      <div className="space-y-1">
        <p className="text-sm font-medium leading-5 text-forest-900">{property.address}</p>
        <p className="text-xs text-forest-560">APN: {property.parcel}</p>
        <p className="text-xs text-forest-560">Zoning: {property.zoning}</p>
      </div>

      <div className="flex items-center gap-2 justify-center">
        <Button variant="primary" onClick={() => onOpenStreetView(property)} icon={Navigation} className="max-w-full flex items-center gap-1.5 py-1 h-8 px-3 text-xs">
          Street View
        </Button>
        <Button variant="outline" onClick={() => onViewProperty(property)} icon={Eye} className="max-w-full flex items-center gap-1.5 py-1 h-8 px-3 text-xs">
          View Property
        </Button>
      </div>

      {showComparableButton && (
        <Button
          variant="outline"
          onClick={onShowComparables}
          disabled={isLoadingComparables}
          className="w-full rounded-md border border-primary px-3 py-2 text-xs font-medium text-primary transition-colors hover:bg-primary/10 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isLoadingComparables ? "Loading..." : "Show Comparables"}
        </Button>
      )}
    </div>
  );
}

export default function MapsPage() {
  const navigate = useNavigate();
  const { mutate: autoCompleteAddress, isPending: isSearching } = useAutoCompleteAddress();
  const { mutate: getMapDetails, isPending: isFetchingMapDetails } = useGetMapDetails();

  const [search, setSearch] = useState<SearchState>(INITIAL_SEARCH_STATE);
  const [mapData, setMapData] = useState<MapState>(INITIAL_MAP_STATE);

  const [error, setError] = useState("");
  const [streetViewProperty, setStreetViewProperty] = useState<PropertyMarker | null>(null);

  const { data: comparableResponse, isFetching: isFetchingComparables, refetch: refetchComparables, } = useGetComparablesMapDetails(
    { propertyId: mapData.selectedPropertyId ?? undefined, includePolygon:true },
    Boolean(mapData.showComparables && mapData.selectedPropertyId)
  );

  const comparableMarkers = useMemo<PropertyMarker[]>(
    () =>
      extractComparableRows(comparableResponse)
        .map(buildComparableMarker)
        .filter((m): m is PropertyMarker => m !== null),
    [comparableResponse]
  );

  const comparablePolygons = useMemo<LatLngTuple[][]>(
    () =>
      extractComparableRows(comparableResponse)
        .map((item) => extractPolygonPath(item?.polygon))
        .filter((p): p is LatLngTuple[] => p !== null),
    [comparableResponse]
  );

  const comparablesFetched = mapData.showComparables && !isFetchingComparables && comparableResponse != null;

  const fetchMapDetailsForSuggestion = (suggestion: AddressSuggestion) => {
      const suggestionId = Number(suggestion?.id);
      if (!Number.isFinite(suggestionId)) {
        setError("This address is missing a valid property ID.");
        return;
      }

      const selectedAddress = [suggestion.address || suggestion.label, suggestion.city, suggestion.state]
        .filter(Boolean)
        .join(", ");

      // Collapse suggestions immediately on selection
      setSearch({ input: selectedAddress, suggestions: [], selected: suggestion });
      setMapData((prev) => ({ ...prev, showComparables: false }));
      setError("");

      getMapDetails(
        { includeWebData: false, includeAssessorData: false, realestatePropertyId: suggestionId },
        {
          onSuccess: (response) => {
            const lat = Number(response?.latitude);
            const lng = Number(response?.longitude);

            if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
              setError("Unable to locate this property on the map.");
              setMapData((prev) => ({ ...prev, subjectMarker: null, polygonPath: null, selectedPropertyId: null }));
              return;
            }

            setMapData({
              center: [lat, lng],
              subjectMarker: {
                id: `subject-${suggestionId}`,
                propertyId: response?.propertyId,
                parcel: response?.apn || suggestion.parcel || suggestion.apn || "N/A",
                zoning: response?.zoning || "N/A",
                type: "Subject Property",
                subtype: "N/A",
                address: response?.address || selectedAddress || "Address unavailable",
                position: [lat, lng],
              },
              polygonPath: extractPolygonPath(response?.polygon),
              selectedPropertyId: response?.propertyId,
              showComparables: false,
            });
            setError("");
          },
          onError: () => {
            setError("Unable to fetch map details right now. Please try again.");
            setMapData(INITIAL_MAP_STATE);
          },
        }
      );
    };

  const debouncedSearchAddress = useDebounceCallback((address: string) => {
    if (!address.trim() || address.length < 3) {
      setSearch((prev) => ({ ...prev, suggestions: [] }));
      return;
    }
    autoCompleteAddress(
      { search: address, search_types: [SearchType.A] },
      {
        onSuccess: (res) => setSearch((prev) => ({ ...prev, suggestions: res?.data || [] })),
        onError: () => setSearch((prev) => ({ ...prev, suggestions: [] })),
      }
    );
  }, 300);

  const handleAddressInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearch({ input: e.target.value, suggestions: [], selected: null });
    debouncedSearchAddress(e.target.value);
  };

  const handleClearInput = () => {
    setSearch(INITIAL_SEARCH_STATE);
    setMapData(INITIAL_MAP_STATE);
    setError("");
  };

  const handleManualSearch = () => {
    if (search.selected) fetchMapDetailsForSuggestion(search.selected);
    else setError("Please select an address from suggestions.");
  };

  const allMarkerPositions = useMemo(
    () => [
      ...(mapData.subjectMarker ? [mapData.subjectMarker.position] : []),
      ...comparableMarkers.map((m) => m.position),
    ],
    [mapData.subjectMarker, comparableMarkers]
  );

  const mapMarkers = useMemo<PropertyMapMarker[]>(() => {
    const markers: PropertyMapMarker[] = [];
    const handleViewProperty = (p: PropertyMarker) => navigate(`/properties/${p.propertyId}`);
    const handleShowComparables = () => {
      setMapData((prev) => ({ ...prev, showComparables: true }));
      refetchComparables();
    };

    if (mapData.subjectMarker) {
      markers.push({
        id: mapData.subjectMarker.id,
        position: mapData.subjectMarker.position,
        icon: SUBJECT_MARKER_ICON,
        openPopupOnHover: true,
        popup: (
          <PropertyPopupContent
            property={mapData.subjectMarker}
            onOpenStreetView={setStreetViewProperty}
            onViewProperty={handleViewProperty}
            onShowComparables={handleShowComparables}
            showComparableButton={!comparablesFetched}
            isLoadingComparables={isFetchingComparables}
          />
        ),
      });
    }

    for (const property of comparableMarkers) {
      markers.push({
        id: property.id,
        position: property.position,
        icon: COMPARABLE_MARKER_ICON,
        openPopupOnHover: true,
        popup: (
          <PropertyPopupContent
            property={property}
            onOpenStreetView={setStreetViewProperty}
            onViewProperty={handleViewProperty}
          />
        ),
      });
    }

    return markers;
  }, [mapData.subjectMarker, comparableMarkers, navigate, isFetchingComparables]);

  const showSuggestions = search.suggestions.length > 0 && !!search.input;

  return (
    <div className="h-screen w-screen relative bg-white">
      <PropertyMap
        mapContainerProps={{ maxZoom: 22, minZoom: 3, scrollWheelZoom: true, wheelDebounceTime: 40, wheelPxPerZoomLevel: 80, center: mapData.center, zoom: 11 }}
        markers={mapMarkers}
        polygonPath={mapData.polygonPath ?? undefined}
      >
        <RecenterMap center={mapData.center} />
        <FitMapData polygon={mapData.polygonPath} comparablePolygons={comparablePolygons} markers={allMarkerPositions} />
        {comparablePolygons.map((path, i) => (
          <Polygon
            key={i}
            positions={path}
            pathOptions={{ color: "var(--color-danger-600)", weight: 2, opacity: 1, fillColor: "var(--color-danger-600)", fillOpacity: 0.3 }}
          />
        ))}
      </PropertyMap>

      {/* ── Search bar ── */}
      <div className="absolute top-4 left-1/2 z-1000 w-full max-w-2xl -translate-x-1/2 px-4">
        <div className="rounded-xl border flex items-center justify-center gap-2 border-ash-150 bg-white/95 p-3 shadow-lg backdrop-blur-sm">
          <div className="flex gap-2 flex-col relative w-full">
            <div className="relative">
              <input
                type="text"
                placeholder="Search for any address..."
                value={search.input}
                onChange={handleAddressInputChange}
                className="w-full rounded-lg border border-ash-200 bg-white px-4 py-2 pr-10 text-ash-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />

              {search.input && (
                <button type="button" onClick={handleClearInput} className="absolute right-3 top-1/2 -translate-y-1/2 text-ash-400 hover:text-ash-600 transition-colors" aria-label="Clear input">
                  <X className="h-4 w-4" />
                </button>
              )}

              {isSearching && (
                <p className="text-sm w-full bg-white p-2 text-ash-400 mt-2 flex items-center gap-2 absolute left-4 top-12">
                  <Loader2 className="h-4 w-4 animate-spin" /> Searching addresses...
                </p>
              )}

              {showSuggestions && (
                <div className="absolute z-50 w-full mt-1 bg-white border border-ash-150 rounded-xl shadow-lg overflow-hidden top-full">
                  <div className="px-4 py-2.5 bg-ash-50 border-b border-ash-150">
                    <p className="text-xs font-medium text-ash-600">
                      {search.suggestions.length} {search.suggestions.length === 1 ? "result" : "results"} found
                    </p>
                  </div>
                  <div className="max-h-64 overflow-y-auto">
                    {search.suggestions.map((suggestion, index) => (
                      <Button
                        key={suggestion.id ?? index}
                        type="button"
                        onClick={() => fetchMapDetailsForSuggestion(suggestion)}
                        variant="ghost"
                        className="w-full justify-start text-left px-4 py-3 hover:bg-ash-50 border-b border-ash-130 last:border-b-0 group"
                      >
                        <div className="flex items-center gap-3 w-full">
                          <div className="w-8 h-8 bg-forest-900/40 rounded-lg flex items-center justify-center shrink-0 group-hover:bg-primary-200 transition-colors">
                            <MapPin className="h-4 w-4 text-forest-900" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-ash-950">{suggestion.address || suggestion.label}</p>
                            {suggestion.city && suggestion.state && (
                              <p className="text-xs text-ash-600 truncate">{suggestion.city}, {suggestion.state}</p>
                            )}
                          </div>
                        </div>
                      </Button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={handleManualSearch}
            disabled={isFetchingMapDetails}
            className="flex cursor-pointer items-center gap-2 rounded-lg bg-primary px-4 py-2 font-medium text-white transition-colors hover:bg-primary/95 disabled:cursor-not-allowed disabled:opacity-70 justify-center"
          >
            <Search className="w-4 h-4" />
            {isFetchingMapDetails ? "Searching..." : "Search"}
          </button>
        </div>

        {error && <p className="mt-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>}
      </div>

      {/* ── Street View modal — null = closed ── */}
      {streetViewProperty && (
        <StreetViewModal
          isOpen
          onClose={() => setStreetViewProperty(null)}
          address={streetViewProperty.address}
          initialCoordinates={{ lat: streetViewProperty.position[0], lng: streetViewProperty.position[1] }}
          openMode="street-only"
          defaultViewMode="streetview"
        />
      )}
    </div>
  );
}