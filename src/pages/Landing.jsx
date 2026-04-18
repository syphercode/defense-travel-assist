import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Shield, Plane, CheckSquare, Receipt, Bot, ArrowRight, Lock, Zap, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import TravelerDashboard from "@/components/landing/TravelerDashboard";
import AODashboard from "@/components/landing/AODashboard";
import CodeLogin from "@/components/CodeLogin";

const FEATURES = [
  { icon: Plane, title: "Book Your Travel", desc: "Create authorizations for TDY, PCS, conferences, and all official travel types with full itinerary management." },
  { icon: CheckSquare, title: "Receive Approvals", desc: "Multi-level approval workflow for your Approving Official (AO) with real-time status tracking and notifications." },
  { icon: Receipt, title: "Submit Vouchers", desc: "Post-travel expense claims with receipt attachment, per diem calculations, and automated reimbursement processing." },
  { icon: Bot, title: "AI-Powered Assistance", desc: "ARIA, your AI travel assistant, helps with JTR policy questions, per diem lookups, form completion, and compliance review." },
];

const STATS = [
  { value: "100%", label: "JTR Compliant" },
  { value: "AI", label: "Powered Analysis" },
  { value: "24/7", label: "System Availability" },
  { value: "DoD", label: "Approved Platform" },
];

function PublicLanding({ onLoginClick }) {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* CUI Banner */}
      <div className="cui-banner fixed top-0 left-0 right-0 z-50 text-center py-1 md:py-1.5 text-[10px] md:text-[11px]">
        <span className="hidden md:inline">⚠ &nbsp; CONTROLLED UNCLASSIFIED INFORMATION (CUI) // PRIVACY &nbsp; ⚠ &nbsp; This system contains U.S. Government information — Unauthorized use is prohibited</span>
        <span className="md:hidden">⚠ CUI // PRIVACY ⚠ Official Use Only</span>
      </div>

      {/* Nav */}
      <nav className="border-b border-border bg-card fixed top-6 left-0 right-0 z-40">
        <div className="max-w-7xl mx-auto px-4 md:px-6 h-14 md:h-16 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 md:gap-3 min-w-0">
            <div className="w-8 h-8 md:w-10 md:h-10 rounded-lg md:rounded-xl bg-primary flex items-center justify-center flex-shrink-0">
              <Shield className="w-4 h-4 md:w-5 md:h-5 text-primary-foreground" />
            </div>
            <div className="hidden sm:block min-w-0">
              <div className="text-xs md:text-sm font-bold tracking-widest text-primary uppercase truncate">DTS</div>
              <div className="text-[8px] md:text-[10px] text-muted-foreground whitespace-nowrap">DoD v3.0</div>
            </div>
          </div>
          <div className="flex items-center gap-1.5 md:gap-3 flex-shrink-0">
            <div className="hidden md:flex items-center gap-1.5 bg-green-50 border border-green-200 rounded-full px-3 py-1">
              <span className="w-1.5 h-1.5 rounded-full bg-green-500" />
              <span className="text-[11px] font-medium text-green-700">Operational</span>
            </div>
            <Button onClick={onLoginClick} className="gap-1 md:gap-2 h-8 md:h-9 px-3 md:px-4 text-xs md:text-sm">
              <Lock className="w-3 h-3 md:w-4 md:h-4" /> <span className="hidden sm:inline">Log In</span>
            </Button>
          </div>
        </div>
      </nav>

      {/* Padding for fixed header */}
      <div className="h-20 md:h-24"></div>

      {/* Hero */}
      <div className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-accent/5" />
        <div className="absolute inset-0" style={{ backgroundImage: "radial-gradient(circle at 20% 50%, hsl(215 65% 23% / 0.05) 0%, transparent 50%), radial-gradient(circle at 80% 20%, hsl(42 87% 52% / 0.05) 0%, transparent 50%)" }} />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-24 md:py-36">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 bg-accent/10 border border-accent/20 rounded-full px-3 py-1 sm:px-4 sm:py-1.5 mb-4 sm:mb-6">
              <Bot className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-accent" />
              <span className="text-[10px] sm:text-xs font-semibold text-accent">AI-Powered DTS Platform</span>
            </div>
            <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-extrabold text-foreground leading-tight tracking-tight">
              Defense Travel System
            </h1>
            <p className="text-base sm:text-lg md:text-xl text-muted-foreground mt-3 sm:mt-4 leading-relaxed max-w-xl">
              Your all-in-one travel management hub for DoD official travel. Book, approve, voucher, and get reimbursed — faster and smarter with AI.
            </p>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 mt-8 w-full sm:w-auto">
              <Button size="lg" onClick={onLoginClick} className="gap-2 h-12 px-8 text-base flex-1 sm:flex-none">
                <Lock className="w-4 h-4" /> Secure Log In
              </Button>
              <Button size="lg" variant="outline" asChild className="h-12 px-6 flex-1 sm:flex-none">
                <a href="https://travel.dod.mil" target="_blank" rel="noopener noreferrer">DoD Travel Policy</a>
              </Button>
            </div>
            <p className="text-[11px] text-muted-foreground mt-4">
              Access requires DoD credentials. By logging in, you agree to the DTS Terms of Use and acknowledge this system contains CUI.
            </p>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="bg-primary text-primary-foreground">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6 text-center">
            {STATS.map((s, i) => (
              <div key={i}>
                <div className="text-2xl sm:text-3xl font-extrabold">{s.value}</div>
                <div className="text-xs sm:text-sm text-primary-foreground/70 mt-1">{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* How It Works */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-20">
       <div className="text-center mb-10 sm:mb-14">
         <h2 className="text-2xl sm:text-3xl font-bold text-foreground">How DTS Works</h2>
         <p className="text-muted-foreground mt-2 sm:mt-3 text-sm sm:text-base max-w-xl mx-auto">
           From authorization to reimbursement — a fully digital, AI-assisted travel workflow for DoD personnel.
         </p>
       </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {FEATURES.map((f, i) => {
            const Icon = f.icon;
            return (
              <div key={i} className="bg-card border border-border rounded-2xl p-6 hover:shadow-lg hover:border-primary/20 transition-all group">
                <div className="w-12 h-12 rounded-xl bg-primary/8 flex items-center justify-center mb-4 group-hover:bg-primary/15 transition-colors">
                  <Icon className="w-6 h-6 text-primary" />
                </div>
                <h3 className="text-base font-bold text-foreground mb-2">{f.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{f.desc}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* AI Callout */}
      <div className="bg-gradient-to-r from-primary/5 to-accent/5 border-y border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 sm:py-16 flex flex-col md:flex-row items-center gap-6 sm:gap-8">
          <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-primary flex items-center justify-center flex-shrink-0">
            <Bot className="w-8 h-8 sm:w-10 sm:h-10 text-primary-foreground" />
          </div>
          <div className="flex-1">
            <h2 className="text-xl sm:text-2xl font-bold text-foreground text-center md:text-left">Meet ARIA — Your AI Travel Assistant</h2>
            <p className="text-sm sm:text-base text-muted-foreground mt-2 leading-relaxed max-w-2xl text-center md:text-left">
              ARIA (Automated Reimbursement & Itinerary Assistant) answers JTR policy questions, auto-fills travel forms from natural language, analyzes vouchers for compliance, detects anomalies, and provides real-time per diem lookups for any DoD location worldwide.
            </p>
          </div>
          <div className="hidden md:flex items-center gap-2 flex-shrink-0">
            <Zap className="w-4 h-4 text-accent" />
            <span className="text-sm font-semibold text-accent">AI-Powered</span>
          </div>
        </div>
      </div>

      {/* Code of DTS2026 */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-20">
        <div className="bg-gradient-to-br from-blue-50 to-background border border-blue-200/50 rounded-xl sm:rounded-2xl overflow-hidden">
          <div className="bg-gradient-to-r from-primary to-primary/70 px-4 sm:px-6 py-4 sm:py-6 text-primary-foreground">
            <h2 className="text-xl sm:text-2xl font-bold">Code of DTS2026</h2>
            <p className="text-xs sm:text-sm text-primary-foreground/80 mt-1">User Agreement & Conduct Standards</p>
          </div>
          <div className="px-4 sm:px-6 py-6 sm:py-8 space-y-4 sm:space-y-6">
            <p className="text-sm sm:text-base text-foreground leading-relaxed">
              By accessing the Defense Travel System, you acknowledge this platform contains Controlled Unclassified Information (CUI) and you agree to adhere to the following conduct standards:
            </p>
            <div className="grid md:grid-cols-2 gap-4 sm:gap-6">
              <div>
                <h3 className="font-semibold text-foreground mb-3">Your Responsibilities</h3>
                <ul className="space-y-2 text-sm text-foreground/80">
                  <li className="flex gap-2">
                    <span className="text-primary font-bold">•</span>
                    <span>Provide accurate and complete travel information in all authorizations</span>
                  </li>
                  <li className="flex gap-2">
                    <span className="text-primary font-bold">•</span>
                    <span>Report all actual expenses truthfully with supporting receipts</span>
                  </li>
                  <li className="flex gap-2">
                    <span className="text-primary font-bold">•</span>
                    <span>Comply with JTR regulations and DoD travel policy at all times</span>
                  </li>
                  <li className="flex gap-2">
                    <span className="text-primary font-bold">•</span>
                    <span>Keep military and financial information confidential</span>
                  </li>
                </ul>
              </div>
              <div>
                <h3 className="font-semibold text-foreground mb-3">System Conduct Standards</h3>
                <ul className="space-y-2 text-sm text-foreground/80">
                  <li className="flex gap-2">
                    <span className="text-primary font-bold">•</span>
                    <span>Use this system only for authorized official military travel</span>
                  </li>
                  <li className="flex gap-2">
                    <span className="text-primary font-bold">•</span>
                    <span>Cooperate with travel audits and compliance reviews</span>
                  </li>
                  <li className="flex gap-2">
                    <span className="text-primary font-bold">•</span>
                    <span>Protect your DoD credentials and system access</span>
                  </li>
                  <li className="flex gap-2">
                    <span className="text-primary font-bold">•</span>
                    <span>Report unauthorized access or suspicious activity immediately</span>
                  </li>
                </ul>
              </div>
            </div>
            <div className="border-t border-blue-200 pt-6 bg-blue-50/50 rounded-lg p-4">
              <p className="text-sm text-foreground/90 font-semibold mb-2">⚠️ Violation Consequences:</p>
              <p className="text-sm text-foreground/80">
                Non-compliance may result in travel privileges suspension, financial penalties, reimbursement denial, disciplinary action under the Uniform Code of Military Justice (UCMJ), and referral to appropriate authorities.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="border-t border-border bg-card mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 flex flex-col md:flex-row items-center justify-between gap-4 text-center md:text-left">
          <div className="flex items-center gap-2 sm:gap-3 justify-center md:justify-start">
            <Shield className="w-4 h-4 sm:w-5 sm:h-5 text-primary flex-shrink-0" />
            <span className="text-xs sm:text-sm text-muted-foreground">Defense Travel System · U.S. DoD</span>
          </div>
          <div className="flex flex-wrap items-center justify-center md:justify-end gap-3 sm:gap-6 text-[10px] sm:text-xs text-muted-foreground">
            <a href="https://travel.dod.mil" className="hover:text-foreground transition-colors">Policy</a>
            <a href="https://travel.dod.mil/Support/" className="hover:text-foreground transition-colors">Support</a>
            <a href="https://travel.dod.mil/Training/" className="hover:text-foreground transition-colors">Training</a>
            <span>CUI // PRVCY</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

// Authenticated shell with shared nav + role-based body
function AuthenticatedLanding({ user }) {
  const isAO = user.role === "admin" || user.role === "ao";

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* CUI Banner */}
      <div className="cui-banner">
        ⚠ &nbsp; CONTROLLED UNCLASSIFIED INFORMATION (CUI) // PRIVACY &nbsp; ⚠
      </div>

      {/* Nav */}
      <nav className="border-b border-border bg-card sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center">
              <Shield className="w-5 h-5 text-primary-foreground" />
            </div>
            <div>
              <div className="text-sm font-bold tracking-widest text-primary uppercase">Defense Travel System</div>
              <div className="text-[10px] text-muted-foreground">U.S. Department of Defense · DTS v3.0 AI</div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs text-muted-foreground hidden md:block">{user.email}</span>
            <Button asChild size="sm" variant="outline" className="gap-1.5">
              <Link to="/dashboard">Full Dashboard <ArrowRight className="w-3.5 h-3.5" /></Link>
            </Button>
            <Button size="sm" variant="ghost" onClick={() => {
              localStorage.removeItem('dts_demo_auth');
              window.location.href = '/';
            }}>Log Out</Button>
          </div>
        </div>
      </nav>

      {/* Role-based body */}
      <div className="flex-1 max-w-7xl mx-auto w-full px-6 py-8">
        {isAO ? <AODashboard user={user} /> : <TravelerDashboard user={user} />}
      </div>

      <footer className="border-t border-border bg-card">
        <div className="max-w-7xl mx-auto px-6 py-5 flex items-center justify-between">
          <span className="text-xs text-muted-foreground">Defense Travel System · U.S. DoD</span>
          <span className="text-xs text-muted-foreground">CUI // PRVCY</span>
        </div>
      </footer>
    </div>
  );
}

export default function Landing() {
  const navigate = useNavigate();
  const { user, isAuthenticated, isLoadingAuth, isLoadingPublicSettings } = useAuth();
  const [showCodeLogin, setShowCodeLogin] = useState(false);

  if (isLoadingAuth || isLoadingPublicSettings) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-background">
        <div className="text-center">
          <div className="w-10 h-10 border-4 border-primary/20 border-t-primary rounded-full animate-spin mx-auto" />
          <p className="text-sm text-muted-foreground mt-4 font-medium">Loading Defense Travel System...</p>
        </div>
      </div>
    );
  }

  if (showCodeLogin) {
    return <CodeLogin onLoginSuccess={() => {
      setShowCodeLogin(false);
      navigate('/dashboard');
    }} />;
  }

  if (isAuthenticated && user) {
    return <AuthenticatedLanding user={user} />;
  }

  return <PublicLanding onLoginClick={() => setShowCodeLogin(true)} />;
}