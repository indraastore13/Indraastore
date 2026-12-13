import { lazy, Suspense } from 'react';
import type { Page } from '@/core/types';
import type { LoginResult } from '@/app/hooks/useAuth';
import type { PendingVerification, RegisterInput } from '@/modules/auth/types';
import type { Testimoni } from '@/modules/testimoni/types';
import type { Creds } from '@/modules/orders/types';
import AccountsPage from '@/modules/accounts/AccountsPage';
// Panel admin dimuat hanya saat dibuka, supaya pengunjung biasa tidak ikut mengunduhnya.
const AdminPage = lazy(() => import('@/modules/admin/AdminPage'));
import AuthPage from '@/modules/auth/AuthPage';
import CartPage from '@/modules/cart/CartPage';
import type { CartItem } from '@/modules/cart/useCart';
import DownloadPage from '@/modules/download/DownloadPage';
import HelpPage from '@/modules/help/HelpPage';
import HomePage from '@/modules/home/HomePage';
import LegalPage from '@/modules/legal/LegalPage';
import OrdersPage from '@/modules/orders/OrdersPage';
import ProfilePage from '@/modules/profile/ProfilePage';
import SellPage from '@/modules/sell/SellPage';
import ServicesPage from '@/modules/services/ServicesPage';
import TestimoniPage from '@/modules/testimoni/TestimoniPage';

interface Props {
  view: Page;
  cartItems: CartItem[];
  onAddToCart: (id: number) => void;
  onReorder: (serviceId: number, qty: number) => void;
  onRemoveFromCart: (id: number) => void;
  onSetCartQty: (id: number, qty: number) => void;
  onCheckout: (ingame: string, note: string, promo?: string, creds?: Creds) => Promise<void>;
  onLogin: (email: string, password: string, captcha?: string) => Promise<LoginResult>;
  onRegister: (p: RegisterInput) => Promise<PendingVerification | null>;
  onVerify: (email: string, code: string, ticket: string) => Promise<boolean>;
  onResend: (email: string, ticket: string) => Promise<number | null>;
  onForgot: (email: string, captcha?: string) => Promise<number | null>;
  onReset: (email: string, code: string, password: string) => Promise<boolean>;
  onUpdateProfile: (username: string, ingame: string) => Promise<boolean>;
  onChangePassword: (oldPassword: string, newPassword: string) => Promise<boolean>;
  onLogout: () => void;
  onBackHome: () => void;
  onOpenTesti: (t: Testimoni) => void;
  onPhoto: (t: Testimoni) => void;
}

export default function PageRouter(p: Props) {
  switch (p.view) {
    case 'home': return <HomePage onOpenTesti={p.onOpenTesti} onPhoto={p.onPhoto} />;
    case 'services': return <ServicesPage onAdd={p.onAddToCart} />;
    case 'accounts': return <AccountsPage />;
    case 'sell': return <SellPage />;
    case 'help': return <HelpPage />;
    case 'legal': return <LegalPage />;
    case 'download': return <DownloadPage />;
    case 'profile': return <ProfilePage onUpdateProfile={p.onUpdateProfile} onChangePassword={p.onChangePassword} />;
    case 'testimoni': return <TestimoniPage onOpen={p.onOpenTesti} onPhoto={p.onPhoto} />;
    case 'orders': return <OrdersPage onReorder={p.onReorder} />;
    case 'cart': return <CartPage items={p.cartItems} onRemove={p.onRemoveFromCart} onSetQty={p.onSetCartQty} onCheckout={p.onCheckout} />;
    case 'auth': return <AuthPage onLogin={p.onLogin} onRegister={p.onRegister} onVerify={p.onVerify} onResend={p.onResend} onForgot={p.onForgot} onReset={p.onReset} onBack={p.onBackHome} />;
    case 'admin': return <Suspense fallback={null}><AdminPage onLogout={p.onLogout} /></Suspense>;
  }
}
