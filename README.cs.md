# Herohero TV pro Samsung

**Čeština** · [English](README.md)

Neoficiální dvojjazyčná aplikace pro Samsung Smart TV s Tizenem 6.5 a novějším. Na televizi si vyhledáš tvůrce, otevřeš své odběry a pustíš si video nebo audio přímo dálkovým ovladačem. Na obrazovce **Domů** najdeš rozkoukané pořady i oblíbené epizody z Herohero.

[![Dát projektu Herohero TV hvězdičku na GitHubu](docs/github-star.svg)](https://github.com/rebrma/herohero-tizen#top)

Zpříjemnila ti aplikace sledování na TV? Potěší mě hvězdička. Nahoře v repozitáři klikni na **Star**.

## Stažení a návody

Otevři **[nejnovější vydání](../../releases/latest)** a v části **Assets** stáhni balíček pro svůj počítač. Každý obsahuje televizní aplikaci. Instalátor spouštíš na počítači ve stejné síti jako TV.

| Počítač | Balíček | Návod |
|---|---|---|
| Windows 10 nebo 11, x64 | `HeroheroTV-1.7.1-Setup.exe` | Obrázkový průvodce uvnitř EXE a postup níže |
| Linux, x64 nebo ARM64 | `HeroheroTV-1.7.1-linux-*.tar.gz` | [Linux krok za krokem](docs/LINUX.cs.md) |
| macOS, Apple Silicon nebo Intel | `HeroheroTV-1.7.1-osx-*.tar.gz` | [macOS krok za krokem](docs/MACOS.cs.md) |

Stažené soubory ověříš porovnáním SHA-256 s přiloženými kontrolními součty. Příkazy najdeš v návodech pro jednotlivé systémy.

## Instalace z Windows

1. Připoj zapnutou televizi a počítač ke stejné domácí síti. Spusť stažený EXE, zvol češtinu nebo angličtinu a poznamenej si **IP tohoto počítače**, kterou průvodce zobrazí.
2. Na TV otevři **Aplikace / Apps → Nastavení aplikací**. Zadej číslice **1 2 3 4 5**. Na některých modelech se zadávají přímo na stránce Apps. Na ovladači bez číslic použij klávesu **123**.
3. V dialogu zapni **Developer mode**, do **Host PC IP** opiš adresu **počítače** z prvního kroku a potvrď. Restartuj televizor podle obrázků v průvodci.
4. Na TV vyhledej **Síť → Stav sítě → Nastavení IP**. Adresu **televize** zadej do průvodce ve Windows. Postupně zvol **Připojit TV**, **Instalovat** a **Spustit na TV**.
5. Na horní liště televizní aplikace zvol **Přihlásit se** a zadej e-mail a heslo svého účtu Herohero. V **Moje odběry** pak najdeš předplacené i sledované tvůrce.

<details>
<summary>Zobrazit přihlašovací obrazovku TV</summary>

![Přihlašovací obrazovka s prázdnými poli na Samsung TV](setup/Assets/guide/07-login.png)

</details>

## Sledování a ovládání

| Co chceš udělat | Jak na to |
| --- | --- |
| Najít epizodu | V **Hledat** zadej jméno tvůrce nebo název pořadu. Otevři profil, vyber příspěvek a v detailu zvol **Přehrát**. Veřejné profily můžeš procházet i před přihlášením. |
| Navázat na sledování | Na **Domů → Pokračovat ve sledování** vyber epizodu. V detailu uvidíš čas pokračování. Když se místní pozice a pozice dostupná z webu liší, můžeš si vybrat. **Přehrát od začátku** spustí epizodu znovu. |
| Procházet další oblíbené epizody | Na **Domů → Oblíbené epizody** stiskni na poslední kartě **šipku vpravo** pro další stránku. Z její první karty se vrátíš **šipkou vlevo**. Použít můžeš také tlačítka **Další epizody** a **Předchozí**. |
| Přeskočit část pořadu | Na časové ose vyber okamžik šipkami **← →**. Jedno stisknutí posune náhled o deset sekund, podržení posouvá rychleji. **OK** potvrdí skok, **Zpět** výběr zruší. |
| Změnit rozlišení | U podporovaného videa s více variantami otevři v přehrávači **Kvalita**. Výchozí volbou je **Nejvyšší**. Nabídka ukazuje rozlišení dostupná pro daný pořad. |
| Předplatit si tvůrce | Na profilu nebo u zamčeného příspěvku vyber **Předplatné**. Načti QR kód telefonem a dokonči předplatné na oficiálním profilu Herohero pod stejným účtem. Po návratu obnov odběry. |

Jazyk rozhraní přepneš ovladačem v horní nabídce volbou **English** nebo **Čeština**. Volba zůstane uložená i po dalším spuštění. Názvy a popisy pořadů se zobrazují tak, jak je zveřejnili tvůrci.

Aplikace si na TV pamatuje přihlášení pomocí obnovovacího tokenu. Heslo neukládá. **Můj účet → Odhlásit se** odstraní přihlašovací relaci. Místní historie přehrávání zůstane uložená pro příští přihlášení ke stejnému účtu.

## Když se instalace nedaří

- **Průvodce TV nenajde.** Ověř v Apps, že po restartu vidíš **Develop Mode**. Zkontroluj obě IP adresy. Hostovská Wi-Fi nebo VPN může bránit přímému spojení mezi počítačem a TV. [Obrázkový návod k připojení](setup/docs/GUIDE-SOURCES.cs.md)
- **Televizor spojení hned ukončí.** Pokud je stejná TV připojená v Tizen Studiu nebo jiném instalátoru přes SDB, nejprve ji tam odpoj. Potom v průvodci znovu zvol **Připojit TV**.
- **TV odmítne podpis při instalaci či aktualizaci.** Veřejný `HeroheroTV-1.7.1-public.wgt` z vydání je totožný s widgetem uvnitř EXE a má vývojový podpis Tizen Public. Pokud jej tvůj model nepřijme, spusť ze zdrojů `Instalovat.cmd` a použij vlastní certifikát Samsung pro svůj televizor. Při aktualizaci vlastní dřívější sestavy zachováš přihlášení a místní historii použitím stejného podpisového profilu. [Apps2Samsung CLI](https://github.com/Apps2Samsung/Apps2Samsung/releases/tag/v3.3.1)
- **Windows zobrazí neznámého vydavatele.** Windows EXE nemá podpis Authenticode. Jeho integritu ověříš příkazem `Get-FileHash .\HeroheroTV-1.7.1-Setup.exe -Algorithm SHA256` a porovnáním s `HeroheroTV-1.7.1-SHA256.txt` z vydání. Podpis widgetu kontroluje až televize.

## Sestavení ze zdrojů

Televizní klient je v [app/](app/), soubory zahrnuté do WGT určuje [app-files.txt](app-files.txt). S nainstalovaným Tizen CLI, SDB a podpisovým profilem Samsung spusť z kořene projektu v PowerShellu následující příkaz. Místo `MujProfil` zadej jméno svého profilu. Výstup najdeš v `dist/HeroheroTV.wgt`.

```powershell
.\Install-HeroheroTV.ps1 -BuildOnly -Profile "MujProfil"
```

Pro sestavení Windows průvodce použij .NET SDK podle [setup/global.json](setup/global.json). Stáhni veřejný WGT ze stejného vydání a ulož ho vedle složky se zdrojovým kódem. Poté z kořene projektu spusť následující příkaz.

```powershell
.\setup\Build.ps1 -WidgetPath ..\HeroheroTV-1.7.1-public.wgt -OutputDirectory .\dist
```

Vlastní distribuční profil Tizen Public vytváří [Build-PublicWgt.ps1](setup-tools/Build-PublicWgt.ps1). Soukromý adresář profilu uchovej mimo repozitář a při dalších vydáních použij stejný profil.

Pro sestavení linuxové nebo macOS varianty slouží [projekt terminálového instalátoru](portable/README.md).

## Poděkování

Přehrávač využívá **hls.js**, QR kódy generuje **qrcode-generator** a Windows průvodce se k TV připojuje pomocí **TizenSdb.Core**. Podmínky knihoven, licence runtime .NET a zdroje obrázků najdeš v přiložených souborech. [Licence TV knihoven](app/vendor/) · [Licence Windows součástí](setup/THIRD-PARTY.txt) · [Autoři návodových obrázků](setup/docs/GUIDE-SOURCES.cs.md)
