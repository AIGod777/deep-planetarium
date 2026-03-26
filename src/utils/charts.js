// ClearView — Chart.js Utility Wrappers (Matrix Terminal Edition)
import { Chart, registerables } from 'chart.js';

Chart.register(...registerables);

// Default chart styling — terminal monospace
const defaultFont = {
  family: "'JetBrains Mono', 'Consolas', monospace",
  size: 11,
};

const gridColor = 'rgba(0, 255, 65, 0.08)';
const tickColor = '#008f11';

// Matrix tooltip styling
const matrixTooltip = {
  backgroundColor: '#000000',
  titleColor: '#00ff41',
  bodyColor: '#00cc33',
  borderColor: 'rgba(0, 255, 65, 0.3)',
  borderWidth: 1,
  cornerRadius: 2,
  titleFont: defaultFont,
  bodyFont: defaultFont,
};

// === Score Gauge (Doughnut) ===
export function createScoreGauge(canvas, score, options = {}) {
  const {
    label = 'Score',
    maxScore = 100,
    colorStops = { 0: '#ff0040', 40: '#ccff00', 60: '#39ff14', 80: '#00ff41' },
  } = options;
  
  const color = getColorForScore(score, colorStops);
  
  return new Chart(canvas, {
    type: 'doughnut',
    data: {
      datasets: [{
        data: [score, maxScore - score],
        backgroundColor: [color, 'rgba(0, 12, 0, 0.5)'],
        borderWidth: 0,
        borderRadius: 0,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      cutout: '78%',
      rotation: -90,
      circumference: 180,
      plugins: {
        legend: { display: false },
        tooltip: { enabled: false },
      },
    },
  });
}

// === Radar Chart (for bias axes) ===
export function createRadarChart(canvas, labels, data, options = {}) {
  const {
    fillColor = 'rgba(0, 255, 65, 0.1)',
    borderColor = '#00ff41',
    pointColor = '#00ff41',
  } = options;
  
  return new Chart(canvas, {
    type: 'radar',
    data: {
      labels,
      datasets: [{
        data,
        backgroundColor: fillColor,
        borderColor: borderColor,
        pointBackgroundColor: pointColor,
        pointBorderColor: borderColor,
        pointHoverBackgroundColor: '#000',
        pointHoverBorderColor: '#00ff41',
        borderWidth: 2,
        pointRadius: 4,
        pointHoverRadius: 6,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      scales: {
        r: {
          beginAtZero: true,
          max: 3,
          min: -3,
          ticks: { display: false, stepSize: 1 },
          grid: { color: gridColor },
          angleLines: { color: gridColor },
          pointLabels: {
            color: '#00cc33',
            font: { ...defaultFont, size: 10 },
          },
        },
      },
      plugins: {
        legend: { display: false },
        tooltip: matrixTooltip,
      },
    },
  });
}

// === Bar Chart ===
export function createBarChart(canvas, labels, data, options = {}) {
  const { colors = null, horizontal = false, showGrid = true } = options;
  
  const defaultColors = [
    '#00ff41', '#39ff14', '#00cc33', '#33ff33', '#00aa22',
    '#ccff00', '#88ff00', '#00ff41', '#55ff55', '#22dd22',
  ];
  
  const bgColors = colors || labels.map((_, i) => defaultColors[i % defaultColors.length]);
  
  return new Chart(canvas, {
    type: 'bar',
    data: {
      labels,
      datasets: [{
        data,
        backgroundColor: bgColors.map(c => c + '30'),
        borderColor: bgColors,
        borderWidth: 1,
        borderRadius: 0,
        borderSkipped: false,
      }],
    },
    options: {
      indexAxis: horizontal ? 'y' : 'x',
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        x: {
          grid: { color: showGrid ? gridColor : 'transparent' },
          ticks: { color: tickColor, font: defaultFont },
        },
        y: {
          grid: { color: showGrid ? gridColor : 'transparent' },
          ticks: { color: tickColor, font: defaultFont },
          beginAtZero: true,
        },
      },
      plugins: {
        legend: { display: false },
        tooltip: matrixTooltip,
      },
    },
  });
}

// === Pie/Doughnut Chart ===
export function createPieChart(canvas, labels, data, options = {}) {
  const {
    colors = ['#00ff41', '#39ff14', '#00cc33', '#ccff00', '#ff0040', '#33ff33', '#88ff00', '#00aa22'],
    cutout = '60%',
  } = options;
  
  return new Chart(canvas, {
    type: 'doughnut',
    data: {
      labels,
      datasets: [{
        data,
        backgroundColor: colors.slice(0, labels.length).map(c => c + '40'),
        borderColor: colors.slice(0, labels.length),
        borderWidth: 1,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      cutout,
      plugins: {
        legend: {
          position: 'bottom',
          labels: {
            color: '#00cc33',
            font: defaultFont,
            padding: 16,
            usePointStyle: true,
            pointStyle: 'circle',
          },
        },
        tooltip: matrixTooltip,
      },
    },
  });
}

// === Line Chart ===
export function createLineChart(canvas, labels, datasets, options = {}) {
  const colors = ['#00ff41', '#39ff14', '#ccff00', '#00cc33', '#ff0040'];
  
  return new Chart(canvas, {
    type: 'line',
    data: {
      labels,
      datasets: datasets.map((ds, i) => ({
        label: ds.label,
        data: ds.data,
        borderColor: colors[i % colors.length],
        backgroundColor: colors[i % colors.length] + '10',
        borderWidth: 2,
        fill: true,
        tension: 0.2,
        pointRadius: 3,
        pointHoverRadius: 6,
        pointBackgroundColor: colors[i % colors.length],
      })),
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { intersect: false, mode: 'index' },
      scales: {
        x: {
          grid: { color: gridColor },
          ticks: { color: tickColor, font: defaultFont },
        },
        y: {
          grid: { color: gridColor },
          ticks: { color: tickColor, font: defaultFont },
          beginAtZero: true,
        },
      },
      plugins: {
        legend: {
          labels: { color: '#00cc33', font: defaultFont, usePointStyle: true },
        },
        tooltip: matrixTooltip,
      },
    },
  });
}

// === Helpers ===
function getColorForScore(score, stops) {
  const sortedStops = Object.entries(stops).sort((a, b) => a[0] - b[0]);
  let color = sortedStops[0][1];
  for (const [threshold, c] of sortedStops) {
    if (score >= Number(threshold)) color = c;
  }
  return color;
}

export function destroyChart(chart) {
  if (chart) chart.destroy();
}
