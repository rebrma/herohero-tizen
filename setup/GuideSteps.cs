namespace HeroheroTV.Setup;

internal static class GuideSteps
{
    internal const string WindowsGuide =
        "https://support.microsoft.com/cs-cz/windows/experience/connectivity-networking/essential-network-settings-and-tasks-in-windows";
    private const string SamsungCaption = "Ukázka z Tizen 9 · Samsung · CC BY 3.0";

    internal static readonly GuideStep[] All =
    [
        new("Otevřete Aplikace na TV",
            "Na ovladači stiskněte Domů (tlačítko s domečkem). Vyberte Aplikace / Apps a stiskněte prostřední tlačítko OK.",
            "Počítač i televizor připojte ke stejné domácí síti.",
            "guide.01-apps.png", "Ovladač s tlačítkem Domů a položka Aplikace v nabídce na TV.", "Mám otevřené Aplikace",
            [Samsung(1, "Položka Apps v nabídce Domů televizoru.")]),
        new("Zadejte na TV kód 12345",
            "V Aplikacích otevřete Nastavení aplikací (ozubené kolečko nebo položka níže) a zadejte 12345. Na ovladači bez číslic stiskněte 123, případně kombinované tlačítko, dokud se neukážou čísla.",
            "Vyberte číslice šipkami a potvrzujte je OK. Je-li vedle kódu tlačítko Hotovo / Done, potvrďte ho. Když se okno Developer mode neotevře, zkuste zadat kód přímo na hlavní obrazovce Aplikace.",
            "guide.02-code.png", "Číselná klávesnice televizoru a pořadí 1, 2, 3, 4, 5.", "Vidím Developer mode",
            [Samsung(3, "Číselná klávesnice s kódem 12345 a tlačítkem Done."), Samsung(2, "Položka App Settings na obrazovce Apps.")]),
        new("Zapněte Developer mode",
            "V okně na TV vyberte On. Do pole Host PC IP opište níže uvedenou IP adresu tohoto počítače a potvrďte OK.",
            "Má-li TV čtyři políčka, do každého opište jednu část adresy mezi tečkami. Nuly na ukázce jsou výchozí hodnota.",
            "guide.03-host.png", "Okno Developer mode s volbou On a polem Host PC IP pro IP počítače.", "Uložil jsem nastavení",
            [Samsung(4, "Dialog Developer mode před zapnutím. Viditelné jsou volba On, čtyři políčka Host PC IP a tlačítko OK.")]),
        new("Restartujte televizor",
            "Podržte vypínač na ovladači, dokud se TV sama znovu nezapne. Může to trvat asi pět sekund.",
            "Pokud ovladač TV takto nerestartuje, vypněte ji, vytáhněte napájecí kabel ze zásuvky na 30 sekund a po zapojení TV zapněte.",
            "guide.04-restart.png", "Úplný restart televizoru podržením vypínače nebo krátkým odpojením napájení.", "TV je po restartu"),
        new("Ověřte, že je režim zapnutý",
            "Na televizoru znovu otevřete Domů → Aplikace / Apps. Nahoře hledejte označení Develop Mode. Pokud ho nevidíte, otevřete také Nastavení aplikací.",
            "Pokud nápis chybí, vraťte se tlačítkem Zpět ke kontrole nastavení a restartu.",
            "guide.05-check.png", "Označení Develop Mode na obrazovce Aplikace po restartu.", "Vidím Develop Mode",
            [Samsung(5, "Označení Develop Mode nahoře v nastavení aplikací.")]),
        new("Zjistěte IP adresu televizoru",
            "Na TV otevřete Domů → Nastavení → Všechna nastavení → Připojení → Síť → Stav sítě → Nastavení IP. Opište řádek IP adresa.",
            "U některých modelů je Síť pod položkou Obecné. IP adresu televizoru zadáte na další obrazovce v počítači.",
            "guide.06-network.png", "Síťová nastavení televizoru a řádek s IP adresou TV.", "Zadat IP televizoru")
    ];

    internal static readonly GuideVisual Install = new("guide.08-install.png",
        "Podepsaný balíček prochází kontrolou v počítači, přenosem po síti a instalací v televizoru.", "Postup instalace");
    internal static readonly GuideVisual Login = new("guide.07-login.png",
        "Přihlášení v Herohero TV s prázdnými poli E-mail a Heslo.", "Přihlášení v Herohero TV");

    internal const int HostIpStep = 2;

    private static GuideVisual Samsung(int number, string description) =>
        new($"guide.samsung-tizen9-{number}.png", description, SamsungCaption);

    internal static Bitmap LoadIllustration(GuideVisual visual)
    {
        using var resource = Package.Resource(visual.Resource);
        using var image = Image.FromStream(resource);
        return new Bitmap(image);
    }
}

internal sealed record GuideVisual(string Resource, string Description, string Caption);

internal sealed record GuideStep(string Title, string Action, string Note, string Illustration,
    string Description, string Continue, GuideVisual[]? Screenshots = null)
{
    internal GuideVisual[] Visuals =>
        [.. Screenshots ?? [], new(Illustration, Description, "Ilustrační schéma")];
}
