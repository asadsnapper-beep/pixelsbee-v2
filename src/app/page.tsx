import Navbar from "@/components/Navbar";
import Hero from "@/components/Hero";
import PhotoGrid from "@/components/PhotoGrid";
import FeaturedPhotographers from "@/components/FeaturedPhotographers";
import Footer from "@/components/Footer";

export default function Home() {
  return (
    <main className="flex flex-col min-h-screen bg-[#0a0a0a]">
      <Navbar />
      <Hero />
      <PhotoGrid />
      <FeaturedPhotographers />
      <Footer />
    </main>
  );
}
