
import { OrderItem, Transaction } from "./models";
import { cariMenuById } from "./menu";

const daftarTransaksi: Transaction[] = [];
let nomorUrut = 1;

// Fungsi bantu untuk membuat format ID transaksi unik dan mencegah duplikasi ID
function generateIdTransaksi(): string {
  let idBaru = "";
  let sudahAda = true;

  while (sudahAda) {
    idBaru = `TRX-${String(nomorUrut).padStart(3, "0")}`;
    nomorUrut++;
    sudahAda = daftarTransaksi.some((trx) => trx.id === idBaru);
  }

  return idBaru;
}

// CREATE: Buat transaksi baru dan hitung pembayaran
export function buatTransaksi(
  pesananInput: { menuId: string; qty: number }[],
  uangBayar: number
): Transaction | null {
  const items: OrderItem[] = [];

  for (const p of pesananInput) {
    const menu = cariMenuById(p.menuId);
    if (!menu || p.qty <= 0) {
      console.log(`Menu ${p.menuId} tidak valid atau jumlah porsi salah.`);
      return null;
    }

    items.push({
      menuId: menu.id,
      nama: menu.nama,
      harga: menu.harga,
      qty: p.qty,
      subtotal: menu.harga * p.qty,
    });
  }

  const totalHarga = items.reduce((sum, item) => sum + item.subtotal, 0);

  if (uangBayar < totalHarga) {
    console.log(`Pembayaran kurang! Total: Rp${totalHarga}, Dibayar: Rp${uangBayar}`);
    return null;
  }

  const transaksiBaru: Transaction = {
    id: generateIdTransaksi(),
    tanggal: new Date().toLocaleString("id-ID"),
    items,
    totalHarga,
    uangBayar,
    kembalian: uangBayar - totalHarga,
    status: "Lunas",
  };

  daftarTransaksi.push(transaksiBaru);
  console.log(`Transaksi ${transaksiBaru.id} berhasil disimpan.`);
  return transaksiBaru;
}

// READ: Tampilkan semua riwayat transaksi
export function lihatSemuaTransaksi(): void {
  console.log("\n=== RIWAYAT TRANSAKSI KANTIN ===");

  if (daftarTransaksi.length === 0) {
    console.log("Belum ada transaksi.");
    return;
  }

  daftarTransaksi.forEach((trx) => {
    console.log(
      `[${trx.id}] ${trx.tanggal} | Total: Rp${trx.totalHarga} | Bayar: Rp${trx.uangBayar} | Kembali: Rp${trx.kembalian} | Status: ${trx.status}`
    );

    trx.items.forEach((item) => {
      console.log(`   - ${item.nama} x${item.qty} = Rp${item.subtotal}`);
    });
  });
}

// READ: Tampilkan detail transaksi berdasarkan ID
export function lihatDetailTransaksiById(idTransaksi: string): Transaction | null {
  const trx = daftarTransaksi.find(
    (t) => t.id.toUpperCase() === idTransaksi.toUpperCase()
  );

  if (!trx) {
    console.log(`Transaksi ${idTransaksi} tidak ditemukan.`);
    return null;
  }

  console.log("\n=== DETAIL TRANSAKSI ===");
  console.log(`ID Transaksi : ${trx.id}`);
  console.log(`Tanggal      : ${trx.tanggal}`);
  console.log(`Status       : ${trx.status}`);
  console.log("--------------------------------");

  trx.items.forEach((item) => {
    console.log(`${item.nama} x${item.qty}`);
    console.log(`Harga        : Rp${item.harga}`);
    console.log(`Subtotal     : Rp${item.subtotal}`);
  });

  console.log("--------------------------------");
  console.log(`Total Harga  : Rp${trx.totalHarga}`);
  console.log(`Uang Bayar   : Rp${trx.uangBayar}`);
  console.log(`Kembalian    : Rp${trx.kembalian}`);

  return trx;
}

// UPDATE: Ubah jumlah porsi pada transaksi yang sudah ada
export function updateJumlahItem(
  idTransaksi: string,
  menuId: string,
  qtyBaru: number
): boolean {
  const trx = daftarTransaksi.find(
    (t) => t.id.toUpperCase() === idTransaksi.trim().toUpperCase()
  );
  if (!trx || qtyBaru <= 0) return false;

  const item = trx.items.find(
    (i) => i.menuId.toUpperCase() === menuId.trim().toUpperCase()
  );
  if (!item) return false;

  // Hitung simulasi total baru sebelum mengubah data
  const totalSementara = trx.items.reduce((sum, i) => {
    if (i.menuId.toUpperCase() === menuId.trim().toUpperCase()) {
      return sum + i.harga * qtyBaru;
    }
    return sum + i.subtotal;
  }, 0);

  // Validasi agar uang bayar awal tetap mencukupi
  if (trx.uangBayar < totalSementara) {
    console.log(
      `Gagal update: Uang bayar awal (Rp${trx.uangBayar}) tidak cukup untuk total baru (Rp${totalSementara}).`
    );
    return false;
  }

  item.qty = qtyBaru;
  item.subtotal = item.harga * qtyBaru;
  trx.totalHarga = totalSementara;
  trx.kembalian = trx.uangBayar - trx.totalHarga;

  console.log(`Transaksi ${trx.id} berhasil diperbarui.`);
  return true;
}

// DELETE: Hapus transaksi berdasarkan ID
export function hapusTransaksi(idTransaksi: string): boolean {
  const index = daftarTransaksi.findIndex(
    (t) => t.id.toUpperCase() === idTransaksi.trim().toUpperCase()
  );

  if (index === -1) {
    console.log(`Transaksi ${idTransaksi} tidak ditemukan.`);
    return false;
  }

  const idTerhapus = daftarTransaksi[index].id;
  daftarTransaksi.splice(index, 1);
  console.log(`Transaksi ${idTerhapus} berhasil dihapus.`);
  return true;
}
// SEARCH + FILTER: Cari transaksi berdasarkan kata kunci (ID / nama item) & filter minimal total
export function cariTransaksiDenganFilter(
  kataKunci: string,
  minimalTotal: number
): Transaction[] {
  const keyword = kataKunci.trim().toLowerCase();
  const minBelanja = isNaN(minimalTotal) || minimalTotal < 0 ? 0 : minimalTotal;

  return daftarTransaksi.filter((trx) => {
    const cocokId = trx.id.toLowerCase().includes(keyword);
    const cocokItem = trx.items.some((item) =>
      item.nama.toLowerCase().includes(keyword)
    );
    const cocokKeyword = keyword === "" || cocokId || cocokItem;
    const cocokTotal = trx.totalHarga >= minBelanja;

    return cocokKeyword && cocokTotal;
  });
}