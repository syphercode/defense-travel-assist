import { useState, useRef, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Bot, Send, User, Loader2, Sparkles, FileText, Receipt, MapPin, DollarSign, Mic } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";

const SUGGESTED_PROMPTS = [
  { icon: MapPin, text: "What's the per diem rate for San Diego, CA?" },
  { icon: DollarSign, text: "How much can I claim for lodging in Washington DC?" },
  { icon: FileText, text: "Help me fill out a TDY authorization for a conference" },
  { icon: Receipt, text: "Review my travel voucher for compliance issues" },
  { icon: Sparkles, text: "What does JTR say about rental car reimbursement?" },
  { icon: Bot, text: "What receipts do I need to attach to my voucher?" },
];

const SYSTEM_PROMPT = `You are ARIA (Automated Reimbursement & Itinerary Assistant), the AI assistant for the Defense Travel System (DTS) used by U.S. Department of Defense personnel. 

You specialize in:
- DoD travel policy (Joint Travel Regulations / JTR)
- Travel Authorization (TA) forms and procedures
- Travel Voucher (TV) completion and compliance
- Per diem rates (GSA/DoD rates by location)
- Government Travel Charge Card (GTCC) usage rules
- Reimbursement procedures and timelines
- TDY (Temporary Duty), PCS (Permanent Change of Station), and other travel types
- Flight, lodging, rental car rules under DoD policy
- M&IE (Meals and Incidental Expenses) calculations

Always provide accurate, policy-compliant guidance. Cite JTR sections when applicable. Be professional, concise, and helpful. Format responses with clear structure when explaining multi-step processes.

If asked to help fill a form, ask for the relevant details (destination, dates, purpose, etc.) and provide a step-by-step guide.`;

export default function AIAssistant() {
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content: "Hello! I'm **ARIA** — your AI travel assistant for the Defense Travel System.\n\nI can help you with per diem rates, JTR policy questions, form completion, voucher review, and more. What do you need help with today?",
      timestamp: new Date(),
    }
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = async (text) => {
    const userMsg = text || input.trim();
    if (!userMsg || loading) return;

    setInput("");
    setMessages(prev => [...prev, { role: "user", content: userMsg, timestamp: new Date() }]);
    setLoading(true);

    const history = messages.map(m => `${m.role === "user" ? "User" : "ARIA"}: ${m.content}`).join("\n\n");

    const response = await base44.integrations.Core.InvokeLLM({
      prompt: `${SYSTEM_PROMPT}

Previous conversation:
${history}

User: ${userMsg}

Respond as ARIA, the DTS AI assistant. Be helpful, accurate, and professional. Use markdown formatting for clarity.`,
    });

    setMessages(prev => [...prev, {
      role: "assistant",
      content: response,
      timestamp: new Date(),
    }]);
    setLoading(false);
    setTimeout(() => inputRef.current?.focus(), 100);
  };

  const formatMessage = (content) => {
    return content
      .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
      .replace(/\*(.*?)\*/g, "<em>$1</em>")
      .replace(/^### (.*$)/gm, '<h3 class="text-sm font-bold text-foreground mt-3 mb-1">$1</h3>')
      .replace(/^## (.*$)/gm, '<h2 class="text-sm font-bold text-foreground mt-3 mb-1">$1</h2>')
      .replace(/^- (.*$)/gm, '<li class="ml-4 text-sm">• $1</li>')
      .replace(/\n/g, "<br/>");
  };

  return (
    <div className="flex flex-col h-[calc(100vh-120px)] max-w-3xl">
      {/* Header */}
      <div className="flex items-center gap-3 mb-4">
        <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center">
          <Bot className="w-5 h-5 text-primary-foreground" />
        </div>
        <div>
          <h2 className="text-xl font-bold">ARIA — AI Travel Assistant</h2>
          <p className="text-xs text-muted-foreground">Automated Reimbursement & Itinerary Assistant · Powered by AI</p>
        </div>
        <div className="ml-auto flex items-center gap-1.5 bg-green-50 border border-green-200 rounded-full px-3 py-1">
          <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
          <span className="text-xs font-medium text-green-700">Online</span>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto space-y-4 pb-4">
        {messages.length === 1 && (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 my-4">
            {SUGGESTED_PROMPTS.map((p, i) => {
              const Icon = p.icon;
              return (
                <button
                  key={i}
                  onClick={() => sendMessage(p.text)}
                  className="flex items-center gap-2 text-left p-3 rounded-xl border border-border bg-card hover:border-primary/30 hover:bg-primary/3 transition-all group text-xs text-muted-foreground hover:text-foreground"
                >
                  <Icon className="w-3.5 h-3.5 flex-shrink-0 text-primary group-hover:text-primary" />
                  {p.text}
                </button>
              );
            })}
          </div>
        )}

        {messages.map((msg, i) => (
          <div key={i} className={`flex gap-3 ${msg.role === "user" ? "flex-row-reverse" : ""}`}>
            <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
              msg.role === "user" ? "bg-primary" : "bg-accent/20 border border-accent/30"
            }`}>
              {msg.role === "user"
                ? <User className="w-4 h-4 text-primary-foreground" />
                : <Bot className="w-4 h-4 text-accent" />
              }
            </div>
            <div className={`max-w-[85%] ${msg.role === "user" ? "items-end" : "items-start"} flex flex-col`}>
              <div className={`rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                msg.role === "user"
                  ? "bg-primary text-primary-foreground rounded-tr-sm"
                  : "bg-card border border-border rounded-tl-sm shadow-sm"
              }`}>
                {msg.role === "assistant" ? (
                  <div dangerouslySetInnerHTML={{ __html: formatMessage(msg.content) }} />
                ) : (
                  <p>{msg.content}</p>
                )}
              </div>
              <span className="text-[10px] text-muted-foreground mt-1 px-1">
                {msg.timestamp.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
              </span>
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex gap-3">
            <div className="w-8 h-8 rounded-full bg-accent/20 border border-accent/30 flex items-center justify-center flex-shrink-0">
              <Bot className="w-4 h-4 text-accent" />
            </div>
            <div className="bg-card border border-border rounded-2xl rounded-tl-sm px-4 py-3 shadow-sm">
              <div className="flex items-center gap-1.5">
                <div className="w-2 h-2 rounded-full bg-muted-foreground/50 animate-bounce" style={{ animationDelay: "0ms" }} />
                <div className="w-2 h-2 rounded-full bg-muted-foreground/50 animate-bounce" style={{ animationDelay: "150ms" }} />
                <div className="w-2 h-2 rounded-full bg-muted-foreground/50 animate-bounce" style={{ animationDelay: "300ms" }} />
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="border-t border-border pt-4">
        <div className="flex gap-2">
          <Input
            ref={inputRef}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => e.key === "Enter" && !e.shiftKey && sendMessage()}
            placeholder="Ask about per diem rates, JTR policy, form help..."
            className="flex-1 h-11 text-sm"
            disabled={loading}
          />
          <Button
            onClick={() => sendMessage()}
            disabled={!input.trim() || loading}
            className="h-11 w-11 p-0"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          </Button>
        </div>
        <p className="text-[10px] text-muted-foreground mt-2 text-center">
          ARIA provides guidance based on JTR policy. Always verify with your DTA for official determinations.
        </p>
      </div>
    </div>
  );
}