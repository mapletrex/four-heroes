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

namespace Vitro
{
    /// The page's own files. One set is inside the package. A newer one only comes when somebody asks for it in the settings, and every file must fit its checksum.
    sealed class Site
    {
        public const string Root = "https://vitro.invalid/"; // an address that can never exist outside: only this app answers it
        const string From_ = "https://mapletrex.github.io/four-heroes/vitro/app/"; public const int Shell = 1; // counts up when the page needs something new from this program
        readonly Dictionary<string, byte[]> files = new Dictionary<string, byte[]>(); public string Version { get; private set; } = ""; public long Stamp { get; private set; } int need; string list;
        static string Home => Path.Combine(ApplicationData.Current.LocalFolder.Path, "site");

        public static Site Open()
        {
            var s = new Site(); if (!s.Load(Path.Combine(Package.Current.InstalledLocation.Path, "Site"), "package")) throw new FileNotFoundException("The page's files are missing from the package");
            var n = new Site(); return Directory.Exists(Path.Combine(Home, "now")) && n.Load(Path.Combine(Home, "now"), "update") && n.Stamp > s.Stamp && n.need <= Shell ? n : s;
        }
        bool Load(string dir, string from) { try { list = File.ReadAllText(Path.Combine(dir, "files.txt")); foreach (var f in Parse(list)) { var b = File.ReadAllBytes(Path.Combine(dir, f.name)); if (Sum(b) != f.sum) throw new IOException(f.name + " is damaged"); files[f.name] = b; } Log.Line("page " + Version + " (" + from + ")"); return true; } catch (Exception e) { Log.Line("page files (" + from + "): " + e.Message); files.Clear(); return false; } }
        // first line: version, time of building, needed program; then a line for each file: sha256, name
        IEnumerable<(string name, string sum)> Parse(string t) { var L = t.Split('\n').Select(l => l.Trim()).Where(l => l.Length > 0).ToArray(); var h = L[0].Split(' '); Version = h[0]; Stamp = long.Parse(h[1]); need = int.Parse(h[2]); foreach (var l in L.Skip(1)) { var p = l.IndexOf(' '); var n = l.Substring(p + 1); if (n.IndexOfAny(new[] { '/', '\\', ':' }) >= 0 || n.Contains("..")) throw new IOException("bad name"); yield return (n, l.Substring(0, p)); } }
        static string Sum(byte[] b) { using (var h = SHA256.Create()) return BitConverter.ToString(h.ComputeHash(b)).Replace("-", "").ToLowerInvariant(); }
        public byte[] Get(string name) => files.TryGetValue(name, out var b) ? b : null;

        Site next;
        public async Task<object> Look() { using (var c = new HttpClient { Timeout = TimeSpan.FromSeconds(20) }) { var t = await c.GetStringAsync(From_ + "files.txt?t=" + DateTime.UtcNow.Ticks); var n = new Site { list = t }; n.Parse(t).ToList(); next = null; if (n.Stamp <= Stamp) return new Dictionary<string, object> { ["now"] = true }; if (n.need > Shell) return new Dictionary<string, object> { ["ver"] = n.Version, ["app"] = true }; next = n; return new Dictionary<string, object> { ["ver"] = n.Version }; } }
        public async Task Take()
        {
            var n = next ?? throw new Said("Look for a new version first."); var dir = Path.Combine(Home, "next"); await Task.Run(() => { if (Directory.Exists(dir)) Directory.Delete(dir, true); Directory.CreateDirectory(dir); });
            using (var c = new HttpClient { Timeout = TimeSpan.FromSeconds(60) }) foreach (var f in n.Parse(n.list).ToList()) { var b = await c.GetByteArrayAsync(From_ + f.name + "?v=" + n.Version); if (Sum(b) != f.sum) throw new Said("The new version did not arrive whole. Try again in a few minutes."); await Task.Run(() => File.WriteAllBytes(Path.Combine(dir, f.name), b)); }
            await Task.Run(() => { File.WriteAllText(Path.Combine(dir, "files.txt"), n.list); var now = Path.Combine(Home, "now"); if (Directory.Exists(now)) Directory.Delete(now, true); Directory.Move(dir, now); });
        }
    }
}
