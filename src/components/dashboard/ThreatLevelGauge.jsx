import { motion } from "framer-motion";

export default function ThreatLevelGauge({ level = 65 }) {
  const getColor = () => {
    if (level < 30) return "text-success";
    if (level < 60) return "text-warning";
    return "text-destructive";
  };

  const getLabel = () => {
    if (level < 30) return "LOW";
    if (level < 60) return "MODERATE";
    if (level < 80) return "HIGH";
    return "CRITICAL";
  };

  const circumference = 2 * Math.PI * 58;
  const strokeDashoffset = circumference - (level / 100) * circumference * 0.75;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay: 0.3, duration: 0.5 }}
      className="flex flex-col items-center"
    >
      <div className="relative w-40 h-40">
        <svg className="w-full h-full -rotate-[135deg]" viewBox="0 0 128 128">
          <circle
            cx="64" cy="64" r="58"
            fill="none"
            stroke="hsl(var(--muted))"
            strokeWidth="8"
            strokeDasharray={`${circumference * 0.75} ${circumference * 0.25}`}
            strokeLinecap="round"
          />
          <motion.circle
            cx="64" cy="64" r="58"
            fill="none"
            stroke="currentColor"
            className={getColor()}
            strokeWidth="8"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset }}
            transition={{ delay: 0.5, duration: 1.5, ease: "easeOut" }}
            strokeLinecap="round"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-3xl font-bold font-heading">{level}</span>
          <span className={`text-xs font-bold uppercase tracking-wider ${getColor()}`}>{getLabel()}</span>
        </div>
      </div>
      <p className="text-xs text-muted-foreground mt-2">National Threat Index</p>
    </motion.div>
  );
}