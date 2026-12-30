import type { Question } from '../../lib/exercise'

export const CAUSAL_MASK_EXERCISES: Question[] = [
  {
    id: 'mask-leak-diagnosis',
    kind: 'choice',
    topic: 'Loss terlalu bagus untuk jadi kenyataan',
    prompt:
      'Kamu menulis Transformer sendiri. Loss latihan turun ke 0.05 dan loss validasi 0.06, jauh lebih rendah dari model sekelasnya. Tetapi teks yang dihasilkannya kacau.\n\nDugaan dan uji mana yang paling tepat?',
    options: [
      'Overfitting; tambah data latih dan dropout, lalu bandingkan loss-nya.',
      'Learning rate terlalu besar; turunkan 10 kali, lalu latih ulang dari awal.',
      'Temperature terlalu tinggi; hasilkan teks lagi dengan temperature mendekati 0.',
      'Masa depan bocor; ganti token di posisi $t+1$, lalu periksa apakah logit di posisi $t$ ikut berubah.',
      'Data validasi tercampur ke data latih; buat data validasi baru, lalu ukur ulang loss-nya.',
    ],
    answer: 3,
    hint: 'Loss validasi juga rendah. Apa yang tersedia saat menghitung loss, tetapi tidak ada saat menulis teks?',
    explanation:
      'Overfitting akan membuat loss validasi jauh lebih tinggi daripada loss latihan. Di sini keduanya rendah. Data validasi yang tercampur bisa menjelaskan loss rendah, tetapi tidak menjelaskan teks yang kacau: model yang hafal data latih tetap bisa menulis lancar.\n\nSatu hal yang ada saat menghitung loss dan tidak ada saat menulis adalah token berikutnya. Maskernya mungkin bergeser satu posisi, sehingga posisi $t$ bisa melihat $t+1$, yaitu jawabannya.\n\nUjinya deterministik dan tidak perlu melatih ulang: pada model causal yang benar, mengubah token $t+1$ **tidak boleh** mengubah logit di posisi $t$ sedikit pun. Jadikan ini tes otomatis setiap kali kamu mengubah kode attention.',
  },
  {
    id: 'mask-multiply-leak',
    kind: 'numeric',
    topic: 'Bug: mengalikan skor dengan nol',
    prompt:
      'Seorang rekan memasang masker dengan **mengalikan** skor dengan 0 untuk token masa depan, lalu menjalankan softmax. Untuk kueri di posisi 1, skor mentah atas empat token adalah $[2,\\ 1,\\ 3,\\ 0.5]$. Posisi 0 dan 1 boleh dilihat, posisi 2 dan 3 tidak.\n\nBerapa persen total bobot perhatian yang bocor ke masa depan?',
    answer: 16.52,
    tolerance: 0.3,
    unit: '%',
    hint: 'Setelah dikali, skornya menjadi $[2, 1, 0, 0]$. Berapa $e^0$?',
    explanation:
      'Skor 0 bukan berarti bobot 0, karena $e^0 = 1$:\n\n$$\\frac{e^0 + e^0}{e^2 + e^1 + e^0 + e^0} = \\frac{2}{7.389 + 2.718 + 2} \\approx 16.5\\%$$\n\nBug ini berbahaya karena tidak menimbulkan galat, dan bobotnya tetap berjumlah 1. Kebocorannya malah **lebih besar** kalau skor token yang sah bernilai negatif, karena 0 menjadi skor tertinggi.\n\nPerhatikan juga bahwa isi skor masa depan (3 dan 0.5) hilang, tetapi vektor **nilai**-nya tetap ikut terbawa. Model masih bisa belajar menyontek darinya. Yang benar adalah mengganti skornya dengan $-\\infty$.',
  },
  {
    id: 'mask-sliding-window',
    kind: 'numeric',
    topic: 'Seberapa jauh jendela geser bisa melihat?',
    prompt:
      'Sebuah model memakai attention jendela geser: di setiap lapisan, sebuah token hanya boleh melihat dirinya sendiri dan 3 token tepat sebelumnya (jendela $w = 4$). Modelnya punya 6 lapisan.\n\nPaling banyak berapa token masukan, termasuk token itu sendiri, yang bisa memengaruhi keluaran di satu posisi setelah lapisan terakhir?',
    answer: 19,
    tolerance: 0,
    unit: 'token',
    hint: 'Setiap lapisan menambah jangkauan ke belakang sebanyak $w - 1$, bukan $w$.',
    explanation:
      'Setelah satu lapisan, jangkauannya 3 token ke belakang. Di lapisan kedua, token yang 3 langkah di belakang sudah membawa informasi dari 3 langkah sebelumnya lagi. Jadi jangkauannya bertambah $w-1$ per lapisan:\n\n$$L(w-1) + 1 = 6 \\times 3 + 1 = 19$$\n\nJawaban 24 ($6 \\times 4$) menghitung token itu sendiri berulang kali. Mistral 7B memakai ide jendela geser seperti ini.\n\nTetapi ini hanya batas atas: informasi dari ujung jangkauan harus diteruskan oleh beberapa token perantara, dan bisa hilang di setiap langkah. “Secara teori terjangkau” dan “benar-benar dipakai” adalah dua klaim yang berbeda.',
    sources: [{ label: 'Jiang dkk. (2023), Mistral 7B', url: 'https://arxiv.org/abs/2310.06825' }],
  },
  {
    id: 'mask-cache-validity',
    kind: 'multi',
    topic: 'Kapan simpanan K dan V masih sah?',
    prompt:
      'Kamu menyimpan kunci dan nilai token lama di setiap lapisan, supaya tidak dihitung ulang saat satu token baru ditambahkan di akhir. Kunci disimpan **setelah** rotasi RoPE. Di rancangan mana saja simpanan lama itu tetap **sama persis** dengan hasil hitung ulang?',
    options: [
      {
        text: 'Masker causal biasa dengan RoPE, posisi dihitung dari 0 di awal teks.',
        correct: true,
        why: 'Token lama tidak melihat token baru, dan nomor posisinya tidak berubah.',
      },
      {
        text: 'Attention dua arah seperti BERT, dengan 12 lapisan.',
        correct: false,
        why: 'Token lama ikut melihat token baru, jadi isinya berubah mulai lapisan pertama. Kunci dan nilai lapisan berikutnya ikut berubah.',
      },
      {
        text: 'Prompt memakai attention dua arah, jawaban memakai masker causal, dan token baru ditambahkan ke jawaban.',
        correct: true,
        why: 'Prompt sudah lengkap dan tidak pernah melihat jawaban, jadi tidak ada token lama yang terpengaruh.',
      },
      {
        text: 'Masker causal dengan RoPE yang kecepatan putarnya diatur ulang mengikuti panjang teks saat ini.',
        correct: false,
        why: 'Begitu kecepatan putarnya berubah, semua kunci lama seharusnya diputar dengan sudut lain. Simpanannya basi.',
      },
      {
        text: 'Masker causal dengan ALiBi, bias jarak ditambahkan ke skor.',
        correct: true,
        why: 'Bias dihitung saat membuat skor dan tidak masuk ke kunci maupun nilai. Kunci dan nilai lama tidak berubah.',
      },
    ],
    hint: 'Untuk tiap rancangan, tanyakan dua hal: apakah token lama melihat token baru, dan apakah ada besaran di simpanan yang bergantung pada panjang teks?',
    explanation:
      'Simpanan sah kalau dua syarat terpenuhi: (1) representasi token lama tidak bergantung pada token baru, dan (2) tidak ada parameter di dalam simpanan yang berubah seiring panjang teks.\n\nMasker causal memenuhi syarat pertama, tetapi tidak menjamin yang kedua. Pelanggaran syarat kedua sering luput, karena modelnya tetap berjalan tanpa galat dan hanya sedikit lebih buruk. Uji yang tegas: bandingkan logit dari jalur bersimpanan dengan logit dari hitung ulang penuh.',
  },
  {
    id: 'mask-ppl-stride',
    kind: 'choice',
    topic: 'Perplexity yang turun tanpa mengubah model',
    prompt:
      'Model dengan konteks 1024 dievaluasi pada satu buku panjang. Protokol 1: buku dipotong menjadi blok 1024 token yang tidak tumpang tindih. Protokol 2: jendela 1024 digeser 512 token setiap langkah, dan hanya 512 token terakhir di tiap jendela yang dihitung loss-nya.\n\nApa yang akan terjadi, dan kenapa?',
    options: [
      'Hasilnya sama, karena model dan teksnya sama persis.',
      'Protokol 2 lebih rendah, karena setiap token yang dihitung punya sedikitnya 512 token konteks.',
      'Protokol 2 lebih rendah, karena sebagian token dihitung dua kali sehingga rata-ratanya lebih halus.',
      'Protokol 1 lebih rendah, karena setiap blok memakai penuh jendela 1024 token.',
      'Protokol 1 lebih rendah, karena tidak ada konteks yang diulang di antara jendela.',
    ],
    answer: 1,
    hint: 'Di protokol 1, berapa konteks yang dimiliki token pertama di setiap blok?',
    explanation:
      'Dengan masker causal, token ke-$t$ di sebuah jendela hanya punya $t$ token konteks. Di protokol 1, token di awal setiap blok harus ditebak hampir tanpa konteks, dan rata-rata konteksnya hanya sekitar 512 token. Di protokol 2, setiap token yang dihitung (kecuali di jendela pertama) punya 512 sampai 1023 token konteks. Menebaknya lebih mudah, jadi perplexity turun padahal modelnya sama.\n\nTidak ada token yang dihitung dua kali: separuh awal jendela hanya menjadi konteks.\n\nSelisih akibat protokol bisa lebih besar daripada selisih antarmodel yang diklaim sebuah makalah. Sebelum membandingkan angka dari dua makalah, cocokkan panjang konteks dan langkah gesernya.',
    sources: [
      { label: 'Hugging Face, Perplexity of fixed-length models', url: 'https://huggingface.co/docs/transformers/perplexity' },
    ],
  },
]
