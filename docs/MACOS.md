# Install Herohero TV from a Mac

This guide uses **Terminal** to install the included signed app on a Samsung TV running **Tizen 6.5 or later**. Connect the Mac and TV to the same home network. The installer includes its .NET runtime.

## Choose a download

Open **Apple menu → About This Mac**. In the release assets, download **HeroheroTV-1.7.1-osx-arm64.tar.gz** for an Apple M-series chip, or **HeroheroTV-1.7.1-osx-x64.tar.gz** for an Intel processor.

## Prepare the TV

1. On the Mac, open **System Settings → Network**, select the active Wi-Fi or Ethernet connection, then open **Details → TCP/IP**. Note the **Mac's IPv4 address**.
2. On the TV, open **Apps → App Settings**, enter **12345**, and turn on **Developer mode**. Some models accept the code directly on the Apps screen. Enter the **Mac's address** in **Host PC IP**, confirm and restart the TV.
3. On the TV, open **Settings → Network → Network Status → IP Settings**. Note the **TV's IPv4 address**. This is the address the installer will ask for.

## Run the installer

Double-click the archive in Finder to extract it. Open **Terminal** using Spotlight (`⌘ + Space`). In Terminal, type `cd` followed by a space. Drag the **extracted folder** from Finder into Terminal and press Return. Then run:

```sh
./herohero-tv --lang en
```

Enter the **TV's IPv4 address** and follow the prompts. Open Herohero TV on the television and choose **Sign in** to enter your own Herohero account. Use `./herohero-tv --lang cs` for the Czech installer. The app on the TV has its own language setting.

## If something goes wrong

- **The developer cannot be verified:** This release is not notarized by Apple. Verify the archive's origin and compare its SHA-256 with the published checksum using `shasum -a 256` followed by the path to the archive. After the first attempt to open it, macOS may offer **Open Anyway** for this specific file under **System Settings → Privacy & Security**. [Apple's Gatekeeper guide](https://support.apple.com/en-us/102445)
- **Bad CPU type in executable:** Check **About This Mac** and download the archive for the processor shown there.
- **The TV does not respond:** Check that **Host PC IP** contains the Mac's IPv4 address, confirm that you restarted the TV and check the target address in Terminal. Disconnect other active SDB clients, such as Tizen Studio, from this TV.
- **Test before installation:** Run `./herohero-tv --self-test` in the extracted folder. This checks the package locally without contacting the TV.