import { useEffect, useMemo, useState } from "react";

interface StreetMapViewerProps {
  lat: number;
  lng: number;
  address?: string;
}

const StreetMapViewer = ({ lat, lng, address }: StreetMapViewerProps) => {
  const [loading, setLoading] = useState(true);
  const [failedToLoad, setFailedToLoad] = useState(false);

  const { streetViewEmbedUrl, googleMapsStreetViewUrl } = useMemo(() => {
    const coordinates = `${lat},${lng}`;

    const streetViewParams = new URLSearchParams({
      q: address || "",
      layer: "c",
      cbll: coordinates,
      cbp: "11,0,0,0,0",
      output: "svembed",
    });

    const googleMapsParams = new URLSearchParams({
      api: "1",
      map_action: "pano",
      viewpoint: coordinates,
    });

    return {
      streetViewEmbedUrl: `https://maps.google.com/maps?${streetViewParams.toString()}`,
      googleMapsStreetViewUrl: `https://www.google.com/maps/@?${googleMapsParams.toString()}`,
    };
  }, [lat, lng]);

  useEffect(() => {
    setLoading(true);
    setFailedToLoad(false);
  }, [lat, lng]);

  const handleLoad = () => {
    setLoading(false);
    setFailedToLoad(false);
  };

  const handleError = () => {
    setLoading(false);
    setFailedToLoad(true);
  };

  return (
    <div className="relative w-full h-full">
      {loading && (
        <div className="absolute inset-0 flex items-center justify-center text-sm text-ash-400 bg-white z-10">
          Loading street view...
        </div>
      )}

      {failedToLoad && !loading && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-sm text-ash-400 bg-white z-10 px-6 text-center">
          <p>Street view is unavailable in the embedded view for this location.</p>
          <a
            href={googleMapsStreetViewUrl}
            target="_blank"
            rel="noreferrer"
            className="text-primary underline"
          >
            Open in Google Maps Street View
          </a>
        </div>
      )}

      <iframe
        title="Street View"
        className="w-full h-full border-0"
        src={streetViewEmbedUrl}
        loading="lazy"
        allowFullScreen
        referrerPolicy="no-referrer-when-downgrade"
        onLoad={handleLoad}
        onError={handleError}
      />
    </div>
  );
};

export default StreetMapViewer;