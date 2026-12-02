import { useState } from "react";
import { firestoreApi } from "@/api/firestore";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Scan, Mail, MessageSquare, Phone, Globe, Share2,
  ShieldCheck, ShieldAlert, AlertTriangle, ShieldX,
  Loader2, Zap, History
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { demoThreatReports } from "@/lib/demo-data";
import { analyzeThreatContent } from "@/lib/threat-analysis";

const contentTypes = [
  { value: "email", label: "Email", icon: Mail },
  { value: "sms", label: "SMS / Text", icon: MessageSquare },
  { value: "phone_call", label: "Phone Call", icon: Phone },
  { value: "url", label: "URL / Link", icon: Globe },
  { value: "social_media", label: "Social Media", icon: Share2 },
  { value: "whatsapp", label: "WhatsApp", icon: MessageSquare },
];

const threatLevelConfig = {
  safe: { icon: ShieldCheck, color: "text-success", bg: "bg-success/10 border-success/30", label: "SAFE" },
  suspicious: { icon: AlertTriangle, color: "text-warning", bg: "bg-warning/10 border-warning/30", label: "SUSPICIOUS" },
  dangerous: { icon: ShieldAlert, color: "text-destructive", bg: "bg-destructive/10 border-destructive/30", label: "DANGEROUS" },
  critical: { icon: ShieldX, color: "text-destructive", bg: "bg-destructive/20 border-destructive/50", label: "CRITICAL THREAT" },
};

export default function ThreatDetector() {
  const [contentType, setContentType] = useState("email");
  const [content, setContent] = useState("");
  const [result, setResult] = useState(null);
  const queryClient = useQueryClient();

  const { data: history = [] } = useQuery({
    queryKey: ["threat-reports"],
    queryFn: () => firestoreApi.threatReports.list(10),
    initialData: [],
  });

  const analyzeMutation = useMutation({
    mutationFn: async () => {
      const analysis = analyzeThreatContent({ content, contentType });

      await firestoreApi.threatReports.create({
        content_type: contentType,
        content: content.substring(0, 500),
        threat_level: analysis.threat_level,
        analysis: analysis.analysis,
        threat_indicators: analysis.threat_indicators,
        recommendation: analysis.recommendation,
      });

      return analysis;
    },
    onSuccess: (data) => {
      setResult(data);
      queryClient.invalidateQueries({ queryKey: ["threat-reports"] });
    },
  });

  const displayHistory = history.length ? history : demoThreatReports;
  const ThreatIcon = result ? threatLevelConfig[result.threat_level]?.icon : Scan;

  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl md:text-3xl font-bold font-heading">
          AI Threat <span className="text-primary">Detector</span>
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Paste any suspicious message, email, URL, or phone number to instantly detect threats
        </p>
      </motion.div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Input Section */}
        <div className="lg:col-span-2 space-y-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="space-y-4 rounded-xl border border-border bg-card p-4 sm:p-5 md:p-6"
          >
            {/* Content Type Selector */}
            <div>
              <label className="text-sm font-medium text-muted-foreground mb-2 block">Content Type</label>
              <div className="grid grid-cols-2 gap-2 min-[420px]:grid-cols-3 md:grid-cols-6">
                {contentTypes.map((type) => (
                  <button
                    key={type.value}
                    onClick={() => setContentType(type.value)}
                    className={cn(
                      "flex min-w-0 flex-col items-center gap-1.5 rounded-lg border p-2 text-[10px] font-medium transition-all min-[420px]:p-3 min-[420px]:text-xs",
                      contentType === type.value
                        ? "border-primary bg-primary text-primary-foreground shadow-sm shadow-primary/20"
                        : "border-border bg-secondary/30 text-muted-foreground hover:border-primary/35 hover:bg-primary/5"
                    )}
                  >
                    <type.icon className={cn("h-4 w-4", contentType === type.value ? "text-primary-foreground" : "text-primary")} />
                    <span className="text-center leading-tight">{type.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Content Input */}
            <div>
              <label className="text-sm font-medium text-muted-foreground mb-2 block">
                Paste suspicious content below
              </label>
              <Textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder={`Paste the ${contentType === "url" ? "URL" : contentType === "phone_call" ? "caller details or transcript" : contentType + " content"} here...`}
                className="min-h-[150px] break-words resize-none border-border bg-background font-mono text-sm text-foreground placeholder:text-muted-foreground/50 sm:min-h-[160px]"
              />
            </div>

            {/* Scan Button */}
            <Button
              onClick={() => analyzeMutation.mutate()}
              disabled={!content.trim() || analyzeMutation.isPending}
              className="w-full h-12 text-base font-semibold bg-primary hover:bg-primary/90 text-primary-foreground"
            >
              {analyzeMutation.isPending ? (
                <>
                  <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                  Scanning for threats...
                </>
              ) : (
                <>
                  <Scan className="w-5 h-5 mr-2" />
                  Analyze Threat
                </>
              )}
            </Button>
            {analyzeMutation.isError && <p role="alert" className="text-sm text-destructive">The scan could not be saved. {analyzeMutation.error?.message || "Check your connection and Firestore access, then try again."}</p>}
          </motion.div>

          {/* Scanning Animation */}
          <AnimatePresence>
            {analyzeMutation.isPending && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="relative flex min-h-[180px] flex-col items-center justify-center overflow-hidden rounded-xl border border-primary/30 bg-primary/5 p-5 text-center sm:p-8"
              >
                <div className="absolute inset-0 overflow-hidden">
                  <div className="absolute inset-x-0 h-1 bg-gradient-to-r from-transparent via-primary to-transparent animate-scan" />
                </div>
                <Scan className="w-12 h-12 text-primary animate-pulse mb-3" />
                <p className="text-sm font-medium text-primary">Analyzing content for threats...</p>
                <p className="text-xs text-muted-foreground mt-1">Checking against known threat patterns</p>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Results */}
          <AnimatePresence>
            {result && !analyzeMutation.isPending && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="space-y-4"
              >
                {/* Threat Level Banner */}
                <div className={cn(
                  "flex flex-col items-start gap-3 rounded-xl border p-4 sm:flex-row sm:items-center sm:gap-4 sm:p-6",
                  threatLevelConfig[result.threat_level]?.bg
                )}>
                  <div className="p-3 rounded-xl bg-background/50">
                    <ThreatIcon className={cn("w-8 h-8", threatLevelConfig[result.threat_level]?.color)} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                      <h3 className={cn("text-lg font-bold sm:text-xl", threatLevelConfig[result.threat_level]?.color)}>
                        {threatLevelConfig[result.threat_level]?.label}
                      </h3>
                      {result.confidence_score && (
                        <Badge variant="outline" className="text-xs">
                          {Math.round(result.confidence_score * 100)}% confidence
                        </Badge>
                      )}
                      {typeof result.risk_score === "number" && (
                        <Badge variant="outline" className="text-xs">
                          Risk {result.risk_score}/100
                        </Badge>
                      )}
                    </div>
                    <p className="mt-1 break-words text-sm text-muted-foreground">{result.analysis}</p>
                  </div>
                </div>

                {/* Threat Indicators */}
                {result.threat_indicators?.length > 0 && (
                  <div className="rounded-xl border border-border bg-card p-4 sm:p-5">
                    <h3 className="text-sm font-semibold flex items-center gap-2 mb-3">
                      <Zap className="w-4 h-4 text-warning" />
                      Threat Indicators Found
                    </h3>
                    <div className="space-y-2">
                      {result.threat_indicators.map((indicator, i) => (
                        <div key={i} className="flex items-start gap-2 text-sm">
                          <div className="w-1.5 h-1.5 rounded-full bg-warning mt-1.5 flex-shrink-0" />
                          <span className="min-w-0 break-words text-muted-foreground">{indicator}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {result.detected_urls?.length > 0 && (
                  <div className="rounded-xl border border-border bg-card p-4 sm:p-5">
                    <h3 className="text-sm font-semibold flex items-center gap-2 mb-3">
                      <Globe className="w-4 h-4 text-primary" />
                      Domains Checked
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {result.detected_urls.map((domain) => (
                        <Badge key={domain} variant="outline" className="max-w-full break-all text-xs">
                          {domain}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                {/* Recommendation */}
                <div className="rounded-xl border border-primary/20 bg-primary/5 p-4 sm:p-5">
                  <h3 className="text-sm font-semibold flex items-center gap-2 mb-2">
                    <ShieldCheck className="w-4 h-4 text-primary" />
                    Safety Recommendation
                  </h3>
                  <p className="break-words text-sm text-muted-foreground">{result.recommendation}</p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* History Sidebar */}
        <div className="h-fit rounded-xl border border-border bg-card p-4 md:p-5">
          <h2 className="text-sm font-semibold flex items-center gap-2 mb-4">
            <History className="w-4 h-4 text-muted-foreground" />
            Recent Scans
          </h2>
          <div className="space-y-2">
            {displayHistory.length === 0 && (
              <p className="text-xs text-muted-foreground text-center py-6">No scans yet</p>
            )}
            {displayHistory.map((report) => {
              const config = threatLevelConfig[report.threat_level] || threatLevelConfig.safe;
              const TypeIcon = config.icon;
              return (
                <div key={report.id} className="flex items-start gap-2.5 rounded-lg bg-secondary/30 p-3 transition-colors hover:bg-secondary/50 sm:gap-3">
                  <TypeIcon className={cn("w-4 h-4 mt-0.5 flex-shrink-0", config.color)} />
                  <div className="flex-1 min-w-0">
                    <p className="break-words text-xs font-medium leading-relaxed">{report.content?.substring(0, 120)}{report.content?.length > 120 ? "..." : ""}</p>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                      <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                        {report.content_type}
                      </Badge>
                      <Badge className={cn("text-[10px] px-1.5 py-0 border", config.bg)}>
                        {report.threat_level}
                      </Badge>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
