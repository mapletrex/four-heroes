using System;
using System.Collections.Generic;
using System.IO;
using System.IO.Compression;
using System.Linq;
using System.Text;
using SharpCompress.Archives;
using SharpCompress.Common;
using SharpCompress.Readers;

namespace Vitro
{
    /// Looking into archives like into folders. "E:\a.zip|folder/file" is a place inside. zip goes the way of .NET (big ones, too), the rest through SharpCompress.
    static class Arch
    {
        sealed class Leaf { public string Path; public long Size, Time; public bool Dir; }
        sealed class Known { public string File; public long Stamp, Size; public List<Leaf> All; } static readonly List<Known> known = new List<Known>(); static string lastKey; static byte[] lastBytes; static readonly object gate = new object();
        static bool registered; static void Codes() { if (registered) return; registered = true; try { Encoding.RegisterProvider(CodePagesEncodingProvider.Instance); } catch (Exception e) { Log.Line("old letters: " + e.Message); } }
        public static bool Is(string p) => p.IndexOf('|') >= 0;
        public static (string file, string inside) Split(string p) { var i = p.IndexOf('|'); return (Store.Real(p.Substring(0, i)), p.Substring(i + 1).Trim('/')); }
        static string Norm(string n) => string.Join("/", (n ?? "").Replace('\\', '/').Split('/').Where(x => x.Length > 0 && x != "." && x != ".."));
        static long Ms(DateTime? t) => t == null || t.Value.Year < 1980 ? 0 : new DateTimeOffset(DateTime.SpecifyKind(t.Value, DateTimeKind.Local)).ToUnixTimeMilliseconds();
        /// What kind of thing is it really? The first letters tell, not the name
        static string Kind(string file) { var b = new byte[300]; int n; using (var s = Store.For(file).Read(file)) { n = 0; int g; while (n < b.Length && (g = s.Read(b, n, b.Length - n)) > 0) n += g; } if (n > 3 && b[0] == 'P' && b[1] == 'K') return "zip"; if (n > 5 && b[0] == '7' && b[1] == 'z' && b[2] == 0xBC) return "7z"; if (n > 5 && b[0] == 'R' && b[1] == 'a' && b[2] == 'r') return "rar"; if (n > 262 && b[257] == 'u' && b[258] == 's' && b[259] == 't') return "tar"; if (b[0] == 0x1F && b[1] == 0x8B || b[0] == 'B' && b[1] == 'Z' && b[2] == 'h' || b[0] == 0xFD && b[1] == '7' && b[2] == 'z') return "stream"; throw new Said("This is not an archive that Vitro knows, or it is damaged."); }
        static Exception Nice(Exception e, string f) { if (e is Said || e is OperationCanceledException) return e; Log.Line("archive " + Path.GetExtension(f) + ": " + e.GetType().Name + " " + e.Message); if (e is CryptographicException) return new Said("This archive has a password. Vitro cannot open those."); if (e is IOException && !(e is InvalidDataException) && e.GetType() != typeof(InvalidDataException) && e.GetType().Namespace != "SharpCompress.Common") return e; return new Said("This archive is damaged or packed in a way that Vitro does not know."); }

        static List<Leaf> All(string file)
        {
            var i = Store.For(file).Info(file) ?? throw new Said(Native.Why(2, file)); lock (known) { var k = known.Find(x => x.File == file && x.Stamp == i.Time && x.Size == i.Size); if (k != null) return k.All; } var L = new List<Leaf>(); Codes();
            try
            {
                var kind = Kind(file); if (kind == "zip") using (var s = Store.For(file).Read(file)) using (var z = new ZipArchive(s, ZipArchiveMode.Read, false, Old)) foreach (var e in z.Entries) L.Add(new Leaf { Path = Norm(e.FullName), Dir = e.FullName.EndsWith("/") || e.FullName.EndsWith("\\"), Size = e.Length, Time = Ms(e.LastWriteTime.DateTime) });
                else if (kind == "stream") Walk(file, (n, d, size, t, open) => { L.Add(new Leaf { Path = n, Dir = d, Size = size, Time = t }); return true; });
                else using (var s = Store.For(file).Read(file)) using (var a = ArchiveFactory.Open(s, new ReaderOptions { LeaveStreamOpen = true, ArchiveEncoding = new ArchiveEncoding { Default = Old } })) foreach (var e in a.Entries) { if (e.IsEncrypted) throw new CryptographicException("password"); L.Add(new Leaf { Path = Norm(e.Key), Dir = e.IsDirectory, Size = e.Size, Time = Ms(e.LastModifiedTime) }); }
            }
            catch (Exception e) { throw Nice(e, file); }
            lock (known) { known.Add(new Known { File = file, Stamp = i.Time, Size = i.Size, All = L }); if (known.Count > 4) known.RemoveAt(0); } return L;
        }
        static Encoding Old { get { try { return Encoding.GetEncoding(437); } catch { return Encoding.UTF8; } } }

        /// Goes through an archive once from front to back: name, folder?, size, time, how to open it. False = enough.
        static void Walk(string file, Func<string, bool, long, long, Func<Stream>, bool> each)
        {
            Codes(); using (var s = Store.For(file).Read(file)) using (var b = new BufferedStream(s, 1 << 20)) using (var r = ReaderFactory.Open(b, new ReaderOptions { LeaveStreamOpen = true, ArchiveEncoding = new ArchiveEncoding { Default = Old } }))
                while (r.MoveToNextEntry()) { var e = r.Entry; if (e.IsEncrypted) throw new CryptographicException("password"); var n = Norm(e.Key); if (n.Length == 0) { n = Path.GetFileNameWithoutExtension(file); if (e.IsDirectory) continue; } if (!each(n, e.IsDirectory, e.Size, Ms(e.LastModifiedTime), () => r.OpenEntryStream())) break; }
        }

        public static List<Item> List(string p)
        {
            var (file, dir) = Split(p); var pre = dir.Length == 0 ? "" : dir + "/"; var got = new Dictionary<string, Item>(StringComparer.Ordinal); bool any = dir.Length == 0;
            foreach (var l in All(file)) { if (l.Path == dir && l.Dir) any = true; if (l.Path.Length <= pre.Length || !l.Path.StartsWith(pre, StringComparison.Ordinal)) continue; any = true; var rest = l.Path.Substring(pre.Length); var c = rest.IndexOf('/'); if (c >= 0) { var n = rest.Substring(0, c); if (!got.ContainsKey(n)) got[n] = new Item { Name = n, Dir = true, Size = -1, Time = l.Time }; } else got[rest] = new Item { Name = rest, Dir = l.Dir, Size = l.Dir ? -1 : l.Size, Time = l.Time, Locked = true }; }
            if (!any) throw new Said("This is not in the archive."); return got.Values.ToList();
        }
        public static (long size, int files) Weigh(string p) { var (file, dir) = Split(p); long s = 0; int n = 0; foreach (var l in All(file)) if (!l.Dir && Hit(l.Path, dir)) { s += Math.Max(0, l.Size); n++; } return (s, n); }
        static bool Hit(string path, string want) => want.Length == 0 || path == want || path.StartsWith(want + "/", StringComparison.Ordinal);

        /// Everything that lies at or under the wanted places, in one go: name inside the archive, folder?, size, time, content
        public static void Take(string file, IEnumerable<string> want, Action<string, bool, long, long, Func<Stream>> each)
        {
            var W = want.ToList(); bool ok(string n) => W.Any(w => Hit(n, w)); Codes();
            try
            {
                var kind = Kind(file); if (kind == "zip") using (var s = Store.For(file).Read(file)) using (var z = new ZipArchive(s, ZipArchiveMode.Read, false, Old)) { foreach (var e in z.Entries) { var n = Norm(e.FullName); if (n.Length > 0 && ok(n)) each(n, e.FullName.EndsWith("/") || e.FullName.EndsWith("\\"), e.Length, Ms(e.LastWriteTime.DateTime), e.Open); } }
                else if (kind == "7z") using (var s = Store.For(file).Read(file)) using (var a = SharpCompress.Archives.SevenZip.SevenZipArchive.Open(s, new ReaderOptions { LeaveStreamOpen = true })) using (var r = a.ExtractAllEntries()) while (r.MoveToNextEntry()) { var n = Norm(r.Entry.Key); if (n.Length > 0 && ok(n)) each(n, r.Entry.IsDirectory, r.Entry.Size, Ms(r.Entry.LastModifiedTime), () => r.OpenEntryStream()); }
                else Walk(file, (n, d, size, t, open) => { if (ok(n)) each(n, d, size, t, open); return true; });
            }
            catch (Exception e) { throw Nice(e, file); }
        }

        /// One file out of an archive, whole, for looking at it
        public static byte[] Bytes(string p, int max = 96 << 20)
        {
            lock (gate) { if (lastKey == p) return lastBytes; var (file, inside) = Split(p); var l = All(file).Find(x => !x.Dir && x.Path == inside) ?? throw new Said("This is not in the archive."); if (l.Size > max) throw new Said("This is too big to look at while it is packed. Unpack it first."); byte[] b = null; try { Take(file, new[] { inside }, (n, d, s, t, open) => { if (b != null || d || n != inside) return; using (var i = open()) using (var m = new MemoryStream()) { var q = new byte[1 << 16]; int g; while ((g = i.Read(q, 0, q.Length)) > 0) { m.Write(q, 0, g); if (m.Length > max) throw new Said("This is too big to look at while it is packed. Unpack it first."); } b = m.ToArray(); throw new Enough(); } }); } catch (Enough) { } catch (Exception e) { if (b == null) throw Nice(e, file); } lastKey = p; return lastBytes = b ?? throw new Said("This is not in the archive."); }
        }
        sealed class Enough : OperationCanceledException { }
    }
}
