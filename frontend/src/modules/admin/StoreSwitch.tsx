import { useState } from 'react';
import { useApp } from '@/core/context';
import { settingsApi } from '@/modules/store/api';
import { confirmDialog } from '@/shared/components/ConfirmDialog';

// Saklar buka/tutup toko yang selalu terlihat di panel admin. Ada konfirmasi sebelum berlaku.
export default function StoreSwitch({ compact = false }: { compact?: boolean }) {
  const { settings, notify, reloadSettings } = useApp();
  const [busy, setBusy] = useState(false);
  const open = settings.storeOpen;
  const flip = async () => {
    if (busy) return;
    const ok = await confirmDialog({
      title: open ? 'Tutup toko' : 'Buka toko',
      message: open ? 'Pelanggan tidak dapat membuat pesanan baru sampai toko dibuka lagi.' : 'Pelanggan dapat membuat pesanan lagi.',
      confirmText: open ? 'Tutup toko' : 'Buka toko',
      danger: open,
    });
    if (!ok) return;
    setBusy(true);
    try { await settingsApi.update({ storeOpen: !open }); await reloadSettings(); notify(open ? 'Toko ditutup.' : 'Toko dibuka.'); }
    catch { notify('Gagal mengubah status toko.', 'error'); }
    finally { setBusy(false); }
  };
  return (
    <button type="button" role="switch" aria-checked={open} aria-label="Status toko" disabled={busy} onClick={() => void flip()}
      className={`store-sw${compact ? ' compact' : ''}${open ? ' on' : ''}`}>
      <span className="store-sw-text">{!compact && <small>Status toko</small>}<b>{open ? 'Buka' : 'Tutup'}</b></span>
      <span className="store-sw-track"><span className="store-sw-knob" /></span>
    </button>
  );
}
