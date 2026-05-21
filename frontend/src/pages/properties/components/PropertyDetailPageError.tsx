import { Button } from '@/components/ui'
import React from 'react'

const PropertyDetailPageError = ({ refetchPropertyDetails }: { refetchPropertyDetails: () => void }) => {
  return (
    <div className="flex items-center justify-center h-[70vh]">
      <div className="text-center justify-center flex items-center flex-col">
        <h3 className="text-lg font-semibold text-danger-600 mb-2">
          Failed to load property
        </h3>
        <p className="text-gray-500 mb-4">
          Something went wrong while fetching property details.
        </p>
        <Button className="text-center" onClick={() => refetchPropertyDetails()}>
          Retry
        </Button>
      </div>
    </div>
  )
}

export default PropertyDetailPageError