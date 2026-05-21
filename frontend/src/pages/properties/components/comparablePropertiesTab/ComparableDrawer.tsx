import { useState } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui";
import { ComparablePropertyCard, StreetViewModal } from "@/pages/properties/components";
import { extractReferenceValue, formatDisplayDate } from "@/lib/helper";
import { ComparablePropertyResponse, PropertyDetailsData } from "@/modules/property-detail";

interface ComparableDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  subjectProperty: PropertyDetailsData | null;
  comparisonIds: string[];
  acceptedComparableIds: string[];
  comparableProperties: ComparablePropertyResponse[];
  onSetComparable: (propertyId: string, accepted: boolean) => void;
  onAcceptAll: () => void;
  onRejectAll: () => void;
}

export default function ComparableDrawer({
  isOpen,
  onClose,
  subjectProperty,
  comparisonIds,
  acceptedComparableIds,
  comparableProperties,
  onSetComparable,
  onAcceptAll,
  onRejectAll,
}: ComparableDrawerProps) {
  const [streetView, setStreetView] = useState({ isOpen: false, address: "", coordinates: {lat: 0, lng: 0} });

  const subjectFields = [
    { label: "Property Type", value: String(extractReferenceValue(subjectProperty?.core?.basicInfo?.propertyType) ?? "—").toUpperCase() },
    { label: "GBA (SF)", value: String(extractReferenceValue(subjectProperty?.core?.basicInfo?.buildingArea) ?? "—") },
    { label: "Sale Price", value: String(extractReferenceValue(subjectProperty?.core?.lastTransactionDetails?.price) ?? "N/A") },
    {
      label: "Sale Date",
      value: formatDisplayDate(subjectProperty?.core?.lastTransactionDetails?.date) || "N/A",
    },
    { label: "Price/SF", value: String(extractReferenceValue(subjectProperty?.core?.lastTransactionDetails?.pricePerSF) ?? "N/A") },
    { label: "Zoning", value: String(extractReferenceValue(subjectProperty?.core?.zoningInformation?.zoningDistrict ?? subjectProperty?.core?.basicInfo?.zoning) ?? "—") },
    { label: "Year Built", value: String(extractReferenceValue(subjectProperty?.core?.basicInfo?.yearBuilt) ?? "—") },
  ];

  const getComparableFields = (p: ComparablePropertyResponse) => [
    { label: "Property Type", value: p.type || "—" },
    { label: "GBA (SF)", value: p.buildingArea ?? "—" },
    { label: "Site Size", value: p.siteSize ?? "—" },
    { label: "Sale Price", value: p.salePrice},
    { label: "Sale Date", value: p.saleDate },
    { label: "Price/SF",  value: p.pricePerSF ?? "—" },
    { label: "Zoning", value: p.zoning },
    { label: "Year Built", value: p.yearBuilt },
  ];

  const openStreetView = (address: string, coordinates?: { lat: number; lng: number }) => {
    return setStreetView({ isOpen: true, address: address, coordinates });
  };

  const selectedProperties = comparisonIds.map((id) => comparableProperties.find((p) => String(p.id) === id)).filter(Boolean) as ComparablePropertyResponse[];
  const allAccepted = selectedProperties.length > 0 && selectedProperties.every((property) => acceptedComparableIds.includes(String(property.id)));
  const allRejected = selectedProperties.length > 0 && selectedProperties.every((property) => !acceptedComparableIds.includes(String(property.id)));

  if (!isOpen || !comparisonIds.length) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      <div className="absolute inset-0 bg-black/50 transition-opacity" onClick={onClose} />

      <div className="absolute right-0 top-0 bottom-0 w-full max-w-3xl bg-white shadow-xl overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 px-6 py-4 border-b border-ash-150 bg-white flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-forest-900">Property Comparison</h2>
            <p className="text-xs text-ash-400 mt-1">Select which comparables to include in the report</p>
          </div>
          <Button onClick={onClose} icon={X} variant="ghost" className="p-2" />
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {subjectProperty && (
            <div>
              <h3 className="text-sm font-semibold text-forest-900 mb-3">SUBJECT PROPERTY</h3>
              <ComparablePropertyCard
                address={String(extractReferenceValue(subjectProperty?.core?.location?.address) ?? "—")}
                fields={subjectFields}
                onViewOnMap={() =>
                  openStreetView(
                    String(extractReferenceValue(subjectProperty?.core?.location?.address) ?? "—"),
                    {
                      lat: Number(extractReferenceValue(subjectProperty?.core?.location?.latitude) ?? 0),
                      lng: Number(extractReferenceValue(subjectProperty?.core?.location?.longitude) ?? 0)
                    }
                  )
                }
                cardStyle="bg-blue-50 rounded-lg p-4 border border-blue-200"
              />
            </div>
          )}

          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-forest-900 mb-3">COMPARABLE PROPERTIES</h3>
              <div className="flex items-center gap-2">
                <Button
                  onClick={onAcceptAll}
                  variant={allAccepted ? "primary" : "outline"}
                  size="sm"
                  className="text-xs font-medium"
                >
                  Accept All
                </Button>
                <Button
                  onClick={onRejectAll}
                  variant={allRejected ? "danger" : "outline"}
                  size="sm"
                  className="text-xs font-medium"
                >
                  Discard All
                </Button>
              </div>
            </div>

            <div className="space-y-3">
              {selectedProperties.map((property) => (
                <ComparablePropertyCard
                  key={property.id}
                  address={property.address}
                  fields={getComparableFields(property)}
                  onViewOnMap={() =>
                    openStreetView(
                      property.address,
                      {lat: property.latitude, lng: property.longitude}
                    )
                  }
                  onSetComparable={(isAccepted) => onSetComparable(String(property.id), isAccepted)}
                  showActionButtons
                  accepted={acceptedComparableIds.includes(String(property.id))}
                  cardStyle="bg-ash-50 rounded-lg p-4 border border-ash-150"
                />
              ))}
            </div>
          </div>
        </div>
      </div>

      <StreetViewModal
        isOpen={streetView.isOpen}
        onClose={() => setStreetView({ isOpen: false, address: "", coordinates: {lat: 0, lng: 0} })}
        address={streetView.address}
        initialCoordinates={streetView.coordinates}
        comparableProperties={comparableProperties}
        openMode="street-only"
      />
    </div>
  );
}