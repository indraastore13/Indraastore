import type { Page } from '@/core/types';
import type { RegisterInput } from '@/modules/auth/types';
import type { Testimoni } from '@/modules/testimoni/types';
import type { Service } from '@/modules/services/types';
import AccountsPage from '@/modules/accounts/AccountsPage';
import AdminPage from '@/modules/admin/AdminPage';
import AuthPage from '@/modules/auth/AuthPage';
import CartPage from '@/modules/cart/CartPage';
import HomePage from '@/modules/home/HomePage';
import OrdersPage from '@/modules/orders/OrdersPage';
import ServicesPage from '@/modules/services/ServicesPage';
import TestimoniPage from '@/modules/testimoni/TestimoniPage';

interface Props {
  view: Page;
  cartItems: Service[];
  onAddToCart: (id: number) => void;
  onRemoveFromCart: (id: number) => void;
  onCheckout: (ingame: string, note: string) => Promise<void>;
  onLogin: (email: string, password: string) => Promise<void>;
  onRegister: (p: RegisterInput) => Promise<void>;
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
    case 'testimoni': return <TestimoniPage onOpen={p.onOpenTesti} onPhoto={p.onPhoto} />;
    case 'orders': return <OrdersPage />;
    case 'cart': return <CartPage items={p.cartItems} onRemove={p.onRemoveFromCart} onCheckout={p.onCheckout} />;
    case 'auth': return <AuthPage onLogin={p.onLogin} onRegister={p.onRegister} onBack={p.onBackHome} />;
    case 'admin': return <AdminPage onLogout={p.onLogout} />;
  }
}
