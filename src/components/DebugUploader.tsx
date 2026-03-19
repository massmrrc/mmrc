import { useState } from 'react';
import { Camera, Check, X, Upload as UploadIcon } from 'lucide-react';
import { supabase } from '../lib/supabase';

export function DebugUploader() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [status, setStatus] = useState<'idle' | 'uploading' | 'success' | 'error'>('idle');
  const [uploadedUrl, setUploadedUrl] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isOpen, setIsOpen] = useState(false);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && file.type.startsWith('image/')) {
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
      setUploadedUrl(null);
    }
  };

  const handleSubmit = async () => {
    if (!selectedFile) return;

    setStatus('uploading');

    try {
      const fileExt = selectedFile.name.split('.').pop();
      const fileName = `debug-${Date.now()}.${fileExt}`;
      const filePath = `debug-screenshots/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('inventory-photos')
        .upload(filePath, selectedFile, {
          cacheControl: '3600',
          upsert: false
        });

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('inventory-photos')
        .getPublicUrl(filePath);

      setUploadedUrl(publicUrl);
      await navigator.clipboard.writeText(publicUrl);
      setStatus('success');

      setTimeout(() => {
        setStatus('idle');
        setSelectedFile(null);
        setPreviewUrl(null);
        setUploadedUrl(null);
        setIsOpen(false);
      }, 3000);
    } catch (error: any) {
      console.error('Upload error:', error);
      setErrorMessage(error?.message || 'Unknown error occurred');
      setStatus('error');
      setTimeout(() => {
        setStatus('idle');
        setErrorMessage(null);
      }, 5000);
    }
  };

  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-20 right-4 bg-blue-600 text-white p-3 rounded-full shadow-lg hover:bg-blue-700 z-[9998]"
        title="Upload debug screenshot"
      >
        <Camera className="w-5 h-5" />
      </button>
    );
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-[9999]">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[80vh] flex flex-col">
        <div className="p-4 border-b flex items-center justify-between">
          <h2 className="text-lg font-semibold">Upload Debug Screenshot</h2>
          <button
            onClick={() => {
              setIsOpen(false);
              setSelectedFile(null);
              setPreviewUrl(null);
              setUploadedUrl(null);
              setErrorMessage(null);
            }}
            className="text-slate-400 hover:text-slate-600"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 flex-1 overflow-auto">
          <p className="text-sm text-slate-600 mb-4">
            Take a screenshot of your console or error, then upload it here. The image link will be copied to your clipboard.
          </p>

          {!previewUrl ? (
            <label className="flex flex-col items-center justify-center w-full h-64 border-2 border-dashed border-slate-300 rounded-lg cursor-pointer hover:border-blue-500 hover:bg-slate-50">
              <div className="flex flex-col items-center justify-center pt-5 pb-6">
                <Camera className="w-12 h-12 text-slate-400 mb-3" />
                <p className="text-sm text-slate-600 font-medium">Click to upload screenshot</p>
                <p className="text-xs text-slate-500 mt-1">PNG, JPG, or JPEG</p>
              </div>
              <input
                type="file"
                className="hidden"
                accept="image/*"
                onChange={handleFileSelect}
              />
            </label>
          ) : (
            <div className="relative">
              <img
                src={previewUrl}
                alt="Preview"
                className="w-full h-auto max-h-96 object-contain rounded-lg border border-slate-300"
              />
              <button
                onClick={() => {
                  setSelectedFile(null);
                  setPreviewUrl(null);
                }}
                className="absolute top-2 right-2 bg-red-500 text-white p-2 rounded-full hover:bg-red-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {uploadedUrl && status === 'success' && (
            <div className="mt-4 p-3 bg-green-50 border border-green-200 rounded-lg">
              <p className="text-sm text-green-800 font-medium mb-1">✓ Link copied to clipboard!</p>
              <p className="text-xs text-green-700 break-all">{uploadedUrl}</p>
            </div>
          )}

          {status === 'error' && errorMessage && (
            <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-sm text-red-800 font-medium mb-1">Upload Failed</p>
              <p className="text-xs text-red-700 break-all">{errorMessage}</p>
            </div>
          )}
        </div>

        <div className="p-4 border-t flex justify-end gap-2">
          <button
            onClick={() => {
              setIsOpen(false);
              setSelectedFile(null);
              setPreviewUrl(null);
              setUploadedUrl(null);
              setErrorMessage(null);
            }}
            className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={!selectedFile || status === 'uploading'}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-slate-300 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {status === 'uploading' ? (
              <>
                <UploadIcon className="w-4 h-4 animate-pulse" />
                Uploading...
              </>
            ) : status === 'success' ? (
              <>
                <Check className="w-4 h-4" />
                Uploaded!
              </>
            ) : status === 'error' ? (
              <>
                <X className="w-4 h-4" />
                Failed
              </>
            ) : (
              <>
                <UploadIcon className="w-4 h-4" />
                Upload
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
