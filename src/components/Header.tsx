import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Shield, LogOut, History, User } from "lucide-react";

const Header = () => {
  const { user, signOut, loading } = useAuth();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await signOut();
    navigate("/");
  };

  return (
    <header className="bg-card border-b border-border sticky top-0 z-50">
      <div className="container mx-auto px-4 py-4">
        <div className="flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3 hover:opacity-80 transition-opacity">
            <div className="bg-primary p-2 rounded-lg">
              <Shield className="h-6 w-6 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-foreground">JobVerify AI</h1>
              <p className="text-xs text-muted-foreground">Fake Job Detection System</p>
            </div>
          </Link>

          <nav className="flex items-center gap-3">
            {!loading && (
              <>
                {user ? (
                  <>
                    <Button variant="ghost" size="sm" onClick={() => navigate("/dashboard")}>
                      <History className="mr-2 h-4 w-4" />
                      History
                    </Button>
                    <div className="flex items-center gap-2 px-3 py-1 bg-muted rounded-full">
                      <User className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm text-foreground truncate max-w-[150px]">
                        {user.email}
                      </span>
                    </div>
                    <Button variant="outline" size="sm" onClick={handleSignOut}>
                      <LogOut className="mr-2 h-4 w-4" />
                      Sign Out
                    </Button>
                  </>
                ) : (
                  <>
                    <Button variant="ghost" size="sm" onClick={() => navigate("/auth")}>
                      Sign In
                    </Button>
                    <Button size="sm" onClick={() => navigate("/auth")}>
                      Get Started
                    </Button>
                  </>
                )}
              </>
            )}
          </nav>
        </div>
      </div>
    </header>
  );
};

export default Header;
