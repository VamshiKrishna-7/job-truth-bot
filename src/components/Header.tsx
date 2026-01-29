import { Shield } from "lucide-react";

const Header = () => {
  return (
    <header className="bg-card border-b border-border sticky top-0 z-50">
      <div className="container mx-auto px-4 py-4">
        <div className="flex items-center gap-3">
          <div className="bg-primary p-2 rounded-lg">
            <Shield className="h-6 w-6 text-primary-foreground" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-foreground">JobVerify AI</h1>
            <p className="text-xs text-muted-foreground">Fake Job Detection System</p>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
