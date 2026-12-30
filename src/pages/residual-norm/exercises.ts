import type { Question } from '../../lib/exercise'

export const RESIDUAL_NORM_EXERCISES: Question[] = [
  {
    id: 'res-init-scale',
    kind: 'numeric',
    topic: 'Pertumbuhan jalur residual saat inisialisasi',
    prompt:
      'GPT-2 small punya 12 blok, jadi ada $N = 24$ sub-lapisan yang menulis ke jalur residual. Andaikan setiap angka di input punya varians 1, dan setiap tulisan juga punya varians 1 serta saling bebas dengan yang lain.\n\nGPT-2 mengalikan bobot yang menulis ke jalur residual dengan $1/\\sqrt{N}$. Dengan penskalaan itu, berapa **simpangan baku** setiap angka di ujung jalur residual?',
    answer: 1.414,
    tolerance: 0.015,
    hint: 'Untuk peubah yang saling bebas, yang dijumlahkan adalah variansnya. Mengalikan dengan $a$ mengubah varians sebesar $a^2$.',
    explanation:
      'Setiap tulisan yang diskalakan punya varians $1/24$. Jumlah 24 tulisan punya varians 1, ditambah varians input 1:\n\n$$\\sqrt{1 + 24 \\cdot \\tfrac{1}{24}} = \\sqrt{2} \\approx 1.41$$\n\nTanpa penskalaan, hasilnya $\\sqrt{1 + 24} = 5$, dan terus membesar seiring kedalaman. Dengan penskalaan, hasilnya $\\sqrt2$ **berapa pun jumlah lapisannya**. Itulah gunanya: model 12 blok dan 48 blok mulai dari kondisi yang serupa.\n\nAsumsi “saling bebas” hanya masuk akal di awal. Selama pelatihan, sub-lapisan belajar menulis ke arah yang berkaitan, jadi hitungan ini tidak berlaku untuk model yang sudah jadi.',
    sources: [
      {
        label: 'Radford dkk. (2019), §2.3',
        url: 'https://cdn.openai.com/better-language-models/language_models_are_unsupervised_multitask_learners.pdf',
      },
    ],
  },
  {
    id: 'res-direct-logit',
    kind: 'choice',
    topic: 'Membagi logit ke tiap komponen',
    prompt:
      'Di model Pre-LN, vektor akhir adalah jumlah semua tulisan: $x = \\sum_c x_c$. Logitnya $\\text{LN}_f(x)\\,U^\\top$. Kamu ingin melaporkan sumbangan setiap kepala dan MLP ke logit, dengan jumlah seluruh sumbangan tepat sama dengan logit aslinya.\n\nBagaimana memperlakukan $\\text{LN}_f$?',
    options: [
      'Pakai simpangan baku dari $x$ penuh sebagai pembagi tetap untuk semua komponen.',
      'Terapkan $\\text{LN}_f$ ke setiap komponen sendiri-sendiri, lalu jumlahkan logitnya.',
      'Abaikan $\\text{LN}_f$, karena ia hanya mengubah skala dan tidak mengubah urutan logit.',
      'Bagi setiap komponen dengan jumlah komponen, supaya totalnya ternormalkan.',
      'Hapus tiap komponen bergantian, hitung ulang logit, lalu jumlahkan semua selisihnya.',
    ],
    answer: 0,
    hint: 'Bagian mana dari LayerNorm yang tidak linear: pengurangan rata-rata, atau pembagian dengan simpangan baku?',
    explanation:
      'Pengurangan rata-rata dan perkalian $\\gamma$ bersifat linear. Satu-satunya bagian yang tidak linear adalah pembagi $\\sigma(x)$. Kalau $\\sigma$ dibekukan pada nilai dari $x$ penuh, seluruh operasi menjadi linear dan bisa dibagi per komponen, dengan bias $\\beta$ sebagai suku tersendiri. Jumlahnya tepat sama dengan logit asli.\n\nMenormalkan tiap komponen sendiri-sendiri membuat tulisan kecil tampak sebesar tulisan besar, dan jumlahnya tidak cocok. Mengabaikan $\\text{LN}_f$ juga membuat jumlahnya meleset. Ablasi bergantian menjawab pertanyaan lain, dan selisihnya tidak harus berjumlah sama dengan logit.\n\nBatasannya: ini hanya mengukur pengaruh **langsung** ke logit. Kepala yang bekerja lewat lapisan berikutnya akan terlihat tidak penting.',
    sources: [{ label: 'Elhage dkk. (2021)', url: 'https://transformer-circuits.pub/2021/framework/index.html' }],
  },
  {
    id: 'res-norm-invariance',
    kind: 'multi',
    topic: 'Apa yang dibuang oleh normalisasi?',
    prompt:
      'Anggap $\\varepsilon = 0$, dan tanpa $\\gamma$ dan $\\beta$. Vektor $x$ punya $d$ angka yang tidak semuanya sama. Mana saja pernyataan yang benar?',
    options: [
      {
        text: '$\\text{LN}(3x + 5) = \\text{LN}(x)$',
        correct: true,
        why: 'Geseran hilang oleh pengurangan rata-rata, pengali positif hilang oleh pembagian.',
      },
      {
        text: '$\\text{LN}(-x) = \\text{LN}(x)$',
        correct: false,
        why: 'Simpangan baku selalu positif, jadi tandanya bertahan: $\\text{LN}(-x) = -\\text{LN}(x)$.',
      },
      {
        text: '$\\text{RMSNorm}(x + 5) = \\text{RMSNorm}(x)$',
        correct: false,
        why: 'RMSNorm tidak mengurangi rata-rata, jadi geseran tetap terasa.',
      },
      {
        text: 'Panjang vektor $\\text{LN}(x)$ selalu $\\sqrt{d}$, apa pun $x$-nya.',
        correct: true,
        why: 'Variansnya 1 dan rata-ratanya 0, jadi jumlah kuadratnya $d$.',
      },
      {
        text: 'Di Pre-LN, kalau jalur residual $x$ digandakan, keluaran $\\text{Sub}(\\text{LN}(x))$ ikut berlipat dua.',
        correct: false,
        why: 'LN membuang skala, jadi keluarannya sama. Akibatnya, pengaruh relatif tulisan itu terhadap $x$ justru tinggal separuh.',
      },
    ],
    hint: 'Coba dengan $x = (1, 2, 3)$ untuk setiap pernyataan.',
    explanation:
      'LayerNorm memetakan semua vektor ke bola berjari-jari $\\sqrt{d}$ yang tegak lurus terhadap $(1,1,\\dots,1)$. Hanya **arah** simpangan dari rata-rata yang bertahan.\n\nPernyataan terakhir punya akibat praktis. Di Pre-LN, jalur residual yang terus membesar membuat setiap sub-lapisan baru makin sulit mengubah arahnya, karena tulisannya berukuran tetap sementara $x$ makin panjang. Jadi panjang jalur residual ikut menentukan seberapa berpengaruh lapisan-lapisan atas, dan perlu diperiksa sebelum menyimpulkan “lapisan atas tidak melakukan apa-apa”.',
    sources: [
      { label: 'Ba dkk. (2016)', url: 'https://arxiv.org/abs/1607.06450' },
      { label: 'Zhang & Sennrich (2019)', url: 'https://arxiv.org/abs/1910.07467' },
    ],
  },
  {
    id: 'res-prepost-comparison',
    kind: 'choice',
    topic: 'Pre-LN menang, tetapi adilkah?',
    prompt:
      'Kamu melatih dua model identik kecuali letak LayerNorm, dengan learning rate yang sama dan **tanpa warm-up**. Post-LN gagal konvergen, Pre-LN berhasil.\n\nKesimpulan mana yang didukung eksperimen ini?',
    options: [
      'Pre-LN menghasilkan model akhir yang lebih baik daripada Post-LN.',
      'Post-LN tidak bisa dipakai untuk melatih Transformer.',
      'Kegagalan itu membuktikan gradien Post-LN lenyap di lapisan awal.',
      'Pada resep ini Pre-LN lebih stabil; soal kualitas akhir, setiap varian harus disetel sendiri dulu.',
      'Tidak ada yang bisa disimpulkan, karena dua arsitektur berbeda tidak boleh dibandingkan.',
    ],
    answer: 3,
    hint: 'Resep pelatihannya sama untuk keduanya. Apakah resep itu sama-sama cocok untuk keduanya?',
    explanation:
      'Eksperimen ini menguji satu resep, dan resep itu kebetulan menguntungkan Pre-LN. Xiong dkk. (2020) menunjukkan Post-LN punya gradien besar di dekat output pada awal pelatihan, sehingga butuh warm-up. Jadi hasilnya sah sebagai bukti tentang **kestabilan**, bukan tentang kualitas akhir. Transformer asli memakai Post-LN dan terlatih dengan baik, dengan warm-up.\n\nPrinsipnya: “hyperparameter sama” belum tentu berarti “perbandingan adil”. Beri setiap varian anggaran penyetelan yang sama, lalu bandingkan hasil terbaiknya dengan beberapa seed. Kalau yang ingin kamu klaim adalah ketahanan terhadap penyetelan, laporkan hasil di seluruh rentang learning rate.\n\nDan untuk mengklaim **sebabnya** gradien, gradiennya harus diukur.',
    sources: [{ label: 'Xiong dkk. (2020)', url: 'https://arxiv.org/abs/2002.04745' }],
  },
  {
    id: 'res-gradient-growth',
    kind: 'numeric',
    topic: 'Jalur residual tidak menjamin gradien jinak',
    prompt:
      'Sederhanakan LLaMA 3 8B menjadi model satu angka: 64 sub-lapisan residual berurutan, $x \\to x + f(x)$, dan setiap $f$ punya turunan yang sama, $f\'(x) = 0.05$. Tidak ada normalisasi.\n\nBerapa kali lipat besar gradien di input dibanding gradien di output?',
    answer: 22.7,
    tolerance: 0.3,
    unit: 'kali',
    hint: 'Turunan satu sub-lapisan adalah $1 + f\'(x)$. Ada 64 yang dikalikan.',
    explanation:
      '$$(1 + 0.05)^{64} \\approx 22.7$$\n\n“Angka 1” dari jalur residual mencegah gradien **lenyap**, tetapi tidak mencegahnya **membesar**. Turunan sekecil 0.05 pun menumpuk kalau semuanya searah.\n\nCoba kecilkan tulisan setiap lapisan dengan $1/\\sqrt{64} = 1/8$. Hasilnya menjadi $(1 + 0.05/8)^{64} \\approx 1.49$. Residual, inisialisasi yang diperkecil, dan normalisasi saling melengkapi. Karena itu ablasi yang mencabut salah satunya sering memberi hasil yang bergantung pada apakah dua yang lain masih terpasang.\n\nModel satu angka ini kasus terburuk. Pada vektor, arah turunan tiap lapisan berbeda-beda sehingga pertumbuhannya biasanya lebih pelan.',
  },
]
