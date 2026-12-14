import {test,expect} from "@playwright/test";

import {messages} from "../public/messages.js";
const viewport = {width:390,height:844};

async function openSpanish(device) {
  await device.goto("/");
  await device.locator("#language").selectOption("es");
}

test("inglés por defecto y los siete idiomas en un celular",async ({page},info) => {
  await page.setViewportSize({width:320,height:760});
  await page.goto("/");
  await expect(page.locator("h1")).toHaveText("New session");
  await expect(page.locator("#language")).toHaveValue("en");
  for(const [lang,m] of Object.entries(messages)) {
    await page.locator("#language").selectOption(lang);
    await expect(page.locator("h1")).toHaveText(m.heading);
    await expect(page.locator("#language")).toHaveAccessibleName(m.language);
    await expect(page.locator("html")).toHaveAttribute("lang",new RegExp("^"+lang));
    expect(await page.evaluate(() => document.body.scrollWidth <= innerWidth)).toBe(true);
    await page.getByRole("button",{name:m.help,exact:true}).click();
    await expect(page.locator("#dialogBody")).toContainText(m.meaning);
    await page.locator("dialog [data-action=close]").first().click();
    await page.getByRole("button",{name:m.join,exact:true}).click();
    await expect(page.getByRole("textbox")).toHaveAccessibleName(m.code);
    await expect(page.locator("form button")).toHaveText(m.connect);
    await page.locator("dialog [data-action=close]").first().click();
    if (["en","ja","fr"].includes(lang)) await page.screenshot({path:info.outputPath(lang+".png"),fullPage:true});
  }
  await page.reload();
  await expect(page.locator("h1")).toHaveText(messages.ko.heading);
});

test("dos celulares, detección, foto y nueva carrera",async ({browser,page},info) => {
  const finish = await browser.newPage({viewport});
  const errors = [];
  for (const p of [page,finish]) {
    p.on("pageerror",e => { errors.push(e.message); console.log(e.message); });
    p.on("console",m => {if (m.type()==="error") console.log(m.text());});
  }
  // Un lienzo en movimiento reemplaza la cámara física en esta prueba.
  await finish.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      const canvas = document.createElement("canvas");
      canvas.width = 640; canvas.height = 360;
      const ctx = canvas.getContext("2d");
      window.cross = false;
      setInterval(() => {
        ctx.fillStyle = "#222";
        ctx.fillRect(0,0,640,360);
        if (window.cross) {
          ctx.fillStyle = "white";
          ctx.fillRect(window.cross === "left" ? 120 : 280,75,80,210);
        }
      },30);
      return canvas.captureStream(30);
    };
  });
  await page.setViewportSize({width:1440,height:920});
  await Promise.all([openSpanish(page),openSpanish(finish)]);
  for (const [p,name] of [[page,"desktop"],[finish,"mobile"]]) {
    await p.evaluate(() => document.fonts.ready);
    await p.screenshot({path:info.outputPath(name+".png"),fullPage:true});
    expect(await p.evaluate(() => document.body.scrollWidth <= innerWidth)).toBe(true);
  }
  await page.getByText("Crear sesión").click();
  await expect(page.locator("#status")).toContainText("Esperando al celular");
  const code = await page.locator("#code span").innerText();
  await finish.getByRole("button",{name:"Ingresar código"}).click();
  await finish.getByRole("textbox").fill(code);
  await finish.getByRole("button",{name:"Conectar"}).click();
  await finish.getByText("Activar cámara").click();
  const confirm = finish.getByRole("button",{name:"Confirmar línea"});
  await expect(confirm).toBeVisible();
  await finish.locator("#language").selectOption("fr");
  for(const level of ["high","low","medium"]) {
    await finish.locator("#sensitivity").selectOption(level);
    await expect(finish.locator("#sensitivityHint")).toHaveText(messages.fr["hint"+level]);
  }
  await expect(page.locator("#language")).toHaveValue("es");
  await finish.locator("#language").selectOption("es");
  await expect(page.locator("#action")).toBeDisabled();
  const guide = finish.locator("#guide");
  const box = await guide.boundingBox();
  const drag = async (x,y,u,v) => {
    await finish.mouse.move(box.x+x*box.width,box.y+y*box.height);
    await finish.mouse.down();
    await finish.mouse.move(box.x+u*box.width,box.y+v*box.height,{steps:8});
    await finish.mouse.up();
  };
  await drag(.5,.5,.25,.5);
  await drag(.25,.12,.21,.22);
  await finish.screenshot({path:info.outputPath("line.png"),fullPage:true});
  await finish.waitForTimeout(850);
  await finish.evaluate(() => window.cross = true);
  await finish.waitForTimeout(450);
  await expect(finish.locator("#detection")).not.toContainText("detectado");
  await finish.evaluate(() => window.cross = "left");
  await expect(finish.locator("#detection")).toContainText("Cruce de prueba detectado");
  await finish.evaluate(() => window.cross = false);
  await confirm.click();
  await expect(page.locator("#action")).toBeEnabled();
  await finish.getByText("Ajustar línea de meta").click();
  await expect(page.locator("#action")).toBeDisabled();
  await finish.getByText("Centrar",{exact:true}).click();
  await confirm.click();
  await expect(page.locator("#action")).toBeEnabled();
  await page.screenshot({path:info.outputPath("linked.png")});
  await page.locator("#action").click();
  await expect(finish.locator("#phase")).toHaveText("En carrera",{timeout:12000});
  await expect(finish.locator("#editLine")).toBeHidden();
  await finish.evaluate(() => window.cross = true);
  await expect(finish.locator(".mark img")).toHaveCount(1);
  await finish.locator("#language").selectOption("zh");
  await expect(finish.locator("#phase")).toHaveText(messages.zh.racing);
  await expect(finish.locator(".mark")).toContainText(messages.zh.automatic);
  await expect(finish.locator(".mark img")).toHaveCount(1);
  await finish.locator("#language").selectOption("es");
  await finish.evaluate(() => window.cross = false);
  await expect(page.locator(".mark")).toHaveCount(1);
  await finish.waitForTimeout(500);
  await finish.evaluate(() => window.cross = true);
  await expect(page.locator(".mark")).toHaveCount(2);
  await finish.locator("#action").click();
  await expect(page.locator(".mark")).toHaveCount(3);
  await expect(finish.locator(".mark img")).toHaveCount(3);
  await finish.screenshot({path:info.outputPath("camera.png"),fullPage:true});
  expect(await finish.locator(".mark strong").allTextContents()).toEqual(await page.locator(".mark strong").allTextContents());
  await page.locator("#action").click();
  await expect(finish.locator("#phase")).toHaveText("Carrera finalizada");
  await finish.reload();
  await finish.getByRole("button",{name:"Historial"}).click();
  await finish.locator(".record").first().click();
  await expect(finish.locator("#past img")).toHaveCount(3);
  await finish.locator("#past img").first().click();
  await expect(finish.locator("a[download]")).toBeVisible();
  await finish.getByLabel("Cerrar",{exact:true}).click();
  await finish.getByText("Usar solo registro manual").click();
  await expect(page.locator("#action")).toBeEnabled();
  await page.locator("#action").click();
  await expect(page.locator("#action")).toHaveText("Cancelar salida");
  await page.locator("#action").click();
  await expect(finish.locator("#phase")).toHaveText("Salida cancelada");
  await finish.getByRole("button",{name:"Historial"}).click();
  await expect(finish.locator(".record")).toHaveCount(1);
  expect(errors).toEqual([]);
  await page.getByRole("button",{name:"Salir",exact:true}).click();
  await page.getByRole("button",{name:"Salir de la sesión"}).click();
  await finish.close();
});

test("compensa relojes diferentes y recupera una marca tras un corte",async ({page,browser}) => {
  const finish = await browser.newPage({viewport});
  await finish.addInitScript(() => {
    Object.defineProperty(performance,"timeOrigin",{value:performance.timeOrigin+73150});
    const Original = window.WebSocket;
    window.WebSocket = class extends Original {
      constructor(...args) {
        super(...args);
        if (new URL(this.url).pathname.startsWith("/api/")) window.testSocket = this;
      }
    };
  });
  await openSpanish(page);
  await page.getByText("Crear sesión").click();
  await expect(page.locator("#status")).toContainText("Esperando al celular");
  const code = await page.locator("#code span").innerText();
  await openSpanish(finish);
  await finish.getByRole("button",{name:"Ingresar código"}).click();
  await finish.getByRole("textbox").fill(code);
  await finish.getByRole("button",{name:"Conectar"}).click();
  await finish.getByText("Usar solo registro manual").click();
  await expect(page.locator("#action")).toBeEnabled();
  await page.locator("#action").click();
  await expect(finish.locator("#phase")).toHaveText("En carrera",{timeout:12000});
  await finish.evaluate(() => window.testSocket.close());
  await expect(finish.locator("#status")).toContainText("Reconectando");
  await finish.locator("#action").click();
  await expect(page.locator(".mark")).toHaveCount(1);
  await expect(page.locator(".mark strong")).toHaveText(/^00:0[0-5],\d\d$/);
  await expect(finish.locator(".mark")).toHaveCount(1);
  await page.getByText("Salir",{exact:true}).click();
  await page.getByText("Salir de la sesión",{exact:true}).click();
  await expect(finish.locator("#home")).toBeVisible();
  await finish.close();
});

test("un código vencido se rechaza y un tercero no puede ocupar una meta enlazada",async ({page,browser}) => {
  await openSpanish(page);
  await page.getByText("Crear sesión").click();
  await expect(page.locator("#status")).toContainText("Esperando al celular");
  const code = await page.locator("#code span").innerText();
  const finish = await browser.newPage({viewport});
  const other = await browser.newPage({viewport});
  for (const device of [finish,other]) {
    await openSpanish(device);
    await device.getByRole("button",{name:"Ingresar código"}).click();
    await device.getByRole("textbox").fill(code);
    await device.getByRole("button",{name:"Conectar"}).click();
    if (device === finish) await expect(page.locator("#status")).toContainText("Meta conectada");
  }
  await expect(other.locator("#toast")).toContainText("en uso");
  await page.getByRole("button",{name:"Salir",exact:true}).click();
  await page.getByRole("button",{name:"Salir de la sesión"}).click();
  await expect(finish.locator("#home")).toBeVisible();
  await finish.getByRole("button",{name:"Ingresar código"}).click();
  await finish.getByRole("textbox").fill(code);
  await finish.getByRole("button",{name:"Conectar"}).click();
  await expect(finish.locator(".error")).toContainText("vencido");
  await finish.close();
  await other.close();
});
