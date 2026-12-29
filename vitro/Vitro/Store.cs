using System;
using System.Collections.Concurrent;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Runtime.InteropServices.WindowsRuntime;
using System.Text;
using System.Threading.Tasks;
using Windows.Storage;
using Windows.Storage.AccessCache;

namespace Vitro
{
    /// Where files are: a real drive, or a folder that somebody chose in the Xbox's own window. All of it is called from worker threads only.
    abstract class Store
    {
        public abstract IEnumerable<Item> List(string dir);
        public abstract Item Info(string p);
        public abstract Stream Read(string p);
        public abstract Stream Create(string p, long size);
        public abstract void Done(Stream s, long time, long made);
        public abstract void MkDir(string p);
        public abstract void DeleteFile(string p);
        public abstract void DeleteDir(string p);
        public abstract void Move(string a, string b);

        static readonly Disk disk = new Disk(); public static readonly Dictionary<string, Pick> Picks = new Dictionary<string, Pick>();
        public static Store For(string p) { if (p.StartsWith("@")) { lock (Picks) { var i = p.IndexOf('\\'); if (Picks.TryGetValue(i < 0 ? p : p.Substring(0, i), out var s)) return s; } throw new Said("This folder is not on the list any more."); } return p.Length > 1 && p[1] == ':' && Slow.TryGetValue(p.Substring(0, 2).ToUpperInvariant(), out var w) ? w : (Store)disk; }
        /// Drives that only open the way the Xbox itself goes (exFAT, FAT32, or NTFS without rights for apps): "E:"
        public static readonly ConcurrentDictionary<string, Pick> Slow = new ConcurrentDictionary<string, Pick>(); public bool Quick => this is Disk;
        /// The name of a file while it is being written. The slow way only takes known endings, so there the ending stays.
        public static string Side(string p, string tag) => For(p).Quick ? p + ".vitro-" + tag : Join(Parent(p), "~vitro-" + tag + " " + Name(p));
        public static bool Ours(string n) => n == TrashDir || n.EndsWith(".vitro-part") || n.EndsWith(".vitro-old") || n.StartsWith("~vitro-");

        public static string Join(string d, string n) => d.EndsWith("\\") ? d + n : d + "\\" + n;
        public static string Parent(string p) { p = p.TrimEnd('\\'); var i = p.LastIndexOf('\\'); return i < 0 ? "" : i == 2 && p[1] == ':' ? p.Substring(0, 3) : p.Substring(0, i); }
        public static string Name(string p) { p = p.TrimEnd('\\', '/'); return p.Substring(p.LastIndexOfAny(new[] { '\\', '/', '|' }) + 1); }
        public static bool Same(string a, string b) => string.Equals(a.TrimEnd('\\'), b.TrimEnd('\\'), StringComparison.OrdinalIgnoreCase);
        public static bool Within(string p, string dir) => (p.TrimEnd('\\') + "\\").StartsWith(dir.TrimEnd('\\') + "\\", StringComparison.OrdinalIgnoreCase);
        /// The part of a path that is one drive: moving inside it costs nothing
        public static string Root(string p) => p.StartsWith("@") ? p.Split('\\')[0] : p.Length >= 2 && p[1] == ':' ? p.Substring(0, 2).ToUpperInvariant() : p;
        public static string BadName(string n) { if (string.IsNullOrWhiteSpace(n)) return "The name is empty."; if (n.IndexOfAny(new[] { '\\', '/', ':', '*', '?', '"', '<', '>', '|' }) >= 0 || n.Any(c => c < 32) || n == "." || n == "..") return "This name is not allowed."; if (n.EndsWith(".") || n.EndsWith(" ")) return "A name cannot end with a dot or a space."; return n.Length > 250 ? "This name is too long." : null; }
        /// Makes a name from elsewhere (archive, phone, internet) harmless
        public static string Clean(string n) { var b = new StringBuilder(); foreach (var c in n ?? "") b.Append(c < 32 || "\\/:*?\"<>|".IndexOf(c) >= 0 ? '_' : c); var s = b.ToString().TrimEnd('.', ' ').TrimStart(' '); if (s.Length > 200) { var e = Path.GetExtension(s); if (e.Length > 20) e = ""; s = s.Substring(0, 200 - e.Length) + e; } var up = s.Split('.')[0].ToUpperInvariant(); if (new[] { "CON", "PRN", "AUX", "NUL" }.Contains(up) || up.Length == 4 && (up.StartsWith("COM") || up.StartsWith("LPT")) && char.IsDigit(up[3])) s = "_" + s; return s.Length == 0 ? "file" : s; }
        /// "film.mkv" -> "film (2).mkv", as often as needed
        public static string Other(string dir, string n, bool isDir) { var s = For(dir); var e = isDir ? "" : Path.GetExtension(n); var b = e.Length == 0 || e.Length == n.Length ? n : n.Substring(0, n.Length - e.Length); if (b == n) e = ""; var m = n; for (int i = 2; s.Info(Join(dir, m)) != null; i++) m = b + " (" + i + ")" + e; return m; }

        // ---- the trash: a hidden folder on each drive, so that deleting costs no time and no room. The page sees them all as one place.
        public const string TrashPath = "@trash", TrashDir = ".vitro-trash"; static readonly Dictionary<string, (string real, string was)> bin = new Dictionary<string, (string, string)>(StringComparer.OrdinalIgnoreCase);
        static string OwnRoot => Places.Own.TrimEnd('\\'); static string TrashHome(string p) => Within(p, OwnRoot) ? Path.Combine(ApplicationData.Current.LocalFolder.Path, TrashDir) : Root(p) + "\\" + TrashDir;
        static IEnumerable<string> Bins() { yield return Path.Combine(ApplicationData.Current.LocalFolder.Path, TrashDir); foreach (var d in Places.Ready()) yield return d + TrashDir; }
        public static List<Item> TrashList() { lock (bin) { bin.Clear(); var o = new List<Item>(); foreach (var b in Bins()) { IEnumerable<Item> ids; try { if (disk.Info(b) == null) continue; ids = disk.List(b); } catch { continue; } foreach (var id in ids.Where(x => x.Dir)) try { var dir = Join(b, id.Name); string was = ""; try { using (var r = new StreamReader(disk.Read(Join(dir, ".was")))) was = r.ReadToEnd(); } catch { } foreach (var it in disk.List(dir).Where(x => x.Name != ".was")) { var n = it.Name; for (int i = 2; bin.ContainsKey(n); i++) n = Path.GetFileNameWithoutExtension(it.Name) + " (" + i + ")" + Path.GetExtension(it.Name); bin[n] = (Join(dir, it.Name), was); o.Add(new Item { Name = n, Dir = it.Dir, Size = it.Size, Time = it.Time, Made = it.Made, Attr = it.Attr }); } } catch { } } return o; } }
        public static Dictionary<string, object> TrashInfo() { var L = TrashList(); long s = 0; int left = 4000; lock (bin) { foreach (var i in L) if (!i.Dir) s += i.Size; else try { s += Weigh(bin[i.Name].real, ref left); } catch { } return new Dictionary<string, object> { ["path"] = TrashPath, ["n"] = L.Count, ["size"] = s, ["was"] = L.ToDictionary(i => i.Name, i => (object)bin[i.Name].was) }; } }
        static long Weigh(string d, ref int left) { long s = 0; foreach (var i in disk.List(d)) { if (--left < 0) return s; if (i.Dir && !i.Link) s += Weigh(Join(d, i.Name), ref left); else if (!i.Dir) s += i.Size; } return s; }
        /// "@trash\name\inside" -> where that really is
        public static string Real(string p) { if (!p.StartsWith(TrashPath + "\\") ) return p; var q = p.Substring(TrashPath.Length + 1); var i = q.IndexOf('\\'); var n = i < 0 ? q : q.Substring(0, i); lock (bin) { if (!bin.ContainsKey(n)) TrashList(); if (bin.TryGetValue(n, out var r)) return i < 0 ? r.real : r.real + q.Substring(i); } throw new Said("This is not in the trash any more."); }
        public static bool InTrash(string p) => p.StartsWith(TrashPath);
        /// Puts one thing into the trash of its drive. Nothing is copied.
        public static void ToTrash(string p) { var home = TrashHome(p); if (Same(p, home) || Within(p, home) || Within(home, p)) throw new Said("This cannot go into the trash."); if (disk.Info(home) == null) { disk.MkDir(home); Native.Attr(home, Native.Dir | Native.Hid); } string dir; int k = 0; do dir = Join(home, DateTime.UtcNow.Ticks.ToString("x") + (k++ == 0 ? "" : "-" + k)); while (disk.Info(dir) != null); disk.MkDir(dir); try { using (var s = disk.Create(Join(dir, ".was"), 0)) { var b = Encoding.UTF8.GetBytes(p); s.Write(b, 0, b.Length); } disk.Move(p, Join(dir, Name(p))); } catch { try { disk.DeleteFile(Join(dir, ".was")); } catch { } try { disk.DeleteDir(dir); } catch { } throw; } }
        public static bool TrashWorks(string p) { if (!For(p).Quick) return false; var home = TrashHome(p); try { if (disk.Info(home) == null) { disk.MkDir(home); Native.Attr(home, Native.Dir | Native.Hid); } return true; } catch { return false; } }
        static void Forget(string real) { var dir = Parent(real); try { disk.DeleteFile(Join(dir, ".was")); } catch { } try { disk.DeleteDir(dir); } catch { } }
        public static void Restore(string p) { var n = p.Substring(TrashPath.Length + 1).Split('\\')[0]; (string real, string was) r; lock (bin) if (!bin.TryGetValue(n, out r)) { TrashList(); if (!bin.TryGetValue(n, out r)) throw new Said("This is not in the trash any more."); } if (r.was.Length == 0) throw new Said("Vitro does not know where this came from. Use Move instead."); var to = Parent(r.was); var need = new Stack<string>(); for (var d = to; d.Length > 3 && disk.Info(d) == null; d = Parent(d)) need.Push(d); while (need.Count > 0) disk.MkDir(need.Pop()); var name = Name(r.was); if (disk.Info(r.was) != null) name = Other(to, name, disk.Info(r.real)?.Dir == true); disk.Move(r.real, Join(to, name)); Forget(r.real); lock (bin) bin.Remove(n); }
        public static void Gone(string real) => Forget(real);
        public static List<string> TrashAll() { var L = TrashList(); lock (bin) return L.Select(i => bin[i.Name].real).ToList(); }
    }

    sealed class Disk : Store
    {
        public override IEnumerable<Item> List(string d) => Native.List(d);
        public override Item Info(string p) => Native.Info(p);
        public override Stream Read(string p) => Native.Read(p);
        public override Stream Create(string p, long size) => Native.Create(p, size);
        public override void Done(Stream s, long time, long made) { (s as HandleStream)?.Times(time, made); }
        public override void MkDir(string p) => Native.MkDir(p);
        public override void DeleteFile(string p) => Native.DeleteFile(p);
        public override void DeleteDir(string p) => Native.DeleteDir(p);
        public override void Move(string a, string b) => Native.Move(a, b);
    }

    /// A folder from the Xbox's own window ("Add a folder"): only the slower way through the system works there
    sealed class Pick : Store
    {
        public readonly string Key, Token, Title; readonly StorageFolder root; public Pick(string key, string token, StorageFolder f) { Key = key; Token = token; root = f; Title = string.IsNullOrEmpty(f.DisplayName) ? f.Name : f.DisplayName; }
        static readonly System.Threading.SemaphoreSlim door = new System.Threading.SemaphoreSlim(2); static void Wait(Task t) { try { if (!t.Wait(60000)) throw new Said("The Xbox does not answer for this drive. Unplug it and plug it in again."); } catch (AggregateException e) { System.Runtime.ExceptionServices.ExceptionDispatchInfo.Capture(e.GetBaseException()).Throw(); } }
        static T W<T>(Windows.Foundation.IAsyncOperation<T> o) { door.Wait(); try { var t = o.AsTask(); Wait(t); return t.Result; } catch (FileNotFoundException) { throw new Said(Native.Why(2)); } catch (UnauthorizedAccessException) { throw new Said(Native.Why(5)); } finally { door.Release(); } }
        static void W(Windows.Foundation.IAsyncAction o) { door.Wait(); try { Wait(o.AsTask()); } catch (FileNotFoundException) { throw new Said(Native.Why(2)); } catch (UnauthorizedAccessException) { throw new Said(Native.Why(5)); } finally { door.Release(); } }
        string Rel(string p) => p.Length <= Key.Length ? "" : p.Substring(Key.Length).Trim('\\');
        IStorageItem At(string p) { var r = Rel(p); return r.Length == 0 ? root : W(root.TryGetItemAsync(r)); }
        // asking the Xbox for a folder takes time: the last ones are remembered
        readonly Dictionary<string, StorageFolder> near = new Dictionary<string, StorageFolder>(StringComparer.OrdinalIgnoreCase); void Forget_() { lock (near) near.Clear(); }
        StorageFolder Folder(string p) { var k = Rel(p); lock (near) if (near.TryGetValue(k, out var f)) return f; var g = At(p) as StorageFolder ?? throw new Said(Native.Why(3, p)); lock (near) { if (near.Count > 40) near.Clear(); near[k] = g; } return g; }
        StorageFile File_(string p) => At(p) as StorageFile ?? throw new Said(Native.Why(2, p));
        static Item Make(IStorageItem i) { var b = W(i.GetBasicPropertiesAsync()); bool d = i.IsOfType(StorageItemTypes.Folder); return new Item { Name = i.Name, Dir = d, Size = d ? -1 : (long)b.Size, Time = b.DateModified.ToUnixTimeMilliseconds(), Made = i.DateCreated.ToUnixTimeMilliseconds(), Hidden = i.Name.StartsWith("."), Locked = (i.Attributes & Windows.Storage.FileAttributes.ReadOnly) != 0 && !d, Attr = (uint)i.Attributes }; }
        public override IEnumerable<Item> List(string d)
        {
            StorageFolder f; f = Folder(d); try { var q = new Windows.Storage.Search.QueryOptions { FolderDepth = Windows.Storage.Search.FolderDepth.Shallow, IndexerOption = Windows.Storage.Search.IndexerOption.DoNotUseIndexer }; q.SetPropertyPrefetch(Windows.Storage.FileProperties.PropertyPrefetchOptions.BasicProperties, null); return W(f.CreateItemQueryWithOptions(q).GetItemsAsync()).Select(Make).ToList(); }
            catch (Exception e) when (!(e is Said)) { return W(f.GetItemsAsync()).Select(Make).ToList(); }
        }
        public void Room(out long free, out long total) { free = total = 0; try { var r = W(root.Properties.RetrievePropertiesAsync(new[] { "System.FreeSpace", "System.Capacity" })); free = Convert.ToInt64(r["System.FreeSpace"] ?? 0UL); total = Convert.ToInt64(r["System.Capacity"] ?? 0UL); } catch { } }
        /// The drive with this letter, the way the Xbox itself sees it
        public static Pick Drive(string r) { foreach (var f in W(KnownFolders.RemovableDevices.GetFoldersAsync())) if (f.Path.StartsWith(r.Substring(0, 2), StringComparison.OrdinalIgnoreCase)) return new Pick(r.Substring(0, 2), "", f); return null; }
        public override Item Info(string p) { try { var i = At(p); return i == null ? null : Make(i); } catch (Said) { return null; } }
        public override Stream Read(string p) => W(File_(p).OpenReadAsync()).AsStreamForRead(1 << 20);
        public override Stream Create(string p, long size) => W(W(Folder(Parent(p)).CreateFileAsync(Name(p), CreationCollisionOption.ReplaceExisting)).OpenAsync(FileAccessMode.ReadWrite)).AsStreamForWrite(1 << 20);
        public override void Done(Stream s, long time, long made) { s.Flush(); }
        public override void MkDir(string p) { if (Info(p) != null) throw new Said(Native.Why(183)); W(Folder(Parent(p)).CreateFolderAsync(Name(p), CreationCollisionOption.FailIfExists)); }
        public override void DeleteFile(string p) => W(File_(p).DeleteAsync(StorageDeleteOption.PermanentDelete));
        public override void DeleteDir(string p) { var f = At(p) as StorageFolder ?? throw new Said(Native.Why(3, p)); Forget_(); W(f.DeleteAsync(StorageDeleteOption.PermanentDelete)); }
        public override void Move(string a, string b) { var i = At(a) ?? throw new Said(Native.Why(2, a)); if (i is StorageFolder) Forget_(); if (!Same(Parent(a), Parent(b))) { if (i is StorageFile f) W(f.MoveAsync(Folder(Parent(b)), Name(b), NameCollisionOption.FailIfExists)); else throw new NotSupportedException(); return; } W(i.RenameAsync(Name(b), NameCollisionOption.FailIfExists)); }
    }

    /// The left side: what there is
    static class Places
    {
        public static bool Xbox; public static string Own { get { var p = Path.Combine(ApplicationData.Current.LocalFolder.Path, "Files"); return p + "\\"; } } public static string Down => Path.Combine(ApplicationData.Current.LocalFolder.Path, "Files", "Downloads");
        public static void Open()
        {
            foreach (var d in new[] { Own.TrimEnd('\\'), Down }) try { if (Native.Info(d) == null) Directory.CreateDirectory(d); } catch (Exception e) { Log.Line("own folder: " + e.Message); }
            try { var s = ApplicationData.Current.LocalSettings.Values; foreach (var e in StorageApplicationPermissions.FutureAccessList.Entries.ToList()) if (e.Metadata.StartsWith("@")) try { var f = StorageApplicationPermissions.FutureAccessList.GetFolderAsync(e.Token).AsTask().GetAwaiter().GetResult(); lock (Store.Picks) Store.Picks[e.Metadata] = new Pick(e.Metadata, e.Token, f); } catch (Exception x) { Log.Line("chosen folder " + e.Metadata + ": " + x.Message); } } catch (Exception e) { Log.Line("chosen folders: " + e.Message); }
        }
        public static Pick Add(StorageFolder f) { lock (Store.Picks) { foreach (var p in Store.Picks.Values) try { if (StorageApplicationPermissions.FutureAccessList.CheckAccess(f) && p.Title == f.DisplayName && StorageApplicationPermissions.FutureAccessList.GetFolderAsync(p.Token).AsTask().GetAwaiter().GetResult().IsEqual(f)) return p; } catch { } int i = 1; while (Store.Picks.ContainsKey("@" + i)) i++; var key = "@" + i; var t = StorageApplicationPermissions.FutureAccessList.Add(f, key); return Store.Picks[key] = new Pick(key, t, f); } }
        public static void Remove(string path) { var k = path.TrimEnd('\\'); lock (Store.Picks) if (Store.Picks.TryGetValue(k, out var p)) { try { StorageApplicationPermissions.FutureAccessList.Remove(p.Token); } catch { } Store.Picks.Remove(k); } }
        // The Xbox keeps its own parts behind these letters. They are locked for apps, and every knock costs the console a lot: 1.0 knocked again and again, and that could freeze the whole console.
        // So: never knock there, except once when somebody asks "What Vitro can reach here".
        static bool Sys(char c) => Xbox && "ABCGJLMNOQSTUVXY".IndexOf(c) >= 0;
        public static IEnumerable<string> Letters(bool all = false) { var bits = Native.Drives(); for (int i = 0; i < 26; i++) if ((bits >> i & 1) != 0 && (all || !Sys((char)('A' + i)))) yield return (char)('A' + i) + ":\\"; }
        struct Seen { public bool Ok, Ro; public string Why; public int Code; } static readonly Dictionary<string, Seen> known = new Dictionary<string, Seen>(); static readonly object one = new object(); public static int Knocks;
        public static void Again() { lock (one) { known.Clear(); Store.Slow.Clear(); } }
        /// open drives, without asking anybody
        public static List<string> Ready() { lock (one) return known.Where(k => k.Value.Ok && !Sys(k.Key[0]) && !Store.Slow.ContainsKey(k.Key.Substring(0, 2))).Select(k => k.Key).ToList(); }
        /// Each drive is asked once and the answer is kept until the drive goes away. Always one after the other.
        static Seen Probe(string r)
        {
            lock (one)
            {
                if (known.TryGetValue(r, out var s)) return s; Knocks++; try { Native.List(r).Count(); s = new Seen { Ok = true, Why = "", Ro = !Sys(r[0]) && !Native.CanAdd(r) }; }
                catch (Exception e) { s = new Seen { Why = e.Message, Ro = true, Code = (e as Native.OpenError)?.Code ?? 0 }; if (s.Code == 5 && !Sys(r[0])) try { var w = Pick.Drive(r); if (w != null) { w.List(r).Count(); Store.Slow[r.Substring(0, 2)] = w; s.Ok = true; s.Ro = false; } } catch (Exception x) { Log.Line(r + " not even the slow way: " + x.Message); } }
                Log.Line("asked " + r + (s.Ok ? Store.Slow.ContainsKey(r.Substring(0, 2)) ? " opens the slow way" : " open" : " closed: " + s.Why)); return known[r] = s;
            }
        }
        /// A drive that was only just plugged in may need a moment. True = one of them opens now
        public static bool Retry() { bool got = false; lock (one) foreach (var k in known.Where(k => !k.Value.Ok && k.Value.Code != 5 && !Sys(k.Key[0])).Select(k => k.Key).ToList()) { known.Remove(k); if (Probe(k).Ok) got = true; } return got; }
        public static List<object> All(bool sysToo = false)
        {
            var L = new List<object>(); var seen = Native.Drives(); lock (one) foreach (var k in known.Keys.ToList()) if ((seen >> (k[0] - 'A') & 1) == 0) { known.Remove(k); Store.Slow.TryRemove(k.Substring(0, 2), out var _); }
            foreach (var r in Letters(sysToo))
            {
                var p = Probe(r); var c = r[0]; bool sys = Sys(c); if (!p.Ok && (sys && !sysToo || Native.Kind(r) == 5)) continue;
                var slow = Store.Slow.TryGetValue(r.Substring(0, 2), out var sw); string name = "", fs = ""; if (p.Ok) Native.Volume(r, out name, out fs, out var _); long free = 0, total = 0; if (!p.Ok || sys) { } else if (slow) { sw.Room(out free, out total); if (name.Length == 0) name = sw.Title; } else Native.Space(r, out free, out total);
                var kind = !Xbox ? "disk" : c == 'D' ? "dev" : sys ? "sys" : "usb"; if (name.Length == 0 || kind == "dev") name = kind == "dev" ? "Dev storage" : kind == "usb" ? "USB drive" : "Drive " + c; else if (kind == "sys") name = c + ", " + name;
                L.Add(new Dictionary<string, object> { ["path"] = r, ["name"] = name, ["kind"] = kind, ["fs"] = fs, ["total"] = total, ["free"] = free, ["ok"] = p.Ok, ["ro"] = p.Ro, ["why"] = p.Why, ["slow"] = slow });
            }
            L = L.OrderBy(x => Array.IndexOf(new[] { "usb", "disk", "dev", "sys" }, ((Dictionary<string, object>)x)["kind"])).ToList(); int at = L.Count(x => (string)((Dictionary<string, object>)x)["kind"] != "sys");
            lock (Store.Picks) foreach (var p in Store.Picks.Values) L.Insert(at++, new Dictionary<string, object> { ["path"] = p.Key + "\\", ["name"] = p.Title, ["kind"] = "pick", ["fs"] = "", ["total"] = 0L, ["free"] = 0L, ["ok"] = true, ["ro"] = false });
            Native.Space(Own, out var f2, out var t2); L.Insert(at, new Dictionary<string, object> { ["path"] = Own, ["name"] = "Vitro’s own storage", ["kind"] = "app", ["fs"] = "", ["total"] = t2, ["free"] = f2, ["ok"] = true, ["ro"] = false });
            return L;
        }
    }
}
