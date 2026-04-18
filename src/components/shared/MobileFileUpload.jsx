import { useState, useRef } from "react";
import { base44 } from "@/api/base44Client";
import { Upload, File, Image, Loader2, CheckCircle, AlertTriangle, Camera, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";

/**
 * MobileFileUpload: Mobile-optimized file upload for receipts, orders, documents
 * Supports camera capture, file selection, and batch uploads
 * 
 * Props:
 *  - onFileUploaded(file): callback with { file_url, file_name, file_type, file_size }
 *  - acceptedTypes: array of MIME types (default: images, PDFs)
 *  - maxSize: max file size in bytes (default: 10MB)
 *  - label: custom label
 *  - multiple: allow multiple files
 */

export default function MobileFileUpload({ 
  onFileUploaded, 
  acceptedTypes = ["image/jpeg", "image/png", "image/webp", "application/pdf"],
  maxSize = 10 * 1024 * 1024,
  label = "Upload Receipt or Document",
  multiple = true,
  compact = false
}) {
  const [uploading, setUploading] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState([]);
  const [error, setError] = useState(null);
  const fileInputRef = useRef(null);
  const cameraInputRef = useRef(null);

  const getFileIcon = (type) => {
    if (type.includes("image")) return <Image className="w-4 h-4" />;
    if (type.includes("pdf")) return <File className="w-4 h-4" />;
    return <File className="w-4 h-4" />;
  };

  const handleFileSelect = async (files) => {
    if (!files || files.length === 0) return;
    setError(null);

    for (const file of Array.from(files)) {
      // Validate file type
      if (!acceptedTypes.includes(file.type)) {
        setError(`File type not allowed: ${file.type}. Accepted: ${acceptedTypes.join(", ")}`);
        continue;
      }

      // Validate file size
      if (file.size > maxSize) {
        setError(`File too large: ${(file.size / 1024 / 1024).toFixed(1)}MB. Max: ${(maxSize / 1024 / 1024).toFixed(1)}MB`);
        continue;
      }

      setUploading(true);
      try {
        const uploadedUrl = await base44.integrations.Core.UploadFile({ file });
        const newFile = {
          file_url: uploadedUrl.file_url,
          file_name: file.name,
          file_type: file.type,
          file_size: file.size,
          uploaded_at: new Date().toISOString(),
        };
        setUploadedFiles(prev => [...prev, newFile]);
        
        // Callback for parent to handle
        if (onFileUploaded) {
          onFileUploaded(newFile);
        }
      } catch (err) {
        setError(`Upload failed: ${err.message}`);
      } finally {
        setUploading(false);
      }
    }
  };

  if (compact && uploadedFiles.length === 0) {
    return (
      <div className="flex gap-2">
        <Button
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
          variant="outline"
          size="sm"
          className="gap-2 flex-1"
        >
          {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
          {uploading ? "Uploading..." : "Attach File"}
        </Button>
        {typeof navigator !== 'undefined' && navigator.mediaDevices?.getUserMedia && (
          <Button
            onClick={() => cameraInputRef.current?.click()}
            disabled={uploading}
            variant="outline"
            size="sm"
            className="gap-2"
          >
            <Camera className="w-4 h-4" />
          </Button>
        )}
        <input
          ref={fileInputRef}
          type="file"
          hidden
          multiple={multiple}
          accept={acceptedTypes.join(",")}
          onChange={e => handleFileSelect(e.target.files)}
        />
        <input
          ref={cameraInputRef}
          type="file"
          hidden
          accept="image/*"
          capture="environment"
          onChange={e => handleFileSelect(e.target.files)}
        />
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div>
        <Label className="text-xs font-medium">{label}</Label>
        <p className="text-[11px] text-muted-foreground mt-0.5">
          {acceptedTypes.includes("image/jpeg") && "Images"} {acceptedTypes.includes("application/pdf") && "• PDF"} • Max {(maxSize / 1024 / 1024).toFixed(1)}MB
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:gap-3">
        <Button
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
          variant="outline"
          className="gap-2 h-auto flex-col py-4"
        >
          {uploading ? <Loader2 className="w-6 h-6 animate-spin" /> : <Upload className="w-6 h-6" />}
          <span className="text-xs font-medium">Choose File</span>
        </Button>

        {typeof navigator !== 'undefined' && navigator.mediaDevices?.getUserMedia && (
          <Button
            onClick={() => cameraInputRef.current?.click()}
            disabled={uploading}
            variant="outline"
            className="gap-2 h-auto flex-col py-4"
          >
            <Camera className="w-6 h-6" />
            <span className="text-xs font-medium">Take Photo</span>
          </Button>
        )}
      </div>

      {error && (
        <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-3 flex gap-3">
          <AlertTriangle className="w-4 h-4 text-destructive flex-shrink-0 mt-0.5" />
          <p className="text-xs text-destructive">{error}</p>
        </div>
      )}

      {uploadedFiles.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
            Uploaded ({uploadedFiles.length})
          </p>
          <div className="space-y-1.5">
            {uploadedFiles.map((file, idx) => (
              <Card key={idx} className="bg-green-50 dark:bg-green-950/20 border-green-200 dark:border-green-800">
                <CardContent className="p-3 flex items-start gap-3">
                  <CheckCircle className="w-4 h-4 text-green-600 flex-shrink-0 mt-0.5" />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium text-foreground truncate">{file.file_name}</p>
                    <p className="text-[10px] text-muted-foreground mt-0.5">
                      {(file.file_size / 1024 / 1024).toFixed(1)}MB · {file.file_type.split("/")[1]?.toUpperCase()}
                    </p>
                  </div>
                  <button
                    onClick={() => setUploadedFiles(prev => prev.filter((_, i) => i !== idx))}
                    className="text-muted-foreground hover:text-destructive transition-colors flex-shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      <input
        ref={fileInputRef}
        type="file"
        hidden
        multiple={multiple}
        accept={acceptedTypes.join(",")}
        onChange={e => handleFileSelect(e.target.files)}
      />
      <input
        ref={cameraInputRef}
        type="file"
        hidden
        accept="image/*"
        capture="environment"
        onChange={e => handleFileSelect(e.target.files)}
      />
    </div>
  );
}