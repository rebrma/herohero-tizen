# Herohero TV z Linuxu

Pomocí terminálu nainstaluješ aplikaci z počítače na **Samsung TV s Tizenem 6.5 nebo novějším**. Připoj zapnutou TV a počítač ke stejné domácí síti. Instalační balíček pro distribuce s glibc (například Ubuntu) obsahuje vlastní runtime, podepsaný widget i českého průvodce.

## 1. Vyber balíček

V terminálu spusť `uname -m`. Podle výsledku stáhni příslušný soubor v části **Assets** vydání Herohero TV 1.7.1 na GitHubu.

| Výsledek | Soubor |
|---|---|
| `x86_64` (Intel nebo AMD) | `HeroheroTV-1.7.1-linux-x64.tar.gz` |
| `aarch64` nebo `arm64` (64bitový ARM) | `HeroheroTV-1.7.1-linux-arm64.tar.gz` |

## 2. Připrav televizor

1. Na počítači otevři podrobnosti domácí Wi-Fi nebo Ethernetu a poznamenej si jeho adresu **IPv4**. V terminálu ji zobrazí také `ip -4 -brief address`. Vyber adresu aktivního domácího připojení.
2. Na TV otevři **Apps → Nastavení aplikací** a na ovladači zadej **12345**. U některých modelů kód funguje přímo na obrazovce Apps. Zapni **Developer mode**, do pole **Host PC IP** napiš **adresu počítače**, potvrď a restartuj TV.
3. Na TV otevři **Nastavení → Síť → Stav sítě → Nastavení IP**. Poznamenej si **adresu televizoru**. Tu zadáš do instalátoru.

## 3. Rozbal a spusť

Otevři terminál ve složce se staženým archivem. Vlož tento blok. Pokud už jsi archiv rozbalil správcem souborů, otevři jeho složku a spusť `./herohero-tv`.

```sh
case "$(uname -m)" in
  x86_64) balicek=HeroheroTV-1.7.1-linux-x64 ;;
  aarch64|arm64) balicek=HeroheroTV-1.7.1-linux-arm64 ;;
esac
tar -xzf "$balicek.tar.gz" && cd "$balicek" && ./herohero-tv
```

Průvodce se zeptá na **IPv4 televizoru**. Postupuj podle pokynů a po instalaci spusť aplikaci. Na TV otevři **Přihlásit se** a zadej svůj účet Herohero.

Jazyk průvodce můžeš nastavit také příkazem `./herohero-tv --lang cs` nebo `./herohero-tv --lang en`. Jazyk TV aplikace lze změnit samostatně přímo na televizoru.

## Když se něco nepodaří

- **Permission denied.** Ve složce balíčku spusť `chmod u+x ./herohero-tv` a pokus zopakuj pod svým běžným účtem.
- **Exec format error.** Porovnej výsledek `uname -m` s tabulkou nahoře.
- **Televizor není dostupný.** Zkontroluj obě IP adresy a restart TV po zapnutí vývojářského režimu. Odpoj ostatní vývojářská spojení se stejnou TV, například Tizen Studio. Hostovská síť může vzájemné spojení blokovat.
- **Kontrola samotného balíčku.** Spusť `./herohero-tv --self-test`. Tento test probíhá lokálně bez připojení k TV. SHA-256 staženého archivu zobrazí `sha256sum "$balicek.tar.gz"` ve složce se staženými soubory.
