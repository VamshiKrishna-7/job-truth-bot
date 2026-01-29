import { Shield } from "lucide-react";

const Footer = () => {
  return (
    <footer className="bg-card border-t border-border py-8">
      <div className="container mx-auto px-4">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="bg-primary p-1.5 rounded-md">
              <Shield className="h-4 w-4 text-primary-foreground" />
            </div>
            <span className="font-semibold text-foreground">JobVerify AI</span>
          </div>
          
          <p className="text-sm text-muted-foreground text-center">
            AIML Minor Project — Fake Job Posting Detection System
          </p>
          
          <p className="text-sm text-muted-foreground">
            © {new Date().getFullYear()} Academic Project
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
