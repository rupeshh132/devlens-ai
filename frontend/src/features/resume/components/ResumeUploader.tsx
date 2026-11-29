import React, { useState } from 'react';
import { Upload, FileText, CheckCircle, AlertCircle, X } from 'lucide-react';
import { Button } from '../../../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../components/ui/card';
import { uploadResume } from '../api/resumeApi';
import type { Resume } from '../types';
import { useQueryClient } from '@tanstack/react-query';

const MAX_RESUME_BYTES = 5 * 1024 * 1024;
const DOCX_MIME = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

interface ResumeUploaderProps {
  onUploadSuccess: (resume: Resume) => void;
}

export const ResumeUploader: React.FC<ResumeUploaderProps> = ({ onUploadSuccess }) => {
  const [file, setFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const queryClient = useQueryClient();

  const validateAndSelectFile = (selectedFile: File | undefined) => {
    if (!selectedFile) return;
    const lowerName = selectedFile.name.toLowerCase();
    const validMime = selectedFile.type === 'application/pdf' || selectedFile.type === DOCX_MIME;
    const validExt = lowerName.endsWith('.pdf') || lowerName.endsWith('.docx');

    if (!validMime && !validExt) {
      setFile(null);
      setError('Please upload a PDF or DOCX file.');
      return;
    }
    if (selectedFile.size > MAX_RESUME_BYTES) {
      setFile(null);
      setError('File exceeds maximum allowed size of 5MB.');
      return;
    }
    setFile(selectedFile);
    setError(null);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    validateAndSelectFile(e.target.files?.[0]);
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    validateAndSelectFile(e.dataTransfer.files?.[0]);
  };

  const handleUpload = async () => {
    if (!file) return;

    setIsUploading(true);
    setError(null);

    try {
      const resume = await uploadResume(file);
      onUploadSuccess(resume);
      setFile(null);
      queryClient.invalidateQueries({ queryKey: ['currentUser'] });
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string, error?: string }; status?: number }; message?: string };
      
      if (error.response?.status === 429) {
        setError("AI Rate Limit reached. Please try again in a few minutes.");
      } else {
        setError(error.response?.data?.message || error.response?.data?.error || error.message || 'Upload failed');
      }
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <Card className="w-full max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle>Upload Resume</CardTitle>
        <CardDescription>
          Upload your latest resume (PDF or DOCX) to get an ATS score, improvement tips, and GitHub stack matching.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div 
          className={`border-2 border-dashed rounded-2xl p-12 flex flex-col items-center justify-center text-center cursor-pointer transition-colors ${
            isDragging ? 'border-primary bg-primary/5' : 'border-border hover:bg-black/5 dark:hover:bg-white/5'
          }`}
          onClick={() => document.getElementById('resume-upload-input')?.click()}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >
          <Upload className="h-12 w-12 text-muted-foreground mb-4" />
          <h3 className="text-xl font-semibold tracking-tight">Click to browse or drag and drop</h3>
          <p className="text-sm text-muted-foreground mt-2">PDF or DOCX (MAX. 5MB)</p>
          <input 
            id="resume-upload-input" 
            type="file" 
            accept=".pdf,.docx" 
            className="hidden" 
            onChange={handleFileChange}
          />
        </div>

        {file && (
          <div className="flex items-center justify-between p-4 bg-primary/5 rounded-lg border border-primary/20">
            <div className="flex items-center space-x-3">
              <FileText className="h-6 w-6 text-primary" />
              <div>
                <p className="text-sm font-medium">{file.name}</p>
                <p className="text-xs text-gray-500">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-green-500" />
              <button
                type="button"
                onClick={() => setFile(null)}
                disabled={isUploading}
                className="text-muted-foreground hover:text-destructive p-1"
                title="Remove file"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {error && (
          <div className="flex items-center space-x-2 text-red-500 text-sm p-3 bg-red-50 dark:bg-red-900/20 rounded-md">
            <AlertCircle className="h-4 w-4" />
            <span>{error}</span>
          </div>
        )}

        <Button 
          className="w-full" 
          disabled={!file || isUploading} 
          onClick={handleUpload}
        >
          {isUploading ? 'Parsing & Analyzing...' : 'Upload & Analyze Resume'}
        </Button>
      </CardContent>
    </Card>
  );
};
