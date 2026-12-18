using System.IO.Compression;
using System.Security.Cryptography;
using System.Security.Cryptography.X509Certificates;
using System.Xml.Linq;

namespace HeroheroTV.Setup;

internal static class Package
{
    internal const string Version = "1.7.0";
    internal const string FileName = "HeroheroTV.wgt";
    internal const string AppId = "HhPrivTv01.Viewer";
    internal const string PackageId = "HhPrivTv01";
    internal static string ExpectedHash { get; } = LoadExpectedHash();
    private static string LoadExpectedHash()
    {
        using var reader = new StreamReader(Resource("release-widget.sha256"));
        var hash = reader.ReadToEnd().Split((char[]?)null, StringSplitOptions.RemoveEmptyEntries).FirstOrDefault();
        if (hash?.Length != 64 || !hash.All(Uri.IsHexDigit))
            throw new InvalidDataException(UiLanguage.Text("Chybný kontrolní součet vydání.", "Invalid release checksum."));
        return hash.ToUpperInvariant();
    }
    private const string AuthorFingerprint = "90A28200ACA09E9E320E1B3D042C834576A63C2911B9F2E6AA7B4DF586F4BB66";

    internal static Stream Resource(string name) =>
        typeof(Package).Assembly.GetManifestResourceStream(name) ??
        throw new InvalidDataException(UiLanguage.Text("Součást instalátoru chybí. Stáhněte instalační soubor znovu.", "An installer component is missing. Download the installer again."));

    internal static MemoryStream ReadVerified()
    {
        using var resource = Resource("package.wgt");
        var package = new MemoryStream();
        try
        {
            resource.CopyTo(package);
            package.Position = 0;
            Verify(package);
            return package;
        }
        catch
        {
            package.Dispose();
            throw;
        }
    }

    internal static void Verify(Stream package)
    {
        if (!Convert.ToHexString(SHA256.HashData(package)).Equals(ExpectedHash, StringComparison.Ordinal))
            throw new InvalidDataException(UiLanguage.Text("Kontrolní součet instalačního balíčku nesouhlasí. Stáhněte EXE znovu.", "The package checksum does not match. Download the installer again."));
        package.Position = 0;

        XNamespace tizen = "http://tizen.org/ns/widgets";
        XNamespace signature = "http://www.w3.org/2000/09/xmldsig#";
        using var zip = new ZipArchive(package, ZipArchiveMode.Read, leaveOpen: true);
        var manifest = ReadXml(zip, "config.xml");
        var app = manifest.Root?.Element(tizen + "application");
        if ((string?)manifest.Root?.Attribute("version") != Version ||
            (string?)app?.Attribute("id") != AppId || (string?)app?.Attribute("package") != PackageId)
            throw new InvalidDataException(UiLanguage.Text("Balíček má neočekávanou identitu nebo verzi.", "Unexpected widget identity or version."));
        if (zip.GetEntry("signature1.xml") is null)
            throw new InvalidDataException(UiLanguage.Text("Balíčku chybí podpis distributora.", "The widget has no distributor signature."));

        var author = ReadXml(zip, "author-signature.xml").Descendants(signature + "X509Certificate").First();
        using var certificate = X509CertificateLoader.LoadCertificate(Convert.FromBase64String(author.Value));
        if (!AuthorFingerprint.Equals(certificate.GetCertHashString(HashAlgorithmName.SHA256), StringComparison.Ordinal))
            throw new InvalidDataException(UiLanguage.Text("Balíček má neočekávaný certifikát autora.", "Unexpected widget author certificate."));
        package.Position = 0;
    }

    private static XDocument ReadXml(ZipArchive zip, string name)
    {
        using var entry = zip.GetEntry(name)?.Open() ?? throw new InvalidDataException(UiLanguage.Text("Balíček je neúplný.", "The widget is incomplete."));
        return XDocument.Load(entry);
    }
}
