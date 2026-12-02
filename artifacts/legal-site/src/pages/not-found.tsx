import { Helmet } from "react-helmet-async";
import { Link } from "wouter";
import { AlertCircle } from "lucide-react";

import { useLanguage } from "@/contexts/LanguageContext";

export default function NotFound() {
  const { isRTL } = useLanguage();
  const message = isRTL ? "لم نعثر على الصفحة المطلوبة." : "The page you are looking for could not be found.";
  return (
    <div className="counselo-editorial-page utility-page min-h-screen w-full flex items-center justify-center bg-background">
      <Helmet>
        <title>404 — Page Not Found | CounselO Legal</title>
        <meta name="robots" content="noindex, nofollow" />
        <meta name="description" content={message} />
      </Helmet>
      <div className="w-full max-w-md mx-4 bg-card border border-border p-8 text-center">
        <div className="flex items-center justify-center gap-3 mb-6">
          <AlertCircle className="h-10 w-10 text-destructive" />
          <h1 className="text-3xl font-serif font-bold text-foreground">404</h1>
        </div>
        <p className="text-muted-foreground mb-6">
          {message}
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link href={isRTL ? "/ar" : "/"} className="inline-block bg-primary text-white px-6 py-2.5 text-sm font-semibold hover:bg-primary/90">
            {isRTL ? "العودة إلى الرئيسية" : "Return to the homepage"}
          </Link>
        </div>
      </div>
    </div>
  );
}
