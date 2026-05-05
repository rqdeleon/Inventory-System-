import { Package } from "lucide-react";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-svh bg-background flex flex-col items-center justify-center p-6 md:p-10">
      <div className="w-full max-w-sm flex flex-col gap-6">
        <div className="flex flex-col items-center gap-1 text-center">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 bg-primary rounded-lg flex items-center justify-center shadow-sm">
              <Package className="w-5 h-5 text-primary-foreground" />
            </div>
            <span className="text-xl font-bold text-foreground tracking-tight">Inventory</span>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">Inventory Management System</p>
        </div>

        {children}

        <p className="text-center text-xs text-muted-foreground">
          &copy; {new Date().getFullYear()} Inventory App &mdash; All rights reserved.
        </p>
      </div>
    </div>
  );
}
