import type { Question } from '../../lib/exercise'

export const SELF_ATTENTION_EXERCISES: Question[] = [
  {
    id: 'attn-scale-variance',
    kind: 'numeric',
    topic: 'Pembagi yang tepat kalau inisialisasinya berubah',
    prompt:
      'Pembagi $\\sqrt{d_k}$ diturunkan dengan asumsi setiap angka di $q$ dan $k$ punya varians 1. Kamu mencoba inisialisasi baru: angka-angka di $q$ dan $k$ tetap saling bebas dengan rata-rata 0, tetapi masing-masing punya **varians 4**. Panjangnya $d_k = 64$.\n\nSkor $q \\cdot k$ harus dibagi berapa supaya variansnya kembali 1?',
    answer: 32,
    tolerance: 0.1,
    hint: 'Untuk dua peubah bebas dengan rata-rata 0, varians hasil kalinya adalah hasil kali kedua varians.',
    explanation:
      'Setiap suku $q_i k_i$ punya varians $4 \\times 4 = 16$, dan ada 64 suku yang saling bebas:\n\n$$\\operatorname{Var}(q \\cdot k) = 64 \\times 16 = 1024 \\quad\\Rightarrow\\quad \\text{pembagi} = \\sqrt{1024} = 32$$\n\nPembagi biasa, $\\sqrt{64} = 8$, akan menyisakan simpangan baku 4. Attention sudah terlalu tajam sejak langkah pertama. Jadi $\\sqrt{d_k}$ bukan angka ajaib: ia sepaket dengan skala inisialisasi. Kalau kamu mengubah salah satunya dalam eksperimen, kamu juga mengubah suhu attention tanpa sengaja.',
    sources: [{ label: 'Vaswani dkk. (2017), §3.2.1', url: 'https://arxiv.org/abs/1706.03762' }],
  },
  {
    id: 'attn-softmax-saturation',
    kind: 'numeric',
    topic: 'Seberapa besar gradien hilang saat softmax jenuh?',
    prompt:
      'Bandingkan dua keadaan softmax atas 3 kunci:\n\nMerata: $p = (1/3,\\ 1/3,\\ 1/3)$. Jenuh: $p = (0.98,\\ 0.01,\\ 0.01)$.\n\nLihat turunan $\\partial p_1 / \\partial s_1$, yaitu seberapa peka bobot pertama terhadap skornya sendiri. Berapa kali lebih besar turunan itu di keadaan merata dibanding di keadaan jenuh?',
    answer: 11.34,
    tolerance: 0.15,
    unit: 'kali',
    hint: 'Turunan diagonal softmax adalah $p_1(1 - p_1)$.',
    explanation:
      '$$\\text{merata: } \\tfrac13 \\cdot \\tfrac23 = 0.2222 \\qquad \\text{jenuh: } 0.98 \\times 0.02 = 0.0196 \\qquad \\frac{0.2222}{0.0196} \\approx 11.3$$\n\nSinyal belajar yang lewat skor menyusut sekitar 11 kali, dan ini baru satu lapisan. Perhatikan bahwa gradiennya mengecil **entah pilihan itu benar atau salah**. Kepala yang jenuh pada token yang keliru sejak awal akan sulit memperbaiki diri. Itu alasan skala skor di awal pelatihan perlu dijaga.',
  },
  {
    id: 'attn-weight-explanation',
    kind: 'choice',
    topic: 'Bobot perhatian sebagai bukti',
    prompt:
      'Sebuah makalah menunjukkan bahwa saat model menjawab “positif”, satu kepala memberi bobot 0.7 ke kata “lezat”. Penulis menyimpulkan: “Model menjawab positif **karena** kata lezat.”\n\nKritik mana yang paling tepat, beserta perbaikannya?',
    options: [
      'Bobot tidak memperhitungkan isi yang dibawa; ubah atau hapus informasi dari “lezat”, lalu ukur perubahan jawabannya.',
      'Bobot 0.7 terlalu kecil untuk disebut dominan; ulangi sampai menemukan kepala dengan bobot di atas 0.9.',
      'Bobot dihitung setelah softmax; tampilkan skor sebelum softmax supaya hubungan sebab-akibatnya terlihat.',
      'Satu contoh tidak cukup; hitung rata-rata bobot ke kata sifat dari 1000 kalimat positif.',
      'Satu kepala tidak cukup; rata-ratakan bobot semua kepala di semua lapisan untuk kata “lezat”.',
    ],
    answer: 0,
    hint: 'Klaimnya tentang sebab-akibat. Mana satu-satunya usulan yang melakukan intervensi?',
    explanation:
      'Keluaran attention adalah $\\sum_j w_j v_j$, jadi sumbangan sebuah token bergantung pada bobot **dan** vektor nilainya. Bobot 0.7 pada nilai yang hampir nol tidak menyumbang apa-apa (Kobayashi dkk., 2020). Lagi pula di lapisan atas, posisi “lezat” sudah berisi campuran informasi dari kata lain, dan masih ada jalur lain menuju jawaban.\n\nKlaim “karena” butuh intervensi: hapus atau ganti informasi di posisi itu, lalu lihat apakah jawabannya berubah. Menambah contoh atau merata-ratakan kepala memperkuat **korelasi**, bukan sebab-akibat.\n\nPerdebatannya sendiri tidak hitam putih. Jain dan Wallace (2019) menulis “Attention is not Explanation”, lalu Wiegreffe dan Pinter (2019) menjawab bahwa itu bergantung pada apa yang dimaksud dengan penjelasan.',
    sources: [
      { label: 'Jain & Wallace (2019)', url: 'https://arxiv.org/abs/1902.10186' },
      { label: 'Wiegreffe & Pinter (2019)', url: 'https://arxiv.org/abs/1908.04626' },
      { label: 'Kobayashi dkk. (2020)', url: 'https://arxiv.org/abs/2004.10102' },
    ],
  },
  {
    id: 'attn-rank',
    kind: 'choice',
    topic: 'Rank matriks attention',
    prompt:
      'Satu kepala memproses $n = 1000$ token dengan $d_{model} = 768$ dan $d_k = 64$, tanpa masker. Misalkan $S = QK^\\top/\\sqrt{d_k}$ dan $A = \\text{softmax}(S)$, dihitung per baris.\n\nBerapa rank maksimum yang mungkin untuk $S$ dan untuk $A$?',
    options: [
      '$S$: 64, dan $A$: 64, karena softmax tidak menambah informasi.',
      '$S$: 768, dan $A$: 768, karena dibatasi oleh panjang vektor token.',
      '$S$: 64, dan $A$: 1000, karena softmax bekerja non-linear pada tiap elemen.',
      '$S$: 1000, dan $A$: 1000, karena keduanya matriks $n \\times n$.',
      '$S$: 1000, dan $A$: 64, karena softmax memampatkan skor.',
    ],
    answer: 2,
    hint: 'Rank hasil kali dibatasi oleh ukuran di tengah. Lalu apakah batas itu bertahan setelah setiap elemen dipangkatkan $e^{(\\cdot)}$?',
    explanation:
      '$Q$ berukuran $1000 \\times 64$, jadi rank $QK^\\top$ paling besar 64. Tetapi eksponensial dikenakan **per elemen**, dan operasi non-linear per elemen tidak menjaga rank. Contoh ekstremnya $d_k = 1$: matriks $e^{x_i y_j}$ dengan semua $x_i$ berbeda dan semua $y_j$ berbeda selalu ber-rank penuh, padahal $x_i y_j$ hanya ber-rank 1. Pembagian tiap baris dengan jumlahnya tidak mengubah rank.\n\nIni penting untuk metode yang meringkas attention dengan pendekatan rank rendah. Skor memang rank rendah menurut konstruksinya, tetapi $A$ belum tentu. Rank rendah pada $A$ adalah klaim empiris yang harus diukur. Catatan lain: keluaran $AV$ tetap ber-rank paling besar 64, karena $V$ hanya punya 64 kolom.',
  },
  {
    id: 'attn-gauge',
    kind: 'multi',
    topic: 'Perubahan bobot yang tidak terlihat',
    prompt:
      'Untuk satu kepala dengan $Q = XW_Q$, $K = XW_K$, $V = XW_V$, dan keluaran $\\text{softmax}(QK^\\top/\\sqrt{d_k})\\,V W_O$. Mana saja perubahan yang **tidak mengubah** keluaran untuk masukan apa pun? ($M$ adalah matriks $d_k \\times d_k$ sembarang yang bisa dibalik.)',
    options: [
      {
        text: '$W_Q \\to W_Q M$ dan $W_K \\to W_K M^{-\\top}$',
        correct: true,
        why: '$QM(KM^{-\\top})^\\top = QMM^{-1}K^\\top = QK^\\top$.',
      },
      {
        text: '$W_Q \\to 2W_Q$ dan $W_K \\to 2W_K$',
        correct: false,
        why: 'Skornya menjadi 4 kali lipat, jadi softmax menjadi lebih tajam.',
      },
      {
        text: '$W_V \\to W_V M$ dan $W_O \\to M^{-1} W_O$',
        correct: true,
        why: 'Keduanya selalu muncul sebagai hasil kali $W_V W_O$, jadi $M M^{-1}$ hilang.',
      },
      {
        text: 'Menambahkan vektor tetap $c$ yang sama ke setiap baris $K$',
        correct: true,
        why: 'Untuk satu kueri, semua skor bergeser sebesar $q \\cdot c$ yang sama, dan softmax tidak peduli geseran bersama.',
      },
      {
        text: 'Menambahkan vektor tetap $c$ yang sama ke setiap baris $Q$',
        correct: false,
        why: 'Skor bergeser sebesar $c \\cdot k_j$, yang berbeda untuk setiap kunci, jadi urutannya bisa berubah.',
      },
    ],
    hint: 'Softmax dihitung per baris (per kueri). Perubahan mana yang menambah angka yang sama ke seluruh baris?',
    explanation:
      'Yang menentukan perilaku kepala adalah dua hasil kali: $W_Q W_K^\\top$ (siapa melihat siapa) dan $W_V W_O$ (apa yang dipindahkan). Elhage dkk. (2021) menyebutnya sirkuit QK dan OV. Matriks satuannya tidak unik.\n\nAkibatnya untuk riset: menafsirkan satu kolom $W_Q$, atau membandingkan $W_Q$ dari dua model secara langsung, bisa menyesatkan, karena dua model yang berperilaku identik bisa punya $W_Q$ yang sama sekali berbeda. Bandingkan hasil kalinya.',
    sources: [
      { label: 'Elhage dkk. (2021)', url: 'https://transformer-circuits.pub/2021/framework/index.html' },
    ],
  },
]
