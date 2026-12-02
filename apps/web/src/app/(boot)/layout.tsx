import { Loader } from "lucide-react";

interface BootLayoutProps {
  children: React.ReactNode;
}

/** Minimal shell for `/` so login does not flash the empty dashboard sidebar. */
const BootLayout = ({ children }: BootLayoutProps) => {
  return (
    <div className="min-h-screen bg-neutral-100 flex flex-col items-center justify-center gap-3">
      <Loader className="size-6 animate-spin text-muted-foreground" />
      {children}
    </div>
  );
};

export default BootLayout;
