export interface SampleDataset {
  id: 'cafe_orders' | 'sales_transactions';
  label: string;
  fileName: string;
  encoding: string;
  description: string;
  numericColumn: string;
  categoryColumn: string;
  dateColumn: string;
  csvText: string;
}

export const SAMPLE_DATASETS: SampleDataset[] = [
  {
    id: 'cafe_orders',
    label: 'Pesanan Kafe',
    fileName: 'pesanan_kafe_harian.csv',
    encoding: 'UTF-8',
    description: 'Catatan pesanan minuman & pastry harian dari kasir kafe.',
    numericColumn: 'total_idr',
    categoryColumn: 'category',
    dateColumn: 'order_date',
    csvText: `order_id,order_date,item_name,category,qty,total_idr
ORD-101,2026-11-01,Kopi Susu Gula Aren,Coffee,2,56000
ORD-102,2026-11-01,Matcha Oat Latte,Non-Coffee,1,38000
ORD-103,2026-11-01,Butter Croissant,Pastry,2,54000
ORD-104,2026-11-02,Americano Dingin,Coffee,1,26000
ORD-105,2026-11-02,,Coffee,1,32000
ORD-106,2026-11-02,Almond Tart,Pastry,3,96000
ORD-107,2026-11-03,Caramel Macchiato,Coffee,2,72000
ORD-108,2026-11-03,Hojicha Latte,Non-Coffee,1,39000
ORD-108,2026-11-03,Hojicha Latte,Non-Coffee,1,39000
ORD-109,2026-11-04,Cinnamon Roll,Pastry,2,62000
ORD-110,2026-11-04,Espresso Tonic,Coffee,1,34000
ORD-111,2026-11-04,Paket Catering Kantor (30 Cup),Coffee,30,780000
ORD-112,2026-11-05,Cold Brew Citrus,Coffee,2,68000
ORD-113,2026-11-05,Earl Grey Milk Tea,Non-Coffee,,35000
ORD-114,2026-11-06,Pain au Chocolat,Pastry,2,58000
ORD-115,2026-11-06,Flat White,Coffee,1,33000
ORD-116,2026-11-06,Matcha Oat Latte,Non-Coffee,2,76000
ORD-117,2026-11-07,Kopi Susu Gula Aren,Coffee,2,56000`
  },
  {
    id: 'sales_transactions',
    label: 'Transaksi Penjualan',
    fileName: 'transaksi_penjualan_q4.csv',
    encoding: 'UTF-8',
    description: 'Rekap transaksi ritel multi-cabang dan kanal pemesanan.',
    numericColumn: 'revenue_idr',
    categoryColumn: 'channel',
    dateColumn: 'tx_date',
    csvText: `tx_id;tx_date;branch;channel;units;revenue_idr
TX-401;2026-10-12;Jakarta Selatan;Store;3;450000
TX-402;2026-10-12;Bandung;Online;2;310000
TX-403;2026-10-13;Surabaya;Store;4;580000
TX-404;2026-10-13;Jakarta Selatan;;1;165000
TX-405;2026-10-14;Yogyakarta;Online;2;290000
TX-406;2026-10-14;Bandung;Marketplace;3;420000
TX-407;2026-10-15;Jakarta Pusat;Store;2;340000
TX-407;2026-10-15;Jakarta Pusat;Store;2;340000
TX-408;2026-10-15;Surabaya;Online;5;710000
TX-409;2026-10-16;Bandung;Store;1;185000
TX-410;2026-10-16;Jakarta Selatan;Online;4;610000
TX-411;16/10/2026;Yogyakarta;Marketplace;2;275000
TX-412;2026-10-17;Jakarta Pusat;B2B Grosir;25;4250000
TX-413;2026-10-17;Surabaya;Store;3;460000
TX-414;2026-10-18;Bandung;Online;2;325000
TX-415;2026-10-18;Jakarta Selatan;Marketplace;3;440000
TX-416;2026-10-19;Yogyakarta;Store;1;170000
TX-417;2026-10-19;Jakarta Pusat;Online;;355000`
  }
];
