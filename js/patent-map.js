/* World map of patent status on publications.html. Status is shown by color
   and fill pattern. Update the counts together with the patent tables. */
(function () {
  var el = document.getElementById('patentMap');
  if (!el || !window.d3 || !window.topojson) return;
  var DATA = {
    '392': { name: 'Japan', issued: 3, pending: 1 },
    '840': { name: 'United States', issued: 1, pending: 5 },
    '710': { name: 'South Africa', issued: 6, pending: 0 },
    '682': { name: 'Saudi Arabia', issued: 2, pending: 0 },
    '410': { name: 'South Korea', issued: 1, pending: 0 },
    '356': { name: 'India', issued: 0, pending: 2 },
    '124': { name: 'Canada', issued: 0, pending: 2 },
    '076': { name: 'Brazil', issued: 0, pending: 2 },
    '036': { name: 'Australia', issued: 0, pending: 2 },
    '512': { name: 'Oman', issued: 0, pending: 1 },
    '784': { name: 'United Arab Emirates', issued: 0, pending: 1 }
  };
  // Member states of the European Patent Office (ISO 3166 numeric codes).
  var EPO = ('008 040 056 100 191 196 203 208 233 246 250 276 300 348 352 372 380 428 438 440 ' +
    '442 470 492 499 528 807 578 616 620 642 674 688 703 705 724 752 756 792 826').split(' ');

  d3.json('https://cdn.jsdelivr.net/npm/world-atlas@2.0.2/countries-110m.json').then(function (world) {
    var countries = topojson.feature(world, world.objects.countries).features
      .filter(function (f) { return f.id !== '010'; }); // no Antarctica
    var W = 960, H = 470;
    var path = d3.geoPath(d3.geoNaturalEarth1()
      .fitSize([W, H], { type: 'FeatureCollection', features: countries }));
    var svg = d3.select(el).append('svg').attr('viewBox', '0 0 ' + W + ' ' + H).attr('aria-hidden', 'true');
    var defs = svg.append('defs');
    var stripes = defs.append('pattern').attr('id', 'pat-pending').attr('width', 6).attr('height', 6)
      .attr('patternUnits', 'userSpaceOnUse').attr('patternTransform', 'rotate(45)');
    stripes.append('rect').attr('width', 6).attr('height', 6).attr('fill', '#0f2a3d');
    stripes.append('rect').attr('width', 3).attr('height', 6).attr('fill', '#56B4E9');
    var dots = defs.append('pattern').attr('id', 'pat-epo').attr('width', 5).attr('height', 5)
      .attr('patternUnits', 'userSpaceOnUse');
    dots.append('rect').attr('width', 5).attr('height', 5).attr('fill', '#2b3440');
    dots.append('circle').attr('cx', 2.5).attr('cy', 2.5).attr('r', 1.3).attr('fill', '#cfe8f7');

    svg.selectAll('path').data(countries).enter().append('path')
      .attr('d', path)
      .attr('class', function (f) {
        var d = DATA[f.id];
        if (d) return d.issued ? 'land issued' : 'land pending';
        return EPO.indexOf(f.id) !== -1 ? 'land epo' : 'land';
      })
      .append('title').text(function (f) {
        var d = DATA[f.id];
        if (d) return d.name + ': ' + d.issued + ' issued, ' + d.pending + ' pending';
        return EPO.indexOf(f.id) !== -1 ? f.properties.name + ': European Patent Office application pending' : f.properties.name;
      });
  });
})();
