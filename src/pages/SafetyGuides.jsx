import { useState } from "react";
import { motion } from "framer-motion";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Search, Smartphone, Mail, Phone,
  Users, Car, CreditCard, ChevronRight, ArrowLeft,
  CheckCircle
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

const guides = [
  {
    id: "phishing",
    title: "Recognize Phishing Attacks",
    icon: Mail,
    category: "Cyber",
    color: "border-primary/25 bg-primary/10 text-primary",
    summary: "Learn to identify fake emails, messages and websites designed to steal your information.",
    steps: [
      "Check the sender's email address carefully - scammers use addresses that look similar to legitimate ones (e.g., support@paypa1.com instead of support@paypal.com)",
      "Look for urgency tactics - phrases like 'Your account will be suspended' or 'Act now' are red flags",
      "Never click links in suspicious emails - hover over links to see the real URL before clicking",
      "Check for spelling and grammar errors - legitimate companies proofread their communications",
      "Verify by contacting the company directly using their official website or phone number",
      "Enable two-factor authentication on all your accounts for extra protection",
      "Report phishing attempts to your email provider and the impersonated company"
    ]
  },
  {
    id: "scam-calls",
    title: "Protect Against Scam Calls",
    icon: Phone,
    category: "Scams",
    color: "border-warning/25 bg-warning/10 text-warning",
    summary: "How to identify and handle suspicious phone calls that try to steal money or personal info.",
    steps: [
      "Be wary of unknown numbers - legitimate businesses usually identify themselves",
      "Never give personal information (ID numbers, bank details, passwords) over the phone",
      "If someone claims to be from your bank, hang up and call the bank's official number yourself",
      "Government agencies will never demand immediate payment over the phone",
      "Watch for caller ID spoofing - scammers can fake the number that appears on your screen",
      "Use your phone's built-in spam detection or install a call screening app",
      "Register your number on your country's Do Not Call registry"
    ]
  },
  {
    id: "hijacking",
    title: "Hijacking Prevention Guide",
    icon: Car,
    category: "Safety",
    color: "border-destructive/25 bg-destructive/10 text-destructive",
    summary: "Essential tips to reduce your risk of vehicle hijacking and what to do if it happens.",
    steps: [
      "Always be aware of your surroundings, especially at intersections, driveways, and parking lots",
      "Keep windows closed and doors locked while driving, especially in high-risk areas",
      "Leave space between your car and the vehicle ahead at traffic lights (room to escape)",
      "Vary your daily routes - predictable patterns make you an easier target",
      "If you suspect you're being followed, drive to the nearest police station",
      "If hijacked: DO NOT resist - your life is more valuable than any vehicle",
      "Install a tracking device and have an immobilizer fitted to your vehicle",
      "When arriving home, check surroundings before opening gates or garage doors"
    ]
  },
  {
    id: "trafficking",
    title: "Human Trafficking Awareness",
    icon: Users,
    category: "Awareness",
    color: "border-accent/25 bg-accent/10 text-accent",
    summary: "Learn the warning signs of human trafficking and how to help victims.",
    steps: [
      "Know the signs: individuals who seem fearful, anxious, or unable to make eye contact",
      "Watch for people who don't have control of their own ID documents or money",
      "Be cautious of too-good-to-be-true job offers, especially abroad",
      "Never send money or documents to strangers offering employment opportunities",
      "Children out of school during school hours with unrelated adults may be at risk",
      "If you suspect trafficking, contact local law enforcement or the national trafficking hotline immediately",
      "Share awareness materials in your community - education is the best prevention",
      "Trust your instincts - if something feels wrong, report it"
    ]
  },
  {
    id: "online-safety",
    title: "Online & Device Security",
    icon: Smartphone,
    category: "Cyber",
    color: "border-success/25 bg-success/10 text-success",
    summary: "Secure your devices and online accounts from hackers and malware.",
    steps: [
      "Use strong, unique passwords for every account - consider a password manager",
      "Enable two-factor authentication (2FA) everywhere it's available",
      "Keep your operating system, apps, and antivirus software updated",
      "Never download apps from unofficial sources - use only official app stores",
      "Be cautious with public Wi-Fi - avoid banking or shopping on unsecured networks",
      "Review app permissions regularly - disable access to camera/microphone/location when not needed",
      "Back up your data regularly to a secure cloud service or external drive",
      "Don't click on pop-ups or ads that claim your device is infected"
    ]
  },
  {
    id: "identity-theft",
    title: "Prevent Identity Theft",
    icon: CreditCard,
    category: "Fraud",
    color: "border-primary/25 bg-primary/10 text-primary",
    summary: "Protect your personal information from being stolen and misused by criminals.",
    steps: [
      "Monitor your bank statements and credit reports regularly for unauthorized activity",
      "Shred physical documents containing personal information before disposal",
      "Never share your ID number, bank PIN, or OTP with anyone - your bank will never ask for these",
      "Be careful what personal information you share on social media",
      "Use secure, encrypted websites (HTTPS) for online transactions",
      "Set up alerts with your bank for any transactions above a certain amount",
      "If your ID or cards are stolen, report it immediately to your bank and the police"
    ]
  },
];

export default function SafetyGuides() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedGuide, setSelectedGuide] = useState(null);

  const filteredGuides = guides.filter(g =>
    g.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    g.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl md:text-3xl font-bold font-heading">
          Safety <span className="text-primary">Guides</span>
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Comprehensive guides to protect yourself and your loved ones
        </p>
      </motion.div>

      {!selectedGuide ? (
        <>
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search safety guides..."
              className="pl-10 bg-card border-border"
            />
          </div>

          {/* Guides Grid */}
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredGuides.map((guide, i) => (
              <motion.div
                key={guide.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.08 }}
                onClick={() => setSelectedGuide(guide)}
                className="rounded-xl border border-border bg-card p-5 cursor-pointer hover:border-primary/30 transition-all group"
              >
                <div className={cn("mb-4 flex h-12 w-12 items-center justify-center rounded-lg border", guide.color)}>
                  <guide.icon className="h-6 w-6" />
                </div>
                <Badge variant="outline" className="text-[10px] mb-2">{guide.category}</Badge>
                <h3 className="font-semibold text-sm mb-1">{guide.title}</h3>
                <p className="text-xs text-muted-foreground line-clamp-2">{guide.summary}</p>
                <div className="flex items-center gap-1 mt-3 text-xs text-primary font-medium opacity-0 group-hover:opacity-100 transition-opacity">
                  Read Guide <ChevronRight className="w-3 h-3" />
                </div>
              </motion.div>
            ))}
          </div>
        </>
      ) : (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setSelectedGuide(null)}
            className="mb-4 text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="w-4 h-4 mr-2" /> Back to Guides
          </Button>

          <div className="rounded-xl border border-border bg-card overflow-hidden">
            <div className={cn("border-b p-6 md:p-8", selectedGuide.color)}>
              <Badge variant="outline" className="mb-3">{selectedGuide.category}</Badge>
              <h2 className="text-xl md:text-2xl font-bold font-heading">{selectedGuide.title}</h2>
              <p className="text-sm text-muted-foreground mt-2">{selectedGuide.summary}</p>
            </div>
            <div className="p-6 md:p-8 space-y-4">
              {selectedGuide.steps.map((step, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.1 }}
                  className="flex items-start gap-3"
                >
                  <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <CheckCircle className="w-3.5 h-3.5 text-primary" />
                  </div>
                  <p className="text-sm text-muted-foreground leading-relaxed">{step}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
}
