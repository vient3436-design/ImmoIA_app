import { Helmet } from "react-helmet-async";
import Navbar from "@/components/Navbar";
import HeroSection from "@/components/HeroSection";
import FeaturedProperties from "@/components/FeaturedProperties";
import HowItWorks from "@/components/HowItWorks";
import Testimonials from "@/components/Testimonials";
import TrustSection from "@/components/TrustSection";
import CTASection from "@/components/CTASection";
import Footer from "@/components/Footer";

const Index = () => {
  return (
    <>
      <Helmet>
        <title>ImmoIA - Trouvez votre logement idéal en Afrique | Plateforme immobilière intelligente</title>
        <meta 
          name="description" 
          content="ImmoIA est la plateforme immobilière intelligente pour trouver votre logement en Afrique. Location, colocation, vente - notre IA vous aide à trouver le bien parfait." 
        />
        <meta name="keywords" content="immobilier, location, appartement, maison, Cameroun, Yaoundé, Douala, logement, colocation, IA" />
        <link rel="canonical" href="https://immoia.com" />
        
        {/* Open Graph */}
        <meta property="og:title" content="ImmoIA - Plateforme immobilière intelligente en Afrique" />
        <meta property="og:description" content="Trouvez votre logement idéal grâce à notre IA. Location, colocation, vente - des milliers d'annonces vérifiées." />
        <meta property="og:type" content="website" />
        <meta property="og:url" content="https://immoia.com" />
        
        {/* Twitter */}
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="ImmoIA - Plateforme immobilière intelligente" />
        <meta name="twitter:description" content="Trouvez votre logement idéal grâce à notre IA." />
      </Helmet>

      <main className="min-h-screen bg-background">
        <Navbar />
        <HeroSection />
        <FeaturedProperties />
        <HowItWorks />
        <Testimonials />
        <TrustSection />
        <CTASection />
        <Footer />
      </main>
    </>
  );
};

export default Index;
