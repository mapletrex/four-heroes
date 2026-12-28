using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Runtime.InteropServices.WindowsRuntime;
using System.Threading.Tasks;
using Windows.Data.Json;
using Windows.Storage;
using Windows.Storage.AccessCache;
using Windows.Storage.Pickers;
using Windows.Storage.Search;
using Windows.Storage.Streams;

namespace PortalPlayer
{
    /// The player's own files: the game (USB drive or the app's own folder) and saves.
    sealed class Files
    {
        static readonly string[] Games = { ".rvz", ".iso", ".wbfs" };
        static readonly string[] Saves = { ".ppsave", ".zip" };
        readonly Dictionary<string, StorageFile> known = new Dictionary<string, StorageFile>();
        readonly Dictionary<string, IRandomAccessStreamWithContentType> open = new Dictionary<string, IRandomAccessStreamWithContentType>();
        int next;

        static StorageFolder Local => ApplicationData.Current.LocalFolder;

        async Task<JsonObject> About(StorageFile f, string where)
        {
            var id = known.FirstOrDefault(k => k.Value.Path == f.Path && f.Path.Length > 0).Key;
            if (id == null) known[id = "f" + ++next] = f;
            var p = await f.GetBasicPropertiesAsync();
            var o = new JsonObject();
            o["id"] = JsonValue.CreateStringValue(id); o["name"] = JsonValue.CreateStringValue(f.Name); o["size"] = JsonValue.CreateNumberValue(p.Size);
            o["where"] = JsonValue.CreateStringValue(where); o["time"] = JsonValue.CreateNumberValue(p.DateModified.ToUnixTimeMilliseconds());
            return o;
        }

        static async Task<List<StorageFolder>> Drives()
        {
            try { return (await KnownFolders.RemovableDevices.GetFoldersAsync()).ToList(); }
            catch (Exception e) { Log.Line("USB: " + e.Message); return new List<StorageFolder>(); }
        }

        /// Looks on every USB drive (three folders deep) and in the app's own folder
        public async Task<JsonArray> Find(bool saves)
        {
            var list = new JsonArray(); var want = saves ? Saves : Games; int looked = 0;
            async Task In(StorageFolder d, string where, int deep)
            {
                if (++looked > 400) return;
                try
                {
                    foreach (var f in await d.GetFilesAsync()) if (want.Contains(f.FileType.ToLowerInvariant())) list.Add(await About(f, where));
                    if (deep > 0) foreach (var s in await d.GetFoldersAsync()) await In(s, where, deep - 1);
                }
                catch (Exception e) { Log.Line("looking in " + d.Name + ": " + e.Message); }
            }
            foreach (var d in await Drives()) await In(d, "USB " + d.DisplayName, 3);
            foreach (var n in new[] { "games", "saves" }) { var d = await Local.TryGetItemAsync(n) as StorageFolder; if (d != null) await In(d, "Xbox", 1); }
            foreach (var f in await Local.GetFilesAsync()) if (want.Contains(f.FileType.ToLowerInvariant())) list.Add(await About(f, "Xbox"));
            return list;
        }

        public async Task<JsonObject> Pick(bool saves)
        {
            var p = new FileOpenPicker { ViewMode = PickerViewMode.List, SuggestedStartLocation = PickerLocationId.ComputerFolder };
            foreach (var x in saves ? Saves : Games) p.FileTypeFilter.Add(x);
            var f = await p.PickSingleFileAsync();
            return f == null ? null : await About(f, "picked");
        }

        /// Remembers the game file, so that the next start finds it alone
        public async Task Remember(string id) { try { StorageApplicationPermissions.FutureAccessList.AddOrReplace("game", known[id]); } catch (Exception e) { Log.Line("remember: " + e.Message); } await Task.CompletedTask; }

        public async Task<JsonObject> Last()
        {
            try { if (StorageApplicationPermissions.FutureAccessList.ContainsItem("game")) return await About(await StorageApplicationPermissions.FutureAccessList.GetFileAsync("game"), "last"); }
            catch (Exception e) { Log.Line("last file: " + e.Message); }
            return null;
        }

        public async Task<IBuffer> Read(string id, ulong o, uint n)
        {
            IRandomAccessStreamWithContentType s;
            lock (open) open.TryGetValue(id, out s);
            if (s == null)
            {
                s = await known[id].OpenReadAsync();
                lock (open) { if (open.TryGetValue(id, out var other)) { s.Dispose(); s = other; } else open[id] = s; }
            }
            try
            {
                var b = new Windows.Storage.Streams.Buffer(n);
                using (var i = s.GetInputStreamAt(o)) return await i.ReadAsync(b, n, InputStreamOptions.None);
            }
            catch { lock (open) { open.Remove(id); } try { s.Dispose(); } catch { } throw; }
        }

        /// Puts the game on the Xbox itself: no USB drive needed any more, and faster than most of them
        public async Task<JsonObject> Copy(string id, Action<double> tell)
        {
            var from = known[id]; var size = (await from.GetBasicPropertiesAsync()).Size;
            var dir = await Local.CreateFolderAsync("games", CreationCollisionOption.OpenIfExists);
            var part = await dir.CreateFileAsync(from.Name + ".part", CreationCollisionOption.ReplaceExisting);
            try
            {
                using (var i = await from.OpenSequentialReadAsync())
                using (var o = await part.OpenAsync(FileAccessMode.ReadWrite))
                {
                    var b = new Windows.Storage.Streams.Buffer(4 << 20); ulong at = 0; var last = DateTime.UtcNow;
                    for (; ; )
                    {
                        var r = await i.ReadAsync(b, b.Capacity, InputStreamOptions.None);
                        if (r.Length == 0) break;
                        await o.WriteAsync(r); at += r.Length;
                        if ((DateTime.UtcNow - last).TotalMilliseconds > 300) { last = DateTime.UtcNow; tell((double)at / Math.Max(1, size)); }
                    }
                    await o.FlushAsync();
                    if (at != size) throw new IOException("The copy is not complete");
                }
                await part.RenameAsync(from.Name, NameCollisionOption.ReplaceExisting);
                return await About(part, "Xbox");
            }
            catch { try { await part.DeleteAsync(); } catch { } throw; }
        }

        // a file that the page wants to give out (a save, a log): on the USB drive when there is one, else in the app's own folder
        readonly Dictionary<string, (StorageFile file, IRandomAccessStream stream, string where)> writing = new Dictionary<string, (StorageFile, IRandomAccessStream, string)>();
        public async Task<string> Write(string name, IBuffer piece, bool first, bool done, string folder)
        {
            foreach (var c in Path.GetInvalidFileNameChars()) name = name.Replace(c, '_');
            if (first)
            {
                StorageFile f = null; var where = "";
                foreach (var d in await Drives())
                    try { f = await (await d.CreateFolderAsync("PortalPlayer", CreationCollisionOption.OpenIfExists)).CreateFileAsync(name, CreationCollisionOption.GenerateUniqueName); where = "USB " + d.DisplayName + " \u2192 PortalPlayer"; break; }
                    catch (Exception e) { Log.Line("write to USB: " + e.Message); }
                if (f == null) { f = await (await Local.CreateFolderAsync(folder, CreationCollisionOption.OpenIfExists)).CreateFileAsync(name, CreationCollisionOption.GenerateUniqueName); where = "the Xbox (Device Portal \u2192 File explorer \u2192 LocalState \u2192 " + folder + ")"; }
                writing[name] = (f, await f.OpenAsync(FileAccessMode.ReadWrite), where);
            }
            var w = writing[name];
            if (piece != null && piece.Length > 0) await w.stream.WriteAsync(piece);
            if (!done) return null;
            await w.stream.FlushAsync(); w.stream.Dispose(); writing.Remove(name);
            return w.where + " \u2192 " + w.file.Name;
        }
    }
}
