import { CheckCircle2, Loader2, Upload } from 'lucide-react';
import { useState, type ChangeEvent } from 'react';
import { apiRequest } from '../api/client';

interface SignResponse {
  cloud_name: string;
  api_key: string;
  timestamp: number;
  signature: string;
  folder: string;
  resource_type: string;
}

interface CloudinaryUploadProps {
  folder: 'portraits' | 'notes' | 'initiatives' | 'presentations';
  resourceType?: 'image' | 'raw' | 'auto';
  accept?: string;
  maxSizeMb?: number;
  label?: string;
  onUploaded: (secureUrl: string) => void;
}

export function CloudinaryUpload({
  folder,
  resourceType = 'auto',
  accept = 'image/*,.pdf,.ppt,.pptx',
  maxSizeMb = 20,
  label = 'Upload File to Cloudinary',
  onUploaded,
}: CloudinaryUploadProps) {
  const [uploading, setUploading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError('');
    setDone(false);

    if (file.size > maxSizeMb * 1024 * 1024) {
      setError(`File exceeds ${maxSizeMb} MB limit.`);
      return;
    }

    setUploading(true);
    try {
      const sign = await apiRequest<SignResponse>('/api/uploads/sign', {
        method: 'POST',
        body: JSON.stringify({ folder, resource_type: resourceType }),
      });

      const formData = new FormData();
      formData.append('file', file);
      formData.append('api_key', sign.api_key);
      formData.append('timestamp', String(sign.timestamp));
      formData.append('signature', sign.signature);
      formData.append('folder', sign.folder);

      const uploadRes = await fetch(
        `https://api.cloudinary.com/v1_1/${sign.cloud_name}/${sign.resource_type}/upload`,
        { method: 'POST', body: formData },
      );

      if (!uploadRes.ok) {
        const errBody = await uploadRes.json().catch(() => ({}));
        throw new Error(errBody?.error?.message || 'Cloudinary upload failed');
      }

      const uploaded = (await uploadRes.json()) as { secure_url: string };
      onUploaded(uploaded.secure_url);
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-1.5">
      <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#14213D]/20 bg-[#FAF7F2] px-3.5 py-2 text-xs font-semibold text-[#14213D] transition-colors hover:bg-[#F3EDE2]">
        {uploading ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin text-[#C59B27]" />
        ) : done ? (
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700" />
        ) : (
          <Upload className="h-3.5 w-3.5 text-[#C59B27]" />
        )}
        <span>{uploading ? 'Uploading...' : done ? 'Uploaded!' : label}</span>
        <input
          type="file"
          accept={accept}
          disabled={uploading}
          onChange={handleFileChange}
          className="hidden"
        />
      </label>
      {error && <div className="text-xs text-red-600">{error}</div>}
    </div>
  );
}
