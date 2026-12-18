using System.Net;
using System.Net.NetworkInformation;
using System.Net.Sockets;

namespace HeroheroTV.Setup;

internal sealed partial class SetupForm : Form
{
    private static readonly Color Back = Color.FromArgb(22, 21, 28);
    private static readonly Color Rail = Color.FromArgb(16, 15, 21);
    private static readonly Color Surface = Color.FromArgb(42, 37, 51);
    private static readonly Color Ink = Color.FromArgb(249, 246, 254);
    private static readonly Color Muted = Color.FromArgb(205, 198, 215);
    private static readonly Color Accent = Color.FromArgb(213, 186, 249);
    private static readonly Color Danger = Color.FromArgb(255, 171, 166);

    private readonly string mode;
    private readonly FlowLayoutPanel content = Stack();
    private readonly FlowLayoutPanel steps = new() { Dock = DockStyle.Fill, WrapContents = false, Margin = Padding.Empty };
    private readonly Panel pageHost = new() { Dock = DockStyle.Fill, Margin = Padding.Empty };
    private readonly Button skipGuide = MakeButton("TV už mám připravenou");
    private readonly Label status = new()
    {
        AutoSize = false, Dock = DockStyle.Fill, TextAlign = ContentAlignment.MiddleLeft, ForeColor = Ink,
        Margin = new Padding(0, 7, 0, 0)
    };
    private readonly ProgressBar progress = new() { Dock = DockStyle.Fill, Visible = false, Margin = new Padding(0, 4, 0, 0) };
    private readonly Button primary = MakeButton("", true);
    private readonly Button back = MakeButton("Zpět");
    private readonly Button cancel = MakeButton("Přerušit");
    private readonly Button close = MakeButton("Zavřít");
    private readonly Button details = MakeButton("Podrobnosti");
    private readonly List<string> diagnostics = [];
    private TextBox? tvField;
    private LinkLabel? connectionGuide;
    private TableLayoutPanel? guidePanel;
    private IPAddress? selectedTv;
    private string platform = "";
    private string typedTv;
    private string? selectedHostIp;
    private int guideStep;
    private int page;
    private CancellationTokenSource? running;
    private bool IsDemo => mode != "real";

    internal SetupForm(string mode)
    {
        this.mode = mode;
        typedTv = IsDemo ? "192.0.2.20" : "";
        Text = IsDemo ? "Herohero TV pro Samsung TV • SIMULACE" : "Herohero TV pro Samsung TV";
        AutoScaleMode = AutoScaleMode.Dpi;
        StartPosition = FormStartPosition.CenterScreen;
        ClientSize = new Size(990, 622);
        MinimumSize = new Size(850, 540);
        Font = new Font("Segoe UI", 11F);
        BackColor = Back;
        ForeColor = Ink;
        Icon = System.Drawing.Icon.ExtractAssociatedIcon(Environment.ProcessPath!);

        var root = new TableLayoutPanel { Dock = DockStyle.Fill, ColumnCount = 2, RowCount = 1, Margin = Padding.Empty };
        root.ColumnStyles.Add(new ColumnStyle(SizeType.Absolute, 202));
        root.ColumnStyles.Add(new ColumnStyle(SizeType.Percent, 100));
        root.RowStyles.Add(new RowStyle(SizeType.Percent, 100));
        root.Controls.Add(BuildRail(), 0, 0);
        root.Controls.Add(BuildMain(), 1, 0);
        Controls.Add(root);

        primary.Click += async (_, _) => await NextAsync();
        back.Click += (_, _) => GoBack();
        skipGuide.Click += (_, _) => EnterConnection();
        cancel.Click += (_, _) => RequestCancel();
        close.Click += (_, _) => Close();
        details.Click += (_, _) => ShowText("Podrobnosti operace", string.Join(Environment.NewLine + Environment.NewLine, diagnostics));
        ShowPage(0);
        Shown += (_, _) => primary.Focus();
    }

    private Control BuildRail()
    {
        var rail = new TableLayoutPanel
        {
            Dock = DockStyle.Fill, ColumnCount = 1, RowCount = 8, BackColor = Rail,
            Padding = new Padding(18, 22, 18, 17), Margin = Padding.Empty
        };
        rail.ColumnStyles.Add(new ColumnStyle(SizeType.Percent, 100));
        rail.RowStyles.Add(new RowStyle(SizeType.Absolute, 151));
        rail.RowStyles.Add(new RowStyle(SizeType.AutoSize));
        rail.RowStyles.Add(new RowStyle(SizeType.AutoSize));
        rail.RowStyles.Add(new RowStyle(SizeType.AutoSize));
        rail.RowStyles.Add(new RowStyle(SizeType.Percent, 100));
        rail.RowStyles.Add(new RowStyle(SizeType.AutoSize));
        rail.RowStyles.Add(new RowStyle(SizeType.AutoSize));
        rail.RowStyles.Add(new RowStyle(SizeType.AutoSize));
        using var asset = Package.Resource("logo.png");
        using var logo = Image.FromStream(asset);
        var logoBox = new PictureBox
        {
            Image = new Bitmap(logo), Dock = DockStyle.Fill, SizeMode = PictureBoxSizeMode.Zoom, AccessibleName = "Logo Herohero TV"
        };
        logoBox.Disposed += (_, _) => logoBox.Image?.Dispose();
        rail.Controls.Add(logoBox, 0, 0);
        rail.Controls.Add(TextLabel("Herohero TV", 20, Ink, FontStyle.Bold, 205, 9), 0, 1);
        rail.Controls.Add(TextLabel("pro Samsung TV", 12, Muted, maxWidth: 205), 0, 2);
        rail.Controls.Add(TextLabel("Verze " + Package.Version, 10, Accent, FontStyle.Bold, 205, 11), 0, 3);

        if (IsDemo)
            rail.Controls.Add(TextLabel("SIMULACE\nTV se nepoužívá", 12, Accent, FontStyle.Bold, 205, 9), 0, 5);
        rail.Controls.Add(GuideLink("Zdroje návodu", ShowGuideSources, topGap: 9), 0, 6);
        var notices = MakeButton("Licence");
        notices.Margin = new Padding(0, 10, 0, 0);
        notices.Click += (_, _) =>
        {
            var resources = new[] { "third-party.txt", "dotnet-license.txt", "desktop-runtime-license.txt",
                "dotnet-notices.txt", "cryptography-notices.txt" };
            ShowText("Licence a oznámení", string.Join("\n\n================================\n\n",
                resources.Select(name => { using var reader = new StreamReader(Package.Resource(name)); return reader.ReadToEnd(); })));
        };
        rail.Controls.Add(notices, 0, 7);
        return rail;
    }

    private Control BuildMain()
    {
        var body = new TableLayoutPanel
        {
            Dock = DockStyle.Fill, Padding = new Padding(24, 18, 24, 14), Margin = Padding.Empty,
            ColumnCount = 1, RowCount = 5
        };
        body.ColumnStyles.Add(new ColumnStyle(SizeType.Percent, 100));
        body.RowStyles.Add(new RowStyle(SizeType.Absolute, 38));
        body.RowStyles.Add(new RowStyle(SizeType.Percent, 100));
        body.RowStyles.Add(new RowStyle(SizeType.AutoSize));
        body.RowStyles.Add(new RowStyle(SizeType.AutoSize));
        body.RowStyles.Add(new RowStyle(SizeType.Absolute, 47));
        body.Controls.Add(steps, 0, 0);
        content.Dock = DockStyle.Fill;
        content.AutoScroll = true;
        content.Margin = Padding.Empty;
        pageHost.Controls.Add(content);
        body.Controls.Add(pageHost, 0, 1);
        status.Height = 47;
        status.Visible = false;
        progress.Height = 13;
        body.Controls.Add(status, 0, 2);
        body.Controls.Add(progress, 0, 3);

        var footer = new Panel { Dock = DockStyle.Fill, Margin = Padding.Empty };
        var right = new FlowLayoutPanel
        {
            Dock = DockStyle.Right, AutoSize = true, WrapContents = false, FlowDirection = FlowDirection.RightToLeft,
            Padding = new Padding(0, 7, 0, 0)
        };
        right.Controls.Add(primary);
        right.Controls.Add(close);
        right.Controls.Add(back);
        footer.Controls.Add(right);
        details.Location = new Point(0, 10);
        cancel.Location = new Point(0, 10);
        skipGuide.Margin = Padding.Empty;
        skipGuide.Location = new Point(0, 7);
        footer.Controls.Add(details);
        footer.Controls.Add(cancel);
        footer.Controls.Add(skipGuide);
        body.Controls.Add(footer, 0, 4);
        pageHost.ClientSizeChanged += (_, _) => FitContentLabels();
        return body;
    }

    private void ShowPage(int next)
    {
        if (page == 1 && tvField is not null)
            typedTv = tvField.Text.Trim();
        page = next;
        SuspendLayout();
        content.SuspendLayout();
        while (content.Controls.Count > 0) content.Controls[0].Dispose();
        tvField = null;
        connectionGuide = null;
        guidePanel?.Dispose();
        guidePanel = null;
        content.Visible = page != 0;
        while (steps.Controls.Count > 0) steps.Controls[0].Dispose();
        string[] names = [page == 0 ? $"Příprava TV  {guideStep + 1}/{GuideSteps.All.Length}" : "Příprava TV",
            "Připojení", "Instalace", "Hotovo"];
        for (int i = 0; i < names.Length; i++)
        {
            var active = page == i;
            var item = TextLabel((i + 1) + "   " + names[i], 10, active ? Accent : Muted,
                active ? FontStyle.Bold : FontStyle.Regular, topGap: 3);
            item.Padding = new Padding(0, 2, 16, 3);
            steps.Controls.Add(item);
        }
        switch (page)
        {
            case 0:
                ShowGuideStep();
                break;
            case 1:
                Connection();
                break;
            case 2:
                ReviewInstall();
                break;
            case 3:
                Done();
                break;
        }
        content.ResumeLayout();
        FitContentLabels();
        UpdateControls();
        ResumeLayout();
        if (Visible)
        {
            if (page == 1) tvField!.Focus();
            else primary.Focus();
        }
    }

    private void Connection()
    {
        Title("Připojte televizor");
        Paragraph("Opište IP adresu z nabídky TV Síť → Stav sítě → Nastavení IP.");
        content.Controls.Add(TextLabel("IP adresa televizoru", 11, Ink, FontStyle.Bold, topGap: 22));
        tvField = new TextBox
        {
            AccessibleName = "IP adresa televizoru", Text = typedTv,
            Width = 288, MaxLength = 32, Margin = new Padding(0, 5, 0, 0), BorderStyle = BorderStyle.FixedSingle,
            PlaceholderText = "např. 192.168.1.20", BackColor = Surface, ForeColor = Ink, Font = new Font("Segoe UI", 13)
        };
        tvField.TextChanged += (_, _) => { if (running is null) SetStatus(""); };
        content.Controls.Add(tvField);
        Paragraph("Při připojování nechte TV zapnutou a ve stejné síti jako počítač. Pokud TV požádá o povolení připojení, potvrďte ho.", 19);
        connectionGuide = GuideLink("Otevřít návod k přípravě televizoru", OpenGuide, topGap: 18);
        content.Controls.Add(connectionGuide);
        primary.Text = "Připojit TV";
        tvField.Select();
    }

    private void AddIllustration(GuideVisual visual)
    {
        var picture = new PictureBox
        {
            Image = GuideSteps.LoadIllustration(visual),
            Width = 480, Height = visual == GuideSteps.Login ? 155 : 88,
            SizeMode = PictureBoxSizeMode.Zoom, AccessibleName = visual.Description,
            Margin = new Padding(0, 10, 0, 3), Cursor = Cursors.Hand
        };
        void Zoom() => ShowIllustration(visual.Caption, visual, picture.Image!);
        picture.Click += (_, _) => Zoom();
        picture.Disposed += (_, _) => picture.Image?.Dispose();
        content.Controls.Add(picture);
        content.Controls.Add(GuideLink("Zvětšit obrázek", Zoom));
    }

    private void ReviewInstall()
    {
        Title("Nainstalujte Herohero TV");
        Paragraph($"Připojili jste se k TV {selectedTv}{(platform.Length > 0 ? " · " + platform : "")}.");
        content.Controls.Add(TextLabel("Herohero TV " + Package.Version, 17, Accent, FontStyle.Bold, topGap: 24));
        Paragraph("Průvodce před přenosem ověří balíček s podpisem autora a distributora. Pro aktualizaci stávající aplikace musí souhlasit podpis autora.", 10);
        Paragraph("Po kliknutí na Instalovat ponechte televizor zapnutý, dokud instalace neskončí.", 13);
        AddIllustration(GuideSteps.Install);
        primary.Text = "Instalovat";
    }

    private void Done()
    {
        Title(IsDemo ? "Simulace instalace dokončena" : "Instalace Herohero TV je dokončena");
        Paragraph(IsDemo ? "Tento výsledek patří k ukázce. Simulovaný televizor má verzi " + Package.Version + "."
            : "Televizor potvrdil instalaci verze " + Package.Version + ".");
        Paragraph("Zvolte Spustit na TV. Na horní liště Herohero TV otevřete Přihlásit se a v televizi zadejte e-mail a heslo svého účtu Herohero. Pak otevřete Moje odběry.", 14);
        AddIllustration(GuideSteps.Login);
        primary.Text = IsDemo ? "Simulovat spuštění" : "Spustit na TV";
    }

    private async Task NextAsync()
    {
        if (running is not null) return;
        if (page == 0)
        {
            SetStatus("");
            if (guideStep == GuideSteps.All.Length - 1)
                EnterConnection();
            else
            {
                guideStep++;
                ShowPage(0);
            }
            return;
        }
        if (page == 1)
        {
            typedTv = tvField!.Text.Trim();
            selectedTv = Installer.ParseAddress(typedTv);
            if (selectedTv is null)
            {
                SetStatus("Zadejte IP adresu televizoru ve formátu 192.168.1.20.", true);
                tvField.Focus();
                return;
            }
        }
        string operation = page switch { 1 => "connect", 2 => "install", _ => "launch" };
        var timeout = page switch
        {
            1 when mode == "demo-timeout" => TimeSpan.FromSeconds(4),
            1 => Installer.ConnectTimeout,
            2 => Installer.InstallTimeout,
            _ => Installer.LaunchTimeout
        };
        using var cancellation = new CancellationTokenSource();
        running = cancellation;
        diagnostics.Clear();
        details.Enabled = false;
        var updates = new Progress<Report>(report =>
        {
            if (running != cancellation || cancellation.IsCancellationRequested) return;
            SetStatus(report.Message);
            var transfer = report.Kind == "transfer";
            progress.Style = transfer ? ProgressBarStyle.Continuous : ProgressBarStyle.Marquee;
            if (transfer) progress.Value = report.Percent;
        });
        var sink = (IProgress<Report>)updates;
        SetStatus(page == 1 ? "Připojuji televizor…" : page == 2 ? "Připravuji instalační balíček…" : "Spouštím Herohero TV…");
        progress.Style = ProgressBarStyle.Marquee;
        UpdateControls();
        cancel.Focus();
        Result result;
        try
        {
            result = await Installer.RunAsync(operation, selectedTv!, mode, timeout, sink.Report, cancellation.Token);
        }
        catch (Exception error)
        {
            result = new Result(new Report("error", "Instalační služba se neočekávaně ukončila.", Installer.Limit(error.Message)), false);
        }
        running = null;

        var final = result.Final;
        if (final.Kind == "ok")
        {
            if (page == 1)
            {
                platform = final.Detail;
                ShowPage(2);
            }
            else if (page == 2)
            {
                ShowPage(3);
            }
            SetStatus(IsDemo && page == 3 ? "Simulace proběhla úspěšně." : final.Message);
        }
        else
        {
            bool interrupted = final.Kind is "cancelled" or "timeout";
            string message = final.Message;
            if (operation == "install" && (interrupted || (result.RequestedInstall && final.Detail.Length == 0)))
                message += " Stav instalace ověřte v nabídce Apps na TV.";
            if (operation == "connect" && final.Kind != "cancelled")
                connectionGuide!.Text = "Zkontrolovat přípravu TV podle obrázků";
            SetStatus(message, final.Kind != "cancelled");
        }
        if (final.Detail.Length > 0)
            diagnostics.Add(final.Detail);
        UpdateControls();
        primary.Focus();
    }

    private void UpdateControls()
    {
        bool busy = running is not null;
        primary.Visible = true;
        primary.Enabled = !busy;
        back.Visible = !busy && (page is 1 or 2 || page == 0 && guideStep > 0);
        skipGuide.Visible = page == 0;
        cancel.Visible = busy;
        cancel.Enabled = busy && !running!.IsCancellationRequested;
        close.Visible = page == 3 && !busy;
        progress.Visible = busy;
        details.Visible = diagnostics.Count > 0;
        details.Enabled = diagnostics.Count > 0 && !busy;
        if (page == 1)
        {
            tvField!.Enabled = !busy;
            connectionGuide!.Enabled = !busy;
        }
        AcceptButton = busy ? null : primary;
        CancelButton = busy ? cancel : page == 3 ? close : null;
        cancel.DialogResult = DialogResult.None;
    }

    private void RequestCancel()
    {
        if (running is null || running.IsCancellationRequested) return;
        running.Cancel();
        cancel.Enabled = false;
        SetStatus("Přerušuji operaci…");
    }

    protected override void OnFormClosing(FormClosingEventArgs e)
    {
        if (running is not null && e.CloseReason == CloseReason.UserClosing)
        {
            RequestCancel();
            e.Cancel = true;
        }
        base.OnFormClosing(e);
    }

    private void SetStatus(string message, bool error = false)
    {
        status.Text = message;
        status.ForeColor = error ? Danger : Ink;
        status.Visible = message.Length > 0;
    }

    private void FitContentLabels()
    {
        int width = Math.Max(LogicalToDeviceUnits(180), pageHost.ClientSize.Width - LogicalToDeviceUnits(24));
        foreach (Label label in content.Controls.OfType<Label>())
            label.MaximumSize = new Size(width, 0);
    }

    private void EnterConnection()
    {
        SetStatus("");
        ShowPage(1);
    }

    private void OpenGuide()
    {
        diagnostics.Clear();
        SetStatus("");
        guideStep = 0;
        ShowPage(0);
    }

    private void GoBack()
    {
        diagnostics.Clear();
        SetStatus("");
        if (page == 0) guideStep--;
        ShowPage(page == 0 ? 0 : page - 1);
    }

    private void ShowText(string title, string text, bool linkUrls = false)
    {
        using var dialog = new Form
        {
            Text = title, StartPosition = FormStartPosition.CenterParent, ClientSize = new Size(710, 470),
            MinimizeBox = false, ShowInTaskbar = false, BackColor = Back, ForeColor = Ink, AutoScaleMode = AutoScaleMode.Dpi
        };
        using var field = new RichTextBox
        {
            Text = text.ReplaceLineEndings(Environment.NewLine), ReadOnly = true, Dock = DockStyle.Fill, BackColor = Surface,
            ForeColor = Ink, Font = new Font(linkUrls ? "Segoe UI" : "Consolas", 10), DetectUrls = linkUrls, AccessibleName = title
        };
        if (linkUrls)
            field.LinkClicked += (_, link) => OpenOfficialPage(link.LinkText ?? "");
        var done = MakeButton("Zavřít");
        done.Dock = DockStyle.Bottom;
        done.DialogResult = DialogResult.OK;
        dialog.CancelButton = done;
        dialog.Controls.Add(field);
        dialog.Controls.Add(done);
        dialog.ShowDialog(this);
    }

    private void Title(string text) => content.Controls.Add(TextLabel(text, 24, Ink, FontStyle.Bold, topGap: 8));
    private void Paragraph(string text, int topGap = 8) => content.Controls.Add(TextLabel(text, 11, Muted, topGap: topGap));

    private static FlowLayoutPanel Stack() => new()
    {
        FlowDirection = FlowDirection.TopDown, WrapContents = false, Padding = new Padding(0, 0, 4, 8)
    };

    private static Label TextLabel(string text, float size, Color color, FontStyle style = FontStyle.Regular,
        int maxWidth = 606, int topGap = 0) => new()
    {
        Text = text, AutoSize = true, Font = new Font("Segoe UI", size, style), ForeColor = color,
        Margin = new Padding(0, topGap, 0, 0), MaximumSize = new Size(maxWidth, 0)
    };

    private static Button MakeButton(string text, bool accent = false)
    {
        var button = new Button
        {
            Text = text, AutoSize = true, MinimumSize = new Size(88, 37), Font = new Font("Segoe UI", 10, FontStyle.Bold),
            FlatStyle = FlatStyle.Flat, UseVisualStyleBackColor = false, BackColor = accent ? Accent : Surface,
            ForeColor = accent ? Rail : Ink, Cursor = Cursors.Hand, Padding = new Padding(8, 0, 8, 0),
            Margin = new Padding(6, 0, 0, 0)
        };
        button.FlatAppearance.BorderColor = accent ? Accent : Color.FromArgb(79, 85, 102);
        button.FlatAppearance.MouseOverBackColor = accent ? Color.FromArgb(234, 212, 255) : Color.FromArgb(45, 50, 64);
        return button;
    }

    private static NicAddress[] LocalAddresses() => NetworkInterface.GetAllNetworkInterfaces()
        .Where(adapter => adapter.OperationalStatus == OperationalStatus.Up &&
            adapter.NetworkInterfaceType is not (NetworkInterfaceType.Loopback or NetworkInterfaceType.Tunnel))
        .OrderByDescending(adapter => adapter.GetIPProperties().GatewayAddresses.Any(gateway =>
            gateway.Address.AddressFamily == AddressFamily.InterNetwork))
        .SelectMany(adapter => adapter.GetIPProperties().UnicastAddresses
            .Where(unicast => unicast.Address.AddressFamily == AddressFamily.InterNetwork &&
                !unicast.Address.ToString().StartsWith("169.254.", StringComparison.Ordinal))
            .Select(unicast => new NicAddress(unicast.Address.ToString(), adapter.Name, LikelyLan(adapter))))
        .DistinctBy(item => item.Address).ToArray();

    private static bool LikelyLan(NetworkInterface adapter)
    {
        string identity = adapter.Name + " " + adapter.Description;
        return (adapter.NetworkInterfaceType is NetworkInterfaceType.Ethernet or NetworkInterfaceType.Wireless80211) &&
            !new[] { "virtual", "vpn", "wireguard", "wintun", "tap-windows", "loopback", "hyper-v" }
                .Any(marker => identity.Contains(marker, StringComparison.OrdinalIgnoreCase));
    }

    private sealed record NicAddress(string Address, string Adapter, bool LikelyLan = true)
    {
        public override string ToString() => Address + "  ·  " + Adapter;
    }
}
