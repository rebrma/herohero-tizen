# Developer mode on a Samsung TV

## Prepare the TV

Connect the TV and the computer to the same home network. A wired computer can install to a TV on Wi-Fi when the network allows devices to reach one another. Disconnect other active SDB clients before connecting. [Connecting the TV](https://developer.samsung.com/smarttv/develop/getting-started/using-sdk/tv-device.html#connecting-the-tv-and-sdk)

1. Press **Home** on the remote. Open **Apps**, then **App Settings**. Depending on the model, settings may be a gear icon or a tile lower down the screen.
2. Enter **12345**. On a remote without number buttons, use **123** or the combined settings/number button. Confirm **Done** if the on-screen keypad offers it. Some TVs accept the code on the Apps screen itself.
3. Switch **Developer mode** to **On**. Enter the computer's IPv4 address under **Host PC IP**, then confirm.
4. Restart the TV. After it starts, reopen Apps or App Settings and check for **Develop Mode**. [Samsung's illustrated setup guide](https://github.com/Samsung/tizen-docs/blob/462d67e129ff1a91d8f59589e223f0b62ca8e4c2/docs/application/flutter/guides/flutter-tizen/configure-device.md#tv)

## Which IP address?

The **computer's address** goes in **Host PC IP on the TV**. The Windows guide lists the computer's local IPv4 addresses. You can also run `ipconfig` and look under the Wi-Fi or Ethernet adapter connected to the home network. [Microsoft's ipconfig reference](https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/ipconfig)

The **TV's address** goes in the **installer on the computer**. On the TV, open **Settings → All Settings → Connection → Network → Network Status → IP Settings**. Network may also appear under General.

## Images and credits

The five Samsung screenshots come from *Configuring Tizen devices for development* and show Tizen 9.0. Labels and menu layouts vary with the TV model, region and firmware. The original highlights are preserved. The guide also includes illustrations of the individual steps. Samsung's Tizen documentation is licensed under Creative Commons Attribution 3.0. [Source guide](https://github.com/Samsung/tizen-docs/blob/462d67e129ff1a91d8f59589e223f0b62ca8e4c2/docs/application/flutter/guides/flutter-tizen/configure-device.md#tv) · [Content license](https://github.com/Samsung/tizen-docs/blob/master/content-license.md) · [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)

1. [Apps tile](https://raw.githubusercontent.com/Samsung/tizen-docs/462d67e129ff1a91d8f59589e223f0b62ca8e4c2/docs/application/flutter/guides/flutter-tizen/media/tv-developer-option-1.png)
2. [App Settings](https://raw.githubusercontent.com/Samsung/tizen-docs/462d67e129ff1a91d8f59589e223f0b62ca8e4c2/docs/application/flutter/guides/flutter-tizen/media/tv-developer-option-2.png)
3. [Virtual numeric keypad](https://raw.githubusercontent.com/Samsung/tizen-docs/462d67e129ff1a91d8f59589e223f0b62ca8e4c2/docs/application/flutter/guides/flutter-tizen/media/tv-developer-option-3.png)
4. [Developer mode and Host PC IP](https://raw.githubusercontent.com/Samsung/tizen-docs/462d67e129ff1a91d8f59589e223f0b62ca8e4c2/docs/application/flutter/guides/flutter-tizen/media/tv-developer-option-4.png)
5. [Develop Mode after restart](https://raw.githubusercontent.com/Samsung/tizen-docs/462d67e129ff1a91d8f59589e223f0b62ca8e4c2/docs/application/flutter/guides/flutter-tizen/media/tv-developer-option-5.png)