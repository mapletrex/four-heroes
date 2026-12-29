using System;
using System.Collections.Concurrent;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.IO.Compression;
using System.Linq;
using System.Net;
using System.Net.Http;
using System.Net.Http.Headers;
using System.Security.Cryptography;
using System.Text.RegularExpressions;
using System.Threading;
using System.Threading.Tasks;
using Windows.Storage;

namespace Vitro
{
    /// Everything that takes a while. Copies are written under a side name first and get their real name at the end, so a file with its real name is always whole.
    sealed class Job
    {
        static int last; static readonly ConcurrentDictionary<int, Job> all = new ConcurrentDictionary<int, Job>(); static readonly SemaphoreSlim two = new SemaphoreSlim(2); public static Action<Job> Changed; public static Action Finished;
        public readonly int Id = Interlocked.Increment(ref last); public string Title, Name = "", State = "run", Error = ""; public long Total, Bytes; public int Files, Nf; double speed; readonly CancellationTokenSource stop = new CancellationTokenSource(); readonly ManualResetEventSlim go = new ManualResetEventSlim(true); readonly Stopwatch clock = Stopwatch.StartNew(); long told, atBytes, atMs;
        public CancellationToken Token => stop.Token; public static int Running => all.Values.Count(j => j.State == "run" || j.State == "pause");
        public static Job Get(int id) => all.TryGetValue(id, out var j) ? j : null; public static IEnumerable<object> List() => all.Values.OrderBy(j => j.Id).Select(j => (object)j.Tell()).ToList();
        public Dictionary<string, object> Tell() => new Dictionary<string, object> { ["id"] = Id, ["title"] = Title, ["total"] = Total, ["done"] = Bytes, ["files"] = Files, ["nf"] = Nf, ["state"] = State, ["speed"] = State == "run" ? speed : 0, ["name"] = Name, ["error"] = Error };
        public void Pause(bool on) { if (State != "run" && State != "pause") return; if (on) { go.Reset(); State = "pause"; } else { State = "run"; atMs = clock.ElapsedMilliseconds; atBytes = Bytes; go.Set(); } Say(true); } public void Stop() { stop.Cancel(); go.Set(); }
        /// called often: waits while paused, throws when stopped, tells the page four times a second
        public void Tick(long n = 0) { Bytes += n; if (!go.IsSet) go.Wait(stop.Token); stop.Token.ThrowIfCancellationRequested(); Say(false); }
        void Say(bool now) { var t = clock.ElapsedMilliseconds; if (!now && t - told < 250) return; told = t; if (t - atMs > 700) { var v = (Bytes - atBytes) * 1000.0 / (t - atMs); speed = speed <= 0 ? v : speed * .6 + v * .4; atMs = t; atBytes = Bytes; } Changed?.Invoke(this); }

        public static Job Run(string title, Action<Job> work, bool wait = true)
        {
            var j = new Job { Title = title }; all[j.Id] = j; foreach (var o in all.Values.Where(x => x.State != "run" && x.State != "pause").OrderByDescending(x => x.Id).Skip(20)) all.TryRemove(o.Id, out _); j.Say(true);
            Task.Factory.StartNew(() =>
            {
                bool got = false; try { if (wait) { two.Wait(j.Token); got = true; } j.atMs = j.clock.ElapsedMilliseconds; work(j); j.Token.ThrowIfCancellationRequested(); if (j.Total > 0) j.Bytes = Math.Max(j.Bytes, 0); j.State = "done"; }
                catch (OperationCanceledException) { j.State = "stop"; }
                catch (Exception e) { j.State = "error"; j.Error = Plain(e); Log.Line("job " + j.Title + ": " + e.GetType().Name + " " + e.Message); }
                finally { if (got) two.Release(); }
                Log.Line($"job {j.Id} {j.Title} {j.State}, {j.Nf} files, {j.Bytes >> 20} MB in {j.clock.ElapsedMilliseconds / 1000.0:F1} s"); j.Name = ""; j.Say(true); Finished?.Invoke();
            }, CancellationToken.None, TaskCreationOptions.LongRunning, TaskScheduler.Default); return j;
        }
        public static string Plain(Exception e) { if (e is AggregateException a) e = a.GetBaseException(); if (e is Said || e is IOException) return e.Message; if (e is UnauthorizedAccessException) return Native.Why(5); if (e is HttpRequestException) return "The internet address does not answer."; return "That did not work (" + e.Message.Trim() + ")."; }

        // ---- half files: remembered so that they are cleared away when the app was ended in the middle
        static readonly object parts = new object(); static string PartsFile => Path.Combine(ApplicationData.Current.LocalFolder.Path, "parts.txt"); static readonly HashSet<string> open = new HashSet<string>();
        static void Remember(string p, bool on) { lock (parts) { if (on) open.Add(p); else open.Remove(p); try { File.WriteAllLines(PartsFile, open); } catch { } } }
        public static void ClearParts() { try { if (!File.Exists(PartsFile)) return; foreach (var p in File.ReadAllLines(PartsFile)) if (Store.Ours(Store.Name(p))) try { if (Store.For(p).Info(p) != null) { Store.For(p).DeleteFile(p); Log.Line("cleared a half file"); } } catch { } File.Delete(PartsFile); } catch (Exception e) { Log.Line("half files: " + e.Message); } }

        /// Writes one file whole or not at all
        public static void Whole(string to, long size, long time, long made, Action<Stream> fill, bool replace)
        {
            var s = Store.For(to); if (!s.Quick && !replace && size >= 0 && size < 8 << 20 && s.Info(to) == null) { bool fine = false; try { using (var o = s.Create(to, size)) { fill(o); if (o.Length > o.Position) o.SetLength(o.Position); s.Done(o, time, made); } fine = true; } finally { if (!fine) try { s.DeleteFile(to); } catch { } } return; } /* the slow way: small files in one go */
            var half = Store.Side(to, "part"); Remember(half, true); bool ok = false;
            try { using (var o = s.Create(half, size)) { fill(o); if (o.Length > o.Position) o.SetLength(o.Position); s.Done(o, time, made); (o as HandleStream)?.Dispose(); } if (replace && s.Info(to) is Item old) { if (old.Dir) throw new Said("There is a folder with this name."); var side = Store.Side(to, "old"); if (s.Info(side) != null) s.DeleteFile(side); s.Move(to, side); try { s.Move(half, to); } catch { s.Move(side, to); throw; } s.DeleteFile(side); } else s.Move(half, to); ok = true; }
            finally { if (!ok) try { if (s.Info(half) != null) s.DeleteFile(half); } catch { } Remember(half, false); }
        }

        /// Reading and writing at the same time, with three buffers in between
        static void Pour(Job j, Stream from, Stream to) { const int N = 2 << 20; using (var free = new BlockingCollection<byte[]>()) using (var full = new BlockingCollection<(byte[] b, int n)>()) { for (int i = 0; i < 3; i++) free.Add(new byte[N]); Exception bad = null; var stop_ = new CancellationTokenSource(); var r = Task.Factory.StartNew(() => { try { while (true) { var b = free.Take(stop_.Token); int n = 0, g; while (n < N && (g = from.Read(b, n, N - n)) > 0) n += g; if (n == 0) break; full.Add((b, n)); if (n < N) break; } } catch (OperationCanceledException) { } catch (Exception e) { bad = e; } finally { full.CompleteAdding(); } }, CancellationToken.None, TaskCreationOptions.LongRunning, TaskScheduler.Default); try { foreach (var x in full.GetConsumingEnumerable()) { to.Write(x.b, 0, x.n); j.Tick(x.n); free.Add(x.b); } } finally { stop_.Cancel(); r.Wait(); } if (bad != null) throw bad is Said || bad is IOException ? bad : new IOException(bad.Message); } }
        static void PourSmall(Job j, Stream from, Stream to) { var b = new byte[1 << 17]; int n; while ((n = from.Read(b, 0, b.Length)) > 0) { to.Write(b, 0, n); j.Tick(n); } }

        static void Count(Job j, string p, Item i) { if (!i.Dir) { j.Total += i.Size; j.Files++; return; } if (i.Link) return; foreach (var x in Store.For(p).List(p)) { Count(j, Store.Join(p, x.Name), x); if ((j.Files & 63) == 0) j.Tick(); } }
        static void Room(string to, long need) { if (to.StartsWith("@")) return; if (Native.Space(to, out var free, out var total) && total > 0 && need > free) throw new Said($"There is not enough room: {Size(need)} are needed, {Size(free)} are free."); }
        public static string Size(long b) { double v = b; var u = new[] { "bytes", "KB", "MB", "GB", "TB" }; int i = 0; while (v >= 1000 && i < 4) { v /= 1024; i++; } return v.ToString(v < 10 && i > 0 ? "0.0" : "0", System.Globalization.CultureInfo.InvariantCulture) + " " + u[i]; }
        static void FatCheck(string to, long size) { if (size < 0xFFFFFFFFL || to.StartsWith("@")) return; Native.Volume(Store.Root(to) + "\\", out _, out var fs, out _); if (fs.StartsWith("FAT")) throw new Said(Native.Why(223)); }

        // ---- copy and move
        public static object Copy(List<string> from, string to, bool move, string same)
        {
            to = Store.Real(to); if (Store.InTrash(to) || Arch.Is(to)) throw new Said("This is not a place to paste into."); var st = Store.For(to); if (st.Info(to) == null && to.Length > 3) throw new Said(Native.Why(3, to)); var src = from.Select(p => Arch.Is(p) ? p : Store.Real(p)).ToList();
            foreach (var p in src) if (!Arch.Is(p) && Store.Within(to, p)) throw new Said("A folder cannot go into itself.");
            string dirOf(string p) => Arch.Is(p) ? "|" : Store.Parent(p); var hit = src.Where(p => !Store.Same(dirOf(p), to) && st.Info(Store.Join(to, Store.Clean(Store.Name(p)))) != null).Select(Store.Name).ToList(); if (hit.Count > 0 && string.IsNullOrEmpty(same)) return new Dictionary<string, object> { ["ask"] = hit };
            if (move) src = src.Where(p => !Store.Same(dirOf(p), to)).ToList(); if (src.Count == 0) return new Dictionary<string, object> { ["none"] = true };
            var j = Run(move ? "Moving" : "Copying", w =>
            {
                var plain = src.Where(p => !Arch.Is(p)).ToList(); foreach (var g in src.Where(Arch.Is).GroupBy(p => Arch.Split(p).file)) Out(w, g.Key, g.Select(p => Arch.Split(p).inside).ToList(), to, same ?? "both", true);
                var rest = new List<(string p, Item i)>(); foreach (var p in plain) { var i = Store.For(p).Info(p) ?? throw new Said(Native.Why(2, p)); if (move && Store.Root(p) == Store.Root(to) && (Store.For(p).Quick || !i.Dir)) { var t = Store.Join(to, i.Name); var have = st.Info(t); w.Name = i.Name; w.Files++; if (have == null || same == "both") { st.Move(p, have == null ? t : Store.Join(to, Store.Other(to, i.Name, i.Dir))); w.Nf++; w.Tick(); if (Store.InTrash(from[src.IndexOf(p)])) Store.Gone(p); continue; } if (!i.Dir && !have.Dir) { if (same == "skip") continue; var side = Store.Side(t, "old"); st.Move(t, side); try { st.Move(p, t); } catch { st.Move(side, t); throw; } st.DeleteFile(side); w.Nf++; continue; } w.Files--; } rest.Add((p, i)); }
                if (rest.Count == 0) return; foreach (var (p, i) in rest) Count(w, p, i); Room(to, w.Total - w.Bytes); foreach (var (p, i) in rest) { var n = i.Name; if (same == "both" || Store.Same(Store.Parent(p), to)) if (st.Info(Store.Join(to, n)) != null) n = Store.Other(to, n, i.Dir); One(w, p, i, Store.Join(to, n), move, same ?? "replace"); }
            }); return new Dictionary<string, object> { ["id"] = j.Id };
        }
        static void One(Job w, string p, Item i, string t, bool move, string same, bool fresh = false)
        {
            var a = Store.For(p); var b = Store.For(t); w.Tick(); if (i.Link && i.Dir) return;
            if (i.Dir) { var have = fresh ? null : b.Info(t); if (have != null && !have.Dir) throw new Said("“" + i.Name + "” is a file there, but a folder here."); if (have == null) b.MkDir(t); foreach (var x in a.List(p).ToList()) One(w, Store.Join(p, x.Name), x, Store.Join(t, x.Name), move, same, have == null); if ((i.Attr & (Native.Hid | Native.Sys)) != 0 && !t.StartsWith("@")) Native.Attr(t, Native.Dir | i.Attr & (Native.Hid | Native.Sys)); if (move) try { a.DeleteDir(p); } catch (IOException) when (a.List(p).Any()) { } return; }
            w.Name = i.Name; var old = fresh ? null : b.Info(t); if (old != null && same == "skip") { w.Bytes += i.Size; w.Nf++; return; } if (move && old == null && a == b && Store.Root(p) == Store.Root(t)) { a.Move(p, t); w.Bytes += i.Size; w.Nf++; w.Tick(); return; } FatCheck(t, i.Size);
            using (var r = a.Read(p)) Whole(t, i.Size, i.Time, i.Made, o => { if (i.Size > 4 << 20) Pour(w, r, o); else PourSmall(w, r, o); if (o.Position != i.Size && i.Size >= 0) throw new IOException("“" + i.Name + "” was not read completely."); }, old != null);
            if ((i.Attr & Native.Hid) != 0 && !t.StartsWith("@")) Native.Attr(t, 32 | Native.Hid); if (move) a.DeleteFile(p); w.Nf++; w.Tick();
        }

        // ---- delete
        public static object Remove(List<string> from, bool forever)
        {
            var src = from.Select(Store.Real).ToList(); foreach (var p in src) { if (Arch.Is(p)) throw new Said("Things inside an archive cannot be changed. Unpack it first."); if (p.TrimEnd('\\').Length <= 2 || Store.Same(p, Places.Own) || Store.Same(p, Places.Down)) throw new Said("This cannot be deleted."); }
            if (!forever && src.Any(p => !Store.TrashWorks(p))) return new Dictionary<string, object> { ["ask"] = "This place has no room for a trash, so “Delete” is for good here. This cannot be undone." };
            var j = Run(forever ? "Deleting" : "Moving to the trash", w => { w.Files = src.Count; foreach (var p in src) { var i = Store.For(p).Info(p) ?? throw new Said(Native.Why(2, p)); w.Name = i.Name; if (forever) { Wipe(w, p, i); if (Store.InTrash(from[src.IndexOf(p)])) Store.Gone(p); } else Store.ToTrash(p); w.Nf++; w.Tick(); } }, false); return new Dictionary<string, object> { ["id"] = j.Id };
        }
        static void Wipe(Job w, string p, Item i) { var s = Store.For(p); if (i.Dir) { if (!i.Link) foreach (var x in s.List(p).ToList()) Wipe(w, Store.Join(p, x.Name), x); s.DeleteDir(p); } else s.DeleteFile(p); w.Tick(); }
        public static object Empty() { var L = Store.TrashAll(); return new Dictionary<string, object> { ["id"] = Run("Deleting", w => { w.Files = L.Count; foreach (var p in L) { var i = Store.For(p).Info(p); if (i != null) { w.Name = i.Name; Wipe(w, p, i); } Store.Gone(p); w.Nf++; w.Tick(); } }, false).Id }; }

        // ---- archives
        public static object Zip(List<string> from, string to)
        {
            var src = from.Select(Store.Real).ToList(); if (Store.For(to).Info(to) != null) to = Store.Join(Store.Parent(to), Store.Other(Store.Parent(to), Store.Name(to), false));
            return new Dictionary<string, object> { ["id"] = Run("Packing", w => { var L = src.Select(p => (p, i: Store.For(p).Info(p) ?? throw new Said(Native.Why(2, p)))).ToList(); foreach (var (p, i) in L) Count(w, p, i); Whole(to, 0, 0, 0, o => { using (var z = new ZipArchive(o, ZipArchiveMode.Create, true)) foreach (var (p, i) in L) Into(w, z, p, i, i.Name, to); o.Seek(0, SeekOrigin.End); }, false); }).Id };
        }
        static readonly HashSet<string> tight = new HashSet<string>(".jpg .jpeg .png .webp .gif .mp4 .m4v .mkv .webm .mov .avi .wmv .mp3 .m4a .aac .ogg .opus .flac .zip .7z .rar .gz .bz2 .xz .rvz .wbfs .cso .chd .gcm .msix .appx".Split(' '));
        public static void Into(Job w, ZipArchive z, string p, Item i, string name, string not) { var s = Store.For(p); if (i.Link && i.Dir) return; if (i.Dir) { var any = false; foreach (var x in s.List(p)) { any = true; Into(w, z, Store.Join(p, x.Name), x, name + "/" + x.Name, not); } if (!any) z.CreateEntry(name + "/"); return; } if (Store.Ours(i.Name) || not != null && Store.Same(p, not)) return; if (w != null) w.Name = i.Name; var e = z.CreateEntry(name, tight.Contains(Path.GetExtension(name).ToLowerInvariant()) ? CompressionLevel.NoCompression : i.Size > 64 << 20 ? CompressionLevel.Fastest : CompressionLevel.Optimal); if (i.Time > 0) try { e.LastWriteTime = DateTimeOffset.FromUnixTimeMilliseconds(i.Time).ToLocalTime(); } catch { } using (var r = s.Read(p)) using (var o = e.Open()) { var b = new byte[1 << 18]; int n; while ((n = r.Read(b, 0, b.Length)) > 0) { o.Write(b, 0, n); w?.Tick(n); } } if (w != null) w.Nf++; }
        public static object Unzip(string p, string to)
        {
            p = Store.Real(p); to = Store.Real(to); return new Dictionary<string, object> { ["id"] = Run("Unpacking", w => { var dir = Store.Parent(to); var st = Store.For(to); if (st.Info(to) != null) to = Store.Join(dir, Store.Other(dir, Store.Name(to), true)); var (size, files) = Arch.Weigh(p + "|"); Room(dir, size); st.MkDir(to); try { Out(w, p, new List<string> { "" }, to, "both", false); } catch { try { if (!st.List(to).Any()) st.DeleteDir(to); } catch { } throw; } }).Id };
        }
        /// The named things out of an archive into a folder. Names from archives are never trusted.
        static void Out(Job w, string file, List<string> want, string to, string same, bool shorten)
        {
            var st = Store.For(to); foreach (var x in want) { var (s, n) = Arch.Weigh(file + "|" + x); w.Total += s; w.Files += n; } Room(to, w.Total - w.Bytes); var made = new HashSet<string>(StringComparer.OrdinalIgnoreCase); var tops = new Dictionary<string, string>();
            void dir(string d) { if (d.Length <= to.TrimEnd('\\').Length || !made.Add(d)) return; dir(Store.Parent(d)); if (st.Info(d) == null) st.MkDir(d); }
            Arch.Take(file, want, (n, d, size, time, open) =>
            {
                w.Tick(); var cut = shorten ? want.Where(x => n == x || n.StartsWith(x + "/", StringComparison.Ordinal)).Select(x => x.LastIndexOf('/') + 1).DefaultIfEmpty(0).First() : 0; var bits = n.Substring(cut).Split('/').Select(Store.Clean).ToList(); if (!tops.TryGetValue(bits[0], out var top)) { top = bits[0]; if (same == "both" && st.Info(Store.Join(to, top)) != null) top = Store.Other(to, top, d || bits.Count > 1); tops[bits[0]] = top; } bits[0] = top;
                var t = to; foreach (var b in bits) t = Store.Join(t, b); if (d) { dir(t); return; } dir(Store.Parent(t)); w.Name = bits.Last(); var old = st.Info(t); if (old != null && same == "skip") { w.Bytes += Math.Max(0, size); w.Nf++; return; } FatCheck(t, size); using (var i = open()) Whole(t, 0, time, 0, o => PourSmall(w, i, o), old != null); w.Nf++;
            });
        }

        // ---- checksums
        public static Dictionary<string, object> Hash(string p, CancellationToken c)
        {
            p = Store.Real(p); uint crc = 0xFFFFFFFF; var T = new uint[4][]; for (int k = 0; k < 4; k++) T[k] = new uint[256]; for (uint n = 0; n < 256; n++) { var k = n; for (int i = 0; i < 8; i++) k = (k & 1) != 0 ? 0xEDB88320 ^ k >> 1 : k >> 1; T[0][n] = k; } for (int k = 1; k < 4; k++) for (int n = 0; n < 256; n++) T[k][n] = T[k - 1][n] >> 8 ^ T[0][T[k - 1][n] & 255];
            uint Crc(byte[] q, int n, uint v) { uint[] t0 = T[0], t1 = T[1], t2 = T[2], t3 = T[3]; int i = 0; for (; i + 4 <= n; i += 4) { v ^= (uint)(q[i] | q[i + 1] << 8 | q[i + 2] << 16 | q[i + 3] << 24); v = t3[v & 255] ^ t2[v >> 8 & 255] ^ t1[v >> 16 & 255] ^ t0[v >> 24]; } for (; i < n; i++) v = t0[(v ^ q[i]) & 255] ^ v >> 8; return v; }
            using (var a = MD5.Create()) using (var b = SHA1.Create()) using (var d = SHA256.Create()) using (var s = Store.For(p).Read(p)) { var q = new byte[2 << 20]; int n; while ((n = s.Read(q, 0, q.Length)) > 0) { c.ThrowIfCancellationRequested(); Parallel.Invoke(() => a.TransformBlock(q, 0, n, null, 0), () => b.TransformBlock(q, 0, n, null, 0), () => d.TransformBlock(q, 0, n, null, 0), () => crc = Crc(q, n, crc)); } a.TransformFinalBlock(q, 0, 0); b.TransformFinalBlock(q, 0, 0); d.TransformFinalBlock(q, 0, 0); string H(byte[] h) => BitConverter.ToString(h).Replace("-", "").ToLowerInvariant(); return new Dictionary<string, object> { ["crc32"] = (~crc).ToString("x8"), ["md5"] = H(a.Hash), ["sha1"] = H(b.Hash), ["sha256"] = H(d.Hash) }; }
        }

        // ---- from the internet
        static readonly Lazy<HttpClient> net = new Lazy<HttpClient>(() => { var c = new HttpClient(new HttpClientHandler { AllowAutoRedirect = true, AutomaticDecompression = DecompressionMethods.None }) { Timeout = TimeSpan.FromSeconds(60) }; c.DefaultRequestHeaders.UserAgent.ParseAdd("Mozilla/5.0 (Windows NT 10.0; Win64; x64) Vitro/1.0"); return c; });
        /// Sharing pages of the big services -> the file itself
        static string Direct(string u) { var m = Regex.Match(u, @"^https?://drive\.google\.com/(?:file/d/|open\?id=|uc\?(?:.*&)?id=)([\w-]{10,})"); if (m.Success) return "https://drive.usercontent." + "google.com/download?id=" + m.Groups[1].Value + "&export=download&confirm=t"; if (Regex.IsMatch(u, @"^https?://(www\.)?dropbox\.com/")) return Regex.IsMatch(u, @"[?&]dl=0") ? Regex.Replace(u, @"([?&])dl=0", "$1dl=1") : u.Contains("dl=1") ? u : u + (u.Contains("?") ? "&" : "?") + "dl=1"; m = Regex.Match(u, @"^https?://github\.com/([^/]+/[^/]+)/blob/(.+)$"); return m.Success ? "https://github.com/" + m.Groups[1].Value + "/raw/" + m.Groups[2].Value : u; }
        public static object Fetch(string url, string to)
        {
            to = Store.Real(to); if (!Uri.TryCreate(Direct(url.Trim()), UriKind.Absolute, out var u) || u.Scheme != "http" && u.Scheme != "https") throw new Said("This is not a web address."); if (Store.For(to).Info(to)?.Dir != true && to.Length > 3) throw new Said(Native.Why(3, to));
            return new Dictionary<string, object> { ["id"] = Run("Downloading", w =>
            {
                w.Files = 1; HttpResponseMessage ask(long at) { var q = new HttpRequestMessage(HttpMethod.Get, u); if (at > 0) q.Headers.Range = new RangeHeaderValue(at, null); var r = net.Value.SendAsync(q, HttpCompletionOption.ResponseHeadersRead, w.Token).GetAwaiter().GetResult(); return r; }
                var a = ask(0); try
                {
                    if (!a.IsSuccessStatusCode) throw new Said("The address answers with “" + (int)a.StatusCode + " " + a.ReasonPhrase + "”."); var h = a.Content.Headers; var name = h.ContentDisposition?.FileNameStar ?? h.ContentDisposition?.FileName; if (string.IsNullOrWhiteSpace(name)) name = Uri.UnescapeDataString((a.RequestMessage?.RequestUri ?? u).Segments.Last().Trim('/')); if (string.IsNullOrWhiteSpace(name)) name = Uri.UnescapeDataString(u.Segments.Last().Trim('/')); name = Store.Clean((name ?? "").Trim('"')); if (name == "file") name = "download"; var type = h.ContentType?.MediaType ?? ""; if (type == "text/html" && !Regex.IsMatch(name, @"\.html?$", RegexOptions.IgnoreCase)) throw new Said("This address leads to a web page, not to a file. Use the link of the download button itself.");
                    long total = h.ContentLength ?? 0; w.Total = total; w.Name = name; if (total > 0) { Room(to, total); FatCheck(to, total); } name = Store.For(to).Info(Store.Join(to, name)) == null ? name : Store.Other(to, name, false); var path = Store.Join(to, name); bool ranges = a.Headers.AcceptRanges.Contains("bytes");
                    Whole(path, total, 0, 0, o =>
                    {
                        int bad = 0; var r = a; while (true)
                        {
                            try { using (var i = r.Content.ReadAsStreamAsync().GetAwaiter().GetResult()) { var b = new byte[1 << 18]; int n; while ((n = i.ReadAsync(b, 0, b.Length, w.Token).GetAwaiter().GetResult()) > 0) { o.Write(b, 0, n); w.Tick(n); bad = 0; } } if (total <= 0 || o.Position >= total) return; throw new IOException("cut off"); }
                            catch (OperationCanceledException) when (w.Token.IsCancellationRequested) { throw; }
                            catch (Exception e) when (!(e is Said) && !e.Message.StartsWith("There is not") && ranges && ++bad <= 8) { Log.Line("download goes on at " + o.Position + ": " + e.Message); }
                            catch (Exception e) when (!(e is Said) && e.Message == "cut off") { throw new Said("The download was cut off."); }
                            while (true) { w.Token.WaitHandle.WaitOne(1000 * Math.Min(20, 1 << Math.Min(bad, 5))); w.Tick(); try { r = ask(o.Position); if ((int)r.StatusCode == 206) break; } catch (Exception) when (!w.Token.IsCancellationRequested) { } if (++bad > 8) throw new Said("The download was cut off."); }
                        }
                    }, false); w.Nf = 1;
                }
                finally { a.Dispose(); }
            }).Id };
        }
    }
}
