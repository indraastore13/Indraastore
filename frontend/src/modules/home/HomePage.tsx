import type { Testimoni } from '@/modules/testimoni/types';
import './components/home2.css';
import AdPopup from './components/AdPopup';
import AdSlider from './components/AdSlider';
import AppDownloadBanner from './components/AppDownloadBanner';
import HeroSection from './components/HeroSection';
import Highlights from './components/Highlights';
import PromoBanner from './components/PromoBanner';
import HomeFooter from './components/HomeFooter';
import HowItWorks from './components/HowItWorks';
import SectionDivider from './components/SectionDivider';
import TestimonialPreview from './components/TestimonialPreview';
import TrustSection from './components/TrustSection';

interface Props { onOpenTesti: (t: Testimoni) => void; onPhoto: (t: Testimoni) => void; }

export default function HomePage({ onOpenTesti, onPhoto }: Props) {
  return (
    <div className="home">
      <PromoBanner />
      <HeroSection />
      <AdSlider />
      <AdPopup />
      <Highlights />
      <AppDownloadBanner />
      <HowItWorks />
      <SectionDivider />
      <TrustSection />
      <TestimonialPreview onOpen={onOpenTesti} onPhoto={onPhoto} />
      <HomeFooter />
    </div>
  );
}
