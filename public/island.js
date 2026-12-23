// Draws Sri Lanka in type: each district is filled with its own name, and the
// weight of the letters is the census value of the division underneath.
(() => {
  const { cols, grid, ds, districts, country } = window.ISLAND;
  const layers = [
    { key: "people", row: "People per km²", fmt: v => v.toLocaleString("en") },
    { key: "firewood", row: "Firewood", fmt: v => v.toFixed(1) + "%" },
    { key: "water", row: "Piped water", fmt: v => v.toFixed(1) + "%" },
    { key: "older", row: "Aged 60 or over", fmt: v => v.toFixed(1) + "%" },
  ];
  const $ = id => document.getElementById(id);
  const map = $("map"), select = $("district"), table = $("numbers");
  const valueOf = (d, l) => d[l + 1] ?? districts[d[0]].v[l]; // a division with no value shows its district's
  const spans = [];

  grid.forEach((line, r) => {
    let c = 0;
    while (c < cols) {
      const unit = line[c], start = c;
      while (c < cols && line[c] === unit) c++;
      if (unit < 0) { map.append(" ".repeat(c - start)); continue; }
      const d = ds[unit][0];
      let first = start; // the name starts again at the left edge of the district on each line
      while (first > 0 && line[first - 1] >= 0 && ds[line[first - 1]][0] === d) first--;
      const name = districts[d].name.toUpperCase().replace(/ /g, "");
      const s = document.createElement("span");
      for (let i = start; i < c; i++) s.textContent += name[(i - first) % name.length];
      s.dataset.d = d;
      spans.push({ el: s, unit, d });
      map.append(s);
    }
    if (r < grid.length - 1) map.append("\n");
  });

  let layer = 0, district = 0;

  function drawLayer() {
    const vals = ds.map(d => valueOf(d, layer)), sorted = [...vals].sort((a, b) => a - b);
    const group = v => Math.min(7, Math.floor(sorted.findIndex(x => x >= v) / sorted.length * 8));
    for (const s of spans) {
      const g = group(vals[s.unit]);
      s.el.style.fontWeight = 100 + g * 100;
      s.el.style.color = `color-mix(in srgb, var(--text-color) ${55 + Math.round(g * 45 / 7)}%, var(--background-color))`;
    }
    $("low").textContent = layers[layer].fmt(sorted[0]);
    $("high").textContent = layers[layer].fmt(sorted.at(-1));
    drawDistrict();
  }

  function drawDistrict() {
    const d = districts[district];
    for (const s of spans) s.el.classList.toggle("on", s.d === district);
    select.value = district;
    table.tBodies[0].replaceChildren(...layers.map((l, i) => {
      const tr = document.createElement("tr");
      if (i === layer) tr.className = "now";
      const th = document.createElement("th");
      th.scope = "row"; th.textContent = l.row; tr.append(th);
      for (const v of [d.v[i], country.v[i]]) tr.insertCell().textContent = l.fmt(v);
      return tr;
    }));
    $("people").textContent = `${d.pop.toLocaleString("en")} people live in ${d.name} district.`;
    const a = $("place");
    a.href = `https://srilankafacts-site.srilankafacts.workers.dev/place/${d.id}`;
    a.textContent = `Everything on ${d.name}`;
  }

  districts.map((d, i) => [d.name, i]).sort((a, b) => a[0].localeCompare(b[0]))
    .forEach(([name, i]) => select.add(new Option(name, i)));
  select.addEventListener("change", () => { district = +select.value; drawDistrict(); });
  const pick = e => {
    const d = e.target.dataset?.d;
    if (d !== undefined && +d !== district) { district = +d; drawDistrict(); }
  };
  map.addEventListener("pointerover", pick);
  map.addEventListener("click", pick);
  document.querySelectorAll("input[name=layer]").forEach((r, i) => {
    if (r.checked) layer = i;
    r.addEventListener("change", () => { layer = i; drawLayer(); });
  });
  drawLayer();
})();
