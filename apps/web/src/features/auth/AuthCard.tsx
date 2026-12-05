import { Card } from '@cinema/ui';

export function AuthCard({ title, description }: { title: string; description: string }) {
  return (
    <Card title={title} className="mx-auto max-w-md">
      <p className="text-sm text-slate-300">{description}</p>
    </Card>
  );
}
