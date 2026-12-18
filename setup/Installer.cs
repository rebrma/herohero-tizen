using System.Diagnostics;
using System.Net;
using System.Net.Sockets;
using System.Text.Json;
using System.Text.RegularExpressions;
using TizenSdb.SdbClient;

namespace HeroheroTV.Setup;

internal sealed record Report(string Kind, string Message = "", string Detail = "", int Percent = 0);
internal sealed record Result(Report Final, bool RequestedInstall);

internal static class Installer
{
    internal static readonly TimeSpan ConnectTimeout = TimeSpan.FromSeconds(15);
    internal static readonly TimeSpan InstallTimeout = TimeSpan.FromMinutes(3);
    internal static readonly TimeSpan LaunchTimeout = TimeSpan.FromSeconds(18);
    private const string DefaultStaging = "/opt/usr/apps/tmp";
    private const string LegacyStaging = "/home/owner/share/tmp/sdk_tools";
    private static readonly Version OldestSupported = new(6, 5);

    internal static IPAddress? ParseAddress(string input)
    {
        if (!Regex.IsMatch(input, @"\A(?:[0-9]{1,3}\.){3}[0-9]{1,3}\z") ||
            !IPAddress.TryParse(input, out var address) ||
            address.AddressFamily != AddressFamily.InterNetwork ||
            address.ToString() != input)
            return null;
        var bytes = address.GetAddressBytes();
        return bytes[0] is 0 or >= 224 ? null : address;
    }

    internal static async Task<Result> RunAsync(string operation, IPAddress ip, string profile,
        TimeSpan timeout, Action<Report> progress, CancellationToken cancellation)
    {
        var start = new ProcessStartInfo
        {
            FileName = Environment.ProcessPath ?? throw new InvalidOperationException("Cesta k EXE chybí."),
            UseShellExecute = false,
            RedirectStandardOutput = true,
            RedirectStandardError = true,
            CreateNoWindow = true
        };
        foreach (var arg in new[] { "--worker", profile, operation, ip.ToString() })
            start.ArgumentList.Add(arg);

        using var worker = Process.Start(start) ?? throw new InvalidOperationException("Instalační služba se nespustila.");
        var errors = worker.StandardError.ReadToEndAsync();
        using var deadline = CancellationTokenSource.CreateLinkedTokenSource(cancellation);
        deadline.CancelAfter(timeout);
        bool installRequested = false;
        Report? final = null;
        try
        {
            while (await worker.StandardOutput.ReadLineAsync(deadline.Token).ConfigureAwait(false) is { } line)
            {
                var report = JsonSerializer.Deserialize<Report>(line)
                    ?? throw new InvalidDataException("Instalační služba vrátila neplatný výsledek.");
                if (report.Kind == "installing")
                    installRequested = true;
                if (report.Kind is "ok" or "error")
                    final = report;
                else
                    progress(report);
            }
            await worker.WaitForExitAsync(deadline.Token).ConfigureAwait(false);
            if (worker.ExitCode != 0 || final is null)
                final = new Report("error", "Instalační služba se neočekávaně ukončila.", Limit(await errors));
            return new Result(final, installRequested);
        }
        catch (OperationCanceledException)
        {
            bool cancelled = cancellation.IsCancellationRequested;
            return new Result(new Report(cancelled ? "cancelled" : "timeout",
                cancelled ? "Přerušeno." : "Televizor neodpověděl v časovém limitu."), installRequested);
        }
        finally
        {
            // The timeout applies to the single private child. It never stops Samsung Studio or another SDB session.
            if (!worker.HasExited)
            {
                try { worker.Kill(); }
                catch (InvalidOperationException) when (worker.HasExited) { }
                await worker.WaitForExitAsync().WaitAsync(TimeSpan.FromSeconds(2)).ConfigureAwait(false);
            }
        }
    }

    internal static async Task WorkAsync(string profile, string operation, IPAddress ip, Action<Report> send)
    {
        if (profile != "real")
        {
            await DemoAsync(profile, operation, send);
            return;
        }
        if (operation is not ("connect" or "install" or "launch"))
            throw new ArgumentException("Neznámá instalační operace.");

        using var package = operation == "install" ? Package.ReadVerified() : null;
        var keyDirectory = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
            "HeroheroTV", "WindowsInstaller", "Sdb");
        Directory.CreateDirectory(keyDirectory);
        SdbTcpDevice.KeyDirectory = keyDirectory;
        await using var tv = new SdbTcpDevice(ip);
        send(new Report("status", "Navazuji spojení s televizorem…"));
        try
        {
            using var guard = await LockKeyDirectoryAsync(keyDirectory);
            await tv.ConnectAsync();
        }
        catch (Exception error) when (error is IOException or SocketException or TimeoutException or OperationCanceledException)
        {
            send(new Report("error", "Zkontrolujte IP adresu TV, Developer mode a připojení ke stejné síti. Pokud je stejná TV připojená v Tizen Studio nebo v jiném instalátoru, odpojte ji tam a zkuste Připojit TV znovu.",
                Limit(error.Message)));
            return;
        }

        if (operation == "launch")
        {
            var reply = await tv.ShellCommandAsync("0 was_execute " + Package.AppId);
            send(LaunchReply(reply));
            return;
        }

        var caps = await tv.CapabilityAsync();
        if (caps.Count == 0)
        {
            send(new Report("error", "Zařízení neposkytlo informace o platformě Tizen. Zkontrolujte IP adresu TV."));
            return;
        }
        var platform = caps.GetValueOrDefault("platform_version", "").Trim();
        if (Version.TryParse(platform, out var version) && version < OldestSupported)
        {
            send(new Report("error", "Tento televizor má starší Tizen. Herohero TV vyžaduje Tizen 6.5 nebo novější.",
                $"Tizen {version}"));
            return;
        }
        if (operation == "connect")
        {
            send(new Report("ok", "Televizor je připravený.", Version.TryParse(platform, out _) ? $"Tizen {platform}" : ""));
            return;
        }

        var staging = caps.GetValueOrDefault("sdk_toolpath", DefaultStaging).Trim().TrimEnd('/');
        if (staging is not (DefaultStaging or LegacyStaging))
        {
            send(new Report("error", "Televizor uvedl nepodporovanou instalační složku.", Limit(staging)));
            return;
        }
        var remote = staging + "/" + Package.FileName;
        send(new Report("transfer", "Přenáším aplikaci do televizoru…"));
        int lastPercent = -1;
        await tv.PushAsync(package!, remote, new InlineProgress<double>(value =>
        {
            var percent = Math.Clamp((int)value, 0, 100);
            if (percent <= lastPercent) return;
            lastPercent = percent;
            send(new Report("transfer", "Přenáším aplikaci do televizoru…", Percent: percent));
        }));

        send(new Report("installing", "Televizor instaluje aplikaci…"));
        var installReply = new List<string>();
        await foreach (var line in tv.ShellCommandLinesAsync($"0 vd_appinstall {Package.AppId} {remote}"))
        {
            if (string.IsNullOrWhiteSpace(line)) continue;
            if (installReply.Count >= 1024)
                throw new IOException("Televizor vrátil příliš dlouhou odpověď.");
            installReply.Add(Limit(line));
        }
        send(InstallReply(string.Join('\n', installReply)));
    }

    private static async Task<FileStream> LockKeyDirectoryAsync(string directory)
    {
        var path = Path.Combine(directory, "connect.lock");
        while (true)
        {
            try { return new FileStream(path, FileMode.OpenOrCreate, FileAccess.ReadWrite, FileShare.None); }
            catch (IOException error) when ((error.HResult & 0xffff) is 32 or 33) { await Task.Delay(150); }
        }
    }

    internal static Report InstallReply(string output)
    {
        if (Has(output, "download failed[116]"))
            return new Report("error", "Televizor nemá dost volného místa. Uvolněte místo a zkuste to znovu.", Limit(output));
        if (Regex.IsMatch(output, @"install failed\[(?:118012|118,\s*-12)\]", RegexOptions.IgnoreCase))
            return new Report("error", "Televizor odmítl podpis. Pro aktualizaci musí balíček podepsat stejný autor. U modelů vyžadujících certifikát Samsung použijte podpis s oprávněním pro svou TV.", Limit(output));
        if (Regex.IsMatch(output, @"install failed\[118,\s*-4\]", RegexOptions.IgnoreCase))
            return new Report("error", "Televizor balíček odmítl kvůli verzi Tizen nebo pravidlům podpisu tohoto modelu.", Limit(output));
        if (Has(output, "install failed") || Has(output, "download failed") || Has(output, "val[fail]") ||
            Has(output, "not allowed") || Has(output, "transport connection") || Has(output, "connection reset") ||
            Regex.IsMatch(output, @"(?m)^\s*(?:error\b|closed\s*$|(?:install )?aborted\b)", RegexOptions.IgnoreCase))
            return new Report("error", "Televizor instalaci odmítl. Podrobnosti obsahují jeho odpověď.", Limit(output));
        if (Regex.IsMatch(output, @"(?m)^\s*(?:app_id\[HhPrivTv01(?:\.Viewer)?\]\s+)?install completed\s*$", RegexOptions.IgnoreCase))
            return new Report("ok", "Televizor potvrdil dokončení instalace.", Limit(output));
        return new Report("error", "Televizor nepotvrdil dokončení. Zkontrolujte Herohero TV v nabídce Apps.", Limit(output));
    }

    internal static Report LaunchReply(string reply)
    {
        if (!Has(reply, "failed") && !Has(reply, "denied") && !Has(reply, "not permitted") &&
            Regex.IsMatch(reply, @"(?m)^\s*app_id\[HhPrivTv01(?:\.Viewer)?\]\s+launched\s*$", RegexOptions.IgnoreCase))
            return new Report("ok", "Televizor spustil Herohero TV.", Limit(reply));
        return new Report("error", "Televizor spuštění nepotvrdil. Otevřete Herohero TV v nabídce Apps.", Limit(reply));
    }

    private static bool Has(string text, string part) => text.Contains(part, StringComparison.OrdinalIgnoreCase);

    internal static string Limit(string text)
    {
        const int maxLength = 3800;
        return new string(text.Take(maxLength)
            .Where(character => !char.IsControl(character) || character is '\r' or '\n' or '\t').ToArray()).Trim();
    }

    private static async Task DemoAsync(string profile, string operation, Action<Report> send)
    {
        if (profile == "demo-timeout" && operation == "connect")
        {
            send(new Report("status", "Simuluji televizor, který neodpovídá…"));
            await Task.Delay(Timeout.InfiniteTimeSpan);
        }
        switch (operation)
        {
            case "connect":
                await Task.Delay(650);
                send(new Report("ok", "Simulované spojení je připravené.", "Tizen 6.5"));
                break;
            case "install":
                using (Package.ReadVerified()) { }
                for (int percent = 0; percent <= 100; percent += 10)
                {
                    send(new Report("transfer", "Simuluji přenos balíčku…", Percent: percent));
                    await Task.Delay(135);
                }
                send(new Report("installing", "Simuluji instalaci na televizoru…"));
                await Task.Delay(profile == "demo-cancel-install" ? TimeSpan.FromMinutes(5) : TimeSpan.FromSeconds(1));
                send(InstallReply(profile == "demo-install-error"
                    ? $"app_id[{Package.AppId}] install failed[118, -12]\ncmd_ret:0"
                    : $"app_id[{Package.AppId}] installing[100]\napp_id[{Package.AppId}] install completed"));
                break;
            case "launch":
                await Task.Delay(450);
                send(LaunchReply($"app_id[{Package.AppId}] launched"));
                break;
            default:
                throw new ArgumentException("Neznámá operace simulace.");
        }
    }

    private sealed class InlineProgress<T>(Action<T> apply) : IProgress<T>
    {
        public void Report(T value) => apply(value);
    }
}

