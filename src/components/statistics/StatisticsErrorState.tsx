import { Button } from '@/components/ui/button';

interface StatisticsErrorStateProps {
  onRetry: () => void;
}

export function StatisticsErrorState({ onRetry }: StatisticsErrorStateProps) {
  return (
    <div
      className="rounded-xl border border-destructive/30 bg-destructive/5 px-6 py-10 text-center"
      role="alert"
    >
      <p className="mb-1 font-semibold">We couldn&apos;t load your statistics.</p>
      <p className="mb-4 text-sm text-muted-foreground">
        Something went wrong on our side. Your data is safe — please try again.
      </p>
      <Button variant="outline" onClick={onRetry}>
        Try again
      </Button>
    </div>
  );
}
