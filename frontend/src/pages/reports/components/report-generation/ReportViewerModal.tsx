import { useState, useEffect, useRef } from "react";
import { Edit, Save, Download, Loader2, ArrowLeft, ChevronDown, Send } from "lucide-react";
import { useSaveReport, useDownloadReport, useReportSendToClient, useSaveReportWithDraft, useViewReport } from "../../../../modules/report/queries";
import { toast } from "react-toastify";
import {Button, ConfirmDialog, Dialog, DialogContent, DialogTitle} from "@/components/ui";
import {ReportSendToClientDialog} from "@/pages/reports/components";
import type { SendToClientRecipient } from "@/pages/reports/components/report-generation/ReportSendToClientDialog";
import { ReportStatusEnum } from "@/constants/enums";
import { PropertyDetailLoader } from "@/pages/properties/components";
import { REPORT_LOADING_STEPS, REPORT_TIPS } from "@/constants/constants";
import { buildReportPdfFilename, downloadBlobAsFile } from "@/lib/helper";

const buildIframeHtml = (html: string, editable: boolean) => `
<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8" />
<style>
  body {
    margin: 0;
    padding: 20px;
    font-family: sans-serif;
  }
</style>
</head>

<body ${editable ? 'contenteditable="true"' : ""}>
${html}

<script>
${editable
		? `
document.addEventListener("input", () => {
  window.parent.postMessage({
    type: "REPORT_EDIT",
    html: document.body.innerHTML
  }, "*");
});
  `
		: ""}
</script>

</body>
</html>`;

export default function ReportViewerModal({
	open,
	onOpenChange,
	propertyId,
	reportType,
	address,
	city,
	state,
}: {
	open: boolean;
	onOpenChange: (open: boolean | null) => void;
	propertyId?: string;
	reportType: string;
	address?: string;
	city?: string;
	state?: string;
}) {
	const [isEditing, setIsEditing] = useState(false);
	const [reportHtml, setReportHtml] = useState<string>("");
	const [editedHtml, setEditedHtml] = useState<string>("");
	const [showConfirmDialog, setShowConfirmDialog] = useState(false);
	const [showSaveDropdown, setShowSaveDropdown] = useState(false);
	const [showClientModal, setShowClientModal] = useState(false);
	const [saveAction, setSaveAction] = useState(null);

	const { mutate: downloadPdf, isPending: isDownloading } = useDownloadReport();
	const { mutate: reportSendToClient, isPending: isSendingToClient } = useReportSendToClient();
	const { mutate: saveReport, isPending: isSaving } = useSaveReportWithDraft();

	const iframeRef = useRef<HTMLIFrameElement | null>(null);

	useEffect(() => {
		if (open) return;
		setReportHtml("");
		setEditedHtml("");
		setIsEditing(false);
		setShowSaveDropdown(false);
		setShowConfirmDialog(false);
	}, [open]);

	useEffect(() => {
		if (isEditing && iframeRef.current) {
			iframeRef.current.srcdoc = buildIframeHtml(editedHtml, true);
		}
	}, [isEditing]);

	// listen for HTML updates from iframe
	useEffect(() => {
		const handler = (event: any) => {
			if (event.data?.type === "REPORT_EDIT") {
				setEditedHtml(event.data.html);
			}
		};

		window.addEventListener("message", handler);
		return () => window.removeEventListener("message", handler);
	}, []);

	// Close dropdown when clicking outside
	useEffect(() => {
		const handleClickOutside = (e: MouseEvent) => {
			const target = e.target as HTMLElement;
			if (!target.closest('[data-save-dropdown]')) {
				setShowSaveDropdown(false);
			}
		};
		if (showSaveDropdown) {
			document.addEventListener('mousedown', handleClickOutside);
			return () => document.removeEventListener('mousedown', handleClickOutside);
		}
	}, [showSaveDropdown]);

	const {
		data: reportBlob,
		isFetching: isLoadingView,
		error: viewReportError,
	} = useViewReport({ propertyId: Number(propertyId), reportType, open: open });

	useEffect(() => {
		if (!reportBlob) return;
		let cancelled = false;
		reportBlob
			.text()
			.then((htmlString) => {
				if (cancelled) return;
				setReportHtml(String(htmlString));
				setEditedHtml(String(htmlString));
			})
			.catch((e) => {
				console.error("Failed to convert blob to text", e);
			});
		return () => {
			cancelled = true;
		};
	}, [reportBlob]);

	useEffect(() => {
		if (!viewReportError) return;
		console.error("View report error:", viewReportError);
		onOpenChange(false);
	}, [viewReportError, onOpenChange]);

	const handleSaveChanges = async () => {
		await handleSaveReport(ReportStatusEnum.completed, false);
		downloadPdf(
			{
				propertyId: Number(propertyId),
				reportType: reportType!,
			},
			{
				onSuccess: (response) => {
					const filename = buildReportPdfFilename({ propertyId, address, city, state });
					downloadBlobAsFile({ data: response, filename, mimeType: "application/pdf" });

					setReportHtml(editedHtml);
					setIsEditing(false);
					onOpenChange(null)
					setShowConfirmDialog(null);
					toast.success("Saved! The updated PDF has been downloaded.");
				},
				onError: (err: any) => {
					console.error("Save report error:", err);
					// toast.error("Failed to save changes");
					setShowConfirmDialog(null);
				}
			}
		);
	};

	const handleSaveReport = (status: ReportStatusEnum, closeAfterSave: boolean = true) => {
		return new Promise((resolve, reject) => {
		setSaveAction(status === ReportStatusEnum.completed ? "completed" : "draft");

	saveReport(
		{
			// id: Number(propertyId),
			propertyId: Number(propertyId),
			status,
			htmlContent: isEditing ? editedHtml : reportHtml,
		},
		{
			onSuccess: () => {
				if(closeAfterSave){
				toast.success(
					status === ReportStatusEnum.completed
						? "Report saved as completed!"
						: "Report saved as draft!"
				);
				}
				
				if (closeAfterSave) {
					onOpenChange?.(false);
				}

				setSaveAction(null);
				resolve(true);
			},
			onError: (err) => {
				// toast.error("Failed to save report");
				setSaveAction(null);
				reject(err);
			},
		}
	);
});
};
	
const handleSendToClient = async (recipients: SendToClientRecipient[]) => {
  await handleSaveReport(ReportStatusEnum.completed, false);

  reportSendToClient(
    {
      propertyId: Number(propertyId),
      to: recipients.map((r) => ({ name: r.clientName, email: r.clientEmail })),
    },
    {
      onSuccess: () => {
        toast.success("Report sent to client successfully!");
        setShowClientModal(false);
        onOpenChange(false);
      },
    }
  );
};

	// if (isLoadingView) {
	// 	return (
	// 		<div className="min-h-screen bg-ash-50 flex items-center justify-center">
	// 			<div className="text-center">
	// 				<Loader2 className="h-12 w-12 animate-spin text-primary mx-auto mb-4" />
	// 				<p className="text-ash-600">Loading report...</p>
	// 			</div>
	// 		</div>
	// 	);
	// }

	return (
		<>
			<Dialog open={open} onOpenChange={onOpenChange}>
				{/* ------------- FULL-SCREEN MODAL CONTENT ------------- */}
				<DialogContent
					className="w-screen h-screen max-w-none p-0 overflow-hidden bg-ash-50 flex flex-col pt-[30px]"
				>
					{/* Header */}
					<DialogTitle className="flex justify-between items-center px-6">
					<Button
						onClick={() => onOpenChange(null)}
						icon={ArrowLeft}
						variant="ghost"
						className="text-ash-400"
					>
						Back
					</Button>
						<div className="flex gap-2">
							{!isEditing ? (
								<>
									<Button
										onClick={() => setIsEditing(true)}
										icon={Edit}
										variant="outline"
										disabled={isSaving || isDownloading || isLoadingView}
									>
										Edit
									</Button>
									<div className="relative" data-save-dropdown>
									<Button
										onClick={() => setShowSaveDropdown(!showSaveDropdown)}
										icon={Save}
										disabled={isLoadingView}
										className="flex items-center gap-2"
									>
										Save
										<ChevronDown className="h-4 w-4" />
									</Button>
										{showSaveDropdown && (
											<div className="absolute right-0 mt-2 w-56 bg-white border border-ash-150 rounded-lg shadow-lg z-50 overflow-hidden">
												<Button
													onClick={() => handleSaveReport(ReportStatusEnum.completed)}
													variant="ghost"
													icon={Save}
													isLoading={isSaving && saveAction === "completed"}
													className="cursor-pointer w-full px-4 py-3 text-left flex justify-start items-center gap-3 hover:bg-primary hover:text-white transition-colors text-sm text-ash-700"
												>
													Save
												</Button>
												<Button
													onClick={() => handleSaveReport(ReportStatusEnum.draft)}
													variant="ghost"
													isLoading={isSaving && saveAction === "draft"}
													icon={Save}
													className="cursor-pointer w-full px-4 py-3 text-left flex justify-start items-center gap-3 hover:bg-primary hover:text-white transition-colors text-sm text-ash-700 border-t border-ash-130"
												>
													Save as Draft
												</Button>
												<Button
													onClick={() => {
														setShowSaveDropdown(false);
														setShowClientModal(true);
													}}
													variant="ghost"
													icon={Send}
													className="cursor-pointer w-full px-4 py-3 text-left flex justify-start items-center gap-3 hover:bg-primary hover:text-white transition-colors text-sm text-ash-700 border-t border-ash-130"
												>
													Save & Send to Client
												</Button>
											</div>
										)}
									</div>
									<Button
										onClick={() => {
											downloadPdf(
												{
													propertyId: Number(propertyId),
													reportType: reportType!,
												},
												{
													onSuccess: (response) => {
														const filename = buildReportPdfFilename({ propertyId, address, city, state });
														downloadBlobAsFile({ data: response, filename, mimeType: "application/pdf" });
														onOpenChange(null);
														toast.success("PDF downloaded successfully!");
													},
													onError: (err: any) => {
														console.error("Download PDF error:", err);
														toast.error("Failed to download PDF");
													}
												}
											);
										}}
										disabled={isDownloading || isLoadingView}
										isLoading={isDownloading}
										icon={isDownloading ? undefined : Download}
									>
										{isDownloading ? "Downloading..." : "Download PDF"}
									</Button>
								</>
							) : (
								<>
									<Button
										onClick={() => {
											setIsEditing(false);
											setEditedHtml(reportHtml);
										}}
										variant="outline"
									>
										Cancel
									</Button>
									<div className="relative" data-save-dropdown>
										<Button
											onClick={() => setShowSaveDropdown(!showSaveDropdown)}
											icon={Save}
											className="flex items-center gap-2"
										>
											Save
											<ChevronDown className="h-4 w-4" />
										</Button>
										{showSaveDropdown && (
											<div className="absolute right-0 mt-2 w-56 bg-white border border-ash-150 rounded-lg shadow-lg z-50 overflow-hidden">
												<Button
													onClick={() => handleSaveReport(ReportStatusEnum.completed)}
													variant="ghost"
													isLoading={isSaving && saveAction === "completed"}
													icon={Save}
													className="cursor-pointer w-full px-4 py-3 text-left justify-start flex items-center gap-3 hover:bg-primary hover:text-white transition-colors text-sm text-ash-700"
												>
													Save
												</Button>
												<Button
													onClick={() => handleSaveReport(ReportStatusEnum.draft)}
													variant="ghost"
													isLoading={isSaving && saveAction === "draft"}
													icon={Save}
													className="cursor-pointer w-full px-4 py-3 text-left justify-start flex items-center gap-3 hover:bg-primary hover:text-white transition-colors text-sm text-ash-700"
												>
													Save as Draft
												</Button>
												<Button
													onClick={() => {
														setShowSaveDropdown(false);
														setShowConfirmDialog(true);
													}}
													variant="ghost"
													icon={Download}
													className="cursor-pointer w-full px-4 py-3 text-left justify-start flex items-center gap-3 hover:bg-primary hover:text-white transition-colors text-sm text-ash-700 border-t border-ash-130"
												>
													Save & Download
												</Button>
												<Button
													onClick={() => {
														setShowSaveDropdown(false);
														setShowClientModal(true);
													}}
													variant="ghost"
													icon={Send}
													className="cursor-pointer w-full px-4 py-3 text-left justify-start flex items-center gap-3 hover:bg-primary hover:text-white transition-colors text-sm text-ash-700 border-t border-ash-130"
												>
													Save & Send to Client
												</Button>
											</div>
										)}
									</div>
								</>
							)}
						</div>
					</DialogTitle>

					{/* Content */}
				{isLoadingView ? (
					<PropertyDetailLoader mode="report_generation" LOADING_STEPS={REPORT_LOADING_STEPS} TIPS={REPORT_TIPS} isGeneratingReport={isLoadingView} />
				) : isEditing ? (
						<iframe
							ref={iframeRef}
							className="w-full h-[90vh] bg-white rounded-lg shadow-lg border-2 border-primary/40"
							sandbox="allow-same-origin allow-scripts"
						></iframe>
					) : (
						<iframe
							ref={iframeRef}
							srcDoc={buildIframeHtml(reportHtml, false)}
							className="w-full h-[90vh] bg-white rounded-lg shadow-lg"
							sandbox="allow-same-origin allow-scripts"
						></iframe>
					)}
				</DialogContent>
			</Dialog>
			<ConfirmDialog
				open={showConfirmDialog}
				onOpenChange={setShowConfirmDialog}
				isLoading={isDownloading || isSaving}
				title="Save Changes?"
				description="Are you sure you want to save these changes? The updated report will be downloaded as a PDF."
				confirmText="Confirm"
				loadingText="Saving..."
				onConfirm={handleSaveChanges}
			/>

			<ReportSendToClientDialog
				open={showClientModal}
				onOpenChange={setShowClientModal}
				onSend={handleSendToClient}
				isSending={isSendingToClient || isSaving}
				sendBtn="Send Report"
			/>
		</>
	);
}