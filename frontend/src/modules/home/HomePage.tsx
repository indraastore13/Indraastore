import type { Testimoni } from '@/modules/testimoni/types';
import HeroSection from './components/HeroSection';
import HomeFooter from './components/HomeFooter';
import HowItWorks from './components/HowItWorks';
import TestimonialPreview from './components/TestimonialPreview';
import TrustSection from './components/TrustSection';

interface Props { onOpenTesti: (t: Testimoni) => void; onPhoto: (t: Testimoni) => void; }

export default function HomePage({ onOpenTesti, onPhoto }: Props) {
  return (
    <>
      <HeroSection />
      <HowItWorks />
      <TrustSection />
      <TestimonialPreview onOpen={onOpenTesti} onPhoto={onPhoto} />
      <HomeFooter />
    </>
  );
}
