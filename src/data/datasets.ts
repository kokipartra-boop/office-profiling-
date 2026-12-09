export interface DatasetFileEntry {
  fileName: string;
  tableName: string;
  encoding: string;
  csvText: string;
}

export interface SampleDataset {
  id: 'orders_menu_master' | 'cafe_orders' | 'sales_transactions';
  label: string;
  fileName: string;
  encoding: string;
  description: string;
  numericColumn: string;
  categoryColumn: string;
  dateColumn: string;
  csvText: string;
  files?: DatasetFileEntry[];
}

const MENU_MASTER_CSV = `menu_id,menu_name,category,standard_price,is_active
MN-001,Kopi Susu Gula Aren,Coffee,28000,Yes
MN-002,Americano Dingin,Coffee,26000,Yes
MN-003,Matcha Oat Latte,Non-Coffee,38000,Yes
MN-004,Hojicha Latte,Non-Coffee,39000,Yes
MN-005,Butter Croissant,Pastry,27000,Yes
MN-006,Almond Tart,Pastry,32000,Yes
MN-007,Caramel Macchiato,Coffee,36000,Yes
MN-008,Earl Grey Milk Tea,Non-Coffee,35000,Yes
MN-009,Cinnamon Roll,Pastry,31000,Yes
MN-010,Cold Brew Citrus,Coffee,34000,No`;

const ORDERS_RAW_CSV = `order_id,order_date,order_time,menu_id,item_name,category,qty,unit_price,total_amount,payment_method
ORD-2001,2026-11-01,08:15:00,MN-001,Kopi Susu Gula Aren,Coffee,2,28000,56000,QRIS
ORD-2002,2026-11-01,08:24:00,MN-003,Matcha Oat Latte,Non-Coffee,1,38000,38000,Cash
ORD-2003,02/11/2026,08:40,MN-005,Butter Croissant,Pastry,2,27000,54000,QRIS
ORD-2004,2026-11-02,09:05:00,MN-002,Americano Dingin, coffee ,1,26000,26000,E-Wallet
ORD-2005,2026-11-03,09:18:00,MN-006,Almond Tart,Pastry,3,32000,96000,Debit
ORD-2006,2026/11/04,09.45,MN-007,Caramel Macchiato,Coffee,2,36000,72000,qris 
ORD-2007,2026-11-05,10:12:00,MN-004,Hojicha Latte,NON-COFFEE,1,39000,39000,QRIS
ORD-2008,2026-11-05,10:30:00,MN-008,Earl Grey Milk Tea,Non-Coffee,1,35000,35000,Cash
ORD-2008,2026-11-05,10:30:00,MN-008,Earl Grey Milk Tea,Non-Coffee,1,35000,35000,Cash
ORD-2009,2026-11-06,11:02:00,MN-001,Kopi Susu Gula Aren,Coffee,2,25000,50000,E-Wallet
ORD-2010,2026-11-07,11:25:00,MN-999,Menu Musiman Khusus,Coffee,1,42000,42000,QRIS
ORD-2011,2026-11-31,12:10:00,MN-009,Cinnamon Roll,Pastry,2,31000,62000,Cash
ORD-2012,2026-11-08,13:00:00,MN-003,,Non-Coffee,1,15000,15000,
ORD-2013,2026-11-09,13:45:00,MN-010,Cold Brew Citrus,Coffee,0,34000,0,QRIS
ORD-2014,2026-11-10,14:20:00,MN-005,Butter Croissant,Pastry,-1,27000,-27000,Cash
ORD-2015,2026-11-11,15:05:00,MN-002,Americano Dingin,Coffee,2,26000,60000,e-wallet
ORD-2016,2026-11-12,15:40:00,MN-001,Kopi Susu Gula Aren,Coffee,10,28000,280000,QRIS
ORD-2017,2026-11-12,16:15:00,MN-006,Almond Tart,Pastry,1,32000,32000,Debit
ORD-2018,2026-11-13,16:50:00,MN-007,Caramel Macchiato,Coffee,1,36000,36000,QRIS
ORD-2019,2026-11-14,17:10:00,MN-004,Hojicha Latte,Non-Coffee,2,39000,78000,E-Wallet`;

export const SAMPLE_DATASETS: SampleDataset[] = [
  {
    id: 'orders_menu_master',
    label: 'Orders & Menu',
    fileName: 'orders_raw.csv + menu_master.csv',
    encoding: 'UTF-8',
    description:
      'Audit relasional 2 tabel: orders_raw.csv (transaksi) divalidasi silang terhadap menu_master.csv.',
    numericColumn: 'total_amount',
    categoryColumn: 'category',
    dateColumn: 'order_date',
    csvText: ORDERS_RAW_CSV,
    files: [
      {
        fileName: 'orders_raw.csv',
        tableName: 'orders_raw',
        encoding: 'UTF-8',
        csvText: ORDERS_RAW_CSV
      },
      {
        fileName: 'menu_master.csv',
        tableName: 'menu_master',
        encoding: 'UTF-8',
        csvText: MENU_MASTER_CSV
      }
    ]
  },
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
