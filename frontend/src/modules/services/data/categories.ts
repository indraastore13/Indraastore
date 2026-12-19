export interface SubCat { key: string; label: string; }

export const SUB_CATS: Record<'joki' | 'fruit', SubCat[]> = {
  joki: [
    { key:'all',            label:'Semua' },
    { key:'joki',           label:'Level' },
    { key:'paketmurah',     label:'Paket Level Murah' },
    { key:'mastery',        label:'Mastery' },
    { key:'raid',           label:'Raid' },
    { key:'bossraid',       label:'Boss Raid' },
    { key:'race',           label:'Race' },
    { key:'material',       label:'Material' },
    { key:'currency',       label:'Currency' },
    { key:'instinct',       label:'Instinct' },
    { key:'fighting style', label:'Fighting Style' },
    { key:'sword',          label:'Sword' },
    { key:'gun',            label:'Gun' },
    { key:'haki resep',     label:'Haki Resep' },
    { key:'v4',             label:'V4' },
    { key:'sea event',      label:'Sea Event' },
    { key:'kitsune event',  label:'Kitsune Event' },
    { key:'dragon event',   label:'Dragon Event' },
    { key:'accesories',     label:'Accessories' },
    { key:'dungeon',        label:'Dungeon' },
  ],
  fruit: [
    { key:'all',       label:'Semua' },
    { key:'mythical',  label:'Mythical' },
    { key:'legendary', label:'Legendary' },
    { key:'rare',      label:'Rare' },
    { key:'fruit magnet', label:'Fruit Magnet' },
    { key:'fruit skin',   label:'Fruit Skin' },
  ],
};

// Nama tampil untuk kategori: yang bawaan memakai labelnya, yang baru (buatan admin) diubah dari kuncinya ("game pass" -> "Game Pass").
export const subLabel = (key: string): string =>
  [...SUB_CATS.joki, ...SUB_CATS.fruit].find(c => c.key === key)?.label ?? key.replace(/\b\w/g, m => m.toUpperCase());
