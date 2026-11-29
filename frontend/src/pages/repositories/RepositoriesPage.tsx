import { RepositoryList } from '@/features/repositories/components/RepositoryList';
import { Button } from '@/components/ui/button';
import { Plus, UploadCloud } from 'lucide-react';
import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { RepositoryFormDialog } from '@/features/repositories/components/RepositoryFormDialog';
import { UploadProjectDialog } from '@/features/repositories/components/UploadProjectDialog';

export function RepositoriesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isUploadOpen, setIsUploadOpen] = useState(false);

  useEffect(() => {
    if (searchParams.get('upload') === 'true') {
      setIsUploadOpen(true);
      const next = new URLSearchParams(searchParams);
      next.delete('upload');
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-3xl md:text-4xl font-serif tracking-tight text-brand-navy">Repositories</h1>
          </div>
          <p className="text-muted-foreground mt-1">
            Manage and analyze your connected codebases or local archives.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => setIsUploadOpen(true)}>
            <UploadCloud className="h-4 w-4 mr-2" />
            Upload Archive (.zip)
          </Button>
          <Button onClick={() => setIsAddOpen(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Add Repository
          </Button>
        </div>
      </div>
      
      <RepositoryList />
      <RepositoryFormDialog open={isAddOpen} onOpenChange={setIsAddOpen} />
      <UploadProjectDialog open={isUploadOpen} onOpenChange={setIsUploadOpen} />
    </div>
  );
}
