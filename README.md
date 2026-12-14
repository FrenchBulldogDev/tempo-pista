<p align="center">
  <a href="https://tempo-pista.jl2525034.workers.dev/"><img src="docs/tempo.png" width="100%" alt="Tempo · Track timing with two phones"></a>
</p>

<p align="center">
  <strong>English</strong> · <a href="README.es.md">Español</a>
</p>

<h1 align="center">Time a race with two phones</h1>

<p align="center">
  One phone gives the start signal. The other detects crossings, takes photos and shares finish times.<br>
  Open Tempo in your browser. No app installation or account required.
</p>

<p align="center">
  <a href="https://tempo-pista.jl2525034.workers.dev/"><strong>Open Tempo ↗</strong></a> &nbsp; · &nbsp;
  <a href="#at-the-track">How to use it</a> &nbsp; · &nbsp;
  <a href="#deploy-your-own-copy">Deploy your own copy</a> &nbsp; · &nbsp;
  <a href="LICENSE">MIT</a>
</p>

<p align="center">
  <a href="https://deploy.workers.cloudflare.com/?url=https://github.com/FrenchBulldogDev/tempo-pista"><img src="https://deploy.workers.cloudflare.com/button" alt="Deploy to Cloudflare" height="38"></a>
</p>

## At the track

<a href="https://tempo-pista.jl2525034.workers.dev/"><img align="right" width="116" src="docs/open.png" alt="Scan to open Tempo on both phones"></a>

**Scan this QR code on both phones** or open [Tempo](https://tempo-pista.jl2525034.workers.dev/) on each one. Both phones need internet access. They can use different networks. Keep the screens unlocked and the app visible.

Use the globe icon to switch between English, Spanish, Italian, French, Japanese, Simplified Chinese and Korean. Each phone remembers its own language.

<br clear="right">

| 1 · Start | 2 · Finish | 3 · Results |
| :---: | :---: | :---: |
| ![Pairing code and sound test](docs/start-en.png) | ![Adjustable line over a simulated track](docs/finish-en.png) | ![Four sample finish times](docs/times-en.png) |

<sub>Tempo screenshots with a simulated track and sample times. The pairing code shown here has expired.</sub>

1. At **Start**, tap **Create session** and **Test sound**. Turn up the volume and share the six-character code with the person at the finish.
2. At **Finish**, tap **Enter code**, type the code and enable the camera. Mount the phone beside the track, in line with the finish and at chest height.
3. **Adjust the green line.** Drag its center to move it. Drag the ends to change its angle or length. Cover the runners’ torsos and keep spectators out of the detection area. Keep the line clear for a second, then try a crossing. Once you see *Test crossing detected*, tap **Confirm line**.
4. On the start phone, tap **Start race**. You’ll hear “Ready”, “Set” and, after a random delay of one to five seconds, a beep. Timing starts at the beep.
5. **After the last crossing**, check that both phones show all the times, then tap **End race** on the start phone. Open **History** on either phone to review results. Use the finish phone to view and download photos.

Start another race without pairing again. For manual timing, choose **Use manual timing only** on the finish phone.

## Deploy your own copy

To use Tempo right away, open [the live app](https://tempo-pista.jl2525034.workers.dev/). Follow these steps if you want your own website for a club or training group.

### Option 1 · In a browser

You’ll need a [GitHub account](https://github.com/signup) and a [Cloudflare account](https://dash.cloudflare.com/sign-up).

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/FrenchBulldogDev/tempo-pista)

1. Click **Deploy to Cloudflare**. Sign in and choose the Cloudflare account that will host the app.
2. Connect your GitHub account when prompted and choose where to save your copy of the project.
3. Pick an available name such as `tempo-my-club`. If asked to create a `workers.dev` subdomain, follow Cloudflare’s prompts.
4. Keep the project settings and confirm deployment. Cloudflare uses [wrangler.jsonc](wrangler.jsonc) to set up the server and the room that connects the two phones. Tempo needs no application secrets.
5. Open the Worker’s HTTPS address. It will look like `https://tempo-my-club.your-account.workers.dev`. **Use that same address on both phones.**

[Cloudflare’s deployment button guide](https://developers.cloudflare.com/workers/platform/deploy-buttons/)

### Option 2 · From your computer

Install [Node.js 24 with npm](https://nodejs.org/) and [Git](https://git-scm.com/downloads). Open a terminal in the folder where you want to download the project. Run each line separately.

```sh
git clone https://github.com/FrenchBulldogDev/tempo-pista.git
cd tempo-pista
npm ci
npx wrangler login
```

Approve the request in your browser and return to the terminal. In [wrangler.jsonc](wrangler.jsonc), change the first `name` field if you prefer a different name or already have a Worker named `tempo-pista`. Leave the rest as it is. Run the deployment command.

```sh
npm run deploy
```

The terminal will print your HTTPS address. To publish updates from the same folder, run `npm run deploy` again.

> **Check the connection.** Open your address on both phones. Create a session on one and enter its code on the other. Choose manual timing to test without a camera. Once **Start race** is enabled, start a race and record a finish. Both phones should show the same time.

## Troubleshooting

| Problem | What to try |
| --- | --- |
| Camera won’t open | Use the HTTPS link, grant camera access in the browser and close other apps using the camera. |
| Start button stays gray | Confirm the finish line or choose manual timing. Wait for the clocks to sync. |
| Missed crossings or extra times | Begin with **Medium**. Use **High** for distant runners or **Low** if shadows trigger false finishes. |
| The site loads but pairing fails | Check that both phones use the same URL and that the entire project was deployed. Hosting only `public/` on a static site like GitHub Pages leaves out the pairing server. |
| Connection interrupted | Keep both screens open. Wait until pending times reach the start phone before ending the race. |

## Accuracy and privacy

- Tempo is for **training**. The display shows hundredths of a second. Audio latency, camera frame rate and network conditions affect accuracy. Avoid Bluetooth speakers to reduce delay.
- The camera detects motion along the selected line. Runners who overlap or cross less than 240 ms apart may register as a single finish.
- The finish phone processes the video. **Photos stay in that browser.** Both phones store times. Download photos before clearing site data.
- A code connects two phones for up to four hours, with up to 500 finishes per race. The server temporarily stores reconnection keys and the most recent race. Leaving the session from Start or letting the session expire clears that state.

<details>
<summary><strong>Development and tests</strong></summary>

After `npm ci`, run `npm run dev`. Open [localhost:8787](http://localhost:8787/) in two tabs. Use the HTTPS site to test with two phones.

- `npm test` checks synchronization, crossing detection, line geometry and translations.
- `npm run test:e2e` runs browser tests with Playwright and a simulated camera. The tests use Edge on Windows. On other platforms install Chromium with `npx playwright install chromium`. Set `TEMPO_URL` to test your own deployment.
- [public/](public/) contains the interface. [server/worker.js](server/worker.js) coordinates WebSockets through one Durable Object per pairing code. The finish phone estimates the clock offset and subtracts the time of the start beep from each corrected crossing time.

</details>

## Credits

**Original author · Joaquín ([@FrenchBulldogDev](https://github.com/FrenchBulldogDev))**

Tempo’s code is released under the [MIT License](LICENSE). Keep the copyright and license notices when sharing it.

Geist has its [own font license](public/geist-license.txt). The “Ready” and “Set” cues were generated with Windows speech synthesis. The [illustration](ILUSTRACIONES.md) was created with ImageGen.

[Report a problem](https://github.com/FrenchBulldogDev/tempo-pista/issues/new) · [Open Tempo](https://tempo-pista.jl2525034.workers.dev/)
