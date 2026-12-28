using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Net.Http;
using System.Security.Cryptography;
using System.Text;
using System.Threading.Tasks;
using Windows.ApplicationModel;
using Windows.Storage;

namespace PortalPlayer
{
    /// The web page's own files. One set is inside the package, so it starts without internet; a newer one from the website is
    /// fetched in the background and used from the next start on. The address is the website's own in both cases, so saves stay where they are.
    sealed class Site
    {
        public const string Root = "https://mapletrex.github.io/four-heroes/portal/";
        readonly Dictionary<string, byte[]> files = new Dictionary<string, byte[]>();
        public string Version { get; private set; } = "";
        public string From { get; private set; } = "";
        static string Home => Path.Combine(ApplicationData.Current.LocalFolder.Path, "site");

        public static async Task<Site> OpenAsync()
        {
            var s = new Site();
            var inside = await s.TryLoad(Path.Combine(Package.Current.InstalledLocation.Path, "Site"), "package");
            var a = s.files.ToList(); var av = s.Version; var stamp = s.Stamp;
            // the kept one only counts when it is newer than what this package brought along
            var n = new Site();
            if (await n.TryLoad(Path.Combine(Home, "now"), "website") && (!inside || n.Stamp > stamp)) return n;
            if (!inside) throw new FileNotFoundException("The page's files are missing from the package");
            return s;
        }

        public long Stamp { get; private set; }

        async Task<bool> TryLoad(string dir, string from)
        {
            try
            {
                var list = Encoding.UTF8.GetString(await Task.Run(() => File.ReadAllBytes(Path.Combine(dir, "files.txt"))));
                await Task.Run(() => { foreach (var f in Parse(list)) { var b = File.ReadAllBytes(Path.Combine(dir, f.name)); if (Sum(b) != f.sum) throw new IOException(f.name + " is damaged"); files[f.name] = b; } });
                files["files.txt"] = Encoding.UTF8.GetBytes(list);
                From = from;
                return true;
            }
            catch (Exception e) { Log.Line("page files (" + from + "): " + e.Message); files.Clear(); return false; }
        }

        // first line: version and time of building; then a line for each file: sha256, name
        IEnumerable<(string name, string sum)> Parse(string list)
        {
            var lines = list.Split('\n').Select(l => l.Trim()).Where(l => l.Length > 0).ToArray();
            var head = lines[0].Split(' ');
            Version = head[0]; Stamp = long.Parse(head[1]);
            foreach (var l in lines.Skip(1))
            {
                var p = l.IndexOf(' '); var name = l.Substring(p + 1);
                if (name.IndexOfAny(new[] { '/', '\\', ':' }) >= 0 || name.Contains("..")) throw new IOException("bad name");
                yield return (name, l.Substring(0, p));
            }
        }

        static string Sum(byte[] b) { using (var h = SHA256.Create()) return BitConverter.ToString(h.ComputeHash(b)).Replace("-", "").ToLowerInvariant(); }

        public byte[] Get(string name) => files.TryGetValue(name, out var b) ? b : null;

        public static string Type(string name)
        {
            switch (Path.GetExtension(name).ToLowerInvariant())
            {
                case ".html": return "text/html; charset=utf-8";
                case ".js": return "text/javascript; charset=utf-8";
                case ".wasm": return "application/wasm";
                case ".svg": return "image/svg+xml";
                case ".png": return "image/png";
                case ".txt": return "text/plain; charset=utf-8";
                case ".webmanifest": return "application/manifest+json";
                default: return "application/octet-stream";
            }
        }

        /// Looks for a newer page. Gives its version when one is ready for the next start.
        public async Task<string> UpdateAsync()
        {
            using (var c = new HttpClient { Timeout = TimeSpan.FromSeconds(60) })
            {
                var list = await c.GetStringAsync(Root + "files.txt?t=" + DateTime.UtcNow.Ticks);
                var n = new Site(); var want = n.Parse(list).ToList();
                if (n.Version == Version || n.Stamp <= Stamp) return null;
                var dir = Path.Combine(Home, "next");
                await Task.Run(() => { if (Directory.Exists(dir)) Directory.Delete(dir, true); Directory.CreateDirectory(dir); });
                foreach (var f in want)
                {
                    var b = await c.GetByteArrayAsync(Root + f.name + "?v=" + n.Version);
                    if (Sum(b) != f.sum) throw new IOException(f.name + " did not arrive whole");
                    await Task.Run(() => File.WriteAllBytes(Path.Combine(dir, f.name), b));
                }
                await Task.Run(() =>
                {
                    File.WriteAllText(Path.Combine(dir, "files.txt"), list);
                    var now = Path.Combine(Home, "now"); if (Directory.Exists(now)) Directory.Delete(now, true);
                    Directory.Move(dir, now);
                });
                return n.Version;
            }
        }
    }
}
