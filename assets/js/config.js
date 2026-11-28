// ============================================================================
// THE OLD NORSE (TON) // ARMORY DASHBOARD - CORE ENGINE (OPTIMIZED & REALTIME)
// ============================================================================

// 1. FIREBASE CONFIGURATION & INITIALIZATION
const firebaseConfig = {
  apiKey: "AIzaSyDUztZqiCDzXgH6Vggd6vZyAJW6HVFLagY",
  authDomain: "website-the-old-norse.firebaseapp.com",
  databaseURL: "https://website-the-old-norse-default-rtdb.firebaseio.com",
  projectId: "website-the-old-norse",
  storageBucket: "website-the-old-norse.firebasestorage.app",
  messagingSenderId: "706823120270",
  appId: "1:706823120270:web:9cbc711a91d121e65330df",
  measurementId: "G-98ZTGCYEFE"
};

let db = null;
let isFirebaseSynced = false;
let isFirebaseConnected = false;

try {
  if (typeof firebase !== 'undefined' && !firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
  }
  if (typeof firebase !== 'undefined' && firebase.database) {
    db = firebase.database();
    console.log("🟢 FIREBASE CLOUD INITIALIZED");
  }
} catch (e) {
  console.warn("⚠️ FIREBASE ERROR: Menggunakan penyimpanan lokal.", e);
  isFirebaseSynced = true;
}

// 2. WEBHOOKS & DISCORD OAUTH CONFIG
// Opsional keamanan tinggi: isi URL Cloudflare Worker Anda (lihat worker/webhook-proxy.js)
// agar seluruh webhook dikirim lewat proxy aman dan URL Discord tidak terekspos di browser.
const WEBHOOK_PROXY_URL = "";

const LOGS_WEBHOOK_URL = "https://discord.com/api/webhooks/1555218411791843338/_EZBSTspRWxg8WuZ775-gJh4YvTJbzV6VYXyTBoo_Xzy5h8RPqPqU8yFsa6A3eUsgA81";
const ORDERS_WEBHOOK_URL = "https://discord.com/api/webhooks/1555218886545121320/8qNeM3ETqWv-e90vUHkbsN_uDD-wRj9iVXk3UY4a4bea-zIq6JqcB0ie-2Z12vsMD8_u";
const PROFILE_WEBHOOK_URL = "https://discord.com/api/webhooks/1532561498159976651/T_Sp0q6povwP3ch2f9y__gmWgdWpUJ2GRCSTdcAYLj8zPk3s-L_LVF63OCzOVJF9_Y8N";
const VAULT_LOGS_WEBHOOK_URL = "https://discord.com/api/webhooks/1532561688002428988/Y2_uA_BIu-9aAV347DghjYR6LFIRk-oZqL7ttbZ0Z2yYxTGyUo-U5HMGCRu6bnywAr9B";
const METAL_SCRAP_WEBHOOK_URL = "https://discord.com/api/webhooks/1532561842017403001/ZznknpZrbb780buFdqIOA9aSRi6TIAFoQpX-S1aacmZcTyd0j53IXkWPo8U5WgjZBqNO";
const LAUNDRY_WEBHOOK_URL = "https://discord.com/api/webhooks/1556239742461288582/b5SQNOgQgtIfY9K6QglAy0H0wdgFiR8TEgc7z0k97PYfqVmiyTQuvQLdKLtgXqAmPKJB";

const DISCORD_CLIENT_ID = "1530553213483221083";
const TON_SERVER_ID = "1305954933685878877";
const REDIRECT_URI = "https://tonvault.my.id/";

// 3. SEED ACCOUNTS & DEFAULT INVENTORY
const AKUN_MANUAL = {
  "xyroo": { pass: "xy123", rank: "Moderator", divisi: "Internal" },
  "developer": { pass: "dev123", rank: "Developer", divisi: "Internal" }
};

const defaultCustomAccounts = {
  "xyroo": { pass: "xyroo13", rank: "Moderator" },
  "developer": { pass: "dev123", rank: "Developer" }
};

const defaultInventory = [
  { name: "Pistol Kacang", cat: "weapon", badge: "NORMAL", desc: "Senjata api laras pendek standar untuk pertahanan diri.", price: 9000, base: 7500, stock: 15, img: "https://i.imgur.com/OTIXFQy.png", restricted: false },
  { name: "Pistol .50", cat: "weapon", badge: "NORMAL", desc: "Pistol kaliber berat dengan daya stopping power tinggi.", price: 12000, base: 10000, stock: 10, img: "https://i.imgur.com/Xsnv90s.png", restricted: false },
  { name: "Ceramic Pistol", cat: "weapon", badge: "NORMAL", desc: "Pistol berbahan keramik polimer, ringan dan taktis.", price: 34000, base: 28000, stock: 8, img: "https://i.imgur.com/wrBvHHx.png", restricted: false },
  { name: "Machine Pistol", cat: "weapon", badge: "NORMAL", desc: "Pistol otomatis dengan rate of fire sangat cepat.", price: 34000, base: 28000, stock: 8, img: "https://i.imgur.com/BWq6YCX.png", restricted: true },
  { name: "Micro SMG", cat: "weapon", badge: "NORMAL", desc: "Submachine gun berukuran ringkas untuk pertempuran jarak dekat.", price: 36000, base: 30000, stock: 10, img: "https://i.imgur.com/EulYM2J.png", restricted: true },
  { name: "Mini SMG", cat: "weapon", badge: "NORMAL", desc: "Senjata otomatis ringan dengan mobilitas tinggi.", price: 35000, base: 29000, stock: 10, img: "https://i.imgur.com/BnnY0we.png", restricted: true },
  { name: "X17 Modular", cat: "weapon", badge: "NORMAL", desc: "Senjata modifikasi modern dengan akurasi terjamin.", price: 39000, base: 32000, stock: 6, img: "https://i.imgur.com/cjFtTP5.png", restricted: true },
  { name: "Navy Revolver", cat: "weapon", badge: "NORMAL", desc: "Revolver klasik dengan kerusakan fatal per peluru.", price: 75000, base: 65000, stock: 5, img: "https://i.imgur.com/dKMVMTh.png", restricted: true },
  { name: "KVR / Vector", cat: "weapon", badge: "NORMAL", desc: "SMG taktis modern dengan recoil rendah dan fire rate tinggi.", price: 80000, base: 70000, stock: 5, img: "https://i.imgur.com/QeUQFT2.png", restricted: true },
  { name: "Double Action", cat: "weapon", badge: "COMING SOON", desc: "Revolver double action dengan mekanisme tembak cepat.", price: 0, base: 0, stock: 0, img: "https://i.imgur.com/xm9n8C1.png", restricted: true },
  { name: "Revolver Black", cat: "weapon", badge: "COMING SOON", desc: "Varian revolver hitam kustom eksklusif.", price: 0, base: 0, stock: 0, img: "https://i.imgur.com/1GymHIh.png", restricted: true },
  { name: "Assault Rifle", cat: "weapon", badge: "NORMAL", desc: "Senjata serbu standar untuk pertempuran skala besar.", price: 170000, base: 150000, stock: 3, img: "https://i.imgur.com/D5k6n0x.png", restricted: true },
  { name: "Carbine Rifle", cat: "weapon", badge: "COMING SOON", desc: "Senjata serbu laras sedang dengan akurasi jarak jauh yang sangat stabil.", price: 0, base: 0, stock: 0, img: "https://i.imgur.com/jMAOs0V.png", restricted: true },
  { name: "Pump Shotgun", cat: "weapon", badge: "NORMAL", desc: "Senjata laras panjang penetrasi tinggi untuk jarak dekat.", price: 71000, base: 60000, stock: 4, img: "https://i.imgur.com/1ypltGL.png", restricted: true },
  { name: "Ammo 0.50", cat: "ammo", badge: "NORMAL", desc: "Peluru kaliber .50 untuk pistol berat.", price: 1500, base: 1000, stock: 50, img: "https://i.imgur.com/Y9ARS48.png", restricted: false },
  { name: "Ammo 380", cat: "ammo", badge: "NORMAL", desc: "Peluru standar kaliber .380.", price: 2000, base: 1400, stock: 50, img: "https://i.imgur.com/Y9ARS48.png", restricted: false },
  { name: "Ammo 44 Navy", cat: "ammo", badge: "NORMAL", desc: "Peluru khusus untuk Navy Revolver.", price: 5800, base: 4500, stock: 30, img: "https://i.imgur.com/Y9ARS48.png", restricted: false },
  { name: "Ammo 45Acp Vector", cat: "ammo", badge: "NORMAL", desc: "Peluru kaliber .45 ACP untuk SMG/Vector.", price: 5500, base: 4200, stock: 40, img: "https://i.imgur.com/Y9ARS48.png", restricted: false },
  { name: "Ammo 9mm", cat: "ammo", badge: "NORMAL", desc: "Peluru universal kaliber 9mm.", price: 4000, base: 3000, stock: 60, img: "https://i.imgur.com/Y9ARS48.png", restricted: false },
  { name: "Ammo Shotgun", cat: "ammo", badge: "NORMAL", desc: "Selongsong peluru sebar (shells) untuk Shotgun.", price: 5500, base: 4000, stock: 30, img: "https://i.imgur.com/Y9ARS48.png", restricted: false },
  { name: "Ammo Virtus/Carbine (5.56mm)", cat: "ammo", badge: "COMING SOON", desc: "Peluru senapan serbu kaliber 5.56mm.", price: 0, base: 0, stock: 0, img: "https://i.imgur.com/Y9ARS48.png", restricted: false },
  { name: "Ammo Assault Riffle (7.76mm)", cat: "ammo", badge: "NORMAL", desc: "Peluru senapan serbu kaliber berat 7.62/7.76mm.", price: 7000, base: 5500, stock: 25, img: "https://i.imgur.com/Y9ARS48.png", restricted: false },
  { name: "Vest Merah 50%", cat: "vest", badge: "NORMAL", desc: "Rompi anti-peluru ringan dengan ketahanan armor 50%.", price: 2000, base: 1500, stock: 20, img: "https://i.imgur.com/fn4cyuc.png", restricted: false },
  { name: "Vest Biru 90%", cat: "vest", badge: "NORMAL", desc: "Rompi anti-peluru berat dengan ketahanan armor maksimal 90%.", price: 5000, base: 3800, stock: 15, img: "https://i.imgur.com/QB3dTtQ.png", restricted: false },
  { name: "Weed Bag", cat: "durgs", badge: "NORMAL", desc: "Paket kanabis siap edar dalam kantong klip.", price: 400, base: 250, stock: 100, img: "https://i.imgur.com/pTSqAeZ.png", restricted: false },
  { name: "Meth Bag", cat: "durgs", badge: "NORMAL", desc: "Paket metamfetamin kristal kemasan klip.", price: 700, base: 450, stock: 80, img: "https://i.imgur.com/YOFVaFI.png", restricted: false },
  { name: "Cocaine Bag", cat: "durgs", badge: "NORMAL", desc: "Paket bubuk kokain murni kualitas tinggi.", price: 3000, base: 2200, stock: 50, img: "https://i.imgur.com/bexkxma.png", restricted: false },
  { name: "Poppy", cat: "durgs", badge: "NORMAL", desc: "Bahan mentah tanaman poppy untuk pengolahan medis/narkotika.", price: 25, base: 15, stock: 200, img: "https://i.imgur.com/wiqdJK7.png", restricted: false },
  { name: "Baggy", cat: "durgs", badge: "NORMAL", desc: "Plastik klip kemasan kosong untuk distribusi.", price: 65, base: 40, stock: 300, img: "https://i.imgur.com/3pwwEbl.png", restricted: false },
  { name: "Seed", cat: "durgs", badge: "NORMAL", desc: "Benih tanaman kualitas unggul siap tanam.", price: 900, base: 600, stock: 100, img: "https://i.imgur.com/cVQsd8E.png", restricted: false },
  { name: "Morphine", cat: "durgs", badge: "NORMAL", desc: "Cairan morfin medis penahan rasa sakit tingkat tinggi.", price: 1375, base: 1000, stock: 40, img: "https://i.imgur.com/oxYJEAA.png", restricted: false },
  { name: "Meth Set", cat: "durgs", badge: "NORMAL", desc: "Satu set perlengkapan bahan kimia untuk produksi Meth.", price: 1500, base: 1100, stock: 30, img: "https://i.imgur.com/TOkCerX.png", restricted: false },
  { name: "Tactical Flashlight", cat: "attachments", badge: "NORMAL", desc: "Senter taktis yang dipasang pada rail senjata untuk penerangan gelap.", price: 4500, base: 3500, stock: 15, img: "https://i.imgur.com/vBf8f4S.png", restricted: false },
  { name: "Extended Pistol Clip (ALL PISTOL)", cat: "attachments", badge: "NORMAL", desc: "Magasin tambahan kapasitas ekstra untuk semua jenis pistol.", price: 4500, base: 3500, stock: 15, img: "https://i.imgur.com/LTH8KGK.png", restricted: false },
  { name: "Grip ( SMG, Rifle )", cat: "attachments", badge: "NORMAL", desc: "Pegangan bawah (foregrip) untuk mengurangi recoil SMG dan Rifle.", price: 4500, base: 3500, stock: 15, img: "https://i.imgur.com/Jne4ROG.png", restricted: false },
  { name: "Medium Scope (RIFLE, SNIPER)", cat: "attachments", badge: "NORMAL", desc: "Teropong bidik jarak menengah untuk senapan laras panjang.", price: 4500, base: 3500, stock: 15, img: "https://i.imgur.com/Zk2NBMz.png", restricted: false },
  { name: "Macro Scope ( SMG, Micro SMG, Rifle )", cat: "attachments", badge: "NORMAL", desc: "Teropong bidik optik jarak dekat/menengah.", price: 4500, base: 3500, stock: 15, img: "https://i.imgur.com/Y0SEBLH.png", restricted: false },
  { name: "Extended SMG Clip (SMG & Micro SMG)", cat: "attachments", badge: "NORMAL", desc: "Magasin kapasitas tambahan khusus untuk senjata jenis SMG.", price: 7500, base: 6000, stock: 12, img: "https://i.imgur.com/uyD5Xqx.png", restricted: false },
  { name: "Suppressor ( SMG / Rifle )", cat: "attachments", badge: "NORMAL", desc: "Peredam suara tembakan dan kilatan api untuk SMG dan Rifle.", price: 15000, base: 12000, stock: 10, img: "https://i.imgur.com/T5D2Mwf.png", restricted: false },
  { name: "Tactical Suppressor (Pistol 50, Micro SMG)", cat: "attachments", badge: "NORMAL", desc: "Peredam suara taktis untuk Pistol berat dan Micro SMG.", price: 15000, base: 12000, stock: 10, img: "https://i.imgur.com/MzqBRmy.png", restricted: false },
  { name: "SMG Drum ( SMG Only ! )", cat: "attachments", badge: "NORMAL", desc: "Magasin drum berkapasitas sangat besar khusus SMG standar.", price: 15000, base: 12000, stock: 8, img: "https://i.imgur.com/rGvvlm4.png", restricted: true },
  { name: "Extended Rifle Clip", cat: "attachments", badge: "NORMAL", desc: "Magasin panjang dengan jumlah peluru ekstra untuk Assault Rifle.", price: 22500, base: 18000, stock: 10, img: "https://i.imgur.com/DWpm83s.png", restricted: true },
  { name: "Rifle Drum", cat: "attachments", badge: "NORMAL", desc: "Magasin drum kapasitas maksimal untuk penembakan serbu berkelanjutan.", price: 30000, base: 24000, stock: 5, img: "https://i.imgur.com/Jheijpv.png", restricted: true },
  { name: "Lockpick", cat: "tool-heist", badge: "NORMAL", desc: "Alat pembuka kunci pintu atau kendaraan secara paksa.", price: 3500, base: 2500, stock: 30, img: "https://i.imgur.com/c6ojdKu.png", restricted: false },
  { name: "Tablet", cat: "tool-heist", badge: "NORMAL", desc: "Perangkat elektronik portabel untuk meretas jaringan keamanan.", price: 4500, base: 3500, stock: 20, img: "https://i.imgur.com/f0YkRoN.png", restricted: false },
  { name: "Oxygen Tank", cat: "tool-heist", badge: "NORMAL", desc: "Tabung oksigen menyelam untuk melarikan diri atau infiltrasi bawah air.", price: 7000, base: 5500, stock: 15, img: "https://i.imgur.com/ECzHxF4.png", restricted: false },
  { name: "Thermite", cat: "tool-heist", badge: "NORMAL", desc: "Bahan pembakar bersuhu tinggi untuk melelehkan gembok atau engsel besi berat.", price: 8000, base: 6000, stock: 15, img: "https://i.imgur.com/aYTqAOk.png", restricted: true },
  { name: "Hack USB", cat: "tool-heist", badge: "NORMAL", desc: "Perangkat USB berisi virus eksploitase untuk membypass sistem server.", price: 8500, base: 6500, stock: 15, img: "https://i.imgur.com/DXpFHHN.png", restricted: true },
  { name: "Spoofing Card", cat: "tool-heist", badge: "NORMAL", desc: "Kartu akses duplikat untuk mengecoh scanner pintu elektronik gedung.", price: 8500, base: 6500, stock: 15, img: "https://i.imgur.com/7paPVIX.png", restricted: true },
  { name: "Signal Booster", cat: "tool-heist", badge: "NORMAL", desc: "Penguat sinyal untuk mempercepat pengunduhan data atau remote bypass.", price: 8500, base: 6500, stock: 15, img: "https://i.imgur.com/RKSNCIK.png", restricted: true },
  { name: "Angle Grinder", cat: "tool-heist", badge: "NORMAL", desc: "Gerinda pemotong berkecepatan tinggi untuk memotong teralis atau brankas kecil.", price: 9000, base: 7000, stock: 10, img: "https://i.imgur.com/nTS8u1g.png", restricted: true },
  { name: "Explosive", cat: "tool-heist", badge: "NORMAL", desc: "Bahan peledak standar untuk menghancurkan barikade atau pintu brankas.", price: 9000, base: 7000, stock: 10, img: "https://i.imgur.com/1hAby9b.png", restricted: true },
  { name: "Small Drill", cat: "tool-heist", badge: "NORMAL", desc: "Bor mekanik ringkas untuk membongkar kotak deposit (Safety Deposit Box).", price: 9500, base: 7500, stock: 10, img: "https://i.imgur.com/3xThtv7.png", restricted: true },
  { name: "Plasma Cutter", cat: "tool-heist", badge: "NORMAL", desc: "Alat pemotong laser plasma untuk menembus baja berlapis tebal dengan senyap.", price: 11000, base: 8500, stock: 8, img: "https://i.imgur.com/gxbin5V.png", restricted: true },
  { name: "Large Drill", cat: "tool-heist", badge: "NORMAL", desc: "Bor industri kelas berat untuk melubangi pintu utama brankas bank.", price: 11000, base: 8500, stock: 8, img: "https://i.imgur.com/JTYOD0S.png", restricted: true },
  { name: "C4 Explosive", cat: "tool-heist", badge: "NORMAL", desc: "Peledak plastik C4 berdaya hancur masif dengan detonator jarak jauh.", price: 11000, base: 8500, stock: 8, img: "https://i.imgur.com/RmxTOqC.png", restricted: true },
  { name: "Hacking Device", cat: "tool-heist", badge: "NORMAL", desc: "Komputer peretas khusus (Brute-Force Device) untuk menembus keamanan tingkat tinggi.", price: 15000, base: 12000, stock: 5, img: "https://i.imgur.com/EJ2qNS2.png", restricted: true }
];

const RANK_OPTIONS = ["Moderator", "Don", "Underboss", "Consigliere", "Bisnis", "Hood father", "Captain", "Capo", "Soldiers", "Associates"];
