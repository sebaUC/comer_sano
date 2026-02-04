import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";
import { ContentArea } from "./ContentArea";

interface AppShellProps {
  children: React.ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  return (
    <div className="min-h-screen bg-[--background]">
      <Topbar />
      <Sidebar />
      <ContentArea>{children}</ContentArea>
    </div>
  );
}
