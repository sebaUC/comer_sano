interface ContentAreaProps {
  children: React.ReactNode;
}

export function ContentArea({ children }: ContentAreaProps) {
  return (
    <main className="ml-[--sidebar-width] pt-[--topbar-height] min-h-screen bg-[--background]">
      <div className="max-w-content mx-auto px-8 py-8">
        {children}
      </div>
    </main>
  );
}
