const pool = require('../config/db');
function hitungUsia(tanggalLahir, tanggalAcuan) {
  const lahir = new Date(tanggalLahir);
  const acuan = new Date(tanggalAcuan);
  let tahun = acuan.getFullYear() - lahir.getFullYear();
  let bulan = acuan.getMonth() - lahir.getMonth();
  let hari = acuan.getDate() - lahir.getDate();
  if (hari < 0) bulan -= 1;
  if (bulan < 0) tahun -= 1;
  const bulanBerjalan = ((acuan.getFullYear() - lahir.getFullYear()) * 12 + (acuan.getMonth() - lahir.getMonth()) - (hari < 0 ? 1 : 0));
  const usiaDesimal = Math.round((bulanBerjalan / 12) * 10) / 10;
  return { tahun, usiaDesimal };
}
async function cariKategoriUsia(usiaDesimal) {
  const { rows } = await pool.query('SELECT * FROM kategori_usia WHERE usia_min <= $1 AND usia_maks >= $1 ORDER BY urutan ASC LIMIT 1', [usiaDesimal]);
  return rows[0] || null;
}
async function cariKelasTanding(kategoriUsiaId, gender, beratBadan) {
  const { rows } = await pool.query('SELECT * FROM kelas_tanding WHERE kategori_usia_id = $1 AND gender = $2 AND bb_min <= $3 AND bb_max >= $3 ORDER BY urutan ASC LIMIT 1', [kategoriUsiaId, gender, beratBadan]);
  return rows[0] || null;
}
async function klasifikasikanTanding({ tanggalLahir, tanggalAcuanEvent, gender, beratBadan }) {
  const { usiaDesimal } = hitungUsia(tanggalLahir, tanggalAcuanEvent);
  const kategoriUsia = await cariKategoriUsia(usiaDesimal);
  if (!kategoriUsia) return { kategoriUsia: null, kelasTanding: null, error: 'Usia atlet tidak masuk kategori usia manapun.' };
  const kelasTanding = await cariKelasTanding(kategoriUsia.id, gender, beratBadan);
  if (!kelasTanding) {
    return {
      kategoriUsia,
      kelasTanding: null,
      error: `Kelas tanding untuk ${kategoriUsia.nama}, ${gender}, berat ${beratBadan} kg belum tersedia di master.`,
    };
  }
  return { kategoriUsia, kelasTanding, error: null };
}
async function klasifikasikanUsiaSaja({ tanggalLahir, tanggalAcuanEvent }) {
  const { usiaDesimal } = hitungUsia(tanggalLahir, tanggalAcuanEvent);
  const kategoriUsia = await cariKategoriUsia(usiaDesimal);
  if (!kategoriUsia) return { kategoriUsia: null, error: 'Usia atlet tidak masuk kategori usia.' };
  return { kategoriUsia, error: null };
}
module.exports = { hitungUsia, cariKategoriUsia, cariKelasTanding, klasifikasikanTanding, klasifikasikanUsiaSaja };
