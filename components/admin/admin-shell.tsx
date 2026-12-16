'use client';

interface AdminShellProps {
  title: string;
  description?: string;
  children: React.ReactNode;
}

export function AdminShell({ title, description, children }: AdminShellProps) {
  return (
    <div className="web-page min-h-screen min-w-0">
      <main className="web-container mx-auto max-w-7xl px-3 py-5 sm:px-4 sm:py-8">
        <div className="web-section-heading mb-6 sm:mb-8">
          <h1 className="text-2xl font-bold text-foreground sm:text-3xl">{title}</h1>
          {description ? (
            <p className="mt-2 text-sm text-muted-foreground sm:text-base">{description}</p>
          ) : null}
        </div>
        {children}
      </main>
    </div>
  );
}
