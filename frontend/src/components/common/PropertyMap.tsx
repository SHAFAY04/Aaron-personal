import type React from "react";
import { MapContainer, Marker, Polygon, Popup, TileLayer } from "react-leaflet";
import L, { type LatLngTuple } from "leaflet";
import "leaflet/dist/leaflet.css";

// ─── Shared Icon Factory ──────────────────────────────────────────────────────

export const createPinIcon = (color: string, isSelected: boolean): L.DivIcon => {
  const w = isSelected ? 28 : 24;
  const h = isSelected ? 40 : 34;
  const dot = Math.round(w * 0.35);
  const dotOffset = Math.round(w * 0.34);

  return L.divIcon({
    className: "",
    html: `<div style="position:relative;width:${w}px;height:${h}px">
      <div style="width:${w}px;height:${w}px;background:${color};border-radius:50% 50% 50% 0;transform:rotate(-45deg);position:absolute;top:0;left:0;border:2px solid var(--color-white);box-shadow:0 2px 6px var(--shadow-xl)"></div>
      <div style="width:${dot}px;height:${dot}px;background:var(--color-white);border-radius:9999px;position:absolute;top:${dotOffset}px;left:${dotOffset}px"></div>
    </div>`,
    iconSize: [w, h],
    iconAnchor: [Math.round(w * 0.45), h - 2],
    popupAnchor: [0, -h + 8],
  });
};

// ─── Types ────────────────────────────────────────────────────────────────────

export interface PropertyMapMarker {
  id: string;
  position: LatLngTuple;
  icon: L.Icon | L.DivIcon;
  /** Popup content rendered inside react-leaflet's <Popup> */
  popup?: React.ReactNode;
  onClick?: () => void;
  /** Callback ref – pass to get access to the Leaflet Marker instance */
  markerRef?: (instance: L.Marker | null) => void;
  openPopupOnHover?: boolean;
}

interface PropertyMapProps {
  markers?: PropertyMapMarker[];
  /** Closed polygon path rendered as a property boundary */
  polygonPath?: LatLngTuple[];
  polygonColor?: string;
  polygonFillOpacity?: number;
  polygonWeight?: number;
  polygonOpacity?: number;
  className?: string;
  /**
   * Extra props forwarded to <MapContainer>.
   * Use this to pass center/zoom (MapsPage) or bounds (StreetViewModal).
   */
  mapContainerProps?: Record<string, unknown>;
  /**
   * Children are rendered *inside* <MapContainer> so that useMap() hooks
   * work correctly (RecenterMap, FitBounds, FocusMarker, …).
   */
  children?: React.ReactNode;
}

// ─── Tile Layer constants ─────────────────────────────────────────────────────

const TILE_URL =
  "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}";
const TILE_ATTRIBUTION =
  "Tiles &copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, and the GIS User Community";

// ─── Component ────────────────────────────────────────────────────────────────

export const PropertyMap = ({
  markers = [],
  polygonPath,
  polygonColor = "var(--color-danger-600)",
  polygonFillOpacity = 0.18,
  polygonWeight = 3,
  polygonOpacity = 0.95,
  className = "h-full w-full",
  mapContainerProps = {},
  children,
}: PropertyMapProps) => {
  return (
    <MapContainer className={className} {...(mapContainerProps as any)}>
      <TileLayer
        maxZoom={22}
        {...({
          url: TILE_URL,
          attribution: TILE_ATTRIBUTION,
          maxNativeZoom: 19,
        } as any)}
      />

      <TileLayer
        url="https://services.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}"
        attribution="&copy; Esri"
      />

      {/* Caller-provided control components (FitBounds, RecenterMap, …) */}
      {children}

      {/* Optional polygon boundary */}
      {polygonPath && polygonPath.length >= 3 && (
        <Polygon
          positions={polygonPath}
          pathOptions={{
            color: polygonColor,
            weight: polygonWeight,
            opacity: polygonOpacity,
            fillColor: polygonColor,
            fillOpacity: polygonFillOpacity,
          }}
        />
      )}

      {/* Markers */}
      {markers.map((marker) => {
        const eventHandlers: Record<string, unknown> = {};

        if (marker.onClick) {
          eventHandlers.click = marker.onClick;
        }

        if (marker.openPopupOnHover) {
          eventHandlers.mouseover = (event: { target: { openPopup: () => void } }) => {
            event.target.openPopup();
          };
        }

        return (
          <Marker
            key={marker.id}
            position={marker.position}
            {...({ icon: marker.icon } as any)}
            ref={marker.markerRef}
            eventHandlers={Object.keys(eventHandlers).length ? (eventHandlers as any) : undefined}
          >
            {marker.popup && <Popup>{marker.popup}</Popup>}
          </Marker>
        );
      })}
    </MapContainer>
  );
};

export default PropertyMap;
