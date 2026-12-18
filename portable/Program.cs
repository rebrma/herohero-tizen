using System.Net;
using System.Net.NetworkInformation;
using System.Net.Sockets;
using System.Text;
using System.Text.Json;
using static HeroheroTV.Setup.CliLanguage;

namespace HeroheroTV.Setup;

internal static class Program
{
    private static readonly string[] Notices =
        ["third-party.txt", "runtime-license.txt", "runtime-notices.txt", "xml-notices.txt", "pkcs-notices.txt"];

    private static async Task<int> Main(string[] args)
    {
        Console.OutputEncoding = new UTF8Encoding(false);
        try
        {
            bool chooseLanguage = args.Length == 0 && !Console.IsInputRedirected;
            if (!Select(ref args)) { Console.Error.WriteLine("Použijte / Use --lang cs|en."); return 2; }
            if (args is ["--worker", var profile, var operation, var address] &&
                profile is "real" or "demo" or "demo-install-error" &&
                operation is "connect" or "install" or "launch" && Installer.ParseAddress(address) is { } workerIp)
                return await WorkerAsync(profile, operation, workerIp);

            if (args is ["--help"] or ["-h"]) { Console.WriteLine(Usage); return 0; }
            if (args is ["--licenses"])
            {
                foreach (var name in Notices)
                {
                    using var reader = new StreamReader(Package.Resource(name));
                    Console.WriteLine(reader.ReadToEnd());
                }
                return 0;
            }
            if (args is ["--self-test"]) return await SelfTestAsync();
            if (!ReadOptions(args, out var addressOption, out var launch)) { Console.Error.WriteLine(Usage); return 2; }

            using var cancel = new CancellationTokenSource();
            Console.CancelKeyPress += (_, e) => { e.Cancel = true; cancel.Cancel(); };
            if (chooseLanguage) await CliLanguage.ChooseAsync(cancel.Token);
            return await InstallAsync(addressOption, launch, cancel.Token);
        }
        catch (OperationCanceledException) { Console.Error.WriteLine(Text("Přerušeno.", "Cancelled.")); return 130; }
        catch (Exception error) { Console.Error.WriteLine(Installer.Limit(error.Message)); return 1; }
    }

    private static bool ReadOptions(string[] args, out IPAddress? ip, out bool? launch)
    {
        ip = null;
        launch = null;
        for (int i = 0; i < args.Length; i++)
        {
            switch (args[i])
            {
                case "--tv" when ip is null && i + 1 < args.Length:
                    ip = Installer.ParseAddress(args[++i]);
                    if (ip is null) { Console.Error.WriteLine(Text("Neplatná IPv4 adresa TV.", "Invalid TV IPv4 address.")); return false; }
                    break;
                case "--launch" or "--no-launch" when launch is null:
                    launch = args[i] == "--launch";
                    break;
                default:
                    return false;
            }
        }
        return true;
    }

    private static void ShowGuide()
    {
        Console.WriteLine(Guide);
        var interfaces = NetworkInterface.GetAllNetworkInterfaces().Where(n =>
            n.OperationalStatus == OperationalStatus.Up && n.NetworkInterfaceType != NetworkInterfaceType.Loopback);
        foreach (var adapter in interfaces)
        {
            foreach (var address in adapter.GetIPProperties().UnicastAddresses.Select(a => a.Address)
                         .Where(a => a.AddressFamily == AddressFamily.InterNetwork && !IPAddress.IsLoopback(a)))
                Console.WriteLine($"   {adapter.Name} · {Text("IP počítače", "computer IP")} {address}");
        }
        Console.WriteLine(RestartGuide);
    }

    private static async Task<int> InstallAsync(IPAddress? ip, bool? launch, CancellationToken stop)
    {
        using (Package.ReadVerified()) { }
        if (ip is null)
        {
            ShowGuide();
            do
            {
                Console.Write(Text("IPv4 adresa TV (Enter ukončí průvodce): ", "TV IPv4 address (press Enter to exit): "));
                var input = await Console.In.ReadLineAsync(stop);
                if (string.IsNullOrWhiteSpace(input)) return 0;
                ip = Installer.ParseAddress(input.Trim());
                if (ip is null) Console.WriteLine(Text("Zadejte čtyři desetinná čísla oddělená tečkou.", "Enter four decimal numbers separated by dots."));
            } while (ip is null);
        }
        Console.WriteLine(Text($"Připojuji televizor {ip}…", $"Connecting to TV at {ip}…"));
        var result = await Run("connect", ip, stop);
        if (result != 0) return result;
        result = await Run("install", ip, stop);
        if (result != 0) return result;
        if (launch is null && !Console.IsInputRedirected)
        {
            Console.Write(Text("Spustit Herohero TV hned? [a/N] ", "Launch Herohero TV now? [y/N] "));
            var answer = (await Console.In.ReadLineAsync(stop))?.Trim().ToLowerInvariant();
            launch = answer is "a" or "ano" or "y" or "yes";
        }
        if (launch == true && (result = await Run("launch", ip, stop)) != 0) return result;
        Console.WriteLine(Text("Na TV otevřete Herohero TV → Přihlásit se a zadejte e-mail a heslo svého účtu Herohero.", "On your TV, open Herohero TV → Sign in and enter your Herohero account email and password."));
        return 0;
    }

    private static async Task<int> Run(string operation, IPAddress ip, CancellationToken stop)
    {
        var timeout = operation switch {
            "install" => Installer.InstallTimeout, "launch" => Installer.LaunchTimeout, _ => Installer.ConnectTimeout
        };
        int lastTenth = -1;
        var result = await Installer.RunAsync(operation, ip, "real", timeout, report =>
        {
            if (report.Kind == "transfer")
            {
                int tenth = report.Percent / 10;
                if (tenth == lastTenth) return;
                lastTenth = tenth;
                Console.WriteLine($"{report.Message} {report.Percent} %");
            }
            else Console.WriteLine(report.Message);
        }, stop);
        var output = result.Final.Kind == "ok" ? Console.Out : Console.Error;
        output.WriteLine(result.Final.Message);
        if (result.Final.Detail != "") output.WriteLine(result.Final.Detail);
        if (result.RequestedInstall && result.Final.Kind is "timeout" or "cancelled")
            output.WriteLine(Text("TV už obdržela požadavek na instalaci. Před opakováním zkontrolujte aplikaci v nabídce Apps.", "The TV has received the install request. Check the Apps menu before you retry."));
        return result.Final.Kind switch { "ok" => 0, "cancelled" => 130, _ => 1 };
    }

    private static async Task<int> WorkerAsync(string profile, string operation, IPAddress ip)
    {
        using var output = new StreamWriter(Console.OpenStandardOutput(), new UTF8Encoding(false)) { AutoFlush = true };
        void Send(Report report) => output.WriteLine(JsonSerializer.Serialize(report));
        Console.SetOut(TextWriter.Null);
        Console.SetError(TextWriter.Null);
        try
        {
            if (profile == "real" && !OperatingSystem.IsWindows())
            {
                // Use the same key directory as the shared SDB transport and restrict its permissions.
                var directory = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData,
                    Environment.SpecialFolderOption.Create), "HeroheroTV", "WindowsInstaller", "Sdb");
                var mode = UnixFileMode.UserRead | UnixFileMode.UserWrite | UnixFileMode.UserExecute;
                Directory.CreateDirectory(directory, mode);
                File.SetUnixFileMode(directory, mode);
            }
            await Installer.WorkAsync(profile, operation, ip, Send);
        }
        catch (Exception error) { Send(new Report("error", Text("Operaci se nepodařilo dokončit.", "The operation could not be completed."), Installer.Limit(error.Message))); }
        return 0;
    }

    private static async Task<int> SelfTestAsync()
    {
        using (var widget = Package.ReadVerified())
        {
            Console.WriteLine($"WGT {Package.Version} · SHA-256 {Package.ExpectedHash} · {widget.Length} B");
            var changedBytes = widget.ToArray();
            changedBytes[0] ^= 1;
            using var changed = new MemoryStream(changedBytes);
            try
            {
                Package.Verify(changed);
                throw new InvalidOperationException(Text("Poškozený WGT prošel ověřením.", "A corrupted WGT passed verification."));
            }
            catch (InvalidDataException) { /* Expected result for modified content. */ }
        }
        foreach (var name in Notices)
            using (var resource = Package.Resource(name))
                if (resource.Length < 100) throw new InvalidDataException(Text("Neúplné licenční údaje.", "Incomplete license information."));

        if (Installer.ParseAddress("192.0.2.10") is null || Installer.ParseAddress("255.0.0.1") is not null ||
            Installer.ParseAddress("127.1") is not null ||
            Installer.InstallReply("app_id[Other.Viewer] install completed").Kind != "error" ||
            Installer.LaunchReply("app_id[Other.Viewer] launched").Kind != "error")
            throw new InvalidDataException(Text("Test adres nebo odpovědí selhal.", "Address or response parsing test failed."));

        foreach (var (operation, profile) in new[] {
                     ("connect", "demo"), ("install", "demo"), ("launch", "demo"), ("install", "demo-install-error") })
        {
            bool refused = profile == "demo-install-error";
            var result = await Installer.RunAsync(operation, IPAddress.Loopback, profile, TimeSpan.FromSeconds(20),
                _ => { }, CancellationToken.None);
            var expectedMessage = operation switch {
                "install" => Installer.InstallReply(result.Final.Detail).Message,
                "launch" => Installer.LaunchReply(result.Final.Detail).Message,
                _ => result.Final.Message
            };
            if (result.Final.Message != expectedMessage || result.Final.Kind != (refused ? "error" : "ok") ||
                result.RequestedInstall != (operation == "install"))
                throw new InvalidDataException($"{Text("Simulace selhala", "Simulation failed")} ({operation} / {profile}). {result.Final.Message} {result.Final.Detail}");
        }
        Console.WriteLine(Text("OK · ověřený balíček, licence a simulované připojení, instalace, odmítnutí podpisu i spuštění.", "OK · package and licenses verified. Simulated connection, installation, signature rejection and launch passed."));
        return 0;
    }
}
