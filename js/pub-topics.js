/* pub-topics.js — publication counts on the filter buttons and an
   area-proportional topic diagram (Euler/Venn) built from the
   data-category attributes of the .pub-item list. Clicking a circle
   applies the same filter as the matching button. */
(function () {
  var items = Array.prototype.slice.call(document.querySelectorAll('.pub-item'));
  var buttons = Array.prototype.slice.call(document.querySelectorAll('.filter-btn'));
  if (!items.length || !buttons.length) return;

  var catsOf = items.map(function (it) {
    return (it.dataset.category || '').split(/\s+/).filter(Boolean);
  });

  /* ---- counts on buttons ---- */
  var counts = {};
  catsOf.forEach(function (cs) { cs.forEach(function (c) { counts[c] = (counts[c] || 0) + 1; }); });
  buttons.forEach(function (b) {
    var n = b.dataset.filter === 'all' ? items.length : (counts[b.dataset.filter] || 0);
    var span = document.createElement('span');
    span.className = 'filter-count';
    span.textContent = n;
    b.appendChild(span);
  });

  /* ---- diagram ---- */
  var host = document.getElementById('topicVenn');
  if (!host || typeof venn === 'undefined' || typeof d3 === 'undefined') return;

  var labels = {};
  buttons.forEach(function (b) {
    if (b.dataset.filter !== 'all') labels[b.dataset.filter] = b.firstChild.textContent.trim();
  });
  var keys = Object.keys(labels).filter(function (k) { return counts[k]; });

  // Every subset of categories that some paper belongs to, with the number
  // of papers that carry all categories in that subset.
  var sizes = {};
  catsOf.forEach(function (cs) {
    cs = cs.filter(function (c) { return labels[c]; }).sort();
    var n = cs.length;
    for (var mask = 1; mask < (1 << n); mask++) {
      var sub = [];
      for (var i = 0; i < n; i++) if (mask & (1 << i)) sub.push(cs[i]);
      var id = sub.join('|');
      sizes[id] = (sizes[id] || 0) + 1;
    }
  });
  var data = Object.keys(sizes).map(function (id) {
    return { sets: id.split('|'), size: sizes[id] };
  });

  // Wong (2011) colors that read on a dark background, plus dash patterns
  // so circles are distinguishable without color.
  var COLORS = ['#56B4E9', '#E69F00', '#009E73', '#CC79A7', '#F0E442', '#D55E00', '#FFFFFF', '#BBBBBB'];
  var DASHES = ['none', '8 4', '2 4', '10 4 2 4', '4 4', '12 3', '1 3', '6 2 1 2'];
  var style = {};
  keys.forEach(function (k, i) { style[k] = { color: COLORS[i % 8], dash: DASHES[i % 8] }; });

  // Shorter circle labels for phone widths.
  var SHORT = {
    'ai-rs': 'AI & RS', 'comp-geo': 'Comp. Geosciences', 'co2': 'CO₂ Storage',
    'thermo': 'Chem. & Thermo', 'shale': 'Shale', 'hydrogen': 'Hydrogen',
    'cs': 'Comp. Science', 'astro': 'Astrophysics'
  };

  // The layout's overall shape depends on its rotation. Try several and keep
  // the one whose height/width ratio is closest to the box (tall on phones).
  var baseLayout = venn.venn(data);
  function bestOrientation(target) {
    var best = Math.PI / 2, bestErr = Infinity;
    for (var i = 0; i < 12; i++) {
      var o = i * Math.PI / 12;
      var sol = venn.normalizeSolution(baseLayout, o);
      var minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
      Object.keys(sol).forEach(function (k) {
        var c = sol[k];
        minX = Math.min(minX, c.x - c.radius); maxX = Math.max(maxX, c.x + c.radius);
        minY = Math.min(minY, c.y - c.radius); maxY = Math.max(maxY, c.y + c.radius);
      });
      var err = Math.abs(Math.log(((maxY - minY) / (maxX - minX)) / target));
      if (err < bestErr) { bestErr = err; best = o; }
    }
    return best;
  }

  function draw() {
    host.innerHTML = '';
    var w = Math.min(host.clientWidth || 640, 760);
    var name = function (k) { return (w < 500 && SHORT[k]) || labels[k]; };
    var narrow = w < 500;
    var h = Math.round(narrow ? w * 0.95 : Math.min(w * 0.66, 400));
    var chart = venn.VennDiagram().width(w).height(h)
      .orientation(bestOrientation(h / w)).padding(narrow ? 22 : 26)
      .fontSize(w < 500 ? '12px' : '14px');
    var div = d3.select(host).datum(data).call(chart);

    div.selectAll('g').each(function (d) {
      var g = d3.select(this);
      if (d.sets.length === 1) {
        var s = style[d.sets[0]];
        g.attr('class', 'venn-set').attr('role', 'button').attr('tabindex', 0)
          .attr('aria-label', labels[d.sets[0]] + ': ' + d.size + ' papers. Show these papers.');
        g.select('path').style('fill', s.color).style('fill-opacity', 0.18)
          .style('stroke', s.color).style('stroke-width', 2.5).style('stroke-dasharray', s.dash);
        g.select('text').text(null).style('fill', '#e6edf3').style('font-weight', 700)
          .style('paint-order', 'stroke').style('stroke', '#161b22')
          .style('stroke-width', '4px').style('stroke-linejoin', 'round');
        var t = g.select('text');
        t.append('tspan').attr('x', t.attr('x')).text(name(d.sets[0]));
        t.append('tspan').attr('x', t.attr('x')).attr('dy', '1.2em').style('fill', s.color)
          .text(d.size);
      } else {
        g.select('path').style('fill-opacity', 0).style('stroke-opacity', 0);
        g.select('text').text(null);
      }
    });

    // Tooltip-like title for every region, including overlaps.
    div.selectAll('g').append('title').text(function (d) {
      return d.sets.map(function (k) { return labels[k]; }).join(' + ') + ': ' + d.size +
        (d.size === 1 ? ' paper' : ' papers');
    });

    // Trim the empty margin around the circles and labels.
    var svg = host.querySelector('svg');
    function separateLabels() {
      var labelsEls = Array.prototype.slice.call(svg.querySelectorAll('.venn-circle text'));
      var boxes = labelsEls.map(function (el) {
        var r = el.getBBox();
        return { el: el, x: r.x, y: r.y, w: r.width, h: r.height, dy: 0 };
      });
      for (var pass = 0; pass < 20; pass++) {
        var moved = false;
        boxes.forEach(function (p, i) {
          boxes.slice(i + 1).forEach(function (q) {
            var ox = Math.min(p.x + p.w, q.x + q.w) - Math.max(p.x, q.x) + 8; // 8px gap
            var oy = Math.min(p.y + p.dy + p.h, q.y + q.dy + q.h) - Math.max(p.y + p.dy, q.y + q.dy);
            if (ox <= 0 || oy <= 0) return;
            var upper = p.y + p.dy <= q.y + q.dy ? p : q;
            var lower = upper === p ? q : p;
            upper.dy -= oy / 2 + 1;
            lower.dy += oy / 2 + 1;
            moved = true;
          });
        });
        if (!moved) break;
      }
      boxes.forEach(function (b) { if (b.dy) b.el.setAttribute('transform', 'translate(0,' + b.dy + ')'); });
      return boxes;
    }
    function crop() {
      var shift = separateLabels();
      var x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      Array.prototype.forEach.call(svg.querySelectorAll('.venn-circle path, .venn-circle text'), function (el) {
        var r = el.getBBox();
        if (!r.width) return;
        var moved = shift.filter(function (b) { return b.el === el; })[0];
        if (moved) r = { x: r.x, y: r.y + moved.dy, width: r.width, height: r.height };
        x0 = Math.min(x0, r.x); y0 = Math.min(y0, r.y);
        x1 = Math.max(x1, r.x + r.width); y1 = Math.max(y1, r.y + r.height);
      });
      if (x1 <= x0) return;
      var vw = x1 - x0 + 8, vh = y1 - y0 + 8;
      svg.setAttribute('viewBox', (x0 - 4) + ' ' + (y0 - 4) + ' ' + vw + ' ' + vh);
      svg.setAttribute('width', Math.round(Math.min(vw, w)));
      svg.setAttribute('height', Math.round(Math.min(vw, w) * vh / vw));
    }
    setTimeout(crop, 1100); // after venn.js has finished its transition

    function pick(d) {
      if (d.sets.length !== 1) return;
      var b = buttons.filter(function (x) { return x.dataset.filter === d.sets[0]; })[0];
      var list = document.getElementById('yearTabs');
      if (b) { b.click(); if (list) list.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    }
    div.selectAll('g.venn-set')
      .on('click', pick)
      .on('keydown', function (d) {
        var e = d3.event;
        if (e && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); pick(d); }
      })
      .on('mouseover', function () { d3.select(this).select('path').style('fill-opacity', 0.32); })
      .on('mouseout', function () { d3.select(this).select('path').style('fill-opacity', 0.18); });
  }

  draw();
  var last = host.clientWidth, timer;
  window.addEventListener('resize', function () {
    clearTimeout(timer);
    timer = setTimeout(function () {
      if (Math.abs(host.clientWidth - last) > 40) { last = host.clientWidth; draw(); }
    }, 200);
  });
})();
