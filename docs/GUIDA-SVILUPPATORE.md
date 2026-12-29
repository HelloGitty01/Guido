# Guido · Guida per lo sviluppatore

Hopthop Studio · aggiornata al 5 dicembre 2026 (v170)

Questa guida serve a rimettere le mani sul codice di Guido senza doverlo rileggere tutto. Per il quadro d'insieme (componenti, flussi, scelte di fondo) c'è il documento [Guido-architettura.pdf](Guido-architettura.pdf).

---

## 1. In due righe

Guido è un gioco di guida **nel browser**, scritto in JavaScript puro con **Three.js r128**. Non c'è build, non c'è npm, non c'è server: sono file statici pubblicati su **GitHub Pages**. Il mondo (la Repubblica di Valdovia) è **generato in anticipo** da uno script Python e salvato in `models/ornavia.json`.

---

## 2. Avviarlo sul proprio PC

Serve solo un server web statico (aprendo `index.html` con doppio clic non funziona: il gioco scarica le sue parti con `fetch`).

```bash
git clone https://github.com/HelloGitty01/Guido.git
cd Guido
python3 -m http.server 8000
```

Poi aprire **http://localhost:8000** in Chrome o Edge.

- Il primo caricamento scarica circa 35 MB (modelli 3D e mondo); dopo resta in cache.
- Il service worker si registra solo su `https`: in locale non interferisce. Su GitHub Pages invece sì (vedi § 8).
- Per il gamepad basta collegarlo e premere un tasto: il browser lo vede solo dopo un'interazione.

---

## 3. Com'è fatto il repository

| Percorso | Contenuto |
|---|---|
| `index.html` | Pagina, stili, menu, schermata di caricamento, caricatore dei modelli e del codice, sigla |
| `js/01_base.js … 14_mondo_ornavia.js` | Il codice del gioco, diviso per argomento (tabella al § 4) |
| `js/motore_worklet.js` | Motore audio a guide d'onda (AudioWorklet, licenza MIT) — oggi **spento**, vedi § 9 |
| `sw.js`, `manifest.webmanifest`, `icons/` | Webapp installabile e funzionamento offline |
| `models/*.json` | Modelli 3D (GLB in base64 dentro un JSON) e dati del mondo (`ornavia.json`) |
| `models/hd_*.json`, `tex/` | Pacchetto facoltativo **Modelli dettagliati** |
| `cockpit/` | Foto degli abitacoli (`<auto>.webp`) e relativi vetri (`<auto>_w.webp`) |
| `img/`, `shots/`, `img/loc/` | Logo, badge, immagini del caricamento, schede delle località |
| `music/` | Sigla e brani di Guido Radio (Pixabay) |
| `tools/ornavia/` | Generatore del mondo (Python) |
| `docs/` | Questa guida e l'architettura |

Rami: `main` è quello pubblicato. `v30-stabile` conserva una versione storica (prima dei modelli dettagliati) e non va toccato.

---

## 4. Come gira il codice (la cosa più importante)

Il caricatore in `index.html` (funzione `MAIN`) scarica **tutti** i file di `js/` in parallelo, li **concatena nell'ordine dei numeri** e li esegue come **un unico script** dentro una sola funzione. Conseguenze pratiche:

- **Tutto è globale fra i file.** Una `const` definita in `02_citta.js` si usa direttamente in `11_navigatore_menu.js`. Non ci sono `import`/`export`.
- **L'ordine conta.** Un file può usare all'avvio solo ciò che è definito nei file precedenti; dentro le funzioni chiamate più tardi può usare tutto.
- **Niente nomi doppi.** Due `const` con lo stesso nome in file diversi bloccano l'intero gioco con un `SyntaxError`. Prima di creare un nome nuovo: `grep -n "NOME" js/*.js`.
- **Un errore in un file ferma tutto.** Se il gioco resta sul caricamento, guardare la console: gli errori citano `guido.js` con il numero di riga del file concatenato.
- **`Math.random` è seminato.** In `01_base.js` viene sostituito da un generatore con seme (`SEED`): lo stesso seme ricrea lo stesso mondo. Per un numero davvero casuale usare `_rnd()`.

### Mappa dei file

| File | Di cosa si occupa | Oggetti principali |
|---|---|---|
| `01_base` | Impostazioni salvate, seme, renderer, scena, cielo, sole, qualità grafica, misuratore di prestazioni | `CFG`, `PREF`, `QG`, `GPUI`, `renderer`, `scene`, `camera`, `PERF` |
| `02_citta` | Mondo procedurale di riserva (città a griglia, anello, montagne) e materiali/texture comuni | `surfaceAt`, `roadMat`, `building`, `canvasTex` |
| `03_mondo_dati` | Lettura dei dati di Valdovia: quote, strade, città, limiti di velocità | `NW` (`NW.inside`, `NW.limit`, `NW.roads`, `NW.places`) |
| `04_modelli_auto` | Auto: tipi, colori, preparazione dei GLB, livelli di dettaglio | `TYPES`, `makeCar`, `CARLOD`, `FLEET_TRAF` |
| `05_traffico_pedoni` | Semafori, traffico e pedoni del mondo di riserva, animali, sanzioni | `idm`, `penalty`, `makeHuman`, `cars`, `peds` |
| `06_veicolo` | Caratteristiche dei mezzi guidabili, assetto, specchietti, abitacolo 3D | `PHYS`, `TUNES`, `applyTune`, `pl` (stato del giocatore) |
| `07_audio` | Motore, clacson, sirene, campane, ambiente | `AC`, `initAudio`, `updateAudio`, `AMB` |
| `08_comandi` | Tastiera, mouse, touch, gamepad, rimappatura, calibrazione | `CTRL`, `readInput`, `keys`, `CAL`, `AB` |
| `09_fisica_autoradio` | Fisica a quattro ruote, aiuti alla guida, urti, danni, acqua, autoradio | `stepPhysics`, `collide`, `DAMAGE`, `RADIO`, `switchCar` |
| `10_camera_meteo` | Limiti e infrazioni, viste, abitacoli fotografici, intro, ora e meteo, qualità automatica | `limitAt`, `updateCamera`, `CINE`, `AUTOQ`, `applyEnv` |
| `11_navigatore_menu` | Grafo stradale, navigatore e voce, gara, fantasma, menu, modalità, avvio corsa | `buildRoute`, `VOCE`, `MODE`, `startRun`, `showMenu` |
| `12_extra_carriera` | Mappa, foto e clip, carburante, sfide, carriera, Guido Radio, polizia, eventi, cartoline, album | `MAP`, `PHOTO`, `REC`, `FUEL`, `CAR`, `JOB`, `POL`, `ALBUM` |
| `13_casa_ciclo` | Casa di Guido e garage, **ciclo principale** `loop()`, installazione webapp | `HOME`, `loop` |
| `13b_modelli_hd` | Pacchetto Modelli dettagliati (autobus, mucche, persone, cantieri, fast food) | `HDX` |
| `14_mondo_ornavia` | Costruzione 3D di Valdovia a mattonelle, traffico e pedoni di Valdovia, chiusura dell'avvio | `NWT` (`NWT.update`, `NWT.TRF`, `NWT.dests`) |

L'ultimo blocco di `14_mondo_ornavia.js` chiude l'avvio: nasconde il mondo di riserva, prepara le destinazioni, avvia `HOME` e chiama `requestAnimationFrame(loop)`.

---

## 5. Dove mettere le mani

| Voglio… | Dove guardare |
|---|---|
| Cambiare come sterza, frena o tiene la strada un'auto | `PHYS` in `06_veicolo.js`; la fisica in `stepPhysics` (`09`) |
| Aggiungere o togliere un'auto guidabile | `TYPES`/`GLB_FLEET` in `04`, `PHYS` in `06`, foto in `cockpit/`, quadranti in `10` (`CKIMG`), crediti in `index.html` |
| Cambiare i tasti predefiniti | `CTRL_DEF` in `08_comandi.js` (nuovi comandi: aggiungere anche una piccola migrazione, come `cruV1`, per non rubare tasti già assegnati) |
| Regolatore di velocità e limitatore | `CRU` in `08_comandi.js` (applicato alla fine di `readInput`) |
| ABS, antislittamento, controllo di stabilità | `stepPhysics` in `09` (`CFG.aids`: 1 tutti, 0 senza stabilità) |
| Vibrazione del gamepad | `HAPT` in `08_comandi.js` |
| Ritoccare il comportamento del gamepad | `readInput`, `padCurve`, `padPedals` in `08`; la legge «la levetta chiede una curva» è in `stepPhysics` (`09`) |
| Toccare il traffico di Valdovia | `TRF` in `14_mondo_ornavia.js` (la legge di inseguimento IDM è scritta lì dentro; `idm` in `05` serve solo al mondo di riserva) |
| Cambiare i limiti di velocità | `NW.limit` in `03`, `limitAt` in `10` |
| Aggiungere una modalità o una missione | riquadro `data-m` in `index.html`, `MODE`/`startRun` in `11`, lavori in `JOB` (`12`) |
| Cambiare l'intro | Dalla v183 la schermata iniziale è il filmato `video/intro.mp4` (10 s, senza audio, si ferma sull'ultima immagine col titolo; immagini di riserva `video/intro_inizio.jpg` e `video/intro_fine.jpg`). Il menu ha come sfondo `video/menu_sfondo.jpg` e il mondo 3D non si disegna finché è aperto. La musica dei menu, in loop, è `music/sigla.mp3` (`SIGLA` in `index.html`). Con lo stile dipinto il menu usa il tema crema e corallo (`body.paint` in `index.html`) |
| Guido Radio | `PL` (brani) e `JG` (jingle) in `09_fisica_autoradio.js`: all'accensione parte sempre un jingle, poi fra un brano e l'altro un jingle a caso (circa una volta su due, mai due di fila). File in `music/` |
| Ritoccare la luce, il meteo, le stagioni | `envAt`, `applyEnv` (`10`); stagioni in testa a `14` |
| Foschia, colori, ora dorata, ombre delle nuvole | blocchi `fog_*` e `guidoGrade` in `01_base.js`; i dati arrivano dall'oggetto `ATM`, aggiornato a ogni fotogramma prima del disegno |
| Cambiare menu, testi, crediti | `index.html` (struttura) e `11` (comportamento) |
| Cambiare città, strade, paesaggio | `tools/ornavia/` e rigenerare il mondo (§ 6) |
| Cambiare come appaiono gli edifici o le strade | `14_mondo_ornavia.js` (materiali, nastri stradali, piazze, varietà) |

---

## 6. Rigenerare il mondo di Valdovia

Il mondo non si disegna a mano: lo produce `tools/ornavia/gen2.py`.

```bash
cd tools/ornavia
pip install numpy scipy scikit-image pillow shapely networkx
python3 gen2.py            # scrive ornavia.json nella cartella corrente
cp ornavia.json ../../models/ornavia.json
```

- `terra.py` definisce terreno, lago, costa e le **dieci città** (nome, posizione, raggio, stile) nella lista `CITIES`. `gen1.py` scava fiume e porto. `gen2.py` traccia autostrada, statali, vie cittadine, paesi, edifici, alberi, distributori, casa di Guido, e scrive il file.
- **Valdorna** (stile `capitale`) non è una griglia: la pianta la disegna `valdorna.py` — centro storico a vicoli con sensi unici (orientati in modo che tutto resti raggiungibile), piazza del Duomo, viali di circonvallazione sulle mura con controviale, corsi radiali verso le statali (tre con controviali alberati e parcheggi a pettine), circonvallazione esterna, lungofiume, parco dell'Orna e quartieri con griglie orientate sul loro corso: direzionale (grattacieli e torri di design), residenziale ricco a vie curve, popolare, industriale, malfamato. Le zone arrivano al gioco come `lms` di tipo `zone` (`malf`, `lusso`, `affari`, `pop`); i controviali hanno `ref` = `CV`; le aree di tipo 3 sono parcheggi a raso.
- L'autostrada ha tre corsie per senso (carreggiata 13,8 m, `HWO` = 8,9) e il gioco non la allarga.
- La casa di Guido resta dov'era (`HOME_PIN`), anche se le strade cambiano.
- Ogni città ha un parcheggio a raso vicino al centro (`start_lot`, con la stradina d'accesso): la partenza è lì, e il gioco mette l'auto nello stallo lasciato libero (`lotStalls` / `parkStart` in `14_mondo_ornavia.js`).
- In `valdorna.py`, `clean_junctions` toglie incroci troppo vicini, innesti ad angolo stretto e pezzetti corti fra due incroci.
- Segnaletica orizzontale secondo il Regolamento del Codice della Strada (v180): mezzeria tipo c in città (3 m + 3 m, texture `r2u`), tipo b fuori (3 m + 4,5 m, `r2x`), tipo a in autostrada (4,5 m + 7,5 m); niente mezzeria sulle vie strette sotto i 6 m (`r0`); strisce pedonali (art. 145) di 50 cm con intervalli di 50 cm, lunghe 2,5 m o 4 m, sempre intere e su tutta la carreggiata; stalli a pagamento blu, carico e scarico gialli (art. 149); i parcheggi a raso hanno un muretto (città) o un guard rail (fuori), aperto dove arriva la strada.
- Segni dipinti, strisce pedonali, cartelli e arredo mobile appartengono alla loro strada (v181): se cadrebbero dentro la carreggiata di un'altra (innesti ad angolo stretto, strade affiancate) si tolgono o si spostano (`inOther`/`inAny` in `14`, guardia in `loose()` in `09`); due strisce pedonali che si sovrapporrebbero ne lasciano una sola. I conteggi dell'ultima costruzione sono in `window.__mkA`.
- Svincoli (v186): dove una rampa corre accanto all'autostrada la rampa è senza linee (`ovl`), il margine continuo dell'autostrada si copre (segno `asph`) e si ridisegna tratteggiato 3 m + 3 m (tipo e, art. 138), la rampa ha la sua linea esterna continua; nella cuspide, strisce oblique ogni 3 m.
- Segnaletica (gioco): `SG`/`SGM` disegnano STOP, dare precedenza, diritto di precedenza, senso unico, divieto d'accesso e divieto di sosta; `MINOR` dice al traffico chi deve fermarsi o dare precedenza agli incroci senza semaforo.
- Il seme è fisso: a parità di codice esce sempre lo stesso mondo (a meno di piccole differenze fra versioni delle librerie).
- Coordinate: il generatore lavora in metri locali (u verso est, v verso sud) e somma `OX = OZ = 8000` per passare alle coordinate del gioco.
- Formato di `ornavia.json`: tre blocchi gzip in base64 — `gz` (strade, edifici, aree, luoghi, nodi del grafo), `hm` (mappa delle quote a 20 m, come differenze in decimetri) e `lm` (mappa del suolo). Il caricatore in `index.html` li decomprime con `DecompressionStream`.
- `tools/ornavia/alpv/` contiene gli script usati una volta per i due paesi di montagna (Pradalto, Vallombra): il risultato è scritto direttamente in `ALPV` dentro `03_mondo_dati.js`. Gli script leggono da percorsi in `/tmp/alp` e vanno adattati prima di riusarli.
- Pulizia delle strade (v179), dentro `gen2.py`: `join_ends` collega al vicino i capi liberi che finiscono a meno di 25 m da un'altra strada (se il prolungamento segue la strada, non passa sull'acqua né attraversa altre vie); `dedupe` toglie, da incrocio a incrocio, i tratti che corrono dentro la carreggiata di un'altra strada più importante; `clear_trees` toglie gli alberi a meno di 1,2 m dal bordo della carreggiata.
- Argini (v180): fuori città le strade entro 70 m dal fiume salgono alla quota più alta dei dintorni; in città solo ponti e rive (entro 30 m dall'acqua), così i viali lungo il fiume non restano su un terrapieno più alto di marciapiedi e case.
- **Collaudo**: `python3 controllo.py` (in `tools/ornavia`) legge `models/ornavia.json` e conta alberi sulla carreggiata, tratti sovrapposti e capi spezzati, con le coordinate di gioco dei primi casi; esce con codice 1 se trova qualcosa. Lanciarlo dopo ogni rigenerazione. Alla v179: 0 alberi, 46 sovrapposizioni (quasi tutte innesti ad angolo molto stretto), 34 capi (in buona parte vicoli ciechi voluti).
- Nel gioco, un controllo unico (`onRoadW` in `14`) impedisce a qualsiasi albero (censimento, boschi, filari, piazze, viali) di nascere sulla carreggiata, e i marciapiedi si interrompono dove passa un'altra strada (`swOver`).
- Dopo la rigenerazione, provare almeno: partenza da casa, una città, l'autostrada, il navigatore verso una meta lontana.

---

## 7. Modelli 3D e immagini

- **Solo Sketchfab** per i modelli gratuiti, con licenza che consenta l'uso (CC-BY o simili). Ogni modello va citato nei **Crediti** (`index.html`, scheda Info).
- Le auto sono i modelli low-poly di Daniel Zhabotinsky (CC-BY). Niente marchi reali.
- Formato: ogni file `models/<nome>.json` contiene `{"glb": "<base64>"}`; il GLB può essere compresso con meshopt (il decoder è già caricato). Il caricatore li passa a `GLTFLoader.parse` e li mette in `MODELS[nome]`.
- Il pacchetto **Modelli dettagliati** (`hd_*.json`, `tex/`, `fleet_hd.json`) si scarica solo se l'opzione è attiva; il codice deve sempre funzionare anche senza (controllare `HDX` e `window.HDON` prima di usarli).
- Immagini: preferire WebP (abitacoli, logo, schede) e JPEG per le texture.

---

## 8. Pubblicare una modifica

1. Provare in locale (§ 2), con la console aperta, sia con tastiera sia con gamepad se si è toccato l'input.
2. **Alzare il numero di versione in due posti**, sempre insieme:
   - `index.html`, nel piè di pagina: `Guido v170`
   - `sw.js`, prima riga utile: `const V = 'guido-v169';`
   Se `sw.js` non cambia, chi ha installato la webapp continua a vedere la versione vecchia.
3. Commit con messaggio nel formato `v171: descrizione breve in italiano` e push su `main`.
4. GitHub Pages pubblica da solo in un paio di minuti su https://hellogitty01.github.io/Guido/. Ricaricare con Ctrl+F5 per controllare.

Per tornare indietro: `git revert <commit>` e una nuova versione (come fatto per v145 e v146).

---

## 9. Insidie e codice dormiente

Il gioco è cresciuto per strati; alcune parti restano nel codice ma non sono più in uso. Prima di modificarle, sapere che:

- **Mondo di riserva.** `02_citta`, gran parte di `03` e il traffico di `05` costruiscono ancora il vecchio mondo procedurale vicino all'origine; quando Valdovia si carica (`NWT` presente) viene **nascosto**. Serve come ripiego se `ornavia.json` non si carica o il browser non ha `DecompressionStream`. Molte funzioni hanno un ramo `if(NWT) … else …` per questo motivo.
- **Commenti storici.** Alcuni titoli parlano ancora di "Nord-Ovest", "OpenStreetMap", "Milano", "Ornavia" o delle città 3D di Google: sono residui di fasi abbandonate. Il nome attuale è Valdovia; nel codice e nei dati resta "ornavia" come nome tecnico.
- **Voce registrata.** `VOCE` sa unire frasi registrate dalla cartella `voce/`, ma `CFG.voce` è forzato a `'sys'` in `01_base.js`: si usa sempre la sintesi vocale del sistema, e la cartella non c'è.
- **Motore a guide d'onda.** `CFG.wg` è forzato a `false`: il suono del motore è quello sintetizzato con oscillatori e filtri in `07_audio.js`; `motore_worklet.js` non viene caricato.
- **Guido a piedi e Gatto.** Tolti dal gioco; `makeGuido()` restituisce un gruppo vuoto e il gatto non si crea, ma il codice in `13`, `13b` e il modello `hd_cat.json` (che si scarica ancora) sono rimasti.
- **Nomi interni delle auto.** Le chiavi usate nel codice (`PHYS`, `TYPES`, `CKIMG`, assetti salvati) sono quelle dei modelli di una volta e non coincidono con i nomi mostrati:

  | Chiave | Auto | Chiave | Auto |
  |---|---|---|---|
  | `utilitaria` | Lasley '67 | `daily` | LCT 3000 '95 (furgone) |
  | `volvo` | Carter '98 | `zil` | LCT 3000 '07 consegne |
  | `wagoneer` | Fairheaven SW '80 | `taxi` | Canyon '75 taxi |
  | `hellcat` | Phoenix 455 '71 | | |

  Non rinominarle: le impostazioni salvate dei giocatori usano queste chiavi.
- **Impostazioni con "migrazioni".** In `01_base.js` e `08_comandi.js` ci sono blocchi del tipo `if(CFG.dv!==48){…}` o `if(!CFG.padV4){…}`: riportano una volta sola le impostazioni salvate ai nuovi valori predefiniti. Per imporre un nuovo default a tutti, aggiungere un blocco simile con un nuovo contrassegno, non cambiare quelli vecchi.
- **Prestazioni.** Il PC di riferimento ha grafica Intel integrata: ogni aggiunta va provata lì. `AUTOQ` abbassa da solo la risoluzione sotto i ~45 fps, ma non è una scusa per appesantire.
- **Stile dipinto (v182)**, interruttore nel menu Grafica (`CFG.paint`, costante `PAINT` in `01`): cielo più saturo e cumuli a due toni con il ventre lilla (`skyMat`, nuvole in `cloudTex`); sul paesaggio un "colore da film" (ombre blu-viola, luci calde, colori più pieni: `PAINT_GLSL`, applicato da `paintHook` a tutti i materiali che passano per `MANIF`, mai a veicoli e persone); terreno a pennellate da vicino (in `fieldHook`); facciate con vetri dipinti (`glassWin` in `02`), pennellate (`paintStrokes`) e meno sporco. L'uniforme `PAINTU` vale 1 o 0; cambiare stile richiede di ricaricare la pagina.
- **Dettagli di vita (v182)**, passo `life` della costruzione delle zone: panni stesi fra le case nelle vie strette, vasi di fiori davanti ai portoni, pali di legno con i fili della luce lungo le strade di campagna (i fili sono un solo `LineSegments` per zona), gatti sui muretti dei parcheggi. Conteggi in `window.__life`.
- **Grafica leggera (v174–v178).** Per i computer modesti il paesaggio si semplifica, i veicoli no:
  - i passanti costruiti con `makeHuman`/`makeDog` si disegnano tutti insieme (`PGI` in `05`), non pezzo per pezzo;
  - l'erba che si muove è un solo disegno attorno alla telecamera, calcolato nella scheda video (`WGRASS` in `14`);
  - le ombre le proiettano solo veicoli e persone (`SHSWEEP` in `14`);
  - gli alberi restano in 3D (modelli veri vicino, sagome semplici lontano, `HDT` in `14`): la prova con gli alberi dipinti (v175) è stata tolta in v177;
  - **fusione dei blocchi** (`FUSE` in `14`, v177): quattro secondi dopo la costruzione di una zona, ciò che è rimasto fermo si fonde in un pezzo per materiale; i materiali a tinta unita (senza immagini né luce propria) finiscono tutti in un pezzo solo, col colore nei vertici. Lo stesso, ogni 8 secondi, per gli oggetti fuori dalle zone (chiese, torri, monumenti), a riquadri di 2 km. Si salta ciò che si è mosso o è stato nascosto nel frattempo e ciò che ha `userData` `mov`, `mixer`, `glb`, `nomerge`, `veh`, `role`, `human`, `body`, `mname`. **Conseguenza**: un oggetto fermo che il codice vorrà spostare o nascondere più tardi va segnato con `userData.mov=1` (o `nomerge`), altrimenti resta fuso. `window.__noFuse=1` prima del caricamento spegne la fusione;
  - **campi a mosaico** (`FIELD_GLSL` in `14`, v178): appezzamenti, siepi e solchi sono solo colore nel materiale del terreno (`terrM`, `farM`), nessun oggetto;
  - **orizzonte** (`HZN` in `10`): tre catene di sagome a tinta unita, più velate quanto più lontane;
  - **computer modesti** (v178): `window.WEAKDEV` in `index.html` (Chromebook, ≤4 GB di memoria, ≤2 processori) porta una volta sola la qualità a «bassa» e spegne i modelli dettagliati (contrassegno `CFG.weakV1`); poi il giocatore può rialzarla dal menu;
  - case, strade, arredo e terreno passano da materiale fisico (PBR) a uno semplice e opaco (`MANIF` in `14`, convertito poco per volta dal ciclo). Il materiale nuovo legge colore, trasparenza e luci notturne da quello vecchio, quindi il codice che li cambia continua a funzionare. Non si convertono: mesh con scheletro o morph (in three r128 il materiale deve sapere dello scheletro: convertito, il personaggio si disegnava enorme e storto), veicoli e persone (riconosciuti da `userData` `veh`, `role`, `mname`, `glb`, `body`, `human`, `mixer`), materiali con `onBeforeCompile` proprio, materiali con `userData.noPoster`. Per confrontare, `window.__noPoster=1` prima del caricamento lo spegne.
- **Costruzione a fette (v186).** Le strade di una mattonella (`buildRoadsG` in `14`) sono un generatore: ogni `yield` è una pausa. In movimento si costruiscono un po' per fotogramma (`RQ`, 5 ms), all'avvio e dopo un salto tutto subito (`BSYNC`). Per misurare: `window.__prof={}` prima del caricamento, poi leggere i tempi medi e massimi per funzione.
- **Dettagli e arredo a fette (v187).** Anche i dettagli di una mattonella (`detailG` in `14`: case, alberi, parchi, paesi) sono un generatore, in coda `DQ`; `detail(T)` lo avvia e, se `BSYNC`, lo finisce subito. `VX.tile(T)` parte solo a dettagli finiti, perché l'arredo usa dati delle case (`T.deh`). Strade e dettagli si dividono circa 6 ms per fotogramma. Nei passi di arredo (`VXS`) una funzione può essere un generatore (`city`, `infill`): `jobStep` la fa avanzare una fetta alla volta. Regola per le fette: dentro un generatore, `yield` solo fuori dalle funzioni freccia (`forEach` va trasformato in `for…of`, `return` in `continue`). Punte misurate in città (CPU lenta, senza GPU): sotto 17 ms per fetta.
- **Caricamento a tappe (v188).** `NWT.spawn` e la ripresa da dove eri non chiamano più `update(0,true)` (49 zone + 49 pezzi di terreno lontano + tutti gli shader, a schermo fermo): chiamano `beginLoad(cb)`, che mette in pausa e mostra `#loadOv` con la barra. `loadStep` (40 ms per fotogramma) prepara solo terreno lontano 3×3, le 9 zone vicine con dettagli e arredo; poi `renderer.compile` a schermo coperto, `cb` (intro) e via. Le zone più lontane arrivano in sottofondo. `window.__syncLoad=true` riporta il vecchio comportamento (per i test).
- **Computer lenti: cosa costa davvero (v191).** Misure dal laptop con Intel HD 4000: 130 ms di lavoro del processore per fotogramma, quasi uguali con qualunque impostazione grafica; la scheda video non è il limite. Il costo è il numero di oggetti e di comandi di disegno: in città, in abitacolo, circa 800 comandi per fotogramma. Interventi:
  - pezzi piccoli delle zone (raggio < 6 m) disegnati solo entro ~110 volte il raggio (`leafBS`, `sm` in `cullTiles`), con un minimo di 40 m: circa −11% di comandi;
  - mai cambiare `sun.castShadow` mentre si gioca: obbliga a ricompilare tutti i materiali (~12 s su HD 4000); tolto dalla qualità automatica;
  - la prova prestazioni non conta i blocchi oltre 1,5 s (asterisco nella tabella).
  Restano: ~190 pezzi grandi con texture per fotogramma (asfalto, marciapiedi, scarpate… uno per materiale e per zona), ~60 cartelli, ~130 pezzi delle auto lontane (10 per modello).
- **Motori registrati e accensione (v259).** Cartella `snd/`: per ogni registrazione (mini, berlina, station, sportiva, camion) `_start.mp3` (avviamento, ≤3 s), `_idle.mp3` (minimo: loop di 3 s con 0,4 s di coda/testa ripetute ai lati, così il loop tra `SLOOP=[0.4,3.4]` resta senza stacchi anche se il decoder mp3 sposta di qualche ms), `_stop.mp3` (berlina, sportiva). Tutti normalizzati allo stesso volume del minimo. In 07: `SNDK` auto→registrazione e intonazione (taxi = station 0,92; daily/zil = camion), `sbuf()` carica e decodifica, `IGN` accensione (`pl.eng` off/start/on, `IGN.dur()`; il tempo d'avviamento segue `AC.currentTime` così motore e suono finiscono insieme). Strato `eng.sp`: minimo con `playbackRate = giri/minimo` (0,45–3,2), peso `wS` 1 fino a 1,8× il minimo, poi sfuma nel sintetico (0,1 a 3,2×); il sintetico è moltiplicato per `ks=ef·(1−0,88·wS)`. In 09 a motore non acceso `Fdrive=0`, giri da `pl.rpmE` (230 col motorino, poi minimo) e «P» sotto 0,6 m/s. Tasto `ign` (K, gamepad 8, pulsante `#tIgn`); «Raddrizza» compare anche quando si è bloccati. Traffico: ogni voce ha `ss` (minimo registrato scelto da `TSND`) che sfuma col sintetico come sopra.
- **Urti da corpo rigido (v258).** Giocatore (09 `collide`): `wallHit` sostituisce il vecchio `resolve` contro ostacoli fermi: impulso nel punto di contatto con braccio (`IzW`), rimbalzo 0,06 di striscio, 0,1–0,3 frontale (meno se forte), attrito carrozzeria 0,35, rotazione limitata a 3,5 rad/s; `segHit` per i segmenti: confronta il lato al passo prima (`circO`) e riporta il cerchio dal lato da cui veniva (niente più auto dentro i muri a bassi fps); dentro una scatola esce dal lato d'ingresso. Per 2,5 s dopo un urto (`pl.hitK`) la fusione cinematica a bassa velocità non azzera scivolamento e rotazione: si smorzano con l'attrito delle gomme. `pl.stuckT` (gas premuto, fermo, a contatto): dopo 1,5 s «Raddrizza» rimette in strada, a 3 s compare il messaggio. Traffico (14 TRF): `pairHit(A,B,P,n,e,mu)` impulso tra corpi `{x,z,vx,vz,w,m,I}`; `crash` usa punto d'urto spostato di lato sul paraurti; `wreckSlide` (0,55 g in avanti, 0,8 g di lato, sottopassi da 0,25 m) con `wreckWalls` (segQ) e `wreckPair`; i relitti fermi non hanno più muri fissi (`W.dyn`): il giocatore li spinge con i cerchi in `collide`; urto forte del giocatore (>7 m/s) su un'auto del traffico → `wreckFrom`. Esposti `__trf.wreckFrom`, `pairHit`, `crashPair`.
- **Menu riordinato (v257).** Sette schede: Gioca (scelta unica Guida libera / In viaggio / Strada d'autore: i pulsanti di `#tripKind` hanno `data-m` e impostano `selMode`; `#modeGrid` resta nascosto per compatibilità; la riga del ciclo `#cycRow` si vede solo con `selTime=cycle`), Auto (assetto + Aiuti alla guida), Mondo (traffico, peso del mondo, modelli dettagliati; danni: `CFG.dmgKeep===false` spegne `DMG.get/put`, `dmgFix` → `DMG.clear()`), Immagine (scelta rapida `cfgPreset` → `CFG.preset`: applica le voci sopprimendo i confirm dei singoli gestori e chiede una sola ricarica; un ritocco a mano la riporta a Personalizzata; Effetti e Prestazioni in `<details class=adv>`), Suono, Comandi (gamepad: cursori `cfgPslow`/`cfgPslowT` per `CFG.pslow`/`pslowT`, il resto sotto Avanzate; sezione Vista con specchietti e tremolio), Altro (Album + Info; `sim_tab` cart/info → altro). Corretto un vecchio conflitto: interruttore dei fasci di luce e volume radio usavano entrambi `cfgVol`/`CFG.vol`; ora i fasci sono `cfgVolum`/`CFG.volum` (un `CFG.vol` booleano salvato viene convertito).
- **Danni che restano (v256).** `DMG` in 14 (`window.__DMG`, salvato in `localStorage` 'sim_dmg' ogni 5 s e all'uscita, max 3000 voci): chiave `s`+tipo+posizione per gli oggetti di `SNAP` (posa finale del pezzo caduto, salvata quando si ferma) e `l`+posizione d'origine per gli arredi `loose` (posizione, imbardata e ribaltamento salvati quando si fermano). `SNAP.add` e `loose()` ritrovano la voce: l'oggetto ricostruito resta nascosto/senza urto e il pezzo caduto torna dov'era (se il gruppo è ancora in scena non se ne crea un altro); gli arredi spostati si staccano e tornano nella loro posa (`LOOSE.pend`). I pezzi caduti non spariscono più dopo 40 s. Le sbarre dei passaggi a livello invece si riparano alla riapertura. `__DMG.clear()` azzera tutto.
- **Oggetti che si spezzano, ferrovia libera, auto più pesanti (v255).** `SNAP` in 14 (NWT): voci per zona (`T.snap`, quelle di dettaglio con `dt` rifatte a ogni dettaglio) e `TLSNAP` per i semafori; `hit` guarda davanti all'auto (anche in retro), `brk` nasconde le copie (scala 0), spegne i punti luce, toglie il segmento d'urto (`segRemove`) e fa volare un gruppo con le mesh vere (o lo fa cadere sul posto se piano). Paletti delineatori: da ~5 km/h cadono, oltre ~30 volano. Lampioni (palo, chiazza, cono, riflesso, luce) e semafori (corpo vero, lanterne, aloni; `rec[3]` lo toglie dalle copie vicine, `L.broken` ferma le lanterne in `tlUpdate`): oltre ~80 km/h. Cestini sul marciapiede ora `loose` (18 kg). Ferrovia: `RAILR` salta distributori/autogrill (con parcheggio e ristoro a ponte: 70 m), chiese, monumenti, torri, ciminiere, gru, cartelloni vicini ai binari; il riempimento della cortina non mette palazzi sui binari (`railHit`; cache `sim_fill2_`). Via i fiori di campo (`FIORI`, dischi colorati da mezzo metro). Fisica: inerzia d'imbardata ×1,24, beccheggio e rollio più lenti (×0,88) e più smorzati (×1,13).
- **Passaggi a livello veri, tromba, pali fuori strada (v254).** In 14b ogni passaggio ha fasi `C.ph`: 'warn' (treno a ~25 s o 150 m: luci alternate e campanella, auto ferme) per 5 s, 'down' (semibarriere giù in 8 s, campanella fino a sbarre giù), chiuso finché la coda non ha passato l'incrocio, 'up' (6 s), 'open'. Sbarre giù = ostacolo (`NWT.addDyn`); urto oltre ~25 km/h: la sbarra si spezza (`FLY`, rumore `crack`), l'auto perde il 7%; si rimettono a posto alla riapertura. Campanella con colpi metallici ogni 0,24 s; tromba a due toni (alta poi bassa, a volte una lunga) avvicinandosi ai passaggi, alla partenza dalle stazioni e ogni 50-140 s in marcia. Pali della linea aerea mai sulla carreggiata (`NW.free`). Gamepad: sterzo con movimento lento ×0,15, gas ×0,3.
- **Gamepad più dolce in città (v253).** Sterzo: guadagno da 0,25 (levetta mossa piano) a 1 (colpo deciso, da 6 unità/s), effetto che sfuma fra 25 e 72 km/h. Gas: stessa idea sul grilletto (`pl.pGe`): premuto piano conta ×0,4, di colpo ×1, sempre fra grilletto×0,4 e grilletto×1, rilascio immediato, a fondo tutto (`CFG.pslowT`).
- **Correzioni dalle foto di Giorgio (v252).** (1) Fari: il bersaglio del faro (`headSpot.target`) e quello del sole venivano nascosti e tolti dalla scena insieme alla città vecchia; un oggetto nascosto non aggiorna la sua posizione (patch di `updateMatrixWorld` in 01), quindi il fascio puntava verso l'origine del mondo e cambiava lato girando l'auto. Ora a ogni fotogramma si rimettono in scena e visibili. (2) Fessure fra zone: ogni mattonella di terreno ha una gonna di 30 m lungo i bordi (`terrain` in 14); fra città (griglia 10 m, abbassata) e campagna (12,5 m, scavata dalle strade) sui pendii si vedeva il cielo sotto le case (Pievalta). (3) Montanti dei guard rail fino al terreno (fino a 2,5 m) e paletti delineatori appoggiati al terreno, non all'altezza della strada. (4) Cielo a quadretti sui telefoni: hash senza seno nel cielo e nelle ombre delle nuvole. (5) Lucciole: puntini morbidi di 8 cm invece di dischi da 30 cm. (6) Gamepad a bassa velocità: le ruote si spostano della variazione della levetta per un guadagno che va da 0,45 (movimento lento) a 1 (movimento rapido), sempre fra levetta×0,45 e levetta×1; tutto sterzo a fondo corsa; nessun effetto oltre ~60 km/h (`CFG.pslow`). `window.__trf` espone il traffico per le prove.
- **Traffico più vivo, acquaplaning, meno chiamate grafiche (v251).** In TRF (14): accelerazione e frenata per tipo di mezzo (`c.am`, `c.bc`; il 10% delle auto frena tardi, `c.late`); traiettoria con ondeggiamento lento in corsia e taglio delle curve verso l'interno (camion e autobus allargano), spostamento `c.lo2` sulla sinistra della marcia; velocità di imbardata `c.yr`; carrozzeria con molle e ammortizzatori entro 260 m (`c.bp` beccheggio, `c.br` rollio, ordine di rotazione 'YZX'), più morbida su camion, autobus e furgoni; ruote anteriori che sterzano (`c.stA`, modello a bicicletta). Reazioni al giocatore: clacson se resti fermo al verde davanti, frenata e clacson se tagli la strada, in autostrada chi è sulla corsia di sorpasso rientra se arrivi forte; stridio dei freni nelle frenate forti (`aiSqueal` in 07). Gli urti con spinta e rotazione c'erano già (`carHit`/`knock` in 09). Audio: 6 voci del traffico (4 sul telefono) fino a 130 m e brusio della città (`tHum`) che cresce coi veicoli in movimento attorno. Acquaplaning (09): `puddleAt` in 02 rifà in JS lo stesso rumore delle pozzanghere disegnate (hash senza seno, uguale su GPU e CPU); ogni ruota in acqua perde aderenza secondo la velocità (da ~50 a ~100 km/h) e l'acqua frena (`pl.aqua`). Oggetti sparsi del mondo (gruppi fuori dalle zone): `FARK` assegna a ogni mesh una distanza massima secondo la grandezza (500 m–6 km): nella prova le chiamate grafiche scendono da 895 a 611.
- **Strisce che non si incrociano (v250).** Le strisce sono dipinte nella texture dei nastri stradali, quindi dove due nastri si sovrapponevano (incroci, imbocchi, svincoli, distributori) le righe dell'uno passavano sopra l'altro. Ora `ribbon` in 14 suddivide il nastro in passi di ~2 m e scrive per ogni passo l'attributo `aMk` (riga sinistra, righe centrali, riga destra; 1 = nascondi) con `markCov`: le righe di margine si interrompono sulla carreggiata di qualunque altra strada, le centrali su strade di pari o maggiore importanza (`RANK`); gallerie e strade a quote diverse di oltre 3 m non contano. Il materiale delle chiavi con strisce (`MARKK`, `markHook`) rimette al posto della riga l'asfalto preso dalla stessa texture fra margine e prima corsia. Senza attributo (valore 0) le righe restano.
- **Riordino (v249).** (1) Un solo controllo di posto libero: `NW.free(x,z,r,{sw,bld,rail,h})` in 03 (carreggiata e marciapiede, case, binari, acqua, recinto prove; `sw:true` = basta stare fuori dalla carreggiata). Lo usano cortili, pali della luce, semafori, alberi (`onRoadW`), piazzali industriali (`freeAt`), arredi (`bad`), cartelli in 14e. Corretto un errore comune: `NW.near(x,z,lim)` restituisce solo le strade entro `lim` dal bordo, e molti controlli chiedevano 0 e poi un margine più largo, che quindi non veniva mai visto (cespugli e pali sul bordo della strada). (2) Catena dei materiali scritta in testa a MANIF (ritocchi alla creazione, poi MANIF, poi stile dipinto). (3) Fumo delle ciminiere in un unico disegno (`SMKI`, quadrati rivolti alla camera con trasparenza e rotazione per copia e nebbia propria) invece di uno sprite per nuvola: −90 chiamate grafiche nella prova. (4) Panchine dei cortili dal pacchetto di arredi (`PROPS.bench`).
- **Fluidità e pulizia (v248).** Misurato in prova (1100×620, centro di Valdorna): triangoli disegnati per fotogramma da 2,48 M a 1,3 M. (1) In 01 una regola unica per i gruppi di copie (`IST`): `Frustum.intersectsObject` per gli InstancedMesh usa la sfera di tutte le copie (`instSphere`, rifatta solo quando cambiano le matrici); `frustumCulled=false` viene ignorato salvo ShaderMaterial/`userData.noCull`; le cose piccole (raggio < 0,9 m) spariscono oltre `IST.far`=170 m; `userData.far` vale anche per le mesh normali; `castShadow` degli InstancedMesh è falso sotto 0,6 m (le ombre le fanno comunque solo veicoli e persone, vedi SHSWEEP). (2) I palazzi della zona (`put` nel costruttore) e gli arredi ENT si dividono in quattro quarti da 200 m; FUSE fonde per quarti. ENT (balconi, ringhiere, vasi, piante, terrazze) visibili entro 200 m (lastre `stoneV` 320 m). (3) Ringhiere: una lastra con trama a sbarre (`ENTM.rail`, alphaTest) invece di un cubo per sbarra (era mezzo milione di triangoli). (4) Fiori nei vasi a 20 triangoli; piante come ciuffo irregolare (`__plantG`). (5) Ombra negli angoli preparata una volta (`AOM`): fascia scura sfumata alla base dei muri e sul suolo davanti. (6) Via le nuvolette disegnate (si consumano solo i loro numeri casuali per lasciare il mondo identico). La risoluzione dinamica c'è già (AUTOQ, gradini di `pr`).
- **Via alberelli e cespugli a palla, strisce pedonali dritte (v247).** `yards` in 14e non mette più alberi a tre palle, fioriere con cespugli e cespugli sparsi: restano prati (solo se tutto il prato sta lontano da strade e case) e panchine. Le strisce pedonali in 14 cercano, arretrando di metro in metro (fino a 14 m), un punto dove ogni striscia sta tutta sulla propria strada (`inOther` sui due capi e al centro); se non lo trovano non si disegnano: agli incroci obliqui non attraversano più di sbieco l'altra strada.
- **Lampioni, pali, semafori e marciapiedi da modelli veri (v246).** `models/hd_lamp.json` (pacchetto di lampioni) e `models/hd_tl.json` (semafori) sono nella lista HD. In 14 `hdBake(list,mk)` cuoce coppie [nodo, matrice] in una geometria per materiale (con matrice specchiata gira i triangoli). `HDL` monta il lampione stradale (palo `Slup_metal_Szary` + sbraccio `Wysiegnik` + armatura `Oprawa_ORZ7_ON`, testa a `HDL.hx/hy`), la lanterna bassa `Slup_metal_Szary_park` (centri storici, entro 0,45·r1 dal centro) e il palo in cemento `SlupWZ_10m` usato da `__poli` in 14e; i vetri accesi sono in `HDLAMPM`. Coni, aloni, luci e riflessi seguono la nuova altezza della testa. `HDT` monta i semafori: per le auto palo alto con sbraccio e due lanterne (sul palo e sopra la strada; scala 0,165, il modello si porta nel riferimento del gioco scambiando x e z), per i pedoni palo basso accorciato con la scatola dell'omino (scala 0,19) al posto del ripetitore oltre l'incrocio; `T.peds[g]` ha le due luci (rosso, verde) e il verde pedonale si accende quando le auto del gruppo hanno il rosso. Le lenti del modello sono dipinte accese: i dischi `TLlamp`/`TLped` le coprono. Senza modelli restano lampioni e semafori disegnati. Il marciapiede usa `img/marciapiede.jpg` (lastre del pacchetto allegato, 2,4 m di trama, UV lungo la strada).
- **Balconi, terrazze, lastricati, cortili (v245).**
  - Le nuvolette disegnate (sprite `clouds`) sono nascoste: le nuvole restano quelle del cielo.
  - `ENT` accetta un colore per elemento (in vertex color) e la forma (`'p'` icosaedro per le piante, `'c'` cilindro).
  - Materiali nuovi in `ENTM`: `stoneV` (pietra venata con colature), `plant`, `roofkit` (`userData.keep` per non finire nella tavolozza di FUSE).
  - Balconi: lastra nella tinta della casa con bordo sagomato e mensole; ringhiera fitta (72%) o parapetto; vasi con piante sul 45%.
  - Terrazze (tetti piani in città, sotto i 45 m): muretto, torrino della scala, serbatoio, condizionatori, antenna; vasi e piante sul 40%. Il materiale `roofM` ha piastrelle col giunto, chiazze, rappezzi di guaina e aloni.
  - Lastricato (`cityM`): riquadri di 9 m di pietre diverse incorniciati da fasce di granito scuro, rappezzi e aloni.
  - `__cortili` (14e): negli spazi lastricati liberi, a griglia di 11 m, alberi con la grata, fioriere con cespugli, aiuole col prato, panchine.
- **Cortina edilizia, comignoli e fumo (v244).**
  - In `VX` (14), subito dopo `malls()`, si cammina lungo ogni via di città (classi 2–7, larghe fino a 18 m), su tutti e due i lati, a passi di 2 m.
  - Dove il fronte sul filo del marciapiede è libero per almeno 7 m si aggiunge un palazzo largo 8–16 m e profondo 7–19 m, con altezza, colore, tipo di facciata e tetto del vicino più prossimo. Un punto non è libero se cade in case, strade con il loro marciapiede, piazze, landmark, aree (parcheggi, parchi), binari, acqua o centri commerciali, oppure su un dislivello di oltre 3,5 m.
  - Circa 5.400 palazzi in più, aggiunti a `NW.J.blds` e a `bldT`; poi si azzerano le cache `URB`, `BGR` e `__simb.grid`.
  - Il calcolo (circa 3 s) si salva nel browser (`sim_fill_…`) come le piazze.
  - Comignoli con texture (mattoni, intonaco scrostato, annerimento in cima), cappello su mattoncini, tinta della casa o del mattone (`instanceColor`).
  - Abbaini intonacati nel colore della casa, con la cornice della finestrella; tettuccio in coppi.
  - Cornici delle finestre nel colore della facciata, un tono più chiaro.
  - Fumo delle ciminiere (landmark e fabbriche): sbuffi a nuvola più numerosi che si gonfiano salendo (fino a ~70 m di diametro), si piegano col vento (`WIND`) e si dissolvono.
  - Vicino alle zone industriali (`smogK`, esposto come `__smogK`) la nebbia si avvicina e vira al giallo-grigio (10).
- **Tetti a padiglione e abbaini (v243).**
  - Il 55% dei tetti in coppi è a padiglione: il colmo si accorcia di mezza campata e le testate diventano falde a triangolo, senza timpani (`hip` in 14).
  - Pendenza diversa da tetto a tetto (×0,75–1,25).
  - Abbaini sulle falde lunghe dei tetti grandi (campata > 8 m, colmo > 9 m): da 1 a 4 per falda, rivolti verso l'esterno, a istanze (`dormG` corpo, `dormRG` tettuccio, `dormWG` finestra).
- **Tetti e pavimentazioni più veri (v242).**
  - Coppi (`tileTex`, 02): terracotta meno satura, ogni coppo con la sua tinta (arancio nuovo, bruno vecchio, annerito, sbiancato).
  - Tetti (14): più tinte per tetto (`TT`, 11 tinte, luminosità 0,74–1,14); per le case a istanze 7 tinte meno sature.
  - `roofMottle` (14) su `tileRoofVM` e `hroofM`: chiazze, licheni e annerimenti in coordinate del mondo.
  - Comignoli (`chimG`/`chimM`): da uno a tre per tetto a falde, vicino al colmo, a istanze per mattonella.
  - Marciapiedi, piazze e strade lastricate in pietra grigia (`paverTex` a lastre 80×40, `swM 0xa4a4a2`, strade lastricate `#8e8c88`) invece del beige; asfalto un filo più caldo (`#4a4947`).
- **Più aria e più profondità (v241).**
  - Foschia nel mondo (10): la distanza piena della nebbia passa da ×3,1 a ×1,75 di giorno e a ×1,3 nelle ore dorate. La foschia tinta dal sole c'era già; ora si vede e separa i piani.
  - Ore dorate più lunghe (`ENVSEQ`): alba 6:30–9:12, tramonto 16:18–19:12.
  - Pali della luce in legno con traversa, isolatori e tre cavi con catenaria (14e, `__poli`), chiamati da `buildRoadsG` (14) per ogni mattonella con strade. Sono lungo strade non autostradali larghe fino a 10 m, fuori da 0,6 del raggio delle città, da un lato solo, ogni 38 m; non stanno in strada, nelle case o nei laghi. Con la qualità bassa non ci sono.
  - Banchine di campagna irregolari (0,8–2,4 m), con una fascia di polvere che sale sul bordo dell'asfalto (tre file di vertici, alfa 0–0,95–0).
  - Pannello «Regola immagine»: aggiunta la saturazione (`GRADE.sat`, nel passaggio finale) e i pulsanti «Stile Guido» e «Stile film» (`GRADE_FILM`: meno saturazione, viraggio e contrasto più forti, più vignettatura e grana).
- **Finestre incassate (v240).**
  - `glassWin` (02) registra in `canvas.__w` ogni vetro che disegna. In 14, `window.__facWin[kind]` fonde i vetri a più ante in una finestra e scarta i doppioni, ottenendo per ogni texture di facciata la posizione e la misura di ogni finestra (frazioni della texture).
  - `FACS` porta anche il tipo di facciata. In 14e ogni finestra riceve una cornice in pietra già pronta per la sua misura (`frameGeo`: spalle, architrave, davanzale, senza le facce contro il muro), che sporge di 14 cm e proietta ombre vere.
  - Una `InstancedMesh` per misura e per mattonella, con origine al centro della mattonella e sfera di ingombro di 320 m, così le mattonelle fuori vista si scartano. Al massimo 3500 cornici per mattonella; con la qualità bassa niente cornici.
  - Nei materiali di facciata (`weather`, 14) la texture fa da maschera dei vani scuri: il bordo sopra e a sinistra del vano si scurisce e la spalla sotto si schiarisce.
- **Niente oggetti in strada, marciapiedi, città meno piatta (v239).**
  - Semafori (14): gli incroci non sono sempre ad angolo retto. Se un palo cade in una carreggiata (più 0,6 m) lo si sposta verso l'esterno a passi di 0,6 m, fino a 8,4 m; se è ancora in strada il palo non c'è.
  - Controllo in prova su quattro zone di città: l'arredo a istanze e i vertici fra 0,5 e 2,4 m sopra la carreggiata (esclusi veicoli, pedoni e decalcomanie). Fuori dai pedoni che attraversano non restano oggetti in strada.
  - Marciapiedi: cordolo in pietra scura (`curbM`, fascia di 20 cm in testa e faccia verso la strada). Verso le case niente gradino: una rampa di 1,8 m scende al livello del terreno.
  - Facciate (14e, da `FACS`): davanzale in pietra sotto ogni finestra e architrave sopra (a istanze); le fioriere stanno sul davanzale.
  - Luce di giorno: cielo più profondo (`top 0x3d6fbf`, `mid 0x8db4df`), sole 1,9, luce del cielo 0,5 (prima 1,6 e 0,62), sole più basso (`SUNOFF` −74,70,48), luce emisferica più azzurra in alto e più calda dal suolo.
- **Riflessi notturni che seguono i lampioni (v238).**
  - `NENV` (14f): di notte l'ambiente riflesso (`scene.environment`) è una mappa a cubo 32 px ridisegnata 3 volte al secondo attorno all'auto: cielo molto scuro (sRGB) più una macchia calda per ogni lampione o lampada sospesa entro 45/35 m e una colorata per ogni neon entro 30 m, nella direzione vera. La x è specchiata, perché three.js ribalta le mappe a cubo.
  - 10 usa `window.__nEnv` al posto del cubo notturno fisso.
  - Di notte il trasparente delle vernici (`__CCM`) passa a `clearcoatRoughness` 0,32, così il riflesso puntiforme della luna non sembra un lampione fisso.
- **Dettagli di città, riflessi delle auto, onde, gocce (v237).**
  - Riflessi delle luci delle auto sull'asfalto bagnato: `carStreakM` (04), strisce bianche sotto i fari e rosse sotto i fanali posteriori (colore per istanza), dentro `CARBEAM` entro 60 m; intensità `STREAKK`.
  - Facciate: il costruttore in 14 registra in `FACS` le facciate con portoni (12 valori per facciata: estremi, inizio, piano terra, cima, passo della texture, centro, seme). In 14e le fioriere vanno sotto le finestre (alla quota del davanzale ricavata dalla texture: righe a 0,125 e 0,625 del passo verticale, colonne a 0,25 e 0,75 di quello orizzontale); i condizionatori fra una finestra e l'altra. Tutto a istanze.
  - Strada vissuta (14e): tombini (in città), rattoppi d'asfalto e segni di frenata prima degli incroci. Sono decalcomanie a terra con un atlante unico 512×128, lontane dagli incroci.
  - Onde a riva: nello shader dei laghi e del mare, strisce di schiuma che avanzano verso la riva (`sin(sd·k − t·v)`), più larghe al mare.
  - Gocce sul parabrezza nell'abitacolo 3D (auto con tergicristalli disegnati e senza abitacolo fotografico): tela trasparente dentro il vetro (06, `wrain`), gocce e passaggio dei tergicristalli in `wrainTick` (10).
  - Targhe delle vie: 0,75 m oltre lo spigolo.
  - Provata e tolta: la neve sul terreno in pianura e collina. Sul terreno lontano usciva a triangoli netti e su quello vicino non si applicava; d'inverno restano neve in montagna e tetti innevati sopra i 430 m.
- **Targhe delle vie sui muri (v236).** In 14e niente più paletti: per ogni via che arriva a un incrocio si scende dall'incrocio (da `w/2+2` fino a 18 m) e si cerca il primo muro di fianco con `__simb.nearB`, prima a destra e poi a sinistra. La targa (1×0,25 m, una sola faccia verso la strada) si mura lì a 3 m, parallela alla via; senza una casa vicina la targa non c'è. Le mesh delle targhe hanno `userData.topo`.
- **Bagliore anche sui telefoni (v235).** `BLOOM.ok` non esclude più i telefoni (solo WebGL1 e mondo leggero); sui telefoni è spento finché non si spunta la casella (`CFG.bloom===true`), e la qualità automatica lo toglie dal gradino 3.
- **Niente grana senza bagliore (v234).** Il livello CSS usato quando il bagliore è spento (telefoni, computer lenti) mostrava la grana come una trama grossa e tremolante («televisore senza segnale»): ora fa solo la vignettatura. La grana resta nel passaggio del bagliore, dove è per pixel e finissima.
- **Riflessi, pioggia nei fasci, controluce (v233).**
  - Riflessi dei lampioni sull'asfalto bagnato: in 14 (`furniture`) una `InstancedMesh` di strisce per mattonella; lo shader allunga ogni striscia dal piede del lampione verso la telecamera (nessun lavoro per fotogramma). Intensità `STREAKK` (04) = livello notte × `PUD` × 1,5.
  - `RAINL` (14f): 700 gocce luminose (`LineSegments` con colori per vertice, additive) nei coni dei 4 lampioni o lampade sospese più vicini, con la pioggia di notte. Non c'è su telefoni e computer leggeri.
  - `GLARE` (14f, casella «Bagliore controluce»):
    - sole basso (<29°) davanti: alone che usa la profondità, così palazzi e colline lo coprono, e 5 riflessi dell'obiettivo sulla linea sole-centro;
    - i riflessi si spengono se il sole è coperto, con un controllo ogni 0,2 s lungo la sua direzione (terreno, palazzi solo sotto i 22 m dal suolo);
    - di notte, fari delle auto che vengono incontro entro 90 m: alone con striscia orizzontale, coperto anch'esso dagli ostacoli.
  - Luci vere (`CITYL`) più deboli: più luci vicine si sommavano e sbiancavano le facciate.
- **Luce, ombre e aspetto da film (v232).**
  - Ombre: `shadowSnap()` (10) sposta l'area delle ombre a passi di un texel e calcola `normalBias=0,55×texel`, `bias=-0,00025` (la qualità automatica cambia mappa e area); in velocità (>50 km/h) la mappa si aggiorna a ogni fotogramma (13).
  - Notte: finestre con tinte e intensità diverse (`winCol` in 14); quarta famiglia di neon «guasta» (`NEON.ms[3]`, ~9% delle insegne, sfarfallii con `_rnd`, non col generatore a seme). `js/14f_luci.js`: `CITYL`, 4 (6 in alta qualità) `PointLight` fisse che si spostano su lampioni (`T.lampP`), neon (`T.neon`) e lampade sospese (`T.hangL`) più vicini; numero deciso all'avvio, assenti su telefoni e computer leggeri.
  - Fasci di luce: `VOLGEO`/`volMat` (04), coni additivi senza scrittura nella profondità, sfumati verso fondo, bordi (angolo di vista) e distanza. Lampioni (14, 14e), fari del traffico entro 55/80 m e fari propri (`CARBEAM`). Intensità `VOLK = livello notte × VOLW × 0,55`; `VOLW` dal meteo (10): sereno 0,28, pioggia fino a 1, nebbia 1,3. `QG.volT` (-1 spenti, 0 solo i propri fari, 1 vicini, 2 lontani) dalla qualità automatica; casella «Fasci di luce nell'aria». Di notte la nebbia si avvicina un po' (di più con la pioggia).
  - Pozzanghere: `puddleHook` (02) su `roadMat` e sulle strade del mondo; chiazze da rumore in coordinate del mondo, `PUD.value = rk`.
  - Aspetto da film: `GRADE` (01, salvato in `sim_grade`), pannello «Regola immagine» (F7 o menu Grafica). L'esposizione vale sempre; viraggio, contrasto a S, vignettatura e grana sono nell'ultimo passaggio del bagliore (`mCo`); senza bagliore vignettatura e grana sono un livello CSS. Il tone mapping resta uno solo, nei materiali; le ombre del ritocco fisso virano al petrolio.
  - Prestazioni: obiettivo della qualità automatica 30 fps sui telefoni (prima 45); la prova prestazioni prova anche senza ombre, bagliore e fasci, e ordina gli effetti per peso. `undetail` libera anche le geometrie di punti e linee (aloni dei lampioni).
- **Cavi e lampade sospese (v231).** Nelle vie strette (larghe fino a 9,5 m) entro metà raggio dal centro delle città, ogni 24 m un cavo teso fra le due facciate (con la sua catenaria) e una lampada a metà, accesa di notte; lontano dagli incroci. In 14e, per mattonella: una `LineSegments` per i cavi e due `InstancedMesh` (paralume, lampadina). Nota per chi lavora sulle prestazioni: le auto in sosta sono già disegnate a istanze oltre i 14 m (`CARLOD` in 04) e gli oggetti statici sono già fusi per materiale (`FUSE` in 14, anche fuori dalle mattonelle per riquadri di 2 km): una fusione aggiuntiva dei gruppi peggiora le cose.
- **Targhe delle vie e numeri civici (v230).** `js/14e_toponomastica.js` (`TOPO`), chiamato dal costruttore dei palazzi in 14 (`window.__toponimi(T,DOORS,SP,x0,z0)`): agli incroci di città (vertici comuni fra vie con nomi diversi) una targa in marmo con scritta nera su paletto all'angolo, a due facce; accanto ai portoni del piano terra (al centro di ogni tessera di 8 m, registrati in `DOORS`) il numero civico in smalto blu, dispari a sinistra e pari a destra, crescente lungo la via; niente numeri sulle vetrine dei negozi. Atlante unico dei numeri 1–399; un atlante dei nomi per mattonella.
- **Partenza dalla strada (v229).** In tutti gli scenari (città, via scelta, itinerari) l'auto parte accostata al bordo destro di una strada locale, lontano dagli incroci, mai sopra gli stalli blu delle auto in sosta né su strade troppo strette o private; `parkStart` non si usa più. Se non c'è un tratto ideale, comunque sul bordo della strada più vicina.
- **Rifiniture centri commerciali (v228).** Il piazzale è un piano carrabile (`NW.decks`) alla quota della lastra; il terreno sotto resta 23 cm più basso (niente sfarfallio). Tolto il pilastro della pensilina davanti alla rampa; piano interrato più scuro.
- **Grandi centri commerciali (v227).** Un solo centro per città (`malls()` in 14, `M.big`), molto più grande: galleria 150×70×15 m con ingresso vetrato, negozi d'àncora, piazzale 184×156 m con ~70 auto e lampioni, viali d'accesso dalla strada; piano −1 di 148×66 m con rampa e auto in movimento. Il disegno è tutto in `js/14d_autorimesse.js`; il vecchio disegno in `fringe()` resta solo per centri non `big`. I piccoli supermercati nei lotti compaiono solo a più di 3,5 km da un centro commerciale e di rado (prima ce n'erano tanti vicini).
- **Menu e mappa (v226).** Scelta dell'auto leggibile sulle schede chiare (testo scuro). Sulla mappa i centri commerciali con parcheggio sotterraneo ("P" blu e nome).
- **Parcheggi sotterranei dei centri commerciali (v225).** Più centri commerciali (ricerca del posto più tollerante: 8 in tutto, lontani dai binari) con piazzale spianato (`NW.flats` in `Hground`). In 03 `NW.decks` (piani carrabili seguiti in `H` quando l'auto è alla loro quota: rampa e piano −1) e `NW.holes` (buchi nel terreno sopra la rampa, usati da `terrain()` in 14). Segmenti di collisione con fascia di quota (`addSeg(...,y0,y1)`; in 09 si ignorano se l'auto è fuori fascia): i muri del capannone valgono solo in superficie. `js/14d_autorimesse.js` (`GARAGE`): rampa a doppio senso con portale e cartello "P −1", piano interrato 80×40 m con pilastri, stalli, luci, auto parcheggiate e fino a 3 auto che scendono, girano e risalgono (si fermano davanti al giocatore); `window.__camCeil` tiene la telecamera sotto il soffitto. Tolta la rotazione automatica della vista verso la svolta del navigatore (sembrava una sterzata da sola).
- **Centro prove segreto (v224).** A sud dello svincolo di Valdorna (sito scelto cercando un rettangolo piano di 1,3×0,46 km senza strade, case, acqua né binari). Strade aggiunte in 03 (`PGDEF`, `R.priv`): anello di alta velocità (rettilinei 900 m, curve r 170 m), circuito di guida, piazzale dinamico, strada di servizio e strada d'accesso dallo svincolo (senza archi nel grafo: niente traffico né navigatore, è segreto). `NW.pgIn` tiene fuori alberi e campi. `js/14c_centroprove.js` (`PGRO`): recinzione con pali e rete (ostacolo), cancello con sbarra automatica e garitta, cartelli, hangar, torre di controllo, prototipi camuffati (uno gira sull'anello), coni dello slalom, linea del traguardo e cronometro del giro con record (`sim_pg_best`).
- **Ferrovia (v223).** Anello di 28 km a doppio binario (circolazione a sinistra) con 9 stazioni: Collebruna, Prato Lungo, Casalvento, Valdorna, Porto Calvino, Fontanile, Mulinetto, Lido Serena, Borgofreddo. Tracciato e profilo generati una volta da `tools/ferrovia/genera.js` (A* su griglia di 40 m con costi di pendenza, acqua, case, città e attraversamenti, sconto vicino alle strade per farla correre in parte accanto; curve di raggio fino a 700 m; profilo con passaggi a livello alla quota della strada, ponti sull'autostrada o passaggio sotto) e salvati in `js/02b_ferrovia_dati.js` (`FERR_DATI`). In 03 `NW.rail`/`NW.railNear`: indice spaziale, rilevati e trincee in `Hground`, massicciata percorribile in `H`, edifici e oggetti del paesaggio sopra i binari tolti. Alberi, campi, erba e fiori stanno lontani dai binari. `js/14b_ferrovia.js` (`FERR`): pezzi di 500 m costruiti vicino alla camera (massicciata, traversine, rotaie, pali e fili della linea aerea, ponti con pile), stazioni (banchine 55 cm, pensiline, cartelli blu, fabbricato viaggiatori), 14 passaggi a livello (aste, luci rosse alternate, croci di Sant'Andrea doppie, campanella; chiusi 35 s prima del treno; le aste abbassate sono ostacoli; il traffico si ferma con `window.__lcGap` chiamata dal traffico in 14), 4 treni (modello `hd_train`, due casse che seguono le curve; senza HD casse semplici) con velocità secondo le curve, fermata di 28 s in ogni stazione, tromba ai passaggi a livello, rombo; urto contro le casse vicine. Ferrovia, stazioni e treni sulla mappa.
- **Strade sopraelevate e svincoli all'italiana (v222).** In 03: le carreggiate che si sovrappongono (rampe accanto all'autostrada, innesti) vengono portate alla stessa quota, la strada meno importante si adegua e la correzione sfuma in 40 m; prima c'erano gradini di 1–2,5 m che facevano "cadere" l'auto (test automatico `vdrive`: da 46 a 4 casi, residui sono artefatti del test). Rampe `Uscita…`/`Ingresso…` ridisegnate (`R.acc`): corsia di accelerazione/decelerazione affiancata alla carreggiata, raccordo di 55 m, curva a S verso il cavalcavia; nodi del grafo invariati (`R.imap`). Segni esistenti dello svincolo (margine tratteggiato, zebrature) si applicano da soli. Pannelli distanziometrici 300/200/100 m prima delle uscite (`DISTZ` in 12). Grattacielo della capitale in `SIMB`. Vigne per stagione (colori al momento della costruzione della mattonella). Acqua: riflesso Fresnel del cielo e scia del sole nello shader delle onde (`WNIGHT`).
- **Più bello da guardare (v221).** Ombre del sole vicine (`SHON` in 01, raggio 45 m; si tolgono da Impostazioni, `#cfgSh`, con ricarica) e bagliore delle luci (`BLOOM` in fondo a 01: render target multisample, soglia, sfocatura a 1/4, composizione; spento su mobile, in LIGHT e da `AUTOQ.lvl>=3`; `#cfgBloom`). Notte meno piatta: ambiente più basso, luci più contrastate. Asfalto bagnato anche sulle strade del mondo (`window.__roadMats`, ruvidezza e riflesso con `RK` in `applyEnv`). Monumenti simbolo `SIMB` in 12 (faro con fascio rotante a Porto Calvino, ruota panoramica a Lido Serena, castello a Castellago, terme fumanti a San Rocco, torre civica a Montecastro): posto cercato all'avvio lontano da case/strade/acqua/piazze, collisioni con `NWT.addDyn`. Fiori di campo `FIORI` in 12 (Points per celle di 12 m attorno alla camera, colori per stagione, fuori città). Neve sui tetti d'inverno sopra i ~450 m (`SNOWR`, hook sui materiali dei tetti). Modalità cartolina `CART` (in pausa, dopo 25 s di inattività, inquadrature che ruotano) e filtri foto `PFLT` (pellicola '70, B/N, Polaroid con cornice). HUD desktop ridotto a auto, km e carburante.
- **Riprendi e notte più viva (v220).**
  - Menu durante la guida: pulsante «▶ Riprendi la guida» (`hideMenu` in `11`), anche con Esc: si torna dove si era, senza ricominciare.
  - Lampioni (`furniture` in `14`): chiazze di luce più larghe (7,2 m) e luminose con un gradiente più marcato, alone attorno alla lampada (`lampGlowM`, un `Points` per mattonella).
  - Semafori: lampade e aloni senza nebbia né tone mapping, aloni più grandi (2,6 m), colori più pieni.
  - Insegne al neon (`NEON`): tre famiglie con ritmi e tinte diversi (`NEON.ms`), assegnate per posizione; il neon si accende anche su metà di bar, pub, ristoranti, gelaterie, pasticcerie e negozi di moda.
  - Suoni della città (`AMB` in `07`): di sera la città resta viva (`cact`); nuovi suoni: voci e risate dai locali (`chatter`), musica attutita da un bar (`barMusic`), saracinesche (`shutter`); eventi più frequenti in città.
- **Notte, parcheggi, anteprima, pioggia in abitacolo (v219).**
  - Fasci dei fari (`beams` in `TRF`): un `InstancedMesh` di chiazze additive sull'asfalto davanti alle auto entro 160 m, col buio.
  - `LOTM` in `TRF`: ogni 6-12 s, se c'è un parcheggio fra 40 e 320 m, un'auto esce da uno stallo libero (libero = senza auto ferma, senza aiuola, non lo stallo di partenza) e raggiunge la strada più vicina lungo un arco di Hermite (`arcPos`) con la freccia, poi entra nel traffico (`place`). Ogni tanto un'auto che passa accanto a un parcheggio con posto libero ci entra e resta parcheggiata (`LOTM.pk`, sparisce quando sei lontano). Le auto in manovra hanno `c.lotMove` e il ciclo principale le salta.
  - Strade d'autore: anteprima sulla mappa sotto i riquadri (`ITIN.preview`): la strada, partenza verde, arrivo rosso, lunghezza e comuni.
  - `CABS` in `10`: in abitacolo con la pioggia, fruscio e colpetti delle gocce sul tetto e fruscio del tergicristallo con il tonfo a fine corsa.
- **Traffico più naturale e luci (v218).** In `TRF` (`14`):
  - Curve lungo il tratto: ogni auto guarda avanti (14 m o 2,6 s) e limita la velocità a √(3·R) (circa 3 m/s² laterali, minimo 4,5 m/s): rallenta prima dei tornanti e dei curvoni, non solo agli incroci.
  - Sterzata morbida: la carrozzeria ruota verso la direzione della strada con un po' di inerzia (`c.yaw`, più lenta per i mezzi lunghi), niente scatti ai vertici della polilinea; scatto diretto solo oltre 75° (ricomparse).
  - Luci: prima il traffico di Valdovia non accendeva mai fari e stop (lo faceva solo il vecchio traffico di `10`). Ora col buio, la nebbia o la pioggia fitta fari accesi e luci di posizione; stop accesi quando frena o è fermo al rosso. Aloni (`glow`, un solo `THREE.Points` additivo per tutte le auto entro 700 m) su fari, stop e frecce, così si vedono anche da lontano.
- **Ingressi aperti e strade pulite (v217).** In `14`:
  - `ACCR`/`ACCP`/`nearAcc`: strade di aree di servizio, distributori e piazzole e i loro imbocchi (più le pompe). Il guard rail autostradale (`RAILS.add` con `ground`) si apre per 32 m attorno a ogni imbocco; il guard rail a doppia onda non si mette sulle strade d'accesso né entro 40 m dagli imbocchi.
  - Sotto bosco (`build` del sottobosco): sassi e cespugli non nascono a meno di 1,6 m dal bordo della carreggiata. Erba alta (`WGRASS`, maschera a celle di 2 m): una cella è erba solo se dista più di 1,3 m dal bordo strada, così il filtro lineare non la fa sbordare sull'asfalto.
- **Menu Viaggio e ritocchi (v216).**
  - Una sola scheda «Viaggio» (prima «Modalità di gioco» + «Scenario»): in cima «Come vuoi partire?» (`TK` in fondo a `11`, salvato in `CFG.tripK`). «Scegli tu» mostra modalità, partenza, arrivo, ora, meteo e stagione (`.tkFree`); «Strada d'autore» mostra solo i viaggi pronti (`.tkItin`): si sceglie (`ITIN.sel`, `CFG.itin`) e si parte con Let's go (`ITIN.prep` prepara `RESUME.now`). Ogni strada d'autore ha ora, stagione (`sea`) e tempo sereno suoi; nelle partenze libere `startRun` rimette la stagione scelta nel menu. «Realismo» è passato nella scheda Auto.
  - «Let's go» della schermata iniziale apre il menu; tolto il pulsante «Menu». Niente più voce che descrive la strada d'autore alla partenza (resta una scritta).
  - Cartello «Rallenta» (`#slowW`) più piccolo e in alto, sotto le indicazioni del navigatore.
  - Suoni della natura (`AMB` in `07`): uccelli, grilli, cicale e cani dosati da `natK`, pieni sotto i 5 km/h e spenti sopra i 25.
- **Nuvole senza lilla (v215).** Nel cielo (`skyMat`, stile dipinto) il ventre dei cumuli era un lilla a gradino netto (0,70/0,68/0,86): ora grigio-azzurro mescolato al colore del cielo, che sfuma nella luce (passaggio 0,28-0,66 invece di 0,42-0,50); bordi un po' più morbidi (0,10 invece di 0,045). Stesso ventre grigio-azzurro negli sbuffi disegnati su canvas (`cloudTex`).
- **Giro con tappe, piazze e arredo mobile (v214).**
  - `TAPPE` in `12`: pulsante «Giro con tappe» sulla mappa; in modalità tappe ogni tocco aggiunge una tappa (cerchi numerati e linea tratteggiata). Il navigatore va alla prima (`mapDest(x,z,true)`); all'arrivo (`updateNav` chiama `TAPPE.arrive()`) riparte verso la successiva; all'ultima finisce come un arrivo normale. Un tocco senza modalità tappe azzera il giro. «Cancella giro» toglie tutto.
  - Piazze (`PIAZ`): la ricerca dello spazio libero esclude i parcheggi (`inLot`, con 5 m di margine). Chiave della cache portata a `v2`, così si ricalcolano.
  - Arredo che si sposta se urtato (bidoni, sedie, panchine, ombrelloni…): dalla v188 `PB` divide l'arredo in 9 celle per mattonella e `looseDetach` cercava i vertici solo nella prima, con un contatore sbagliato (`n` diviso per 3): gli oggetti non si staccavano più. Ora `PB` registra per ogni aggiunta cella e posizione (`SEG`, `mc`) e `looseDetach` prende i vertici dalla cella giusta.
- **Città più belle a costo zero (v213).**
  - Lo stile dipinto è l'unico (`PAINT=true` in `01`); tolta la casella dal menu Grafica. Un solo aspetto da curare, meno varianti di shader.
  - Luce cotta nei muri: `quad` (costruzione edifici in `14`) scurisce i vertici in basso e schiarisce quelli in alto (`qSh`, da 0,70 al suolo a 1,06 oltre 11 m, `qGnd` = suolo dell'edificio). Si calcola una volta, nessun costo nel gioco.
  - Tavolozza per città (`CPAL`, per stile del comune: porto, lido, borgo, arte, alpino, capitale, industria, lago, terme); i paesi usano la tavolozza generale `PAL`.
  - Profilo: le case basse a quattro lati con tetto piano (4-20 m, non capitale né industria) prendono il tetto di coppi due volte su tre.
  - Selciato solo vicino alle case (12-34 m invece di 26-58 m): gli spazi larghi diventano prato.
  - Parcheggi grandi (>24 stalli): circa uno stallo su otto è un'aiuola con un albero (`HDT`, tiglio, palma al mare, abete in montagna).
- **Parcheggi aperti e partenza a bordo strada (v212).** In `14`: niente recinto (muretto o guard rail) attorno ai parcheggi (`lots`), e niente transenna «STRADA CHIUSA» (`deadEnds`) dove una strada finisce dentro o a meno di 25 m da un parcheggio (`nearLot`, guarda anche le mattonelle vicine). Partenza: se non c'è un parcheggio (`parkStart`), `fixStart` mette sempre l'auto accostata al bordo destro (`R.w/2-1,25` dal centro) su un tratto piano, lontano almeno 14 m da altre strade (incroci e strisce); anche la partenza da una via (`spawnVia`) è a bordo strada.
- **Vita lontana (v211).** `FARLIFE` in `12`: ogni 2,5-6,5 minuti un aereo di linea passa a 1.700-2.600 m sopra il terreno, a 1-4 km di lato, con la scia (niente scia con pioggia o nebbia; di notte luci di via che lampeggiano; materiali senza nebbia). Traghetto a Castellago: la traversata più corta del lago (500-3.500 m) trovata all'avvio, va e viene a 6 m/s con 20 s di sosta agli approdi, finestre accese la sera. Treni no: in Valdovia non ci sono ferrovie (`NW.J.rails` è vuoto), andrebbero aggiunte nel generatore.
- **Stagioni e notte (v210).**
  - Stagione «Secondo il calendario» (`auto`, ora predefinita): dicembre-febbraio inverno, marzo-maggio primavera, giugno-agosto estate, settembre-novembre autunno (`seaOf` in `11`).
  - `PARTS` in `10`: un solo sistema di particelle attorno alla camera, con tre materiali: lucciole (notti di primavera/estate in campagna, senza pioggia), foglie che cadono (autunno, di giorno, fuori città), neve (inverno, sopra 380 m quando piove: le gocce si nascondono). Usa `_rnd()` all'avvio per non spostare il seme del mondo; il vento viene da `window.__WIND` (esposto da `14`).
  - Cielo (`skyMat` in `01`): di notte stelle che tremolano e la luna, opposta al sole. Dopo le 0:40 le finestre illuminate si abbassano (`facadeMats`).
- **Soste e ricordi (v209).** In `12`:
  - `BELV`: i belvedere sono i punti «alto» e «acqua» di `PCARD.build()` (gli stessi delle vecchie cartoline), con direzione della vista `va` dove il terreno scende di più o c'è acqua; panchina e cartello marrone a lato strada (`prop`). Fermi per 1,6 s entro 70 m: la camera esce dall'auto (`BELV.cam`, chiamata da `updateCamera` in `10`) e fa una lenta panoramica; si riparte accelerando o sterzando. Icona ⛰ sulla mappa.
  - `STOP`: dopo un'ora di guida (tempo di gioco) la radio propone una sosta, poi ogni 45 min. Fermi 4 s vicino alla piazza di un paese o in un'area di servizio autostradale: «pausa caffè» con suono del bar; belvedere e caffè azzerano il conto.
  - `TRIP`: diario di viaggio. Raccoglie il percorso (un punto ogni 40 m), quota massima, belvedere, bandiere nuove, foto (`SHOT.snap`); a fine corsa `endRun` mostra la pagina (canvas 960×600 con la mappa del percorso) sopra il riepilogo, con «Salva il diario nell'album».
- **Valdovia da scoprire (v208).** `EXP` in `12`: griglia di quadrati da 250 m sul mondo, si segnano i 3×3 attorno all'auto ogni secondo (tempo di gioco), salvata in `localStorage` (`sim_exp_<seme>`, bit in base64). Sulla mappa (`mapDraw`) le zone mai viste hanno un velo color carta (`EXP.draw`, una canvas nx×nz ingrandita con bordi sfumati); in basso la percentuale esplorata. `FLAGS`: arrivando entro 140 m dalla piazza di un comune (`__PIAZ`) si raccoglie la sua bandiera (`sim_flags`); l'album (scheda Album) le mostra con `__FLAG.comune` esposto da `14`.
- **Atmosfera (v207).**
  - **Meteo variabile** (`WXV` in `10`, voce «Variabile» del meteo, ora predefinita): lunghi tratti di sereno e ogni tanto qualche minuto di pioggia, con passaggi di 90 s. La pioggia in `applyEnv` è dosata da `RK` (0…1) invece che sì/no: cielo, nebbia, sole, asfalto bagnato, gocce e rumore della pioggia sfumano. `WX` resta 'rain'/'clear' per il resto del codice (tergicristalli, fari) e cambia a `RK`>0,35. Con meteo fisso `RK` vale 0 o 1 come prima.
  - **Guido Radio parla** (`DJB` in `12`): dopo un jingle lo speaker dice ora e meteo, o una notizia inventata del comune più vicino (per stile: capitale, porto, lido, lago, borgo, alpino, terme, industria, arte, paese), senza ripetersi. Avvisa anche quando sta per piovere. Le battute su multe e vigili sono state addolcite.
- **Strade d'autore (v206).** `ITIN` in fondo a `11`: viaggi pronti su strade con un nome (Litoranea, Strada del Lago, Passo del Gallo, Strada delle Malghe, Strada dei Colli, Panoramica Ovest). `ends()` trova i due capi (estremità non condivise fra i tratti, le più lontane; verso scelto con `from` o `up`), `start()` usa `RESUME.now` per partire dal primo capo con l'ora `clk`, `go()` (chiamato da `startDrive`) traccia il percorso con `mapDest` fino all'altro capo. Riquadri nel menu, scheda Modalità (`#itinList`). All'arrivo il riepilogo dice «Viaggio completato».
- **Avvio più rapido (v205).** La ricerca delle piazze (`PIAZ` in `14`) dà sempre lo stesso risultato per lo stesso mondo: la prima volta si calcola e si salva in `localStorage` (`sim_piaz_<seme>_…`, con le chiese aggiunte ai landmark), poi si rilegge. Avvio di `14` da 3,9 a 2,2 s nel banco di prova. Non usa `Math.random`, quindi saltarla non sposta il resto del mondo. Precalcolare la geometria del mondo in file invece è stato scartato: i download diventerebbero centinaia di MB, peggio per i computer lenti.
- **Nuova rotta: Guido è un viaggio rilassante (v204).** Tolti gara, consegne a tempo, giro dell'anello, taxi, carriera, polizia, eventi (mercato/incidente), auto fantasma, punti patente e multe. In `12` restano oggetti vuoti con gli stessi nomi (`CH`, `CAR`, `JOB`, `POL`, `EVT`, `chStart`, `chTick`…), così le chiamate sparse non vanno toccate; in `11` `opp`/`makeOpponent`/`updateOpp` e `ghost`/`startGhost`/`updateGhost` sono vuoti. `penalty` dà solo un avviso.
  - Modalità rimaste: **Guida libera** e **In viaggio** (`nav`). Taxi e furgone (`mission`) non sono più guidabili.
  - Il mondo di riserva (città a griglia di `02`/`05`, ~30.000 oggetti) viene **tolto dalla scena** a fine avvio, non solo nascosto: three.js aggiornava a ogni fotogramma anche le matrici degli oggetti invisibili. Memoria −80 MB, ciclo −20% circa.
  - Avvio: «Let's go» porta subito in strada (riprende da dove eri, altrimenti da casa); «Menu» (o Esc) apre il menu. Il peso del mondo la prima volta lo sceglie Guido senza chiedere (`WQ.start`: se serve più leggero imposta e ricarica).
- **Prova prestazioni (v203).** Riga «Qualità automatica al minimo» (porta `AUTOQ.lvl` all'ultimo gradino, `restore` lo rimette). L'intestazione mostra versione, peso del mondo e livello auto `n/max`. Nota: su schede con vsync gli fps escono a gradini (15 / 20 / 30 = 60/4, 60/3, 60/2): un miglioramento si vede solo quando supera il gradino.
- **Laptop con HD 4000 in Ultraleggero (v202).** Prova reale: 15 fps, processore 38 ms su 67 → ora il limite è la scheda video; risoluzione 50% o vista 600 m +33% ciascuna, tutto ridotto 30 fps. Seconda tabella: disegno 27 ms, fisica 8 ms.
  - Fisica: `collide` scorreva a ogni passo i ~1200 ostacoli della vecchia mappa (4 volte, una per cerchio dell'auto). Ora c'è il riquadro che li contiene (`obsBox`): fuori da lì si saltano.
  - Qualità automatica: tre gradini in più per schede lente: risoluzione 0,5 → 0,44 e `QG.viewK` 0,8 → 0,5 (nebbia più vicina in `applyEnv`; oltre `fog.far` zone e terreno lontano `far` non si disegnano, in `cullTiles`). Cambiando `viewK` si richiama `applyEnv(true)`.
  - `PT`: il primo tratto non conta (il cronometro partiva da zero: ~2900 ms falsi su «abitacolo e misure»).
- **Peso del mondo (v199): Completo, Leggero, Ultraleggero.** Grafica → «Peso del mondo» (`CFG.light`, `CFG.ultra`; `LIGHT`, `ULTRA`, `LIGK` in `01`), si applica ricaricando.
  - Ultraleggero: `LIGK=0` (niente auto parcheggiate in strada e nei parcheggi), niente carcasse, auto in panne o di traverso, ambulanze e pompieri di sosta, niente persone ferme alle fermate o che scendono dal bus, traffico spento (`target()` 0, `spawnNear`/`spawnAt` escono), passanti 0, polizia (`POL.onInfr/spawn`) e incidenti/mercati (`EVT.tick`) spenti, niente offerta Taxi nei lavori, modi Gara e Taxi nascosti; passi di arredo `city`, `infill`, `dehors`, `life` tolti da `VXS`. Alberi ed erba restano. Parcheggio di partenza: comandi −28%, triangoli −61%; guida in città: JavaScript per fotogramma −30/50%.
  - Fisica: sotto i 25 fps passo a 120 Hz invece di 240 (vale per tutti).
  - Proposta automatica (`WQ` in fondo a `11`): al primo arrivo nel menu, nome della scheda video (`weakGpu`), prova di disegno di 500 oggetti in un riquadro invisibile (`bench`, mediana di 12 disegni con lettura di un pixel) e fps dell'ultima guida (`localStorage.sim_fps`). Ultraleggero se prova > 40 ms, o scheda debole e > 25 ms, o ultima guida < 10 fps; Leggero se prova > 20 ms, scheda debole, ultima guida < 20 fps, ≤ 2 processori o ≤ 4 GB. Chiede una volta sola (`CFG.weightAsked`). In guida, media fps ogni minuto: sotto 12 propone una volta l'Ultraleggero con un avviso. `window.__wq` mostra i valori misurati. Soglie da tarare con le prove reali.
- **Dove va il tempo (v198, `PT` in `01`).** Segnaposti `PT.m('nome')` lungo `loop` (13): fisica, traffico e passanti, cruscotto, camera e audio, specchietti, livelli delle auto, mappa, erba e materiali, disegno della scena… Attivi solo durante la misura di «Com'è ora» della prova prestazioni, che mostra una seconda tabella in ms per fotogramma sul computer di chi gioca. `window.__PT.start()/stop()` per i test.
- **Specchietti più leggeri e gruppi vuoti (v197).** `renderBufferDirect` è avvolto (in `01`): i gruppi (`InstancedMesh`) con `count===0` non partono più come comandi; nello specchietto (`rearCam`) non si disegnano i gruppi con `userData.mirOff` (auto parcheggiate oltre ~90 m, prato, passanti lontani `PGI`). Gli specchietti si aggiornano ogni `QG.mir*3` fotogrammi invece di `*2`. Specchietto: da ~34 a ~19 comandi per fotogramma in media.
- **Modalità leggera (v197, `CFG.light`, `LIGHT`/`LIGK` in `01`).** Voce in Grafica, si applica ricaricando. `RAD` 2 (25 zone invece di 49), nebbia ≤ 0,66, auto parcheggiate (strade e parcheggi) ×0,5, traffico ×0,6, passanti ×0,5; risoluzione e materiali invariati. Parcheggio di partenza: comandi ~660 → ~580, triangoli delle auto ~720k → ~410k.
- **Zone nascoste dai palazzi (v196, `OCC` in `14`).** Solo in città: sagoma a 360° (720 settori) dei palazzi entro 280 m, da `NW.J.blds` (pianta, quota, altezza), solo di zone già costruite. Per settore: la tangente d'altezza più coprente e la sua distanza (pareti alla distanza maggiore, solo settori coperti per intero). Una zona è nascosta se in tutti i settori che occupa (±1,5°) sta oltre l'ostacolo e sotto la sua altezza (`occTop`: cima reale dei pezzi della zona). Si ricalcola ogni 1,5 m di spostamento (~0,5 ms). In `cullTiles` una zona nascosta conta come fuori inquadratura (gli specchietti non sono toccati). `window.__noOcc=true` la spegne; `window.__occ` dà i conti; `NWT.cull()` rifà subito la scelta (per i test).
  - Verifica: 6 punti di città, abitacolo ed esterna, stessa immagine con e senza: al massimo 6 pixel diversi su un milione (fili di un pixel). Comandi di disegno in città da ~665 a ~485.
- **Oggetti ripetuti (v196, misura).** Su ~620 comandi solo ~90 ridisegnano lo stesso oggetto, quasi tutti già gruppi (uno per zona): l'instancing aggiuntivo varrebbe ~50 comandi; non fatto.
- **Auto nei parcheggi (v195).** Entro 14 m le auto parcheggiate usano il modello completo (~15 pezzi col materiale fisico, a tutto schermo): nei parcheggi sono il costo maggiore. La qualità automatica ora moltiplica le distanze del modello completo, dell'intermedio e del traffico per `QG.carK` (1 → 0,25 negli ultimi gradini). Nel parcheggio di partenza, all'ultimo gradino: comandi delle auto da ~230 a ~130 per fotogramma.
- **Programmi grafici (v194): la causa vera degli scatti in guida.** Ogni combinazione di impostazioni di un materiale è un programma da compilare, e ogni compilazione blocca per decine di ms (fino a secondi su schede vecchie). Erano ~455, con ~30 nuovi ogni 500 m di guida; le combinazioni vere di materiale erano 134. I doppioni venivano da tre impostazioni globali che cambiavano da un disegno all'altro:
  - specchietti: `MIRROR_RT` in codifica lineare invece che sRGB → ogni materiale visto nello specchietto compilato due volte. Ora `sRGBEncoding`;
  - faro (`headSpot`) figlio dell'auto: con l'auto nascosta (specchietti, abitacolo fotografico) spariva dal conto delle luci. Ora resta figlio della scena e si sposta a mano;
  - ombre del sole: `SHSWEEP` (v174) le spegneva anche al sole, la qualità automatica (v188) le riaccendeva: tira e molla continuo. Ora il sole non fa ombra e `shadowMap.enabled=false`, com'è il gioco dalla v174; `SHSWEEP` salta le luci.
  - Regola: niente che cambi numero di luci, codifica dell'uscita o ombre mentre si gioca. Per controllare: `renderer.info.programs.length` (ora ~150, quasi fermo guidando).
  - Risultato (guida simulata in città, profilatore): compilazioni da ~3 s a ~0,07 s su 25 s; JavaScript per fotogramma da ~100 a ~25 ms.
- **Meno lavoro per fotogramma (v192).** Misura di riferimento: Valdorna, abitacolo, finestra piccola, profilatore di Chrome.
  - Auto oltre ~90 m (`carLodCollapse` in `04`): da ~10 parti per modello a 4 (carrozzeria, ombra, «resto» con colori medi nei vertici, fanali con emissione per vertice). `window.__lodR=3` forza il livello lontano per controllarne l'aspetto.
  - Persone animate ferme dei quartieri (pensiline): ~350 ossa ciascuna; oltre 110 m nascoste (`userData.away`), tra 45 e 110 m animazione a un terzo dei fotogrammi.
  - Cartelli e pubblicità dei monumenti con texture propria (`FARC` in `01`): solo entro ~110 volte il raggio.
  - Risultato: comandi di disegno da ~815 a ~655 per fotogramma; JavaScript da ~30 a ~22 ms per fotogramma (motore 3D da 22 a 13 ms).
- **Sigla (v189).** Volume proprio (`CFG.mvol`, «Musica dei menu» in Audio), non più quello dell'autoradio; nei menu al 50%. Ogni tocco o tasto con filmato o menu a schermo la fa ripartire se è ferma (i browser bloccano l'audio prima del primo gesto); se il file dà errore si ricrea.
- **Prestazioni su schede deboli (v188).**
  - Misuratore: riga «processore X ms su Y» (`PERF.begin/end` attorno al ciclo): se il fotogramma dura molto più del lavoro del processore, il limite è la scheda video.
  - Qualità automatica: scartava i fotogrammi oltre 250 ms, quindi a 2 fps non scendeva più; ora conta fino a 1,5 s. Gradini nuovi: arredo lontano (`QG.propD`, 380→160 m), ombre ricalcolate ogni 2→4 fotogrammi (`QG.shE`), specchietti più corti (`rearCam.far` 200→80 m); l'ultimo gradino spegne le ombre del sole.
  - Arredo (`PB` di VX) diviso in 9 riquadri per zona (`meshes()`, `userData.small`): ognuno si disegna solo entro `QG.propD` (`cullTiles`). In città: da 1,77 a 1,37 milioni di triangoli.
  - Prova prestazioni (`BENCH` in `10`, Grafica → Prova prestazioni): aspetta che la zona sia caricata (al massimo 30 s, v190; un messaggio dice sempre a che punto è), tiene ferma l'auto e misura 7 configurazioni per 5 s ciascuna, poi mostra una tabella.
- **Traffico.** L'altezza delle auto si cerca alla quota dell'auto stessa (`NW.yh` = quota della strada dell'auto), fino a 1,2 km dal giocatore; le ruote dei modelli completi girano entro 160 m.
- **Sorgenti molto compatti.** Il codice è scritto fitto, spesso più istruzioni per riga. Per le modifiche puntuali conviene cercare con `grep -n` e usare sostituzioni precise piuttosto che riformattare: un riformattatore automatico cambierebbe migliaia di righe e renderebbe illeggibile la storia.

---

## 10. Strumenti di controllo

- **Misuratore di prestazioni**: menu → Grafica → casella delle prestazioni. Mostra scheda video, fps, livello di qualità automatica, chiamate di disegno, triangoli e gli scatti più lunghi.
- **Console**: `window.__sim` espone gli oggetti principali (`pl`, `scene`, `camera`, `NW`, `NWT`, `PHYS`, `cars`…), e `__sim.env('night')` cambia l'ora (`day`, `sunset`, `night`, `cycle`). Altri accessi: `__setCar('hellcat')`, `__home`, `__cine`, `__cru` (regolatore), `__hapt` (vibrazione). `__sim.step(dt)` fa avanzare comandi e fisica a mano, utile per provare la guida in modo ripetibile.
- **Seme del mondo di riserva**: aggiungere `#w12345` all'indirizzo.
- **Azzerare tutto**: in DevTools → Application → Storage → *Clear site data*. Le chiavi salvate iniziano con `sim_` (impostazioni `sim_cfg`, comandi `sim_ctrl`, assetti `sim_tune`, carriera `sim_career`, record `sim_rec_*`, classifiche `sim_lb_*`…); foto e clip stanno in IndexedDB (`guido_album`).

---

## 11. Regole di casa

- Tutto in **italiano**: testi del gioco, commenti, messaggi di commit.
- Stile **sobrio**, "meno giochino e più serio".
- **Fluido senza impostazioni**: l'utente non deve mai dover regolare nulla per giocare bene.
- **Niente marchi reali**, niente servizi a pagamento, niente API con costi possibili.
- **Gratis e senza pubblicità**; per le donazioni un solo link discreto "Supporta Guido !".
- In fondo, sempre la firma **© 2026, Hopthop Studio**.
