import { useState, useEffect, useMemo } from 'react';
import { D } from './data';

const fmt = (n) => n.toLocaleString('id-ID');
const PAGES = ['ringkasan', 'genre', 'model'];

function ScatterPlot({ points, sx, sy, fill, r, ariaLabel, showDiagonal }) {
  const ticks = [0, 25, 50, 75, 100];
  return (
    <svg viewBox="0 0 110 108" role="img" aria-label={ariaLabel}>
      {ticks.map((v) => {
        const p = v * 0.95 + 8;
        const y = 100 - v * 0.95;
        return (
          <g key={v}>
            <line x1="8" x2="103" y1={y} y2={y} stroke="var(--line)" strokeWidth=".3" />
            <text x={p} y="106" textAnchor="middle">{sx(v)}</text>
            <text x="6" y={101 - v * 0.95} textAnchor="end">{sy(v)}</text>
          </g>
        );
      })}
      {points.map(([x, y, title], idx) => (
        <circle
          key={idx}
          cx={x * 0.95 + 8}
          cy={100 - y * 0.95}
          r={r}
          fill={fill}
          fillOpacity=".6"
        >
          <title>{title || ''}</title>
        </circle>
      ))}
      {showDiagonal && (
        <line
          x1="8"
          y1="100"
          x2="103"
          y2="5"
          stroke="var(--act)"
          strokeWidth=".4"
          strokeDasharray="1.5 1.5"
        />
      )}
    </svg>
  );
}

function ModelBars({ rows, metrics }) {
  return (
    <>
      {metrics.map(([k, lab, hi]) => {
        const vals = rows.map((r) => r[k]);
        const best = hi ? Math.max(...vals) : Math.min(...vals);
        const top = Math.max(...vals);
        return (
          <div key={k}>
            <div className="ml">{lab}</div>
            {rows.map((r) => (
              <div key={r.n} className={`mrow${r[k] === best ? ' best' : ''}`}>
                <span>{r.n}</span>
                <div className="bar" style={{ width: `${(r[k] / top) * 100}%` }} />
                <span style={{ textAlign: 'right' }}>
                  {r[k].toFixed(k === 6 || k === 7 ? 1 : 3)}
                </span>
              </div>
            ))}
          </div>
        );
      })}
    </>
  );
}

export default function App() {
  const getHashPage = () => {
    const h = window.location.hash.slice(1);
    return PAGES.includes(h) ? h : 'ringkasan';
  };

  const [page, setPage] = useState(getHashPage);
  const [query, setQuery] = useState('');
  const [sortKey, setSortKey] = useState(2);
  const [sortDir, setSortDir] = useState(-1);

  useEffect(() => {
    const onHash = () => setPage(getHashPage());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const kpis = [
    [fmt(D.n), 'lagu uji'],
    [D.avg, 'popularitas aktual (rata-rata)'],
    [D.pavg, 'popularitas prediksi (rata-rata)'],
    [D.mae, 'selisih rata-rata (MAE)'],
    [D.r, 'korelasi aktual vs prediksi'],
  ];

  const [tp, fp, fn, tn] = D.cm;

  const { mx, mn } = useMemo(() => {
    const maxArr = [];
    const minArr = [];
    for (let c = 1; c < 10; c++) {
      const vals = D.g.map((g) => g[c]);
      maxArr[c] = Math.max(...vals);
      minArr[c] = Math.min(...vals);
    }
    return { mx: maxArr, mn: minArr };
  }, []);

  const filteredGenres = useMemo(() => {
    const q = query.toLowerCase();
    return D.g
      .filter((g) => g[0].toLowerCase().includes(q))
      .sort((a, b) =>
        sortKey ? sortDir * (a[sortKey] - b[sortKey]) : -sortDir * a[0].localeCompare(b[0])
      );
  }, [query, sortKey, sortDir]);

  const topGenres = useMemo(
    () => [...D.g].sort((a, b) => b[2] - a[2]).slice(0, 10),
    []
  );

  const genreCols = [
    'Genre',
    'Lagu',
    'Popularitas',
    'Hit rate %',
    'Dance',
    'Energi',
    'Valence',
    'Tempo',
    'Loudness',
    'Akustik',
  ];

  const models = useMemo(
    () =>
      D.m.map((a) => ({
        t: a[0],
        n: a[1],
        3: a[2],
        4: a[3],
        5: a[4],
        6: a[5],
        7: a[6],
        8: a[7],
      })),
    []
  );

  const clsModels = models.filter((r) => r.t === 'C');
  const regModels = models.filter((r) => r.t === 'R');
  const bc = [...clsModels].sort((a, b) => b[3] - a[3])[0];
  const br = [...regModels].sort((a, b) => b[8] - a[8])[0];
  const bm = [...regModels].sort((a, b) => a[7] - b[7])[0];

  return (
    <main>
      <h1>Analisis prediksi lagu</h1>
      <p className="sub">
        Performa model, karakter genre, dan perbandingan algoritma dalam satu tempat.
      </p>
      <nav id="nav">
        <a
          href="#ringkasan"
          aria-current={page === 'ringkasan' ? 'page' : undefined}
          onClick={() => setPage('ringkasan')}
        >
          Ringkasan
        </a>
        <a
          href="#genre"
          aria-current={page === 'genre' ? 'page' : undefined}
          onClick={() => setPage('genre')}
        >
          Genre
        </a>
        <a
          href="#model"
          aria-current={page === 'model' ? 'page' : undefined}
          onClick={() => setPage('model')}
        >
          Model
        </a>
      </nav>

      {page === 'ringkasan' && (
        <section>
          <div className="kpi">
            {kpis.map(([v, l]) => (
              <div key={l} className="card kpi">
                <b>{v}</b>
                <span>{l}</span>
              </div>
            ))}
          </div>
          <div className="grid">
            <div className="card">
              <h2>Aktual vs prediksi</h2>
              <p className="note">
                300 lagu acak. Titik dekat garis putus-putus berarti prediksi tepat.
              </p>
              <ScatterPlot
                points={D.sc.map((a) => [a[0], a[1], `aktual ${a[0]}, prediksi ${a[1]}`])}
                sx={(v) => v}
                sy={(v) => v}
                fill="var(--pred)"
                r={1}
                ariaLabel="Sebar popularitas aktual dan prediksi"
                showDiagonal
              />
            </div>
            <div className="card">
              <h2>Prediksi status hit</h2>
              <p className="note">
                Akurasi keseluruhan <span>{D.acc}%</span>. Model cenderung melewatkan hit asli.
              </p>
              <div className="cm">
                <span />
                <span className="h">Prediksi hit</span>
                <span className="h">Prediksi bukan hit</span>
                <span className="h">Aktual hit</span>
                <div className="c good">
                  <b>{fmt(tp)}</b>benar
                </div>
                <div className="c bad">
                  <b>{fmt(fn)}</b>terlewat
                </div>
                <span className="h">Aktual bukan hit</span>
                <div className="c bad">
                  <b>{fmt(fp)}</b>salah tebak
                </div>
                <div className="c good">
                  <b>{fmt(tn)}</b>benar
                </div>
              </div>
            </div>
          </div>
          <div className="card">
            <h2>15 lagu dengan peluang hit tertinggi</h2>
            <p className="note">Diurutkan dari probabilitas hit model.</p>
            <div className="wrap">
              <table>
                <thead>
                  <tr>
                    {['Lagu', 'Artis', 'Genre', 'Aktual', 'Prediksi', 'Peluang hit'].map(
                      (x, i) => (
                        <th key={x} className={i > 2 ? 'n' : undefined}>
                          {x}
                        </th>
                      )
                    )}
                  </tr>
                </thead>
                <tbody>
                  {D.top.map((r, idx) => (
                    <tr key={idx}>
                      {r.map((v, i) => (
                        <td key={i} className={i > 2 ? 'n' : undefined}>
                          {i === 5 ? `${v}%` : v}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {page === 'genre' && (
        <section>
          <div className="grid">
            <div className="card">
              <h2>Energi vs keceriaan per genre</h2>
              <p className="note">
                Arahkan kursor ke titik untuk melihat nama genre. Kanan atas: berenergi dan ceria.
              </p>
              <ScatterPlot
                points={D.g.map((g) => [
                  g[5] * 100,
                  g[6] * 100,
                  `${g[0]} (energi ${g[5]}, valence ${g[6]})`,
                ])}
                sx={(v) => (v / 100).toFixed(2)}
                sy={(v) => (v / 100).toFixed(2)}
                fill="var(--act)"
                r={1.3}
                ariaLabel="Sebar energi dan valence per genre"
              />
            </div>
            <div className="card">
              <h2>Genre paling populer</h2>
              <p className="note">10 genre dengan popularitas rata-rata tertinggi.</p>
              <div className="leg">
                <span>
                  <i style={{ background: 'var(--act)' }} />
                  Popularitas
                </span>
                <span>
                  <i style={{ background: 'var(--pred)' }} />
                  Hit rate (%)
                </span>
              </div>
              <div>
                {topGenres.map((g) => (
                  <div
                    key={g[0]}
                    className="mrow"
                    style={{ gridTemplateColumns: '90px 1fr 46px' }}
                  >
                    <span>{g[0]}</span>
                    <div>
                      <div className="bar" style={{ width: `${g[2]}%` }} />
                      <div
                        className="bar"
                        style={{
                          background: 'var(--pred)',
                          width: `${g[3]}%`,
                          marginTop: '2px',
                        }}
                      />
                    </div>
                    <span style={{ textAlign: 'right' }}>{g[2]}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <div className="card">
            <h2>Semua genre</h2>
            <p className="note">
              Klik judul kolom untuk mengurutkan. Warna lebih pekat berarti nilai lebih tinggi.
            </p>
            <input
              placeholder="Cari genre…"
              aria-label="Cari genre"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <div className="tall">
              <table>
                <thead>
                  <tr>
                    {genreCols.map((c, i) => (
                      <th
                        key={c}
                        className={i ? 'n' : undefined}
                        onClick={() => {
                          setSortDir(sortKey === i ? -sortDir : -1);
                          setSortKey(i);
                        }}
                      >
                        {c}
                        {i === sortKey ? (sortDir < 0 ? ' ↓' : ' ↑') : ''}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filteredGenres.map((g) => (
                    <tr key={g[0]}>
                      {g.map((v, i) => {
                        let style;
                        if (i > 1) {
                          const p = Math.round(
                            ((v - mn[i]) / (mx[i] - mn[i] || 1)) * 45
                          );
                          style = {
                            background: `color-mix(in srgb,var(--pred) ${p}%,transparent)`,
                          };
                        }
                        return (
                          <td key={i} className={i ? 'n' : undefined} style={style}>
                            {v}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {page === 'model' && (
        <section>
          <div className="grid">
            <div className="card">
              <h2>Klasifikasi: prediksi hit</h2>
              <p className="note">Makin tinggi makin baik. Batang hijau adalah model terbaik.</p>
              <ModelBars
                rows={clsModels}
                metrics={[
                  [3, 'AUC-ROC', 1],
                  [4, 'Akurasi', 1],
                  [5, 'F1-score', 1],
                ]}
              />
            </div>
            <div className="card">
              <h2>Regresi: prediksi popularitas</h2>
              <p className="note">
                RMSE dan MAE: makin rendah makin baik. R²: makin tinggi makin baik.
              </p>
              <ModelBars
                rows={regModels}
                metrics={[
                  [6, 'RMSE', 0],
                  [7, 'MAE', 0],
                  [8, 'R²', 1],
                ]}
              />
            </div>
          </div>
          <div className="card">
            <h2>Kesimpulan</h2>
            <p style={{ margin: 0 }}>
              Klasifikasi terbaik: {bc.n} (AUC {bc[3]}). Regresi: {br.n} unggul pada RMSE dan R²,
              sedangkan {bm.n} punya MAE terendah. R² tertinggi hanya {br[8]}, jadi model baru
              menjelaskan sebagian kecil variasi popularitas.
            </p>
          </div>
        </section>
      )}
    </main>
  );
}
