# Install Herohero TV from Linux

This terminal installer transfers the included signed app to a Samsung TV running **Tizen 6.5 or later**. Connect your computer and TV to the same home network. The package includes its .NET runtime and targets distributions using glibc, such as Ubuntu.

## Choose a download

Run `uname -m` in a terminal. In the GitHub release assets, download **HeroheroTV-1.7.1-linux-x64.tar.gz** for `x86_64` (Intel or AMD), or **HeroheroTV-1.7.1-linux-arm64.tar.gz** for `aarch64` / `arm64`.

## Prepare the TV

1. Open the computer's active Wi-Fi or Ethernet connection details and note its **IPv4 address**. The terminal command `ip -4 -brief address` also lists the addresses of local interfaces.
2. On the TV, open **Apps → App Settings**, enter **12345**, and turn on **Developer mode**. Some TVs accept the numbers directly in Apps. Enter the **computer's address** in **Host PC IP**, confirm and restart the TV.
3. On the TV, go to **Settings → Network → Network Status → IP Settings**. Write down the **TV's IPv4 address** for the next step.

## Run the installer

Open a terminal in the folder containing the downloaded archive. Run the following block for your supported processor. If you already extracted the archive, open a terminal in the extracted folder and just run `./herohero-tv --lang en`.

```sh
case "$(uname -m)" in
  x86_64) archive=HeroheroTV-1.7.1-linux-x64 ;;
  aarch64|arm64) archive=HeroheroTV-1.7.1-linux-arm64 ;;
esac
tar -xzf "$archive.tar.gz" && cd "$archive" && ./herohero-tv --lang en
```

Enter the **TV's address** when prompted. Follow the installer prompts, open Herohero TV on the television and sign in with your Herohero account. To run the installer in Czech, use `./herohero-tv --lang cs`. The app on the TV has its own language setting.

## If something goes wrong

- **Permission denied:** In the extracted folder, run `chmod u+x ./herohero-tv` and try again as your regular user.
- **Exec format error:** Compare `uname -m` with the two supported downloads above.
- **The TV closes the connection:** Check both addresses and confirm the TV was restarted. Disconnect Tizen Studio or another installer from that TV and retry. A guest Wi-Fi network may prevent the devices from reaching each other.
- **Check the download:** Use `sha256sum` with the archive filename and compare it with the release checksum. In the extracted folder, `./herohero-tv --self-test` tests the package without contacting the TV.