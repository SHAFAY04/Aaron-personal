import { Button } from '@/components/ui'

const GenerateSWOT = ({ swotData, onRequestGenerate, isGenerating }) => {
  return (
    <>
   {!swotData && (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="bg-forest-50 rounded-full w-20 h-20 flex items-center justify-center mb-6">
        <svg className="w-10 h-10 text-forest-420" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
            />
          </svg>
        </div>
        <h3 className="text-lg font-semibold text-forest-830 mb-2">Generate SWOT Analysis</h3>
        <p className="text-sm text-forest-420 mb-6 max-w-md">
          Create a comprehensive SWOT analysis based on the property data
        </p>
        <Button onClick={onRequestGenerate} disabled={isGenerating} className="px-8">
          {isGenerating ? (
            <>
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
              Generating...
            </>
          ) : "Generate SWOT"}
        </Button>
      </div>
    )}
  </>
  )
}

export default GenerateSWOT
