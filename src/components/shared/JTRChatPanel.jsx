import { useState, useRef, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MessageCircle, X, Send, Loader2, BookOpen, ExternalLink, ChevronDown } from "lucide-react";

const JTR_DOCS = [
  { label: "JTR Vol. 1 (Military)", url: "https://www.travel.dod.mil/Policy-and-Regulations/Joint-Travel-Regulations/" },
  { label: "JTR Vol. 2 (Civilian)", url: "https://www.travel.dod.mil/Policy-and-Regulations/Joint-Travel-Regulations/" },
  { label: "GSA Per Diem Rates", url: "https://www.gsa.gov/travel/plan-book/per-diem-rates" },
  { label: "DTMO Policy Memos", url: "https://www.travel.dod.mil/Policy-and-Regulations/Policy-Memoranda/" },
  { label: "DoD FMR Vol. 9", url: "https://comptroller.defense.gov/FMR/" },
];

const QUICK_QUESTIONS = [
  "What is the max lodging rate for CONUS TDY?",
  "Can I use POV instead of commercial air?",
  "What receipts are required over $75?",
  "How does the GTCC policy work?",
  "What are the M&IE rules for first/last day?",
];

function MessageBubble({ msg }) {
  const isUser = msg.role === "user";
  return (
    <div className={`flex ${isUser ? "justify-end" : "justify-start"} mb-3`}>
      {!isUser && (
        <div className="w-6 h-6 rounded-full bg-primary flex items-center justify-center flex-shrink-0 mr-2 mt-0.5">
          <BookOpen className="w-3 h-3 text-primary-foreground" />
        </div>
      )}
      <div className={`max-w-[85%] rounded-xl px-3 py-2 text-xs leading-relaxed ${
        isUser
          ? "bg-primary text-primary-foreground rounded-br-sm"
          : "bg-muted text-foreground rounded-bl-sm"
      }`}>
        <p className="whitespace-pre-wrap">{msg.content}</p>
        {msg.links?.length > 0 && (
          <div className="mt-2 space-y-1 border-t border-border/30 pt-2">
            <p className="text-[10px] font-semibold opacity-70 uppercase tracking-wide">References</p>
            {msg.links.map((link, i) => (
              <a
                key={i}
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1 text-[10px] underline opacity-80 hover:opacity-100"
              >
                <ExternalLink className="w-2.5 h-2.5 flex-shrink-0" />
                {link.label}
              </a>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function JTRChatPanel() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content: "Hi! I'm your JTR Policy Assistant. Ask me anything about Joint Travel Regulations, per diem, GTCC, transportation rules, or DoD travel policy.",
      links: JTR_DOCS.slice(0, 2),
    }
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [showQuick, setShowQuick] = useState(true);
  const bottomRef = useRef(null);

  useEffect(() => {
    if (open) bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, open]);

  const sendMessage = async (text) => {
    const question = text || input.trim();
    if (!question) return;
    setInput("");
    setShowQuick(false);
    setMessages(prev => [...prev, { role: "user", content: question }]);
    setLoading(true);

    const history = messages.slice(-6).map(m => `${m.role === "user" ? "User" : "Assistant"}: ${m.content}`).join("\n");

    const result = await base44.integrations.Core.InvokeLLM({
      prompt: `You are ARIA, a DoD JTR (Joint Travel Regulations) policy expert assistant embedded in a Defense Travel System (DTS) application. 
Your job is to answer specific questions about Joint Travel Regulations, DoD travel policy, per diem rates, GTCC rules, transportation entitlements, and travel voucher requirements.

Be concise, accurate, and cite specific JTR chapter/paragraph references when possible (e.g., "JTR Par. 020206-A").
Always mention if a policy differs between military and civilian employees.

Conversation history:
${history}

User question: ${question}

Respond with a helpful answer. Also determine which official DoD/GSA reference documents are most relevant to this question and include up to 3 relevant_links.`,
      response_json_schema: {
        type: "object",
        properties: {
          answer: { type: "string" },
          relevant_links: {
            type: "array",
            items: {
              type: "object",
              properties: {
                label: { type: "string" },
                url: { type: "string" }
              }
            }
          }
        }
      }
    });

    setMessages(prev => [...prev, {
      role: "assistant",
      content: result?.answer || "I couldn't find a specific answer. Please refer to the official JTR at travel.dod.mil.",
      links: result?.relevant_links?.length > 0 ? result.relevant_links : [JTR_DOCS[0]],
    }]);
    setLoading(false);
  };

  return (
    <>
      {/* Floating toggle button */}
      <button
        onClick={() => setOpen(o => !o)}
        className={`fixed bottom-6 right-6 z-50 w-12 h-12 rounded-full shadow-lg flex items-center justify-center transition-all duration-200 ${
          open ? "bg-destructive text-white" : "bg-primary text-primary-foreground hover:bg-primary/90"
        }`}
        title="JTR Policy Assistant"
      >
        {open ? <X className="w-5 h-5" /> : <MessageCircle className="w-5 h-5" />}
        {!open && messages.length === 1 && (
          <span className="absolute -top-1 -right-1 w-4 h-4 bg-accent rounded-full border-2 border-background" />
        )}
      </button>

      {/* Chat panel */}
      {open && (
        <div className="fixed bottom-20 right-6 z-50 w-80 md:w-96 h-[520px] bg-card border border-border rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-fade-in">
          {/* Header */}
          <div className="bg-primary px-4 py-3 flex items-center justify-between flex-shrink-0">
            <div className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-primary-foreground" />
              <div>
                <p className="text-sm font-semibold text-primary-foreground">JTR Policy Assistant</p>
                <p className="text-[10px] text-primary-foreground/70">Joint Travel Regulations · DoD Policy</p>
              </div>
            </div>
            <button onClick={() => setOpen(false)} className="text-primary-foreground/70 hover:text-primary-foreground">
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Quick links bar */}
          <div className="bg-muted/60 px-3 py-1.5 flex items-center gap-1.5 border-b border-border flex-shrink-0 overflow-x-auto scrollbar-hide">
            {JTR_DOCS.map((doc, i) => (
              <a
                key={i}
                href={doc.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-shrink-0 text-[10px] font-medium text-primary hover:underline flex items-center gap-0.5 bg-background rounded px-2 py-0.5 border border-border"
              >
                <ExternalLink className="w-2.5 h-2.5" />
                {doc.label}
              </a>
            ))}
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto px-3 pt-3 pb-1 space-y-1">
            {messages.map((msg, i) => <MessageBubble key={i} msg={msg} />)}
            {loading && (
              <div className="flex justify-start mb-3">
                <div className="w-6 h-6 rounded-full bg-primary flex items-center justify-center flex-shrink-0 mr-2">
                  <BookOpen className="w-3 h-3 text-primary-foreground" />
                </div>
                <div className="bg-muted rounded-xl px-3 py-2 flex items-center gap-1.5">
                  <Loader2 className="w-3 h-3 animate-spin text-muted-foreground" />
                  <span className="text-xs text-muted-foreground">Looking up policy...</span>
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Quick questions */}
          {showQuick && (
            <div className="px-3 pb-2 flex-shrink-0">
              <p className="text-[10px] text-muted-foreground font-medium mb-1.5 flex items-center gap-1">
                <ChevronDown className="w-3 h-3" /> Common questions
              </p>
              <div className="flex flex-wrap gap-1">
                {QUICK_QUESTIONS.map((q, i) => (
                  <button
                    key={i}
                    onClick={() => sendMessage(q)}
                    className="text-[10px] bg-muted hover:bg-accent/20 border border-border rounded-full px-2 py-0.5 text-foreground transition-colors"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Input */}
          <div className="px-3 pb-3 pt-1 flex-shrink-0 border-t border-border">
            <form
              onSubmit={e => { e.preventDefault(); sendMessage(); }}
              className="flex gap-2"
            >
              <Input
                value={input}
                onChange={e => setInput(e.target.value)}
                placeholder="Ask a JTR policy question..."
                className="h-8 text-xs flex-1"
                disabled={loading}
              />
              <Button type="submit" size="icon" className="h-8 w-8 flex-shrink-0" disabled={loading || !input.trim()}>
                <Send className="w-3.5 h-3.5" />
              </Button>
            </form>
            <p className="text-[9px] text-muted-foreground mt-1.5 text-center">
              Always verify with official sources at{" "}
              <a href="https://www.travel.dod.mil" target="_blank" rel="noopener noreferrer" className="underline">travel.dod.mil</a>
            </p>
          </div>
        </div>
      )}
    </>
  );
}