import { useCallback, useEffect, useRef, useState } from 'react';
import { AppCtx } from '@/core/context';
import { installReveal } from '@/core/lib/reveal';
import { clearReturnTo, rememberReturnTo } from '@/core/lib/returnTo';
import { PATHS, accountIdFromPath, accountPath, pageFromPath } from '@/core/lib/routes';
import { initPush, isNative, registerPush } from '@/core/native/push';
import { applySeo } from '@/core/lib/seo';
import type { Page } from '@/core/types';
import { useCart } from '@/modules/cart/useCart';
import { useCheckout } from '@/modules/cart/useCheckout';
import TestiDetail from '@/modules/testimoni/components/TestiDetail';
import type { Testimoni } from '@/modules/testimoni/types';
import Modal from '@/shared/components/Modal';
import IntroSplash from '@/shared/components/IntroSplash';
import BottomNav from '@/shared/components/BottomNav';
import FloatingWa from '@/shared/components/FloatingWa';
import Navbar from '@/shared/components/Navbar';
import Notification from '@/shared/components/Notification';
import PageRouter from './PageRouter';
import { useAuth } from './hooks/useAuth';
import { useNotice } from './hooks/useNotice';
import { useStoreSettings } from './hooks/useStoreSettings';
import ConfirmHost from '@/shared/components/ConfirmDialog';
import NotifPrompt from '@/shared/components/NotifPrompt';
import UpdatePrompt from '@/shared/components/UpdatePrompt';

export default function App() {
  // Alamat (/layanan, /akun, ...) mengikuti halaman: dibaca saat dibuka, diperbarui saat pindah, dan tombol Kembali browser berfungsi.
  const [page, setPageState] = useState<Page>(() => pageFromPath(window.location.pathname));
  // Detail akun punya alamat sendiri (/akun/<id>) tetapi tetap tampil sebagai dialog di atas daftar akun.
  const [accountId, setAccountId] = useState<string | null>(() => accountIdFromPath(window.location.pathname));
  // true bila entri /akun/<id> di riwayat dibuat oleh aplikasi (klik kartu), bukan dari link langsung: menutup detail = mundur satu langkah.
  const accountPushed = useRef(false);
  const setPage = useCallback((p: Page) => {
    // Menuju halaman Masuk: ingat halaman asal agar setelah login pengguna kembali ke sana, bukan ke Beranda.
    if (p === 'auth') { const from = pageFromPath(window.location.pathname); if (from !== 'auth') rememberReturnTo(from); }
    else clearReturnTo();
    setPageState(p);
    setAccountId(null);
    accountPushed.current = false;
    if (window.location.pathname !== PATHS[p]) window.history.pushState(null, '', PATHS[p]);
  }, []);
  const openAccount = useCallback((id: string) => {
    const path = accountPath(id);
    if (window.location.pathname !== path) { window.history.pushState(null, '', path); accountPushed.current = true; }
    setPageState('accounts');
    setAccountId(id);
  }, []);
  const closeAccount = useCallback((replace = false) => {
    setAccountId(null);
    if (!accountIdFromPath(window.location.pathname)) return;
    if (!replace && accountPushed.current) window.history.back(); // popstate memperbarui halaman
    else window.history.replaceState(null, '', PATHS.accounts);
    accountPushed.current = false;
  }, []);
  useEffect(() => {
    const onPop = () => { setPageState(pageFromPath(window.location.pathname)); setAccountId(accountIdFromPath(window.location.pathname)); };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);
  const [testi, setTesti] = useState<Testimoni | null>(null);
  const [photo, setPhoto] = useState<Testimoni | null>(null);

  const { notice, notify } = useNotice();
  const { user, ready, isAdmin, login, register, verifyEmail, resendCode, forgotPassword, resetPassword, updateProfile, changePassword, logout } = useAuth(notify, setPage);
  const { settings, services, reloadSettings } = useStoreSettings();
  const cart = useCart({ user, services, settings, notify, navigate: setPage });
  const checkout = useCheckout({ items: cart.items, settings, notify, navigate: setPage, clear: cart.clear });

  // "Pesan lagi" di riwayat pesanan: masukkan layanan yang sama ke keranjang (harga terbaru), lalu buka keranjang.
  const reorder = (serviceId: number, qty = 1) => {
    const svc = services.find(s => s.id === serviceId);
    if (!svc) { notify('Layanan ini sudah tidak tersedia.', 'error'); return; }
    if (svc.badge === 'Stok Habis') { notify('Stok sedang habis.', 'error'); return; }
    if (!settings.storeOpen) { notify('Toko sedang tutup.', 'error'); return; }
    cart.add(serviceId, qty);
    setPage('cart');
  };

  // Aplikasi Android: pasang pendengar push sekali; daftarkan token setiap ada pengguna login / sesi pulih.
  useEffect(() => { initPush((title, body) => notify(body ? `${title}: ${body}` : title), (r) => setPage(pageFromPath(r))); }, [notify, setPage]);
  useEffect(() => {
    if (!user || !isNative()) return;
    void registerPush().then(ok => { if (!ok) notify('Izinkan notifikasi di pengaturan ponsel agar info pesanan masuk.', 'error'); });
  }, [user?.uid]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => installReveal(), []);
  useEffect(() => { window.scrollTo({ top: 0 }); }, [page]);

  const needsUser = (page === 'cart' || page === 'orders' || page === 'profile' || page === 'admin') && !user;
  const view: Page = needsUser ? 'auth' : page === 'admin' && !isAdmin ? 'home' : page;
  // Halaman pribadi dibuka langsung saat belum login (mis. /keranjang): ingat tujuannya untuk setelah login.
  useEffect(() => { if (ready && needsUser) rememberReturnTo(page); }, [ready, needsUser, page]);
  const checkingSession = !ready && (page === 'cart' || page === 'orders' || page === 'profile' || page === 'admin');

  useEffect(() => { applySeo(view); }, [view]);
  // Menu bawah (HP) dan tombol WhatsApp tampil di halaman publik; tidak di Masuk dan Admin.
  const showChrome = view !== 'auth' && view !== 'admin';
  useEffect(() => {
    document.body.classList.toggle('has-bottomnav', showChrome);
    return () => document.body.classList.remove('has-bottomnav');
  }, [showChrome]);

  return (
    <AppCtx.Provider value={{ user, isAdmin, settings, services, navigate: setPage, notify, reloadSettings, accountId, openAccount, closeAccount }}>
      <IntroSplash />
      <Notification {...notice} />
      <ConfirmHost />
      <UpdatePrompt />
      <NotifPrompt />
      {showChrome && <Navbar cartCount={cart.count} onLogout={logout} />}
      {showChrome && <BottomNav view={view} cartCount={cart.count} />}
      {showChrome && <FloatingWa />}
      <div key={view} className="page-fade">
      {!checkingSession && <PageRouter view={view} cartItems={cart.items} onAddToCart={cart.add} onRemoveFromCart={cart.remove} onSetCartQty={cart.setQty} onCheckout={checkout} onReorder={reorder}
        onLogin={login} onRegister={register} onVerify={verifyEmail} onResend={resendCode} onForgot={forgotPassword} onReset={resetPassword} onUpdateProfile={updateProfile} onChangePassword={changePassword} onLogout={logout} onBackHome={() => setPage('home')} onOpenTesti={setTesti} onPhoto={setPhoto} />}
      </div>
      <TestiDetail t={testi} onClose={() => setTesti(null)} onPhoto={setPhoto} />
      <Modal open={!!photo} onClose={() => setPhoto(null)} className="modal-photo" label="Foto testimoni">
        {photo && <img src={photo.foto} alt={`Foto dari ${photo.nama}`} />}
      </Modal>
    </AppCtx.Provider>
  );
}
