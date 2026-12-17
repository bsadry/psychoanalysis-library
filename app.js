const root = document.documentElement;
const faFont = document.getElementById("fa-font");
const latinFont = document.getElementById("latin-font");
const size = document.getElementById("font-size");
const sizeValue = document.getElementById("font-size-value");

faFont.addEventListener("change", () => {
  root.style.setProperty("--fa-font", '"' + faFont.value + '", Tahoma, sans-serif');
});
latinFont.addEventListener("change", () => {
  root.style.setProperty("--latin-font", '"' + latinFont.value + '", serif');
});
size.addEventListener("input", () => {
  root.style.setProperty("--reader-size", size.value + "px");
  sizeValue.value = new Intl.NumberFormat("fa-IR").format(size.value);
});