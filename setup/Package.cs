using System.IO.Compression;
using System.Security.Cryptography;
using System.Security.Cryptography.X509Certificates;
using System.Xml.Linq;

namespace HeroheroTV.Setup;

internal static class Package
{
    internal const string Version = "1.6.2";
    internal const string FileName = "HeroheroTV.wgt";
    internal const string AppId = "HhPrivTv01.Viewer";
    internal const string PackageId = "HhPrivTv01";
    internal const string ExpectedHash = "3A15A5A48DDFE6AFD9AEB3A50670A07DDD4536D102537ABACB3F856939A01573";
    private const string AuthorFingerprint = "90A28200ACA09E9E320E1B3D042C834576A63C2911B9F2E6AA7B4DF586F4BB66";

    internal static Stream Resource(string name) =>
        typeof(Package).Assembly.GetManifestResourceStream(name) ??
        throw new InvalidDataException("Součást instalátoru chybí. Stáhněte instalační soubor znovu.");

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
            throw new InvalidDataException("Kontrolní součet instalačního balíčku nesouhlasí. Stáhněte EXE znovu.");
        package.Position = 0;

        XNamespace tizen = "http://tizen.org/ns/widgets";
        XNamespace signature = "http://www.w3.org/2000/09/xmldsig#";
        using var zip = new ZipArchive(package, ZipArchiveMode.Read, leaveOpen: true);
        var manifest = ReadXml(zip, "config.xml");
        var app = manifest.Root?.Element(tizen + "application");
        if ((string?)manifest.Root?.Attribute("version") != Version ||
            (string?)app?.Attribute("id") != AppId || (string?)app?.Attribute("package") != PackageId)
            throw new InvalidDataException("Balíček má neočekávanou identitu nebo verzi.");
        if (zip.GetEntry("signature1.xml") is null)
            throw new InvalidDataException("Balíčku chybí podpis distributora.");

        var author = ReadXml(zip, "author-signature.xml").Descendants(signature + "X509Certificate").First();
        using var certificate = X509CertificateLoader.LoadCertificate(Convert.FromBase64String(author.Value));
        if (!AuthorFingerprint.Equals(certificate.GetCertHashString(HashAlgorithmName.SHA256), StringComparison.Ordinal))
            throw new InvalidDataException("Balíček má neočekávaný certifikát autora.");
        package.Position = 0;
    }

    private static XDocument ReadXml(ZipArchive zip, string name)
    {
        using var entry = zip.GetEntry(name)?.Open() ?? throw new InvalidDataException("Balíček je neúplný.");
        return XDocument.Load(entry);
    }
}
