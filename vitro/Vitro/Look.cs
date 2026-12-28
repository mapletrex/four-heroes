using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Linq;
using System.Runtime.InteropServices.WindowsRuntime;
using System.Security.Cryptography;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;
using System.Threading.Tasks;
using Windows.Graphics.Imaging;
using Windows.Storage;
using Windows.Storage.Streams;

namespace Vitro
{
    /// JSON out: quick and small
    static class J
    {
        public static string Of(object o) { var b = new StringBuilder(); Put(b, o); return b.ToString(); }
        static void Put(StringBuilder b, object o)
        {
            switch (o)
            {
                case null: b.Append("null"); break; case bool x: b.Append(x ? "true" : "false"); break; case string s: Text(b, s); break; case int i: b.Append(i); break; case long l: b.Append(l); break; case uint u: b.Append(u); break;
                case double d: b.Append(double.IsNaN(d) || double.IsInfinity(d) ? "0" : d.ToString("0.###", System.Globalization.CultureInfo.InvariantCulture)); break;
                case Dictionary<string, object> m: { b.Append('{'); bool c = false; foreach (var e in m) { if (c) b.Append(','); c = true; Text(b, e.Key); b.Append(':'); Put(b, e.Value); } b.Append('}'); break; }
                case System.Collections.IEnumerable L: { b.Append('['); bool c = false; foreach (var e in L) { if (c) b.Append(','); c = true; Put(b, e); } b.Append(']'); break; }
                default: Text(b, o.ToString()); break;
            }
        }
        static void Text(StringBuilder b, string s) { b.Append('"'); foreach (var c in s) { if (c == '"' || c == '\\') b.Append('\\').Append(c); else if (c < 32 || c == 0x2028 || c == 0x2029 || c >= 0xD800 && c < 0xE000 && !Fine(s)) b.Append("\\u").Append(((int)c).ToString("x4")); else b.Append(c); } b.Append('"'); }
        static bool Fine(string s) { for (int i = 0; i < s.Length; i++) if (char.IsHighSurrogate(s[i])) { if (i + 1 >= s.Length || !char.IsLowSurrogate(s[++i])) return false; } else if (char.IsLowSurrogate(s[i])) return false; return true; }
    }

    /// Looking: lists, search, how much room things take, small pictures
    static class Look
    {
        static object[] Row(Item i) => new object[] { i.Name, (i.Dir ? 1 : 0) | (i.Hidden ? 2 : 0) | (i.Locked ? 4 : 0), i.Size, i.Time };
        public static object List(string p)
        {
            if (p.TrimEnd('\\') == Store.TrashPath) return new Dictionary<string, object> { ["items"] = Store.TrashList().Select(Row).ToList() }; p = Arch.Is(p) ? p : Store.Real(p);
            var L = Arch.Is(p) ? Arch.List(p) : Store.For(p).List(p); return new Dictionary<string, object> { ["items"] = L.Where(i => i.Name != Store.TrashDir && !i.Name.EndsWith(".vitro-part")).Select(Row).ToList() };
        }
        public static object Stat(string p)
        {
            if (Arch.Is(p)) { var (s, n) = Arch.Weigh(p); return new Dictionary<string, object> { ["size"] = s, ["files"] = n }; } p = Store.Real(p); var st = Store.For(p); var i = st.Info(p) ?? throw new Said(Native.Why(2, p)); long size = i.Size; int files = 1; if (i.Dir) { size = 0; files = 0; Sum(st, p, ref size, ref files, CancellationToken.None); }
            var a = new List<string>(); if (i.Hidden) a.Add("hidden"); if (i.Locked) a.Add("read only"); if ((i.Attr & Native.Sys) != 0) a.Add("system"); if (i.Link) a.Add("link"); return new Dictionary<string, object> { ["size"] = size, ["files"] = files, ["t"] = i.Time, ["made"] = i.Made, ["attr"] = string.Join(", ", a) };
        }
        static void Sum(Store s, string d, ref long size, ref int files, CancellationToken c) { c.ThrowIfCancellationRequested(); IEnumerable<Item> L; try { L = s.List(d); } catch (Exception e) when (!(e is OperationCanceledException)) { return; } foreach (var i in L) if (!i.Dir) { size += i.Size; files++; } else if (!i.Link) Sum(s, Store.Join(d, i.Name), ref size, ref files, c); }

        static CancellationTokenSource sizing, seeking;
        static CancellationToken Fresh(ref CancellationTokenSource s) { var n = new CancellationTokenSource(); Interlocked.Exchange(ref s, n)?.Cancel(); return n.Token; } public static void StopSizes() => Interlocked.Exchange(ref sizing, null)?.Cancel();
        public static object Sizes(string p)
        {
            var c = Fresh(ref sizing); p = Store.Real(p); var s = Store.For(p); var L = new List<object[]>(); foreach (var i in s.List(p)) { if (i.Name == Store.TrashDir) { long ts = 0; int tn = 0; Sum(s, Store.Join(p, i.Name), ref ts, ref tn, c); if (ts > 0) L.Add(new object[] { "Trash", 0, ts, tn }); continue; } long z = Math.Max(0, i.Size); int n = 1; if (i.Dir) { z = 0; n = 0; if (!i.Link) Sum(s, Store.Join(p, i.Name), ref z, ref n, c); } L.Add(new object[] { i.Name, i.Dir ? 1 : 0, z, n }); }
            return new Dictionary<string, object> { ["items"] = L.OrderByDescending(x => (long)x[2]).ToList() };
        }

        /// Words in any order; with * or ? the whole name must fit. Finds arrive in small groups while the search still runs.
        public static void Search(string p, string q, double id, Action<Dictionary<string, object>> tell)
        {
            var c = Fresh(ref seeking); p = Store.Real(p); Func<string, bool> fits; if (q.IndexOfAny(new[] { '*', '?' }) >= 0) { var r = new Regex("^" + Regex.Escape(q).Replace("\\*", ".*").Replace("\\?", ".") + "$", RegexOptions.IgnoreCase | RegexOptions.CultureInvariant); fits = r.IsMatch; } else { var w = q.Split(new[] { ' ' }, StringSplitOptions.RemoveEmptyEntries); fits = n => w.All(x => n.IndexOf(x, StringComparison.OrdinalIgnoreCase) >= 0); }
            _ = Task.Factory.StartNew(() =>
            {
                var got = new List<object>(); int all = 0; bool cut = false; var t = Stopwatch.StartNew(); long told = 0; void send(bool done) { if (c.IsCancellationRequested || !done && got.Count == 0) return; tell(new Dictionary<string, object> { ["ev"] = "found", ["id"] = id, ["items"] = got.ToList(), ["done"] = done, ["cut"] = cut }); got.Clear(); told = t.ElapsedMilliseconds; }
                void go(string d, int deep) { if (c.IsCancellationRequested || cut || deep > 60) return; IEnumerable<Item> L; try { L = Store.For(d).List(d); } catch { return; } var sub = new List<Item>(); foreach (var i in L) { if (i.Name == Store.TrashDir) continue; if (fits(i.Name)) { got.Add(new object[] { Store.Join(d, i.Name), (i.Dir ? 1 : 0) | (i.Hidden ? 2 : 0), i.Size, i.Time }); if (++all >= 4000) { cut = true; return; } } if (i.Dir && !i.Link) sub.Add(i); } if (got.Count > 150 || t.ElapsedMilliseconds - told > 250) send(false); foreach (var i in sub) go(Store.Join(d, i.Name), deep + 1); }
                try { go(p, 0); } catch (Exception e) { Log.Line("search: " + e.Message); } send(true);
            }, CancellationToken.None, TaskCreationOptions.LongRunning, TaskScheduler.Default);
        }

        // ---- small pictures, kept so that a folder opens at once the next time
        static string Keep => Path.Combine(ApplicationData.Current.LocalCacheFolder.Path, "small"); static readonly SemaphoreSlim few = new SemaphoreSlim(4);
        public static async Task<(byte[] b, string type)> Small(string p, int size, long stamp)
        {
            size = Math.Max(48, Math.Min(2048, size)); if (Arch.Is(p)) return (Arch.Bytes(p), Serve.Type(p)); p = Store.Real(p); string key; using (var h = MD5.Create()) key = BitConverter.ToString(h.ComputeHash(Encoding.UTF8.GetBytes(p + "|" + size + "|" + stamp))).Replace("-", ""); var file = Path.Combine(Keep, key); try { if (File.Exists(file)) { var k = File.ReadAllBytes(file); if (k.Length > 100) return (k, k[0] == 0x89 ? "image/png" : "image/jpeg"); } } catch { }
            var e = Path.GetExtension(p).ToLowerInvariant(); if (e == ".svg") return (Raw(p, 4 << 20), "image/svg+xml"); await few.WaitAsync().ConfigureAwait(false);
            try
            {
                using (var s = Store.For(p).Read(p))
                {
                    var d = await BitmapDecoder.CreateAsync(s.AsRandomAccessStream()).AsTask().ConfigureAwait(false); double w = d.OrientedPixelWidth, g = d.OrientedPixelHeight; if (w < 1 || g < 1 || w * g > 400e6) throw new Said("This picture is too big."); var f = Math.Min(1, size / Math.Min(w, g)); if (Math.Max(w, g) * f > size * 3) f = size * 3 / Math.Max(w, g); bool turned = d.OrientedPixelWidth != d.PixelWidth; uint nw = (uint)Math.Max(1, Math.Round((turned ? g : w) * f)), ng = (uint)Math.Max(1, Math.Round((turned ? w : g) * f));
                    var t = new BitmapTransform { ScaledWidth = nw, ScaledHeight = ng, InterpolationMode = BitmapInterpolationMode.Fant }; bool clear = e == ".png" || e == ".gif" || e == ".ico" || e == ".webp"; var x = await d.GetPixelDataAsync(BitmapPixelFormat.Bgra8, clear ? BitmapAlphaMode.Straight : BitmapAlphaMode.Ignore, t, ExifOrientationMode.RespectExifOrientation, ColorManagementMode.ColorManageToSRgb).AsTask().ConfigureAwait(false); var px = x.DetachPixelData(); if (clear) { clear = false; for (int i = 3; i < px.Length; i += 4) if (px[i] < 250) { clear = true; break; } }
                    using (var o = new InMemoryRandomAccessStream()) { var c = await BitmapEncoder.CreateAsync(clear ? BitmapEncoder.PngEncoderId : BitmapEncoder.JpegEncoderId, o).AsTask().ConfigureAwait(false); c.SetPixelData(BitmapPixelFormat.Bgra8, clear ? BitmapAlphaMode.Straight : BitmapAlphaMode.Ignore, turned ? ng : nw, turned ? nw : ng, 96, 96, px); await c.FlushAsync().AsTask().ConfigureAwait(false); o.Seek(0); var b = new byte[o.Size]; await o.ReadAsync(b.AsBuffer(), (uint)b.Length, InputStreamOptions.None).AsTask().ConfigureAwait(false); try { Directory.CreateDirectory(Keep); File.WriteAllBytes(file, b); } catch { } return (b, clear ? "image/png" : "image/jpeg"); }
                }
            }
            catch (Exception x) when (!(x is Said)) { return (Raw(p, 24 << 20), Serve.Type(p)); } // the browser knows some kinds that Windows does not
            finally { few.Release(); }
        }
        public static byte[] Raw(string p, long max) { using (var s = Store.For(p).Read(p)) { var n = s.Length; if (n > max) throw new Said("This is too big for that."); var b = new byte[n]; int o = 0, g; while (o < n && (g = s.Read(b, o, (int)n - o)) > 0) o += g; return b; } }
        public static async Task<object> About(string p) { p = Store.Real(p); using (var s = Store.For(p).Read(p)) { var d = await BitmapDecoder.CreateAsync(s.AsRandomAccessStream()).AsTask().ConfigureAwait(false); return new Dictionary<string, object> { ["w"] = d.OrientedPixelWidth, ["h"] = d.OrientedPixelHeight }; } }
        /// at most 300 MB of small pictures: the oldest go first
        public static void Tidy() { try { if (!Directory.Exists(Keep)) return; var L = new DirectoryInfo(Keep).GetFiles().OrderByDescending(f => f.LastWriteTimeUtc).ToList(); long s = 0; foreach (var f in L) { s += f.Length; if (s > 300L << 20) try { f.Delete(); } catch { } } } catch (Exception e) { Log.Line("small pictures: " + e.Message); } }
    }

    /// Files for the page and for the phone: whole, or the asked piece of them
    static class Serve
    {
        static readonly Dictionary<string, string> types = new Dictionary<string, string> { [".html"] = "text/html; charset=utf-8", [".js"] = "text/javascript; charset=utf-8", [".css"] = "text/css; charset=utf-8", [".woff2"] = "font/woff2", [".woff"] = "font/woff", [".ttf"] = "font/ttf", [".otf"] = "font/otf", [".svg"] = "image/svg+xml", [".png"] = "image/png", [".jpg"] = "image/jpeg", [".jpeg"] = "image/jpeg", [".jfif"] = "image/jpeg", [".gif"] = "image/gif", [".webp"] = "image/webp", [".avif"] = "image/avif", [".bmp"] = "image/bmp", [".ico"] = "image/x-icon", [".mp4"] = "video/mp4", [".m4v"] = "video/mp4", [".mov"] = "video/mp4", [".webm"] = "video/webm", [".mkv"] = "video/x-matroska", [".avi"] = "video/x-msvideo", [".wmv"] = "video/x-ms-wmv", [".ts"] = "video/mp2t", [".mpg"] = "video/mpeg", [".mpeg"] = "video/mpeg", [".mp3"] = "audio/mpeg", [".m4a"] = "audio/mp4", [".aac"] = "audio/aac", [".flac"] = "audio/flac", [".wav"] = "audio/wav", [".ogg"] = "audio/ogg", [".oga"] = "audio/ogg", [".opus"] = "audio/ogg", [".wma"] = "audio/x-ms-wma", [".pdf"] = "application/pdf", [".txt"] = "text/plain; charset=utf-8", [".zip"] = "application/zip" };
        public static string Type(string p) => types.TryGetValue(Path.GetExtension(p).ToLowerInvariant(), out var t) ? t : "application/octet-stream";
        /// "bytes=5-9", "bytes=5-", "bytes=-5" -> from, to (both counted). False = not possible
        public static bool Range(string h, long size, out long a, out long b) { a = 0; b = size - 1; if (string.IsNullOrEmpty(h)) return true; var m = Regex.Match(h, @"^bytes=(\d*)-(\d*)$"); if (!m.Success || m.Groups[1].Length + m.Groups[2].Length == 0) return true; if (m.Groups[1].Length == 0) { a = Math.Max(0, size - long.Parse(m.Groups[2].Value)); return size > 0; } a = long.Parse(m.Groups[1].Value); if (m.Groups[2].Length > 0) b = Math.Min(b, long.Parse(m.Groups[2].Value)); return a < size && a <= b; }
    }
}
