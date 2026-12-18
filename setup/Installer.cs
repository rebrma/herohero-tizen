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
            FileName = Environment.ProcessPath ?? throw new InvalidOperationException(UiLanguage.Text("Cesta k EXE chybí.", "Cannot locate the installer executable.")),
            UseShellExecute = false,
            RedirectStandardOutput = true,
            RedirectStandardError = true,
            CreateNoWindow = true
        };
        start.Environment["HEROHERO_UI_LANG"] = UiLanguage.Code;
        foreach (var arg in new[] { "--worker", profile, operation, ip.ToString() })
            start.ArgumentList.Add(arg);

        using var worker = Process.Start(start) ?? throw new InvalidOperationException(UiLanguage.Text("Instalační služba se nespustila.", "The installation process could not start."));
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
                    ?? throw new InvalidDataException(UiLanguage.Text("Instalační služba vrátila neplatný výsledek.", "The installation process returned an invalid result."));
                if (report.Kind == "installing")
                    installRequested = true;
                if (report.Kind is "ok" or "error")
                    final = report;
                else
                    progress(report);
            }
            await worker.WaitForExitAsync(deadline.Token).ConfigureAwait(false);
            if (worker.ExitCode != 0 || final is null)
                final = new Report("error", UiLanguage.Text("Instalační služba se neočekávaně ukončila.", "The installation process stopped unexpectedly."), Limit(await errors));
            return new Result(final, installRequested);
        }
        catch (OperationCanceledException)
        {
            bool cancelled = cancellation.IsCancellationRequested;
            return new Result(new Report(cancelled ? "cancelled" : "timeout",
                cancelled ? UiLanguage.Text("Přerušeno.", "Cancelled.") : UiLanguage.Text("Televizor neodpověděl v časovém limitu.", "The TV did not respond in time.")), installRequested);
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
            throw new ArgumentException(UiLanguage.Text("Neznámá instalační operace.", "Unknown installation operation."));

        using var package = operation == "install" ? Package.ReadVerified() : null;
        var keyDirectory = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
            "HeroheroTV", "WindowsInstaller", "Sdb");
        Directory.CreateDirectory(keyDirectory);
        SdbTcpDevice.KeyDirectory = keyDirectory;
        await using var tv = new SdbTcpDevice(ip);
        send(new Report("status", UiLanguage.Text("Navazuji spojení s televizorem…", "Connecting to the TV…")));
        try
        {
            using var guard = await LockKeyDirectoryAsync(keyDirectory);
            await tv.ConnectAsync();
        }
        catch (Exception error) when (error is IOException or SocketException or TimeoutException or OperationCanceledException)
        {
            send(new Report("error", UiLanguage.Text("Zkontrolujte IP adresu TV, Developer mode a připojení ke stejné síti. Pokud je stejná TV připojená v Tizen Studio nebo v jiném instalátoru, odpojte ji tam a zkuste Připojit TV znovu.", "Check the TV IP address, Developer Mode and that both devices are on the same network. If another installer or Tizen Studio is connected to this TV, disconnect it there and try Connect again."),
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
            send(new Report("error", UiLanguage.Text("Zařízení neposkytlo informace o platformě Tizen. Zkontrolujte IP adresu TV.", "The device did not report its Tizen platform. Check the TV IP address.")));
            return;
        }
        var platform = caps.GetValueOrDefault("platform_version", "").Trim();
        if (Version.TryParse(platform, out var version) && version < OldestSupported)
        {
            send(new Report("error", UiLanguage.Text("Tento televizor má starší Tizen. Herohero TV vyžaduje Tizen 6.5 nebo novější.", "Herohero TV requires Tizen 6.5 or later. This TV reported an earlier version."),
                $"Tizen {version}"));
            return;
        }
        if (operation == "connect")
        {
            send(new Report("ok", UiLanguage.Text("Televizor je připravený.", "The TV is ready."), Version.TryParse(platform, out _) ? $"Tizen {platform}" : ""));
            return;
        }

        var staging = caps.GetValueOrDefault("sdk_toolpath", DefaultStaging).Trim().TrimEnd('/');
        if (staging is not (DefaultStaging or LegacyStaging))
        {
            send(new Report("error", UiLanguage.Text("Televizor uvedl nepodporovanou instalační složku.", "The TV reported an unsupported installation directory."), Limit(staging)));
            return;
        }
        var remote = staging + "/" + Package.FileName;
        send(new Report("transfer", UiLanguage.Text("Přenáším aplikaci do televizoru…", "Transferring the application to the TV…")));
        int lastPercent = -1;
        await tv.PushAsync(package!, remote, new InlineProgress<double>(value =>
        {
            var percent = Math.Clamp((int)value, 0, 100);
            if (percent <= lastPercent) return;
            lastPercent = percent;
            send(new Report("transfer", UiLanguage.Text("Přenáším aplikaci do televizoru…", "Transferring the application to the TV…"), Percent: percent));
        }));

        send(new Report("installing", UiLanguage.Text("Televizor instaluje aplikaci…", "The TV is installing the application…")));
        var installReply = new List<string>();
        await foreach (var line in tv.ShellCommandLinesAsync($"0 vd_appinstall {Package.AppId} {remote}"))
        {
            if (string.IsNullOrWhiteSpace(line)) continue;
            if (installReply.Count >= 1024)
                throw new IOException(UiLanguage.Text("Televizor vrátil příliš dlouhou odpověď.", "The response from the TV was too long."));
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
            return new Report("error", UiLanguage.Text("Televizor nemá dost volného místa. Uvolněte místo a zkuste to znovu.", "The TV has insufficient storage. Free some space and try again."), Limit(output));
        if (Regex.IsMatch(output, @"install failed\[(?:118012|118,\s*-12)\]", RegexOptions.IgnoreCase))
            return new Report("error", UiLanguage.Text("Televizor odmítl podpis. Pro aktualizaci musí balíček podepsat stejný autor. U modelů vyžadujících certifikát Samsung použijte podpis s oprávněním pro svou TV.", "The TV rejected the signature. Updates require the same author signature. If this model requires a Samsung certificate, sign the package with a certificate for this TV."), Limit(output));
        if (Regex.IsMatch(output, @"install failed\[118,\s*-4\]", RegexOptions.IgnoreCase))
            return new Report("error", UiLanguage.Text("Televizor balíček odmítl kvůli verzi Tizen nebo pravidlům podpisu tohoto modelu.", "The TV rejected the package because of its Tizen version or this model’s signing requirements."), Limit(output));
        if (Has(output, "install failed") || Has(output, "download failed") || Has(output, "val[fail]") ||
            Has(output, "not allowed") || Has(output, "transport connection") || Has(output, "connection reset") ||
            Regex.IsMatch(output, @"(?m)^\s*(?:error\b|closed\s*$|(?:install )?aborted\b)", RegexOptions.IgnoreCase))
            return new Report("error", UiLanguage.Text("Televizor instalaci odmítl. Podrobnosti obsahují jeho odpověď.", "The TV rejected the installation. Open Details to see its response."), Limit(output));
        if (Regex.IsMatch(output, @"(?m)^\s*(?:app_id\[HhPrivTv01(?:\.Viewer)?\]\s+)?install completed\s*$", RegexOptions.IgnoreCase))
            return new Report("ok", UiLanguage.Text("Televizor potvrdil dokončení instalace.", "The TV confirmed that installation is complete."), Limit(output));
        return new Report("error", UiLanguage.Text("Televizor nepotvrdil dokončení. Zkontrolujte Herohero TV v nabídce Apps.", "The TV did not confirm installation. Check for Herohero TV in Apps."), Limit(output));
    }

    internal static Report LaunchReply(string reply)
    {
        if (!Has(reply, "failed") && !Has(reply, "denied") && !Has(reply, "not permitted") &&
            Regex.IsMatch(reply, @"(?m)^\s*app_id\[HhPrivTv01(?:\.Viewer)?\]\s+launched\s*$", RegexOptions.IgnoreCase))
            return new Report("ok", UiLanguage.Text("Televizor spustil Herohero TV.", "The TV launched Herohero TV."), Limit(reply));
        return new Report("error", UiLanguage.Text("Televizor spuštění nepotvrdil. Otevřete Herohero TV v nabídce Apps.", "The TV did not confirm launch. Open Herohero TV from Apps."), Limit(reply));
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
            send(new Report("status", UiLanguage.Text("Simuluji televizor, který neodpovídá…", "Simulating an unresponsive TV…")));
            await Task.Delay(Timeout.InfiniteTimeSpan);
        }
        switch (operation)
        {
            case "connect":
                await Task.Delay(650);
                send(new Report("ok", UiLanguage.Text("Simulované spojení je připravené.", "The simulated connection is ready."), "Tizen 6.5"));
                break;
            case "install":
                using (Package.ReadVerified()) { }
                for (int percent = 0; percent <= 100; percent += 10)
                {
                    send(new Report("transfer", UiLanguage.Text("Simuluji přenos balíčku…", "Simulating package transfer…"), Percent: percent));
                    await Task.Delay(135);
                }
                send(new Report("installing", UiLanguage.Text("Simuluji instalaci na televizoru…", "Simulating installation on the TV…")));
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
                throw new ArgumentException(UiLanguage.Text("Neznámá operace simulace.", "Unknown simulation operation."));
        }
    }

    private sealed class InlineProgress<T>(Action<T> apply) : IProgress<T>
    {
        public void Report(T value) => apply(value);
    }
}

