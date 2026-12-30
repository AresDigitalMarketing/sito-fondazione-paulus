// Configurazione del generatore del sito (Eleventy).
// I contenuti si modificano dal pannello /admin: questo file non va toccato.

const fmtData = new Intl.DateTimeFormat("it-IT", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Europe/Rome",
});

function perData(a, b) {
  return b.date - a.date;
}

import markdownIt from "markdown-it";
const md = markdownIt({ html: true, typographer: false });

export default function (eleventyConfig) {
  // Un semplice «a capo» scritto nel pannello diventa un a capo anche sul sito
  eleventyConfig.amendLibrary("md", (lib) => lib.set({ breaks: true }));
  // Negli articoli la sezione «Fonti» (titoletto + elenco) viene riconosciuta da sola
  // e mostrata chiusa (si apre al clic), con uno stile diverso dal corpo del testo.
  eleventyConfig.addTransform("fonti", function (content) {
    if (!(this.page.outputPath || "").endsWith(".html")) return content;
    return content.replace(
      /<h([23])([^>]*)>\s*Fonti\s*<\/h\1>\s*(<ul>[\s\S]*?<\/ul>)/g,
      '<details class="fonti"><summary>Fonti</summary>$3</details>'
    );
  });
  eleventyConfig.addFilter("markdownInline", (t) => md.renderInline(String(t || "")));
  // File copiati così come sono
  eleventyConfig.addPassthroughCopy({ "src/assets": "assets" });
  eleventyConfig.addPassthroughCopy({ "src/uploads": "uploads" });
  // I file del vecchio sito restano agli stessi indirizzi: i link già in giro continuano a funzionare
  eleventyConfig.addPassthroughCopy({ "src/wp-content": "wp-content" });
  eleventyConfig.addPassthroughCopy({ "src/admin": "admin" });
  eleventyConfig.addPassthroughCopy({ "src/_headers": "_headers" });
  eleventyConfig.addPassthroughCopy({
    "node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2": "assets/fonts/inter.woff2",
    "node_modules/@fontsource-variable/source-serif-4/files/source-serif-4-latin-wght-normal.woff2": "assets/fonts/serif.woff2",
    "node_modules/@fontsource-variable/source-serif-4/files/source-serif-4-latin-wght-italic.woff2": "assets/fonts/serif-italic.woff2",
  });
  eleventyConfig.ignores.add("src/admin/**");

  // Raccolte di contenuti
  const raccolta = (cartella) => (api) =>
    api.getFilteredByGlob(`src/${cartella}/*.md`).sort(perData);
  eleventyConfig.addCollection("notizie", raccolta("notizie"));
  eleventyConfig.addCollection("documenti", raccolta("documenti"));
  eleventyConfig.addCollection("album", raccolta("album"));

  eleventyConfig.addGlobalData("anno", () => new Date().getFullYear());
  // Numero di versione: obbliga il browser a scaricare stile e script aggiornati dopo ogni modifica
  const versione = Date.now().toString(36);
  eleventyConfig.addGlobalData("versione", () => versione);

  // Filtri usati nei modelli
  eleventyConfig.addFilter("dataIt", (d) => (d ? fmtData.format(new Date(d)) : ""));
  eleventyConfig.addFilter("dataIso", (d) => (d ? new Date(d).toISOString().slice(0, 10) : ""));
  eleventyConfig.addFilter("primi", (arr, n) => (arr || []).slice(0, n));
  eleventyConfig.addFilter("perCategoria", (arr, cat) =>
    (arr || []).filter((x) => x.data.categoria === cat)
  );
  eleventyConfig.addFilter("numero", (n) => Number(n).toLocaleString("it-IT"));
  eleventyConfig.addFilter("youtubeId", (url) => {
    if (!url) return "";
    const m = String(url).match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/);
    return m ? m[1] : "";
  });
  eleventyConfig.addFilter("isPdf", (f) => /\.pdf($|\?)/i.test(f || ""));
  // Indirizzo pubblico di un documento: quello scelto nel pannello («Nome del file sul sito»), se c'è
  const docUrl = (d) => {
    const f = (d && d.data && d.data.file) || "";
    const ind = d && d.data && typeof d.data.nome_file === "string" && d.data.nome_file;
    if (!ind) return f;
    const ext = (f.match(/\.([a-z0-9]+)(?:$|\?)/i) || [, "pdf"])[1].toLowerCase();
    return `/documenti/${String(ind).trim()}.${ext}`;
  };
  eleventyConfig.addFilter("docUrl", docUrl);
  // Dato l'indirizzo di un file, restituisce quello personalizzato del documento corrispondente
  eleventyConfig.addFilter("linkFile", (file, docs) => {
    const d = (docs || []).find((x) => x.data.file === file);
    return d ? docUrl(d) : file;
  });
  eleventyConfig.addFilter("estensione", (f) => {
    const m = String(f || "").match(/\.([a-z0-9]+)($|\?)/i);
    return m ? m[1].toUpperCase() : "FILE";
  });

  return {
    dir: { input: "src", output: "_site", includes: "_includes", data: "_data" },
    markdownTemplateEngine: "njk",
    htmlTemplateEngine: "njk",
  };
}
