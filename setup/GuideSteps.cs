namespace HeroheroTV.Setup;

internal static class GuideSteps
{
    internal static string WindowsGuide =>
        "https://support.microsoft.com/" + UiLanguage.Text("cs-cz", "en-us") + "/windows/experience/connectivity-networking/essential-network-settings-and-tasks-in-windows";
    private static string SamsungCaption => UiLanguage.Text("Ukázka z Tizen 9 · Samsung · CC BY 3.0", "Tizen 9 example · Samsung · CC BY 3.0");

    internal static GuideStep[] All =>
    [
        new(UiLanguage.Text("Otevřete Aplikace na TV", "Open Apps on the TV"),
            UiLanguage.Text("Na ovladači stiskněte Domů (tlačítko s domečkem). Vyberte Aplikace / Apps a stiskněte prostřední tlačítko OK.", "Press Home (the house button) on the remote. Choose Apps and press the centre OK button."),
            UiLanguage.Text("Počítač i televizor připojte ke stejné domácí síti.", "Connect the computer and the TV to the same home network."),
            "guide.01-apps.png", UiLanguage.Text("Ovladač s tlačítkem Domů a položka Aplikace v nabídce na TV.", "The remote’s Home button and the Apps item on the TV home screen."), UiLanguage.Text("Mám otevřené Aplikace", "Apps is open"),
            [Samsung(1, UiLanguage.Text("Položka Apps v nabídce Domů televizoru.", "Apps on the TV home screen."))]),
        new(UiLanguage.Text("Zadejte na TV kód 12345", "Enter 12345 on the TV"),
            UiLanguage.Text("V Aplikacích otevřete Nastavení aplikací (ozubené kolečko nebo položka níže) a zadejte 12345. Na ovladači bez číslic stiskněte 123, případně kombinované tlačítko, dokud se neukážou čísla.", "In Apps, open App Settings (the gear icon or the option below) and enter 12345. If your remote has no number keys, press 123 or its multi-function button until the number pad appears."),
            UiLanguage.Text("Vyberte číslice šipkami a potvrzujte je OK. Je-li vedle kódu tlačítko Hotovo / Done, potvrďte ho. Když se okno Developer mode neotevře, zkuste zadat kód přímo na hlavní obrazovce Aplikace.", "Select the numbers with the arrows and press OK. If you see Done, select it. If Developer Mode does not open, enter 12345 directly on the main Apps screen."),
            "guide.02-code.png", UiLanguage.Text("Číselná klávesnice televizoru a pořadí 1, 2, 3, 4, 5.", "TV number pad and the sequence 1, 2, 3, 4, 5."), UiLanguage.Text("Vidím Developer mode", "I see Developer Mode"),
            [Samsung(3, UiLanguage.Text("Číselná klávesnice s kódem 12345 a tlačítkem Done.", "Number pad with 12345 and Done.")), Samsung(2, UiLanguage.Text("Položka App Settings na obrazovce Apps.", "App Settings on the Apps screen."))]),
        new(UiLanguage.Text("Zapněte Developer mode", "Enable Developer Mode"),
            UiLanguage.Text("V okně na TV vyberte On. Do pole Host PC IP opište níže uvedenou IP adresu tohoto počítače a potvrďte OK.", "On the TV, select On. Enter this computer’s IP address, shown below, in Host PC IP and select OK."),
            UiLanguage.Text("Má-li TV čtyři políčka, do každého opište jednu část adresy mezi tečkami. Nuly na ukázce jsou výchozí hodnota.", "If the TV shows four boxes, enter one part of the address in each. The zeros in the screenshot are the initial values."),
            "guide.03-host.png", UiLanguage.Text("Okno Developer mode s volbou On a polem Host PC IP pro IP počítače.", "Developer Mode with the On option and Host PC IP field."), UiLanguage.Text("Uložil jsem nastavení", "Settings saved"),
            [Samsung(4, UiLanguage.Text("Dialog Developer mode před zapnutím. Viditelné jsou volba On, čtyři políčka Host PC IP a tlačítko OK.", "Developer Mode dialog with On, the four Host PC IP boxes and OK."))]),
        new(UiLanguage.Text("Restartujte televizor", "Restart the TV"),
            UiLanguage.Text("Podržte vypínač na ovladači, dokud se TV sama znovu nezapne. Může to trvat asi pět sekund.", "Hold the remote’s power button until the TV turns back on. This can take around five seconds."),
            UiLanguage.Text("Pokud ovladač TV takto nerestartuje, vypněte ji, vytáhněte napájecí kabel ze zásuvky na 30 sekund a po zapojení TV zapněte.", "If that does not restart the TV, turn it off, unplug its power cord for 30 seconds, then reconnect it and turn it on."),
            "guide.04-restart.png", UiLanguage.Text("Úplný restart televizoru podržením vypínače nebo krátkým odpojením napájení.", "Restart the TV by holding Power or briefly disconnecting it from power."), UiLanguage.Text("TV je po restartu", "The TV has restarted")),
        new(UiLanguage.Text("Ověřte, že je režim zapnutý", "Check Developer Mode"),
            UiLanguage.Text("Na televizoru znovu otevřete Domů → Aplikace / Apps. Nahoře hledejte označení Develop Mode. Pokud ho nevidíte, otevřete také Nastavení aplikací.", "On the TV, open Home → Apps again. Look for Develop Mode near the top. On some models it appears in App Settings."),
            UiLanguage.Text("Pokud nápis chybí, vraťte se tlačítkem Zpět ke kontrole nastavení a restartu.", "If the label is missing, choose Back to check the settings and restart steps."),
            "guide.05-check.png", UiLanguage.Text("Označení Develop Mode na obrazovce Aplikace po restartu.", "The Develop Mode label in Apps after restarting."), UiLanguage.Text("Vidím Develop Mode", "I see Develop Mode"),
            [Samsung(5, UiLanguage.Text("Označení Develop Mode nahoře v nastavení aplikací.", "Develop Mode at the top of App Settings."))]),
        new(UiLanguage.Text("Zjistěte IP adresu televizoru", "Find the TV’s IP address"),
            UiLanguage.Text("Na TV otevřete Domů → Nastavení → Všechna nastavení → Připojení → Síť → Stav sítě → Nastavení IP. Opište řádek IP adresa.", "Open Home → Settings → All Settings → Connection → Network → Network Status → IP Settings. Note the IP Address."),
            UiLanguage.Text("U některých modelů je Síť pod položkou Obecné. IP adresu televizoru zadáte na další obrazovce v počítači.", "On some TVs Network is under General. Enter the TV’s address on the next screen on this computer."),
            "guide.06-network.png", UiLanguage.Text("Síťová nastavení televizoru a řádek s IP adresou TV.", "TV network settings with the IP Address field."), UiLanguage.Text("Zadat IP televizoru", "Enter TV IP"))
    ];

    internal static GuideVisual Install => new("guide.08-install.png",
        UiLanguage.Text("Podepsaný balíček prochází kontrolou v počítači, přenosem po síti a instalací v televizoru.", "The installer verifies the signed package, transfers it over the network and installs it on the TV."), UiLanguage.Text("Postup instalace", "Installation steps"));
    internal static GuideVisual Login => new(UiLanguage.Text("guide.07-login.png", "guide.07-login-en.png"),
        UiLanguage.Text("Přihlášení v Herohero TV s prázdnými poli E-mail a Heslo.", "The Herohero TV sign-in form with empty email and password fields."), UiLanguage.Text("Přihlášení v Herohero TV", "Sign in to Herohero TV"));

    internal const int HostIpStep = 2;

    private static GuideVisual Samsung(int number, string description) =>
        new($"guide.samsung-tizen9-{number}.png", description, SamsungCaption);

    internal static Bitmap LoadIllustration(GuideVisual visual)
    {
        string[] labels = visual.Resource switch
        {
            "guide.01-apps.png" => ["Home", "Apps", "OK"],
            "guide.02-code.png" => ["App Settings", "1 2 3 4 5", "Done"],
            "guide.03-host.png" => ["Developer Mode: On", "Host PC IP", "OK"],
            "guide.04-restart.png" => ["Hold Power", "Wait for restart", "TV turns on"],
            "guide.05-check.png" => ["Home", "Apps / App Settings", "Develop Mode"],
            "guide.06-network.png" => ["Network Status", "IP Settings", "IP Address"],
            "guide.08-install.png" => ["Verify widget", "Transfer to TV", "Install"],
            _ => []
        };
        if (labels.Length > 0 && UiLanguage.Code == "en")
            return DrawDiagram(labels);
        using var resource = Package.Resource(visual.Resource);
        using var image = Image.FromStream(resource);
        return new Bitmap(image);
    }
    private static Bitmap DrawDiagram(string[] labels)
    {
        var image = new Bitmap(1000, 220);
        using var g = Graphics.FromImage(image);
        g.Clear(Color.FromArgb(30, 26, 38));
        g.TextRenderingHint = System.Drawing.Text.TextRenderingHint.AntiAliasGridFit;
        using var tile = new SolidBrush(Color.FromArgb(61, 50, 76));
        using var text = new SolidBrush(Color.White);
        using var arrow = new SolidBrush(Color.FromArgb(213, 186, 249));
        using var font = new Font("Segoe UI", 21, FontStyle.Bold, GraphicsUnit.Pixel);
        using var format = new StringFormat { Alignment = StringAlignment.Center, LineAlignment = StringAlignment.Center };
        for (int i = 0; i < labels.Length; i++)
        {
            var box = new RectangleF(20 + 335 * i, 50, 285, 120);
            g.FillRectangle(tile, box);
            g.DrawString(labels[i], font, text, box, format);
            if (i < labels.Length - 1) g.DrawString("→", font, arrow, new RectangleF(box.Right, 50, 50, 120), format);
        }
        return image;
    }
}

internal sealed record GuideVisual(string Resource, string Description, string Caption);

internal sealed record GuideStep(string Title, string Action, string Note, string Illustration,
    string Description, string Continue, GuideVisual[]? Screenshots = null)
{
    internal GuideVisual[] Visuals =>
        [.. Screenshots ?? [], new(Illustration, Description, UiLanguage.Text("Ilustrační schéma", "Illustrated steps"))];
}
