/* ZEBIKE i18n — EN / 繁中 */
(function () {
  var KEY = "zebike_lang";
  var lang = localStorage.getItem(KEY) || "en";
  document.documentElement.setAttribute("data-lang", lang);

  function apply() {
    document.documentElement.setAttribute("data-lang", lang);
    var btns = document.querySelectorAll(".lang-btn");
    btns.forEach(function (b) {
      b.textContent = lang === "en" ? "繁體中文" : "English";
    });
  }

  window.ZEBIKE_LANG = function () {
    lang = lang === "en" ? "zh" : "en";
    localStorage.setItem(KEY, lang);
    apply();
    document.dispatchEvent(new Event("langchange"));
  };

  document.addEventListener("DOMContentLoaded", apply);
})();
