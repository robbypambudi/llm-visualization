import type { Question } from '../../lib/exercise'

export const POSITIONAL_ENCODING_EXERCISES: Question[] = [
  {
    id: 'pe-wavelength',
    kind: 'numeric',
    topic: 'Seberapa jauh satu jarum bisa menghitung?',
    prompt:
      'Pada positional encoding sinusoidal dengan $d = 512$ dan base 10000, pasangan ke-$i$ berputar dengan kecepatan $\\omega_i = 10000^{-2i/d}$.\n\nBerapa posisi yang dibutuhkan pasangan $i = 128$ untuk kembali tepat ke sudut awalnya (panjang gelombangnya)?',
    answer: 628.3,
    tolerance: 2,
    unit: 'posisi',
    hint: 'Hitung dulu pangkatnya: $2 \\times 128 / 512$.',
    explanation:
      'Pangkatnya $-0.5$, jadi $\\omega_{128} = 10000^{-0.5} = 1/100$. Satu putaran penuh butuh\n\n$$\\lambda = \\frac{2\\pi}{\\omega} = 200\\pi \\approx 628.3$$\n\nPasangan ini persis di tengah vektor, tetapi panjang gelombangnya bukan setengah dari yang terpanjang (sekitar 60612). Panjang gelombang tumbuh secara **geometris**, jadi yang di tengah kira-kira sama dengan rata-rata geometris dari yang terpendek dan terpanjang.\n\nAkibatnya, untuk teks 512 token, separuh pasangan bahkan tidak menyelesaikan satu putaran. Pasangan-pasangan itu berubah sangat pelan dan hampir tidak membedakan posisi yang berdekatan.',
    sources: [{ label: 'Vaswani dkk. (2017), §3.5', url: 'https://arxiv.org/abs/1706.03762' }],
  },
  {
    id: 'pe-ntk-base',
    kind: 'numeric',
    topic: 'Memperpanjang konteks RoPE lewat base',
    prompt:
      'Sebuah model RoPE punya 128 dimensi per kepala dan base $b = 10000$, dengan kecepatan putar $\\theta_i = b^{-2i/d}$ untuk $i = 0, \\dots, d/2 - 1$. Kamu ingin memperpanjang konteks 4 kali lipat dengan mengganti base menjadi $b\'$, dengan dua syarat: pasangan **tercepat** tidak berubah, dan pasangan **terlambat** berputar tepat 4 kali lebih lambat.\n\nBerapa $b\'$?',
    answer: 40890,
    tolerance: 150,
    hint: 'Pasangan terlambat adalah $i = d/2 - 1$, jadi pangkatnya $-(d-2)/d$, bukan $-1$.',
    explanation:
      'Pasangan tercepat ($i=0$) selalu berputar dengan kecepatan $b^0 = 1$, jadi syarat pertama otomatis terpenuhi. Untuk pasangan terlambat:\n\n$$b\'^{-(d-2)/d} = \\tfrac14\\, b^{-(d-2)/d} \\quad\\Rightarrow\\quad b\' = b \\cdot 4^{\\,d/(d-2)} = 10000 \\cdot 4^{128/126} \\approx 40890$$\n\nJawaban 40000 muncul kalau pangkat terlambat dianggap tepat $-1$. Cara ini dikenal sebagai penskalaan **NTK-aware**. Idenya: putaran cepat menyimpan urutan kata yang berdekatan, jadi jangan disentuh. Hanya putaran lambat yang diregangkan supaya sudut di konteks panjang tetap di rentang yang pernah dilihat.',
    sources: [{ label: 'Peng dkk. (2023), YaRN', url: 'https://arxiv.org/abs/2309.00071' }],
  },
  {
    id: 'pe-rope-extrapolation',
    kind: 'choice',
    topic: '“RoPE itu relatif, jadi bebas panjang”',
    prompt:
      'Seseorang berargumen: “Skor RoPE hanya bergantung pada jarak $m-n$, jadi model yang dilatih dengan 4096 token pasti tetap bekerja di 16384 token.” Kenyataannya, kinerjanya biasanya jatuh.\n\nDi mana letak kesalahan argumen itu?',
    options: [
      'Skor RoPE sebenarnya bergantung pada posisi mutlak $m$ dan $n$, bukan hanya jaraknya.',
      'RoPE mengubah panjang kueri dan kunci, sehingga skornya meledak di posisi jauh.',
      'Rotasi RoPE berulang setiap 4096 posisi, sehingga posisi jauh tertukar dengan posisi dekat.',
      'Jarak di atas 4095 menghasilkan kombinasi sudut yang tidak pernah muncul saat pelatihan.',
      'RoPE juga memutar nilai (value), sehingga informasi di posisi jauh rusak.',
    ],
    answer: 3,
    hint: 'Tidak bergantung pada posisi mutlak adalah satu hal. Pernah melihat semua jarak adalah hal lain.',
    explanation:
      'Premisnya benar: $(R_m q)^\\top (R_n k)$ hanya bergantung pada $m-n$. Tetapi dengan 16384 token muncul jarak 4096 sampai 16383, dan jarak itu **tidak pernah ada** di pelatihan. Pasangan yang berputar lambat masuk ke sudut yang belum pernah dilihat, dan tidak ada yang mengajari $W_Q$ dan $W_K$ cara menanganinya.\n\nPelajaran umumnya: **invarian terhadap geseran** tidak sama dengan **bisa diekstrapolasi**. Position Interpolation (Chen dkk., 2023) berangkat dari pengamatan ini: posisi dipadatkan supaya jaraknya kembali ke rentang yang dikenal.\n\nPilihan lain salah secara fakta: rotasi tidak mengubah panjang vektor, putarannya tidak punya periode bersama 4096, dan value tidak diputar.',
    sources: [
      { label: 'Chen dkk. (2023), Position Interpolation', url: 'https://arxiv.org/abs/2306.15595' },
      { label: 'Su dkk. (2021), RoFormer', url: 'https://arxiv.org/abs/2104.09864' },
    ],
  },
  {
    id: 'pe-no-position',
    kind: 'multi',
    topic: 'Apa yang hilang tanpa tanda posisi?',
    prompt:
      'Sebuah Transformer **tidak** memakai positional encoding apa pun. Mana saja pernyataan yang pasti benar? (Bobotnya sembarang. “Mengacak” berarti menukar urutan token masukan.)',
    options: [
      {
        text: 'Tanpa masker causal, mengacak masukan hanya mengacak keluaran dengan urutan yang sama.',
        correct: true,
        why: 'Attention menjumlahkan himpunan pasangan kunci–nilai, dan MLP bekerja per token. Tidak ada yang melihat nomor urut.',
      },
      {
        text: 'Dengan masker causal, pernyataan yang sama tetap berlaku.',
        correct: false,
        why: 'Masker memberi setiap token himpunan masa lalu yang berbeda. Urutan masuk lewat pintu belakang.',
      },
      {
        text: 'Dengan masker causal dan **satu** lapisan, keluaran token terakhir tidak berubah kalau token-token sebelumnya diacak.',
        correct: true,
        why: 'Token terakhir melihat semua token, dan di lapisan pertama kunci dan nilainya langsung dari embedding tanpa posisi. Jumlahnya tidak peduli urutan.',
      },
      {
        text: 'Dengan masker causal dan **dua** lapisan, keluaran token terakhir juga tidak berubah.',
        correct: false,
        why: 'Di lapisan kedua, isi setiap token sudah bergantung pada siapa saja yang ada sebelum dia, jadi urutan sudah terekam.',
      },
      {
        text: 'Tanpa masker causal, rata-rata semua vektor keluaran tidak berubah kalau masukannya diacak.',
        correct: true,
        why: 'Keluarannya hanya bertukar tempat, dan rata-rata tidak peduli tempat.',
      },
    ],
    hint: 'Untuk pernyataan dengan masker, tanyakan: token yang di tengah melihat himpunan yang sama atau tidak setelah diacak?',
    explanation:
      'Tanpa masker, attention adalah operasi pada **himpunan**. Masker causal merusak simetri itu, karena token ke-$t$ melihat tepat $t$ token (termasuk dirinya). Jumlah token yang terlihat menjadi petunjuk posisi, dan mulai lapisan kedua petunjuk itu bisa dibaca token lain.\n\nIni menjelaskan temuan yang sempat mengejutkan: LLM causal tanpa positional encoding tetap bisa belajar informasi posisi (Haviv dkk., 2022). Untuk riset, artinya ablasi “hapus positional encoding” pada model causal **tidak** menghapus semua informasi urutan.',
    sources: [{ label: 'Haviv dkk. (2022)', url: 'https://arxiv.org/abs/2203.16634' }],
  },
  {
    id: 'pe-alibi-window',
    kind: 'numeric',
    topic: 'Jendela pandang efektif ALiBi',
    prompt:
      'Di ALiBi dengan 8 kepala, kepala paling landai punya kemiringan $m = 1/256$. Bias $-m \\cdot \\text{jarak}$ ditambahkan ke skor sebelum softmax.\n\nDua kunci punya skor mentah yang sama: satu di posisi kueri itu sendiri (jarak 0), satu lagi sejauh $r$ token. Berapa $r$ bulat terkecil supaya bobot kunci yang jauh **kurang dari 1%** bobot kunci di jarak 0?',
    answer: 1179,
    tolerance: 2,
    unit: 'token',
    hint: 'Perbandingan dua bobot softmax tidak bergantung pada penyebutnya: $w_a / w_b = e^{s_a - s_b}$.',
    explanation:
      'Penyebut softmax saling menghapus, jadi perbandingannya hanya $e^{-mr}$:\n\n$$e^{-r/256} < 0.01 \\;\\Rightarrow\\; r > 256 \\ln 100 \\approx 1178.9 \\;\\Rightarrow\\; r = 1179$$\n\nALiBi secara teknis menerima teks sepanjang apa pun, tetapi bahkan kepala paling landai meredam token sejauh 1000-an langkah sampai sekitar seperseratus, kecuali skor mentahnya cukup besar untuk mengimbangi.\n\nJadi “loss tidak memburuk di 10 ribu token” belum membuktikan model **memakai** 10 ribu token. Klaim konteks panjang perlu diuji dengan tugas yang jawabannya memang berada jauh di belakang.',
    sources: [{ label: 'Press dkk. (2021), ALiBi', url: 'https://arxiv.org/abs/2108.12409' }],
  },
]
