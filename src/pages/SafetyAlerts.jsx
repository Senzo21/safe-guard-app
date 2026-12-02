import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { firestoreApi } from "@/api/firestore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { motion, AnimatePresence } from "framer-motion";
import {
  AlertTriangle, Plus, ThumbsUp, MapPin, Clock,
  ShieldCheck, Loader2, Bell, Filter
} from "lucide-react";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import CrimeReportManager from "@/components/crime/CrimeReportManager";
import useCrimeReports from "@/hooks/useCrimeReports";

const urgencyConfig = {
  info: { color: "bg-primary/10 text-primary border-primary/30", label: "Info" },
  warning: { color: "bg-warning/10 text-warning border-warning/30", label: "Warning" },
  urgent: { color: "bg-destructive/10 text-destructive border-destructive/30", label: "Urgent" },
  emergency: { color: "bg-destructive/20 text-destructive border-destructive/50", label: "Emergency" },
};

export default function SafetyAlerts() {
  const { reports: crimeReports, isLoading: isLoadingCrimeReports } = useCrimeReports();
  const [showDialog, setShowDialog] = useState(false);
  const [filter, setFilter] = useState("all");
  const [newAlert, setNewAlert] = useState({ title: "", description: "", category: "general", urgency: "warning", location: "" });
  const queryClient = useQueryClient();

  const { data: alerts = [], isLoading } = useQuery({
    queryKey: ["safety-alerts"],
    queryFn: () => firestoreApi.safetyAlerts.list(50),
    refetchInterval: 1000 * 60 * 5,
    staleTime: 1000 * 60,
  });

  const createMutation = useMutation({
    mutationFn: (data) => {
      return firestoreApi.safetyAlerts.create({ ...data, verified: false, upvotes: 0 });
    },
    onSuccess: (createdAlert) => {
      queryClient.invalidateQueries({ queryKey: ["safety-alerts"] });
      setShowDialog(false);
      setNewAlert({ title: "", description: "", category: "general", urgency: "warning", location: "" });
    },
  });

  const upvoteMutation = useMutation({
    mutationFn: ({ id }) => firestoreApi.safetyAlerts.upvote(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["safety-alerts"] }),
  });

  const filteredAlerts = filter === "all" ? alerts : alerts.filter(a => a.urgency === filter);

  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}
        className="flex flex-col md:flex-row md:items-center justify-between gap-4"
      >
        <div>
          <h1 className="text-2xl md:text-3xl font-bold font-heading">
            Safety <span className="text-primary">Alerts</span>
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Share urgent warnings and emerging safety threats with the community.
          </p>
        </div>
        <Dialog open={showDialog} onOpenChange={setShowDialog}>
          <DialogTrigger asChild>
            <Button className="bg-primary hover:bg-primary/90">
              <Plus className="w-4 h-4 mr-2" /> Report Safety Alert
            </Button>
          </DialogTrigger>
          <DialogContent className="max-h-[calc(100svh-2rem)] overflow-y-auto border-border bg-card sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>Report Safety Alert</DialogTitle>
            </DialogHeader>
            <p className="text-sm text-muted-foreground">Use this for a current warning or threat, such as a scam, road hazard, or suspicious activity. For a physical crime that should be reviewed and plotted on the map, use Report Crime Incident below.</p>
            <div className="space-y-4 mt-2">
              <Input
                required
                maxLength={160}
                placeholder="Alert title"
                value={newAlert.title}
                onChange={(e) => setNewAlert({ ...newAlert, title: e.target.value })}
                className="bg-background"
              />
              <Textarea
                required
                maxLength={3000}
                placeholder="Describe the incident or threat..."
                value={newAlert.description}
                onChange={(e) => setNewAlert({ ...newAlert, description: e.target.value })}
                className="bg-background min-h-[100px]"
              />
              <div className="grid gap-3 sm:grid-cols-2">
                <Select value={newAlert.category} onValueChange={(v) => setNewAlert({ ...newAlert, category: v })}>
                  <SelectTrigger className="bg-background"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="scam">Scam</SelectItem>
                    <SelectItem value="hijacking">Hijacking</SelectItem>
                    <SelectItem value="human_trafficking">Human Trafficking</SelectItem>
                    <SelectItem value="cyber_attack">Cyber Attack</SelectItem>
                    <SelectItem value="phishing">Phishing</SelectItem>
                    <SelectItem value="robbery">Robbery</SelectItem>
                    <SelectItem value="general">General</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={newAlert.urgency} onValueChange={(v) => setNewAlert({ ...newAlert, urgency: v })}>
                  <SelectTrigger className="bg-background"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="info">Info</SelectItem>
                    <SelectItem value="warning">Warning</SelectItem>
                    <SelectItem value="urgent">Urgent</SelectItem>
                    <SelectItem value="emergency">Emergency</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Input
                maxLength={160}
                placeholder="Location (optional)"
                value={newAlert.location}
                onChange={(e) => setNewAlert({ ...newAlert, location: e.target.value })}
                className="bg-background"
              />
              <Button
                onClick={() => createMutation.mutate(newAlert)}
                disabled={!newAlert.title.trim() || !newAlert.description.trim() || createMutation.isPending}
                className="w-full bg-primary hover:bg-primary/90"
              >
                {createMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                Submit Alert
              </Button>
              {createMutation.isError && <p role="alert" className="text-sm text-destructive">The alert could not be saved. {createMutation.error?.message || "Check your connection and Firestore access, then try again."}</p>}
            </div>
          </DialogContent>
        </Dialog>
      </motion.div>

      <section className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
        <div><h2 className="font-semibold">Community crime reports</h2><p className="mt-1 text-sm text-muted-foreground">{isLoadingCrimeReports ? "Updating live incident data…" : `${crimeReports.filter((report) => report.verificationStatus === "Verified").length} verified incidents are shared with Crime Trends and the Threat Map.`}</p></div>
        <div className="flex gap-2"><Button asChild variant="outline" size="sm"><Link to="/crime-trends">View trends</Link></Button><Button asChild variant="outline" size="sm"><Link to="/threat-map">Open threat map</Link></Button></div>
      </section>
      <CrimeReportManager />
      {createMutation.isError && <p role="alert" className="rounded-lg border border-destructive/30 p-3 text-sm text-destructive">The alert could not be saved. {createMutation.error?.message || "Check your connection and Firestore access, then try again."}</p>}

      {/* Filters */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <Filter className="w-4 h-4 text-muted-foreground flex-shrink-0" />
        {["all", "emergency", "urgent", "warning", "info"].map((f) => (
          <Button
            key={f}
            variant={filter === f ? "default" : "outline"}
            size="sm"
            onClick={() => setFilter(f)}
            className={cn("text-xs capitalize whitespace-nowrap", filter === f && "bg-primary")}
          >
            {f}
          </Button>
        ))}
      </div>

      {/* Alerts Feed */}
      <div className="space-y-3">
        <AnimatePresence mode="popLayout">
          {isLoading ? (
            Array(3).fill(0).map((_, i) => (
              <div key={i} className="rounded-xl border border-border bg-card p-5 animate-pulse">
                <div className="h-4 bg-muted rounded w-2/3 mb-3" />
                <div className="h-3 bg-muted rounded w-full mb-2" />
                <div className="h-3 bg-muted rounded w-1/2" />
              </div>
            ))
          ) : filteredAlerts.length === 0 ? (
            <div className="text-center py-16">
              <Bell className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
              <p className="text-muted-foreground">No alerts yet. Be the first to report one!</p>
            </div>
          ) : filteredAlerts.map((alert, i) => (
            <motion.div
              key={alert.id}
              layout
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ delay: i * 0.05 }}
              className="rounded-xl border border-border bg-card p-5 hover:border-primary/20 transition-all"
            >
              <div className="flex items-start gap-3 sm:gap-4">
                <div className={cn("p-2 rounded-lg flex-shrink-0", urgencyConfig[alert.urgency]?.color)}>
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <h3 className="min-w-[11rem] flex-1 font-semibold">{alert.title}</h3>
                    <div className="flex items-center gap-1">
                      {alert.verified && <ShieldCheck className="w-4 h-4 text-success" />}
                      <Badge className={cn("text-[10px] border", urgencyConfig[alert.urgency]?.color)}>
                        {urgencyConfig[alert.urgency]?.label}
                      </Badge>
                    </div>
                  </div>
                  <p className="text-sm text-muted-foreground mt-1">{alert.description}</p>
                  <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
                    <Badge variant="outline" className="text-[10px]">
                      {alert.category?.replace(/_/g, " ")}
                    </Badge>
                    {alert.location && (
                      <span className="flex items-center gap-1 text-xs text-muted-foreground">
                        <MapPin className="w-3 h-3" />{alert.location}
                      </span>
                    )}
                    <span className="flex items-center gap-1 text-xs text-muted-foreground">
                      <Clock className="w-3 h-3" />
                      {alert.created_date ? format(new Date(alert.created_date), "MMM d, HH:mm") : "Recently"}
                    </span>
                    <button
                      onClick={() => upvoteMutation.mutate({ id: alert.id, currentUpvotes: alert.upvotes })}
                      className="flex items-center gap-1 text-xs text-muted-foreground hover:text-primary transition-colors sm:ml-auto"
                    >
                      <ThumbsUp className="w-3 h-3" />
                      {alert.upvotes || 0}
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}
