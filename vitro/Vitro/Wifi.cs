using System;
using System.Collections.Concurrent;
using System.Collections.Generic;
using System.IO;
using System.IO.Compression;
using System.Linq;
using System.Security.Cryptography;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using Windows.Data.Json;
using Windows.Networking;
using Windows.Networking.Connectivity;
using Windows.Networking.Sockets;

namespace Vitro
{
    /// Wi-Fi drop: a small web server for phones and PCs in the same network. It only runs after somebody switched it on, and nothing works without the PIN from the television.
    sealed class Wifi
    {
        public const string Port = "8484"; const int MaxTries = 6; StreamSocketListener ear; readonly Func<string, byte[]> page; string pin; readonly ConcurrentDictionary<string, DateTime> keys = new ConcurrentDictionary<string, DateTime>(); readonly ConcurrentDictionary<string, (string p, DateTime until)> links = new ConcurrentDictionary<string, (string, DateTime)>(); int wrong; DateTime closed; public bool Wanted; public Action<Dictionary<string, object>> Tell; bool sharing;
        public Wifi(Func<string, byte[]> page) { this.page = page; }
        static string Rnd(int n) { const string A = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789"; var b = new byte[n]; using (var r = RandomNumberGenerator.Create()) r.GetBytes(b); return new string(b.Select(x => A[x % A.Length]).ToArray()); }
        public static string Address() { try { return NetworkInformation.GetHostNames().Where(h => h.Type == HostNameType.Ipv4 && h.IPInformation?.NetworkAdapter != null && !h.CanonicalName.StartsWith("169.254.") && !h.CanonicalName.StartsWith("127.")).OrderBy(h => h.IPInformation.NetworkAdapter.IanaInterfaceType == 6 ? 0 : h.IPInformation.NetworkAdapter.IanaInterfaceType == 71 ? 1 : 2).Select(h => h.CanonicalName).FirstOrDefault(); } catch { return null; } }

        public async Task<object> On() { await Listen(); if (pin == null || !sharing) { var b = new byte[4]; using (var r = RandomNumberGenerator.Create()) r.GetBytes(b); pin = (BitConverter.ToUInt32(b, 0) % 1000000).ToString("000000"); wrong = 0; } sharing = true; Wanted = true; return new Dictionary<string, object> { ["on"] = true, ["url"] = "http://" + Address() + ":" + Port, ["pin"] = pin, ["to"] = Places.Down }; }
        async Task Listen() { if (Address() == null) throw new Said("The Xbox is not in a network right now."); if (ear != null) return; var e = new StreamSocketListener(); e.Control.NoDelay = true; e.Control.KeepAlive = true; e.ConnectionReceived += (s, a) => { _ = Task.Run(() => Serve_(a.Socket)); }; try { await e.BindServiceNameAsync(Port); } catch (Exception x) { e.Dispose(); throw new Said("The Wi-Fi drop could not start (" + x.Message.Trim() + ")."); } ear = e; Log.Line("wifi drop on"); }
        public void Off() { Wanted = sharing = false; pin = null; keys.Clear(); links.Clear(); ear?.Dispose(); ear = null; Log.Line("wifi drop off"); }
        public async Task Again() { if (!Wanted && links.IsEmpty) return; ear?.Dispose(); ear = null; try { await Listen(); } catch (Exception e) { Log.Line("wifi drop after the sleep: " + e.Message); } }
        public async Task<object> Share(string p) { var i = Store.For(Store.Real(p)).Info(Store.Real(p)) ?? throw new Said(Native.Why(2, p)); if (i.Dir) throw new Said("Pack the folder into a zip first."); await Listen(); foreach (var l in links.Where(x => x.Value.until < DateTime.UtcNow).ToList()) links.TryRemove(l.Key, out _); var k = Rnd(16); links[k] = (Store.Real(p), DateTime.UtcNow.AddMinutes(60)); return new Dictionary<string, object> { ["url"] = "http://" + Address() + ":" + Port + "/d/" + k, ["name"] = i.Name }; }

        // ---- one connection, many questions one after the other
        sealed class Ask { public string How, Path, Query; public Dictionary<string, string> Head = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase); public long Length; public string H(string n) => Head.TryGetValue(n, out var v) ? v : ""; public string Q(string n) { foreach (var x in Query.Split('&')) { var i = x.IndexOf('='); if (i > 0 && x.Substring(0, i) == n) return Uri.UnescapeDataString(x.Substring(i + 1).Replace('+', ' ')); } return ""; } }
        sealed class Body : Stream { readonly Stream s; long left; readonly byte[] pre; int at; readonly int end; public Body(Stream s, long n, byte[] pre, int at, int end) { this.s = s; left = n; this.pre = pre; this.at = at; this.end = end; } public int Used => at; public long Left => left; public override int Read(byte[] b, int o, int n) { if (left <= 0) return 0; n = (int)Math.Min(n, left); int g; if (at < end) { g = Math.Min(n, end - at); Buffer.BlockCopy(pre, at, b, o, g); at += g; } else g = s.Read(b, o, n); if (g <= 0) throw new IOException("The connection was cut."); left -= g; return g; } public override bool CanRead => true; public override bool CanSeek => false; public override bool CanWrite => false; public override long Length => throw new NotSupportedException(); public override long Position { get => throw new NotSupportedException(); set => throw new NotSupportedException(); } public override void Flush() { } public override long Seek(long o, SeekOrigin w) => throw new NotSupportedException(); public override void SetLength(long v) => throw new NotSupportedException(); public override void Write(byte[] b, int o, int n) => throw new NotSupportedException(); }

        void Serve_(StreamSocket sock)
        {
            try
            {
                using (sock) using (var i = sock.InputStream.AsStreamForRead(0)) using (var o = sock.OutputStream.AsStreamForWrite(1 << 17))
                {
                    var b = new byte[32768]; int have = 0; while (true)
                    {
                        int e; while ((e = Find(b, have)) < 0) { if (have == b.Length) { Send(o, 431, "text/plain", "too long"); return; } var g = i.Read(b, have, b.Length - have); if (g <= 0) return; have += g; }
                        var L = Encoding.UTF8.GetString(b, 0, e).Split(new[] { "\r\n" }, StringSplitOptions.None); var f = L[0].Split(' '); if (f.Length < 3) { Send(o, 400, "text/plain", "?"); return; } var a = new Ask { How = f[0] }; var c = f[1].IndexOf('?'); a.Path = Uri.UnescapeDataString(c < 0 ? f[1] : f[1].Substring(0, c)); a.Query = c < 0 ? "" : f[1].Substring(c + 1); foreach (var l in L.Skip(1)) { var d = l.IndexOf(':'); if (d > 0) a.Head[l.Substring(0, d).Trim()] = l.Substring(d + 1).Trim(); }
                        if (a.H("Transfer-Encoding").Length > 0) { Send(o, 411, "text/plain", "length"); return; } long.TryParse(a.H("Content-Length"), out a.Length); if (a.Length < 0) return; var body = new Body(i, a.Length, b, e + 4, have); if (a.H("Expect").StartsWith("100")) { var w = Encoding.ASCII.GetBytes("HTTP/1.1 100 Continue\r\n\r\n"); o.Write(w, 0, w.Length); o.Flush(); }
                        bool ok; try { ok = One(a, body, o, sock); } catch (Said x) { Err(o, 400, x.Message); ok = true; } catch (IOException x) when (body.Left == 0) { Err(o, 400, x.Message); ok = true; }
                        if (!ok || a.H("Connection").Equals("close", StringComparison.OrdinalIgnoreCase)) return; if (body.Left > 0) { if (body.Left > 16 << 20) return; var z = new byte[65536]; while (body.Left > 0) body.Read(z, 0, z.Length); } o.Flush(); int rest = have - body.Used; if (rest > 0) Buffer.BlockCopy(b, body.Used, b, 0, rest); have = Math.Max(0, rest);
                    }
                }
            }
            catch (IOException) { } catch (Exception e) { Log.Line("wifi drop: " + e.GetType().Name + " " + e.Message); }
        }
        static int Find(byte[] b, int n) { for (int i = 3; i < n; i++) if (b[i] == 10 && b[i - 1] == 13 && b[i - 2] == 10 && b[i - 3] == 13) return i - 3; return -1; }
        static readonly Dictionary<int, string> words = new Dictionary<int, string> { [200] = "OK", [206] = "Partial Content", [302] = "Found", [400] = "Bad Request", [401] = "Unauthorized", [403] = "Forbidden", [404] = "Not Found", [411] = "Length Required", [416] = "Range Not Satisfiable", [429] = "Too Many Requests", [431] = "Too Large" };
        const string Safe = "X-Content-Type-Options: nosniff\r\nReferrer-Policy: no-referrer\r\nX-Frame-Options: DENY\r\n";
        static void Head(Stream o, int code, string type, long n, string more = "") { var h = Encoding.UTF8.GetBytes($"HTTP/1.1 {code} {(words.TryGetValue(code, out var w) ? w : "Error")}\r\nContent-Type: {type}\r\n{(n >= 0 ? "Content-Length: " + n + "\r\n" : "")}{Safe}{(more.Contains("Cache-Control") ? "" : "Cache-Control: no-store\r\n")}{more}\r\n"); o.Write(h, 0, h.Length); }
        static void Send(Stream o, int code, string type, byte[] b, string more = "") { Head(o, code, type, b.Length, more); o.Write(b, 0, b.Length); o.Flush(); } static void Send(Stream o, int code, string type, string t, string more = "") => Send(o, code, type, Encoding.UTF8.GetBytes(t), more);
        static void Json(Stream o, object v, int code = 200, string more = "") => Send(o, code, "application/json; charset=utf-8", J.Of(v), more); static void Err(Stream o, int code, string t) => Json(o, new Dictionary<string, object> { ["err"] = t }, code);

        /// Answers one question. False = close the connection
        bool One(Ask a, Body body, Stream o, StreamSocket sock)
        {
            // only by number: a strange web page that points its own name at the Xbox gets nothing
            var host = a.H("Host").Split(':')[0]; if (!System.Net.IPAddress.TryParse(host, out _)) { Send(o, 403, "text/plain", "Use the address from the television."); return false; }
            if (a.How == "GET" || a.How == "HEAD")
            {
                if (a.Path.StartsWith("/d/")) { if (!links.TryGetValue(a.Path.Substring(3), out var l) || l.until < DateTime.UtcNow) { Send(o, 404, "text/plain; charset=utf-8", "This link is not valid any more. Make a new one on the Xbox."); return true; } return FileOut(a, o, l.p, true); }
                if (!sharing) { Send(o, 404, "text/plain; charset=utf-8", "Wi-Fi drop is off. Switch it on in Vitro on the Xbox."); return true; }
                if (a.Path == "/") { Send(o, 200, "text/html; charset=utf-8", page("phone.html") ?? new byte[0], "Content-Security-Policy: default-src 'self' 'unsafe-inline' blob: data:; form-action 'none'; base-uri 'none'\r\n"); return true; }
                if (a.Path == "/mona.woff2" || a.Path == "/icon.svg") { Send(o, 200, Serve.Type(a.Path), page(a.Path.Substring(1)) ?? new byte[0], "Cache-Control: max-age=86400\r\n"); return true; }
            }
            if (!sharing) { Err(o, 403, "Wi-Fi drop is off."); return false; }
            if (a.How == "POST" && a.Path == "/api/pin")
            {
                if (a.H("X-Vitro") != "1") { Err(o, 403, "?"); return false; } if (DateTime.UtcNow < closed) { Err(o, 429, "Too many wrong PINs. Wait a minute."); return true; } var t = Text(body, 200); if (Same(t, pin)) { wrong = 0; var k = Rnd(32); keys[k] = DateTime.UtcNow.AddHours(12); Tell?.Invoke(new Dictionary<string, object> { ["ev"] = "say", ["text"] = "A device is connected" }); Json(o, new Dictionary<string, object> { ["ok"] = true }, 200, "Set-Cookie: vitro=" + k + "; HttpOnly; SameSite=Strict; Path=/; Max-Age=43200\r\n"); return true; }
                if (++wrong % MaxTries == 0) { closed = DateTime.UtcNow.AddSeconds(60); if (wrong >= MaxTries * 4) { Off(); Tell?.Invoke(new Dictionary<string, object> { ["ev"] = "say", ["text"] = "Too many wrong PINs. Wi-Fi drop is off now", ["bad"] = true }); return false; } } Err(o, 401, "This PIN is not right."); return true;
            }
            var key = a.H("Cookie").Split(';').Select(x => x.Trim()).Where(x => x.StartsWith("vitro=")).Select(x => x.Substring(6)).FirstOrDefault() ?? ""; if (!keys.TryGetValue(key, out var till) || till < DateTime.UtcNow) { Err(o, 401, "Enter the PIN."); return a.Length < 1 << 20; }
            if (a.How != "GET" && a.How != "HEAD" && a.H("X-Vitro") != "1") { Err(o, 403, "?"); return false; } // no other web page can send this mark
            switch (a.Path)
            {
                case "/api/drives": Json(o, new Dictionary<string, object> { ["drives"] = Places.All().Where(d => (bool)((Dictionary<string, object>)d)["ok"]).ToList(), ["down"] = Places.Down }); return true;
                case "/api/list": Json(o, Look.List(a.Q("p"))); return true;
                case "/api/mkdir": { var n = a.Q("n"); var bad = Store.BadName(n); if (bad != null) throw new Said(bad); var p = Store.Real(a.Q("p")); var to = Store.Join(p, n); if (Store.For(to).Info(to) != null) throw new Said(Native.Why(183)); Store.For(to).MkDir(to); Tell?.Invoke(new Dictionary<string, object> { ["ev"] = "drives" }); Json(o, new Dictionary<string, object> { ["ok"] = true }); return true; }
                case "/api/text": { var t = Text(body, 20000); Tell?.Invoke(new Dictionary<string, object> { ["ev"] = "typed", ["text"] = t }); Json(o, new Dictionary<string, object> { ["ok"] = true }); return true; }
                case "/api/up": Up(a, body); Json(o, new Dictionary<string, object> { ["ok"] = true }); return true;
                case "/f": return FileOut(a, o, a.Q("p"), a.Q("look").Length == 0);
                case "/t": { long.TryParse(a.Q("m"), out var m); var (b, type) = Look.Small(a.Q("p"), 200, m).GetAwaiter().GetResult(); Send(o, 200, type, b, "Cache-Control: private, max-age=3600\r\n"); return true; }
                case "/z": Folder(a, o); return false;
                default: Err(o, 404, "?"); return a.Length < 1 << 20;
            }
        }
        static bool Same(string a, string b) { if (b == null) return false; int d = a.Length ^ b.Length; for (int i = 0; i < a.Length && i < b.Length; i++) d |= a[i] ^ b[i]; return d == 0; }
        static string Text(Body b, int max) { if (b.Left > max * 4) throw new Said("This is too long."); var q = new byte[b.Left]; int o = 0; while (b.Left > 0) o += b.Read(q, o, q.Length - o); return Encoding.UTF8.GetString(q); }

        static string Named(string n) => "filename=\"" + new string(n.Select(c => c < 32 || c > 126 || c == '"' || c == '\\' ? '_' : c).ToArray()) + "\"; filename*=UTF-8''" + Uri.EscapeDataString(n);
        static bool FileOut(Ask a, Stream o, string p, bool save)
        {
            Stream s; long n; string name = Store.Name(p); if (Arch.Is(p)) { var q = Arch.Bytes(p); s = new MemoryStream(q); n = q.Length; } else { p = Store.Real(p); var i = Store.For(p).Info(p); if (i == null || i.Dir) { Err(o, 404, Native.Why(2, p)); return true; } s = Store.For(p).Read(p); n = s.Length; }
            using (s) { bool part = a.H("Range").Length > 0; if (!Serve.Range(a.H("Range"), n, out var x, out var y)) { Head(o, 416, "text/plain", 0, "Content-Range: bytes */" + n + "\r\n"); o.Flush(); return true; } Head(o, part ? 206 : 200, save ? "application/octet-stream" : Serve.Type(p).StartsWith("text/html") || p.EndsWith(".svg", StringComparison.OrdinalIgnoreCase) ? "text/plain" : Serve.Type(p), y - x + 1, "Accept-Ranges: bytes\r\n" + (part ? $"Content-Range: bytes {x}-{y}/{n}\r\n" : "") + (save ? "Content-Disposition: attachment; " + Named(name) + "\r\n" : "")); if (a.How == "HEAD") { o.Flush(); return true; } if (x > 0) s.Position = x; var b = new byte[1 << 18]; for (long left = y - x + 1; left > 0;) { var g = s.Read(b, 0, (int)Math.Min(b.Length, left)); if (g <= 0) return false; o.Write(b, 0, g); left -= g; } o.Flush(); return true; }
        }
        /// A whole folder as one zip, packed while it is being sent
        static void Folder(Ask a, Stream o) { var p = Store.Real(a.Q("p")); var i = Store.For(p).Info(p); if (i == null || !i.Dir) throw new Said(Native.Why(3, p)); Head(o, 200, "application/zip", -1, "Connection: close\r\nContent-Disposition: attachment; " + Named(i.Name + ".zip") + "\r\n"); using (var w = new Out_(o)) using (var z = new ZipArchive(w, ZipArchiveMode.Create, true)) foreach (var x in Store.For(p).List(p)) Job.Into(null, z, Store.Join(p, x.Name), x, x.Name, null); o.Flush(); }
        sealed class Out_ : Stream { readonly Stream s; long n; public Out_(Stream s) { this.s = s; } public override void Write(byte[] b, int o, int c) { s.Write(b, o, c); n += c; } public override bool CanRead => false; public override bool CanSeek => false; public override bool CanWrite => true; public override long Length => throw new NotSupportedException(); public override long Position { get => n; set => throw new NotSupportedException(); } public override void Flush() => s.Flush(); public override int Read(byte[] b, int o, int c) => throw new NotSupportedException(); public override long Seek(long o, SeekOrigin w) => throw new NotSupportedException(); public override void SetLength(long v) => throw new NotSupportedException(); }

        // ---- from the phone, in pieces: a cut connection only costs the last piece
        sealed class Coming { public string Name, Dir, Half, Final; public long Size, At, Time; public Stream S; public DateTime Seen; public Job J; public TaskCompletionSource<string> End = new TaskCompletionSource<string>(); } readonly ConcurrentDictionary<string, Coming> coming = new ConcurrentDictionary<string, Coming>();
        void Up(Ask a, Body body)
        {
            var id = a.Q("id"); long at = long.Parse(a.Q("o")), size = long.Parse(a.Q("s")); if (id.Length < 8 || id.Length > 64 || size < 0) throw new Said("?"); Coming c;
            if (at == 0)
            {
                if (coming.TryRemove(id, out var old)) Close(old, "again"); var dir = a.Q("p").Length > 0 ? Store.Real(a.Q("p")) : Places.Down; if (Arch.Is(dir) || Store.InTrash(dir)) throw new Said("Nothing can be put here."); if (Store.For(dir).Info(dir) == null && dir.Length > 3) throw new Said(Native.Why(3, dir)); if (!dir.StartsWith("@") && Native.Space(dir, out var free, out var tot) && tot > 0 && size > free) throw new Said($"There is not enough room: {Job.Size(size)} are needed, {Job.Size(free)} are free."); if (size >= 0xFFFFFFFFL && !dir.StartsWith("@")) { Native.Volume(Store.Root(dir) + "\\", out _, out var fs, out _); if (fs.StartsWith("FAT")) throw new Said(Native.Why(223)); }
                var name = Store.Clean(a.Q("n")); lock (coming) { if (Store.For(dir).Info(Store.Join(dir, name)) != null || coming.Values.Any(x => Store.Same(x.Final, Store.Join(dir, name)))) { var b_ = name; for (int k = 2; Store.For(dir).Info(Store.Join(dir, b_)) != null || coming.Values.Any(x => Store.Same(x.Final, Store.Join(dir, b_))); k++) b_ = Path.GetFileNameWithoutExtension(name) + " (" + k + ")" + Path.GetExtension(name); name = b_; } c = new Coming { Name = name, Dir = dir, Final = Store.Join(dir, name), Half = Store.Side(Store.Join(dir, name), "part"), Size = size, Seen = DateTime.UtcNow }; long.TryParse(a.Q("t"), out c.Time); coming[id] = c; }
                c.S = Store.For(dir).Create(c.Half, size); c.J = Job.Run("Receiving", w => { w.Total = size; w.Files = 1; w.Name = name; while (!c.End.Task.Wait(200)) { w.Bytes = c.At; w.Tick(); if ((DateTime.UtcNow - c.Seen).TotalSeconds > 90) { coming.TryRemove(id, out _); Close(c, "gone"); throw new Said("The phone went away in the middle of “" + name + "”."); } } w.Bytes = c.At; if (c.End.Task.Result != "") throw new OperationCanceledException(); w.Nf = 1; }, false);
            }
            else if (!coming.TryGetValue(id, out c)) throw new Said("This upload is not known any more. Send the file again."); 
            lock (c) { c.Seen = DateTime.UtcNow; if (c.J != null && c.J.State == "stop") { coming.TryRemove(id, out _); Close(c, "stop"); throw new Said("It was stopped on the Xbox."); } if (at > c.At) throw new Said("A piece is missing. Send the file again."); if (at != c.At) { c.S.Position = at; c.At = at; } var b = new byte[1 << 17]; int g; while (body.Left > 0 && (g = body.Read(b, 0, b.Length)) > 0) { if (c.At + g > size) throw new Said("?"); c.S.Write(b, 0, g); c.At += g; c.Seen = DateTime.UtcNow; } if (c.At == size) { coming.TryRemove(id, out _); var st = Store.For(c.Dir); st.Done(c.S, c.Time, 0); c.S.Dispose(); c.S = null; st.Move(c.Half, c.Final); c.End.TrySetResult(""); Tell?.Invoke(new Dictionary<string, object> { ["ev"] = "arrived", ["name"] = c.Name, ["to"] = c.Dir }); } }
        }
        static void Close(Coming c, string why) { try { c.S?.Dispose(); c.S = null; } catch { } try { Store.For(c.Half).DeleteFile(c.Half); } catch { } c.End.TrySetResult(why); }
    }
}
