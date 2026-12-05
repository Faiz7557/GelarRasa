"""Data lapangan DEMO FIKTIF (05 §3 + peningkatan hidrologi TMAT 40 cm, konteks kewenangan, & bukti SVG).
Deterministik: default_rng(SEED). Semua baris is_demo = 1.
Jalankan setelah build_db.py: C:\\Python313\\python.exe pipeline/seed_demo.py
"""
import base64, sqlite3, sys, uuid
from datetime import date, datetime, timedelta
from pathlib import Path

import numpy as np
import pandas as pd

sys.path.insert(0, str(Path(__file__).resolve().parent))
import config as C

AS_OF = date.fromisoformat(C.AS_OF)
DEADLINE = date.fromisoformat(C.DEADLINE)
LEAD = {'jalan': 7, 'sungai': 14, 'sulit': 21}

RATE = {
    'Pulang Pisau': 0.50, 'Kotawaringin Timur': 0.30, 'Seruyan': 0.25, 'Kapuas': 0.25, 'Sukamara': 0.07,
    'Barito Selatan': 0.20, 'Kotawaringin Barat': 0.25, 'Katingan': 0.10, 'Ketapang': 0.30,
}
RATE_DEFAULT = 0.30
RATE_P2 = 0.25

KAWASAN_MAP = {
    'hutan_kph': ('Kawasan Hutan (HL/HP)', 'KPH & Manggala Agni (Kemenhut)'),
    'apl_desa': ('Areal Penggunaan Lain / Desa', 'Pemdes, BPBD & MPA Desa'),
    'sekitar_konsesi': ('Area Sekitar / Dalam Konsesi', 'Pemegang Izin (Pengawasan KLH/DLH)'),
}
VEGETASI_LIST = ['semak_pakis', 'belukar', 'kebun', 'hutan_sekunder']
VEGETASI_LABEL = {
    'semak_pakis': 'Semak & pakis kering',
    'belukar': 'Belukar rawa',
    'kebun': 'Kebun campuran',
    'hutan_sekunder': 'Hutan sekunder',
}

SCHEMA = """
DROP TABLE IF EXISTS seed_akses;
DROP TABLE IF EXISTS seed_tabat;
DROP TABLE IF EXISTS seed_konteks_blok;
DROP TABLE IF EXISTS seed_tugas;
DROP TABLE IF EXISTS seed_kunjungan;
DROP TABLE IF EXISTS seed_aktivitas;
CREATE TABLE seed_akses(block_id INTEGER PRIMARY KEY, akses TEXT, is_demo INTEGER);
CREATE TABLE seed_tabat(tabat_id TEXT PRIMARY KEY, block_id INTEGER, lon REAL, lat REAL, bahan TEXT, kondisi_awal TEXT, is_demo INTEGER);
CREATE TABLE seed_konteks_blok(
  block_id INTEGER PRIMARY KEY,
  kawasan TEXT,
  pemangku TEXT,
  vegetasi TEXT,
  kebutuhan TEXT,
  cek_ulang TEXT,
  is_demo INTEGER
);
CREATE TABLE seed_tugas(tugas_id TEXT PRIMARY KEY, block_id INTEGER, jenis TEXT, status TEXT, pemilik TEXT, tenggat TEXT, alasan_tolak TEXT,
  catatan_tolak TEXT, alasan_sumber TEXT, dibuat_oleh TEXT, created_at TEXT, updated_at TEXT, is_demo INTEGER);
CREATE TABLE seed_kunjungan(kunjungan_id TEXT PRIMARY KEY, client_id TEXT UNIQUE, tugas_id TEXT, block_id INTEGER, jenis TEXT, tanggal TEXT,
  muka_air_cm INTEGER, tabat_id TEXT, kondisi_tabat TEXT, akses_aktual TEXT, foto TEXT, lon REAL, lat REAL, koordinat_sumber TEXT,
  catatan TEXT, oleh TEXT, created_at TEXT, is_demo INTEGER, vegetasi TEXT);
CREATE TABLE seed_aktivitas(id INTEGER PRIMARY KEY, waktu TEXT, persona TEXT, aksi TEXT, ref TEXT, ringkas TEXT, is_demo INTEGER);
CREATE INDEX ix_seed_tugas_blok ON seed_tugas(block_id);
CREATE INDEX ix_seed_kunj_blok ON seed_kunjungan(block_id);
"""

TOLAK = [
    ('akses_terputus', 'Jembatan menuju blok putus sejak Mei, regu tidak bisa lewat.', 'pilih'),
    ('akses_terputus', 'jalan ke blok tergenang, perahu tidak muat', 'kata_kunci'),
    ('sudah_dibasahi', 'Blok sudah dibasahi regu lain minggu lalu.', 'ai'),
    ('di_luar_kewenangan', 'Lahan di dalam konsesi perusahaan, bukan kewenangan dinas.', 'pilih'),
    ('tabat_sudah_baik', 'Tabat baru diperbaiki bulan lalu, kondisi baik.', 'ai'),
]


def iso(d, h=3):
    return datetime(d.year, d.month, d.day, h, 0, 0).strftime('%Y-%m-%dT%H:%M:%SZ')


def buat_foto_svg(block_id, kab, tgl, jenis, air_cm, tabat_id, kondisi, lon, lat, veg=None):
    """Kartu ilustrasi dokumentasi lapangan berbasis SVG data-URL (menggantikan piksel putih 1x1)."""
    cm = 50 if air_cm is None else int(air_cm)
    aman = air_cm is not None and cm <= 40
    warna_air = '#2F5E7A' if aman else '#A8432A'
    y_air = 66 + min(92, max(6, round(cm * 0.85)))
    y_ambang = 66 + round(40 * 0.85)
    st_air = 'Belum diukur' if air_cm is None else f'{cm} cm ({"Aman <=40 cm" if aman else "Kering >40 cm"})'
    st_tabat = f'{tabat_id or "Tanpa sekat"} · {(kondisi or "belum dicatat").replace("_", " ")}'
    j_label = 'INSPEKSI AWAL' if jenis == 'periksa' else 'PERBAIKAN & PEMBASAHAN'
    veg_lbl = VEGETASI_LABEL.get(veg or '', 'Semak gambut')
    retak = '<line x1="88" y1="74" x2="104" y2="114" stroke="#2C2318" stroke-width="2.5"/>' if kondisi in ('rusak', 'jebol') else ''
    svg = (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 210">'
        f'<rect width="420" height="210" fill="#FAF5EC"/>'
        f'<rect width="420" height="28" fill="#2C2318"/>'
        f'<text x="12" y="18" fill="#F0E6D3" font-family="sans-serif" font-size="11" font-weight="700">'
        f'ILUSTRASI BUKTI LAPANGAN (DATA DEMO) · {j_label}</text>'
        f'<rect x="16" y="42" width="148" height="148" rx="8" fill="#E9DCC6" stroke="#CDBFA8"/>'
        f'<rect x="26" y="66" width="128" height="106" fill="#7B583B"/>'
        f'<rect x="74" y="66" width="34" height="52" fill="#3B2A1A"/>'
        f'<rect x="26" y="{y_air}" width="128" height="{max(6, 172 - y_air)}" fill="{warna_air}" opacity="0.72"/>'
        f'<rect x="76" y="72" width="30" height="40" fill="#D4943A" stroke="#2C2318" stroke-width="1.5"/>'
        f'{retak}'
        f'<line x1="22" y1="{y_ambang}" x2="158" y2="{y_ambang}" stroke="#FAF5EC" stroke-width="2" stroke-dasharray="4 3"/>'
        f'<line x1="22" y1="{y_air}" x2="158" y2="{y_air}" stroke="{warna_air}" stroke-width="2.5"/>'
        f'<rect x="138" y="66" width="8" height="96" fill="#FAF5EC" stroke="#2C2318" stroke-width="1"/>'
        f'<text x="28" y="58" fill="#2C2318" font-family="sans-serif" font-size="10" font-weight="700">TMAT vs Ambang 40 cm</text>'
        f'<text x="178" y="56" fill="#2C2318" font-family="sans-serif" font-size="15" font-weight="800">Blok #{block_id} · {kab}</text>'
        f'<text x="178" y="78" fill="#5C4E3E" font-family="sans-serif" font-size="12">Tanggal: {tgl}</text>'
        f'<text x="178" y="100" fill="{warna_air}" font-family="sans-serif" font-size="12" font-weight="700">Muka air: {st_air}</text>'
        f'<text x="178" y="122" fill="#2C2318" font-family="sans-serif" font-size="12">Sekat: {st_tabat}</text>'
        f'<text x="178" y="144" fill="#5C4E3E" font-family="sans-serif" font-size="12">Tutupan: {veg_lbl}</text>'
        f'<text x="178" y="166" fill="#6B5A48" font-family="monospace" font-size="11">GPS {lat:.4f}, {lon:.4f}</text>'
        f'<rect x="178" y="175" width="224" height="20" rx="4" fill="#F0E6D3" stroke="#D4943A" stroke-dasharray="3 2"/>'
        f'<text x="186" y="189" fill="#5C4E3E" font-family="sans-serif" font-size="10" font-weight="600">Simulasi verifikasi lapangan pra-1 Agustus</text>'
        f'</svg>'
    )
    b64 = base64.b64encode(svg.encode('utf-8')).decode('ascii')
    return f'data:image/svg+xml;base64,{b64}'


def main():
    rng = np.random.default_rng(C.SEED)
    con = sqlite3.connect(C.DB_PATH)
    B = pd.read_sql(
        'SELECT b.block_id, b.kelas, b.rank_in_kelas, b.lon, b.lat, k.nama AS kab FROM blocks b JOIN kabupaten k USING(kab_id) '
        "WHERE b.kelas IN ('P1','P2','CEK') ORDER BY b.kelas, b.rank_in_kelas",
        con,
    )
    con.executescript(SCHEMA)

    # ---- seed_akses: per kelas 50/35/15 (deterministik via rng)
    akses = {}
    for _, g in B.groupby('kelas'):
        ids = rng.permutation(g.block_id.to_numpy())
        n = len(ids)
        a, s = round(.50 * n), round(.35 * n)
        for i, b in enumerate(ids):
            akses[int(b)] = 'jalan' if i < a else 'sungai' if i < a + s else 'sulit'
    akses[50980] = 'jalan'  # kunci contoh poster Blok #50980
    con.executemany('INSERT INTO seed_akses VALUES (?,?,1)', sorted(akses.items()))
    tenggat_blok = {b: DEADLINE - timedelta(days=LEAD[a] + 7) for b, a in akses.items()}

    # ---- seed_tabat: 0-3 per blok P1/P2
    tabat = {}
    rows = []
    for r in B[B.kelas.isin(['P1', 'P2'])].itertuples():
        if int(r.block_id) == 50980:
            tid = 'TB-50980-1'
            rows.append((tid, 50980, float(r.lon + 0.003), float(r.lat - 0.002), 'karung_tanah', 'rusak', 1))
            tabat[50980] = [(tid, 'karung_tanah', 'rusak')]
            continue
        for n in range(1, int(rng.choice([0, 1, 2, 3], p=[.2, .3, .3, .2])) + 1):
            tid = f'TB-{r.block_id}-{n}'
            bahan = str(rng.choice(['kayu', 'karung_tanah', 'beton'], p=[.5, .35, .15]))
            kond = str(rng.choice(['baik', 'rembes', 'rusak', 'jebol'], p=[.4, .25, .25, .1]))
            rows.append((tid, int(r.block_id), float(r.lon + rng.uniform(-.008, .008)), float(r.lat + rng.uniform(-.008, .008)), bahan, kond, 1))
            tabat.setdefault(int(r.block_id), []).append((tid, bahan, kond))
    con.executemany('INSERT INTO seed_tabat VALUES (?,?,?,?,?,?,?)', rows)

    # ---- pilih blok siap (50980 dijaga tetap di daftar belum siap agar tampil di puncak Urus Ini Dulu)
    siap = set()
    for kab, g in B[B.kelas == 'P1'].groupby('kab'):
        cand = [int(x) for x in g.block_id.to_numpy() if int(x) != 50980]
        k = round(RATE.get(kab, RATE_DEFAULT) * len(g))
        siap |= set(int(x) for x in rng.choice(cand, min(k, len(cand)), replace=False))
    p2 = B[B.kelas == 'P2'].block_id.to_numpy()
    siap |= set(int(x) for x in rng.choice(p2, round(RATE_P2 * len(p2)), replace=False))
    sisa_p1 = [int(x) for x in rng.permutation(B[(B.kelas == 'P1') & ~B.block_id.isin(siap) & (B.block_id != 50980)].block_id.to_numpy())]
    sisa_p2 = [int(x) for x in rng.permutation(B[(B.kelas == 'P2') & ~B.block_id.isin(siap)].block_id.to_numpy())]
    sisa_cek = [int(x) for x in rng.permutation(B[B.kelas == 'CEK'].block_id.to_numpy())]
    pos = B.set_index('block_id')

    # ---- konteks kewenangan kawasan + vegetasi + jadwal cek ulang pra-Agustus
    konteks_map = {}
    for r in B.itertuples():
        bid = int(r.block_id)
        if bid == 50980:
            kaw_key = 'hutan_kph'
            veg_key = 'semak_pakis'
        else:
            kaw_key = str(rng.choice(['hutan_kph', 'apl_desa', 'sekitar_konsesi'], p=[.45, .35, .20]))
            veg_key = str(rng.choice(VEGETASI_LIST, p=[.45, .25, .20, .10]))
        _, pemangku = KAWASAN_MAP[kaw_key]
        cek_ulang = f'2027-07-{int(rng.integers(14, 25)):02d}' if bid in siap else None
        tb_b = tabat.get(bid, [])
        if bid in siap:
            kebutuhan = 'Pemeliharaan berkala & cek ulang TMAT H-14 sebelum 1 Agustus'
        elif not tb_b:
            kebutuhan = 'Verifikasi titik kanal baru & pemasangan sekat penahan air'
        elif any(x[2] in ('rusak', 'jebol') for x in tb_b):
            kebutuhan = 'Perbaikan papan/karung sekat rusak & pembasahan sekitar kanal'
        else:
            kebutuhan = 'Inspeksi TMAT 40 cm, bersihkan semak kering & rapatkan rembesan'
        konteks_map[bid] = (bid, kaw_key, pemangku, veg_key, kebutuhan, cek_ulang, 1)
    con.executemany('INSERT INTO seed_konteks_blok VALUES (?,?,?,?,?,?,?)', sorted(konteks_map.values()))

    T, K, A = [], [], []
    seq = {'t': 0, 'k': 0}

    def new_visit(tid, b, jenis, tgl, air_override=None, kond_override=None, lengkap=True, foto=True, oleh='regu'):
        seq['k'] += 1
        row = pos.loc[b]
        tb = tabat.get(b, [])
        t = tb[int(rng.integers(len(tb)))] if tb else None
        if kond_override is not None:
            kondisi = kond_override
        elif not lengkap and jenis != 'rawat':
            kondisi = None
        else:
            kondisi = (t[2] if rng.random() < .8 else str(rng.choice(['baik', 'rembes', 'rusak', 'jebol']))) if t else 'tidak_ada'
        if air_override is not None:
            air_cm = air_override
        elif lengkap:
            air_cm = int(rng.integers(44, 98))
        else:
            air_cm = None
        gps = rng.random() < .85
        lon_v = float(row.lon + (rng.uniform(-.006, .006) if gps else 0))
        lat_v = float(row.lat + (rng.uniform(-.006, .006) if gps else 0))
        veg = konteks_map[b][3]
        foto_str = (
            buat_foto_svg(b, str(row.kab), tgl.isoformat(), jenis, air_cm, t[0] if t else None, kondisi, lon_v, lat_v, veg)
            if foto
            else None
        )
        cat = (
            'Sekat diperbaiki & kanal menahan air kembali <= 40 cm (data demo).'
            if jenis == 'rawat' and air_cm is not None and air_cm <= 40
            else 'TMAT di bawah ambang 40 cm, perlu perbaikan sekat & pembasahan (data demo).'
            if air_cm is not None and air_cm > 40
            else 'Pemeriksaan rutin pra-kemarau tercatat aman (data demo).'
            if air_cm is not None
            else None
        )
        K.append((
            f'K-{seq["k"]:06d}',
            str(uuid.UUID(int=int(rng.integers(0, 2**63)) << 64 | int(rng.integers(0, 2**63)), version=4)),
            tid, b, jenis, tgl.isoformat(), air_cm,
            t[0] if t else None, kondisi,
            akses[b] if rng.random() < .88 else 'tidak_bisa' if rng.random() < .25 else akses[b],
            foto_str, lon_v, lat_v,
            'gps' if gps else 'centroid',
            cat, oleh, iso(tgl, 9), 1, veg,
        ))
        A.append((iso(tgl, 9), oleh, 'kunjungan', f'K-{seq["k"]:06d}', f'Kunjungan {jenis} blok {b}'))

    def new_task(b, jenis, status, pemilik, tenggat, created, updated, dibuat='koordinator', tolak=None):
        seq['t'] += 1
        tid = f'T-{seq["t"]:06d}'
        T.append((tid, b, jenis, status, pemilik, tenggat.isoformat(), tolak[0] if tolak else None, tolak[1] if tolak else None,
                  tolak[2] if tolak else None, dibuat, iso(created, 2), iso(updated, 4), 1))
        A.append((iso(created, 2), dibuat, 'usulan', tid, f'Usulan tugas {jenis} blok {b}'))
        if status != 'usulan':
            A.append((iso(created + timedelta(days=1), 3), 'koordinator', 'tolak' if status == 'ditolak' else 'setujui', tid,
                      f'{"Tolak" if status == "ditolak" else "Setujui"} tugas {tid}'))
        return tid

    def rand_day(lo, hi):
        return lo + timedelta(days=int(rng.integers(0, max(0, (hi - lo).days) + 1)))

    # ---- terbukti (siap secara hidrologis: TMAT <= 40 cm & tabat baik/tidak_ada sebelum tenggat)
    for idx, b in enumerate(sorted(siap)):
        tg = tenggat_blok[b]
        created = rand_day(date(2027, 3, 1), date(2027, 4, 15))
        tgl_awal = rand_day(created + timedelta(days=3), date(2027, 5, 5))
        tb_b = tabat.get(b, [])
        tid = new_task(b, 'periksa', 'terbukti', 'regu', tg, created, tgl_awal + timedelta(days=16), dibuat=str(rng.choice(['koordinator', 'kampus'])))
        if tb_b and idx % 3 == 0:
            # Alur Sebelum -> Sesudah: inspeksi awal kering/rusak, lalu dirawat pengelola hingga aman <= 40 cm
            new_visit(tid, b, 'periksa', tgl_awal, air_override=int(rng.integers(52, 82)), kond_override=str(rng.choice(['rembes', 'rusak'])), oleh='regu')
            tgl_rawat = rand_day(tgl_awal + timedelta(days=5), date(2027, 5, 28))
            new_visit(tid, b, 'rawat', tgl_rawat, air_override=int(rng.integers(16, 35)), kond_override='baik', oleh='pengelola')
            A.append((iso(tgl_rawat + timedelta(days=2), 5), 'kampus', 'bukti', tid, f'Bukti sebelum-sesudah diverifikasi, tugas {tid} terbukti'))
        else:
            kond_ok = 'baik' if tb_b else 'tidak_ada'
            new_visit(tid, b, 'periksa', tgl_awal, air_override=int(rng.integers(14, 39)), kond_override=kond_ok, oleh='regu')
            A.append((iso(tgl_awal + timedelta(days=2), 5), 'kampus', 'bukti', tid, f'Bukti diverifikasi, tugas {tid} terbukti'))

    # ---- Blok contoh utama poster (#50980 · Pulang Pisau): terlambat, muka air 61 cm, tabat rusak
    tid_50980 = new_task(50980, 'periksa', 'diperiksa', 'regu', date(2027, 5, 24), date(2027, 4, 2), date(2027, 4, 10), dibuat='koordinator')
    new_visit(tid_50980, 50980, 'periksa', date(2027, 4, 9), air_override=61, kond_override='rusak', foto=True, oleh='regu')

    # ---- tugas belum terbukti lainnya: status x jumlah x (terlambat)
    plan = [('usulan', 14, 1), ('disetujui', 16, 4), ('diperiksa', 11, 2), ('dirawat', 9, 2)]
    pools = {'P1': sisa_p1, 'P2': sisa_p2, 'CEK': sisa_cek}

    def take(kelas=None):
        k = kelas or ('P1' if rng.random() < .85 else 'P2' if rng.random() < .7 else 'CEK')
        return pools[k].pop()

    for status, n, late in plan:
        for i in range(n):
            b = take()
            tg = tenggat_blok[b]
            if i < late:
                tg = AS_OF - timedelta(days=int(rng.integers(3, 26)))
            created = rand_day(date(2027, 4, 1), date(2027, 5, 20))
            upd = min(created + timedelta(days=int(rng.integers(2, 14))), AS_OF - timedelta(days=1))
            jenis = 'rawat_tabat' if status == 'dirawat' else 'basahi' if (status == 'disetujui' and i % 5 == 4) else 'periksa'
            pemilik = 'pengelola' if jenis in ('rawat_tabat', 'basahi') else 'regu'
            tid = new_task(b, jenis, status, pemilik, tg, created, upd, dibuat='koordinator' if status != 'usulan' else str(rng.choice(['koordinator', 'kampus', 'regu'])))
            if status == 'diperiksa':
                tgl = rand_day(created + timedelta(days=1), upd)
                tb_b = tabat.get(b, [])
                kond_k = str(rng.choice(['rembes', 'rusak', 'jebol'])) if tb_b else 'tidak_ada'
                new_visit(tid, b, 'periksa', tgl, air_override=int(rng.integers(45, 92)), kond_override=kond_k, lengkap=True, foto=True)
            elif status == 'dirawat':
                tgl = rand_day(created + timedelta(days=1), max(created + timedelta(days=1), upd - timedelta(days=2)))
                tb_b = tabat.get(b, [])
                new_visit(tid, b, 'periksa', tgl, air_override=int(rng.integers(55, 90)), kond_override='rusak' if tb_b else 'tidak_ada', lengkap=True, foto=True, oleh='regu')
                new_visit(tid, b, 'rawat', upd, air_override=int(rng.integers(20, 38)), kond_override='baik' if tb_b else 'tidak_ada', lengkap=True, foto=True, oleh='pengelola')

    for (alasan, cat, src) in TOLAK:
        b = take('P1')
        created = rand_day(date(2027, 4, 5), date(2027, 5, 15))
        new_task(b, 'periksa', 'ditolak', 'regu', tenggat_blok[b], created, created + timedelta(days=1), dibuat='kampus', tolak=(alasan, cat, src))

    # ---- kunjungan awal belum tuntas / kering (blok P1 yang belum punya tugas terbukti)
    for b in pools['P1'][:10]:
        new_visit(None, b, 'periksa', rand_day(date(2027, 2, 10), date(2027, 3, 20)), air_override=int(rng.integers(46, 85)), kond_override=None, lengkap=False, foto=False)

    con.executemany('INSERT INTO seed_tugas VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)', T)
    con.executemany('INSERT INTO seed_kunjungan VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)', K)
    A.sort(key=lambda x: x[0])
    con.executemany('INSERT INTO seed_aktivitas VALUES (?,?,?,?,?,?,1)', [(i + 1,) + a for i, a in enumerate(A)])
    con.commit()
    summary(con)
    con.close()


def summary(con):
    """Ringkasan sebaran (definisi siap hidrologis = kunjungan terakhir TMAT <= 40 cm & sekat baik/tidak_ada + terbukti)."""
    d = pd.read_sql(
        """
        SELECT b.block_id, b.kelas, k.nama AS kab, k.fokus, a.akses,
          (SELECT v.tanggal FROM seed_kunjungan v WHERE v.block_id=b.block_id AND v.muka_air_cm IS NOT NULL AND v.kondisi_tabat IS NOT NULL
           ORDER BY v.tanggal DESC, v.created_at DESC, v.kunjungan_id DESC LIMIT 1) AS tgl_akhir,
          (SELECT v.muka_air_cm FROM seed_kunjungan v WHERE v.block_id=b.block_id AND v.muka_air_cm IS NOT NULL AND v.kondisi_tabat IS NOT NULL
           ORDER BY v.tanggal DESC, v.created_at DESC, v.kunjungan_id DESC LIMIT 1) AS air_akhir,
          (SELECT v.kondisi_tabat FROM seed_kunjungan v WHERE v.block_id=b.block_id AND v.muka_air_cm IS NOT NULL AND v.kondisi_tabat IS NOT NULL
           ORDER BY v.tanggal DESC, v.created_at DESC, v.kunjungan_id DESC LIMIT 1) AS kond_akhir,
          (SELECT COUNT(*) FROM seed_tugas t WHERE t.block_id=b.block_id AND t.jenis='periksa' AND t.status='terbukti') AS terbukti
        FROM blocks b JOIN kabupaten k USING(kab_id) JOIN seed_akses a USING(block_id)
        """,
        con,
    )
    d['tenggat'] = [(DEADLINE - timedelta(days=LEAD[a] + 7)).isoformat() for a in d.akses]
    d['siap'] = (
        d.tgl_akhir.notna()
        & (d.tgl_akhir <= d.tenggat)
        & (d.air_akhir <= 40)
        & d.kond_akhir.isin(['baik', 'tidak_ada'])
        & (d.terbukti > 0)
    )
    p1 = d[d.kelas == 'P1']
    print(f'Kesiapan P1: {p1.siap.sum()}/{len(p1)} = {100 * p1.siap.mean():.1f}%   P2: {d[d.kelas == "P2"].siap.sum()}/{(d.kelas == "P2").sum()}')
    g = p1.groupby('kab').agg(n_p1=('siap', 'size'), siap=('siap', 'sum'))
    g['pct'] = (100 * g.siap / g.n_p1).round(1)
    print('Per kabupaten (n_p1 >= 10):')
    print(g[g.n_p1 >= 10].sort_values('pct').to_string())
    t = pd.read_sql("SELECT status, COUNT(*) n, SUM(tenggat < ? AND status NOT IN ('terbukti','ditolak')) terlambat FROM seed_tugas GROUP BY status", con, params=(C.AS_OF,))
    print(t.to_string(index=False))
    print('Tugas terlambat total:', int(t.terlambat.sum()))


if __name__ == '__main__':
    main()
