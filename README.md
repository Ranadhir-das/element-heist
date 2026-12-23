# Element Heist • Periodic Vice
Kolkata Edition | Operation: Valence Shadow | 0.4 build

## Play

Android users can install the separately supplied test APK on Android 8 or newer with a recent Android System WebView, WebGL 2 and hardware acceleration. The build is signed for testing. It has not been installed on a physical handset. It is not a store release. Keep system security checks enabled. A future APK signed with a different key will require a separate installation.

For standalone browser play, download ElementHeist.html and open it in a current WebGL 2 browser. An attachment preview may block scripts. On phones use landscape. A static HTTPS server can also serve that one file. It contains the browser dependencies. The first 3D scene takes time to initialise. Single-player play does not require a connection. File URL storage varies by browser. Keep the same browser profile, address and device to resume.

## First case

1. Start mission and track Carbon. The nearby gate checks the number of protons. Carbon is 6.
2. Select F1. Collect CO₂. The scan pauses the fictional equipment timer. Seal the sample in your reusable box.
3. Exit. On the Map, Hydrogen is already targeted. Select Fast travel or follow the bearing arrow. Enter 1 at Hydrogen and take F1.
4. Collect H₂O. Choose Solve and predict the product. The clock runs in the quiz. The second record can be analysed unboxed. If you need reading time, the scan automatically pauses.
5. First clear awards 200 points. Accept Mira’s classified call to reveal eight recovery cases. You can return to standard cases whenever you want.
6. At a marked F1 site use Recover, seal the record, exit and follow the receiving tower target. Choose Restore on the indicated destination floor. Each new recovery awards 150 points. If a matching label is already sealed, return it from the bag before accepting a recovery.
7. Bag & Lab sells four additional boxes at 200 points each. A nearby contact can earn you 20 points for a correct symbol. You can spend 15 at stalls to restore health and run faster. Active countdowns offer five seconds for 25 points.
8. Use Choose class or Cases for any grade from 7 through 12. The introductory language selector changes the mission dispatches and onboarding text. The remaining interface and chemistry explanations are in English.

## Controls

WASD or arrows to move. Drag to look. Space jumps or brakes. E triggers the first nearby action. M opens the outdoor map. B opens the bag. Esc closes a panel. On touch, drag from the left side to move and drag on the right to look. Release to stop. Use the three-dot menu for class cases, school mode, camera, music, phase, drone and multiplayer. In a vehicle, use left/right to steer and forward/reverse to move. Tap the circular radar to open the street map. Fast travel is disabled when driving or carrying a loose record.

## Squads & Multiplayer

Install `ElementHeist.apk` on both Android devices or open the game in your browser and sign in with an **Agent Account**. Connect both Android devices to the same private Wi-Fi or hotspot for offline LAN pairing, or sign into a shared server to see online agents, send one-tap Squad Invites, and join encrypted E2EE squads automatically.

Host online uses PeerJS Cloud signalling. Send the EH invitation to your trusted partner. Direct connections depend on network availability. The public broker was unreachable in the test environment. If it fails, try Wi-Fi or the optional relay. No public game server is included. Voice and game streaming are opt-in.

## Advanced relay and team play

1. For a quick test, serve the built file from localhost and join matching rooms in two same-origin tabs with the server field empty. Local mode uses BroadcastChannel and attempts direct WebRTC media. Camera or microphone hardware is never required for solo play.
2. For relay mode on separate phones use the same **wss** relay address. This download does not include a hosted endpoint. A four-digit code alone cannot link two phones. The relay supports two clients per private room.
3. In the three-dot menu select Multi. Choose the same four-digit room and private six-digit PIN. Use a new game PIN, never a banking or device PIN. Positions, score, floor and last sealed label are shared. Use quick messages and Rendezvous GPS to meet.
4. One player collects and seals CO₂ at Carbon F1. The other seals H₂O at Hydrogen F1. Meet outside the same gate within 5 metres. Both can solve Team lab and receive 100 points each on the first correct attempt per pair. Local inventory stays with its owner. Exit recovery mode for this activity.
5. Both players choose Talk only if they wish to share their microphones. Enable playback if autoplay is blocked. Stream game sends a low-resolution game-canvas view. The other player chooses Watch stream. It excludes app menus, phone screen and camera. It does not broadcast to public services.
6. Leave room to stop sharing. The game has no accounts or persistent online profiles. Use trusted partners and a trusted relay. In secure contexts (`https://` / `localhost`), relay voice, frame, and preset chat payloads are end-to-end encrypted with ephemeral ECDH + AES-GCM so the relay only forwards ciphertext. Online PeerJS invitations include a separate authentication secret that is never sent to the signaling broker. Incoming partner voice starts muted until you tap **Hear partner** (or enable your own mic). Local direct media may disclose network addresses during connection setup. Use supervised, consented testing before any student use.

## Deploy to Render (Online Login, Cloud Saves & 2-Player Co-op)

This repository includes `render.yaml`, `"start": "node server.mjs"`, `/api/health`, and a pre-built `ElementHeist.html` ready for immediate deployment on [Render](https://render.com):

1. In Render, click **New + → Web Service** (or **Blueprint**) and connect `https://github.com/Ranadhir-das/element-heist`.
2. Render automatically uses:
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Health Check Path:** `/api/health`
   - **Env Var:** `TRUST_PROXY=1`
3. Once deployed (e.g. `https://element-heist.onrender.com`), share your Render URL or a short Squad Invite link (`https://element-heist.onrender.com/?sq=SQ-XXXX`) with your friend — both players can register/sign in, sync onto the same mission, chat live (E2EE), and talk over voice!
4. **Account persistence on Render Free Tier:** Free Render services have an ephemeral filesystem that resets `.data/` on sleep or redeploy. The client includes automatic **self-healing device recovery** (salted verifier backup — no plaintext passwords stored) so your ID & password continue working on your device even after Render sleeps or redeploys. For permanent cross-device account persistence across sleeps, optionally add a free-tier [Upstash Redis](https://upstash.com) database and set `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` in Render → **Environment**.

## Build and relay

Use Node 22.12+ or 24. Run `npm ci` and `npm run dev` for development. `npm run build` produces the Vite web build. `python3 pack.py` produces the single HTML file. Source uses Vite, React, Three.js and Rapier static collision queries. It is transpiled with Vite. Strict TypeScript checking is not part of this prototype.

Run `npm run relay` from the project directory. Open `http://localhost:8787` on the same machine to try it. Enter `ws://localhost:8787` for a loopback relay. For two phones, serve the relay behind a trusted TLS certificate, reverse-proxying HTTPS and WebSocket upgrades on one domain to port 8787, and set `TRUST_PROXY=1 ALLOWED_ORIGINS=https://your-domain.example`. A sample Caddy configuration is included. Bind the relay to loopback behind the proxy. Forward only port 443 and any traffic needed for your certificate setup. WSS must have a valid public certificate on the device. Do not expose this prototype as a public student service. Add account controls, server-side access policies, operational monitoring, and abuse controls before scaling.

For Android, `android/build.sh` uses Android build-tools 35, platform 35, `javac` (or `ECJ`), Java 21+ and zip to produce `ElementHeist.apk` (override with `OUT=...`). Set `KS` and `KSPASS` as indicated in the script. Keep your own signing key private. The test signing key is not included.

## Scope

The compact island and street signs are fictionalised. The city uses 118 records from the periodic-table package. Floor counts are an educational convention. Extra floors without an authored compound use atomic count puzzles. The 15 cases include reaction predictions, ion models and observations over time. The class labels are suggested difficulty levels. They are not a fully audited NCERT programme. All chemical collection and alarms represent virtual records. No sample should be tasted, smelled or handled based on the game.

Third-party licensing information is in `Notices.txt` and the standalone page.
