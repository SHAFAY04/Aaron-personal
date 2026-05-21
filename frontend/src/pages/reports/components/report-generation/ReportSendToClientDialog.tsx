import { ArrowLeft, Check, Loader2, Search, Send, UserPlus, X } from "lucide-react";
import { Button, Dialog, DialogContent, DialogTitle } from "@/components/ui";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { FieldType, FormField, FormFieldComponent, generateSchema, SearchInput } from "@/components/common";
import { useEffect, useRef, useState, useCallback } from "react";
import { useInfiniteClientListing } from "@/modules/clients";
import { ClientSearchResult } from "@/modules/clients/types";

export type SendToClientRecipient = {
  clientId?: number;
  clientName: string;
  clientEmail: string;
};

interface ReportSendToClientDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSend: (recipients: SendToClientRecipient[]) => void;
  isSending: boolean;
  sendBtn?: string;
}

export default function ReportSendToClientDialog({
  open,
  onOpenChange,
  onSend,
  isSending,
  sendBtn = "Save & Send",
}: ReportSendToClientDialogProps) {
  const [view, setView] = useState<"search" | "new">("search");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedClients, setSelectedClients] = useState<ClientSearchResult[]>([]);
  const [newClients, setNewClients] = useState<{ clientName: string; clientEmail: string }[]>([]);
  const [emailError, setEmailError] = useState("");

  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);

  const {
    data: searchResults,
    isPending: isSearching,
    isFetchingNextPage,
    fetchNextPage,
    hasNextPage,
  } = useInfiniteClientListing(searchQuery, searchQuery.trim().length > 0);

  // Flatten all pages into a single list
  const allClients = searchResults?.pages.flatMap((page) => page.data) ?? [];
  const totalCount = searchResults?.pages[0]?.total ?? 0;

  // Intersection observer — fires fetchNextPage when sentinel enters view
  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasNextPage && !isFetchingNextPage) {
          fetchNextPage();
        }
      },
      {
        root: scrollContainerRef.current,
        rootMargin: "80px",   // start fetching a bit before the user hits the bottom
        threshold: 0,
      }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  const fields: FormField[] = [
    {
      name: "clientName",
      label: "Client Name",
      type: FieldType.TEXT,
      disabled: isSending,
      placeholder: "Enter client name",
      required: true,
    },
    {
      name: "clientEmail",
      label: "Client Email",
      type: FieldType.EMAIL,
      disabled: isSending,
      placeholder: "client@example.com",
      required: true,
    },
  ];

  const schema = generateSchema(fields);

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors, isValid },
  } = useForm({
    resolver: zodResolver(schema),
    shouldFocusError: true,
    mode: "onChange",
    defaultValues: { clientName: "", clientEmail: "" },
  });

  useEffect(() => {
    if (open) {
      reset();
      setView("search");
      setSearchQuery("");
      setSelectedClients([]);
      setNewClients([]);
      setEmailError("");
    }
  }, [open]);

  const handleClose = () => onOpenChange(false);

  const toggleClient = (client: ClientSearchResult) => {
    setSelectedClients((prev) => {
      const exists = prev.find((c) => c.id === client.id);
      return exists ? prev.filter((c) => c.id !== client.id) : [...prev, client];
    });
  };

  const removeNewClient = (email: string) => {
    setNewClients((prev) => prev.filter((c) => c.clientEmail !== email));
  };

  const handleAddNewClient = (data: any) => {
    setEmailError("");
    const emailLower = data.clientEmail.toLowerCase().trim();

    if (allClients.some((c) => c.email.toLowerCase() === emailLower)) {
      setEmailError("A client with this email already exists. Please select from search.");
      return;
    }
    if (selectedClients.some((c) => c.email.toLowerCase() === emailLower)) {
      setEmailError("This client is already selected.");
      return;
    }
    if (newClients.some((c) => c.clientEmail.toLowerCase() === emailLower)) {
      setEmailError("This client has already been added.");
      return;
    }

    setNewClients((prev) => [...prev, { clientName: data.clientName, clientEmail: data.clientEmail }]);
    reset();
    setView("search");
  };

  const handleSend = () => {
    const recipients: SendToClientRecipient[] = [
      ...selectedClients.map((c) => ({ clientId: c.id, clientName: c.name, clientEmail: c.email })),
      ...newClients.map((c) => ({ clientName: c.clientName, clientEmail: c.clientEmail })),
    ];
    if (recipients.length === 0) return;
    onSend(recipients);
  };

  const totalSelected = selectedClients.length + newClients.length;

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogTitle className="flex justify-between items-center">
          <div className="py-4">
            <h2 className="text-xl font-semibold text-ash-950">Send Report to Client</h2>
            <p className="text-sm text-ash-400 font-light mt-1">
              {view === "search"
                ? "Search for existing clients or add new ones"
                : "Enter new client details"}
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="text-ash-400 p-0 ml-auto self-start mt-4 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </DialogTitle>

        {view === "search" ? (
          <div className="space-y-4 pt-2">
            {/* Selected chips */}
            {totalSelected > 0 && (
              <div className="flex flex-wrap gap-2">
                {selectedClients.map((c) => (
                  <span
                    key={`existing-${c.id}`}
                    className="inline-flex items-center gap-1 px-2.5 py-1 bg-forest-50 text-forest-700 rounded-full text-xs font-medium border border-forest-200"
                  >
                    {c.name}
                    <button type="button" onClick={() => toggleClient(c)} className="ml-0.5">
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
                {newClients.map((c) => (
                  <span
                    key={`new-${c.clientEmail}`}
                    className="inline-flex items-center gap-1 px-2.5 py-1 bg-amber-50 text-amber-700 rounded-full text-xs font-medium border border-amber-200"
                  >
                    {c.clientName} (new)
                    <button type="button" onClick={() => removeNewClient(c.clientEmail)} className="ml-0.5">
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}

            {/* Search Input */}
            <SearchInput
              value={searchQuery}
              onChange={setSearchQuery}
              placeholder="Search clients by name or email..."
            />

            {/* Results list with infinite scroll */}
            <div
              ref={scrollContainerRef}
              className="max-h-48 overflow-y-auto border border-forest-200 rounded-lg divide-y divide-forest-130"
            >
              {/* Initial loading state */}
              {isSearching && searchQuery.trim() && allClients.length === 0 && (
                <div className="flex items-center justify-center gap-2 py-4">
                  <Loader2 className="w-4 h-4 animate-spin text-forest-500" />
                  <span className="text-sm text-ash-500">Searching...</span>
                </div>
              )}

              {/* Empty state */}
              {!isSearching && searchQuery.trim() && totalCount === 0 && (
                <p className="text-sm text-ash-600 text-center py-4">No clients found</p>
              )}

              {/* Client rows */}
              {allClients.map((client) => {
                const isSelected = selectedClients.some((c) => c.id === client.id);
                return (
                  <button
                    key={client.id}
                    type="button"
                    onClick={() => toggleClient(client)}
                    className={`w-full text-left px-3 py-2.5 transition-colors flex items-center justify-between ${
                      isSelected ? "bg-forest-50" : "hover:bg-forest-50/50"
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-8 h-8 rounded-full bg-forest-90 text-forest-700 flex items-center justify-center font-semibold text-xs shrink-0">
                        {client.name.split(" ").map((n) => n[0]).join("")}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-forest-900 truncate">{client.name}</p>
                        <p className="text-xs text-forest-500 truncate">{client.email}</p>
                      </div>
                    </div>
                    {isSelected && <Check className="w-4 h-4 text-forest-600 shrink-0" />}
                  </button>
                );
              })}

              {/* Sentinel + fetch-next spinner */}
              <div ref={sentinelRef}>
                {isFetchingNextPage && (
                  <div className="flex items-center justify-center gap-2 py-2">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-forest-400" />
                    <span className="text-xs text-ash-400">Loading more…</span>
                  </div>
                )}
              </div>

              {/* Idle empty prompt */}
              {!searchQuery.trim() && (
                <p className="text-sm text-ash-400 text-center py-4">Type to search clients</p>
              )}
            </div>

            {/* Result count hint */}
            {searchQuery.trim() && totalCount > 0 && (
              <p className="text-xs text-ash-400 text-right -mt-2">
                {allClients.length} of {totalCount} clients
              </p>
            )}

            {/* Actions */}
            <div className="flex gap-3 pt-2 border-t border-forest-130">
              <Button
                type="button"
                onClick={() => setView("new")}
                icon={UserPlus}
                variant="outline"
                className="flex-1"
              >
                New Client
              </Button>
              <Button
                type="button"
                onClick={handleSend}
                disabled={totalSelected === 0 || isSending}
                isLoading={isSending}
                icon={isSending ? undefined : Send}
                className="flex-1"
              >
                {isSending ? "Sending..." : `${sendBtn}${totalSelected > 1 ? ` (${totalSelected})` : ""}`}
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit(handleAddNewClient)} className="space-y-4 pt-2">
            <button
              type="button"
              onClick={() => { setView("search"); setEmailError(""); reset(); }}
              className="flex items-center gap-1 text-sm text-forest-500 hover:text-forest-700 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to search
            </button>

            {fields.map((field) => (
              <FormFieldComponent key={field.name} field={field} control={control} errors={errors} />
            ))}

            {emailError && <p className="text-sm text-danger-500">{emailError}</p>}

            <div className="flex gap-3 pt-2">
              <Button
                type="button"
                onClick={() => { setView("search"); setEmailError(""); reset(); }}
                variant="outline"
                className="flex-1"
              >
                Cancel
              </Button>
              <Button type="submit" disabled={!isValid} icon={UserPlus} className="flex-1">
                Add Client
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}