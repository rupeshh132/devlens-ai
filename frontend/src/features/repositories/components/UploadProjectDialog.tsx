import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { repositoryApi } from '../services/repository.api';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { UploadCloud, FileArchive, X } from 'lucide-react';
import { getApiErrorMessage } from '@/utils/apiError';
import { useNavigate } from 'react-router-dom';

interface UploadProjectDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function UploadProjectDialog({ open, onOpenChange }: UploadProjectDialogProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [projectName, setProjectName] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const resetForm = () => {
    setSelectedFile(null);
    setProjectName('');
  };

  const handleClose = (nextOpen: boolean) => {
    if (!nextOpen && !isUploading) {
      resetForm();
    }
    onOpenChange(nextOpen);
  };

  const handleFileChange = (file: File | undefined) => {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.zip')) {
      toast.error('Please select a .zip archive file');
      return;
    }
    if (file.size > 50 * 1024 * 1024) {
      toast.error('Archive must be 50MB or smaller');
      return;
    }
    setSelectedFile(file);
    if (!projectName.trim()) {
      setProjectName(file.name.replace(/\.zip$/i, ''));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      toast.error('Please choose a .zip file to upload');
      return;
    }

    setIsUploading(true);
    try {
      const created = await repositoryApi.uploadArchive(selectedFile, projectName);
      queryClient.invalidateQueries({ queryKey: ['repositories'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
      toast.success(`Uploaded "${created.name}" successfully!`);
      resetForm();
      onOpenChange(false);
      if (created.id) {
        navigate(`/repositories/${created.id}`);
      }
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err, 'Failed to upload archive'));
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[460px]">
        <DialogHeader>
          <DialogTitle>Upload Local Project (.zip)</DialogTitle>
          <DialogDescription>
            Upload a zipped codebase (max 50MB) to run security & quality analysis without pushing to GitHub.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <label htmlFor="upload-project-name" className="text-sm font-medium">
              Project Name
            </label>
            <input
              id="upload-project-name"
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              placeholder="my-local-service"
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium block">Code Archive (.zip)</label>
            {selectedFile ? (
              <div className="flex items-center justify-between p-3 rounded-lg border border-border bg-muted/40">
                <div className="flex items-center gap-2.5 min-w-0">
                  <FileArchive className="h-5 w-5 text-primary shrink-0" />
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{selectedFile.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB
                    </p>
                  </div>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  disabled={isUploading}
                  onClick={() => setSelectedFile(null)}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            ) : (
              <label className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-muted-foreground/30 p-6 cursor-pointer hover:border-primary/60 hover:bg-muted/30 transition-colors">
                <UploadCloud className="h-8 w-8 text-muted-foreground mb-2" />
                <span className="text-sm font-medium text-foreground">Click to choose .zip archive</span>
                <span className="text-xs text-muted-foreground mt-1">
                  node_modules, .git, target, dist are skipped automatically
                </span>
                <input
                  type="file"
                  accept=".zip,application/zip"
                  className="hidden"
                  onChange={(e) => handleFileChange(e.target.files?.[0])}
                />
              </label>
            )}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => handleClose(false)}
              disabled={isUploading}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isUploading || !selectedFile}>
              {isUploading ? 'Uploading...' : 'Upload Project'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
