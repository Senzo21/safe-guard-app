import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, Check, Clock3, LocateFixed, MapPin, Plus, X } from "lucide-react";
import { firestoreApi, CRIME_CATEGORIES, CRIME_SEVERITIES, SOUTH_AFRICAN_PROVINCES } from "@/api/firestore";
import { useAuth } from "@/lib/AuthContext";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

const EMPTY_REPORT = { category: "", description: "", province: "", city: "", suburbOrArea: "", latitude: "", longitude: "", severity: "Medium" };
const statusClass = { Pending: "border-amber-500/30 bg-amber-500/10 text-amber-600", Verified: "border-emerald-500/30 bg-emerald-500/10 text-emerald-600", Rejected: "border-destructive/30 bg-destructive/10 text-destructive" };
const dateLabel = (value) => {
  const date = value?.toDate ? value.toDate() : value ? new Date(value) : null;
  return date && !Number.isNaN(date.getTime()) ? date.toLocaleString() : "Timestamp unavailable";
};

export default function CrimeReportManager() {
  const { user } = useAuth();
  const isAdmin = user?.isAdmin === true;
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [report, setReport] = useState(EMPTY_REPORT);
  const [locationError, setLocationError] = useState("");
  const [gpsAccuracy, setGpsAccuracy] = useState(null);
  const [submitMessage, setSubmitMessage] = useState("");

  const { data: reports = [], isLoading, isError } = useQuery({
    queryKey: ["crime-reports"],
    queryFn: () => firestoreApi.crimeReports.list(500),
    refetchInterval: 30000,
    staleTime: 15000,
  });

  const submitMutation = useMutation({
    mutationFn: firestoreApi.crimeReports.create,
    onSuccess: async (result) => {
      if (result.duplicate) {
        setSubmitMessage("A matching report from your account was already submitted today.");
        return;
      }
      setSubmitMessage("Crime report submitted. It is pending administrator review.");
      setReport(EMPTY_REPORT);
      setGpsAccuracy(null);
      setDialogOpen(false);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["crime-reports"] }),
        queryClient.invalidateQueries({ queryKey: ["threat-map-data"] }),
      ]);
    },
  });

  const reviewMutation = useMutation({
    mutationFn: ({ id, status }) => firestoreApi.crimeReports.review(id, status),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["crime-reports"] }),
    onError: () => queryClient.invalidateQueries({ queryKey: ["crime-reports"] }),
  });
  const publishMutation = useMutation({
    mutationFn: firestoreApi.crimeReports.publishMap,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["crime-reports"] }),
  });

  const captureLocation = () => {
    setLocationError("");
    if (!navigator.geolocation) {
      setLocationError("This browser does not support location capture. Enter the coordinates manually.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setReport((current) => ({ ...current, latitude: String(coords.latitude), longitude: String(coords.longitude) }));
        setGpsAccuracy(Math.round(coords.accuracy));
      },
      (error) => setLocationError(error.code === error.PERMISSION_DENIED ? "Location permission was denied. Enter the coordinates manually." : "Could not get your location. Try again or enter the coordinates manually."),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 },
    );
  };

  const change = (field) => (event) => setReport((current) => ({ ...current, [field]: event.target.value }));
  const closeDialog = (open) => {
    setDialogOpen(open);
    if (!open) {
      setLocationError("");
      setSubmitMessage("");
      submitMutation.reset();
    }
  };

  return <section className="space-y-4 rounded-xl border border-border bg-card p-4 sm:p-5">
    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
      <div>
        <h2 className="text-lg font-semibold">Crime incident reports</h2>
        <p className="mt-1 text-sm text-muted-foreground">For physical crimes you want reviewed and mapped. City and area are required; coordinates are optional.</p>
      </div>
      <Button onClick={() => { setSubmitMessage(""); submitMutation.reset(); setDialogOpen(true); }}>
        <Plus className="mr-2 h-4 w-4" /> Report Crime Incident
      </Button>
    </div>

    {submitMessage && <p role="status" className="rounded-md border border-primary/20 bg-primary/5 p-3 text-sm">{submitMessage}</p>}
    {isError && <p role="alert" className="rounded-md border border-destructive/30 p-3 text-sm text-destructive">Could not load crime reports. Check your sign-in and Firestore access.</p>}
    {reviewMutation.isError && <p role="alert" className="text-sm text-destructive">{reviewMutation.error?.message || "Could not update report review status."}</p>}
    {publishMutation.isError && <p role="alert" className="text-sm text-destructive">{publishMutation.error?.message || "Could not publish the verified map marker."}</p>}

    {isLoading ? <p className="py-6 text-center text-sm text-muted-foreground">Loading crime reports…</p> : reports.length === 0 ? <div className="rounded-lg border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">No crime reports have been submitted.</div> : <div className="space-y-3">
      {reports.map((item) => <article key={item.id} className="rounded-lg border border-border p-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0 text-primary" />
            <h3 className="font-semibold capitalize">{item.category}</h3>
            <Badge variant="outline" className="text-xs">{item.severity}</Badge>
          </div>
          <Badge variant="outline" className={cn("text-xs", statusClass[item.verificationStatus])}>{item.verificationStatus}</Badge>
        </div>
        <p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">{item.description}</p>
        <div className="mt-3 grid gap-x-4 gap-y-2 text-xs text-muted-foreground sm:grid-cols-2">
          <span className="flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5" />{item.suburbOrArea}, {item.city}, {item.province}</span>
          <span>Coordinates: {Number.isFinite(item.latitude) && Number.isFinite(item.longitude) ? `${Number(item.latitude).toFixed(5)}, ${Number(item.longitude).toFixed(5)}` : "Not provided"}</span>
          <span className="flex items-center gap-1.5"><Clock3 className="h-3.5 w-3.5" />{dateLabel(item.createdAt)}</span>
          <span>Source: {item.reportSource}</span>
        </div>
        {isAdmin && item.verificationStatus === "Pending" && <div className="mt-4 flex flex-wrap gap-2">
          <Button size="sm" disabled={reviewMutation.isPending} onClick={() => reviewMutation.mutate({ id: item.id, status: "Verified" })}><Check className="mr-1 h-4 w-4" /> Verify</Button>
          <Button size="sm" variant="destructive" disabled={reviewMutation.isPending} onClick={() => reviewMutation.mutate({ id: item.id, status: "Rejected" })}><X className="mr-1 h-4 w-4" /> Reject</Button>
        </div>}
        {isAdmin && item.verificationStatus === "Verified" && Number.isFinite(item.latitude) && Number.isFinite(item.longitude) && <Button className="mt-4" size="sm" variant="outline" disabled={publishMutation.isPending} onClick={() => publishMutation.mutate(item.id)}><MapPin className="mr-1 h-4 w-4" /> Publish map marker</Button>}
        {isAdmin && item.verificationStatus === "Verified" && (!Number.isFinite(item.latitude) || !Number.isFinite(item.longitude)) && <p className="mt-3 text-xs text-muted-foreground">Verified successfully. No map marker was published because coordinates were not provided.</p>}
      </article>)}
      {reports.length === 500 && <p className="text-xs text-muted-foreground">Showing the latest 500 reports.</p>}
    </div>}

    <Dialog open={dialogOpen} onOpenChange={closeDialog}>
      <DialogContent className="max-h-[calc(100svh-2rem)] overflow-y-auto border-border bg-card sm:max-w-2xl">
        <DialogHeader><DialogTitle>Submit a crime report</DialogTitle></DialogHeader>
        <p className="text-sm text-muted-foreground">Submit a physical crime incident you witnessed or can reliably describe. Your report will be marked Pending until reviewed.</p>
        {submitMessage && <p role="status" className="rounded-md border border-primary/20 bg-primary/5 p-3 text-sm">{submitMessage}</p>}
        <form className="space-y-4" onSubmit={(event) => { event.preventDefault(); setSubmitMessage(""); submitMutation.mutate(report); }}>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1.5 text-sm font-medium">Crime category
              <select required value={report.category} onChange={change("category")} className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm">
                <option value="">Select category</option>{CRIME_CATEGORIES.map((value) => <option key={value} value={value}>{value.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase())}</option>)}
              </select>
            </label>
            <label className="space-y-1.5 text-sm font-medium">Severity
              <select required value={report.severity} onChange={change("severity")} className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm">
                {CRIME_SEVERITIES.map((value) => <option key={value}>{value}</option>)}
              </select>
            </label>
          </div>
          <label className="block space-y-1.5 text-sm font-medium">Description
            <Textarea required minLength={10} maxLength={5000} value={report.description} onChange={change("description")} placeholder="Describe what happened. Do not include passwords or other private credentials." className="min-h-24 bg-background" />
          </label>
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="space-y-1.5 text-sm font-medium">Province
              <select required value={report.province} onChange={change("province")} className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"><option value="">Select province</option>{SOUTH_AFRICAN_PROVINCES.map((value) => <option key={value}>{value}</option>)}</select>
            </label>
            <label className="space-y-1.5 text-sm font-medium">City or town<Input required maxLength={120} value={report.city} onChange={change("city")} placeholder="e.g. Cape Town" className="bg-background" /></label>
            <label className="space-y-1.5 text-sm font-medium">Suburb or area<Input required maxLength={120} value={report.suburbOrArea} onChange={change("suburbOrArea")} placeholder="e.g. Observatory" className="bg-background" /></label>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div><p className="text-sm font-medium">Incident coordinates <span className="font-normal text-muted-foreground">(optional)</span></p><p className="text-xs text-muted-foreground">Leave blank if you do not know them. The city and area above are enough to submit.</p></div>
            <Button type="button" variant="outline" size="sm" onClick={captureLocation}><LocateFixed className="mr-2 h-4 w-4" /> Use current location</Button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1.5 text-sm font-medium">Latitude<Input type="number" inputMode="decimal" step="any" min="-35.3" max="-22" value={report.latitude} onChange={change("latitude")} placeholder="Optional" className="bg-background" /></label>
            <label className="space-y-1.5 text-sm font-medium">Longitude<Input type="number" inputMode="decimal" step="any" min="16" max="33.5" value={report.longitude} onChange={change("longitude")} placeholder="Optional" className="bg-background" /></label>
          </div>
          {gpsAccuracy != null && <p className="text-xs text-muted-foreground">Device location accuracy: approximately {gpsAccuracy} m. Confirm the point is where the incident occurred.</p>}
          {locationError && <p role="alert" className="text-sm text-destructive">{locationError}</p>}
          {submitMutation.isError && <p role="alert" className="text-sm text-destructive">{submitMutation.error?.message || "The report could not be saved."}</p>}
          <div className="flex justify-end gap-2 border-t border-border pt-4">
            <Button type="button" variant="outline" onClick={() => closeDialog(false)}>Cancel</Button>
            <Button type="submit" disabled={submitMutation.isPending}>{submitMutation.isPending ? "Submitting…" : "Submit report"}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  </section>;
}
