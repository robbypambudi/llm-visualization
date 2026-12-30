import type { Question } from '../../lib/exercise'

export const MULTI_HEAD_EXERCISES: Question[] = [
  {
    id: 'mha-gqa-params',
    kind: 'numeric',
    topic: 'GQA menghemat apa, sebenarnya?',
    prompt:
      'LLaMA 3 8B punya $d_{model} = 4096$, 32 kepala kueri berukuran 128, dan 8 set kunci–nilai. Simpanan K dan V-nya 4 kali lebih kecil daripada multi-head biasa.\n\nBerapa persen **bobot attention** ($W_Q, W_K, W_V, W_O$, tanpa bias) yang dihemat dibanding multi-head biasa dengan 32 set kunci–nilai?',
    answer: 37.5,
    tolerance: 0.2,
    unit: '%',
    hint: 'Hanya dua dari empat matriks yang mengecil.',
    explanation:
      'Multi-head biasa: $4 \\times 4096^2 = 67.1$ juta bobot. Dengan 8 set KV, $W_K$ dan $W_V$ masing-masing hanya $4096 \\times 1024$:\n\n$$1 - \\frac{2 \\cdot 4096^2 + 2 \\cdot 4096 \\cdot 1024}{4 \\cdot 4096^2} = 1 - \\frac{2 + 0.5}{4} = 37.5\\%$$\n\nSimpanan mengecil 75%, tetapi bobot attention hanya 37.5%, dan bobot seluruh model jauh lebih sedikit lagi karena MLP mendominasi. Jadi keuntungan utama GQA ada di **memori dan kecepatan saat menulis teks**, bukan di ukuran model. Saat membaca klaim “4 kali lebih hemat”, selalu tanyakan: hemat apa?',
    sources: [{ label: 'Ainslie dkk. (2023), GQA', url: 'https://arxiv.org/abs/2305.13245' }],
  },
  {
    id: 'mha-single-ablation',
    kind: 'choice',
    topic: 'Menghapus kepala satu per satu',
    prompt:
      'Kamu menonaktifkan 144 kepala GPT-2 small satu per satu. Setiap kali, akurasi pada tugasmu turun kurang dari 0.5%. Kamu ingin menulis: “Tidak ada kepala yang penting untuk tugas ini.”\n\nKenapa kesimpulan itu belum sah?',
    options: [
      'Karena 0.5% dikali 144 kepala berarti total penurunannya 72%.',
      'Karena menonaktifkan kepala juga mengubah jumlah bobot, sehingga perbandingannya tidak adil.',
      'Karena akurasi seharusnya diganti dengan loss, yang selalu turun kalau kepala dihapus.',
      'Karena model harus dilatih ulang dulu setelah setiap kepala dihapus.',
      'Karena kepala lain bisa mengambil alih; kepala yang saling menggantikan baru terlihat kalau dihapus bersama.',
    ],
    answer: 4,
    hint: 'Bayangkan dua kepala yang mengerjakan hal yang persis sama. Apa hasil ablasi satu per satu?',
    explanation:
      'Kalau dua kepala menyediakan informasi yang sama, menghapus salah satunya tidak berpengaruh, padahal menghapus keduanya bisa fatal. Ablasi tunggal mengukur “apakah kepala ini **tak tergantikan**”, bukan “apakah kepala ini **dipakai**”. McGrath dkk. (2023) bahkan menemukan lapisan berikutnya bisa mengimbangi lapisan attention yang dihapus, dan menyebutnya efek Hydra.\n\nMengalikan 0.5% dengan 144 salah karena alasan yang sama: pengaruhnya tidak bisa dijumlahkan.\n\nRancangan yang lebih kuat: hapus kepala secara berkelompok atau bertahap, dan ukur juga pengaruh langsung tiap kepala. Laporkan pula cara menghapusnya, karena mengganti dengan nol dan mengganti dengan rata-rata bisa memberi hasil berbeda.',
    sources: [
      { label: 'McGrath dkk. (2023), The Hydra Effect', url: 'https://arxiv.org/abs/2307.15771' },
      { label: 'Michel dkk. (2019)', url: 'https://arxiv.org/abs/1905.10650' },
    ],
  },
  {
    id: 'mha-induction-composition',
    kind: 'choice',
    topic: 'Dari mana induction head tahu?',
    prompt:
      'Di sebuah model 2 lapisan, kepala X di lapisan 2 adalah induction head: saat membaca A pada deretan “A B … A”, ia menunjuk ke B. Kamu menonaktifkan satu kepala “kata sebelumnya” di **lapisan 1**. Bobot kepala X tidak disentuh, tetapi pola induksinya hilang.\n\nPenjelasan mana yang paling tepat?',
    options: [
      'Kueri kepala X dibuat dari keluaran kepala lapisan 1, yang memberi tahu posisi A yang pertama.',
      'Kepala lapisan 1 menyalin token B langsung ke logit, dan kepala X hanya meneruskannya.',
      'Kunci kepala X di posisi B membaca “token sebelumku adalah A”, yang ditulis kepala lapisan 1.',
      'Menonaktifkan kepala mengubah skala LayerNorm, sehingga softmax kepala X menjadi merata.',
      'Kepala X mengambil nilai (value) dari kepala lapisan 1, jadi tanpa itu tidak ada yang disalin.',
    ],
    answer: 2,
    hint: 'Kueri di A mencari sesuatu yang cocok di posisi B. Dari embedding B saja, bisakah diketahui bahwa sebelumnya ada A?',
    explanation:
      'Kepala X di token A (kedua) bertanya: “posisi mana yang **didahului** oleh A?” Embedding B sendiri tidak tahu apa yang mendahuluinya. Kepala lapisan 1 menulis informasi itu ke jalur residual di posisi B, lalu $W_K$ kepala X membacanya sebagai kunci. Elhage dkk. (2021) menyebut hubungan ini **K-composition**.\n\nIni juga alasan induction head dengan mekanisme ini tidak bisa muncul di model satu lapisan: butuh dua langkah berurutan.\n\nPenjelasan LayerNorm mungkin menyumbang gangguan kecil, tetapi tidak menjelaskan hilangnya pola secara khusus. Untuk memastikannya, hapus kepala lain di lapisan 1 yang tulisannya sama besar. Kalau induksi tetap utuh, penjelasan skala gugur.',
    sources: [
      { label: 'Elhage dkk. (2021)', url: 'https://transformer-circuits.pub/2021/framework/index.html' },
      {
        label: 'Olsson dkk. (2022)',
        url: 'https://transformer-circuits.pub/2022/in-context-learning-and-induction-heads/index.html',
      },
    ],
  },
  {
    id: 'mha-structure',
    kind: 'multi',
    topic: 'Yang benar tentang banyak kepala',
    prompt:
      'Untuk multi-head attention standar dengan $d_k = d_{model}/h$, mana saja pernyataan yang benar?',
    options: [
      {
        text: 'Jumlah bobot $W_Q, W_K, W_V, W_O$ tidak bergantung pada $h$.',
        correct: true,
        why: 'Totalnya selalu $4d_{model}^2$ (tanpa bias). Kepala hanya membagi matriks yang sama.',
      },
      {
        text: 'Memori untuk menyimpan semua matriks bobot perhatian ($n \\times n$) tidak bergantung pada $h$.',
        correct: false,
        why: 'Setiap kepala punya matriks $n \\times n$ sendiri, jadi memorinya sebanding dengan $h$.',
      },
      {
        text: 'Keluarannya sama dengan jumlah sumbangan tiap kepala, masing-masing lewat potongan $W_O$ miliknya.',
        correct: true,
        why: 'Menyambung lalu mengalikan dengan $W_O$ setara dengan $\\sum_i \\text{head}_i W_O^{(i)}$.',
      },
      {
        text: 'Menukar urutan dua kepala, beserta potongan $W_O$ masing-masing, tidak mengubah keluaran.',
        correct: true,
        why: 'Penjumlahan tidak peduli urutan. Nomor kepala hanyalah label.',
      },
      {
        text: 'Kepala nomor 5 dari dua pelatihan dengan seed berbeda bisa langsung dibandingkan perannya.',
        correct: false,
        why: 'Karena nomor kepala hanya label, tidak ada alasan peran yang sama jatuh ke nomor yang sama.',
      },
    ],
    hint: 'Tulis ulang $\\text{Concat}(\\text{head}_1, \\dots, \\text{head}_h)W_O$ sebagai penjumlahan.',
    explanation:
      'Bentuk $\\sum_i \\text{head}_i W_O^{(i)}$ menjelaskan hampir semuanya. Karena berupa penjumlahan, sumbangan setiap kepala ke jalur residual bisa dipisahkan dan dianalisis sendiri-sendiri. Dan karena penjumlahan tidak peduli urutan, nomor kepala tidak punya arti.\n\nKalau ingin membandingkan kepala antar model, cocokkan dulu berdasarkan perilakunya, misalnya skor induksi pada teks acak yang diulang, bukan berdasarkan nomornya.',
    sources: [{ label: 'Elhage dkk. (2021)', url: 'https://transformer-circuits.pub/2021/framework/index.html' }],
  },
  {
    id: 'mha-multiple-testing',
    kind: 'numeric',
    topic: 'Berburu kepala yang “signifikan”',
    prompt:
      'Kamu menguji apakah masing-masing dari 144 kepala GPT-2 small berkaitan dengan struktur kalimat. Setiap kepala diuji dengan ambang $p < 0.05$.\n\nAndaikan sebenarnya **tidak ada satu pun** kepala yang berkaitan. Rata-rata berapa kepala yang tetap akan terlihat signifikan?',
    answer: 7.2,
    tolerance: 0.2,
    unit: 'kepala',
    hint: 'Kalau tidak ada pengaruh apa pun, berapa peluang satu uji tetap lolos ambang?',
    explanation:
      'Kalau tidak ada pengaruh, setiap uji tetap lolos dengan peluang 5%:\n\n$$144 \\times 0.05 = 7.2$$\n\nJadi menemukan “7 kepala sintaksis” dengan cara ini persis seperti yang diharapkan dari kebetulan murni. Hitungan rata-rata ini berlaku walaupun uji-ujinya tidak saling bebas.\n\nPerbaikannya: koreksi uji berganda (Bonferroni memakai ambang $0.05/144 \\approx 0.00035$), lalu periksa ulang kepala yang lolos pada data baru yang tidak dipakai saat mencari.',
  },
]
