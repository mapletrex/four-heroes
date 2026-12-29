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
        sealed class Known { public string File; public long Stamp, Size; public List<Leaf> All; public bool Shut; } static readonly Dictionary<string, string> words = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase); static readonly List<Known> known = new List<Known>(); static string lastKey; static byte[] lastBytes; static readonly object gate = new object();
        static bool registered; static void Codes() { if (registered) return; registered = true; try { Encoding.RegisterProvider(CodePagesEncodingProvider.Instance); } catch (Exception e) { Log.Line("old letters: " + e.Message); } }
        public static bool Is(string p) => p.IndexOf('|') >= 0;
        public static (string file, string inside) Split(string p) { var i = p.IndexOf('|'); return (Store.Real(p.Substring(0, i)), p.Substring(i + 1).Trim('/')); }
        static string Norm(string n) => string.Join("/", (n ?? "").Replace('\\', '/').Split('/').Where(x => x.Length > 0 && x != "." && x != ".."));
        static long Ms(DateTime? t) => t == null || t.Value.Year < 1980 ? 0 : new DateTimeOffset(DateTime.SpecifyKind(t.Value, DateTimeKind.Local)).ToUnixTimeMilliseconds();
        /// What kind of thing is it really? The first letters tell, not the name
        static string Kind(string file) { var b = new byte[300]; int n; using (var s = Store.For(file).Read(file)) { n = 0; int g; while (n < b.Length && (g = s.Read(b, n, b.Length - n)) > 0) n += g; } if (n > 3 && b[0] == 'P' && b[1] == 'K') return "zip"; if (n > 5 && b[0] == '7' && b[1] == 'z' && b[2] == 0xBC) return "7z"; if (n > 5 && b[0] == 'R' && b[1] == 'a' && b[2] == 'r') return "rar"; if (n > 262 && b[257] == 'u' && b[258] == 's' && b[259] == 't' || file.EndsWith(".tar", StringComparison.OrdinalIgnoreCase)) return "tar"; if (b[0] == 0x1F && b[1] == 0x8B || b[0] == 'B' && b[1] == 'Z' && b[2] == 'h' || b[0] == 0xFD && b[1] == '7' && b[2] == 'z') return "stream"; throw new Said("This is not an archive that Vitro knows, or it is damaged."); }
        static Exception Nice(Exception e, string f) { if (e is Said || e is OperationCanceledException) return e; Log.Line("archive " + Path.GetExtension(f) + ": " + e.GetType().Name + " " + e.Message); if (e is CryptographicException || e.Message.IndexOf("password", StringComparison.OrdinalIgnoreCase) >= 0) return new Said(Shut); if (e is IOException && !(e is InvalidDataException) && e.GetType() != typeof(InvalidDataException) && e.GetType().Namespace != "SharpCompress.Common") return e; return new Said("This archive is damaged or packed in a way that Vitro does not know."); }

        const string Shut = "This archive has a password."; static string Word(string f) { lock (words) return words.TryGetValue(f, out var w) ? w : null; }
        static ReaderOptions Opt(string f) => new ReaderOptions { LeaveStreamOpen = true, Password = Word(f), ArchiveEncoding = new ArchiveEncoding { Default = Old } };
        /// Tries a password on the smallest thing inside, and keeps it until Vitro ends
        public static void Unlock(string p, string word) { var file = Store.Real(p.Split('|')[0]); lock (words) words[file] = word; lock (known) known.RemoveAll(k => k.File == file); lastKey = null; try { var l = All(file).Where(x => !x.Dir && x.Size > 0).OrderBy(x => x.Size).FirstOrDefault(); if (l != null) Bytes(file + "|" + l.Path); } catch (Exception e) { lock (words) words.Remove(file); lock (known) known.RemoveAll(k => k.File == file); Log.Line("password: " + e.Message); throw new Said("This password is not right."); } }

        static List<Leaf> All(string file)
        {
            var i = Store.For(file).Info(file) ?? throw new Said(Native.Why(2, file)); lock (known) { var k = known.Find(x => x.File == file && x.Stamp == i.Time && x.Size == i.Size); if (k != null) return k.All; } bool shut = false; var L = new List<Leaf>(); Codes();
            try
            {
                var kind = Kind(file); if (kind == "zip") using (var s = Store.For(file).Read(file)) using (var z = new ZipArchive(s, ZipArchiveMode.Read, false, Old)) foreach (var e in z.Entries) L.Add(new Leaf { Path = Norm(e.FullName), Dir = e.FullName.EndsWith("/") || e.FullName.EndsWith("\\"), Size = e.Length, Time = Ms(e.LastWriteTime.DateTime) });
                if (kind == "zip") { using (var s = Store.For(file).Read(file)) using (var a = SharpCompress.Archives.Zip.ZipArchive.Open(s, Opt(file))) shut = a.Entries.Any(Locked); if (shut && Word(file) == null) throw new Said(Shut); }
                else if (kind == "stream" || kind == "tar") Walk(file, (n, d, size, t, open) => { L.Add(new Leaf { Path = n, Dir = d, Size = size, Time = t }); return true; });
                else using (var s = Store.For(file).Read(file)) using (var a = ArchiveFactory.Open(s, Opt(file))) foreach (var e in a.Entries) { if (Locked(e) && Word(file) == null) throw new Said(Shut); if (e.Key == null) continue; L.Add(new Leaf { Path = Norm(e.Key), Dir = e.IsDirectory, Size = e.Size, Time = Ms(e.LastModifiedTime) }); }
            }
            catch (Exception e) { throw Nice(e, file); }
            lock (known) { known.Add(new Known { File = file, Stamp = i.Time, Size = i.Size, All = L, Shut = shut }); if (known.Count > 4) known.RemoveAt(0); } return L;
        }
        static bool Locked(IEntry e) { if (e.IsDirectory || e.Size == 0) return false; try { return e.IsEncrypted; } catch (NullReferenceException) { return false; } }
        static Encoding Old { get { try { return Encoding.GetEncoding(437); } catch { return Encoding.UTF8; } } }

        /// Goes through an archive once from front to back: name, folder?, size, time, how to open it. False = enough.
        static void Walk(string file, Func<string, bool, long, long, Func<Stream>, bool> each)
        {
            Codes(); var kind = Kind(file); if (kind == "tar" || kind == "stream") { using (var s = Store.For(file).Read(file)) using (var b = new BufferedStream(s, 1 << 20)) using (var c = Open(b)) using (var t = new Peek(c)) { if (t.IsTar()) Tar(t, each); else { var n = Path.GetFileNameWithoutExtension(file); each(n, false, -1, 0, () => new Leave(t)); } } return; }
            using (var s = Store.For(file).Read(file)) using (var b = new BufferedStream(s, 1 << 20)) using (var r = ReaderFactory.Open(b, Opt(file)))
                while (r.MoveToNextEntry()) { var e = r.Entry; if (Locked(e) && Word(file) == null) throw new Said(Shut); var n = Norm(e.Key); if (n.Length == 0) continue; if (!each(n, e.IsDirectory, e.Size, Ms(e.LastModifiedTime), () => r.OpenEntryStream())) break; }
        }

        /// The packed layer around a tar or a single file: gz, bz2, xz, or none
        static Stream Open(Stream s) { var a = s.ReadByte(); var b = s.ReadByte(); s.Position = 0; if (a == 0x1F && b == 0x8B) return new GZipStream(s, CompressionMode.Decompress, true); if (a == 'B' && b == 'Z') return new SharpCompress.Compressors.BZip2.BZip2Stream(s, SharpCompress.Compressors.CompressionMode.Decompress, true); if (a == 0xFD && b == '7') return new SharpCompress.Compressors.Xz.XZStream(s); return new Leave(s); }
        /// passes everything on but does not close what is below
        sealed class Leave : Stream { readonly Stream s; public Leave(Stream s) { this.s = s; } public override int Read(byte[] b, int o, int n) => s.Read(b, o, n); public override bool CanRead => true; public override bool CanSeek => false; public override bool CanWrite => false; public override long Length => throw new NotSupportedException(); public override long Position { get => throw new NotSupportedException(); set => throw new NotSupportedException(); } public override void Flush() { } public override long Seek(long o, SeekOrigin w) => throw new NotSupportedException(); public override void SetLength(long v) => throw new NotSupportedException(); public override void Write(byte[] b, int o, int n) => throw new NotSupportedException(); }
        /// lets one look at the first block without using it up
        sealed class Peek : Stream { readonly Stream s; readonly byte[] h = new byte[512]; readonly int n; int at; public Peek(Stream s) { this.s = s; int g; while (n < 512 && (g = s.Read(h, n, 512 - n)) > 0) n += g; } public bool IsTar() { if (n < 512) return false; if (h[257] == 'u' && h[258] == 's' && h[259] == 't' && h[260] == 'a' && h[261] == 'r') return true; long sum = 256; for (int i = 0; i < 512; i++) if (i < 148 || i >= 156) sum += h[i]; try { return h[0] != 0 && sum == Num(h, 148, 8); } catch { return false; } } public override int Read(byte[] b, int o, int c) { if (at < n) { c = Math.Min(c, n - at); Array.Copy(h, at, b, o, c); at += c; return c; } return s.Read(b, o, c); } public override bool CanRead => true; public override bool CanSeek => false; public override bool CanWrite => false; public override long Length => throw new NotSupportedException(); public override long Position { get => throw new NotSupportedException(); set => throw new NotSupportedException(); } public override void Flush() { } public override long Seek(long o, SeekOrigin w) => throw new NotSupportedException(); public override void SetLength(long v) => throw new NotSupportedException(); public override void Write(byte[] b, int o, int c) => throw new NotSupportedException(); }
        sealed class Slice : Stream { readonly Stream s; public long Left; public Slice(Stream s, long n) { this.s = s; Left = n; } public override int Read(byte[] b, int o, int n) { if (Left <= 0 || n <= 0) return 0; var g = s.Read(b, o, (int)Math.Min(n, Left)); if (g <= 0) throw new InvalidDataException("cut"); Left -= g; return g; } public override bool CanRead => true; public override bool CanSeek => false; public override bool CanWrite => false; public override long Length => throw new NotSupportedException(); public override long Position { get => throw new NotSupportedException(); set => throw new NotSupportedException(); } public override void Flush() { } public override long Seek(long o, SeekOrigin w) => throw new NotSupportedException(); public override void SetLength(long v) => throw new NotSupportedException(); public override void Write(byte[] b, int o, int n) => throw new NotSupportedException(); }
        static long Num(byte[] h, int o, int n) { if ((h[o] & 0x80) != 0) { long v = h[o] & 0x3F; for (int i = 1; i < n; i++) v = v << 8 | h[o + i]; return v; } long x = 0; for (int i = 0; i < n; i++) { var c = h[o + i]; if (c == 0 || c == ' ') { if (x > 0) break; continue; } if (c < '0' || c > '7') throw new InvalidDataException("tar"); x = x << 3 | (uint)(c - '0'); } return x; }
        static string Str(byte[] h, int o, int n) { int e = 0; while (e < n && h[o + e] != 0) e++; return Encoding.UTF8.GetString(h, o, e); }
        /// tar, with the long names of GNU and pax
        static void Tar(Stream s, Func<string, bool, long, long, Func<Stream>, bool> each)
        {
            var h = new byte[512]; var skip = new byte[65536]; string name = null; long size = -1, time = -1; void past(long n) { while (n > 0) { var g = s.Read(skip, 0, (int)Math.Min(n, skip.Length)); if (g <= 0) throw new InvalidDataException("cut"); n -= g; } } byte[] take(long n) { if (n > 1 << 20) throw new InvalidDataException("tar"); var b = new byte[n]; int o = 0, g; while (o < n && (g = s.Read(b, o, (int)n - o)) > 0) o += g; past((512 - n % 512) % 512); return b; }
            while (true)
            {
                int o = 0, g; while (o < 512 && (g = s.Read(h, o, 512 - o)) > 0) o += g; if (o == 0 || h.All(x => x == 0)) return; if (o < 512) throw new InvalidDataException("cut"); var n = Num(h, 124, 12); var t = (char)h[156];
                if (t == 'L') { name = Str(take(n), 0, (int)n); continue; } if (t == 'K' || t == 'g') { take(n); continue; }
                if (t == 'x') { var b = take(n); int i = 0; while (i < b.Length) { int k = i; while (k < b.Length && b[k] != ' ') k++; if (!int.TryParse(Encoding.ASCII.GetString(b, i, k - i), out var len) || len <= 0 || i + len > b.Length) break; var l = Encoding.UTF8.GetString(b, k + 1, i + len - k - 2); var q = l.IndexOf('='); if (q > 0) { var v = l.Substring(q + 1); switch (l.Substring(0, q)) { case "path": name = v; break; case "size": long.TryParse(v, out size); break; case "mtime": if (double.TryParse(v, System.Globalization.NumberStyles.Float, System.Globalization.CultureInfo.InvariantCulture, out var d)) time = (long)(d * 1000); break; } } i += len; } continue; }
                if (name == null) { name = Str(h, 0, 100); if (h[257] == 'u' && h[262] == 0 && h[345] != 0) name = Str(h, 345, 155) + "/" + name; } if (size < 0) size = n; if (time < 0) time = Num(h, 136, 12) * 1000; bool dir = t == '5' || name.EndsWith("/"), file = t == '0' || t == 0 || t == '7'; var clean = Norm(name); if (!file) size = t == '1' || t == '2' || dir ? 0 : size; var part = new Slice(s, size); if (clean.Length > 0 && (dir || file)) if (!each(clean, dir, dir ? 0 : size, time, () => new Leave(part))) return; past(part.Left); past((512 - size % 512) % 512); name = null; size = time = -1;
            }
        }

        public static List<Item> List(string p)
        {
            var (file, dir) = Split(p); var pre = dir.Length == 0 ? "" : dir + "/"; var got = new Dictionary<string, Item>(StringComparer.Ordinal); bool any = dir.Length == 0;
            foreach (var l in All(file)) { if (l.Path == dir && l.Dir) any = true; if (l.Path.Length <= pre.Length || !l.Path.StartsWith(pre, StringComparison.Ordinal)) continue; any = true; var rest = l.Path.Substring(pre.Length); var c = rest.IndexOf('/'); if (c >= 0) { var n = rest.Substring(0, c); if (!got.ContainsKey(n)) got[n] = new Item { Name = n, Dir = true, Size = -1, Time = l.Time }; } else got[rest] = new Item { Name = rest, Dir = l.Dir, Size = l.Dir ? -1 : Math.Max(0, l.Size), Time = l.Time, Locked = true }; }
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
                var kind = Kind(file); if (kind == "zip" && Word(file) != null) using (var s = Store.For(file).Read(file)) using (var a = SharpCompress.Archives.Zip.ZipArchive.Open(s, Opt(file))) { foreach (var e in a.Entries) { var n = Norm(e.Key); if (n.Length > 0 && ok(n)) each(n, e.IsDirectory, e.Size, Ms(e.LastModifiedTime), e.OpenEntryStream); } }
                else if (kind == "zip") using (var s = Store.For(file).Read(file)) using (var z = new ZipArchive(s, ZipArchiveMode.Read, false, Old)) { foreach (var e in z.Entries) { var n = Norm(e.FullName); if (n.Length > 0 && ok(n)) each(n, e.FullName.EndsWith("/") || e.FullName.EndsWith("\\"), e.Length, Ms(e.LastWriteTime.DateTime), e.Open); } }
                else if (kind == "7z") using (var s = Store.For(file).Read(file)) using (var a = SharpCompress.Archives.SevenZip.SevenZipArchive.Open(s, Opt(file))) using (var r = a.ExtractAllEntries()) while (r.MoveToNextEntry()) { var n = Norm(r.Entry.Key); if (n.Length > 0 && ok(n)) each(n, r.Entry.IsDirectory, r.Entry.Size, Ms(r.Entry.LastModifiedTime), () => r.OpenEntryStream()); }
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
