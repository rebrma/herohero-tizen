# Herohero TV z Macu

Instalátor používá **Terminál** a nainstaluje aplikaci na **Samsung TV s Tizenem 6.5 nebo novějším**. Mac a zapnutou TV připoj ke stejné domácí síti. Balíček obsahuje vlastní runtime i podepsanou televizní aplikaci.

## 1. Stáhni správný soubor

V menu ** → O tomto Macu** se podívej na položku **Čip** nebo **Procesor**. V části **Assets** vydání Herohero TV 1.7.0 na GitHubu vyber odpovídající archiv.

| Mac | Soubor |
|---|---|
| Čip Apple řady M | `HeroheroTV-1.7.0-osx-arm64.tar.gz` |
| Procesor Intel | `HeroheroTV-1.7.0-osx-x64.tar.gz` |

## 2. Připrav televizor

1. Na Macu otevři **Nastavení systému → Síť → Wi-Fi nebo Ethernet → Podrobnosti → TCP/IP**. Poznamenej si **IPv4 adresu Macu**.
2. Na TV otevři **Apps → Nastavení aplikací** a na ovladači vyťukej **12345**. U některých modelů zadej kód přímo na obrazovce Apps. Zapni **Developer mode**, do **Host PC IP** napiš **adresu Macu** a potvrď. Restartuj televizor.
3. Na televizi otevři **Nastavení → Síť → Stav sítě → Nastavení IP** a poznamenej si **IPv4 adresu televize**. Na tu se zeptá instalátor.

## 3. Spusť průvodce

Rozbal archiv dvojklikem ve Finderu. Otevři **Terminál** přes Spotlight (`⌘ + mezerník`). Napiš `cd`, mezeru, přetáhni **rozbalenou složku** z Finderu do okna Terminálu a stiskni Enter. Potom spusť:

```sh
./herohero-tv
```

Zadej **adresu televize** a postupuj podle pokynů. Po instalaci otevři na TV **Herohero TV → Přihlásit se** a zadej svůj účet Herohero.

Jazyk průvodce můžeš nastavit také příkazem `./herohero-tv --lang cs` nebo `./herohero-tv --lang en`. Jazyk TV aplikace lze změnit samostatně přímo na televizoru.

## Když se něco nepodaří

- **macOS nemůže ověřit vývojáře.** Toto vydání nemá notarizaci Apple. Ověř původ staženého archivu a jeho SHA-256 příkazem `shasum -a 256` následovaným cestou k souboru. Po prvním pokusu o spuštění můžeš v **Nastavení systému → Soukromí a zabezpečení** povolit konkrétní soubor volbou **Přesto otevřít**. [Postup podpory Apple](https://support.apple.com/en-us/102445)
- **Bad CPU type in executable.** Zkontroluj čip v části **O tomto Macu** a stáhni odpovídající variantu.
- **TV neodpovídá.** Ověř adresu Macu v poli **Host PC IP**, restart televize a adresu TV v terminálu. Odpoj Tizen Studio nebo jiný instalátor, který už je s touto TV spojený.
- **Kontrola před instalací.** Ve složce balíčku můžeš spustit `./herohero-tv --self-test`. Testuje soubory na Macu bez připojení k TV.
