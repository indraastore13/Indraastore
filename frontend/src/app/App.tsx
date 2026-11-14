import { useEffect, useState } from 'react';
import { AppCtx } from '@/core/context';
import { installAntiInspect } from '@/core/lib/antiInspect';
import { installReveal } from '@/core/lib/reveal';
import type { Page } from '@/core/types';
import { useCart } from '@/modules/cart/useCart';
import { useCheckout } from '@/modules/cart/useCheckout';
import TestiDetail from '@/modules/testimoni/components/TestiDetail';
import type { Testimoni } from '@/modules/testimoni/types';
import Modal from '@/shared/components/Modal';
import IntroSplash from '@/shared/components/IntroSplash';
import Navbar from '@/shared/components/Navbar';
import Notification from '@/shared/components/Notification';
import PageRouter from './PageRouter';
import { useAuth } from './hooks/useAuth';
import { useNotice } from './hooks/useNotice';
import { useStoreSettings } from './hooks/useStoreSettings';

export default function App() {
  const [page, setPage] = useState<Page>('home');
  const [testi, setTesti] = useState<Testimoni | null>(null);
  const [photo, setPhoto] = useState<Testimoni | null>(null);

  const { notice, notify } = useNotice();
  const { user, isAdmin, login, register, verifyEmail, resendCode, forgotPassword, resetPassword, logout } = useAuth(notify, setPage);
  const { settings, services, reloadSettings } = useStoreSettings();
  const cart = useCart({ user, services, settings, notify, navigate: setPage });
  const checkout = useCheckout({ items: cart.items, settings, notify, navigate: setPage, clear: cart.clear });

  useEffect(() => installAntiInspect(), []);
  useEffect(() => installReveal(), []);
  useEffect(() => { window.scrollTo({ top: 0 }); }, [page]);

  const needsUser = (page === 'cart' || page === 'orders') && !user;
  const view: Page = page === 'admin' && !isAdmin ? 'home' : needsUser ? 'auth' : page;

  return (
    <AppCtx.Provider value={{ user, isAdmin, settings, services, navigate: setPage, notify, reloadSettings }}>
      <IntroSplash />
      <Notification {...notice} />
      {view !== 'auth' && view !== 'admin' && <Navbar cartCount={cart.count} onLogout={logout} />}
      <div key={view} className="page-fade">
      <PageRouter view={view} cartItems={cart.items} onAddToCart={cart.add} onRemoveFromCart={cart.remove} onCheckout={checkout}
        onLogin={login} onRegister={register} onVerify={verifyEmail} onResend={resendCode} onForgot={forgotPassword} onReset={resetPassword} onLogout={logout} onBackHome={() => setPage('home')} onOpenTesti={setTesti} onPhoto={setPhoto} />
      </div>
      <TestiDetail t={testi} onClose={() => setTesti(null)} onPhoto={setPhoto} />
      <Modal open={!!photo} onClose={() => setPhoto(null)} className="modal-photo">
        {photo && <img src={photo.foto} alt={`Foto dari ${photo.nama}`} />}
      </Modal>
    </AppCtx.Provider>
  );
}
