// Kunci scroll halaman dengan penghitung, supaya beberapa dialog yang terbuka bersamaan
// (mis. Modal lalu ConfirmDialog di atasnya) tidak saling membuka kunci terlalu cepat.
let count = 0;

export function lockScroll(): void {
  if (count++ === 0) document.body.classList.add('scroll-locked');
}

export function unlockScroll(): void {
  if (count > 0 && --count === 0) document.body.classList.remove('scroll-locked');
}
