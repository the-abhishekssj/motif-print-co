import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/Button';

export default function NotFoundPage() {
  return (
    <main className="mx-auto flex flex-1 max-w-studio flex-col items-center justify-center px-gutter py-section text-center">
      <span className="text-sm text-ink-muted">404</span>
      <h1 className="mt-3 font-display text-display-lg font-medium text-ink">
        This print entry does not exist.
      </h1>
      <p className="mt-3 max-w-prose-studio text-sm text-ink-secondary">
        The item may have been archived or renamed in the studio catalog. Return
        to browse active print formats and 3D previews.
      </p>
      <Button variant="primary" size="lg" className="mt-8" asChild>
        <Link href="/">
          <ArrowLeft className="h-4 w-4" />
          Return to Collection
        </Link>
      </Button>
    </main>
  );
}
