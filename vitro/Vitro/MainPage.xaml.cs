using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Runtime.InteropServices.WindowsRuntime;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.UI.Xaml.Controls;
using Microsoft.Web.WebView2.Core;
using Windows.ApplicationModel;
using Windows.ApplicationModel.Core;
using Windows.ApplicationModel.ExtendedExecution;
using Windows.Data.Json;
using Windows.Media.Core;
using Windows.Security.ExchangeActiveSyncProvisioning;
using Windows.Storage;
using Windows.Storage.Streams;
using Windows.System;
using Windows.System.Display;
using Windows.System.Profile;
using Windows.UI.Core;
using Windows.UI.Xaml;
using Windows.UI.Xaml.Controls;
using Windows.UI.Xaml.Input;

namespace Vitro
{
    /// The frame around the glass: the page draws and thinks, this does what only a program may do
    public sealed partial class MainPage : Page
    {
        const string BrowserArgs = "--autoplay-policy=no-user-gesture-required --ignore-gpu-blocklist"; const int Chunk = 8 << 20;
        readonly DisplayRequest awake = new DisplayRequest(); bool isAwake; WebView2 web; CoreWebView2 core; CoreWebView2SharedBuffer shared; Site site; Pads pads; Wifi wifi; int crashes; bool pageUp; Timer watch; ExtendedExecutionSession longer; string ver; CancellationTokenSource hash;

        public MainPage()
        {
            InitializeComponent(); Loaded += async (s, e) => await Start();
            SystemNavigationManager.GetForCurrentView().BackRequested += (s, e) => { e.Handled = true; if (Film.Visibility == Visibility.Visible) FilmEnd(); }; KeyDown += (s, e) => { if (Film.Visibility == Visibility.Visible) { if (e.Key == VirtualKey.GamepadB || e.Key == VirtualKey.Escape) { e.Handled = true; FilmEnd(); } } else FocusWeb(); };
        }

        async Task Start()
        {
            Log.Open(); var v = Package.Current.Id.Version; ver = $"{v.Major}.{v.Minor}.{v.Build}";
            try
            {
                Places.Xbox = AnalyticsInfo.VersionInfo.DeviceFamily == "Windows.Xbox"; var d = new EasClientDeviceInformation(); Log.Line($"Vitro {ver} on {AnalyticsInfo.VersionInfo.DeviceFamily} {d.SystemProductName} {d.SystemSku}, memory limit {MemoryManager.AppMemoryUsageLimit >> 20} MB, {Environment.ProcessorCount} cores");
                Environment.SetEnvironmentVariable("WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS", BrowserArgs);
                await Task.Run(() => { site = Site.Open(); Places.Open(); Job.ClearParts(); Look.Tidy(); foreach (Dictionary<string, object> x in Places.All()) Log.Line($"place {x["path"]} {x["kind"]} {x["fs"]} ok={x["ok"]} ro={x["ro"]} {(long)x["free"] >> 20}/{(long)x["total"] >> 20} MB {(x.ContainsKey("why") ? x["why"] : "")}"); });
                pads = new Pads { Changed = t => Log.Line(t) }; wifi = new Wifi(n => site.Get(n)) { Tell = Post };
                Job.Changed = j => Post(new Dictionary<string, object> { ["ev"] = "job", ["job"] = j.Tell() }); Job.Finished = () => { _ = OnUi(StayAwake); };
                // made in code after the page is up, and not reachable by the controller before its browser exists: else the Xbox gives it the focus too early
                web = new WebView2 { IsTabStop = false, UseSystemFocusVisuals = false, Opacity = 0 }; Host.Children.Add(web); await web.EnsureCoreWebView2Async(); core = web.CoreWebView2 ?? throw new Exception("The Xbox did not give the app a browser"); Log.Line("browser " + core.Environment.BrowserVersionString);
                void Try(Action a) { try { a(); } catch (Exception e) { Log.Line("setting: " + e.Message); } } var s = core.Settings; Try(() => s.AreDefaultContextMenusEnabled = false); Try(() => s.IsStatusBarEnabled = false); Try(() => s.IsZoomControlEnabled = false); Try(() => s.IsPinchZoomEnabled = false); Try(() => s.IsSwipeNavigationEnabled = false); Try(() => s.AreBrowserAcceleratorKeysEnabled = false); Try(() => s.IsGeneralAutofillEnabled = false); Try(() => s.IsPasswordAutosaveEnabled = false);
                core.AddWebResourceRequestedFilter(Site.Root + "*", CoreWebView2WebResourceContext.All); core.WebResourceRequested += OnRequest; core.WebMessageReceived += OnMessage; core.ProcessFailed += OnCrash; core.NewWindowRequested += (o, e) => { e.Handled = true; };
                core.NavigationStarting += (o, e) => { if (!e.Uri.StartsWith(Site.Root)) { Log.Line("not opened: " + e.Uri); e.Cancel = true; } }; core.PermissionRequested += (o, e) => { e.State = CoreWebView2PermissionState.Deny; }; core.NavigationCompleted += (o, e) => { Log.Line("page loaded " + (e.IsSuccess ? "ok" : e.WebErrorStatus.ToString())); if (e.IsSuccess) StartPads(); };
                var test = await TestQuery(); if (test.Contains("xbox=1")) { Places.Xbox = true; Places.Again(); } /* the last run never said goodbye (frozen, unplugged): start gently */ var hard = Marker(true); if (hard) Log.Line("the last run ended hard: gentle start"); web.IsTabStop = true; core.Navigate(Site.Root + (test.Length > 0 ? test : hard ? "?gentle=1" : "")); watch = new Timer(_ => Watch(), null, 4000, Timeout.Infinite);
                MemoryManager.AppMemoryUsageIncreased += (o, e) => { if (MemoryManager.AppMemoryUsageLevel != AppMemoryUsageLevel.Low) Log.Line($"memory {MemoryManager.AppMemoryUsageLevel}: {MemoryManager.AppMemoryUsage >> 20} of {MemoryManager.AppMemoryUsageLimit >> 20} MB"); };
            }
            catch (Exception e)
            {
                Log.Line("START FAILED " + e); Ring.IsActive = false; Status.Text = "This did not start: " + e.Message + "\n\n1. Update the Xbox (Settings, System, Updates).\n2. In Dev Home choose this app, press the View button, View details, and try the other App type (Game or App).\n3. Start the app again.\n\nThe log is in the Device Portal: File explorer, LocalState, logs.";
            }
        }
        static string MarkFile => Path.Combine(ApplicationData.Current.LocalFolder.Path, "running.txt");
        /// true: we run now, and the answer says whether the mark of an earlier run was still there. false: we go to sleep or end properly
        public static bool Marker(bool on) { try { if (!on) { File.Delete(MarkFile); return false; } var was = File.Exists(MarkFile); File.WriteAllText(MarkFile, ""); return was; } catch { return false; } }
        /// For my own tests: LocalState\test.txt holds what is put behind the address
        static async Task<string> TestQuery() { try { if (await ApplicationData.Current.LocalFolder.TryGetItemAsync("test.txt") is StorageFile f) { var t = (await FileIO.ReadTextAsync(f)).Trim(); if (t.StartsWith("?") && !t.Contains("\n")) { Log.Line("test " + t); return t; } } } catch { } return ""; }

        // Every three seconds one cheap look at the list of letters; no drive is touched. The next look only starts when this one is over.
        uint letters; bool looked; int settle; long beats; readonly System.Diagnostics.Stopwatch up = System.Diagnostics.Stopwatch.StartNew();
        void Watch()
        {
            try { var now = Native.Drives(); if (!looked) { looked = true; letters = now; settle = 5; } else if (now != letters) { Log.Line($"drives changed {letters:x} -> {now:x}"); letters = now; settle = 5; Post(new Dictionary<string, object> { ["ev"] = "drives", ["changed"] = true }); } else if (settle > 0) { settle--; if (Places.Retry()) Post(new Dictionary<string, object> { ["ev"] = "drives", ["changed"] = true }); } } catch (Exception e) { Log.Line("watch: " + e.Message); }
            try { beats++; if (up.Elapsed.TotalMinutes < 5 ? beats % 4 == 0 : beats % 20 == 0) { ThreadPool.GetMaxThreads(out var m, out _); ThreadPool.GetAvailableThreads(out var a, out _); Log.Line($"alive, memory {MemoryManager.AppMemoryUsage >> 20} MB, busy threads {m - a}, drives asked {Places.Knocks}, page: {said}"); } } catch { }
            try { watch?.Change(3000, Timeout.Infinite); } catch { }
        } string said = "";
        void StartPads()
        {
            try { pads.Fallback = null; pads.Stop(); shared?.Dispose(); shared = null; shared = core.Environment.CreateSharedBuffer(Pads.Size); pads.Start(shared.Buffer); core.PostSharedBufferToScript(shared, CoreWebView2SharedBufferAccess.ReadOnly, "{\"pads\":1}"); Log.Line("controllers: shared memory"); }
            catch (Exception e) { Log.Line("controllers by letters: " + e.Message); pads.Fallback = s => { _ = Dispatcher.RunAsync(CoreDispatcherPriority.High, () => { try { core?.PostWebMessageAsString("P" + s); } catch { } }); }; pads.Start(null); }
        }
        public void FocusWeb() { if (web == null || !web.IsTabStop || Film.Visibility == Visibility.Visible) return; if (FocusManager.GetFocusedElement() == web) { IsTabStop = true; Focus(FocusState.Programmatic); } web.Focus(FocusState.Programmatic); IsTabStop = false; }
        public async void Awake() { FocusWeb(); try { await wifi.Again(); } catch { } Places.Again(); Post(new Dictionary<string, object> { ["ev"] = "resume" }); }
        /// While something is copied or the Wi-Fi drop is on: no screen saver, and a little longer when somebody goes to the home screen
        async void StayAwake()
        {
            bool want = Job.Running > 0 || wifi.Wanted; if (want == isAwake) return; isAwake = want; try { if (want) awake.RequestActive(); else awake.RequestRelease(); } catch { }
            try { if (want && longer == null) { var x = new ExtendedExecutionSession { Reason = ExtendedExecutionReason.Unspecified, Description = "Copying files" }; x.Revoked += (s, e) => { Log.Line("time in the background is over: " + e.Reason); }; if (await x.RequestExtensionAsync() == ExtendedExecutionResult.Allowed) longer = x; else x.Dispose(); } else if (!want) { longer?.Dispose(); longer = null; } } catch (Exception e) { Log.Line("more time: " + e.Message); }
        }

        async Task OnUi(Action a) => await Dispatcher.RunAsync(CoreDispatcherPriority.Normal, () => { try { a(); } catch (Exception e) { Log.Line("ui: " + e.Message); } });
        void Post(Dictionary<string, object> o) { var t = J.Of(o); _ = Dispatcher.RunAsync(CoreDispatcherPriority.Normal, () => { try { if (pageUp) core?.PostWebMessageAsJson(t); } catch (Exception e) { Log.Line("post: " + e.Message); } }); }

        // ---- what the page asks for
        async void OnMessage(CoreWebView2 s, CoreWebView2WebMessageReceivedEventArgs e)
        {
            if (!e.Source.StartsWith(Site.Root)) return; JsonObject m; double id; string op; try { m = JsonObject.Parse(e.WebMessageAsJson); id = m.GetNamedNumber("id", 0); op = m.GetNamedString("op", ""); } catch (Exception x) { Log.Line("letter: " + x.Message); return; }
            var r = new Dictionary<string, object> { ["re"] = id }; var took = System.Diagnostics.Stopwatch.StartNew(); try { r["v"] = await Do(op, m); if (took.ElapsedMilliseconds > 1500) Log.Line($"{op} took {took.ElapsedMilliseconds} ms"); } catch (Exception x) { r["err"] = Job.Plain(x); if (!(x is Said)) Log.Line(op + ": " + x.GetType().Name + " " + x.Message); } if (id > 0) Post(r);
        }
        async Task<object> Do(string op, JsonObject m)
        {
            string S(string k) => m.ContainsKey(k) && m[k].ValueType == JsonValueType.String ? m.GetNamedString(k) : ""; bool B(string k) => m.ContainsKey(k) && m[k].ValueType == JsonValueType.Boolean && m.GetNamedBoolean(k); double N(string k) => m.ContainsKey(k) && m[k].ValueType == JsonValueType.Number ? m.GetNamedNumber(k) : 0; List<string> L(string k) => m.GetNamedArray(k).Select(x => x.GetString()).ToList(); var p = S("p"); Task<object> W(Func<object> f) => Task.Run(f);
            switch (op)
            {
                case "hello": pageUp = true; Cover.Visibility = Visibility.Collapsed; Ring.IsActive = false; web.Opacity = 1; FocusWeb(); var d = new EasClientDeviceInformation(); return new Dictionary<string, object> { ["app"] = "Vitro", ["ver"] = ver + ", page " + site.Version, ["console"] = Places.Xbox, ["model"] = d.SystemProductName, ["down"] = Places.Down };
                case "drives": { var ag = B("again"); var all = B("sys"); return await W(() => { if (ag) Places.Again(); return Places.All(all); }); }
                case "list": return await W(() => Look.List(p)); case "stat": return await W(() => Look.Stat(p)); case "about": return await Task.Run(() => Look.About(p));
                case "sizes": if (B("stop")) { Look.StopSizes(); return true; } return await W(() => Look.Sizes(p));
                case "search": { var q = S("q"); var id = N("id_"); await Task.Run(() => Look.Search(p, q, id, Post)); return true; }
                case "mkdir": { var n = S("n"); return await W(() => { var bad = Store.BadName(n); if (bad != null) throw new Said(bad); var t = Store.Join(Store.Real(p), n); if (Store.For(t).Info(t) != null) throw new Said(Native.Why(183)); Store.For(t).MkDir(t); return true; }); }
                case "rename": { var n = S("n"); return await W(() => { var bad = Store.BadName(n); if (bad != null) throw new Said(bad); var a = Store.Real(p); if (a.TrimEnd('\\').Length <= 2 || Store.InTrash(p)) throw new Said("This cannot be renamed."); var t = Store.Join(Store.Parent(a), n); if (!Store.Same(a, t) && Store.For(t).Info(t) != null) throw new Said(Native.Why(183)); Store.For(a).Move(a, t); return true; }); }
                case "copy": { var f = L("from"); var to = S("to"); var mv = B("move"); var same = S("same"); var r = await W(() => Job.Copy(f, to, mv, same)); StayAwake(); return r; }
                case "remove": { var f = L("from"); var ever = B("forever"); return await W(() => Job.Remove(f, ever)); } case "trash": return await W(() => Store.TrashInfo()); case "restore": { var f = L("from"); return await W(() => { foreach (var x in f) Store.Restore(x); return true; }); } case "empty": return await W(() => Job.Empty());
                case "zip": { var f = L("from"); var to = S("to"); var r = await W(() => Job.Zip(f, to)); StayAwake(); return r; } case "unzip": { var to = S("to"); var r = await W(() => Job.Unzip(p, to)); StayAwake(); return r; }
                case "password": { var w = S("pw"); return await W(() => { Arch.Unlock(p, w); return true; }); }
                case "slowtest": if (await TestQuery() == "") throw new Said("?"); { var f = await StorageFolder.GetFolderFromPathAsync(p); lock (Store.Picks) Store.Picks["@9"] = new Pick("@9", "", f); return true; }
                case "hash": { var c = new CancellationTokenSource(); Interlocked.Exchange(ref hash, c)?.Cancel(); return await W(() => Job.Hash(p, c.Token)); }
                case "jobs": return Job.List(); case "pause": Job.Get((int)N("job"))?.Pause(B("on")); return true; case "stop": Job.Get((int)N("job"))?.Stop(); return true;
                case "fetch": { var u = S("url"); var to = S("to"); var r = await W(() => Job.Fetch(u, to)); StayAwake(); return r; }
                case "wifi": if (B("on")) { var r = await wifi.On(); StayAwake(); return r; } wifi.Off(); StayAwake(); return new Dictionary<string, object> { ["on"] = false }; case "share": return await Task.Run(() => wifi.Share(p));
                case "save": { var b = Convert.FromBase64String(S("data")); return await W(() => { var t = Store.Real(p); Job.Whole(t, 0, 0, 0, o => o.Write(b, 0, b.Length), true); return true; }); }
                case "pick": { var k = new Windows.Storage.Pickers.FolderPicker { SuggestedStartLocation = Windows.Storage.Pickers.PickerLocationId.ComputerFolder }; k.FileTypeFilter.Add("*"); StorageFolder f; try { f = await k.PickSingleFolderAsync(); } finally { FocusWeb(); } if (f == null) return false; return await W(() => { var x = Places.Add(f); Log.Line("chosen folder " + f.Name + " " + (f.Path.Length > 0 ? f.Path : "without a path")); return new Dictionary<string, object> { ["path"] = x.Key + "\\", ["name"] = x.Title }; }); } case "unpick": await Task.Run(() => Places.Remove(p)); return true;
                case "play": Play(p); return true; case "rumble": pads.Rumble((int)N("i"), N("low"), N("high"), N("lt"), N("rt"), N("ms")); return true;
                case "update": if (B("go")) { await site.Take(); Log.Line("new page"); Log.Flush(); await CoreApplication.RequestRestartAsync(""); return true; } return await site.Look();
                case "log": Log.Line("page: " + S("text")); return true; case "beat": said = S("text"); return true; case "logfile": Log.Flush(); return Log.Current; default: throw new Said("The page asked for something this version does not know (" + op + "). Load the newest Vitro.");
            }
        }

        // ---- the page's files, and the files on the drives for looking at them
        async void OnRequest(CoreWebView2 s, CoreWebView2WebResourceRequestedEventArgs e)
        {
            var d = e.GetDeferral(); try
            {
                var u = new Uri(e.Request.Uri); var path = u.AbsolutePath; if (path.StartsWith("/__f/") || path.StartsWith("/__t/"))
                {
                    var q = new Windows.Foundation.WwwFormUrlDecoder(u.Query); var p = Uri.UnescapeDataString(System.Text.RegularExpressions.Regex.Match(u.Query, @"[?&]p=([^&]*)").Groups[1].Value);
                    if (path.StartsWith("/__t/")) { var size = int.Parse(q.GetFirstValueByName("s")); long.TryParse(q.GetFirstValueByName("m"), out var m); var (b, type) = await Task.Run(() => Look.Small(p, size, m)); e.Response = await Answer(b, 200, "OK", type, "Cache-Control: private, max-age=86400"); return; }
                    var range = ""; try { if (e.Request.Headers.Contains("Range")) range = e.Request.Headers.GetHeader("Range"); } catch { }
                    if (Arch.Is(p)) { var b = await Task.Run(() => Arch.Bytes(p)); if (!Serve.Range(range, b.Length, out var a1, out var b1)) { e.Response = await Answer(null, 416, "Range Not Satisfiable", "text/plain", "Content-Range: bytes */" + b.Length); return; } var cut = new byte[Math.Max(0, b1 - a1 + 1)]; System.Buffer.BlockCopy(b, (int)a1, cut, 0, cut.Length); e.Response = await Answer(cut, range.Length > 0 ? 206 : 200, "OK", Kind(p), range.Length > 0 ? $"Content-Range: bytes {a1}-{b1}/{b.Length}" : "Cache-Control: no-store"); return; }
                    var (got, from, to, all, bad) = await Task.Run(() => { var f = Store.Real(p); using (var i = Store.For(f).Read(f)) { long n = i.Length; if (!Serve.Range(range, n, out long x, out long y)) return (null, 0L, 0L, n, true); if (range.Length > 0) y = Math.Min(y, x + Chunk - 1); else if (n > 400L << 20) throw new Said("This is too big to be shown in one piece."); var b = new byte[y - x + 1]; if (x > 0) i.Position = x; int o = 0, g; while (o < b.Length && (g = i.Read(b, o, b.Length - o)) > 0) o += g; if (o < b.Length) Array.Resize(ref b, o); return (b, x, x + o - 1, n, false); } });
                    e.Response = bad ? await Answer(null, 416, "Range Not Satisfiable", "text/plain", "Content-Range: bytes */" + all) : range.Length > 0 ? await Answer(got, 206, "Partial Content", Kind(p), $"Accept-Ranges: bytes\r\nContent-Range: bytes {from}-{to}/{all}") : await Answer(got, 200, "OK", Kind(p), "Accept-Ranges: bytes\r\nCache-Control: no-store"); return;
                }
                var name = path.Length < 2 ? "index.html" : path.Substring(1); var file = site.Get(name); e.Response = file == null ? await Answer(null, 404, "Not Found", "text/plain", "Cache-Control: no-store") : await Answer(file, 200, "OK", Serve.Type(name), "Cache-Control: no-cache" + (name == "index.html" ? "\r\nContent-Security-Policy: default-src 'self' blob: data:; style-src 'self' 'unsafe-inline'; connect-src 'self' blob:; object-src 'none'; base-uri 'none'; form-action 'none'" : ""));
            }
            catch (Exception x) { try { e.Response = await Answer(System.Text.Encoding.UTF8.GetBytes(Job.Plain(x)), 500, "Error", "text/plain; charset=utf-8", "Cache-Control: no-store"); } catch { } if (!(x is Said)) Log.Line("request: " + x.GetType().Name + " " + x.Message); }
            finally { d.Complete(); }
        }
        // a web page or a drawing with a program inside must not run as part of Vitro
        static string Kind(string p) { var t = Serve.Type(p); return t.StartsWith("text/") ? "text/plain" : t; }
        async Task<CoreWebView2WebResourceResponse> Answer(byte[] b, int code, string word, string type, string more) { var r = b != null && b.Length > 0 ? await Copy(b) : new InMemoryRandomAccessStream(); return core.Environment.CreateWebResourceResponse(r, code, word, "Content-Type: " + type + "\r\nContent-Length: " + (b?.Length ?? 0) + "\r\nX-Content-Type-Options: nosniff\r\n" + more); }
        static async Task<InMemoryRandomAccessStream> Copy(byte[] b) { var r = new InMemoryRandomAccessStream(); await r.WriteAsync(b.AsBuffer()); r.Seek(0); return r; }

        async void OnCrash(CoreWebView2 s, CoreWebView2ProcessFailedEventArgs e)
        {
            Log.Line($"BROWSER PART DIED {e.ProcessFailedKind} {e.Reason} {e.ExitCode}, memory {MemoryManager.AppMemoryUsage >> 20} of {MemoryManager.AppMemoryUsageLimit >> 20} MB"); Log.Flush();
            if (e.ProcessFailedKind == CoreWebView2ProcessFailedKind.RenderProcessExited) { pageUp = false; pads.Stop(); if (++crashes > 3) { Cover.Visibility = Visibility.Visible; web.Opacity = 0; Status.Text = "The page ended several times. Please start Vitro again."; return; } await Task.Delay(400); core.Navigate(Site.Root); }
            else if (e.ProcessFailedKind == CoreWebView2ProcessFailedKind.BrowserProcessExited) await CoreApplication.RequestRestartAsync("");
        }

        // ---- the Xbox's own player, for films that the browser does not know
        MediaPlayerElement film; Stream filmFile;
        void Play(string p)
        {
            FilmEnd(); p = Store.Real(p); filmFile = Store.For(p).Read(p); film = new MediaPlayerElement { AreTransportControlsEnabled = true, AutoPlay = true, Source = MediaSource.CreateFromStream(filmFile.AsRandomAccessStream(), Serve.Type(p)) }; film.TransportControls.IsZoomButtonVisible = film.TransportControls.IsFullWindowButtonVisible = false; Film.Children.Add(film); Film.Visibility = Visibility.Visible;
            film.MediaPlayer.MediaFailed += (s, e) => { Log.Line("film: " + e.Error + " " + e.ErrorMessage); _ = OnUi(() => { FilmEnd(); Post(new Dictionary<string, object> { ["ev"] = "say", ["bad"] = true, ["text"] = "The Xbox’s own player cannot play this film either" }); }); }; film.MediaPlayer.MediaEnded += (s, e) => { _ = OnUi(FilmEnd); }; film.Focus(FocusState.Programmatic);
        }
        void FilmEnd() { if (film == null) return; var f = film; film = null; Film.Visibility = Visibility.Collapsed; Film.Children.Clear(); try { var q = f.MediaPlayer; f.SetMediaPlayer(null); q.Pause(); (q.Source as MediaSource)?.Dispose(); q.Dispose(); } catch { } filmFile?.Dispose(); filmFile = null; FocusWeb(); Post(new Dictionary<string, object> { ["ev"] = "closed" }); }
    }
}
