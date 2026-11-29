import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Link } from 'react-router-dom';
import type { RepositoryStatus, Repository } from '../mock';

interface RecentRepositoriesProps {
  repositories: Repository[];
}

export function RecentRepositories({ repositories }: RecentRepositoriesProps) {
  const getStatusBadgeVariant = (status: RepositoryStatus) => {
    switch (status) {
      case 'Healthy':
        return 'default';
      case 'Warning':
        return 'secondary';
      case 'Critical':
        return 'destructive';
      case 'Analyzing':
        return 'info';
      case 'Pending':
        return 'outline';
      default:
        return 'secondary';
    }
  };

  const getScoreColor = (score: number | null, status: RepositoryStatus) => {
    if (status === 'Analyzing' || status === 'Pending' || score == null) return 'text-muted-foreground';
    if (score >= 80) return 'text-emerald-600';
    if (score >= 50) return 'text-amber-600';
    return 'text-destructive';
  };

  return (
    <Card className="col-span-1 lg:col-span-2">
      <CardHeader>
        <CardTitle>Recent Repositories</CardTitle>
        <CardDescription>Latest codebases analyzed by PrepLens.</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto rounded-md border border-muted/50">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/30">
                <TableHead>Repository Name</TableHead>
                <TableHead>Language</TableHead>
                <TableHead>Last Analysis</TableHead>
                <TableHead className="text-right">Score</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {repositories.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-sm text-muted-foreground py-8">
                    No repositories connected yet. Add a GitHub repository or upload a local zip archive to start.
                  </TableCell>
                </TableRow>
              ) : (
                repositories.map((repo: Repository) => (
                  <TableRow key={repo.id}>
                    <TableCell className="font-medium">
                      <Link to={`/repositories/${repo.id}`} className="hover:underline text-brand-navy">
                        {repo.name}
                      </Link>
                    </TableCell>
                    <TableCell className={repo.language === 'Unknown' || repo.language === 'Not Detected' ? 'text-muted-foreground italic text-xs' : ''}>
                      {repo.language}
                    </TableCell>
                    <TableCell className="text-muted-foreground">{repo.lastAnalysis}</TableCell>
                    <TableCell className={`text-right font-semibold ${getScoreColor(repo.score, repo.status)}`}>
                      {repo.status === 'Analyzing' || repo.status === 'Pending' || repo.score == null ? '-' : repo.score}
                    </TableCell>
                    <TableCell>
                      <Badge variant={getStatusBadgeVariant(repo.status)}>
                        {repo.status}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
