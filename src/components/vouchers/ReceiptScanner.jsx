import { useState, useRef } from "react";
import { base44 } from "@/api/base44Client";
import { Camera, Loader2, Sparkles, CheckCircle, X, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

const CATEGORIES = ["Lodging", "Meals", "Transportation", "Parking", "Baggage", "Registration", "Phone/Internet", "Other"];

export default function ReceiptScanner({ onReceiptParsed }) {
  const [scanning, setScanning] = useState(false);
  const [preview, setPreview] = useState(null);
  const [result, setResult] = useState(null);
  const fileRef = useRef();

  const handleFile = async (file) => {
    if (!file) return;
    setPreview(URL.createObjectURL(file));
    setResult(null);
    setScanning(true);

    const { file_url } = await base44.integrations.Core.UploadFile({ file });

    const parsed = await base44.integrations.Core.InvokeLLM({
      prompt: `You are a DoD travel expense receipt parser. Analyze this receipt image and extract the following information.
      
      - vendor: The business/vendor name
      - date: The transaction date in YYYY-MM-DD format
      - amount: The total charged amount as a number (no $ sign)
      - category: Best matching category from this list: ${CATEGORIES.join(", ")}
      - description: A short 1-line description suitable for a government expense report
      
      If a field cannot be determined from the receipt, set it to null.`,
      file_urls: [file_url],
      response_json_schema: {
        type: "object",
        properties: {
          vendor:      { type: "string" },
          date:        { type: "string" },
          amount:      { type: "number" },
          category:    { type: "string" },
          description: { type: "string" },
        }
      }
    });

    setResult({ ...parsed, receipt_url: file_url });
    setScanning(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  };

  const handleAccept = () => {
    if (result) {
      onReceiptParsed(result);
      setPreview(null);
      setResult(null);
    }
  };

  const handleClear = () => {
    setPreview(null);
    setResult(null);
    setScanning(false);
  };

  return (
    <div className="space-y-3">
      {!preview ? (
        <div
          onDrop={handleDrop}
          onDragOver={e => e.preventDefault()}
          onClick={() => fileRef.current?.click()}
          className="border-2 border-dashed border-accent/40 rounded-lg p-6 text-center cursor-pointer hover:border-accent/70 hover:bg-accent/5 transition-all group"
        >
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={e => handleFile(e.target.files[0])}
          />
          <div className="flex flex-col items-center gap-2">
            <div className="w-10 h-10 rounded-full bg-accent/10 flex items-center justify-center group-hover:bg-accent/20 transition-colors">
              <Camera className="w-5 h-5 text-accent" />
            </div>
            <div>
              <p className="text-sm font-medium">Upload Receipt Photo</p>
              <p className="text-xs text-muted-foreground mt-0.5">Drag & drop or click to browse · JPG, PNG, HEIC</p>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-accent font-medium mt-1">
              <Sparkles className="w-3 h-3" /> AI will auto-extract vendor, date, amount & category
            </div>
          </div>
        </div>
      ) : (
        <Card className="border-accent/20 overflow-hidden">
          <CardContent className="p-0">
            <div className="relative">
              <img src={preview} alt="Receipt" className="w-full max-h-48 object-contain bg-muted/30" />
              <button
                onClick={handleClear}
                className="absolute top-2 right-2 w-6 h-6 bg-black/50 rounded-full flex items-center justify-center text-white hover:bg-black/70 transition-colors"
              >
                <X className="w-3 h-3" />
              </button>
            </div>

            {scanning ? (
              <div className="flex items-center justify-center gap-2 py-4 text-sm text-muted-foreground">
                <Loader2 className="w-4 h-4 animate-spin text-accent" />
                <span>AI is reading your receipt...</span>
              </div>
            ) : result ? (
              <div className="p-4 space-y-3">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-green-700">
                  <CheckCircle className="w-3.5 h-3.5" /> Receipt parsed successfully
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  {[
                    { label: "Vendor",      value: result.vendor },
                    { label: "Date",        value: result.date },
                    { label: "Amount",      value: result.amount != null ? `$${result.amount.toFixed(2)}` : null },
                    { label: "Category",    value: result.category },
                    { label: "Description", value: result.description, span: true },
                  ].map(({ label, value, span }) => (
                    <div key={label} className={span ? "col-span-2" : ""}>
                      <span className="text-muted-foreground">{label}: </span>
                      <span className="font-medium">{value || <em className="text-muted-foreground">not detected</em>}</span>
                    </div>
                  ))}
                </div>
                <div className="flex gap-2 pt-1">
                  <Button size="sm" onClick={handleAccept} className="gap-1.5 h-7 text-xs flex-1">
                    <CheckCircle className="w-3 h-3" /> Add to Expense Items
                  </Button>
                  <Button size="sm" variant="outline" onClick={handleClear} className="h-7 text-xs">
                    Cancel
                  </Button>
                </div>
              </div>
            ) : null}
          </CardContent>
        </Card>
      )}
    </div>
  );
}