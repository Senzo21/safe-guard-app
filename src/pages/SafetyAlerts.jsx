import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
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
import { appParams } from "@/lib/app-params";
import { demoAlerts } from "@/lib/demo-data";

const urgencyConfig = {
  info: { color: "bg-primary/10 text-primary border-primary/30", label: "Info" },
  warning: { color: "bg-warning/10 text-warning border-warning/30", label: "Warning" },
  urgent: { color: "bg-destructive/10 text-destructive border-destructive/30", label: "Urgent" },
  emergency: { color: "bg-destructive/20 text-destructive border-destructive/50", label: "Emergency" },
};

export default function SafetyAlerts() {
  const [showDialog, setShowDialog] = useState(false);
  const [filter, setFilter] = useState("all");
  const [newAlert, setNewAlert] = useState({ title: "", description: "", category: "general", urgency: "warning", location: "" });
  const [localAlerts, setLocalAlerts] = useState(demoAlerts);
  const queryClient = useQueryClient();

  const { data: alerts = [], isLoading } = useQuery({
    queryKey: ["safety-alerts"],
    queryFn: () => base44.entities.SafetyAlert.list("-created_date", 50),
    initialData: [],
    enabled: Boolean(appParams.appId),
  });

  const createMutation = useMutation({
    mutationFn: (data) => {
      if (!appParams.appId) {
        return {
          ...data,
          id: `local-alert-${Date.now()}`,
          verified: false,
          upvotes: 0,
          created_date: new Date().toISOString(),
        };
      }
      return base44.entities.SafetyAlert.create(data);
    },
    onSuccess: (createdAlert) => {
      if (!appParams.appId) {
        setLocalAlerts((current) => [createdAlert, ...current]);
      } else {
        queryClient.invalidateQueries({ queryKey: ["safety-alerts"] });
      }
      setShowDialog(false);
      setNewAlert({ title: "", description: "", category: "general", urgency: "warning", location: "" });
    },
  });

  const upvoteMutation = useMutation({
    mutationFn: ({ id, currentUpvotes }) => {
      if (!appParams.appId) {
        return { id, upvotes: (currentUpvotes || 0) + 1 };
      }
      return base44.entities.SafetyAlert.update(id, { upvotes: (currentUpvotes || 0) + 1 });
    },
    onSuccess: (updatedAlert) => {
      if (!appParams.appId) {
        setLocalAlerts((current) =>
          current.map((alert) => alert.id === updatedAlert.id ? { ...alert, upvotes: updatedAlert.upvotes } : alert)
        );
      } else {
        queryClient.invalidateQueries({ queryKey: ["safety-alerts"] });
      }
    },
  });

  const displayAlerts = appParams.appId && alerts.length ? alerts : localAlerts;
  const filteredAlerts = filter === "all" ? displayAlerts : displayAlerts.filter(a => a.urgency === filter);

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
            Community-driven safety alerts and incident reports
          </p>
        </div>
        <Dialog open={showDialog} onOpenChange={setShowDialog}>
          <DialogTrigger asChild>
            <Button className="bg-primary hover:bg-primary/90">
              <Plus className="w-4 h-4 mr-2" /> Report Alert
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-card border-border">
            <DialogHeader>
              <DialogTitle>Report Safety Alert</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 mt-2">
              <Input
                placeholder="Alert title"
                value={newAlert.title}
                onChange={(e) => setNewAlert({ ...newAlert, title: e.target.value })}
                className="bg-background"
              />
              <Textarea
                placeholder="Describe the incident or threat..."
                value={newAlert.description}
                onChange={(e) => setNewAlert({ ...newAlert, description: e.target.value })}
                className="bg-background min-h-[100px]"
              />
              <div className="grid grid-cols-2 gap-3">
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
                placeholder="Location (optional)"
                value={newAlert.location}
                onChange={(e) => setNewAlert({ ...newAlert, location: e.target.value })}
                className="bg-background"
              />
              <Button
                onClick={() => createMutation.mutate(newAlert)}
                disabled={!newAlert.title || createMutation.isPending}
                className="w-full bg-primary hover:bg-primary/90"
              >
                {createMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                Submit Alert
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </motion.div>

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
              <div className="flex items-start gap-4">
                <div className={cn("p-2 rounded-lg flex-shrink-0", urgencyConfig[alert.urgency]?.color)}>
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-semibold">{alert.title}</h3>
                    <div className="flex items-center gap-1 flex-shrink-0">
                      {alert.verified && <ShieldCheck className="w-4 h-4 text-success" />}
                      <Badge className={cn("text-[10px] border", urgencyConfig[alert.urgency]?.color)}>
                        {urgencyConfig[alert.urgency]?.label}
                      </Badge>
                    </div>
                  </div>
                  <p className="text-sm text-muted-foreground mt-1">{alert.description}</p>
                  <div className="flex items-center gap-4 mt-3">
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
                      className="flex items-center gap-1 text-xs text-muted-foreground hover:text-primary transition-colors ml-auto"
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
