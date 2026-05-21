import { Building2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Card,Button } from "@/components/ui";
import { useGetRecentProperty } from "@/modules/dashboard/queries";
import { Loader } from "@/components/common";

const ActivePropertyCard = () => {
  const navigate = useNavigate();
  const { data: recentProperty, isPending: isRecentPropertyPending } = useGetRecentProperty();
  const recentPropertyData = recentProperty?.data;
  const conflictsCount =
  (recentPropertyData?.conflicts?.fields?.length ?? 0) +
  ((recentPropertyData?.conflicts?.chainOfTitle?.length ?? 0) > 1 ? 1 : 0);

  const attributes = [
    {
      label: "Zoning",
      value: recentPropertyData?.core?.zoningInformation?.zoningDistrict?.value || "-",
    },
    {
      label: "City",
      value: recentPropertyData?.core?.location?.city?.value || "-",
    },
    {
      label: "County",
      value: recentPropertyData?.core?.location?.county?.value || "-",
    },
    {
      label: "State",
      value: recentPropertyData?.core?.location?.state?.value || "-",
    },
  ]

  return (
    <Card padding="lg" className="mt-5">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2 text-forest-840">
          <Building2 className="w-4.5 h-4.5" />
          <span className="text-sm font-medium">Active Property</span>
        </div>
        <Button
          variant="primary"
          disabled={isRecentPropertyPending || !recentPropertyData}
          onClick={() => navigate(`/properties/${recentProperty?.propertyId}`, { state: { activeTab: conflictsCount ? "conflicts" : undefined } })}
        >
          Continue
        </Button>
      </div>

      {isRecentPropertyPending ? <Loader fullScreen={false} className="h-[100px] bg-white my-2" /> : (
        <>
      <div className="mb-4">
        <div className="flex gap-2 items-start flex-wrap">
          <h3 className="text-lg leading-tight font-semibold text-forest-900">
            {recentPropertyData?.core?.location?.address?.value}
          </h3>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="px-3 py-0.5 text-xs rounded-full border border-ash-150 bg-ash-50 text-ash-600 font-medium">
              {conflictsCount} Conflicts detected
            </span>
          </div>
        </div>
        <p className="text-sm text-forest-500 mt-2">
          Parcel: {recentPropertyData?.core?.basicInfo?.parcelId?.value}
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {attributes?.map((attr, index) => (
          <div
            key={index}
            className="rounded-xl bg-forest-50 px-3 py-3 text-center"
          >
            <p className="text-xs uppercase tracking-wide text-forest-460">
              {attr.label}
            </p>
            <p className="text-xl font-semibold text-forest-900 leading-tight">
              {attr.value}
            </p>
          </div>
        ))}
      </div>
      </>
      )}
    </Card>
  );
};

export default ActivePropertyCard;