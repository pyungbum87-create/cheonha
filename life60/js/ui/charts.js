// 그래프 도구: SVG 선 그래프(작은 줄 그래프 / 큰 그래프). 캔버스 없이 그린다
import { won } from '../core/core.js?v=11';

const NS = 'http://www.w3.org/2000/svg';
const svgEl = (tag, attrs = {}) => { const e = document.createElementNS(NS, tag); Object.entries(attrs).forEach(([k, v]) => e.setAttribute(k, v)); return e; };

function scale(points, w, h, pad) {
  const max = Math.max(...points), min = Math.min(...points); const span = max - min || Math.abs(max) * 0.1 || 1;
  const lo = min - span * 0.08, hi = max + span * 0.08;
  const n = points.length;
  return points.map((v, i) => [pad.l + (n === 1 ? (w - pad.l - pad.r) : (i / (n - 1)) * (w - pad.l - pad.r)), pad.t + (1 - (v - lo) / (hi - lo)) * (h - pad.t - pad.b)]);
}
const trendCls = (points) => (points[points.length - 1] >= points[0] ? 'up' : 'down');

// 목록 카드 옆 작은 그래프(최근 n개월)
export function sparkline(points, { w = 76, h = 34, last = 12 } = {}) {
  const pts = points.slice(-last - 1);
  const svg = svgEl('svg', { viewBox: `0 0 ${w} ${h}`, width: w, height: h, class: 'spark ' + trendCls(pts) });
  const xy = scale(pts, w, h, { l: 2, r: 4, t: 4, b: 4 });
  if (pts.length > 1) svg.append(svgEl('polyline', { points: xy.map((p) => p.join(',')).join(' '), fill: 'none', 'stroke-width': 2.2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }));
  const e = xy[xy.length - 1]; svg.append(svgEl('circle', { cx: e[0], cy: e[1], r: 2.8 }));
  return svg;
}

// 큰 그래프: 면 채우기 + 최고·최저 값 + 시작/끝 이름표
export function lineChart(points, { w = 340, h = 150, fmt = (v) => won(v), startLabel = '시작', endLabel = '지금' } = {}) {
  const pad = { l: 8, r: 8, t: 22, b: 22 };
  if (points.length === 1) points = [points[0], points[0]];
  const svg = svgEl('svg', { viewBox: `0 0 ${w} ${h}`, class: 'bigchart ' + trendCls(points), preserveAspectRatio: 'none' });
  const xy = scale(points, w, h, pad);
  const base = h - pad.b;
  svg.append(svgEl('line', { x1: pad.l, x2: w - pad.r, y1: base, y2: base, class: 'axis' }));
  if (points.length > 1) {
    svg.append(svgEl('path', { d: `M${xy[0][0]},${base} L${xy.map((p) => p.join(',')).join(' L')} L${xy[xy.length - 1][0]},${base} Z`, class: 'area' }));
    svg.append(svgEl('polyline', { points: xy.map((p) => p.join(',')).join(' '), class: 'line', fill: 'none' }));
  }
  const end = xy[xy.length - 1]; svg.append(svgEl('circle', { cx: end[0], cy: end[1], r: 4.5, class: 'dot' }));
  const text = (x, y, t, anchor, cls = 'lbl') => { const e = svgEl('text', { x, y, 'text-anchor': anchor, class: cls }); e.textContent = t; svg.append(e); };
  text(pad.l, h - 5, startLabel, 'start'); text(w - pad.r, h - 5, endLabel, 'end');
  const max = Math.max(...points), min = Math.min(...points);
  text(w - pad.r, 14, '최고 ' + fmt(max), 'end'); if (points.length > 2 && max !== min) text(pad.l, 14, '최저 ' + fmt(min), 'start');
  return svg;
}
