import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import {
  Phone, Shield, Cross, Flame, AlertTriangle,
  Heart, Users, Globe, ExternalLink, ShieldCheck
} from "lucide-react";
import { cn } from "@/lib/utils";

const emergencyContacts = [
  { name: "Police Emergency", number: "10111", icon: Shield, color: "bg-primary text-primary-foreground", description: "Report crimes, emergencies, and suspicious activity" },
  { name: "Ambulance / Medical", number: "10177", icon: Cross, color: "bg-success text-primary-foreground", description: "Medical emergencies and ambulance services" },
  { name: "Fire Department", number: "10177", icon: Flame, color: "bg-destructive text-primary-foreground", description: "Fire emergencies and rescue operations" },
  { name: "Gender-Based Violence", number: "0800 428 428", icon: Heart, color: "bg-accent text-accent-foreground", description: "GBV command centre - 24/7 support line" },
  { name: "Human Trafficking Hotline", number: "0800 222 777", icon: Users, color: "bg-warning text-primary-foreground", description: "Report suspected human trafficking cases" },
  { name: "Childline SA", number: "116", icon: ShieldCheck, color: "bg-primary text-primary-foreground", description: "Child abuse, neglect, and exploitation" },
  { name: "Cybercrime Reporting", number: "0860 101 948", icon: Globe, color: "bg-accent text-accent-foreground", description: "Report online fraud, hacking, and cyber crimes" },
  { name: "Crime Stop (Anonymous)", number: "08600 10111", icon: AlertTriangle, color: "bg-warning text-primary-foreground", description: "Report crime anonymously - tip-off line" },
];

const safetyTips = [
  "Save emergency numbers in your phone with an easy-to-find prefix like 'AAA'",
  "Share your live location with a trusted contact when travelling alone",
  "Keep a charged power bank in your car at all times",
  "Have your home alarm panic button accessible at all times",
  "Know the nearest police station and hospital to your home and workplace",
  "Set up an emergency SOS feature on your smartphone",
];

export default function Emergency() {
  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl md:text-3xl font-bold font-heading">
          Emergency <span className="text-destructive">Resources</span>
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Quick access to emergency contacts and safety resources
        </p>
      </motion.div>

      {/* SOS Banner */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.1 }}
        className="flex flex-col items-stretch gap-4 rounded-xl border border-destructive/30 bg-gradient-to-r from-destructive/10 via-destructive/5 to-transparent p-5 sm:flex-row sm:items-center md:p-6"
      >
        <div className="w-16 h-16 rounded-full bg-destructive/20 flex items-center justify-center flex-shrink-0">
          <Phone className="w-8 h-8 text-destructive" />
        </div>
        <div className="flex-1 text-center sm:text-left">
          <h2 className="text-lg font-bold text-destructive">In Immediate Danger?</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Call emergency services immediately. Your safety is the top priority.
          </p>
        </div>
        <a href="tel:10111" className="sm:shrink-0">
          <Button size="lg" className="w-full bg-destructive font-bold text-white hover:bg-destructive/90 sm:w-auto">
            <Phone className="w-5 h-5 mr-2" /> Call 10111
          </Button>
        </a>
      </motion.div>

      {/* Emergency Contacts Grid */}
      <div>
        <h2 className="text-base font-semibold font-heading mb-4">Emergency Numbers</h2>
        <div className="grid md:grid-cols-2 gap-3">
          {emergencyContacts.map((contact, i) => (
            <motion.a
              key={contact.name}
              href={`tel:${contact.number.replace(/\s/g, "")}`}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.06 }}
              className="group flex flex-col items-start gap-3 rounded-xl border border-border bg-card p-4 transition-all hover:border-primary/30 sm:flex-row sm:items-center sm:gap-4"
            >
              <div className={cn("flex h-12 w-12 shrink-0 items-center justify-center rounded-lg shadow-sm", contact.color)}>
                <contact.icon className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="font-semibold text-sm">{contact.name}</h3>
                <p className="text-xs text-muted-foreground mt-0.5 truncate">{contact.description}</p>
              </div>
              <div className="w-full border-t border-border pt-3 text-left sm:w-auto sm:border-0 sm:pt-0 sm:text-right">
                <p className="font-mono font-bold text-primary text-sm">{contact.number}</p>
                <p className="mt-0.5 flex items-center gap-1 text-[10px] text-muted-foreground sm:justify-end sm:opacity-0 sm:transition-opacity sm:group-hover:opacity-100">
                  Tap to call <ExternalLink className="w-2.5 h-2.5" />
                </p>
              </div>
            </motion.a>
          ))}
        </div>
      </div>

      {/* Quick Safety Tips */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
        className="rounded-xl border border-border bg-card p-5 md:p-6"
      >
        <h2 className="text-base font-semibold font-heading mb-4 flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-primary" />
          Emergency Preparedness Tips
        </h2>
        <div className="grid md:grid-cols-2 gap-3">
          {safetyTips.map((tip, i) => (
            <div key={i} className="flex items-start gap-2 p-3 rounded-lg bg-secondary/30">
              <div className="w-5 h-5 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="text-[10px] font-bold text-primary">{i + 1}</span>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">{tip}</p>
            </div>
          ))}
        </div>
      </motion.div>
    </div>
  );
}
