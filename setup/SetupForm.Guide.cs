using System.ComponentModel;
using System.Diagnostics;

namespace HeroheroTV.Setup;

internal sealed partial class SetupForm
{
    private void ShowGuideStep()
    {
        var step = GuideSteps.All[guideStep];
        var table = new TableLayoutPanel
        {
            Dock = DockStyle.Fill, ColumnCount = 1, RowCount = 6, Margin = Padding.Empty
        };
        table.ColumnStyles.Add(new ColumnStyle(SizeType.Percent, 100));
        table.RowStyles.Add(new RowStyle(SizeType.AutoSize));
        table.RowStyles.Add(new RowStyle(SizeType.AutoSize));
        table.RowStyles.Add(new RowStyle(SizeType.AutoSize));
        table.RowStyles.Add(new RowStyle(SizeType.AutoSize));
        table.RowStyles.Add(new RowStyle(SizeType.Percent, 100));
        table.RowStyles.Add(new RowStyle(SizeType.AutoSize));
        var title = TextLabel(step.Title, 24, Ink, FontStyle.Bold, topGap: 4);
        var action = TextLabel(step.Action, 12, Ink, topGap: 7);
        var note = TextLabel(step.Note, 10, Muted, topGap: 5);
        table.Controls.Add(title, 0, 0);
        table.Controls.Add(action, 0, 1);
        table.Controls.Add(note, 0, 2);
        if (guideStep == GuideSteps.HostIpStep)
            table.Controls.Add(BuildHostIp(), 0, 3);

        var preview = new PictureBox
        {
            Dock = DockStyle.Fill, SizeMode = PictureBoxSizeMode.Zoom, BackColor = Surface,
            BorderStyle = BorderStyle.FixedSingle, Margin = new Padding(0, 12, 0, 0),
            Cursor = Cursors.Hand
        };
        preview.Disposed += (_, _) => preview.Image?.Dispose();
        table.Controls.Add(preview, 0, 4);

        var caption = TextLabel("", 9, Muted);
        caption.Margin = new Padding(0, 1, 16, 0);
        var media = new FlowLayoutPanel
        {
            Dock = DockStyle.Fill, AutoSize = true, AutoSizeMode = AutoSizeMode.GrowAndShrink,
            WrapContents = false, Margin = new Padding(0, 6, 0, 4)
        };
        var visuals = step.Visuals;
        var active = 0;
        var cycle = GuideLink("");
        cycle.LinkClicked += (_, _) =>
        {
            active = (active + 1) % visuals.Length;
            SwitchImage();
        };
        cycle.Margin = new Padding(0, 0, 16, 0);
        void SwitchImage()
        {
            var visual = visuals[active];
            var next = GuideSteps.LoadIllustration(visual);
            preview.Image?.Dispose();
            preview.Image = next;
            preview.AccessibleName = visual.Description;
            caption.Text = visual.Caption;
            cycle.Text = UiLanguage.Text($"Další obrázek ({active + 1}/{visuals.Length})", $"Next image ({active + 1}/{visuals.Length})");
        }
        void Zoom() => ShowIllustration(step.Title, visuals[active], preview.Image!);
        SwitchImage();
        preview.Click += (_, _) => Zoom();
        media.Controls.Add(caption);
        if (visuals.Length > 1)
            media.Controls.Add(cycle);
        media.Controls.Add(GuideLink(UiLanguage.Text("Zvětšit obrázek", "Enlarge image"), Zoom));
        table.Controls.Add(media, 0, 5);
        void FitLabels()
        {
            int width = Math.Max(LogicalToDeviceUnits(180), table.ClientSize.Width - LogicalToDeviceUnits(4));
            var limit = new Size(width, 0);
            title.MaximumSize = limit;
            action.MaximumSize = limit;
            note.MaximumSize = limit;
        }
        table.ClientSizeChanged += (_, _) => FitLabels();
        pageHost.Controls.Add(table);
        table.BringToFront();
        FitLabels();
        guidePanel = table;
        primary.Text = step.Continue;
    }

    private Control BuildHostIp()
    {
        var card = new TableLayoutPanel
        {
            AutoSize = true, AutoSizeMode = AutoSizeMode.GrowAndShrink, Dock = DockStyle.Fill,
            ColumnCount = 1, RowCount = 3, Margin = new Padding(0, 9, 0, 0),
            Padding = new Padding(11, 6, 11, 6), BackColor = Surface
        };
        card.ColumnStyles.Add(new ColumnStyle(SizeType.Percent, 100));
        card.RowStyles.Add(new RowStyle(SizeType.AutoSize));
        card.RowStyles.Add(new RowStyle(SizeType.AutoSize));
        card.RowStyles.Add(new RowStyle(SizeType.AutoSize));
        card.Controls.Add(TextLabel(UiLanguage.Text("IP tohoto počítače → Host PC IP na TV", "This computer’s IP → Host PC IP on the TV"), 11, Accent, FontStyle.Bold), 0, 0);
        var row = new FlowLayoutPanel
        {
            AutoSize = true, WrapContents = false, Margin = new Padding(0, 3, 0, 2)
        };
        var addresses = new ComboBox
        {
            DropDownStyle = ComboBoxStyle.DropDownList, BackColor = Back, ForeColor = Ink, Width = 350,
            Font = new Font("Segoe UI", 12, FontStyle.Bold), AccessibleName = UiLanguage.Text("IP adresa tohoto počítače", "This computer’s IP address"),
            Margin = new Padding(0, 3, 8, 0)
        };
        var copy = MakeButton(UiLanguage.Text("Kopírovat IP", "Copy IP"));
        copy.Margin = Padding.Empty;
        addresses.SelectedIndexChanged += (_, _) =>
        {
            selectedHostIp = (addresses.SelectedItem as NicAddress)?.Address;
            copy.Enabled = selectedHostIp is not null;
            SetStatus("");
        };
        copy.Click += (_, _) =>
        {
            if (addresses.SelectedItem is not NicAddress chosen) return;
            try { Clipboard.SetText(chosen.Address); SetStatus(UiLanguage.Text("IP adresa počítače je ve schránce.", "The computer’s IP address was copied.")); }
            catch (System.Runtime.InteropServices.ExternalException)
            {
                SetStatus(UiLanguage.Text("Schránka je zaneprázdněná. IP adresu můžete opsat ručně.", "The clipboard is busy. Enter the IP address manually."), true);
            }
        };
        row.Controls.Add(addresses);
        row.Controls.Add(copy);
        card.Controls.Add(row, 0, 1);
        var help = new FlowLayoutPanel
        {
            AutoSize = true, AutoSizeMode = AutoSizeMode.GrowAndShrink, Dock = DockStyle.Fill,
            Margin = Padding.Empty
        };
        var manual = GuideLink(UiLanguage.Text("Jak zjistit IP ve Windows", "Find the IP address in Windows"), ShowWindowsIpHelp);
        manual.Margin = new Padding(0, 0, 12, 0);
        help.Controls.Add(manual);
        var context = TextLabel("", 9, Muted, topGap: 1);
        var refresh = GuideLink(UiLanguage.Text("Obnovit adresy", "Refresh addresses"), RefreshAddresses);
        refresh.Margin = new Padding(0, 0, 12, 0);
        help.Controls.Add(refresh);
        help.Controls.Add(context);
        card.Controls.Add(help, 0, 2);
        RefreshAddresses();
        return card;

        void RefreshAddresses()
        {
            NicAddress[] source;
            try
            {
                source = IsDemo
                    ? [new("192.0.2.10", UiLanguage.Text("Ukázková Wi-Fi", "Demo Wi-Fi")), new("192.0.2.11", UiLanguage.Text("Ukázkový Ethernet", "Demo Ethernet"))]
                    : LocalAddresses();
            }
            catch (System.Net.NetworkInformation.NetworkInformationException) { source = []; }
            int saved = Array.FindIndex(source, item => item.Address == selectedHostIp);
            addresses.BeginUpdate();
            addresses.Items.Clear();
            addresses.Items.Add(source.Length == 0 ? UiLanguage.Text("IP adresa nebyla nalezena", "No IP address found") : UiLanguage.Text("Vyberte IP adresu počítače…", "Select the computer’s IP address…"));
            addresses.Items.AddRange(source);
            addresses.SelectedIndex = saved >= 0 ? saved + 1 : source.Length == 1 && source[0].LikelyLan ? 1 : 0;
            addresses.EndUpdate();
            addresses.Enabled = source.Length > 0;
            copy.Enabled = addresses.SelectedItem is NicAddress;
            context.Text = source.Length == 0 ? UiLanguage.Text("Připojte počítač k síti, kde je i TV.", "Connect the computer to the same network as the TV.") : UiLanguage.Text("Zvolte stejnou domácí síť jako u TV.", "Choose the network your TV is connected to.");
        }
    }

    private static LinkLabel GuideLink(string text, Action? clicked = null, int topGap = 0)
    {
        var link = new LinkLabel
        {
            Text = text, AutoSize = true, LinkColor = Accent, ActiveLinkColor = Ink, VisitedLinkColor = Accent,
            DisabledLinkColor = Muted, Font = new Font("Segoe UI", 10), Margin = new Padding(0, topGap, 0, 0)
        };
        if (clicked is not null)
            link.LinkClicked += (_, _) => clicked();
        return link;
    }

    private void ShowIllustration(string title, GuideVisual visual, Image image)
    {
        var screen = Screen.FromControl(this).WorkingArea;
        using var dialog = new Form
        {
            Text = title, StartPosition = FormStartPosition.CenterParent, ShowInTaskbar = false,
            MinimizeBox = false, BackColor = Back, ForeColor = Ink, Icon = Icon,
            AutoScaleMode = AutoScaleMode.Dpi, WindowState = FormWindowState.Maximized,
            MaximumSize = screen.Size
        };
        var preview = new PictureBox
        {
            Image = image, Dock = DockStyle.Fill, SizeMode = PictureBoxSizeMode.Zoom, AccessibleName = visual.Description
        };
        var footer = DialogFooter(dialog, visual.Caption);
        dialog.Controls.Add(preview);
        dialog.Controls.Add(footer);
        dialog.ShowDialog(this);
    }

    private void ShowWindowsIpHelp()
    {
        using var dialog = new Form
        {
            Text = UiLanguage.Text("IP adresa počítače ve Windows 10 a 11", "Computer IP address in Windows 10 and 11"), StartPosition = FormStartPosition.CenterParent,
            ClientSize = new Size(650, 396), AutoScaleMode = AutoScaleMode.Dpi, Font = Font,
            BackColor = Back, ForeColor = Ink, ShowInTaskbar = false, MinimizeBox = false, Icon = Icon
        };
        var field = new RichTextBox
        {
            Dock = DockStyle.Fill, BorderStyle = BorderStyle.None, BackColor = Surface, ForeColor = Ink,
            Font = Font, ReadOnly = true, AccessibleName = UiLanguage.Text("Postup zjištění IP adresy počítače ve Windows", "Steps to find this computer’s IP address in Windows"),
            Text = UiLanguage.Text("""
                1. Stiskněte Win + I (klávesa s logem Windows a I).
                    Otevřou se Nastavení. Vyberte Síť a internet.

                2. Používáte-li Wi-Fi, otevřete Wi-Fi a vyberte připojenou síť.
                    Pokud jste připojeni kabelem, otevřete Ethernet a vyberte připojení.
                    Ve Windows 10 můžete použít také Vlastnosti u připojené sítě.

                3. V podrobnostech připojení najděte řádek Adresa IPv4.
                    Adresu opište do pole Host PC IP na televizoru a potvrďte OK.

                Použijte připojení ke stejné domácí síti jako televizor. Pokud je mezi připojeními VPN, hledejte adresu u domácí Wi-Fi nebo Ethernetu.
                """, """
                1. Press Win + I to open Settings and select Network & Internet.

                2. Open Wi-Fi and choose the connected network, or choose Ethernet for a wired connection. In Windows 10, you can also open Properties for the active network.

                3. Find IPv4 address. Enter it in Host PC IP on the TV and select OK.

                Use the home Wi-Fi or Ethernet network that your TV is on. If a VPN is listed, use the address of the physical network adapter.
                """)
        };
        var footer = DialogFooter(dialog, "", GuideLink(UiLanguage.Text("Návod Microsoftu", "Microsoft guide"), () => OpenOfficialPage(GuideSteps.WindowsGuide)));
        dialog.Controls.Add(field);
        dialog.Controls.Add(footer);
        dialog.ShowDialog(this);
    }

    private void ShowGuideSources()
    {
        using var reader = new StreamReader(Package.Resource(UiLanguage.Text("guide.sources.cs.md", "guide.sources.md")));
        ShowText(UiLanguage.Text("Zdroje obrazového návodu", "Illustrated guide sources"), reader.ReadToEnd(), linkUrls: true);
    }

    private static Panel DialogFooter(Form dialog, string label, LinkLabel? link = null)
    {
        var footer = new Panel { Dock = DockStyle.Bottom, Height = 54, Padding = new Padding(12, 8, 12, 8) };
        if (label.Length > 0)
        {
            var caption = TextLabel(label, 10, Muted);
            caption.Location = new Point(12, 17);
            footer.Controls.Add(caption);
        }
        if (link is not null)
        {
            link.Location = new Point(12, 17);
            footer.Controls.Add(link);
        }
        var done = MakeButton(UiLanguage.Text("Zavřít", "Close"));
        done.DialogResult = DialogResult.OK;
        done.Dock = DockStyle.Right;
        dialog.AcceptButton = done;
        dialog.CancelButton = done;
        footer.Controls.Add(done);
        return footer;
    }

    private void OpenOfficialPage(string url)
    {
        if (!Uri.TryCreate(url, UriKind.Absolute, out var address) || address.Scheme != Uri.UriSchemeHttps)
            return;
        try { Process.Start(new ProcessStartInfo(address.AbsoluteUri) { UseShellExecute = true })?.Dispose(); }
        catch (Win32Exception)
        {
            MessageBox.Show(this, url, UiLanguage.Text("Odkaz otevřete v prohlížeči", "Open this link in your browser"), MessageBoxButtons.OK, MessageBoxIcon.Information);
        }
    }
}
