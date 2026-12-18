# Herohero TV 1.7.1 · Linux & macOS

[Český návod](#česky)

## English

The terminal installer includes the signed TV widget and its own .NET runtime. Download the archive for your operating system and processor, extract it, and open a terminal in the folder containing `herohero-tv`. The guide shows your computer’s local addresses and explains how to set Host PC IP on the TV. After installation, you can launch the app immediately.

```sh
./herohero-tv --lang en
```

The interactive guide opens with a language choice and uses the system locale as its default. Add `--lang en` or `--lang cs` to any command to override it. The `--tv ADDRESS` option starts an installation on the specified IPv4 address. Add `--launch` to start the app afterwards or `--no-launch` to exit after installation. If the TV immediately closes the connection, disconnect it from Tizen Studio or another active SDB client and retry.

## Česky

Terminálový instalátor obsahuje podepsanou televizní aplikaci a vlastní běhové prostředí .NET. Z vydání si stáhni archiv pro svůj systém, rozbal ho a ve složce se souborem `herohero-tv` otevři terminál. Průvodce ukáže místní adresy počítače a vysvětlí, kam na televizoru zadat Host PC IP. Po instalaci může aplikaci rovnou spustit.

```sh
./herohero-tv --lang cs
```

Průvodce při spuštění nabídne výběr jazyka s výchozí volbou podle systému. Přepínač `--lang cs` nebo `--lang en` funguje s každým příkazem. Volba `--tv ADRESA` přímo spustí instalaci na zadanou IPv4 adresu. Přidej `--launch` pro spuštění aplikace nebo `--no-launch` pro ukončení po instalaci. Pokud TV spojení ukončí, odpoj ji od Tizen Studia nebo jiného aktivního SDB klienta a spusť průvodce znovu.

## Commands / Příkazy

| Command / Příkaz | Result / Výsledek |
| --- | --- |
| `./herohero-tv --help` | Command help / Nápověda pro příkazovou řádku |
| `./herohero-tv --self-test` | Verify the widget, licenses and a simulated installation offline / Kontrola widgetu, licencí a simulace instalace bez TV |
| `./herohero-tv --licenses` | Licenses and third-party notices / Licence a oznámení autorů |

## Build / Sestavení

From the `portable/` directory, use the .NET SDK pinned in `global.json`. Download the public WGT from release 1.7.1. Set `WIDGET` to its absolute path and choose a runtime identifier for the target system.

Z adresáře `portable/` použij .NET SDK z `global.json`. Stáhni veřejný WGT z vydání 1.7.1. Proměnnou `WIDGET` nastav na jeho úplnou cestu. Zvol RID podle systému a procesoru.

| System / Systém | RID |
| --- | --- |
| Linux, Intel/AMD 64-bit | `linux-x64` |
| Linux, ARM 64-bit | `linux-arm64` |
| macOS, Apple silicon | `osx-arm64` |
| macOS, Intel | `osx-x64` |

```sh
WIDGET="/path/to/HeroheroTV-1.7.1-public.wgt"
RID="linux-x64"
dotnet restore HeroheroTV.csproj --locked-mode -p:WidgetPath="$WIDGET"
dotnet publish HeroheroTV.csproj -c Release -r "$RID" --self-contained true \
  --no-restore -p:WidgetPath="$WIDGET" -o "publish/$RID"
```

On the target system / Na cílovém systému:

```sh
"./publish/$RID/herohero-tv" --self-test
```

The portable installer shares the Windows installer's SDB transport and signed widget identity and SHA-256 checks. It connects, installs the embedded widget, and optionally launches the app. [TizenSdb.Core](https://github.com/PatrickSt1991/tizen-sdb) · [Third-party notices](THIRD-PARTY.txt)

Instalátor používá stejný transport SDB, kontrolu SHA-256 a kontrolu identity podepsaného WGT jako sestavení pro Windows. Průvodce posílá pouze požadavky na připojení, instalaci zvoleného widgetu a volitelné spuštění aplikace.

## GitHub Releases

The **Build portable installers** workflow builds and tests all four archives on their target platforms. Maintainers can enable **Upload the tested archives to the matching prerelease** when running it to attach the archives to the prerelease tagged at that commit. The matching signed widget must already be attached to that prerelease.

Workflow **Build portable installers** sestaví a otestuje všechny čtyři archivy přímo na cílových platformách. Při spuštění může správce zapnout **Upload the tested archives to the matching prerelease**. Archivy se přiloží k předběžnému vydání, jehož tag ukazuje na stejný commit. V tomto vydání už musí být nahraný odpovídající podepsaný widget.
