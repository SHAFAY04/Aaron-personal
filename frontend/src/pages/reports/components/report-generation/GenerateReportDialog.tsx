import { useState, useCallback } from "react";
import { FileText, MapPin, Loader2, Search } from "lucide-react";
import {Button, Dialog, DialogContent, DialogHeader, DialogTitle} from "@/components/ui";
import { FormLabel, FormInput, FormError } from "@/components/common";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useAutoCompleteAddress, useGetPropertyDetail, useSearchProperty } from "../../../../modules/report/queries";
import { useDebounceCallback } from "../../../../hooks/useDebounceCallback";
import { COUNTIES, SearchType } from "../../../../constants/constants";
import ReportTypeSelector from "./ReportTypeSelector";
import SearchSuggestionList from "./SearchSuggestionList";

export const reportSchema = z
	.object({
		county: z.string().optional(),
		parcelNumber: z.string().optional(),
		property: z.object({
			address: z.string().optional(),
			id: z.string().optional(),
		}),
		reportType: z.enum(["Pulse", "Insight", "Signal"]).default("Insight"),
	})
	.refine(
		(data) => (data.property.address && data.property.address.trim().length > 0) || (data.parcelNumber && data.parcelNumber.trim().length > 0),
		{ message: "Please enter either an address or parcel number", path: ["property.address"] }
	);

type ReportFormData = z.infer<typeof reportSchema>;

interface GenerateReportDialogProps {
	open: boolean;
	title?: string;
	description?: string;
	propertyForm?: boolean;
	onOpenChange: (open: boolean) => void;
	onGenerateReport: (data: {
		address?: string;
		parcelNumber?: string;
		reportType: string;
		propertyId?: number;
		realestatePropertyId?: number;
		fullData?: object;
	}) => void;
}

export default function GenerateReportDialog({
	open,
	onOpenChange,
	onGenerateReport,
	title = "Generate Property Report",
	description = "Search for a property by parcel number or address to generate a comprehensive analysis report",
	propertyForm = false,
}: GenerateReportDialogProps) {

	const { mutate: autoCompleteAddress, isPending: isSearching } = useAutoCompleteAddress();
	const { mutate: getPropertyDetails, isPending: isFetchingDetails } = useGetPropertyDetail();
	const { mutate: searchPropertyDetails, isPending: isSearchingProperty } = useSearchProperty();

	const [addressSuggestions, setAddressSuggestions] = useState<any[]>([]);
	const [apnSuggestions, setApnSuggestions] = useState<any[]>([]);
	const [searchType, setSearchType] = useState<"parcel" | "address">("address");
	const [isCountyOpen, setIsCountyOpen] = useState(false);

	const form = useForm<ReportFormData>({
		resolver: zodResolver(reportSchema),
		defaultValues: {
			county: "",
			parcelNumber: "",
			property: { address: "", id: undefined },
			reportType: "Insight",
		},
	});

	const selectedCounty = form.watch("county");
	const selectedPropertyId = form.watch("property.id");
	const hasSelectedProperty = Boolean(selectedPropertyId && String(selectedPropertyId).trim().length > 0);

	const debouncedSearchParcelNumber = useDebounceCallback(
		async (apn: string) => {
			if (!apn || apn.trim().length < 3) {
				setApnSuggestions([]);
				return;
			}

			searchPropertyDetails({ apn, county: form.getValues("county") },
				{
					onSuccess: (res) => {
						const suggestions = res?.data || [];
						setApnSuggestions(suggestions);
					},
					onError: () => setApnSuggestions([]),
				}
			);
		},
		300
	);

	const debouncedSearchAddress = useDebounceCallback(
		async (address: string) => {
			if (address.length < 3) {
				setAddressSuggestions([]);
				return;
			}

			autoCompleteAddress(
				{ search: address, search_types: [SearchType.A] },
				{
					onSuccess: (res) => {
						const suggestions = res?.data || [];
						setAddressSuggestions(suggestions);
					},
					onError: () => setAddressSuggestions([]),
				}
			);
		},
		300
	);

	const handleSubmit = useCallback(
		async (e?: React.FormEvent) => {
			e?.preventDefault();
			if (!(await form.trigger())) return;

			const data = form.getValues();
			
			onGenerateReport({
				address: data.property.address,
				parcelNumber: data.parcelNumber,
				reportType: data.reportType,

				propertyId: Number(data.property.id),
				realestatePropertyId: Number(data.property.id),
				fullData: data,
			});

			onOpenChange(false);
			form.reset();
			setAddressSuggestions([]);
			// getPropertyDetails(
			// 	{ realestatePropertyId: Number(data.property.id) },
			// 	{
			// 		onSuccess: (result) => {
			// 			form.setValue("property.id", String(result.data.id));
			// 			form.setValue("property.address", result.data.propertyInfo.address.label);

			// 			onGenerateReport({
			// 				address: result.data.propertyInfo.address.address,
			// 				parcelNumber: data.parcelNumber,
			// 				reportType: data.reportType,

			// 				propertyId: result.data.id,
			// 				realestatePropertyId: Number(data.property.id),
			// 				fullData: result.data,
			// 			});

			// 			onOpenChange(false);
			// 			form.reset();
			// 			setAddressSuggestions([]);
			// 		},
			// 		// onError: () => toast.error("Failed to fetch property details"),
			// 	}
			// );
		},
		[form, onGenerateReport, onOpenChange]
	);

	const handleAddressChange = useCallback(
		(e: React.ChangeEvent<HTMLInputElement>) => {
			const value = e.target.value;
			form.setValue("property.address", value, { shouldValidate: true });
			form.setValue("property.id", undefined);
			debouncedSearchAddress(value);
		},
		[form, debouncedSearchAddress]
	);

	const handleSelectSuggestion = useCallback(
		(item: any) => {
			form.setValue("property.address", item.address, { shouldValidate: true });
			form.setValue("property.id", item.id);
			setAddressSuggestions([]);
		},
		[form]
	);

	const handleSelectParcel = useCallback(
		(item: any) => {
			form.setValue("parcelNumber", item.apn, { shouldValidate: true });
			form.setValue("property.id", item.id);
			setApnSuggestions([]);
		},
		[form]
	);

	const handleDialogClose = useCallback(
		(openState: boolean) => {
			if (!openState) {
				form.reset();
				setAddressSuggestions([]);
				setApnSuggestions([]);
			}
			onOpenChange(openState);
		},
		[form, onOpenChange]
	);

	return (
		<Dialog open={open} onOpenChange={handleDialogClose}>
			<DialogContent className="sm:max-w-2xl w-full mx-4">
				<DialogHeader className="px-6 pt-6 pb-5 border-b border-ash-130">
					<div className="flex items-start gap-4">
						<div className="w-12 h-12 bg-gradient-to-br from-primary/20 to-primary/10 rounded-2xl flex items-center justify-center flex-shrink-0">
							<FileText className="h-6 w-6 text-primary" />
						</div>
						<div className="flex-1">
							<DialogTitle className="text-2xl font-bold text-dark mb-1">
								{title}
							</DialogTitle>
							<p className="text-sm text-muted leading-relaxed">
								{description}
							</p>
						</div>
					</div>
				</DialogHeader>
				<div className="px-6 pb-6">
					<div className="space-y-5">
						{/* Search Type Selector */}
						<div className="bg-gradient-to-r from-ash-50 to-ash-150/50 p-1.5 rounded-xl inline-flex w-full gap-1">
							<Button
								type="button"
								onClick={() => {
									setSearchType("address");
									form.setValue("parcelNumber", "");
									form.setValue("property.id", undefined);
									setApnSuggestions([]);
								}}
								variant={searchType === "address" ? "primary" : "ghost"}
								className={`flex-1 text-sm font-semibold ${searchType === "address" ? "shadow-md shadow-primary/20" : ""}`}
							>
								<svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
									<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
									<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
								</svg>
								Property Address
							</Button>
							<Button
								type="button"
								onClick={() => {
									setSearchType("parcel");
									form.setValue("property.address", "");
									form.setValue("property.id", undefined);
									setAddressSuggestions([]);
								}}
								variant="ghost"
								className={`flex-1 text-sm font-semibold ${searchType === "parcel" ? "bg-accent hover:bg-accent/80 text-white shadow-md shadow-accent/20" : ""}`}
							>
								<svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
									<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
								</svg>
								Parcel Number (APN)
							</Button>
						</div>

						<div className="space-y-4">
							{searchType === "parcel" ? (
								<>
								<div className="relative">
									<FormLabel className="text-dark">County</FormLabel>
									<Button
											type="button"
											onClick={() => setIsCountyOpen((prev) => !prev)}
											variant="outline"
											className="w-full px-4 py-3 rounded-xl text-left flex items-center justify-between"
										>
											<span className={form.watch("county") ? "text-ash-950" : "text-ash-400"}>
												{COUNTIES.find(c => c.value === form.watch("county"))?.label || "Select county"}
											</span>
											<svg
												className={`w-4 h-4 text-ash-400 transition-transform ${isCountyOpen ? "rotate-180" : ""
													}`}
												fill="none"
												stroke="currentColor"
												viewBox="0 0 24 24"
											>
												<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
											</svg>
										</Button>
										{/* County Selector */}
										{isCountyOpen && (
											<div className="w-full mt-2 bg-white border border-ash-150 rounded-xl shadow-lg overflow-hidden">
												<div className="max-h-48 overflow-y-auto overscroll-contain">
													{COUNTIES.map((county) => (
														<Button
															key={county.value}
															type="button"
															onClick={() => {
																form.setValue("county", county.value, { shouldValidate: true });
																form.setValue("parcelNumber", "");
																form.setValue("property.id", undefined);
																setApnSuggestions([]);
																setIsCountyOpen(false);
															}}
															variant="ghost"
															icon={MapPin}
															className="w-full justify-start text-left px-4 py-3 hover:bg-ash-50"
														>
															<span className="text-sm font-medium text-dark">
																{county.label}
															</span>
														</Button>
													))}
												</div>
											</div>
										)}
									<FormError message={form.formState.errors.property?.address?.message} />
								</div>
								{selectedCounty && (
									<div className="relative">
										<FormLabel className="text-dark">Parcel Number (APN)</FormLabel>
										<FormInput
											type="text"
											{...form.register("parcelNumber", {
												onChange: (e) => {
													const value = e.target.value;
													form.setValue("parcelNumber", value, { shouldValidate: true });
													form.setValue("property.id", undefined);
													debouncedSearchParcelNumber(value);
												},
											})}
											placeholder="Enter parcel number..."
											className="border-ash-150 text-ash-700 px-4 py-3 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
										/>
											{isSearchingProperty && (
												<p className="text-sm text-ash-400 mt-2 flex items-center gap-2">
													<Loader2 className="h-4 w-4 animate-spin" />
													Searching parcels...
												</p>
											)}

											{apnSuggestions.length > 0 && (
												<SearchSuggestionList
													items={apnSuggestions}
													onSelect={handleSelectParcel}
													getKey={(item) => item.id}
													getPrimaryText={(item) => item.apn}
													getSecondaryText={(item) => item.address.address}
												/>
											)}
										</div>
									)}
								</>
							) : (
							<div className="relative">
								<FormLabel className="text-dark">Property Address</FormLabel>
								<FormInput
									type="text"
									{...form.register("property.address", {
										onChange: handleAddressChange,
									})}
									placeholder="Enter property address..."
									error={!!form.formState.errors.property?.address}
									className="border-ash-150 px-4 py-3 text-ash-700 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
								/>

								<FormError message={form.formState.errors.property?.address?.message} />

									{isSearching && (
										<p className="text-sm text-ash-400 mt-2 flex items-center gap-2">
											<Loader2 className="h-4 w-4 animate-spin" />
											Searching addresses...
										</p>
									)}

									{addressSuggestions.length > 0 && (
										<SearchSuggestionList
											items={addressSuggestions}
											onSelect={handleSelectSuggestion}
											getKey={(item) => item.id}
											getPrimaryText={(item) => item.address}
										/>
									)}
								</div>
							)}
						</div>

						{propertyForm ? <></> : <ReportTypeSelector value={form.watch("reportType")} />}

						<div className="flex justify-end gap-3 pt-5 mt-4 border-t border-ash-130">
							<Button
								type="button"
								disabled={isFetchingDetails}
								onClick={() => handleDialogClose(false)}
								variant="outline"
								className="px-6 py-2.5"
							>
								Cancel
							</Button>
							<Button
								type="button"
								onClick={() => handleSubmit()}
								disabled={isFetchingDetails || !hasSelectedProperty}
								isLoading={isFetchingDetails}
								icon={isFetchingDetails ? undefined : (propertyForm ? Search : FileText)}
								className="px-8 py-2.5"
							>
								{isFetchingDetails ? (propertyForm ? "Searching..." : "Generating...") : (propertyForm ? "Search" : "Generate Report")}
							</Button>
						</div>
					</div>
				</div>
			</DialogContent>
		</Dialog>
	);
}