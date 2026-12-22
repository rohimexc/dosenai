import type { LecturerSettings, ToolDefinition } from '../types';

function escapeHtml(text: string): string {
  return (text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function getCourseCode(name: string): string {
  const words = (name || 'MK')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 3)
    .map((w) => w[0].toUpperCase())
    .join('');
  return `${words || 'MKU'}7201`;
}

function parseSksNumber(sks: string): number {
  const m = (sks || '3').match(/\d+/);
  return m ? parseInt(m[0], 10) : 3;
}

export function generatePromptSummary(
  tool: ToolDefinition,
  values: Record<string, string>
): string {
  const parts: string[] = [];
  for (const field of tool.fields) {
    const val = (values[field.id] || '').trim();
    if (val) {
      parts.push(`${field.label}: ${val}`);
    }
  }
  return parts.join(' · ');
}

export function generateAcademicDocument(
  tool: ToolDefinition,
  values: Record<string, string>,
  settings: LecturerSettings
): { title: string; subtitle: string; html: string } {
  const v = (key: string, fallback = '') => (values[key] || fallback).trim();
  const dosen = v('namaDosen', settings.namaDosen);
  const prodi = v('programStudi', settings.programStudi);
  const jenjang = v('jenjang', settings.jenjangDefault);
  const semester = v('semester', settings.semesterDefault);
  const ta = v('tahunAkademik', settings.tahunAkademik);

  switch (tool.id) {
    case 'rps-obe': {
      const mk = v('mataKuliah', 'Teknologi Pembelajaran Digital');
      const kode = getCourseCode(mk);
      const sksText = v('sks', '3 SKS');
      const sksNum = parseSksNumber(sksText);
      const teori = Math.max(1, sksNum - 1);
      const praktik = sksNum > 1 ? 1 : 0;
      const metode = v('metode', 'Project Based Learning (PjBL)');
      const cpmk = v(
        'cpmk',
        'Mahasiswa mampu menganalisis, merancang, mengembangkan, mengimplementasikan, dan mengevaluasi inovasi pembelajaran sesuai standar Outcome-Based Education.'
      );

      const weeks = [
        ['1', 'Sub-CPMK-1', 'Ketepatan menjelaskan konsep dasar dan ruang lingkup', `Pengantar ${mk}; Konsep, Ruang Lingkup, dan Kebijakan OBE`, 'Ceramah interaktif, diskusi', 'Slide presentasi, LMS Moodle', 'Menyimak dan mendiskusikan kontrak & arah mata kuliah', '5%'],
        ['2', 'Sub-CPMK-2', 'Ketepatan menganalisis teori & prinsip dasar', 'Landasan Teoretis, Tren Global, dan Kerangka Kerja Terkini', 'Diskusi kelompok, studi literatur', 'Artikel jurnal, video pendek', 'Menganalisis 2 artikel bereputasi dalam kelompok', '5%'],
        ['3', 'Sub-CPMK-3', 'Kedalaman analisis kebutuhan & identifikasi masalah', 'Analisis Kebutuhan Pengguna & Pemetaan Tantangan Kontekstual', 'Case Method, brainstorming', 'LKPD digital, Miro/Padlet', 'Menyusun laporan ringkas analisis kebutuhan', '5%'],
        ['4', 'Sub-CPMK-4', 'Ketepatan merancang spesifikasi & arsitektur solusi', 'Desain Sistem & Perencanaan Berbasis Outcome', `${metode} (Fase 1–2)`, 'Template desain, LMS', 'Merumuskan pertanyaan mendasar & rencana proyek', '5%'],
        ['5', 'Sub-CPMK-5', 'Kreativitas pemanfaatan AI & teknologi pendukung', 'Integrasi Artificial Intelligence & Adaptive Ecosystem', 'Workshop praktik terbimbing', 'AI Tools, panduan praktik', 'Eksperimen terbimbing dengan studi kasus nyata', '5%'],
        ['6', 'Sub-CPMK-6', 'Kelengkapan draf awal & validitas konsep', 'Pengembangan Draf Prototipe / Model Awal', 'Studio kolaboratif', 'Platform kolaborasi', 'Menyusun draf awal & peer-review antar kelompok', '5%'],
        ['7', 'Sub-CPMK-7', 'Kejelasan argumentasi & kesiapan implementasi', 'Review Kemajuan & Persiapan Evaluasi Tengah Semester', 'Seminar singkat, umpan balik', 'Rubrik formatif', 'Presentasi progres & perbaikan berbasis feedback', '5%'],
        ['8', 'Sub-CPMK-1 s.d. 7', 'Penguasaan konsep analitis & sintesis (HOTS)', 'UJIAN TENGAH SEMESTER (UTS): Studi Kasus Analitis', 'Tes tertulis / take-home case', 'Soal UTS HOTS, LMS', 'Menyelesaikan studi kasus komprehensif mandiri', '20%'],
        ['9', 'Sub-CPMK-8', 'Ketepatan desain instrumen & strategi implementasi', 'Metodologi Implementasi & Desain Asesmen Autentik', `${metode} (Fase 3–4)`, 'Rubrik analitik, modul', 'Finalisasi instrumen uji coba & rubrik evaluasi', '5%'],
        ['10', 'Sub-CPMK-9', 'Kualitas pengujian terbatas & dokumentasi data', 'Uji Coba Terbatas (Pilot Testing) & Pengumpulan Umpan Balik', 'Praktikum & observasi', 'Formulir evaluasi digital', 'Melaksanakan uji coba terbatas pada responden', '5%'],
        ['11', 'Sub-CPMK-10', 'Ketajaman analisis data & identifikasi revisi', 'Analisis Hasil Evaluasi & Iterasi Penyempurnaan', 'Diskusi berbasis data', 'Spreadsheet / software', 'Mengolah temuan evaluasi menjadi rencana revisi', '5%'],
        ['12', 'Sub-CPMK-11', 'Integrasi etika, aksesibilitas, & keberlanjutan', 'Etika Akademik, Inklusivitas, & Standar Kualitas', 'Refleksi kritis, debat terarah', 'Studi kasus etika', 'Menyusun daftar periksa kepatuhan etika & aksesibilitas', '5%'],
        ['13', 'Sub-CPMK-12', 'Kualitas dokumentasi ilmiah & artikel luaran', 'Penyusunan Laporan Akhir & Draf Publikasi Ilmiah', 'Bimbingan klinik penulisan', 'Template jurnal SINTA/Scopus', 'Menulis laporan akhir & draf manuskrip proyek', '5%'],
        ['14', 'Sub-CPMK-13', 'Keberhasilan komunikasi & visualisasi hasil', 'Presentasi Proposal / Diseminasi Hasil Proyek (Gelombang 1)', 'Seminar panel mahasiswa', 'Slide & demo produk', 'Mempresentasikan & mempertahankan hasil karya', '5%'],
        ['15', 'Sub-CPMK-14', 'Ketajaman refleksi & rencana tindak lanjut', 'Diseminasi Hasil (Gelombang 2) & Refleksi Pembelajaran', 'Evaluasi & refleksi kelas', 'Form refleksi, rubrik', 'Menyusun portofolio refleksi akhir semester', '5%'],
        ['16', 'Sub-CPMK-8 s.d. 14', 'Kualitas produk akhir & penguasaan menyeluruh', 'UJIAN AKHIR SEMESTER (UAS): Presentasi Final & Portofolio', 'Presentasi final / proyek', 'Rubrik OBE final', 'Menyerahkan portofolio & produk final tervalidasi', '25%'],
      ];

      return {
        title: `RPS / Silabus OBE: ${mk}`,
        subtitle: `${prodi} · ${jenjang} · ${sksText}`,
        html: `
<h1>RENCANA PEMBELAJARAN SEMESTER (RPS)</h1>

<h2>A. Identitas Mata Kuliah</h2>
<div class="doc-table-wrap">
<table>
  <thead><tr><th style="width:32%">Komponen</th><th>Detail</th></tr></thead>
  <tbody>
    <tr><td><strong>Mata Kuliah</strong></td><td>${escapeHtml(mk)}</td></tr>
    <tr><td><strong>Kode MK</strong></td><td><code>${kode}</code></td></tr>
    <tr><td><strong>Program Studi</strong></td><td>${escapeHtml(prodi)}</td></tr>
    <tr><td><strong>Jenjang</strong></td><td>${escapeHtml(jenjang)}</td></tr>
    <tr><td><strong>Beban SKS</strong></td><td>${escapeHtml(sksText)} (Teori: ${teori} | Praktik: ${praktik} | Lapangan: 0)</td></tr>
    <tr><td><strong>Semester / Tahun Akademik</strong></td><td>${escapeHtml(semester)} (${escapeHtml(ta)})</td></tr>
    <tr><td><strong>Dosen Pengampu</strong></td><td>${escapeHtml(dosen)}</td></tr>
    <tr><td><strong>Institusi</strong></td><td>${escapeHtml(settings.universitas)}, ${escapeHtml(settings.fakultas)}</td></tr>
    <tr><td><strong>Prasyarat</strong></td><td>Tidak ada</td></tr>
  </tbody>
</table>
</div>

<h2>B. Capaian Pembelajaran Lulusan (CPL) yang Dibebankan</h2>
<ul>
  <li><strong>CPL-1 (Sikap):</strong> Bertakwa kepada Tuhan Yang Maha Esa, menjunjung tinggi nilai kemanusiaan, etika akademik, dan integritas profesional dalam pengembangan keilmuan.</li>
  <li><strong>CPL-2 (Keterampilan Umum):</strong> Mampu menerapkan pemikiran logis, kritis, sistematis, dan inovatif dalam konteks pengembangan ilmu pengetahuan dan teknologi berbasis bukti.</li>
  <li><strong>CPL-3 (Keterampilan Khusus):</strong> Mampu merancang, mengembangkan, mengimplementasikan, serta mengevaluasi solusi inovatif di bidang ${escapeHtml(prodi)} dengan memanfaatkan teknologi mutakhir dan kecerdasan buatan secara etis.</li>
  <li><strong>CPL-4 (Pengetahuan):</strong> Menguasai konsep teoretis, metodologi riset, dan prinsip evaluasi berkelanjutan sesuai standar Outcome-Based Education (OBE).</li>
</ul>

<h2>C. Capaian Pembelajaran Mata Kuliah (CPMK)</h2>
<p>${escapeHtml(cpmk)}</p>

<h2>D. Sintaks Metode Pembelajaran (${escapeHtml(metode)})</h2>
<ol>
  <li>Penentuan pertanyaan mendasar (<em>essential question</em>) yang relevan dengan tantangan nyata.</li>
  <li>Perencanaan proyek / strategi pemecahan masalah secara kolaboratif antar mahasiswa.</li>
  <li>Penyusunan jadwal kerja, pembagian peran, dan tonggak capaian (<em>milestone</em>).</li>
  <li>Monitoring perkembangan proyek dan pemberian umpan balik formatif oleh dosen.</li>
  <li>Pengujian hasil, presentasi panel, dan demonstrasi produk/luaran.</li>
  <li>Evaluasi pengalaman belajar serta refleksi kritis untuk perbaikan berkelanjutan.</li>
</ol>

<h2>E. Rencana Perkuliahan 16 Minggu</h2>
<div class="doc-table-wrap">
<table>
  <thead>
    <tr>
      <th>Mg</th>
      <th>Sub-CPMK</th>
      <th>Indikator Penilaian</th>
      <th>Materi Pokok</th>
      <th>Metode</th>
      <th>Media</th>
      <th>Pengalaman Belajar</th>
      <th>Bobot</th>
    </tr>
  </thead>
  <tbody>
    ${weeks.map((r) => `<tr><td><strong>${r[0]}</strong></td><td>${r[1]}</td><td>${r[2]}</td><td>${escapeHtml(r[3])}</td><td>${escapeHtml(r[4])}</td><td>${r[5]}</td><td>${r[6]}</td><td><strong>${r[7]}</strong></td></tr>`).join('')}
  </tbody>
</table>
</div>

<h2>F. Komponen & Bobot Penilaian</h2>
<div class="doc-table-wrap">
<table>
  <thead><tr><th>Komponen Penilaian</th><th style="width:14%">Bobot</th><th>Keterangan</th></tr></thead>
  <tbody>
    <tr><td>Kehadiran &amp; Partisipasi Aktif</td><td><strong>5%</strong></td><td>Minimal 75% kehadiran, kontribusi aktif dalam diskusi kelas dan forum LMS.</td></tr>
    <tr><td>Kuis Formatif</td><td><strong>5%</strong></td><td>Evaluasi pemahaman konsep pada pertemuan ke-3 dan ke-7.</td></tr>
    <tr><td>Tugas Terstruktur 1 &amp; 2</td><td><strong>20%</strong></td><td>Laporan analisis kebutuhan dan draf desain awal (pertemuan ke-4 &amp; ke-6).</td></tr>
    <tr><td>Presentasi &amp; Peer Review</td><td><strong>10%</strong></td><td>Diseminasi kemajuan proyek dan ulasan sejawat (pertemuan ke-14).</td></tr>
    <tr><td>Produk / Proyek Akhir</td><td><strong>15%</strong></td><td>Portofolio inovasi dan draf laporan ilmiah lengkap (pertemuan ke-15).</td></tr>
    <tr><td>Ujian Tengah Semester (UTS)</td><td><strong>20%</strong></td><td>Evaluasi studi kasus analitis level HOTS (pertemuan ke-8).</td></tr>
    <tr><td>Ujian Akhir Semester (UAS)</td><td><strong>25%</strong></td><td>Presentasi final dan uji validasi menyeluruh (pertemuan ke-16).</td></tr>
    <tr><td><strong>Total</strong></td><td><strong>100%</strong></td><td>Selaras dengan distribusi CPL dan CPMK mata kuliah.</td></tr>
  </tbody>
</table>
</div>
        `.trim(),
      };
    }

    case 'sap': {
      const mk = v('mataKuliah', 'Teknologi Pembelajaran Digital');
      const pert = v('pertemuan', '4');
      const topik = v('topik', 'Integrasi AI & Adaptive Learning');
      const durasi = v('durasi', '150 Menit (3 SKS)');
      const metode = v('metode', 'Problem Based Learning (PBL)');
      return {
        title: `SAP Pertemuan ${pert}: ${mk}`,
        subtitle: `${topik} · ${durasi}`,
        html: `
<h1>SATUAN ACARA PERKULIAHAN (SAP)</h1>
<h2>A. Identitas Pertemuan</h2>
<div class="doc-table-wrap">
<table>
  <tbody>
    <tr><th style="width:32%">Mata Kuliah</th><td>${escapeHtml(mk)}</td></tr>
    <tr><th>Pertemuan Ke-</th><td>Pertemuan ${escapeHtml(pert)}</td></tr>
    <tr><th>Pokok Bahasan</th><td>${escapeHtml(topik)}</td></tr>
    <tr><th>Alokasi Waktu</th><td>${escapeHtml(durasi)}</td></tr>
    <tr><th>Metode Utama</th><td>${escapeHtml(metode)}</td></tr>
    <tr><th>Dosen Pengampu</th><td>${escapeHtml(dosen)}</td></tr>
  </tbody>
</table>
</div>

<h2>B. Tujuan Pembelajaran Khusus</h2>
<ol>
  <li>Mahasiswa mampu menjelaskan prinsip kerja dan manfaat ${escapeHtml(topik)}.</li>
  <li>Mahasiswa mampu mengidentifikasi tantangan etis dan pedagogis dalam penerapannya.</li>
  <li>Mahasiswa mampu merancang satu skenario penerapan kontekstual berbasis bukti.</li>
</ol>

<h2>C. Skenario Kegiatan Pembelajaran</h2>
<div class="doc-table-wrap">
<table>
  <thead><tr><th>Tahap</th><th style="width:16%">Durasi</th><th>Aktivitas Dosen</th><th>Aktivitas Mahasiswa</th></tr></thead>
  <tbody>
    <tr><td><strong>Pendahuluan</strong></td><td>20 Menit</td><td>Salam, apersepsi, kuis pemantik 3 menit, dan menyampaikan tujuan pertemuan.</td><td>Menjawab pertanyaan pemantik dan menghubungkan dengan materi sebelumnya.</td></tr>
    <tr><td><strong>Kegiatan Inti 1</strong><br/>Orientasi Masalah</td><td>30 Menit</td><td>Menayangkan studi kasus nyata terkait ${escapeHtml(topik)} dan memantik diskusi.</td><td>Menganalisis masalah utama secara berkelompok dan merumuskan hipotesis awal.</td></tr>
    <tr><td><strong>Kegiatan Inti 2</strong><br/>Eksplorasi &amp; Kolaborasi</td><td>55 Menit</td><td>Memfasilitasi diskusi kelompok, memberikan scaffolding &amp; sumber referensi primer.</td><td>Merancang solusi konseptual pada lembar kerja digital kolaboratif.</td></tr>
    <tr><td><strong>Kegiatan Inti 3</strong><br/>Presentasi &amp; Umpan Balik</td><td>25 Menit</td><td>Memoderasi presentasi perwakilan kelompok dan memberi penguatan konseptual.</td><td>Menyajikan hasil analisis, menanggapi kritik, dan menyempurnakan gagasan.</td></tr>
    <tr><td><strong>Penutup</strong></td><td>20 Menit</td><td>Menyimpulkan poin kunci, refleksi singkat, dan menyampaikan tindak lanjut minggu depan.</td><td>Mengisi exit-ticket refleksi dan mencatat penugasan terstruktur.</td></tr>
  </tbody>
</table>
</div>

<h2>D. Media, Sumber Belajar &amp; Penilaian</h2>
<ul>
  <li><strong>Media:</strong> Slide interaktif, LMS Moodle, studi kasus PDF, dan papan kolaborasi digital.</li>
  <li><strong>Sumber Referensi:</strong> Artikel jurnal internasional bereputasi 5 tahun terakhir dan buku referensi utama mata kuliah.</li>
  <li><strong>Penilaian Formatif:</strong> Rubrik observasi partisipasi diskusi (skor 1–4) dan ketepatan rancangan solusi kelompok.</li>
</ul>
        `.trim(),
      };
    }

    case 'rubrik-obe': {
      const mk = v('mataKuliah', 'Teknologi Pembelajaran Digital');
      const tugas = v('jenisTugas', 'Proyek Multimedia Pembelajaran');
      return {
        title: `Rubrik Penilaian OBE: ${mk}`,
        subtitle: tugas,
        html: `
<h1>RUBRIK PENILAIAN ANALITIK BERBASIS OBE</h1>
<p><strong>Mata Kuliah:</strong> ${escapeHtml(mk)} &nbsp;|&nbsp; <strong>Jenis Asesmen:</strong> ${escapeHtml(tugas)} &nbsp;|&nbsp; <strong>Jenjang:</strong> ${escapeHtml(jenjang)}</p>

<h2>A. Matriks Rubrik Penilaian (Skala 4 Level)</h2>
<div class="doc-table-wrap">
<table>
  <thead>
    <tr>
      <th>Kriteria &amp; Bobot</th>
      <th>Sangat Baik (85–100)</th>
      <th>Baik (70–84)</th>
      <th>Cukup (55–69)</th>
      <th>Kurang (&lt;55)</th>
    </tr>
  </thead>
  <tbody>
    <tr><td><strong>1. Ketepatan Konsep &amp; Teori (25%)</strong></td><td>Konsep sangat akurat, terintegrasi dengan teori mutakhir dan rujukan primer lengkap.</td><td>Konsep akurat dan relevan namun integrasi referensi masih dapat diperkuat.</td><td>Sebagian konsep tepat tetapi terdapat miskonsepsi minor.</td><td>Konsep belum akurat dan minim landasan teoretis.</td></tr>
    <tr><td><strong>2. Inovasi &amp; Orisinalitas Solusi (25%)</strong></td><td>Menghadirkan pendekatan kreatif, kontekstual, dan memiliki kebaruan nyata.</td><td>Solusi menarik dengan modifikasi yang jelas dari referensi yang ada.</td><td>Solusi masih standar dan kurang menonjolkan kebaruan.</td><td>Solusi meniru contoh tanpa penyesuaian konteks.</td></tr>
    <tr><td><strong>3. Metodologi &amp; Validitas Teknis (20%)</strong></td><td>Alur kerja sangat sistematis, tervalidasi baik, serta terdokumentasi rapi.</td><td>Alur kerja jelas namun dokumentasi pengujian belum menyeluruh.</td><td>Alur kerja dapat diikuti tetapi validasi sangat terbatas.</td><td>Tidak sistematis dan tanpa bukti pengujian.</td></tr>
    <tr><td><strong>4. Etika, Aksesibilitas &amp; Sitasi (15%)</strong></td><td>Memenuhi standar etika akademik, aksesibel, dan sitasi APA 7 konsisten 100%.</td><td>Sitasi dan etika baik dengan sedikit ketidakkonsistenan format.</td><td>Beberapa referensi belum disitasi sesuai standar.</td><td>Banyak kekurangan pada sitasi dan kaidah etika.</td></tr>
    <tr><td><strong>5. Komunikasi &amp; Presentasi (15%)</strong></td><td>Penyajian sistematis, visual tajam, argumentasi kuat saat sesi tanya jawab.</td><td>Penyajian jelas dan cukup meyakinkan dengan visual pendukung baik.</td><td>Penyajian terbaca namun kurang terstruktur dan terlalu tekstual.</td><td>Sulit diikuti dan kurang menguasai materi yang disajikan.</td></tr>
  </tbody>
</table>
</div>
<p><strong>Rumus Nilai Akhir:</strong> <code>(N1×0.25) + (N2×0.25) + (N3×0.20) + (N4×0.15) + (N5×0.15)</code></p>
        `.trim(),
      };
    }

    case 'bank-soal-hots': {
      const mk = v('mataKuliah', 'Teknologi Pembelajaran Digital');
      const jenis = v('jenisUjian', 'UAS (Ujian Akhir Semester)');
      const topik = v('topik', 'Integrasi AI, Gamifikasi, dan Evaluasi Media');
      return {
        title: `${jenis}: ${mk}`,
        subtitle: `Bank Soal HOTS (C4–C6) · ${prodi}`,
        html: `
<h1>${escapeHtml(jenis.toUpperCase())} LEVEL HOTS (C4–C6)</h1>
<p><strong>Mata Kuliah:</strong> ${escapeHtml(mk)} &nbsp;|&nbsp; <strong>Program Studi:</strong> ${escapeHtml(prodi)} &nbsp;|&nbsp; <strong>Dosen:</strong> ${escapeHtml(dosen)}</p>

<h2>A. Kisi-Kisi Soal</h2>
<div class="doc-table-wrap">
<table>
  <thead><tr><th>No</th><th>Topik / Materi</th><th>Level Kognitif</th><th>Bentuk Soal</th><th>Bobot</th></tr></thead>
  <tbody>
    <tr><td>1</td><td>Analisis Kebutuhan &amp; Integrasi AI</td><td>C4 (Menganalisis)</td><td>Esai Studi Kasus</td><td>25%</td></tr>
    <tr><td>2</td><td>Evaluasi Efektivitas Media Digital</td><td>C5 (Mengevaluasi)</td><td>Esai Argumentatif</td><td>25%</td></tr>
    <tr><td>3</td><td>Perancangan Model Pembelajaran Adaptif</td><td>C6 (Mencipta)</td><td>Esai Desain Solusi</td><td>30%</td></tr>
    <tr><td>4</td><td>Etika Akademik &amp; Bias Algoritma</td><td>C5 (Mengevaluasi)</td><td>Refleksi Kritis</td><td>20%</td></tr>
  </tbody>
</table>
</div>

<h2>B. Naskah Soal HOTS</h2>
<ol>
  <li><strong>[C4 – Analisis | 25 Poin]</strong> Sebuah program studi menerapkan platform pembelajaran berbasis AI selama satu semester untuk cakupan <em>${escapeHtml(topik)}</em>. Data menunjukkan nilai kuis meningkat 18%, namun kualitas esai analitis mahasiswa justru stagnan. Analisislah minimal tiga akar penyebab fenomena tersebut dari perspektif pedagogi dan desain asesmen!</li>
  <li><strong>[C5 – Evaluasi | 25 Poin]</strong> Bandingkan efektivitas model <em>Blended Learning</em> murni dengan model <em>Adaptive AI-Assisted Learning</em> untuk kelas berkapasitas besar (&gt;60 mahasiswa). Berikan rekomendasi berbasis bukti beserta indikator keberhasilan yang terukur!</li>
  <li><strong>[C6 – Kreasi | 30 Poin]</strong> Rancanglah satu kerangka asesmen autentik yang tahan terhadap plagiarisme AI generatif sekaligus mendorong mahasiswa menggunakan AI secara produktif dan bertanggung jawab. Sertakan minimal 3 tahap pelaksanaan dan 3 kriteria penilaian!</li>
  <li><strong>[C5 – Evaluasi Etika | 20 Poin]</strong> Kritisi potensi bias data dan isu privasi mahasiswa dalam penggunaan sistem rekomendasi akademik otomatis di perguruan tinggi. Susun 4 prinsip tata kelola etis untuk institusi Anda!</li>
</ol>

<h2>C. Pedoman Penskoran Ringkas</h2>
<ul>
  <li><strong>Skor Penuh (90–100%):</strong> Analisis komprehensif, argumen didukung teori &amp; bukti kuat, solusi operasional dan kontekstual.</li>
  <li><strong>Skor Menengah (70–89%):</strong> Argumen relevan dan sistematis namun contoh operasional atau rujukan teori masih terbatas.</li>
  <li><strong>Skor Dasar (&lt;70%):</strong> Jawaban masih bersifat deskriptif umum dan belum menyentuh kedalaman analisis/evaluasi.</li>
</ul>
        `.trim(),
      };
    }

    case 'narasi-bkd': {
      const periode = v('periode', 'Semester Ganjil 2025/2026');
      const nidn = v('nidn', settings.nidn);
      const pend = v('pendidikan', 'Mengampu 3 mata kuliah (9 SKS) dan membimbing mahasiswa.');
      const pen = v('penelitian', 'Publikasi artikel di jurnal terakreditasi nasional dan penelitian terapan.');
      const pkm = v('pkm', 'Pelaksanaan pelatihan digitalisasi pembelajaran bagi mitra sekolah.');
      return {
        title: `Narasi Laporan BKD: ${periode}`,
        subtitle: `${dosen} · NIDN ${nidn}`,
        html: `
<h1>NARASI KINERJA BEBAN KERJA DOSEN (BKD) SISTER</h1>
<div class="doc-table-wrap">
<table>
  <tbody>
    <tr><th style="width:30%">Nama Dosen</th><td>${escapeHtml(dosen)}</td></tr>
    <tr><th>NIDN / NUPTK</th><td><code>${escapeHtml(nidn)}</code></td></tr>
    <tr><th>Institusi / Prodi</th><td>${escapeHtml(settings.universitas)}, ${escapeHtml(prodi)}</td></tr>
    <tr><th>Periode Pelaporan</th><td>${escapeHtml(periode)}</td></tr>
    <tr><th>Status Kepatuhan</th><td><strong>Memenuhi (M), Estimasi 14,50 SKS</strong></td></tr>
  </tbody>
</table>
</div>

<h2>1. Bidang Pendidikan &amp; Pengajaran</h2>
<p>Pada periode ${escapeHtml(periode)}, dosen telah melaksanakan tugas pendidikan dan pengajaran secara optimal meliputi: ${escapeHtml(pend)}. Seluruh perkuliahan terlaksana sesuai rencana 16 pertemuan berbasis <em>Outcome-Based Education (OBE)</em>, terdokumentasi lengkap dalam LMS institusi, serta dilengkapi instrumen evaluasi transparan dan umpan balik berkala kepada mahasiswa.</p>

<h2>2. Bidang Penelitian &amp; Publikasi Ilmiah</h2>
<p>Dalam upaya pengembangan keilmuan dan inovasi pendidikan, kegiatan penelitian yang berhasil diselesaikan meliputi: ${escapeHtml(pen)}. Seluruh luaran penelitian telah memenuhi kaidah etika publikasi, bebas plagiarisme, dan berorientasi pada dampak keilmuan serta pemecahan persoalan nyata di bidang ${escapeHtml(prodi)}.</p>

<h2>3. Bidang Pengabdian kepada Masyarakat (PkM)</h2>
<p>Sebagai wujud hilirisasi ilmu kepada masyarakat, dosen telah menyelenggarakan program pengabdian dengan capaian utama: ${escapeHtml(pkm)}. Kegiatan ini mendapat respons sangat positif dari mitra sasaran serta disertai laporan pertanggungjawaban dan dokumentasi dampak kegiatan.</p>

<h2>4. Bidang Penunjang &amp; Refleksi Tindak Lanjut</h2>
<p>Dosen secara aktif berperan dalam kegiatan pengembangan mutu kurikulum program studi, review sejawat, serta partisipasi dalam forum ilmiah nasional. Pada periode berikutnya, fokus peningkatan diarahkan pada perluasan kolaborasi riset lintas institusi, peningkatan kualitas publikasi internasional bereputasi, dan integrasi lebih lanjut teknologi kecerdasan buatan yang etis dalam tridharma.</p>
        `.trim(),
      };
    }

    case 'matriks-cpl-cpmk': {
      const mk = v('mataKuliah', 'Teknologi Pembelajaran Digital');
      const sksText = v('sks', '3 SKS');
      return {
        title: `Pemetaan CPL-CPMK: ${mk}`,
        subtitle: `${prodi} · ${jenjang} · ${sksText}`,
        html: `
<h1>MATRIKS KISI-KISI &amp; PEMETAAN CPL, CPMK, DAN ASESMEN</h1>
<p><strong>Mata Kuliah:</strong> ${escapeHtml(mk)} &nbsp;|&nbsp; <strong>Prodi:</strong> ${escapeHtml(prodi)} &nbsp;|&nbsp; <strong>Dosen:</strong> ${escapeHtml(dosen)}</p>
<div class="doc-table-wrap">
<table>
  <thead>
    <tr><th>CPL</th><th>CPMK</th><th>Sub-CPMK</th><th>Bentuk Asesmen</th><th>Bobot</th></tr>
  </thead>
  <tbody>
    <tr><td>CPL-1 (Sikap)</td><td>CPMK-1</td><td>Etika &amp; integritas akademik digital</td><td>Partisipasi &amp; Observasi</td><td><strong>10%</strong></td></tr>
    <tr><td>CPL-2 (KU)</td><td>CPMK-2</td><td>Analisis kebutuhan &amp; studi literatur kritis</td><td>Kuis &amp; Tugas Analisis</td><td><strong>20%</strong></td></tr>
    <tr><td>CPL-3 (KK)</td><td>CPMK-3</td><td>Perancangan prototipe &amp; solusi inovatif</td><td>UTS (Studi Kasus) &amp; Proyek</td><td><strong>35%</strong></td></tr>
    <tr><td>CPL-4 (Pengetahuan)</td><td>CPMK-4</td><td>Evaluasi efektivitas &amp; diseminasi hasil</td><td>UAS &amp; Presentasi Final</td><td><strong>35%</strong></td></tr>
    <tr><td colspan="4"><strong>Total Bobot Penilaian</strong></td><td><strong>100%</strong></td></tr>
  </tbody>
</table>
</div>
<h2>Catatan Keselarasan Akreditasi (LAM / BAN-PT)</h2>
<p>Setiap butir penilaian pada mata kuliah <strong>${escapeHtml(mk)}</strong> telah dipetakan secara eksplisit terhadap Capaian Pembelajaran Lulusan (CPL) sehingga ketercapaian mahasiswa dapat dihitung langsung per indikator untuk pelaporan SPMI dan akreditasi.</p>
        `.trim(),
      };
    }

    case 'evaluasi-perkuliahan': {
      const mk = v('mataKuliah', 'Teknologi Pembelajaran Digital');
      const rata = v('rataNilai', '81,5 (Baik)');
      const kendala = v('kendala', 'Beberapa mahasiswa memerlukan penguatan pada metodologi evaluasi.');
      return {
        title: `Evaluasi Perkuliahan: ${mk}`,
        subtitle: `${semester} · ${dosen}`,
        html: `
<h1>LAPORAN EVALUASI &amp; REFLEKSI PERKULIAHAN (CQI)</h1>
<div class="doc-table-wrap">
<table>
  <tbody>
    <tr><th style="width:32%">Mata Kuliah</th><td>${escapeHtml(mk)}</td></tr>
    <tr><th>Semester</th><td>${escapeHtml(semester)}</td></tr>
    <tr><th>Dosen Pengampu</th><td>${escapeHtml(dosen)}</td></tr>
    <tr><th>Capaian Rata-rata Kelas</th><td>${escapeHtml(rata)}</td></tr>
  </tbody>
</table>
</div>
<h2>1. Ringkasan Ketercapaian CPMK</h2>
<p>Secara umum pelaksanaan perkuliahan berjalan lancar sesuai rencana 16 minggu berbasis OBE. Tingkat kelulusan tuntas dan partisipasi kelas berada pada kategori baik, dengan ketercapaian tertinggi pada aspek perancangan proyek kolaboratif.</p>
<h2>2. Identifikasi Kendala</h2>
<p>${escapeHtml(kendala)}</p>
<h2>3. Rencana Tindak Lanjut (Continuous Quality Improvement)</h2>
<ol>
  <li>Menambahkan sesi klinik praktik terbimbing sebelum pengumpulan tugas utama.</li>
  <li>Menyediakan contoh rubrik dan template penulisan ilmiah yang lebih rinci sejak pertemuan ke-2.</li>
  <li>Memperkuat umpan balik formatif mingguan melalui LMS institusi.</li>
</ol>
        `.trim(),
      };
    }

    case 'draf-jurnal': {
      const judul = v('judul', 'Efektivitas Pembelajaran Adaptif Berbasis AI');
      const target = v('targetJurnal', 'Jurnal Nasional SINTA 1–2');
      const metode = v('metode', 'Kuasi-eksperimen');
      const temuan = v('temuan', 'Peningkatan signifikan hasil belajar mahasiswa.');
      return {
        title: `Draf Jurnal: ${judul}`,
        subtitle: `${target} · ${dosen}`,
        html: `
<h1>${escapeHtml(judul.toUpperCase())}</h1>
<p style="text-align:center"><strong>${escapeHtml(dosen)}</strong><br/>${escapeHtml(settings.universitas)} · Target: ${escapeHtml(target)}</p>
<h2>Abstrak</h2>
<p>Penelitian ini bertujuan menganalisis efektivitas inovasi pembelajaran dalam konteks pendidikan tinggi. Menggunakan pendekatan ${escapeHtml(metode)}, hasil penelitian menunjukkan bahwa ${escapeHtml(temuan)}. Temuan ini memberikan implikasi praktis bagi pengembangan kurikulum dan asesmen autentik berbasis bukti.</p>
<h2>1. Pendahuluan</h2>
<p>Transformasi digital menuntut perguruan tinggi menghadirkan proses pembelajaran yang adaptif, terukur, dan relevan dengan kebutuhan abad ke-21. Penelitian ini mengisi celah kajian (<em>research gap</em>) terkait integrasi teknologi modern dan peningkatan keterampilan berpikir tingkat tinggi mahasiswa.</p>
<h2>2. Metode Penelitian</h2>
<p>Desain yang digunakan adalah ${escapeHtml(metode)}. Pengumpulan data dilakukan melalui instrumen tes tervalidasi, lembar observasi, dan kuesioner persepsi. Analisis data menggunakan uji prasyarat normalitas/homogenitas dilanjutkan uji beda statistik dengan taraf signifikansi 0,05.</p>
<h2>3. Hasil &amp; Pembahasan</h2>
<p>${escapeHtml(temuan)} Hasil ini selaras dengan teori pembelajaran konstruktivistik yang menekankan peran aktif mahasiswa dan umpan balik personal.</p>
<h2>4. Kesimpulan</h2>
<p>Penerapan model ini terbukti efektif meningkatkan mutu proses dan hasil belajar. Penelitian lanjutan disarankan memperluas ukuran sampel dan melibatkan konteks lintas program studi.</p>
        `.trim(),
      };
    }

    case 'tanggapan-reviewer': {
      const judul = v('judul', 'Manuskrip Ilmiah');
      const jurnal = v('namaJurnal', 'Jurnal Ilmiah');
      const komentar = v('komentar', 'Mohon perjelas kebaruan penelitian dan validitas instrumen.');
      return {
        title: `Tanggapan Reviewer: ${jurnal}`,
        subtitle: judul,
        html: `
<h1>RESPONSE TO REVIEWER</h1>
<p><strong>Manuskrip:</strong> ${escapeHtml(judul)}<br/><strong>Jurnal:</strong> ${escapeHtml(jurnal)}<br/><strong>Corresponding Author:</strong> ${escapeHtml(dosen)}</p>
<p>Yth. Editor dan Reviewer,</p>
<p>Kami mengucapkan terima kasih atas masukan konstruktif yang diberikan untuk meningkatkan kualitas manuskrip ini. Berikut tanggapan dan perbaikan terstruktur kami:</p>
<h2>Catatan Masukan yang Ditindaklanjuti</h2>
<p>${escapeHtml(komentar)}</p>
<div class="doc-table-wrap">
<table>
  <thead><tr><th style="width:10%">No</th><th style="width:32%">Poin Komentar Reviewer</th><th>Tanggapan Penulis &amp; Perbaikan</th><th style="width:18%">Lokasi Revisi</th></tr></thead>
  <tbody>
    <tr><td>1</td><td>Kebaruan (novelty) penelitian</td><td>Kami telah mempertegas posisi kebaruan penelitian dan membandingkan secara eksplisit dengan 5 studi mutakhir.</td><td>Pendahuluan, Paragraf 4</td></tr>
    <tr><td>2</td><td>Validitas &amp; reliabilitas instrumen</td><td>Nilai koefisien validitas isi dan Cronbach Alpha telah ditambahkan dalam tabel terpisah.</td><td>Metode, Tabel 2</td></tr>
    <tr><td>3</td><td>Pemutakhiran referensi</td><td>Daftar pustaka diperbarui dengan artikel bereputasi 5 tahun terakhir dan format sitasi diselaraskan.</td><td>Daftar Pustaka</td></tr>
  </tbody>
</table>
</div>
<p>Hormat kami,<br/><strong>${escapeHtml(dosen)}</strong></p>
        `.trim(),
      };
    }

    case 'bimbingan-skripsi': {
      const judul = v('judul', 'Topik Tugas Akhir');
      const jnj = v('jenjang', 'Skripsi (S1 / D4)');
      const durasi = v('targetSelesai', '8 Pertemuan (1 Semester)');
      return {
        title: `Panduan Bimbingan: ${jnj}`,
        subtitle: `${judul} · ${durasi}`,
        html: `
<h1>PANDUAN &amp; ROADMAP BIMBINGAN TUGAS AKHIR</h1>
<p><strong>Jenjang:</strong> ${escapeHtml(jnj)} &nbsp;|&nbsp; <strong>Target:</strong> ${escapeHtml(durasi)} &nbsp;|&nbsp; <strong>Pembimbing:</strong> ${escapeHtml(dosen)}</p>
<p><strong>Topik / Judul:</strong> ${escapeHtml(judul)}</p>
<h2>Jadwal Target Bimbingan</h2>
<div class="doc-table-wrap">
<table>
  <thead><tr><th style="width:14%">Sesi</th><th>Fokus Bimbingan</th><th>Target Luaran / Checklist</th></tr></thead>
  <tbody>
    <tr><td><strong>1–2</strong></td><td>Finalisasi Judul &amp; Bab 1</td><td>Latar belakang berbasis data, rumusan masalah terukur, tujuan jelas.</td></tr>
    <tr><td><strong>3–4</strong></td><td>Bab 2 &amp; Kajian Pustaka</td><td>State of the art 5 tahun terakhir, kerangka pikir, dan hipotesis.</td></tr>
    <tr><td><strong>5</strong></td><td>Bab 3 &amp; Instrumen</td><td>Desain penelitian, teknik sampling, dan kisi-kisi instrumen siap validasi.</td></tr>
    <tr><td><strong>6</strong></td><td>Uji Coba &amp; Pengolahan Data</td><td>Data bersih, hasil uji statistik/kualitatif, dan draf tabel temuan.</td></tr>
    <tr><td><strong>7</strong></td><td>Bab 4–5 &amp; Pembahasan</td><td>Interpretasi kritis selaras teori, kesimpulan menjawab rumusan masalah.</td></tr>
    <tr><td><strong>8</strong></td><td>Cek Plagiarisme &amp; Pra-Sidang</td><td>Sitasi konsisten, similarity check memenuhi batas, slide siap presentasi.</td></tr>
  </tbody>
</table>
</div>
        `.trim(),
      };
    }

    case 'narasi-dupak': {
      const nidn = v('nidn', settings.nidn);
      const target = v('targetJafung', 'Lektor Kepala');
      const karya = v('ringkasanKarya', 'Publikasi ilmiah bereputasi, buku ajar ber-ISBN, dan kegiatan PkM.');
      return {
        title: `Narasi DUPAK: ${target}`,
        subtitle: `${dosen} · NIDN ${nidn}`,
        html: `
<h1>NARASI CAPAIAN DUPAK &amp; KENAIKAN JABATAN FUNGSIONAL</h1>
<div class="doc-table-wrap">
<table>
  <tbody>
    <tr><th style="width:32%">Nama Dosen</th><td>${escapeHtml(dosen)}</td></tr>
    <tr><th>NIDN / NUPTK</th><td><code>${escapeHtml(nidn)}</code></td></tr>
    <tr><th>Institusi / Prodi</th><td>${escapeHtml(settings.universitas)}, ${escapeHtml(prodi)}</td></tr>
    <tr><th>Target Jafung</th><td><strong>${escapeHtml(target)}</strong></td></tr>
  </tbody>
</table>
</div>
<h2>Ringkasan Portofolio Tri Dharma &amp; Angka Kredit</h2>
<p>Sebagai dasar pengajuan kenaikan jabatan fungsional menuju <strong>${escapeHtml(target)}</strong>, dosen telah memenuhi kewajiban Tri Dharma secara berkesinambungan dengan capaian unggulan meliputi: ${escapeHtml(karya)}.</p>
<h2>Kesesuaian Syarat Khusus</h2>
<ul>
  <li><strong>Pendidikan &amp; Pengajaran:</strong> Melaksanakan pengajaran sesuai beban kerja, menyusun perangkat ajar OBE, dan membimbing tugas akhir mahasiswa.</li>
  <li><strong>Penelitian &amp; Publikasi:</strong> Memiliki rekam jejak publikasi terakreditasi dan bereputasi yang bebas plagiarisme serta sesuai bidang keilmuan.</li>
  <li><strong>Pengabdian kepada Masyarakat:</strong> Menghasilkan luaran PkM yang berdampak langsung bagi mitra pendidikan dan masyarakat.</li>
  <li><strong>Penunjang:</strong> Aktif sebagai mitra bestari, narasumber seminar ilmiah, dan pengelola mutu akademik program studi.</li>
</ul>
        `.trim(),
      };
    }

    default: {
      const heading = v('topik', v('judul', v('tema', v('mataKuliah', tool.name))));
      const detail = v('instruksiKhusus', v('kekuatan', v('mitra', tool.description)));
      return {
        title: `${tool.name}: ${heading}`,
        subtitle: `${tool.categoryLabel} · ${prodi}`,
        html: `
<h1>${escapeHtml(tool.name.toUpperCase())}</h1>
<div class="doc-table-wrap">
<table>
  <tbody>
    <tr><th style="width:30%">Judul / Topik</th><td>${escapeHtml(heading)}</td></tr>
    <tr><th>Program Studi / Unit</th><td>${escapeHtml(prodi)} (${escapeHtml(jenjang)})</td></tr>
    <tr><th>Dosen / Penyusun</th><td>${escapeHtml(dosen)}</td></tr>
    <tr><th>Periode</th><td>${escapeHtml(ta)}, ${escapeHtml(semester)}</td></tr>
  </tbody>
</table>
</div>

<h2>1. Ringkasan Eksekutif</h2>
<p>Dokumen <strong>${escapeHtml(tool.name)}</strong> ini disusun secara sistematis untuk mendukung pelaksanaan tugas akademik terkait <em>${escapeHtml(heading)}</em>. ${escapeHtml(detail)}</p>

<h2>2. Poin Utama &amp; Struktur Dokumen</h2>
<ul>
  <li><strong>Konteks &amp; Rasional:</strong> Mengidentifikasi kebutuhan utama serta relevansinya dengan capaian pembelajaran dan standar mutu perguruan tinggi.</li>
  <li><strong>Strategi &amp; Implementasi:</strong> Merinci langkah operasional yang realistis, terukur, dan ramah diterapkan di kelas maupun kegiatan mitra.</li>
  <li><strong>Indikator Keberhasilan:</strong> Menetapkan tolok ukur kuantitatif dan kualitatif untuk memastikan dampak nyata.</li>
  <li><strong>Evaluasi &amp; Tindak Lanjut:</strong> Menyediakan mekanisme refleksi berkelanjutan untuk peningkatan kualitas pada periode berikutnya.</li>
</ul>

<h2>3. Rekomendasi Tindak Lanjut</h2>
<ol>
  <li>Sesuaikan rincian teknis, tanggal pelaksanaan, dan referensi spesifik sesuai kebijakan program studi.</li>
  <li>Gunakan toolbar editor di atas untuk menyunting langsung sebelum menyimpan ke <strong>Docs</strong> atau mengekspor ke format Word / PDF.</li>
</ol>
        `.trim(),
      };
    }
  }
}
