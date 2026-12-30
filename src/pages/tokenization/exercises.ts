import type { Question } from '../../lib/exercise'

export const TOKENIZATION_EXERCISES: Question[] = [
  {
    id: 'tok-bits-per-byte',
    kind: 'choice',
    topic: 'Membandingkan loss dua tokenizer',
    prompt:
      'Dua model diuji pada teks yang sama persis, tetapi tokenizer-nya berbeda.\n\nModel A: loss 2.40 nat per token, rata-rata 4.0 byte per token.\n\nModel B: loss 2.10 nat per token, rata-rata 3.0 byte per token.\n\nSebuah laporan menulis “B lebih baik karena loss-nya lebih rendah”. Kesimpulan mana yang sah?',
    options: [
      'B lebih baik, karena loss per token memang ukuran baku untuk model bahasa.',
      'B lebih baik, karena token yang lebih pendek berarti tugas menebaknya lebih sulit.',
      'A lebih baik, karena total loss-nya untuk teks itu lebih kecil daripada total loss B.',
      'Keduanya setara, karena selisih loss tertutup oleh selisih panjang token.',
      'Tidak bisa dibandingkan sama sekali, karena kamus kedua model berbeda.',
    ],
    answer: 2,
    hint: 'Teksnya sama, tetapi jumlah tokennya tidak. Cari satuan yang tidak bergantung pada tokenizer.',
    explanation:
      'Loss per token dibagi dengan jumlah token yang berbeda, jadi satuannya tidak sama. Ubah dulu ke satuan yang dimiliki bersama, yaitu byte:\n\n$$A: \\frac{2.40}{4.0} = 0.60 \\text{ nat/byte} \\qquad B: \\frac{2.10}{3.0} = 0.70 \\text{ nat/byte}$$\n\nUntuk teks yang sama, A memberi peluang total yang lebih tinggi. B terlihat unggul hanya karena soalnya dipecah menjadi lebih banyak tebakan kecil.\n\nPilihan “tidak bisa dibandingkan” terlalu pesimis: selama kedua tokenizer mewakili teks yang sama tanpa kehilangan informasi, bits-per-byte adalah pembanding yang wajar. Dalam riset, curigai setiap perbandingan perplexity antarmodel yang tokenizer-nya berbeda.',
  },
  {
    id: 'tok-merge-order',
    kind: 'choice',
    topic: 'Menjalankan BPE dengan tangan',
    prompt:
      'Sebuah tokenizer BPE punya empat aturan penggabungan, terurut dari prioritas tertinggi:\n\n`1. a + n`   `2. k + an`   `3. m + a`   `4. ma + k`\n\nBagaimana kata `makanan` dipotong?',
    options: ['`ma` `kan` `an`', '`mak` `an` `an`', '`ma` `k` `an` `an`', '`makan` `an`', '`m` `a` `kan` `an`'],
    answer: 0,
    hint: 'BPE tidak membaca dari kiri lalu mengambil potongan terpanjang. Ia menjalankan aturan menurut prioritas.',
    explanation:
      'Jalankan aturan satu per satu pada `m a k a n a n`:\n\n1) `a + n` menghasilkan `m a k an an`. 2) `k + an` menghasilkan `m a kan an`. 3) `m + a` menghasilkan `ma kan an`. 4) `ma + k` tidak bisa dipakai, karena `k` sudah terserap ke dalam `kan`.\n\nHasil `mak an an` muncul kalau kamu mengambil potongan terpanjang dari kiri. `mak` memang ada di kamus, tetapi BPE tidak pernah sampai ke sana. Akibatnya bagi riset: dua program dengan **kamus yang sama** bisa memotong teks secara berbeda kalau algoritma pemotongannya berbeda. Kalau hasil replikasimu meleset, periksa ini juga.',
    sources: [{ label: 'Sennrich dkk. (2016)', url: 'https://arxiv.org/abs/1508.07909' }],
  },
  {
    id: 'tok-undertrained',
    kind: 'choice',
    topic: 'Token yang membuat model kacau',
    prompt:
      'Kamu menemukan satu token yang membuat model berperilaku aneh setiap kali muncul di prompt: ia tidak bisa mengulang token itu dan jawabannya melantur. Token itu ada di kamus sebagai satu token utuh.\n\nHipotesis dan uji mana yang paling masuk akal untuk dikerjakan pertama?',
    options: [
      'Tokennya terlalu panjang; uji dengan mengukur panjang karakter semua token di kamus.',
      'Softmax jenuh untuk ID yang besar; uji dengan mengurutkan ulang ID di kamus.',
      'Kamusnya terlalu kecil; uji dengan melatih tokenizer baru yang lebih besar.',
      'Token itu nyaris tidak ada di data latih model; uji dengan menghitung frekuensinya dan memeriksa embedding-nya.',
      'Positional encoding bertabrakan dengan embedding token itu; uji dengan memindahkan posisinya.',
    ],
    answer: 3,
    hint: 'Tokenizer dan model dilatih di dua tahap terpisah. Apa yang terjadi kalau datanya tidak sama?',
    explanation:
      'Kamus dibekukan sebelum model dilatih, sering kali dari kumpulan teks yang berbeda. Sebuah string bisa sering muncul di data tokenizer sehingga mendapat token sendiri, tetapi hampir tidak ada di data latih model. Baris embedding-nya nyaris tidak pernah belajar dari konteks apa pun, jadi model menerima vektor yang tidak bermakna baginya.\n\nUjinya murah dan langsung menyasar penyebab: hitung frekuensi token di data latih. Kalau datanya tidak tersedia, periksa embedding-nya, karena token yang kurang terlatih cenderung punya vektor yang tidak lazim. Land dan Bartolo (2024) memakai petunjuk dari bobot seperti ini untuk mencari token bermasalah secara otomatis.\n\nID hanyalah nomor baris, jadi besar kecilnya tidak memengaruhi softmax.',
    sources: [{ label: 'Land & Bartolo (2024), Fishing for Magikarp', url: 'https://arxiv.org/abs/2405.05417' }],
  },
  {
    id: 'tok-byte-invariants',
    kind: 'multi',
    topic: 'Sifat yang dijamin BPE level byte',
    prompt:
      'Kamu menulis tes otomatis untuk tokenizer BPE level byte (seperti GPT-2), tanpa token spesial. Teks masukannya selalu UTF-8 yang sah. Mana saja sifat yang **pasti** berlaku untuk semua masukan?',
    options: [
      {
        text: 'Setiap teks bisa ditokenisasi tanpa token “tidak dikenal”.',
        correct: true,
        why: 'Ke-256 byte sudah ada di kamus dasar, jadi selalu ada cara memotong teks apa pun.',
      },
      {
        text: '`encode(a + b)` sama dengan `encode(a)` disambung `encode(b)`.',
        correct: false,
        why: 'Penggabungan bisa terjadi melintasi sambungan. Ini sumber bug umum saat prompt dan jawaban ditokenisasi terpisah.',
      },
      {
        text: '`decode(encode(s))` sama dengan `s`.',
        correct: true,
        why: 'Penggabungan tidak membuang byte, jadi menyambung isi token selalu mengembalikan teks asli.',
      },
      {
        text: '`encode(decode(ids))` sama dengan `ids`, untuk deretan ID apa pun.',
        correct: false,
        why: 'Satu teks bisa diwakili banyak deretan ID. `encode` selalu memilih satu bentuk baku, padahal model bebas menghasilkan yang lain.',
      },
      {
        text: 'Setiap token, kalau di-decode sendirian, menghasilkan teks UTF-8 yang sah.',
        correct: false,
        why: 'Satu token bisa berisi sepotong byte dari sebuah emoji atau aksara. Karena itu decode saat streaming harus menunggu byte-nya lengkap.',
      },
    ],
    hint: 'Untuk setiap pernyataan, cari satu contoh penyangkal: emoji, potongan kata di sambungan, dan ID huruf satuan.',
    explanation:
      'Pegangannya: teks ke token adalah pemetaan **tanpa kehilangan informasi**, tetapi **tidak satu-satu ke arah sebaliknya**. Setiap teks punya satu bentuk baku, sedangkan banyak deretan token bisa menghasilkan teks yang sama. Misalnya, ID untuk huruf `t`, `h`, `e` menghasilkan “the”, tetapi `encode("the")` mengembalikan satu token.\n\nIni penting saat menghitung peluang sebuah jawaban: kalau batas prompt dan jawaban ditokenisasi berbeda dari saat pelatihan, kamu mengukur peluang deretan yang jarang dilihat model.',
  },
  {
    id: 'tok-digit-direction',
    kind: 'choice',
    topic: 'Mengisolasi pengaruh tokenisasi pada berhitung',
    prompt:
      'GPT-4o memotong angka per 3 digit dari kiri, jadi `1234567` menjadi `123` `456` `7`. Kamu menduga arah pemotongan ini mengganggu penjumlahan, karena nilai tempat (satuan, ribuan) tidak sejajar.\n\nEksperimen mana yang paling bersih untuk menguji dugaan itu?',
    options: [
      'Bandingkan GPT-4o dengan GPT-2 pada soal penjumlahan yang sama.',
      'Pada model dan soal yang sama, bandingkan format `1,234,567` dengan `123,456,7`.',
      'Pada model yang sama, bandingkan soal angka 3 digit dengan soal angka 7 digit.',
      'Pada model dan soal yang sama, bandingkan format `1234567` dengan ejaan “satu juta dua ratus …”.',
      'Latih ulang model dengan kamus dua kali lebih besar, lalu ukur soal yang sama.',
    ],
    answer: 1,
    hint: 'Cari pasangan kondisi yang hanya berbeda pada satu hal. Hitung juga jumlah tokennya.',
    explanation:
      'Kedua format memakai model yang sama, soal yang sama, pemisah yang sama, dan jumlah token yang sama (5). Satu-satunya yang berubah adalah letak batas kelompok: sejajar dengan nilai tempat atau tidak. Selisih akurasinya bisa dikaitkan ke arah pemotongan.\n\nPilihan lain mencampur beberapa sebab. GPT-2 berbeda dalam segala hal. Soal 7 digit memang lebih sulit. Ejaan kata mengubah jumlah token dan seberapa sering format itu ada di data latih. Melatih ulang mengubah seluruh model.\n\nSatu catatan jujur: `1,234,567` juga lebih lazim di data latih daripada `123,456,7`, jadi kelaziman format masih menjadi pengganggu. Peneliti yang teliti menambahkan kontrol untuk itu, misalnya mengulang uji dengan pemisah lain.',
    sources: [{ label: 'Singh & Strouse (2024), Tokenization counts', url: 'https://arxiv.org/abs/2402.14903' }],
  },
]
