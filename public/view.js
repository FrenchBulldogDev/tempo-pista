import {tr,locale} from "./i18n.js";
import {duration,wallTime} from "./clock.js";
import * as db from "./storage.js";
export const $ = selector => document.querySelector(selector);
export const icon = name => '<svg aria-hidden="true"><use href="#'+name+'"/></svg>';
const dialog = $("dialog"), body = $("#dialogBody");

let toastId;
export function toast(message) {
  clearTimeout(toastId);
  $("#toast").textContent = message;
  $("#toast").hidden = false;
  toastId = setTimeout(() => $("#toast").hidden = true,3500);
}

export function modal(title, html) {
  $("#dialogTitle").textContent = title;
  body.innerHTML = html;
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}

export function help() {
  const sections = [
    ["step1"],
    ["step2","align","calibrate","meaning","hintmedium"],
    ["step3"],
    ["step4","limits"]
  ];
  const html = sections.map((keys,i) =>
    `<h3>${i+1}. ${tr("help"+(i+1))}</h3>`+
    keys.map(key => `<p>${tr(key)}</p>`).join("")
  ).join("");
  modal(tr("how"),html+`<button class="primary" data-action="close">${tr("ok")}</button>`);
}

const urls = new Map();
export function release(container) {
  for (const [node,url] of urls) {
    if (!node.isConnected || container.contains(node)) {
      URL.revokeObjectURL(url);
      urls.delete(node);
    }
  }
}

dialog.addEventListener("close", () => release(body));
export function results(container, run) {
  release(container);
  container.innerHTML = `<h3>${tr("arrivals")} (${run.marks.length})</h3>`;
  if (!run.marks.length) {
    container.innerHTML += `<p>${tr(run.end?"empty":"waitingFirst")}</p>`;
  }
  run.marks.forEach((m,i) => {
    const item = document.createElement("div");
    item.className = "mark";
    item.innerHTML = `<span>${i+1}.</span><div>${m.manual?tr("manual"):tr("automatic")}<small>${wallTime(m.at)}</small></div><strong>${duration(m.at-run.at)}</strong>`;
    container.append(item);
    db.getPhoto(m.id).then(blob => {
      if (!blob || !item.isConnected) return;
      const btn = document.createElement("button");
      const url = URL.createObjectURL(blob);
      urls.set(item,url);
      btn.innerHTML = `<img src="${url}" alt="${tr("photo")} ${i+1}">`;
      btn.onclick = () => {
        const imageUrl = URL.createObjectURL(blob);
        modal(tr("arrival")+" "+(i+1),`<img class="download" src="${imageUrl}" alt="${tr("photo")}">
          <p>${wallTime(m.at)} · ${tr("time")} ${duration(m.at-run.at)}</p>
          <a class="primary row" download="tempo-${Math.floor(m.at)}.jpg" href="${imageUrl}">${tr("download")} ${icon("arrow")}</a>
          <button class="text" id="back">${tr("backTimes")}</button>`);
        urls.set($(".download"),imageUrl);
        $("#back").onclick = () => {
          release(body);
          if (container === $("#results")) dialog.close();
          else detail(run);
        };
      };
      item.children[0].after(btn);
    }).catch(() => {});
  });
}

function detail(run) {
  modal(tr("details"),`<p>${tr("start")} · ${wallTime(run.at)}</p><br><div id="past"></div>
    <button class="text" data-action="history">${tr("backHistory")}</button>
    <button class="text" id="remove">${tr("remove")}</button>`);
  results($("#past"),run);
  $("#remove").onclick = () => {
    modal(tr("removeTitle"),`<p>${tr("removeBody")}</p>
      <button class="primary" id="delete">${tr("delete")}</button>
      <button class="text" data-action="history">${tr("cancel")}</button>`);
    $("#delete").onclick = async () => {
      await db.remove(run);
      showHistory();
    };
  };
}

export async function showHistory(activeId) {
  release(body);
  modal(tr("history"),`<p>${tr("loading")}</p>`);
  try {
    const runs = (await db.history()).sort((a,b) => b.at-a.at);
    if ($("#dialogTitle").textContent !== tr("history")) return;
    body.innerHTML = runs.length ? "" : `<p>${tr("noRuns")}</p>`;
    for (const run of runs) {
      const btn = document.createElement("button");
      btn.className = "record";
      const date = new Date(run.at).toLocaleDateString(locale(),{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"});
      btn.innerHTML = `<div>${date}<small>${tr("arrivals")} (${run.marks.length})</small></div>
        <strong>${run.marks.length?duration(run.marks[0].at-run.at):"—"}</strong>${icon("arrow")}`;
      btn.onclick = () => {
        detail(run);
        $("#remove").hidden = run.id === activeId;
      };
      body.append(btn);
    }
  } catch {body.innerHTML=`<p>${tr("historyError")}</p>`;}
}
