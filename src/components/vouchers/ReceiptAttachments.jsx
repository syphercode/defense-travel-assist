import { useState, useEffect, useRef } from "react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/components/ui/use-toast";
import { Paperclip, Upload, Trash2, FileText, Image, Loader2, ExternalLink, X } from "lucide-react";
import { format } from "date-fns";

const CATEGORIES = ["Lodging", "Meals", "Transportation", "Parking", "Other"];

export default function ReceiptAttachments({ voucherId, travelerEmail }) {
  const [receipts, setReceipts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ description: "", amount: "", receipt_date: "", category: "Other" });
  const [selectedFile, setSelectedFile] = useState(null);
  const fileInputRef = useRef(null);
  const { toast } = useToast();

  useEffect(() => {
    if (!voucherId) return;
    base44.entities.ExpenseReceipt.filter({ voucher_id: voucherId }, "-created_date")
      .then(setReceipts)
      .finally(() => setLoading(false));
  }, [voucherId]);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const allowed = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
    if (!allowed.includes(file.type)) {
      toast({ title: "Unsupported file type", description: "Please upload a JPG, PNG, WebP, or PDF.", variant: "destructive" });
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      toast({ title: "File too large", description: "Maximum file size is 10 MB.", variant: "destructive" });
      return;
    }
    setSelectedFile(file);
    setShowForm(true);
  };

  const handleUpload = async () => {
    if (!selectedFile) return;
    setUploading(true);
    const { file_url } = await base44.integrations.Core.UploadFile({ file: selectedFile });
    const receipt = await base44.entities.ExpenseReceipt.create({
      voucher_id: voucherId,
      traveler_email: travelerEmail || "",
      file_url,
      file_name: selectedFile.name,
      file_type: selectedFile.type,
      file_size: selectedFile.size,
      description: form.description,
      amount: parseFloat(form.amount) || undefined,
      receipt_date: form.receipt_date || undefined,
      category: form.category,
    });
    setReceipts(prev => [receipt, ...prev]);
    setSelectedFile(null);
    setForm({ description: "", amount: "", receipt_date: "", category: "Other" });
    setShowForm(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
    toast({ title: "Receipt attached", description: selectedFile.name });
    setUploading(false);
  };

  const handleDelete = async (id) => {
    setDeletingId(id);
    await base44.entities.ExpenseReceipt.delete(id);
    setReceipts(prev => prev.filter(r => r.id !== id));
    setDeletingId(null);
    toast({ title: "Receipt removed" });
  };

  const isImage = (type) => type?.startsWith("image/");

  const formatSize = (bytes) => {
    if (!bytes) return "";
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-semibold flex items-center justify-between">
          <span className="flex items-center gap-2">
            <Paperclip className="w-4 h-4 text-primary" />
            Receipt Attachments
            {receipts.length > 0 && (
              <span className="ml-1 inline-flex items-center justify-center rounded-full bg-primary/10 text-primary text-[10px] font-bold w-5 h-5">
                {receipts.length}
              </span>
            )}
          </span>
          <Button
            variant="outline"
            size="sm"
            className="gap-1.5 h-7 text-xs"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
          >
            <Upload className="w-3 h-3" /> Attach
          </Button>
        </CardTitle>
      </CardHeader>

      <CardContent className="space-y-3">
        {/* Hidden file input */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,application/pdf"
          className="hidden"
          onChange={handleFileChange}
        />

        {/* Upload form */}
        {showForm && selectedFile && (
          <div className="rounded-lg border border-primary/20 bg-primary/5 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-primary flex items-center gap-1.5">
                {isImage(selectedFile.type) ? <Image className="w-3.5 h-3.5" /> : <FileText className="w-3.5 h-3.5" />}
                {selectedFile.name}
                <span className="text-muted-foreground font-normal">({formatSize(selectedFile.size)})</span>
              </p>
              <button onClick={() => { setShowForm(false); setSelectedFile(null); if (fileInputRef.current) fileInputRef.current.value = ""; }} className="text-muted-foreground hover:text-foreground">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">Description</Label>
                <Input
                  value={form.description}
                  onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                  placeholder="e.g. Hotel receipt night 1"
                  className="h-8 text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Category</Label>
                <Select value={form.category} onValueChange={v => setForm(f => ({ ...f, category: v }))}>
                  <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>{CATEGORIES.map(c => <SelectItem key={c} value={c} className="text-xs">{c}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Amount ($)</Label>
                <Input
                  type="number"
                  value={form.amount}
                  onChange={e => setForm(f => ({ ...f, amount: e.target.value }))}
                  placeholder="0.00"
                  className="h-8 text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Receipt Date</Label>
                <Input
                  type="date"
                  value={form.receipt_date}
                  onChange={e => setForm(f => ({ ...f, receipt_date: e.target.value }))}
                  className="h-8 text-xs"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => { setShowForm(false); setSelectedFile(null); }}>
                Cancel
              </Button>
              <Button size="sm" className="h-7 text-xs gap-1.5" onClick={handleUpload} disabled={uploading}>
                {uploading ? <Loader2 className="w-3 h-3 animate-spin" /> : <Upload className="w-3 h-3" />}
                Upload
              </Button>
            </div>
          </div>
        )}

        {/* List */}
        {loading ? (
          <div className="space-y-2">
            {[1, 2].map(i => <div key={i} className="h-12 bg-muted rounded animate-pulse" />)}
          </div>
        ) : receipts.length === 0 && !showForm ? (
          <div
            onClick={() => fileInputRef.current?.click()}
            className="border-2 border-dashed border-border rounded-lg p-6 text-center cursor-pointer hover:border-primary/40 hover:bg-muted/30 transition-colors"
          >
            <Paperclip className="w-7 h-7 text-muted-foreground/40 mx-auto mb-2" />
            <p className="text-xs text-muted-foreground">Attach receipt photos or PDFs</p>
            <p className="text-[10px] text-muted-foreground/60 mt-1">JPG, PNG, WebP, PDF · Max 10 MB</p>
          </div>
        ) : (
          <div className="space-y-2">
            {receipts.map(r => (
              <div key={r.id} className="flex items-center gap-3 rounded-lg border border-border bg-card p-3 hover:bg-muted/20 transition-colors group">
                {/* Thumbnail / icon */}
                <div className="flex-shrink-0 w-9 h-9 rounded-md bg-muted flex items-center justify-center overflow-hidden">
                  {isImage(r.file_type) ? (
                    <img src={r.file_url} alt={r.file_name} className="w-full h-full object-cover rounded-md" />
                  ) : (
                    <FileText className="w-4 h-4 text-muted-foreground" />
                  )}
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium truncate">{r.description || r.file_name}</p>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-[10px] text-muted-foreground">{r.category}</span>
                    {r.amount && <span className="text-[10px] font-semibold text-foreground">${r.amount.toFixed(2)}</span>}
                    {r.receipt_date && <span className="text-[10px] text-muted-foreground">{format(new Date(r.receipt_date), "MMM d, yyyy")}</span>}
                    <span className="text-[10px] text-muted-foreground/60">{formatSize(r.file_size)}</span>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <a href={r.file_url} target="_blank" rel="noopener noreferrer">
                    <Button variant="ghost" size="icon" className="h-7 w-7">
                      <ExternalLink className="w-3 h-3" />
                    </Button>
                  </a>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-muted-foreground hover:text-destructive"
                    onClick={() => handleDelete(r.id)}
                    disabled={deletingId === r.id}
                  >
                    {deletingId === r.id ? <Loader2 className="w-3 h-3 animate-spin" /> : <Trash2 className="w-3 h-3" />}
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}