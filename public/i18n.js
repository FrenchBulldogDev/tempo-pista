import {messages} from "./messages.js";

const locales = {en:"en-US",es:"es-AR",it:"it-IT",fr:"fr-FR",ja:"ja-JP",zh:"zh-Hans",ko:"ko-KR"};
export let language = "en";
export const locale = () => locales[language];
export const tr = key => messages[language][key] ?? messages.en[key];

export function setLanguage(value) {
  language = Object.hasOwn(locales,value) ? value : "en";
  try { localStorage.setItem("tempo.language",language); } catch {}
  document.documentElement.lang = locale();
  document.title = tr("title");
  document.querySelector("#language").value = language;
  document.querySelector("#languageCode").textContent = language.toUpperCase();
  for (const node of document.querySelectorAll("[data-i18n]"))
    node.textContent = tr(node.dataset.i18n);
  for (const node of document.querySelectorAll("[data-label]"))
    node.setAttribute("aria-label",tr(node.dataset.label));
  document.querySelector("#code").title = tr("copy");
}

export function initLanguage(onChange) {
  let initial;
  try {initial = localStorage.getItem("tempo.language");} catch {}
  setLanguage(initial);
  document.querySelector("#language").addEventListener("change",event => {
    setLanguage(event.target.value);
    onChange();
  });
}
