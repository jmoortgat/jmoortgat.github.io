/* Year tabs for publications.html. Without JavaScript the full list shows.
   The year comes from "(YYYY)" in the citation; in-review papers count as
   REVIEW_YEAR. */
document.addEventListener('DOMContentLoaded', function () {
  var REVIEW_YEAR = '2027';
  var bar = document.getElementById('yearTabs');
  var items = Array.prototype.slice.call(document.querySelectorAll('.pub-item'));
  if (!bar || !items.length) return;

  items.forEach(function (li) {
    if (li.querySelector('.pub-num.review')) { li.dataset.year = REVIEW_YEAR; return; }
    var m = li.querySelector('cite').textContent.match(/\((\d{4})[a-z]?\)/);
    li.dataset.year = m ? m[1] : '';
  });

  var years = items.map(function (li) { return li.dataset.year; })
    .filter(function (y, i, a) { return y && a.indexOf(y) === i; })
    .sort().reverse();
  var tabs = {};
  var current;
  var patents = document.getElementById('patentsPanel');

  years.concat('all', patents ? 'patents' : []).forEach(function (y) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'year-tab';
    b.innerHTML = (y === 'all' ? 'All years' : y === 'patents' ? 'Patents' : y) + ' <span class="year-count"></span>';
    b.addEventListener('click', function () {
      show(y);
      history.replaceState(null, '', '#' + y);
    });
    bar.appendChild(b);
    tabs[y] = b;
  });

  function show(year) {
    current = year;
    items.forEach(function (li) {
      li.classList.toggle('year-hidden', year !== 'all' && li.dataset.year !== year);
    });
    // Hide a section heading when none of its papers is visible.
    document.querySelectorAll('.pub-list').forEach(function (ul) {
      var empty = !ul.querySelector('.pub-item:not(.year-hidden):not(.filtered-out)');
      ul.hidden = empty;
      if (ul.previousElementSibling) ul.previousElementSibling.hidden = empty;
    });
    if (patents) patents.hidden = year !== 'patents';
    Object.keys(tabs).forEach(function (y) {
      var n = y === 'patents' ? patents.querySelectorAll('.patent-card').length : items.filter(function (li) {
        return (y === 'all' || li.dataset.year === y) && !li.classList.contains('filtered-out');
      }).length;
      tabs[y].querySelector('.year-count').textContent = n;
      tabs[y].disabled = n === 0;
      tabs[y].classList.toggle('active', y === year);
      tabs[y].setAttribute('aria-pressed', String(y === year));
    });
  }

  // Choosing a topic shows its papers from all years; "All" returns to the newest.
  document.querySelectorAll('.filter-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      show(btn.dataset.filter === 'all' ? years[0] : 'all');
      history.replaceState(null, '', location.pathname + location.search);
    });
  });

  var hash = location.hash.slice(1);
  show(tabs[hash] ? hash : years[0]);
});
