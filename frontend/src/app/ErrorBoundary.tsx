import { Component, type ErrorInfo, type ReactNode } from 'react';

// Pengaman: kalau ada galat saat menampilkan halaman, tampilkan pesan (bukan layar putih kosong).
export default class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) { return { error }; }
  componentDidCatch(error: Error, info: ErrorInfo) { console.error('Galat tampilan:', error, info.componentStack); }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div style={{ maxWidth: 520, margin: '15vh auto', padding: 24, fontFamily: 'system-ui, sans-serif', textAlign: 'center' }}>
        <h2 style={{ margin: '0 0 8px' }}>Halaman gagal dimuat</h2>
        <p style={{ margin: '0 0 16px', color: '#555' }}>Terjadi kesalahan saat menampilkan situs web. Coba muat ulang halaman; jika masalah berlanjut, hubungi admin.</p>
        <pre style={{ textAlign: 'left', whiteSpace: 'pre-wrap', background: '#f1f3f8', padding: 12, borderRadius: 8, fontSize: 12 }}>{String(this.state.error.message)}</pre>
        <button type="button" onClick={() => location.reload()} style={{ marginTop: 12, padding: '10px 20px', borderRadius: 8, border: 0, background: '#2563eb', color: '#fff', cursor: 'pointer' }}>Muat ulang</button>
      </div>
    );
  }
}
