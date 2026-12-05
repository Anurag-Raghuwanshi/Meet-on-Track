(function () {
  function svgEl(tag, attrs = {}, text = null) {
    const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [k, v] of Object.entries(attrs)) {
      el.setAttribute(k, String(v));
    }
    if (text !== null) {
      el.textContent = text;
    }
    return el;
  }

  function interpolatePosClient(timeline, epochMs) {
    const stops = timeline.stops;
    const first = stops[0];
    const last = stops[stops.length - 1];
    if (epochMs < first.arrMs) {
      return {
        status: 'NOT_STARTED',
        lat: first.lat,
        lng: first.lng,
        distanceKm: 0,
        speedKmh: 0,
        label: `Waiting at ${first.station_code} (Dep ${first.departure_time})`,
      };
    }
    if (epochMs >= last.arrMs) {
      return {
        status: 'ARRIVED',
        lat: last.lat,
        lng: last.lng,
        distanceKm: last.distance_km,
        speedKmh: 0,
        label: `Arrived at ${last.station_code}`,
      };
    }
    for (let i = 0; i < stops.length; i++) {
      const s = stops[i];
      if (epochMs >= s.arrMs && epochMs <= s.depMs) {
        return {
          status: 'HALTED',
          lat: s.lat,
          lng: s.lng,
          distanceKm: s.distance_km,
          speedKmh: 0,
          label: `Halted at ${s.station_name} (${s.station_code}) PF-${s.platform}`,
        };
      }
      if (i < stops.length - 1) {
        const next = stops[i + 1];
        if (epochMs > s.depMs && epochMs < next.arrMs) {
          const ratio = (epochMs - s.depMs) / Math.max(1, next.arrMs - s.depMs);
          const lat = s.lat + (next.lat - s.lat) * ratio;
          const lng = s.lng + (next.lng - s.lng) * ratio;
          const dist = s.distance_km + (next.distance_km - s.distance_km) * ratio;
          const speed = (next.distance_km - s.distance_km) / ((next.arrMs - s.depMs) / 3600000);
          return {
            status: 'IN_TRANSIT',
            lat,
            lng,
            distanceKm: Number(dist.toFixed(1)),
            speedKmh: Number(speed.toFixed(0)),
            label: `${s.station_code} → ${next.station_code} (${Math.round(ratio * 100)}%)`,
          };
        }
      }
    }
    return { status: 'ARRIVED', lat: last.lat, lng: last.lng, distanceKm: last.distance_km, speedKmh: 0, label: last.station_code };
  }

  function haversineClient(lat1, lng1, lat2, lng2) {
    const rad = (d) => (d * Math.PI) / 180;
    const dLat = rad(lat2 - lat1);
    const dLng = rad(lng2 - lng1);
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLng / 2) ** 2;
    return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  function renderGeoMap(container, data, cursorMs) {
    container.innerHTML = '';
    const W = 620;
    const H = 370;
    const PAD = 42;

    const allStops = [...data.timelineA.stops, ...data.timelineB.stops];
    let minLat = Infinity, maxLat = -Infinity, minLng = Infinity, maxLng = -Infinity;
    for (const s of allStops) {
      if (s.lat < minLat) minLat = s.lat;
      if (s.lat > maxLat) maxLat = s.lat;
      if (s.lng < minLng) minLng = s.lng;
      if (s.lng > maxLng) maxLng = s.lng;
    }

    const latSpan = Math.max(0.8, maxLat - minLat);
    const lngSpan = Math.max(0.8, maxLng - minLng);
    const midLatRad = (((minLat + maxLat) / 2) * Math.PI) / 180;
    const lngScale = Math.cos(midLatRad);
    const effW = lngSpan * lngScale;
    const effH = latSpan;
    const scale = Math.min((W - PAD * 2) / effW, (H - PAD * 2) / effH);

    const xOffset = (W - effW * scale) / 2;
    const yOffset = (H - effH * scale) / 2;

    const project = (lat, lng) => ({
      x: xOffset + (lng - minLng) * lngScale * scale,
      y: yOffset + (maxLat - lat) * scale,
    });

    const svg = svgEl('svg', { viewBox: `0 0 ${W} ${H}` });

    for (let g = 0; g <= 4; g++) {
      const gx = PAD + ((W - PAD * 2) * g) / 4;
      const gy = PAD + ((H - PAD * 2) * g) / 4;
      svg.appendChild(svgEl('line', { x1: gx, y1: 12, x2: gx, y2: H - 12, stroke: '#26213f', 'stroke-width': 1 }));
      svg.appendChild(svgEl('line', { x1: 12, y1: gy, x2: W - 12, y2: gy, stroke: '#26213f', 'stroke-width': 1 }));
    }

    const ptsA = data.timelineA.stops.map((s) => project(s.lat, s.lng));
    const ptsB = data.timelineB.stops.map((s) => project(s.lat, s.lng));

    svg.appendChild(
      svgEl('polyline', {
        points: ptsA.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' '),
        fill: 'none',
        stroke: '#fb5779',
        'stroke-width': 3.5,
        'stroke-opacity': 0.55,
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round',
      })
    );

    svg.appendChild(
      svgEl('polyline', {
        points: ptsB.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' '),
        fill: 'none',
        stroke: '#5b8cff',
        'stroke-width': 2.5,
        'stroke-dasharray': '6 4',
        'stroke-opacity': 0.75,
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round',
      })
    );

    const commonSet = new Set(data.commonStations.map((c) => c.station_code));
    const drawnStations = new Map();

    const drawStation = (s, color) => {
      if (drawnStations.has(s.station_code)) return;
      drawnStations.set(s.station_code, true);
      const p = project(s.lat, s.lng);
      const isCommon = commonSet.has(s.station_code);
      svg.appendChild(
        svgEl('circle', {
          cx: p.x,
          cy: p.y,
          r: isCommon ? 4.5 : 3,
          fill: isCommon ? '#e2e8f0' : '#15122b',
          stroke: color,
          'stroke-width': 2,
        })
      );

      svg.appendChild(
        svgEl(
          'text',
          {
            x: p.x + 6,
            y: p.y - 5,
            fill: isCommon ? '#e2e8f0' : '#94a3b8',
            'font-size': isCommon ? '10' : '9',
            'font-family': 'JetBrains Mono, monospace',
            'font-weight': isCommon ? '700' : '400',
          },
          s.station_code
        )
      );
    };

    data.timelineA.stops.forEach((s) => drawStation(s, '#fb5779'));
    data.timelineB.stops.forEach((s) => drawStation(s, '#5b8cff'));

    if (data.verdict.primaryMeet && data.verdict.primaryMeet.coords) {
      const mp = project(data.verdict.primaryMeet.coords.lat, data.verdict.primaryMeet.coords.lng);
      svg.appendChild(
        svgEl('circle', {
          cx: mp.x,
          cy: mp.y,
          r: 14,
          fill: 'rgba(34, 197, 94, 0.2)',
          stroke: '#22c55e',
          'stroke-width': 1.5,
          'stroke-dasharray': '3 3',
        })
      );
      svg.appendChild(
        svgEl('circle', {
          cx: mp.x,
          cy: mp.y,
          r: 5.5,
          fill: '#22c55e',
          stroke: '#15122b',
          'stroke-width': 2,
        })
      );
      svg.appendChild(
        svgEl(
          'text',
          {
            x: mp.x,
            y: mp.y + 22,
            'text-anchor': 'middle',
            fill: '#22c55e',
            'font-size': '10',
            'font-weight': '700',
            'font-family': 'Inter, sans-serif',
          },
          `MEET (${data.verdict.primaryMeet.meetFormatted.time})`
        )
      );
    }

    const posA = interpolatePosClient(data.timelineA, cursorMs);
    const posB = interpolatePosClient(data.timelineB, cursorMs);
    const pA = project(posA.lat, posA.lng);
    const pB = project(posB.lat, posB.lng);

    svg.appendChild(
      svgEl('line', {
        x1: pA.x,
        y1: pA.y,
        x2: pB.x,
        y2: pB.y,
        stroke: '#64748b',
        'stroke-width': 1,
        'stroke-dasharray': '2 3',
      })
    );

    const drawTrainMarker = (pt, fill, labelText) => {
      const g = svgEl('g');
      g.appendChild(svgEl('circle', { cx: pt.x, cy: pt.y, r: 9, fill, 'fill-opacity': 0.25 }));
      g.appendChild(svgEl('circle', { cx: pt.x, cy: pt.y, r: 6, fill, stroke: '#15122b', 'stroke-width': 2 }));
      g.appendChild(
        svgEl(
          'text',
          {
            x: pt.x,
            y: pt.y - 11,
            'text-anchor': 'middle',
            fill,
            'font-size': '10',
            'font-weight': '800',
            'font-family': 'JetBrains Mono, monospace',
          },
          labelText
        )
      );
      svg.appendChild(g);
    };

    drawTrainMarker(pA, '#fb5779', data.timelineA.train_number);
    drawTrainMarker(pB, '#5b8cff', data.timelineB.train_number);

    container.appendChild(svg);
    return { posA, posB, separationKm: haversineClient(posA.lat, posA.lng, posB.lat, posB.lng) };
  }

  function renderMareyDiagram(container, data, cursorMs) {
    container.innerHTML = '';
    const { corridor } = data;

    if (!corridor.corridorShared || corridor.sharedAxisStations.length < 2) {
      const msg = document.createElement('div');
      msg.className = 'empty-state';
      msg.textContent =
        'No shared multi-station corridor between these two trains. Check the Geographic Track Radar for their closest pass.';
      container.appendChild(msg);
      return;
    }

    const W = 620;
    const H = 370;
    const ML = 64;
    const MR = 24;
    const MT = 24;
    const MB = 38;
    const plotW = W - ML - MR;
    const plotH = H - MT - MB;

    const allEvents = [...corridor.mareySeriesA, ...corridor.mareySeriesB];
    const minMs = Math.min(...allEvents.map((e) => e.ms));
    const maxMs = Math.max(...allEvents.map((e) => e.ms));
    const timeSpan = Math.max(60000, maxMs - minMs);
    const maxKm = Math.max(1, corridor.corridorLengthKm);

    const toX = (ms) => ML + ((ms - minMs) / timeSpan) * plotW;
    const toY = (km) => MT + (km / maxKm) * plotH;

    const svg = svgEl('svg', { viewBox: `0 0 ${W} ${H}` });

    corridor.sharedAxisStations.forEach((st) => {
      const y = toY(st.corridorKm);
      svg.appendChild(svgEl('line', { x1: ML, y1: y, x2: W - MR, y2: y, stroke: '#26213f', 'stroke-width': 1 }));
      svg.appendChild(
        svgEl(
          'text',
          {
            x: ML - 8,
            y: y + 3,
            'text-anchor': 'end',
            fill: '#cbd5e1',
            'font-size': '10',
            'font-family': 'JetBrains Mono, monospace',
          },
          st.code
        )
      );
    });

    for (let i = 0; i <= 4; i++) {
      const ms = minMs + (timeSpan * i) / 4;
      const x = toX(ms);
      const d = new Date(ms);
      const lbl = `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
      svg.appendChild(svgEl('line', { x1: x, y1: MT, x2: x, y2: H - MB, stroke: '#26213f', 'stroke-width': 1 }));
      svg.appendChild(
        svgEl(
          'text',
          {
            x,
            y: H - 14,
            'text-anchor': 'middle',
            fill: '#94a3b8',
            'font-size': '10',
            'font-family': 'JetBrains Mono, monospace',
          },
          lbl
        )
      );
    }

    const drawSeries = (series, color) => {
      const pts = series.map((e) => `${toX(e.ms).toFixed(1)},${toY(e.km).toFixed(1)}`).join(' ');
      svg.appendChild(
        svgEl('polyline', {
          points: pts,
          fill: 'none',
          stroke: color,
          'stroke-width': 2.8,
          'stroke-linecap': 'round',
          'stroke-linejoin': 'round',
        })
      );
    };

    drawSeries(corridor.mareySeriesA, '#fb5779');
    drawSeries(corridor.mareySeriesB, '#5b8cff');

    corridor.crossings.forEach((c) => {
      const cx = toX(c.meetMs);
      const cy = toY(c.corridorKm);
      svg.appendChild(svgEl('circle', { cx, cy, r: 10, fill: 'rgba(34, 197, 94, 0.25)', stroke: '#22c55e', 'stroke-width': 1.5 }));
      svg.appendChild(svgEl('circle', { cx, cy, r: 4.5, fill: '#22c55e', stroke: '#15122b', 'stroke-width': 1.5 }));
      svg.appendChild(
        svgEl(
          'text',
          {
            x: cx + 10,
            y: cy - 8,
            fill: '#22c55e',
            'font-size': '10',
            'font-weight': '700',
            'font-family': 'JetBrains Mono, monospace',
          },
          `${c.meetFormatted.time} (${c.corridorKm}km)`
        )
      );
    });

    if (cursorMs >= minMs && cursorMs <= maxMs) {
      const cx = toX(cursorMs);
      svg.appendChild(
        svgEl('line', {
          x1: cx,
          y1: MT - 4,
          x2: cx,
          y2: H - MB + 4,
          stroke: '#e2e8f0',
          'stroke-width': 1.5,
          'stroke-dasharray': '4 3',
        })
      );
    }

    container.appendChild(svg);
  }

  function renderSingleTrainRouteMap(container, route, highlightFrom = null, highlightTo = null) {
    container.innerHTML = '';
    if (!route || !route.stops || route.stops.length < 2) {
      container.innerHTML = '<div class="empty-state">Select a train to view its route map.</div>';
      return;
    }

    const W = 620;
    const H = 340;
    const PAD = 42;
    let minLat = Infinity, maxLat = -Infinity, minLng = Infinity, maxLng = -Infinity;
    for (const s of route.stops) {
      if (s.lat < minLat) minLat = s.lat;
      if (s.lat > maxLat) maxLat = s.lat;
      if (s.lng < minLng) minLng = s.lng;
      if (s.lng > maxLng) maxLng = s.lng;
    }

    const latSpan = Math.max(0.8, maxLat - minLat);
    const lngSpan = Math.max(0.8, maxLng - minLng);
    const midLatRad = (((minLat + maxLat) / 2) * Math.PI) / 180;
    const lngScale = Math.cos(midLatRad);
    const effW = lngSpan * lngScale;
    const effH = latSpan;
    const scale = Math.min((W - PAD * 2) / effW, (H - PAD * 2) / effH);
    const xOffset = (W - effW * scale) / 2;
    const yOffset = (H - effH * scale) / 2;

    const project = (lat, lng) => ({
      x: xOffset + (lng - minLng) * lngScale * scale,
      y: yOffset + (maxLat - lat) * scale,
    });

    const svg = svgEl('svg', { viewBox: `0 0 ${W} ${H}` });
    for (let g = 0; g <= 4; g++) {
      const gx = PAD + ((W - PAD * 2) * g) / 4;
      const gy = PAD + ((H - PAD * 2) * g) / 4;
      svg.appendChild(svgEl('line', { x1: gx, y1: 10, x2: gx, y2: H - 10, stroke: '#26213f', 'stroke-width': 1 }));
      svg.appendChild(svgEl('line', { x1: 10, y1: gy, x2: W - 10, y2: gy, stroke: '#26213f', 'stroke-width': 1 }));
    }

    const pts = route.stops.map((s) => project(s.lat, s.lng));
    svg.appendChild(
      svgEl('polyline', {
        points: pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' '),
        fill: 'none',
        stroke: '#fb5779',
        'stroke-width': 3.5,
        'stroke-opacity': 0.75,
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round',
      })
    );

    const fromIdx = highlightFrom ? route.stops.findIndex((s) => s.station_code === highlightFrom) : -1;
    const toIdx = highlightTo ? route.stops.findIndex((s) => s.station_code === highlightTo) : -1;
    if (fromIdx >= 0 && toIdx > fromIdx) {
      const segPts = pts.slice(fromIdx, toIdx + 1);
      svg.appendChild(
        svgEl('polyline', {
          points: segPts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' '),
          fill: 'none',
          stroke: '#22c55e',
          'stroke-width': 5,
          'stroke-linecap': 'round',
          'stroke-linejoin': 'round',
        })
      );
    }

    route.stops.forEach((s, i) => {
      const p = pts[i];
      const isEndpoint = i === 0 || i === route.stops.length - 1;
      const isSelected = s.station_code === highlightFrom || s.station_code === highlightTo;
      const fill = isSelected ? '#22c55e' : isEndpoint ? '#5b8cff' : '#15122b';
      const stroke = isSelected ? '#22c55e' : '#fb5779';

      svg.appendChild(
        svgEl('circle', {
          cx: p.x,
          cy: p.y,
          r: isSelected || isEndpoint ? 6 : 4,
          fill,
          stroke,
          'stroke-width': 2,
        })
      );
      svg.appendChild(
        svgEl(
          'text',
          {
            x: p.x + 8,
            y: p.y - 5,
            fill: isSelected ? '#22c55e' : '#e2e8f0',
            'font-size': isSelected || isEndpoint ? '10.5' : '9.5',
            'font-weight': isSelected || isEndpoint ? '700' : '500',
            'font-family': 'JetBrains Mono, monospace',
          },
          `${s.station_code} (${s.departure_time})`
        )
      );
    });

    container.appendChild(svg);
  }

  window.MeetVisualizer = {
    renderGeoMap,
    renderMareyDiagram,
    renderSingleTrainRouteMap,
    interpolatePosClient,
  };
})();
