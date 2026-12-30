import type { Question } from '../../lib/exercise'

export const FEED_FORWARD_EXERCISES: Question[] = [
  {
    id: 'ffn-attention-crossover',
    kind: 'numeric',
    topic: 'Kapan attention lebih mahal daripada MLP?',
    prompt:
      '“Attention itu kuadratik, jadi pasti bagian yang paling mahal.” Uji pada satu blok GPT-2 ($d = 768$, lebar MLP $4d$). Hitung jumlah perkalian **per token kueri** kalau ia melihat $n$ token:\n\nAttention: empat proyeksi $d \\times d$, lalu skor ($n \\times d$) dan jumlah berbobot nilai ($n \\times d$), total untuk semua kepala.\n\nMLP: dua matriks, $d \\times 4d$ dan $4d \\times d$.\n\nBerapa $n$ supaya biaya keduanya tepat sama?',
    answer: 1536,
    tolerance: 0,
    unit: 'token',
    hint: 'Tulis kedua biaya sebagai kelipatan $d$, lalu samakan: $4d^2 + 2nd = 8d^2$.',
    explanation:
      '$$4d^2 + 2nd = 8d^2 \\;\\Rightarrow\\; n = 2d = 1536$$\n\nKonteks GPT-2 hanya 1024 token, jadi dengan hitungan ini MLP **selalu** lebih mahal daripada attention, bahkan di konteks penuh. Argumen “kuadratik” benar untuk $n$ yang besar sekali, tetapi konstanta menentukan kapan itu mulai berlaku.\n\nKalau kamu merancang attention yang lebih hemat, periksa dulu berapa porsi yang bisa dihemat pada panjang konteks yang kamu pakai. Jumlah perkalian juga bukan waktu nyata: memori dan perpindahan data sering lebih menentukan, jadi ukurlah langsung.',
  },
  {
    id: 'ffn-swiglu-fair',
    kind: 'choice',
    topic: 'SwiGLU melawan GELU',
    prompt:
      'Sebuah laporan mengganti MLP GELU dengan SwiGLU. Lebar tengahnya dibiarkan $4d$ di kedua model, begitu juga data dan jumlah langkahnya. Loss turun 1.5%, dan laporan menyimpulkan “gerbang SwiGLU lebih baik daripada GELU”.\n\nMasalah terbesarnya apa?',
    options: [
      'SwiGLU memakai SiLU, jadi seharusnya dibandingkan dengan MLP SiLU, bukan GELU.',
      'MLP SwiGLU itu punya 50% lebih banyak bobot, jadi pengaruh gerbang tercampur dengan pengaruh ukuran.',
      'Lebar tengah SwiGLU seharusnya diperbesar menjadi $6d$ supaya gerbangnya bekerja penuh.',
      'Penurunan 1.5% terlalu kecil untuk pernah berarti dalam pelatihan model bahasa.',
      'Kedua model seharusnya dilatih sampai loss latihannya sama, baru dibandingkan.',
    ],
    answer: 1,
    hint: 'Hitung jumlah matriks di tiap versi.',
    explanation:
      'GELU punya dua matriks ($8d^2$ bobot). SwiGLU punya tiga, jadi dengan lebar yang sama bobotnya $12d^2$, 50% lebih banyak. Model yang lebih besar biasanya punya loss lebih rendah, jadi penurunan 1.5% tidak bisa langsung dikaitkan ke gerbangnya.\n\nPerbandingan yang adil menyamakan anggaran: pakai lebar $\\tfrac23 \\cdot 4d$ supaya bobotnya kembali $8d^2$, seperti yang dilakukan Shazeer (2020) dan LLaMA. Tambahkan beberapa seed, karena selisih 1.5% bisa saja nyata atau hanya variasi antar pelatihan.\n\nMembandingkan dengan MLP SiLU adalah ablasi tambahan yang bagus untuk memisahkan “gerbang” dari “bentuk kurva”, tetapi tidak memperbaiki masalah ukuran.',
    sources: [{ label: 'Shazeer (2020), GLU Variants', url: 'https://arxiv.org/abs/2002.05202' }],
  },
  {
    id: 'ffn-neuron-label',
    kind: 'choice',
    topic: '“Neuron Paris”',
    prompt:
      'Kamu mengambil 20 kalimat yang paling kuat mengaktifkan sebuah neuron MLP. Semuanya tentang Paris. Kamu ingin menulis: “Neuron ini mewakili konsep Paris, dan model memakainya untuk menjawab pertanyaan tentang Paris.”\n\nLangkah mana yang paling menguji kedua bagian klaim itu?',
    options: [
      'Ambil 200 kalimat teratas, bukan 20, lalu hitung berapa persen yang menyebut Paris.',
      'Cari neuron lain yang juga aktif untuk Paris, lalu rata-ratakan aktivasinya.',
      'Periksa contoh dari seluruh rentang aktivasi, lalu nonaktifkan neuron itu dan ukur jawaban tentang Paris dan hal lain.',
      'Latih probe linear dari seluruh lapisan MLP untuk menebak apakah kalimatnya tentang Paris.',
      'Ulangi pencarian 20 kalimat teratas di kumpulan teks lain yang juga bertema perjalanan.',
    ],
    answer: 2,
    hint: 'Klaimnya punya dua bagian: apa yang **diwakili** neuron itu, dan apakah model **memakainya**.',
    explanation:
      'Bagian “mewakili Paris”: contoh teratas hanya menunjukkan ujung ekstrem. Pada aktivasi sedang, neuron yang sama bisa menyala untuk hal yang sama sekali lain. Bolukbasi dkk. (2021) menunjukkan jebakan yang lebih licik di BERT: contoh teratas tampak punya satu konsep yang jelas, tetapi konsepnya berubah kalau kumpulan teksnya diganti.\n\nBagian “dipakai model”: ini klaim sebab-akibat, jadi butuh intervensi. Mengukur juga hal selain Paris penting, supaya kerusakan umum tidak disangka kerusakan khusus.\n\nProbe linear menunjukkan informasinya **tersedia** di lapisan itu, bukan di neuron ini, dan bukan bahwa model memakainya.',
    sources: [
      { label: 'Bolukbasi dkk. (2021)', url: 'https://arxiv.org/abs/2104.07143' },
      { label: 'Geva dkk. (2021)', url: 'https://arxiv.org/abs/2012.14913' },
    ],
  },
  {
    id: 'ffn-symmetries',
    kind: 'multi',
    topic: 'Sifat matematis MLP',
    prompt:
      'Ambil MLP Transformer $f(x) = \\phi(xW_1 + b_1)W_2 + b_2$ dengan lebar tengah $4d$. Mana saja pernyataan yang benar?',
    options: [
      {
        text: 'Mengacak urutan token masukan hanya mengacak keluaran MLP dengan urutan yang sama.',
        correct: true,
        why: 'MLP yang sama diterapkan ke setiap token secara terpisah.',
      },
      {
        text: 'Dengan $\\phi$ = ReLU dan tanpa bias, $f(2x) = 2f(x)$.',
        correct: true,
        why: 'Untuk pengali positif, $\\text{ReLU}(2z) = 2\\,\\text{ReLU}(z)$.',
      },
      {
        text: 'Dengan $\\phi$ = GELU dan tanpa bias, $f(2x) = 2f(x)$.',
        correct: false,
        why: 'Gerbang GELU, $\\Phi(z)$, ikut berubah saat $z$ digandakan, jadi hasilnya tidak tepat dua kali.',
      },
      {
        text: 'Tanpa $\\phi$, lebar tengah $4d$ membuat MLP bisa mewakili pemetaan linear yang tidak bisa diwakili satu matriks $d \\times d$.',
        correct: false,
        why: 'Hasil kali $W_1W_2$ adalah matriks $d \\times d$. Pelebaran tanpa aktivasi tidak menambah kemampuan apa pun.',
      },
      {
        text: 'Dengan ReLU, bobot dan bias masuk satu neuron bisa dikali 10 dan bobot keluarnya dibagi 10 tanpa mengubah $f$.',
        correct: true,
        why: 'Pengali positif bisa melewati ReLU, lalu dihapus oleh bobot keluar.',
      },
    ],
    hint: 'Untuk pengali $\\alpha > 0$, cek apakah $\\phi(\\alpha z) = \\alpha\\,\\phi(z)$.',
    explanation:
      'Pernyataan terakhir paling berguna untuk riset. Pada MLP ReLU, **besar bobot masuk satu neuron tidak punya arti sendiri**, karena bisa ditukar dengan bobot keluarnya. Jadi memangkas neuron berdasarkan bobot masuk saja bisa membuang neuron yang penting: gunakan hasil kali panjang bobot masuk dan keluar, atau ukur pengaruhnya langsung. Bandingkan dengan soal $W_Q W_K^\\top$ di bab Self-Attention, idenya sama.\n\nPada GELU simetri ini tidak tepat berlaku, jadi skala bobot masuk memang memengaruhi bentuk gerbangnya.',
  },
  {
    id: 'ffn-linear-regions',
    kind: 'numeric',
    topic: 'Berapa potongan yang bisa dibuat MLP ReLU?',
    prompt:
      'MLP ReLU membagi ruang masukan menjadi daerah-daerah, dan di dalam setiap daerah fungsinya linear. Dengan masukan 1 angka, $n$ neuron memberi paling banyak $n + 1$ daerah.\n\nSekarang masukannya **2 angka**, dan lapisan tengahnya punya 16 neuron ReLU dengan bias. Paling banyak ada berapa daerah linear?',
    answer: 137,
    tolerance: 0,
    unit: 'daerah',
    hint: 'Setiap neuron menggambar satu garis lurus di bidang. Garis baru yang memotong $k$ garis lama menambah $k + 1$ daerah.',
    explanation:
      'Setiap neuron berganti keadaan (mati atau hidup) di sepanjang satu garis. Garis ke-$j$ memotong paling banyak $j-1$ garis sebelumnya, sehingga menambah $j$ daerah:\n\n$$1 + \\sum_{j=1}^{16} j = 1 + 16 + \\binom{16}{2} = 137$$\n\nJawaban $2^{16} = 65536$ menganggap semua kombinasi hidup–mati mungkin terjadi. Di 2 dimensi, sebagian besar kombinasi itu mustahil secara geometris.\n\nDaerahnya tumbuh cepat bersama dimensi masukan, dan lebih cepat lagi kalau lapisannya ditumpuk (Montúfar dkk., 2014). Tetapi ini batas atas dari segi kemampuan, bukan ramalan tentang apa yang benar-benar dipelajari model.',
    sources: [{ label: 'Montúfar dkk. (2014)', url: 'https://arxiv.org/abs/1402.1869' }],
  },
]
