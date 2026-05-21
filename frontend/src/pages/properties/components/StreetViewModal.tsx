import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { MapPin, X, Navigation, Building2 } from "lucide-react";
import { Button, Dialog, DialogContent } from "@/components/ui";
import { useMap } from "react-leaflet";
import { ComparableProperty, MarkerData, PropertyDetails } from "@/types";
import L from "leaflet";
import { PropertyButton, StreetMapViewer } from "@/pages/properties/components";
import { createPinIcon, Loader, PropertyMap } from "@/components/common";
import type { PropertyMapMarker } from "@/components/common";
import { ComparablePropertyResponse } from "@/modules/property-detail";
import { formatDate } from "@/lib/helper";

interface Coordinates {
  lat: number | string;
  lng: number | string;
}

interface StreetViewModalProps {
  isOpen: boolean;
  onClose: () => void;
  address: string;
  initialCoordinates?: Coordinates;
  openMode?: "full" | "street-only";
  defaultViewMode?: "satellite" | "streetview";
  hideSidebar?: boolean;
  mainProperty?: PropertyDetails | string;
  comparableProperties?: ComparablePropertyResponse[];
  onFindComparables?: () => void;
  isSearchingComparable?: boolean;
}

type ViewMode = "satellite" | "streetview";

const DEFAULT_MAP_CENTER: [number, number] = [39.5, -98.35];
const DEFAULT_MAP_ZOOM = 4;
const SINGLE_MARKER_ZOOM = 16;
const FLY_TO_ZOOM = 17;
const FLY_TO_DURATION = 0.6;
const POPUP_OPEN_DELAY_MS = 650;
const INITIAL_POPUP_DELAY_MS = 500;
const MAP_PADDING: [number, number] = [50, 50];

const FitBounds = ({ points }: { points: [number, number][] }) => {
  const map = useMap();

  useEffect(() => {
    if (!points.length) {
      map.setView(DEFAULT_MAP_CENTER, DEFAULT_MAP_ZOOM);
      return;
    }
    if (points.length === 1) {
      map.setView(points[0], SINGLE_MARKER_ZOOM);
      return;
    }
    map.fitBounds(L.latLngBounds(points), { padding: MAP_PADDING, maxZoom: SINGLE_MARKER_ZOOM });
  }, [map, points]);
  return null;
};

const buildPropertyDetails = (
  comp: ComparableProperty
): PropertyDetails => ({
  address: `${comp.address}, ${comp.city}`,
  type: comp.subtype ? `${comp.propertyType} - ${comp.subtype}` : comp.propertyType,
  buildingArea: comp.grossBuildingArea,
  siteSize: comp.siteSize,
  salePrice: comp.salePrice,
  saleDate: comp.saleDate,
  pricePerSf: comp.pricePerSf,
  zoning: comp.zoning,
  yearBuilt: comp.yearBuilt,
});

const PROPERTY_DETAIL_LABELS: Array<[keyof PropertyDetails, string]> = [
  ["address", "Address"],
  ["type", "Type"],
  ["buildingArea", "Building Area"],
  ["siteSize", "Site Size"],
  ["salePrice", "Sale Price"],
  ["saleDate", "Sale Date"],
  ["pricePerSf", "Price Per S/F"],
  ["zoning", "Zoning"],
  ["yearBuilt", "Year Built"],
];


interface FocusMarkerProps {
  markerId?: string;
  position?: [number, number];
  markerRefs: React.MutableRefObject<Record<string, L.Marker | null>>;
  focusTrigger: number;
}

const FocusMarker = ({ markerId, position, markerRefs, focusTrigger }: FocusMarkerProps) => {
  const map = useMap();
  useEffect(() => {
    if (!markerId || !position) return;
    map.closePopup();
    map.flyTo(position, FLY_TO_ZOOM, { duration: FLY_TO_DURATION });
    const timer = setTimeout(() => {
      markerRefs.current[markerId]?.openPopup();
    }, POPUP_OPEN_DELAY_MS);
    return () => clearTimeout(timer);
  }, [map, markerId, position, markerRefs, focusTrigger]);
  return null;
};

const StreetViewModal = ({
  isOpen,
  onClose,
  address,
  initialCoordinates,
  openMode = "full",
  defaultViewMode = "satellite",
  hideSidebar = false,
  mainProperty,
  comparableProperties = [],
  onFindComparables,
  isSearchingComparable = false,
}: StreetViewModalProps) => {
  const isStreetOnly = openMode === "street-only";

  const [viewMode, setViewMode] = useState<ViewMode>(defaultViewMode);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const [focusTrigger, setFocusTrigger] = useState(0);
  const markerRefs = useRef<Record<string, L.Marker | null>>({});

  // Reset state when modal opens
  useEffect(() => {
    if (!isOpen) return;
    setViewMode(isStreetOnly ? "streetview" : defaultViewMode);
    setSelectedIndex(-1);
    markerRefs.current = {};
  }, [isOpen, isStreetOnly, defaultViewMode]);

  const setMarkerRef = useCallback((id: string, instance: L.Marker | null) => {
    if (instance) markerRefs.current[id] = instance;
  }, []);

  const markerPoints = useMemo<MarkerData[]>(() => {
    const markers: MarkerData[] = [];

    if (initialCoordinates) {
      const lat = Number(initialCoordinates.lat);
      const lng = Number(initialCoordinates.lng);
      if (Number.isFinite(lat) && Number.isFinite(lng)) {
        markers.push({ id: "main-property", address, isMain: true, comparableIndex: -1, position: [lat, lng] });
      }
    }

    comparableProperties.forEach((comp, i) => {
      const lat = Number(comp.latitude);
      const lng = Number(comp.longitude);

      if (Number.isFinite(lat) && Number.isFinite(lng)) {
        markers.push({
          id: comp.id.toString(),
          address: comp.address,
          isMain: false,
          comparableIndex: i,
          position: [lat, lng],
        });
      }
    });

    return markers;
  }, [address, initialCoordinates, comparableProperties]);

  const selectedMarker = useMemo(
    () => markerPoints.find((m) => m.comparableIndex === selectedIndex),
    [markerPoints, selectedIndex]
  );

  const mapBounds = useMemo(
    () => (markerPoints.length ? markerPoints.map((m) => m.position) : [DEFAULT_MAP_CENTER]),
    [markerPoints]
  ) as [number, number][];

  const streetViewCoords: [number, number] =
    selectedMarker?.position ?? markerPoints[0]?.position ?? DEFAULT_MAP_CENTER;

  const currentProperty = useMemo((): PropertyDetails | null => {
    if (selectedIndex === -1) {
      const main = typeof mainProperty === "string" ? undefined : mainProperty;
      return { address, ...main };
    }
    const comp = comparableProperties[selectedIndex];
    return comp ? { ...comp, address: comp.address, saleDate: formatDate(comp.saleDate) } : null;
  }, [selectedIndex, address, mainProperty, comparableProperties]);

  const currentAddress =
    selectedIndex === -1
      ? address
      : selectedMarker?.address ?? address;

  const selectProperty = useCallback((index: number) => {
    setSelectedIndex(index);
    setViewMode("satellite");
    setFocusTrigger((prev) => prev + 1);
  }, []);

  const switchToStreetView = useCallback(() => {
    if (!isStreetOnly) setViewMode("streetview");
  }, [isStreetOnly]);

  const switchToSatellite = useCallback(() => {
    if (!isStreetOnly) setViewMode("satellite");
  }, [isStreetOnly]);

  // Auto-open main property popup on initial satellite load
  useEffect(() => {
    if (!isOpen || isStreetOnly || viewMode !== "satellite" || selectedIndex !== -1) return;
    const mainMarker = markerPoints.find((m) => m.isMain);
    if (!mainMarker) return;
    const timer = setTimeout(() => {
      try {
        markerRefs.current[mainMarker.id]?.openPopup();
      } catch {
        // Marker may not be mounted yet
      }
    }, INITIAL_POPUP_DELAY_MS);
    return () => clearTimeout(timer);
  }, [isOpen, viewMode, isStreetOnly, selectedIndex, markerPoints]);

  const isMain = selectedIndex === -1;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="left-0! top-0! translate-x-0! translate-y-0! h-screen! w-screen! max-w-none! rounded-none p-0 overflow-hidden">
        <div className="flex flex-col h-full min-h-0">
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-forest-150">
            <div className="flex items-center gap-2">
              <MapPin className="w-5 h-5 text-forest-420" />
              <h2 className="text-lg font-semibold text-forest-830">{currentAddress}</h2>
              {isMain && !isStreetOnly && (
                <span className="px-4 py-2 bg-primary text-white text-xs font-medium rounded">
                  Main Property
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              {!isStreetOnly && viewMode === "streetview" && (
                <Button variant="primary" onClick={switchToSatellite} className="text-sm">
                  Back to Satellite View
                </Button>
              )}
              <Button variant="ghost" onClick={onClose} className="p-2 rounded-lg">
                <X className="w-5 h-5 text-forest-420" />
              </Button>
            </div>
          </div>

          {/* Body */}
          <div className="flex-1 flex min-h-0">
            {/* Map */}
            <div className="flex-1 relative bg-ash-50">
              {viewMode === "streetview" ? (
                <StreetMapViewer
                  key={`${streetViewCoords[0]}-${streetViewCoords[1]}`}
                  lat={streetViewCoords[0]}
                  lng={streetViewCoords[1]}
                  address={currentAddress}
                />
              ) : (
                <PropertyMap
                  className="h-full w-full"
                  mapContainerProps={{ bounds: mapBounds, scrollWheelZoom: true }}
                  markers={markerPoints.map((marker): PropertyMapMarker => ({
                    id: marker.id,
                    position: marker.position,
                    icon: createPinIcon(
                      marker.isMain ? "var(--color-primary)" : "var(--color-sand-400)",
                      marker.comparableIndex === selectedIndex
                    ),
                    markerRef: (instance) => setMarkerRef(marker.id, instance),
                    onClick: () => selectProperty(marker.comparableIndex),
                    popup: (
                      <MarkerPopup
                        marker={marker}
                        isSelected={marker.comparableIndex === selectedIndex}
                        onStreetView={switchToStreetView}
                      />
                    ),
                  }))}
                >
                  <FitBounds points={markerPoints.map((m) => m.position)} />
                  <FocusMarker
                    markerId={selectedMarker?.id}
                    position={selectedMarker?.position}
                    markerRefs={markerRefs}
                    focusTrigger={focusTrigger}
                  />
                </PropertyMap>
              )}

              {viewMode === "satellite" && !markerPoints.length && (
                <div className="h-full w-full flex items-center justify-center text-sm text-ash-400">
                  Unable to locate properties on map.
                </div>
              )}
            </div>

            {/* Sidebar */}
            {!isStreetOnly && (
              <div className="w-96 h-full border-l border-ash-150 bg-ash-50 flex flex-col shrink-0 min-h-0">
                {currentProperty && (
                  <PropertyDetailsPanel
                    property={currentProperty}
                    showStreetViewButton={viewMode === "satellite"}
                    onStreetView={switchToStreetView}
                  />
                )}
                {comparableProperties.length > 0 ? (
                  <ComparablesPanel
                    address={address}
                    comparableProperties={comparableProperties}
                    selectedIndex={selectedIndex}
                    onSelect={selectProperty}
                  />
                ) : isSearchingComparable ? (
                  <Loader fullScreen={false} className="h-50 flex items-center justify-center" />
                ) :
                  (
                    <div className="flex flex-col items-center justify-center flex-1 p-6 text-center">
                      <div className="bg-forest-50 rounded-full w-16 h-16 flex items-center justify-center mb-4">
                        <Building2 className="w-8 h-8 text-forest-420" />
                      </div>
                      <h3 className="text-sm font-semibold text-forest-830 mb-2">Find Comparable Properties</h3>
                      <p className="text-xs text-forest-420 mb-4">
                        Discover nearby properties with similar characteristics.
                      </p>
                      <Button onClick={onFindComparables} size="sm" className="px-4">
                        Find Comparable Properties
                      </Button>
                    </div>
                  )}
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

// ─── Extracted Panel Components ───────────────────────────────────────────────

interface MarkerPopupProps {
  marker: MarkerData;
  isSelected: boolean;
  onStreetView: () => void;
}

const MarkerPopup = ({ marker, isSelected, onStreetView }: MarkerPopupProps) => (
  <div className="min-w-65 overflow-hidden rounded-xl bg-white">
    <div className="flex items-center justify-between px-1">
      <div className="flex items-center gap-2">
        <span className={`h-2.5 w-2.5 rounded-full ${marker.isMain ? "bg-primary" : "bg-sand-400"}`} />
        <p className="text-xs font-semibold uppercase m-0! tracking-wide text-forest-520">
          {marker.isMain ? "Main Property" : `Comparable ${marker.comparableIndex + 1}`}
        </p>
      </div>
      {isSelected && (
        <span className="rounded-full bg-forest-80 px-1 text-[10px] font-semibold text-primary">
          Selected
        </span>
      )}
    </div>
    <div className="space-y-3 px-1 pt-3">
      <p className="text-sm font-medium leading-5 text-forest-900 wrap-break-word">{marker.address}</p>
      <Button onClick={onStreetView} variant="primary" className="h-8 w-full justify-center gap-1.5 text-xs">
        <Navigation className="h-3 w-3" />
        Open Street View
      </Button>
    </div>
  </div>
);

interface PropertyDetailsPanelProps {
  property: PropertyDetails;
  showStreetViewButton: boolean;
  onStreetView: () => void;
}

const PropertyDetailsPanel = ({ property, showStreetViewButton, onStreetView }: PropertyDetailsPanelProps) => {
  return <div className="bg-white border-b border-ash-150">
    <div className="p-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-semibold text-ash-400 uppercase tracking-wide">Property Details</h3>
        {showStreetViewButton && (
          <Button onClick={onStreetView} variant="primary" className="flex items-center gap-1.5 text-xs">
            <Navigation className="w-3 h-3" />
            Street View
          </Button>
        )}
      </div>
      <div className="space-y-0 text-sm">
        {PROPERTY_DETAIL_LABELS.map(([key, label]) => {
          const value = property[key];
          if (value == null) return null;
          return (
            <div key={key} className="flex justify-between py-0.5">
              <span className="text-ash-600 font-medium">{label}:</span>
              <span className="text-forest-830 text-right">{String(value)}</span>
            </div>
          );
        })}
      </div>
    </div>
  </div>;
};

interface ComparablesPanelProps {
  address: string;
  comparableProperties: ComparablePropertyResponse[];
  selectedIndex: number;
  onSelect: (index: number) => void;
}

const ComparablesPanel = ({ address, comparableProperties, selectedIndex, onSelect }: ComparablesPanelProps) => (
  <div className="flex-1 min-h-0 flex flex-col p-4">
    <div className="flex items-center gap-2 mb-3">
      <Building2 className="w-4 h-4 text-ash-400" />
      <h3 className="text-sm font-semibold text-ash-400 uppercase tracking-wide">Comparable Properties</h3>
      <span className="px-2 py-0.5 bg-blue-100 text-blue-700 text-xs font-medium rounded-full">
        {comparableProperties.length}
      </span>
    </div>
    <div className="space-y-2 overflow-y-auto pr-1">
      <PropertyButton
        label="Main Property"
        subLabel={address}
        isSelected={selectedIndex === -1}
        dotClass={selectedIndex === -1 ? "bg-primary" : "bg-secondary"}
        selectedLabel="Viewing"
        selectedLabelClass="text-primary"
        onClick={() => onSelect(-1)}
      />
      {comparableProperties.map((comp, i) => (
        <PropertyButton
          key={comp.id}
          label={comp.address}
          isSelected={selectedIndex === i}
          dotClass={selectedIndex === i ? "bg-blue-500" : "bg-blue-400"}
          selectedLabel="Viewing"
          selectedLabelClass="text-blue-600"
          onClick={() => onSelect(i)}
        />
      ))}
    </div>
  </div>
);

export default StreetViewModal;