import React, { Fragment, useState } from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Brush,
  ReferenceArea,
  ReferenceLine
} from 'recharts';
import source from '../regime_population.json';

// Inline styles to ensure rendering in different environments
const styles = {
  container: {
    fontFamily: 'Arial, sans-serif',
    maxWidth: '1200px',
    margin: '0 auto',
    padding: '20px'
  },
  header: {
    fontSize: '24px',
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: '8px'
  },
  subtitle: {
    textAlign: 'center',
    marginBottom: '20px'
  },
  projectedRow: {
    padding: '8px 12px',
    borderTop: '2px solid #666',
    borderBottom: '1px solid #e5e7eb',
    fontWeight: 'bold'
  },
  buttonContainer: {
    display: 'flex',
    justifyContent: 'center',
    gap: '10px',
    marginBottom: '20px'
  },
  button: {
    padding: '8px 16px',
    borderRadius: '4px',
    cursor: 'pointer',
    border: 'none'
  },
  activeButton: {
    backgroundColor: '#3b82f6',
    color: 'white'
  },
  inactiveButton: {
    backgroundColor: '#e5e7eb',
    color: 'black'
  },
  chartContainer: {
    width: '100%',
    height: '400px',
    marginBottom: '30px'
  },
  footer: {
    fontSize: '14px',
    color: '#666',
    marginTop: '20px'
  },
  disclaimer: {
    borderTop: '1px solid #ddd',
    paddingTop: '10px',
    marginTop: '10px',
    color: '#b45309'
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
    marginTop: '30px',
    fontSize: '14px'
  },
  tableHeader: {
    backgroundColor: '#f3f4f6',
    padding: '8px 12px',
    borderBottom: '1px solid #e5e7eb',
    textAlign: 'left'
  },
  tableHeaderRight: {
    backgroundColor: '#f3f4f6',
    padding: '8px 12px',
    borderBottom: '1px solid #e5e7eb',
    textAlign: 'right'
  },
  tableCell: {
    padding: '8px 12px',
    borderBottom: '1px solid #e5e7eb'
  },
  tableCellRight: {
    padding: '8px 12px',
    borderBottom: '1px solid #e5e7eb',
    textAlign: 'right'
  },
  tableCellHighlight: {
    padding: '8px 12px',
    borderBottom: '1px solid #e5e7eb',
    backgroundColor: '#fef3c7'
  },
  freeBg: {
    backgroundColor: '#f0f9f0'
  },
  partlyFreeBg: {
    backgroundColor: '#fff8e6'
  },
  notFreeBg: {
    backgroundColor: '#feeeee'
  },
  unknownBg: {
    backgroundColor: '#f5f5f5'
  }
};

const PRESENT = source.ratedTo;
const KEYS = ['Free', 'PartlyFree', 'NotFree', 'Unknown'];

const data = source.rows.map(row => {
  const total = KEYS.reduce((sum, key) => sum + row[key], 0);
  return { ...row, total, percent: Object.fromEntries(KEYS.map(key => [key, row[key] / total * 100])) };
});
const tableData = data.filter(row => row.year % 5 === 0 || row.year === PRESENT);
const LAST_YEAR = data[data.length - 1].year;

const RegimePopulationChart = () => {
  const [viewMode, setViewMode] = useState('absolute'); // 'absolute' or 'percentage'
  const [shown, setShown] = useState(data); // the years selected with the slider below the chart
  const dataKey = key => viewMode === 'absolute' ? key : `percent.${key}`;

  return (
    <div style={styles.container}>
      <h2 style={styles.header}>
        Global Population by Regime Type (1972-2100)
      </h2>
      <p style={styles.subtitle}>
        After {PRESENT}, today&apos;s ratings are held fixed and only population changes.
      </p>

      <div style={styles.buttonContainer}>
        <button
          style={{ ...styles.button, ...(viewMode === 'absolute' ? styles.activeButton : styles.inactiveButton) }}
          onClick={() => setViewMode('absolute')}
        >
          Absolute (Billions)
        </button>
        <button
          style={{ ...styles.button, ...(viewMode === 'percentage' ? styles.activeButton : styles.inactiveButton) }}
          onClick={() => setViewMode('percentage')}
        >
          Percentage (%)
        </button>
      </div>

      <div style={styles.chartContainer}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={data}
            margin={{ top: 10, right: 30, left: 0, bottom: 40 }}
          >
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis
              dataKey="year"
              type="number"
              domain={['dataMin', 'dataMax']}
              ticks={shown.map(row => row.year).filter((year, _, { length }) => year % (length > 20 ? 10 : 1) === 0)}
            />
            <YAxis
              label={{
                value: viewMode === 'absolute' ? 'Population (Billions)' : 'Percentage (%)',
                angle: -90,
                position: 'insideLeft',
                style: { textAnchor: 'middle' }
              }}
              ticks={viewMode === 'percentage' ? [0, 25, 50, 75, 100] : [0, 3, 6, 9, 12]}
              domain={viewMode === 'percentage' ? [0, 100] : [0, 12]}
              allowDataOverflow
            />
            <Tooltip
              formatter={(value, name) => [
                viewMode === 'absolute' ? `${value.toFixed(2)} billion` : `${value.toFixed(1)}%`,
                name === 'PartlyFree' ? 'Partly Free' : name === 'NotFree' ? 'Not Free' : name
              ]}
              labelFormatter={(year) => `Year: ${year}${year > PRESENT ? ` (${PRESENT} ratings held fixed)` : ''}`}
            />
            <Legend
              formatter={(value) => value === 'PartlyFree' ? 'Partly Free' : value === 'NotFree' ? 'Not Free' : value}
            />

            <Area
              type="linear"
              dataKey={dataKey('NotFree')}
              stackId="1"
              stroke="#d32f2f"
              fill="#ef5350"
              name="Not Free"
            />
            <Area
              type="linear"
              dataKey={dataKey('PartlyFree')}
              stackId="1"
              stroke="#ff9800"
              fill="#ffb74d"
              name="Partly Free"
            />
            <Area
              type="linear"
              dataKey={dataKey('Free')}
              stackId="1"
              stroke="#2e7d32"
              fill="#66bb6a"
              name="Free"
            />
            <Area
              type="linear"
              dataKey={dataKey('Unknown')}
              stackId="1"
              stroke="#757575"
              fill="#bdbdbd"
              name="Unknown"
            />
            {/* Everything right of the line holds today's ratings fixed */}
            <ReferenceArea
              x1={PRESENT}
              x2={LAST_YEAR}
              ifOverflow="hidden"
              fill="white"
              fillOpacity={0.45}
              label={{ value: 'Ratings held fixed', position: 'insideTop', fill: '#666', fontSize: 12 }}
            />
            <ReferenceLine
              x={PRESENT}
              stroke="#666"
              strokeWidth={2}
              strokeDasharray="5 5"
              label={{
                value: `Present (${PRESENT})`,
                position: 'insideTopRight',
                fill: '#666',
                fontSize: 12,
                offset: 15
              }}
            />
            <Brush
              dataKey="year"
              height={30}
              stroke="#8884d8"
              onChange={({ startIndex, endIndex }) => setShown(data.slice(startIndex, endIndex + 1))}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      <div style={styles.footer}>
        <p style={{ fontWeight: 'bold' }}>Methodology:</p>
        <p>Each year adds up the mid-year population of every country by its Freedom House status in that year.</p>
        <p>No regime changes assumed after {PRESENT}; population projections from UN medium variant.</p>
        <p>&quot;Unknown&quot; is everyone in places Freedom House does not rate as countries, such as Hong Kong, Palestine, Puerto Rico and colonies before independence.</p>
        <p>UN Data (estimates to 2023, projections from 2024) from: <a href="https://population.un.org/wpp/downloads?folder=Standard%20Projections&group=Most%20used">World Population Prospects 2024</a> (CC BY 3.0 IGO)</p>
        <p>Freedom House 1972-{PRESENT} ratings from: <a href="https://freedomhouse.org/report/freedom-world">Freedom in the World</a></p>
        <p>Every number comes from <a href="https://github.com/kam-hak/.github.io/blob/main/pop_regime_viz/build_data.py">this script</a>.</p>
        <div style={styles.disclaimer}>
          <p style={{ fontWeight: 'bold' }}>Caveats:</p>
          <p>Does not model regime changes (assumes all countries as free, partly free, and not free are static post {PRESENT}) or show the uncertainty of population projections</p>
          <p>Corrected on 31 December 2026: the first version left out DR Congo and, in early years, states such as the Soviet Union. Several past years, such as 1995 and 2015, did not match the ratings.</p>
        </div>
      </div>

      {/* Data Table */}
      <div style={{ marginTop: '30px' }}>
        <h3 style={{ fontSize: '18px', fontWeight: 'bold', marginBottom: '12px' }}>Population by Regime Type (5-Year Intervals)</h3>
        <div style={{ overflowX: 'auto' }}>
          <table style={styles.table}>
            <thead>
              <tr>
                <th style={styles.tableHeader}>Year</th>
                <th style={styles.tableHeaderRight}>Total (B)</th>
                <th style={{ ...styles.tableHeaderRight, ...styles.freeBg }}>Free (B)</th>
                <th style={styles.tableHeaderRight}>Free (%)</th>
                <th style={{ ...styles.tableHeaderRight, ...styles.partlyFreeBg }}>Partly Free (B)</th>
                <th style={styles.tableHeaderRight}>Partly Free (%)</th>
                <th style={{ ...styles.tableHeaderRight, ...styles.notFreeBg }}>Not Free (B)</th>
                <th style={styles.tableHeaderRight}>Not Free (%)</th>
                <th style={{ ...styles.tableHeaderRight, ...styles.unknownBg }}>Unknown (B)</th>
                <th style={styles.tableHeaderRight}>Unknown (%)</th>
              </tr>
            </thead>
            <tbody>
              {tableData.map((row, index) => {
                const isPresent = row.year === PRESENT;
                const rowStyle = isPresent ? styles.tableCellHighlight :
                  (index % 2 === 0 ? { backgroundColor: '#f9fafb' } : {});

                return (
                  <Fragment key={row.year}>
                    <tr style={rowStyle}>
                      <td style={{ ...styles.tableCell, fontWeight: isPresent ? 'bold' : 'normal' }}>
                        {row.year}{isPresent ? " (Present)" : ""}
                      </td>
                      <td style={styles.tableCellRight}>{row.total.toFixed(2)}</td>
                      <td style={{ ...styles.tableCellRight, ...styles.freeBg }}>{row.Free.toFixed(2)}</td>
                      <td style={styles.tableCellRight}>{row.percent.Free.toFixed(1)}%</td>
                      <td style={{ ...styles.tableCellRight, ...styles.partlyFreeBg }}>{row.PartlyFree.toFixed(2)}</td>
                      <td style={styles.tableCellRight}>{row.percent.PartlyFree.toFixed(1)}%</td>
                      <td style={{ ...styles.tableCellRight, ...styles.notFreeBg }}>{row.NotFree.toFixed(2)}</td>
                      <td style={styles.tableCellRight}>{row.percent.NotFree.toFixed(1)}%</td>
                      <td style={{ ...styles.tableCellRight, ...styles.unknownBg }}>{row.Unknown.toFixed(2)}</td>
                      <td style={styles.tableCellRight}>{row.percent.Unknown.toFixed(1)}%</td>
                    </tr>
                    {isPresent && (
                      <tr>
                        <td colSpan={10} style={styles.projectedRow}>
                          Below: {PRESENT} ratings held fixed, only population changes
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default RegimePopulationChart;

