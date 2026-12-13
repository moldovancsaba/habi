# Habi

## KIDEX source instrument publication

Original KIDEX Rapid 12 and Full 50 content remains pinned and digest-stable. Draft copies are available to Conductors, while publication fails closed until four approval records are backed by evidence: usage rights, intended population, consent basis, and scoring parity. The current gate states are recorded in [the governance registry](src/lib/content/kidex-instrument-governance-v1.json); no approval is inferred. See [architecture](docs/architecture.md), [HLD](docs/design/high-level-design.md), [LLD](docs/design/low-level-design.md), and the [user guide](docs/user-guide.md).

Conductor activation, recovery and owner-input gates are documented in the [KIDEX Conductor operations runbook](docs/runbooks/kidex-conductor.md).

A **Habi** repository tartalmazza a production alkalmazás forrását, amely a [habigoal.com](https://habigoal.com) címen fut. A `prototype/habi` könyvtár a különálló Prototype workspace review-prototípusa, nem a production forrás. A könyvtárnév megkülönbözteti a checkoutokat; a GitHub repository neve `habi` marad.

A lokális és Production Node.js runtime **24.x**. A `main` push után a GitHub Actions fut; Vercel Git auto-deploy a `main` ágra le van tiltva. Production kiadás kizárólag a sikeres, azonos commit-SHA-ra futott `CI / web` után indítható a `npm run release:production` paranccsal. Részletek: [deployment eljárás](docs/deployment.md#versioned-application-release-procedure-v020).

A fejlesztői átadás és a [2026. december 13-i aktuális állapot](docs/current-status.md) tartalmazza a production, forráskód, board és acceptance állapotát. A változások és kiadási állítások összefoglalója a [CHANGELOG.md](CHANGELOG.md), a Production source [GitHub Release v0.2.57](https://github.com/moldovancsaba/habi/releases/tag/v0.2.57) és [verziózott kiadási rekordja](docs/releases/v0.2.57.md); a részletes telepítési bizonyíték a [deployment naplóban](docs/deployment.md) található.

## Állapot

Az aktuális production- és board-állapotot a [státuszjelentés](docs/current-status.md) vezeti. A jelenlegi Production alkalmazásforrás **0.2.57** (pre-1.0, belső/repository release marker; npm csomagként nem publikált), READY deployment `dpl_543x8ppKvQKPEsLgYpwxqsJ6cYxs`, source `004679a696017a94ae6b6a60f638822cba6e1afb`, exact-SHA CI passed. A 0.2.57 kizárólag a MongoDB Node driver biztonsági frissítése (7.7.0 → 7.9.1); alkalmazáskód, API-szerződés és migráció nem változott. Migration 033 is applied through the authenticated Admin bootstrap; migration 032 updated the idempotency strict validator. A `conductor.kidex_surveys` és a `coach.kidex_assignments` Productionben aktív, mindkettő revision 2; a KIDEX kérdőívtár betölt, saját piszkozat létrehozása elérhető. A migration pontos `_habi_migrations` checksumát az Admin UI továbbra sem mutatja. A coach-hozzárendelés létrehozását és a sportolói KIDEX olvasást/írást a v0.2.55 policy gate blokkolja, amíg a controller és retention szabályzat nincs jóváhagyva; visszavonás elérhető marad. Nincs sportolói hozzárendelés vagy assessment adat. A Superadmin és a KIDEX Conductor külön jogosultság.

A kiválasztott termékcím [habigoal.com](https://habigoal.com); a `www` cím erre irányít át. A gyökéroldal a játékos/szülő/edző Habi-munkaterületre vezet, az adminisztráció címe [habigoal.com/admin](https://habigoal.com/admin). A szerepkör-hozzárendelés DoneIsBetter adminengedélyhez kötött meghívással és a meghívott ellenőrzött SSO-identitásának claimjével működik. A production tenant azonosítója `habi`, adatbázisa `habi`; a régi naplóadatok migrációja nem szükséges. A Habi worker a Macről HTTPS-en hívja a Habi API-t és a megosztott chatbot API-t; a production beszélgetések a `text_chat_hu` magyar nyelvű útvonalat használják. A helyi szintetikus mód Ollamával működik. Lásd a [felhasználói útmutatót](docs/user-guide.md), az [ellenőrzési naplót](docs/verification.md) és a [telepítési állapotot](docs/deployment.md).

- a játékos napi állapotjelzése, a válaszok mentése, az idempotens újrapróbálás és a változatlan lezárt visszajelzés;
- a szülői és edzői megfigyelések külön rögzítővel és forrásmegjelöléssel;
- az edzői megfigyelés szülői láthatósága kizárólag az adott revision külön publikálása után;
- a szerepkör szerinti láthatóság, az aláírt lapozókurzor és a tenantok közötti hozzáférés megtagadása (korábbi ellenőrzött alap);
- edzői tervjavaslat, szülői/játékosi elfogadás és vállalt tervhez kapcsolt utánkövetés;
- tartós szülői kérdés/thread/job; a Mac worker a konfigurált AI-szolgáltatással dolgozik, internet/API/AI függőséghibánál késleltetetten újrapróbálja a jobot, bizonyíték nélküli választ pedig `no_evidence` állapotban tart;
- szerepkör szerinti áttekintés, napló, állapotjelzés, beszélgetés, metróvonalas idővonal, riport-/terv- és felmérésfelület, valamint kereshető Tudástár;
- verziózott edzői anyag és pontos verzió publikálása;
- PDF chunk-feltöltés GridFS karanténba, ClamAV-vizsgálat, kézi extraction és coach-review; ellenőrzött extractionből forrásolt kérés az AI-worker felé, állapotkövetéssel.
- Verziózott játékosi gyakorlatkönyvtár; a játékos visszajelzése újratölthető, saját diary rekordként mentődik.
- Feladatok és visszajelzések a natív, szerepkörös munkaterületen: elfogadható/elutasítható edzői feladatok, mentett utánkövetés és feladathoz rendelt visszajelzési előzmény. Edzői kérdőív-PDF feltöltése, mérési adatok kézi rögzítése és jóváhagyása.
- KIDEX Conductor survey könyvtár: saját piszkozatok, Rapid 12/Full 50 másolatok, kérdésszerkesztés, review-beküldés, immutable verziópublikálás és archiválás.
- GDS-alapú, lejáró KIDEX-hozzárendelési workflow aktív coachoknak; v0.2.55-ben a létrehozást és az athlete-specific assessment/result hozzáférést a policy gate blokkolja az approved controller/retention policy rögzítéséig. Conductor fill/review/publish és családi eredménykapcsolók külön maradnak.
- v0.2.47-ben telepített AI Coach KIDEX-forrásadapter: a szülő/edző AI kontextusba csak külön capability-vel engedélyezett, aktuális publikált eredmény-összesítés kerül; a nyers kérdések/válaszok kimaradnak.
- KIDEX hozzáférési grant a `/admin` oldalon, kizárólag Habi Superadmin által. A Superadmin nem lesz automatikusan Conductor, és egyik grant sem ad önmagában sportolói hozzáférést.

**A Production v0.2.55 forrás korlátai:** az Admin felület nem mutatja a migrációs nyilvántartás 029–032-es exact checksum-nyugtáját, de az update sikeres volt. A `conductor.kidex_surveys` aktív, és a kérdőívtár működik; a survey-piszkozat publikálásához továbbra is rights, population, consent és scoring-parity jóváhagyás kell. A `coach.kidex_assignments` aktív, de assignment létrehozása és az athlete-specific KIDEX adatműveletek a policy gate miatt jelenleg blokkoltak; visszavonás elérhető, nincs kiosztás. Conductor-kitöltés, review/publish, családi eredmények és Culture Pulse külön kapcsolója továbbra is kikapcsolt. Culture Pulse v0.2.48 óta települt, de governance és capability hiányában nem használható. A heti szülői tervek (#627), longitudinális KIDEX timeline (#628), irányított reassessment (#630) és player KIDEX eredmény UI továbbra sincs implementálva. A KIDEX teljes persona- és accessibility-elfogadása nyitott. Részletek: [követelmények](docs/product-requirements.md), [HLD](docs/design/high-level-design.md), [LLD](docs/design/low-level-design.md), [KIDEX persona review](docs/reviews/2026-12-01-kidex-persona-ui-egm-review.md).

> **MVP:** a játékos napi állapotjelzést küldhet; a szülő és edző megfigyelést rögzíthet; a szülő forrásolt kérdést küldhet az AI-workernek; a riportfeltöltést helyi worker vizsgálja; az edző anyagokat publikálhat és vállalásokat követhet. A személyes AI-magyarázatok edzői ellenőrzésig nem jelennek meg kész válaszként. A `/admin` felület kezeli a meghívásokat és szerepkörök visszavonását.

**KIDEX integration:** KIDEX keeps its professional survey workflows inside Habi. The anonymous Culture Pulse compatibility implementation is deployed behind a disabled global capability; controller, retention, and instrument governance approvals remain pending. It exposes aggregate results only after its minimum threshold and never joins responses to athlete records. Production activation is not authorized by code delivery.

## Szükséges eszközök

- Node.js 24.x (CI és Production runtime)
- MongoDB `mongod`, amely támogatja a helyi replica setet
- npm
- A worker ellenőrzéséhez: Python/uv; a helyi modellfolyamatokhoz Ollama, PDF-vizsgálathoz ClamAV. Lásd a [`worker/README.md`](worker/README.md) útmutatót.

Részletes, verzióhoz kötött keretrendszer- és szolgáltatáslista: [technológiai verem](docs/tech-stack.md). A kanonikus követelmények és a képernyőtervek eltérését jelző állapotcímkék a követelményjegyzékben vannak; a kód és a production bizonyíték marad a teljesülés forrása.

## Helyi, szintetikus tesztkörnyezet

A `habi` repository gyökeréből:

1. `npm ci`
2. Töltsd be a helyi tesztbeállításokat: `set -a; source .env.test.example; set +a`
3. Indítsd el a teszt MongoDB-t: `npm run db:test:start`
4. Egy terminálablakban indítsd el az alkalmazást: `npm run dev:test`
   Ha a buildelt alkalmazást akarod ellenőrizni: töltsd be ugyanazt a szintetikus konfigurációt, futtasd a `npm run build` parancsot, majd indítsd a `npm run start:test` paranccsal. Mindkét szerver kizárólag a localhost címhez kötődik.
5. ClamAV szükséges a quarantined PDF vizsgálatához. macOS-en telepítsd: `brew install clamav`, majd inicializáld az adatbázist: `sed 's/^Example$/#Example/' /opt/homebrew/etc/clamav/freshclam.conf.sample > /opt/homebrew/etc/clamav/freshclam.conf`, `freshclam`. A `clamscan` parancsnak elérhetőnek és az aláírás-adatbázisnak 48 óránál frissebbnek kell lennie.
6. Indítsd a worker terminálban: `cd worker`, `set -a; source .env.test.example; set +a`, `uv sync --frozen`, majd `uv run python -m habi_worker.cli run-service`.
7. Egy másik terminálablakban is töltsd be a tesztbeállításokat, majd futtasd: `npm run test:workflow:local`.
8. Nyisd meg a `http://127.0.0.1:3000` címet, és vizsgáld meg a magyar nyelvű tesztfelületet billentyűzettel és keskeny képernyőn.
9. Leállítás: a worker és fejlesztői szerveren `Ctrl-C`, majd a tesztbeállításokkal: `npm run db:test:stop`.

`test:workflow:local` kizárólag a localhoston futó `habi_workflow_test` adatbázist törli. Ezután az összes regisztrált migrációt, a szintetikus seedet és a HTTP-folyamatot futtatja. A védett script visszautasítja a távoli URI-t, az Atlas-kapcsolatot és a `_test` végződés nélküli adatbázist. A teszt-worker az `.env.test.example` kizárólag szintetikus bearer tokenjét használja, a lokális Ollamát és ClamAV-ot; nem használ Vercel-környezetet, Atlas titkot, felhasználói SSO-t vagy külső AI-szolgáltatást.

## Ellenőrző parancsok

- `npm test` — egység-, szerződés- és domainpróbák; a MongoDB-integrációs próba replica set mellett, `HABI_TEST_MONGODB_URI` változóval fut.
- `npm run test:workflow:local` — adatbázis újraépítése, migráció, seed és HTTP/API/MongoDB szerepköri folyamat.
- `npm run lint` — Biome; `npm run typecheck` — TypeScript; `npm run build` — Next.js production build.
- `cd worker && uv sync --frozen && uv run python -m unittest discover -s tests -v` — worker-konfiguráció és helyi futtatókörnyezet próbái.

## Főbb könyvtárak

- `src/app` — Next.js felület és azonos eredetű API-route-ok.
- `src/lib/auth` — OIDC callback, owner session, szerepkör-session, meghívás és jogosultság-ellenőrzés.
- `src/lib/workflows` — üzleti folyamatok.
- `src/lib/database/migrations` — csak előrefelé futó adatbázis-migrációk.
- `contracts` — API-, adat-, jogosultsági és modellműködési szerződések.
- `worker` — Macen futó modellpróba és kifelé kapcsolódó service loop; lokális tesztmódban szintetikus tokennel feldolgozza a kérdés- és riportvizsgálati jobokat.
- `docs` — architektúra, perzisztencia, telepítés és ellenőrzési bizonyítékok.
- `docs/design` — magas és alacsony szintű rendszertervek (HLD/LLD).
- `docs/releases` — kiadásonként rögzített hatókör, teszt, telepítés és ismert korlátok.
- `src/lib/kidex`, `src/lib/workflows/kidex-*`, `src/app/kidex*` — KIDEX szerződések, jogosultság, workflow és felület.

## Rendszerhatárok

A production architektúrában a Vercel futtatja a Habi webalkalmazást és API-t, a MongoDB Atlas az adattár, a Mac pedig kimenő kapcsolatot kezdeményező AI-workert futtat közvetlen Atlas-hozzáférés nélkül. A production beszélgetések a konfigurált megosztott chatbot API-t a workeren keresztül érik el; ez külön út a `HG_EXTERNAL_ENABLED=false` mellett kikapcsolt külső tudásprogramtól. A lokális end-to-end próba izolált, szintetikus MongoDB-t és helyi Ollamát használ, ezért nem bizonyítja a production szolgáltató adatkezelési feltételeit. Lásd a [handovert](HANDOVER.md) és az aktuális [státuszjelentést](docs/current-status.md).

Részletek: [architektúra](docs/architecture.md), [perzisztencia](docs/persistence.md), [telepítés](docs/deployment.md), [ellenőrzési napló](docs/verification.md), [korábbi funkciók migrációja](docs/legacy-feature-migration.md) és [worker](worker/README.md).

[Projektboard áttekintés és kézi kártyamozgatási napló](docs/PROJECT_BOARD_MOVEMENT_LOG.md).
