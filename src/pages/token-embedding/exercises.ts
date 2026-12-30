import type { Question } from '../../lib/exercise'

export const TOKEN_EMBEDDING_EXERCISES: Question[] = [
  {
    id: 'emb-untied-share',
    kind: 'numeric',
    topic: 'Harga memisahkan tabel input dan output',
    prompt:
      'GPT-2 small punya 124439808 bobot, dengan kamus 50257 dan panjang vektor 768. Tabel input dan output-nya **berbagi** satu matriks.\n\nKalau tabel output dipisah menjadi matriks sendiri dan bagian lain tidak diubah, berapa persen dari seluruh bobot model yang baru dipegang oleh kedua tabel itu?',
    answer: 47.35,
    tolerance: 0.5,
    unit: '%',
    hint: 'Penyebutnya ikut berubah: total bobot bertambah satu tabel.',
    explanation:
      'Satu tabel berisi $50257 \\times 768 = 38\\,597\\,376$ bobot. Setelah dipisah ada dua tabel, dan totalnya ikut naik:\n\n$$\\frac{2 \\times 38\\,597\\,376}{124\\,439\\,808 + 38\\,597\\,376} = \\frac{77\\,194\\,752}{163\\,037\\,184} \\approx 47.3\\%$$\n\nKalau kamu mendapat 62%, penyebutnya masih total yang lama. Hampir separuh model kecil akan habis untuk tabel. Di model besar porsinya jauh lebih kecil, sehingga alasan menghemat bobot melemah. Karena itu hasil tentang berbagi tabel di model kecil belum tentu berlaku di model besar.',
    sources: [{ label: 'Press & Wolf (2017)', url: 'https://arxiv.org/abs/1608.05859' }],
  },
  {
    id: 'emb-gradient-rows',
    kind: 'choice',
    topic: 'Baris mana yang belajar?',
    prompt:
      'Sebuah model dilatih dengan cross-entropy penuh pada seluruh kamus $V$, dan tabel input $E$ **terpisah** dari tabel output $U$ (logit $= hU^\\top$). Satu langkah latihan memakai satu kalimat yang berisi 20 token berbeda.\n\nBaris mana yang mendapat gradien tidak nol dari loss?',
    options: [
      'Hanya 20 baris di $E$ dan 20 baris yang sama di $U$.',
      'Semua baris di $E$ dan semua baris di $U$.',
      'Semua baris di $E$, tetapi hanya baris token jawaban di $U$.',
      'Hanya baris token jawaban, baik di $E$ maupun di $U$.',
      'Paling banyak 20 baris di $E$, tetapi semua baris di $U$.',
    ],
    answer: 4,
    hint: 'Tulis turunan cross-entropy terhadap satu baris $U_j$. Kapan nilainya tepat nol?',
    explanation:
      'Baris $E$ hanya dibaca kalau tokennya muncul di masukan, jadi baris lain tidak ikut dalam hitungan. Di sisi output, softmax melibatkan seluruh kamus:\n\n$$\\frac{\\partial L}{\\partial U_j} = \\sum_t (p_{t,j} - y_{t,j})\\, h_t$$\n\nPeluang $p_{t,j}$ tidak pernah tepat nol, jadi setiap baris $U$ terdorong, termasuk token yang tidak muncul: ia didorong **menjauh** dari $h_t$.\n\nAkibat menariknya: kalau tabelnya **dibagi**, embedding token yang sangat langka tetap bergerak, tetapi hampir seluruhnya oleh dorongan “bukan kamu jawabannya”. Vektornya berubah tanpa pernah mempelajari maknanya.',
  },
  {
    id: 'emb-cosine-baseline',
    kind: 'choice',
    topic: 'Cosine similarity 0.7: mirip atau tidak?',
    prompt:
      'Kamu mengambil hidden state dari lapisan atas sebuah LLM. Cosine similarity antara “dokter” dan “perawat” adalah 0.70. Sebagai cek, kamu menghitung 10000 pasangan kata acak dan mendapat rata-rata 0.68 dengan simpangan baku 0.05.\n\nKesimpulan mana yang didukung data?',
    options: [
      'Kedua kata itu sangat mirip menurut model, karena 0.70 mendekati 1.',
      'Nilai 0.70 hampir tidak berarti di ruang ini; pusatkan vektornya atau laporkan nilai relatif terhadap pasangan acak.',
      'Model gagal mempelajari makna, karena pasangan acak seharusnya bernilai 0.',
      'Ada kesalahan hitung, karena di dimensi tinggi pasangan acak pasti hampir tegak lurus.',
      'Cosine similarity harus diganti jarak Euclidean, yang tidak punya masalah ini.',
    ],
    answer: 1,
    hint: 'Berapa simpangan baku jarak antara 0.70 dan nilai pasangan acak?',
    explanation:
      'Pasangan “dokter–perawat” hanya $(0.70-0.68)/0.05 = 0.4$ simpangan baku di atas pasangan acak. Nilai mutlaknya terlihat besar karena semua vektor menunjuk ke arah umum yang sama. Gejala ini disebut **anisotropi**, dan Ethayarajh (2019) menemukannya di lapisan-lapisan BERT, ELMo, dan GPT-2.\n\nVektor acak memang hampir tegak lurus di dimensi tinggi, tetapi hanya kalau arahnya tersebar merata. Hidden state tidak begitu. Itu juga bukan bukti model gagal: informasinya bisa berada di selisih terhadap arah umum tadi. Jarak Euclidean pun terpengaruh oleh struktur yang sama.\n\nKebiasaan yang baik: jangan pernah melaporkan cosine similarity tanpa pembanding acak.',
    sources: [{ label: 'Ethayarajh (2019)', url: 'https://arxiv.org/abs/1909.00512' }],
  },
  {
    id: 'emb-random-cosine',
    kind: 'numeric',
    topic: 'Ambang kebetulan di dimensi tinggi',
    prompt:
      'Dua vektor diambil acak dan saling bebas, dengan arah yang tersebar merata di ruang berdimensi $d = 768$. Cosine similarity-nya punya rata-rata 0.\n\nBerapa nilai cosine similarity yang tepat berada 3 simpangan baku di atas rata-rata itu?',
    answer: 0.108,
    tolerance: 0.002,
    hint: 'Karena arah merata, anggap vektor pertama $= (1, 0, \\dots, 0)$. Berapa rata-rata kuadrat satu koordinat dari vektor satuan?',
    explanation:
      'Putar ruangnya sampai vektor pertama menjadi $(1,0,\\dots,0)$. Cosine-nya tinggal koordinat pertama $u_1$ dari vektor satuan acak $u$. Karena $\\sum_i u_i^2 = 1$ dan semua koordinat setara, $\\mathbb{E}[u_1^2] = 1/d$. Jadi simpangan bakunya $1/\\sqrt{d}$:\n\n$$3 \\times \\frac{1}{\\sqrt{768}} \\approx 3 \\times 0.0361 = 0.108$$\n\nDi ruang yang benar-benar merata, nilai 0.2 saja sudah luar biasa. Di ruang 2 dimensi seperti demo bab ini, 0.2 tidak berarti apa-apa. Arti sebuah nilai cosine bergantung pada dimensinya, dan juga pada asumsi “merata” yang di model sungguhan sering dilanggar (lihat soal sebelumnya).',
  },
  {
    id: 'emb-rotation',
    kind: 'multi',
    topic: 'Apakah dimensi ke-42 punya makna?',
    prompt:
      'Ambil matriks rotasi $R$ (ortogonal, acak, $d \\times d$). Ganti semua embedding $E$ dengan $ER$ dan semua hidden state $h$ dengan $hR$. Tabel output berbagi dengan tabel input. Mana saja pernyataan yang benar?',
    options: [
      {
        text: 'Cosine similarity antara setiap pasangan embedding tidak berubah.',
        correct: true,
        why: 'Rotasi menjaga dot product dan panjang: $(aR)(bR)^\\top = aRR^\\top b^\\top = ab^\\top$.',
      },
      {
        text: 'Logit $hE^\\top$ tidak berubah.',
        correct: true,
        why: '$(hR)(ER)^\\top = hRR^\\top E^\\top = hE^\\top$. Tebakan model sama persis.',
      },
      {
        text: 'Kalau dimensi ke-42 tadinya mewakili “kata benda”, sesudah rotasi ia tetap mewakili “kata benda”.',
        correct: false,
        why: 'Setelah rotasi, setiap dimensi adalah campuran semua dimensi lama. Yang bertahan adalah arah, bukan nomor kolom.',
      },
      {
        text: 'LayerNorm dengan $\\gamma$ berbeda per dimensi memberi hasil yang sama, hanya ikut terotasi.',
        correct: false,
        why: 'LayerNorm mengurangi rata-rata antar dimensi dan mengalikan tiap dimensi dengan $\\gamma_i$. Keduanya terikat pada sumbu, jadi tidak bisa ditukar urutannya dengan rotasi.',
      },
      {
        text: 'RMSNorm dengan satu $\\gamma$ yang sama untuk semua dimensi memberi hasil yang sama, hanya ikut terotasi.',
        correct: true,
        why: 'RMS hanya bergantung pada panjang vektor, dan panjang tidak berubah oleh rotasi.',
      },
    ],
    hint: 'Pisahkan operasi yang hanya memakai dot product atau panjang dari operasi yang bekerja per dimensi.',
    explanation:
      'Kalau sebuah operasi hanya memakai dot product, ia tidak bisa membedakan ruang asli dari ruang yang diputar. Untuk operasi seperti itu, “dimensi ke-42” tidak punya kedudukan istimewa, dan mengartikannya sendirian belum berdasar.\n\nYang merusak simetri ini adalah operasi per dimensi: $\\gamma$ per dimensi, pengurangan rata-rata, dan juga pengoptimal seperti Adam yang menskalakan tiap bobot sendiri-sendiri. Jadi klaim “dimensi ini berarti X” bukan mustahil, tetapi butuh bukti. Uji pembandingnya: apakah arah acak juga terlihat bermakna dengan cara yang sama?',
  },
]
