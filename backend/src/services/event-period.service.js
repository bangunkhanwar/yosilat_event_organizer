const HARI_INI_SQL = "(statement_timestamp() AT TIME ZONE 'Asia/Jakarta')::date";
const BATAS_EVENT_SQL = 'COALESCE(e.tanggal_selesai, e.tanggal_mulai)';

const EVENT_SELESAI_SQL = `(
  e.status = 'selesai'
  OR COALESCE(${BATAS_EVENT_SQL} < ${HARI_INI_SQL}, FALSE)
)`;

const PENDAFTARAN_DIBUKA_SQL = `(
  e.status = 'publish'
  AND COALESCE(e.tanggal_penutupan_pendaftaran >= ${HARI_INI_SQL}, FALSE)
  AND COALESCE(${BATAS_EVENT_SQL} >= ${HARI_INI_SQL}, FALSE)
)`;

const PERIODE_EVENT_SQL = `
  ${EVENT_SELESAI_SQL} AS event_selesai,
  ${PENDAFTARAN_DIBUKA_SQL} AS pendaftaran_dibuka
`;

function siapkanPeriodeEvent(body, existing = {}) {
  const gagal = (message) => {
    const err = new Error(message);
    err.status = 400;
    throw err;
  };

  const data = {
    status: body.status ?? existing.status ?? 'draft',
  };

  if (!['draft', 'publish', 'selesai'].includes(data.status)) {
    gagal('Status event tidak valid.');
  }

  const fields = [
    'tanggal_mulai',
    'tanggal_selesai',
    'tanggal_penutupan_pendaftaran',
  ];

  for (const field of fields) {
    const value = body[field] === undefined ? existing[field] : body[field];

    if (value === undefined || value === null || value === '') {
      data[field] = null;
      continue;
    }

    if (
      typeof value !== 'string'
      || !/^\d{4}-\d{2}-\d{2}$/.test(value)
      || value.startsWith('0000-')
    ) {
      gagal('Format tanggal harus YYYY-MM-DD.');
    }

    const parsed = new Date(value + 'T00:00:00.000Z');

    if (
      Number.isNaN(parsed.getTime())
      || parsed.toISOString().slice(0, 10) !== value
    ) {
      gagal('Tanggal event tidak valid.');
    }

    data[field] = value;
  }

  if (data.status === 'publish' && fields.some((field) => !data[field])) {
    gagal('Isi tanggal mulai, tanggal selesai, dan penutupan pendaftaran sebelum Publish.');
  }

  if (
    data.tanggal_mulai
    && data.tanggal_selesai
    && data.tanggal_selesai < data.tanggal_mulai
  ) {
    gagal('Tanggal selesai tidak boleh sebelum tanggal mulai.');
  }

  const batasEvent = data.tanggal_selesai || data.tanggal_mulai;

  if (
    data.tanggal_penutupan_pendaftaran
    && batasEvent
    && data.tanggal_penutupan_pendaftaran > batasEvent
  ) {
    gagal('Penutupan pendaftaran tidak boleh melewati tanggal selesai event.');
  }

  return data;
}

module.exports = {
  EVENT_SELESAI_SQL,
  PENDAFTARAN_DIBUKA_SQL,
  PERIODE_EVENT_SQL,
  siapkanPeriodeEvent,
};