# Herohero TV for Samsung

**English** · [Česky](README.cs.md)

Watch the creators you subscribe to on Herohero with your Samsung TV remote. This unofficial app for **Tizen 6.5 or later** brings your subscriptions, unfinished episodes and video quality controls to the TV. The app and its installers are available in English and Czech.

[![Star Herohero TV on GitHub](docs/github-star.svg)](https://github.com/rebrma/herohero-tizen#top)

Enjoy watching on your TV? Give the project a star using **Star** at the top of the repository.

## Download

Open the **[latest release](../../releases/latest)** and download the installer for the computer you will use to set up the TV. Each package includes the signed TV widget.

| Your computer | Download | Installation guide |
|---|---|---|
| Windows 10 or 11, x64 | `HeroheroTV-1.7.1-Setup.exe` | Illustrated guide inside the installer, with a language selector |
| Linux, x86-64 or ARM64 | `HeroheroTV-1.7.1-linux-*.tar.gz` | [English](docs/LINUX.md) · [Česky](docs/LINUX.cs.md) |
| macOS, Apple silicon or Intel | `HeroheroTV-1.7.1-osx-*.tar.gz` | [English](docs/MACOS.md) · [Česky](docs/MACOS.cs.md) |

To verify a download, compare its SHA-256 with the checksum file in the release. The OS-specific guides include the command.

## Set up the TV

1. Connect the computer and the TV to the same home network. On Windows, open the installer and choose **English** or **Čeština**. On macOS or Linux, follow the terminal guide linked above.
2. On the TV, open **Apps → App Settings** and enter **12345**. Some models accept the code directly on the Apps screen. On a remote without number buttons, use **123**.
3. Switch **Developer mode** on. In **Host PC IP**, enter the **computer's IPv4 address**, confirm and restart the TV.
4. On the TV, open **Network → Network Status → IP Settings**. Enter the **TV's IPv4 address** in the installer on the computer. Connect, install and launch.
5. On the TV, choose **Sign in** and enter your own Herohero email address and password. Open your subscriptions to choose a creator.

<details>
<summary>Show the sign-in screen on the TV</summary>

![Sign-in screen with empty fields on Samsung TV](setup/Assets/guide/07-login-en.png)

</details>

## Watch with the remote

- **Home** shows episodes in progress and popular episodes. Select an episode to read its description, resume from an available checkpoint or start over. If the TV and web have different saved positions, you can choose between them.
- In **Home → Popular episodes**, press **Right** on the last card to load the next page. Press **Left** on its first card to go back. You can also use **More episodes** and **Previous**.
- Use **Left** and **Right** on the timeline to preview a position, **OK** to seek and **Back** to cancel. Playback defaults to the highest available quality. The player offers manual selection when a stream has multiple resolutions.
- Search for a creator to browse their posts. To subscribe, open the creator's subscription screen and scan the QR code on a phone to finish on Herohero.
- To switch the TV interface language with the remote, select **Čeština** or **English** on the top menu. The choice persists across restarts. Titles and descriptions stay in the language supplied by each creator.

The app keeps a refresh token on the TV to restore your session. It does not save your password. Signing out clears the session. Local playback history is kept separately for each account.

## Troubleshooting

| What you see | What to check |
|---|---|
| The installer cannot reach the TV | After restarting, check for **Develop Mode** in Apps. Make sure Host PC IP is the computer and the installer target is the TV. Guest Wi-Fi and VPNs may block a local connection. |
| The TV immediately closes the connection | Disconnect the same TV from Tizen Studio or any other active SDB installer, then reconnect. |
| The TV rejects an update | Tizen checks the widget's author. For a previous private build, keep its original signing profile to preserve the installed app and its data. |
| Windows reports an unknown publisher | The Windows executable is distributed without Authenticode. Compare `Get-FileHash .\HeroheroTV-1.7.1-Setup.exe -Algorithm SHA256` with the release checksum file. The TV verifies the widget signature separately. |

## Building from source

The television client lives in [app/](app/) and its packaging allowlist is [app-files.txt](app-files.txt). With Tizen CLI, SDB and a local Samsung signing profile configured, build a widget from the repository root in PowerShell:

```powershell
.\Install-HeroheroTV.ps1 -BuildOnly -Profile "MySigningProfile"
```

For the Windows installer, install the .NET SDK specified in [setup/global.json](setup/global.json). Download the public widget from the matching release and place it next to the source directory. Build from the repository root:

```powershell
.\setup\Build.ps1 -WidgetPath ..\HeroheroTV-1.7.1-public.wgt -OutputDirectory .\dist
```

See the [portable CLI project](portable/README.md) for Linux and macOS builds. The [Tizen Public signing script](setup-tools/Build-PublicWgt.ps1) can create a separate profile for your own distribution. Keep its private signing directory outside the repository and reuse it for subsequent updates.

## Credits

The TV player uses hls.js and qrcode-generator. The installers use TizenSdb.Core to communicate with the TV. [TV library licenses](app/vendor/) · [Installer notices](setup/THIRD-PARTY.txt) · [Guide image credits](setup/docs/GUIDE-SOURCES.md)
