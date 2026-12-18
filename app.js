const root = document.documentElement;
const faFont = document.getElementById("fa-font");
const latinFont = document.getElementById("latin-font");
const size = document.getElementById("font-size");
const sizeValue = document.getElementById("font-size-value");
const content = document.getElementById("article-content");
const workSelect = document.getElementById("work-select");

faFont.addEventListener("change", () => root.style.setProperty("--fa-font", '"' + faFont.value + '", Tahoma, sans-serif'));
latinFont.addEventListener("change", () => root.style.setProperty("--latin-font", '"' + latinFont.value + '", serif'));
size.addEventListener("input", () => {
  root.style.setProperty("--reader-size", size.value + "px");
  sizeValue.value = new Intl.NumberFormat("fa-IR").format(size.value);
});

function renderArticle(article) {
  document.getElementById("article-title").textContent = article.title_fa;
  document.getElementById("article-status").textContent = article.status;
  content.replaceChildren();
  article.paragraphs.forEach((p) => {
    const row = document.createElement("article");
    row.className = "text-row";
    row.id = p.id;
    const de = document.createElement("section");
    de.className = "language german";
    de.lang = "de";
    de.dir = "ltr";
    de.textContent = p.de;
    const fa = document.createElement("section");
    fa.className = "language persian";
    fa.lang = "fa";
    fa.dir = "rtl";
    fa.textContent = p.fa;
    const en = document.createElement("section");
    en.className = "language english";
    en.lang = "en";
    en.dir = "ltr";
    en.textContent = p.en_note;
    row.append(de, fa, en);
    content.append(row);
  });
}
fetch("data/report-paris-berlin.json")
  .then((response) => { if (!response.ok) throw new Error("article data unavailable"); return response.json(); })
  .then((article) => {
    renderArticle(article);
    const option = document.createElement("option");
    option.value = "report-paris-berlin";
    option.textContent = article.title_fa;
    workSelect.append(option);
    workSelect.value = option.value;
  })
  .catch(() => { document.getElementById("article-status").textContent = "بارگذاری متن با خطا روبه‌رو شد."; });
