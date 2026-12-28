using System;
using System.Collections.Generic;
using System.Linq;
using System.Runtime.InteropServices.WindowsRuntime;
using System.Threading.Tasks;
using Microsoft.UI.Xaml.Controls;
using Microsoft.Web.WebView2.Core;
using Windows.ApplicationModel;
using Windows.ApplicationModel.Core;
using Windows.Data.Json;
using Windows.Graphics.Display.Core;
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

namespace PortalPlayer
{
    public sealed partial class MainPage : Page
    {
        // Only what the game needs from the browser: sound without a first click, and no slowing down while the Xbox menu lies on top
        const string BrowserArgs = "--autoplay-policy=no-user-gesture-required --disable-background-timer-throttling --disable-renderer-backgrounding --disable-backgrounding-occluded-windows --ignore-gpu-blocklist";
        const string Special = Site.Root + "__xb/";
        readonly DisplayRequest awake = new DisplayRequest();
        readonly Dictionary<string, TaskCompletionSource<bool>> waiting = new Dictionary<string, TaskCompletionSource<bool>>();
        readonly DispatcherTimer beat = new DispatcherTimer { Interval = TimeSpan.FromSeconds(2) };
        WebView2 web; CoreWebView2 core; CoreWebView2SharedBuffer shared; Site site; Files files; Pads pads; int crashes, question; bool pageUp; long reads, readBytes; double readMs, readWorst;

        public MainPage()
        {
            InitializeComponent();
            Loaded += async (s, e) => await Start();
            SystemNavigationManager.GetForCurrentView().BackRequested += (s, e) => { e.Handled = true; }; // B is the game's
            KeyDown += (s, e) => FocusWeb();
        }

        async Task Start()
        {
            Log.Open();
            var v = Package.Current.Id.Version;
            try
            {
                Log.Line($"Portal Player for Xbox {v.Major}.{v.Minor}.{v.Build}.{v.Revision}");
                Log.Line("machine " + Machine().Stringify());
                await Sixty();
                Environment.SetEnvironmentVariable("WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS", BrowserArgs);
                site = await Site.OpenAsync(); files = new Files(); _ = Windows.Storage.ApplicationData.Current.LocalFolder.CreateFolderAsync("games", Windows.Storage.CreationCollisionOption.OpenIfExists); /* so that it is there to put the game file into, see the install page */ pads = new Pads { Changed = t => { Log.Line(t); _ = OnUi(() => Say("pads", t)); } };
                Log.Line("page " + site.Version + " from the " + site.From);
                Status.Text = "Starting the browser";
                // made in code after the page is up, and not reachable by the controller before its browser exists: else the Xbox gives it the focus too early and it never hears the controller
                web = new WebView2 { IsTabStop = false, UseSystemFocusVisuals = false, Opacity = 0 };
                Host.Children.Add(web);
                await web.EnsureCoreWebView2Async();
                core = web.CoreWebView2 ?? throw new Exception("The Xbox did not give the app a browser");
                Log.Line("browser " + core.Environment.BrowserVersionString);
                Settings(core.Settings);
                core.Settings.UserAgent += $" PortalPlayerXbox/{v.Major}.{v.Minor}.{v.Build}.{v.Revision}";
                try { core.AddWebResourceRequestedFilter(Site.Root + "*", CoreWebView2WebResourceContext.All, CoreWebView2WebResourceRequestSourceKinds.All); }
                catch (Exception e) { Log.Line("filter for workers: " + e.Message); core.AddWebResourceRequestedFilter(Site.Root + "*", CoreWebView2WebResourceContext.All); }
                core.WebResourceRequested += OnRequest;
                core.WebMessageReceived += OnMessage;
                core.ProcessFailed += OnCrash;
                core.NewWindowRequested += (s, e) => { e.Handled = true; };
                core.NavigationStarting += (s, e) => { if (!e.Uri.StartsWith(Site.Root)) { Log.Line("not opened: " + e.Uri); e.Cancel = true; } };
                core.PermissionRequested += (s, e) => { e.State = e.Uri.StartsWith("https://mapletrex.github.io/") && e.PermissionKind != CoreWebView2PermissionKind.Camera && e.PermissionKind != CoreWebView2PermissionKind.Geolocation && e.PermissionKind != CoreWebView2PermissionKind.Microphone ? CoreWebView2PermissionState.Allow : CoreWebView2PermissionState.Deny; Log.Line("permission " + e.PermissionKind + " " + e.State); };
                core.NavigationCompleted += async (s, e) => { Log.Line("page loaded " + (e.IsSuccess ? "ok" : e.WebErrorStatus.ToString())); if (e.IsSuccess) await StartPads(); };
                await core.AddScriptToExecuteOnDocumentCreatedAsync("if(top===self&&location.href.startsWith('" + Site.Root + "'))window.XBOXAPP=" + Machine().Stringify() + ";");
                web.IsTabStop = true;
                var q = await TestQuery();
                core.Navigate(Site.Root + q);
                beat.Tick += (s, e) => Beat(); beat.Start();
                try { awake.RequestActive(); } catch (Exception e) { Log.Line("awake: " + e.Message); }
                MemoryManager.AppMemoryUsageLimitChanging += (s, e) => Log.Line($"memory limit {e.OldLimit >> 20} -> {e.NewLimit >> 20} MB");
                MemoryManager.AppMemoryUsageIncreased += (s, e) => { var l = MemoryManager.AppMemoryUsageLevel; if (l != AppMemoryUsageLevel.Low) { Log.Line($"memory {l}: {MemoryManager.AppMemoryUsage >> 20} of {MemoryManager.AppMemoryUsageLimit >> 20} MB"); _ = OnUi(() => Say("memory", l.ToString())); } };
                _ = Update();
            }
            catch (Exception e)
            {
                Log.Line("START FAILED " + e);
                Ring.IsActive = false;
                Status.Text = "This did not start: " + e.Message + "\n\n1. Update the Xbox (Settings, System, Updates).\n2. In Dev Home choose this app, press the View button, View details, and try the other App type (Game or App).\n3. Start the app again.\n\nThe log is in the Device Portal: File explorer, LocalState, logs.";
            }
        }

        static void Settings(CoreWebView2Settings s)
        {
            void Try(Action a) { try { a(); } catch (Exception e) { Log.Line("setting: " + e.Message); } }
            Try(() => s.AreDefaultContextMenusEnabled = false); Try(() => s.IsStatusBarEnabled = false); Try(() => s.IsZoomControlEnabled = false);
            Try(() => s.IsPinchZoomEnabled = false); Try(() => s.IsSwipeNavigationEnabled = false); Try(() => s.AreBrowserAcceleratorKeysEnabled = false);
            Try(() => s.IsGeneralAutofillEnabled = false); Try(() => s.IsPasswordAutosaveEnabled = false);
        }

        // ---- what machine is this
        static JsonObject Machine()
        {
            var o = new JsonObject(); void S(string k, Func<string> f) { try { o[k] = JsonValue.CreateStringValue(f() ?? ""); } catch (Exception e) { o[k] = JsonValue.CreateStringValue("? " + e.Message); } } void N(string k, Func<double> f) { try { o[k] = JsonValue.CreateNumberValue(f()); } catch { o[k] = JsonValue.CreateNumberValue(0); } }
            var v = Package.Current.Id.Version;
            S("app", () => $"{v.Major}.{v.Minor}.{v.Build}.{v.Revision}");
            S("family", () => AnalyticsInfo.VersionInfo.DeviceFamily);
            S("os", () => { var n = ulong.Parse(AnalyticsInfo.VersionInfo.DeviceFamilyVersion); return $"{n >> 48}.{n >> 32 & 65535}.{n >> 16 & 65535}.{n & 65535}"; });
            var d = new EasClientDeviceInformation();
            S("form", () => Windows.System.Profile.AnalyticsInfo.DeviceForm); S("model", () => d.SystemProductName); S("sku", () => d.SystemSku); S("maker", () => d.SystemManufacturer);
            N("cores", () => Environment.ProcessorCount);
            N("limitMB", () => MemoryManager.AppMemoryUsageLimit >> 20); N("usedMB", () => MemoryManager.AppMemoryUsage >> 20);
            S("screen", () => { var h = HdmiDisplayInformation.GetForCurrentView()?.GetCurrentDisplayMode(); return h == null ? "" : $"{h.ResolutionWidthInRawPixels}x{h.ResolutionHeightInRawPixels} {h.RefreshRate:F2} Hz"; });
            S("browserArgs", () => BrowserArgs);
            return o;
        }

        /// The game makes 60 pictures a second: a television signal of 50 or fewer would swallow some
        static async Task Sixty()
        {
            try
            {
                var h = HdmiDisplayInformation.GetForCurrentView(); if (h == null) return;
                var now = h.GetCurrentDisplayMode(); if (now.RefreshRate > 59) return;
                var best = h.GetSupportedDisplayModes().Where(m => m.RefreshRate > 59 && m.RefreshRate < 61 && !m.StereoEnabled && !m.IsSmpte2084Supported).OrderBy(m => Math.Abs((int)m.ResolutionWidthInRawPixels - (int)now.ResolutionWidthInRawPixels)).FirstOrDefault();
                if (best != null) Log.Line($"screen {now.RefreshRate:F1} -> {best.RefreshRate:F1} Hz " + await h.RequestSetCurrentDisplayModeAsync(best));
            }
            catch (Exception e) { Log.Line("screen: " + e.Message); }
        }

        /// For my own tests: LocalState\test.txt holds what is put behind the address
        static async Task<string> TestQuery()
        {
            try { var f = await ApplicationData.Current.LocalFolder.TryGetItemAsync("test.txt") as StorageFile; if (f != null) { var t = (await FileIO.ReadTextAsync(f)).Trim(); if (t.StartsWith("?") && !t.Contains("\n")) { Log.Line("test " + t); return t; } } } catch { }
            return "";
        }

        async Task StartPads()
        {
            try
            {
                pads.Fallback = null;
                pads.Stop(); shared?.Dispose(); shared = null;
                shared = core.Environment.CreateSharedBuffer(Pads.Size);
                pads.Start(shared.Buffer);
                core.PostSharedBufferToScript(shared, CoreWebView2SharedBufferAccess.ReadOnly, "{\"pads\":1}");
                Log.Line("controllers: shared memory");
            }
            catch (Exception e)
            {
                Log.Line("controllers by letters: " + e.Message);
                pads.Fallback = s => { _ = Dispatcher.RunAsync(CoreDispatcherPriority.High, () => { try { core?.PostWebMessageAsString("P" + s); } catch { } }); };
                pads.Start(null);
            }
            await Task.CompletedTask;
        }

        // ---- the controller only reaches the page while the browser has the focus
        void FocusWeb()
        {
            if (web == null || !web.IsTabStop) return;
            if (FocusManager.GetFocusedElement() == web) { IsTabStop = true; Focus(FocusState.Programmatic); }
            web.Focus(FocusState.Programmatic); IsTabStop = false;
        }

        // ---- letters to the page
        async Task OnUi(Action a) => await Dispatcher.RunAsync(CoreDispatcherPriority.Normal, () => { try { a(); } catch (Exception e) { Log.Line("ui: " + e.Message); } });
        void Post(JsonObject o) { try { if (pageUp) core?.PostWebMessageAsJson(o.Stringify()); } catch (Exception e) { Log.Line("post: " + e.Message); } }
        public void Say(string ev, string text = "") { var o = new JsonObject(); o["ev"] = JsonValue.CreateStringValue(ev); o["text"] = JsonValue.CreateStringValue(text); if (ev == "resume" || ev == "here") FocusWeb(); Post(o); }
        public async Task AskAndWait(string ev, int ms)
        {
            if (!pageUp) return;
            var id = "q" + ++question; var t = waiting[id] = new TaskCompletionSource<bool>();
            var o = new JsonObject(); o["ev"] = JsonValue.CreateStringValue(ev); o["ask"] = JsonValue.CreateStringValue(id); Post(o);
            await Task.WhenAny(t.Task, Task.Delay(ms)); waiting.Remove(id);
        }

        void Beat()
        {
            var o = new JsonObject(); o["ev"] = JsonValue.CreateStringValue("beat");
            o["usedMB"] = JsonValue.CreateNumberValue(MemoryManager.AppMemoryUsage >> 20); o["limitMB"] = JsonValue.CreateNumberValue(MemoryManager.AppMemoryUsageLimit >> 20); o["level"] = JsonValue.CreateStringValue(MemoryManager.AppMemoryUsageLevel.ToString());
            o["reads"] = JsonValue.CreateNumberValue(reads); o["readMB"] = JsonValue.CreateNumberValue(readBytes >> 20); o["readMs"] = JsonValue.CreateNumberValue(Math.Round(readMs)); o["readWorst"] = JsonValue.CreateNumberValue(Math.Round(readWorst)); readWorst = 0;
            Post(o);
        }

        // ---- letters from the page
        async void OnMessage(CoreWebView2 s, CoreWebView2WebMessageReceivedEventArgs e)
        {
            if (!e.Source.StartsWith(Site.Root)) return;
            JsonObject m, r = new JsonObject(); double n = 0;
            try
            {
                m = JsonObject.Parse(e.WebMessageAsJson); n = m.GetNamedNumber("n", 0); var op = m.GetNamedString("op", ""); string id = m.GetNamedString("id", "");
                switch (op)
                {
                    case "hello": pageUp = true; Cover.Visibility = Visibility.Collapsed; Ring.IsActive = false; web.Opacity = 1; FocusWeb(); r["r"] = Machine(); break;
                    case "find": r["r"] = await files.Find(m.GetNamedBoolean("saves", false)); break;
                    case "pick": { var f = await files.Pick(m.GetNamedBoolean("saves", false)); r["r"] = f ?? (IJsonValue)JsonValue.CreateNullValue(); FocusWeb(); break; }
                    case "last": { var f = await files.Last(); r["r"] = f ?? (IJsonValue)JsonValue.CreateNullValue(); break; }
                    case "remember": await files.Remember(id); break;
                    case "copy": { double at = -1; r["r"] = await files.Copy(id, p => { if (p - at > .003) { at = p; _ = OnUi(() => Say("copy", p.ToString("F3", System.Globalization.CultureInfo.InvariantCulture))); } }); break; }
                    case "write":
                        {
                            var d = m.GetNamedString("data", ""); var b = d.Length > 0 ? Convert.FromBase64String(d).AsBuffer() : null;
                            var where = await files.Write(m.GetNamedString("name"), b, m.GetNamedBoolean("first", false), m.GetNamedBoolean("done", false), m.GetNamedString("folder", "saves"));
                            r["r"] = where == null ? (IJsonValue)JsonValue.CreateNullValue() : JsonValue.CreateStringValue(where); break;
                        }
                    case "rumble": pads.Rumble((int)m.GetNamedNumber("i", 0), m.GetNamedNumber("low", 0), m.GetNamedNumber("high", 0), m.GetNamedNumber("lt", 0), m.GetNamedNumber("rt", 0), m.GetNamedNumber("ms", 0)); return;
                    case "log": Log.Line("page: " + m.GetNamedString("text", "")); return;
                    case "shellLog": r["r"] = JsonValue.CreateStringValue(Log.All()); break;
                    case "done": if (waiting.TryGetValue(id, out var t)) t.TrySetResult(true); return;
                    case "restart": Log.Line("restart asked for by the page"); await CoreApplication.RequestRestartAsync(""); return;
                    default: throw new Exception("unknown: " + op);
                }
            }
            catch (Exception x) { Log.Line("letter: " + x.Message); r["err"] = JsonValue.CreateStringValue(x.Message); }
            if (n > 0) { r["n"] = JsonValue.CreateNumberValue(n); Post(r); }
        }

        // ---- the page's files and the game file
        async void OnRequest(CoreWebView2 s, CoreWebView2WebResourceRequestedEventArgs e)
        {
            var d = e.GetDeferral();
            try
            {
                var uri = new Uri(e.Request.Uri); var all = uri.GetLeftPart(UriPartial.Path);
                if (all.StartsWith(Special))
                {
                    var q = new Windows.Foundation.WwwFormUrlDecoder(uri.Query); var id = all.Substring(Special.Length);
                    var o = ulong.Parse(q.GetFirstValueByName("o")); var n = uint.Parse(q.GetFirstValueByName("n")); if (n > 64u << 20) throw new Exception("too much at once");
                    var t = System.Diagnostics.Stopwatch.StartNew(); var b = await files.Read(id, o, n); var ms = t.Elapsed.TotalMilliseconds; reads++; readBytes += b.Length; readMs += ms; readWorst = Math.Max(readWorst, ms);
                    e.Response = await Answer(b, 200, "OK", "application/octet-stream", "no-store"); return;
                }
                var name = all.Substring(Site.Root.Length); if (name.Length == 0) name = "index.html";
                var f = site.Get(name);
                e.Response = f == null ? await Answer(null, 404, "Not Found", "text/plain", "no-store") : await Answer(f.AsBuffer(), 200, "OK", Site.Type(name), "no-cache");
                if (f == null) Log.Line("not there: " + name);
            }
            catch (Exception x) { Log.Line("request " + e.Request.Uri + ": " + x.Message); try { e.Response = await Answer(null, 500, "Error", "text/plain", "no-store"); } catch { } }
            finally { d.Complete(); }
        }

        async Task<CoreWebView2WebResourceResponse> Answer(IBuffer b, int code, string word, string type, string keep)
        {
            var r = new InMemoryRandomAccessStream(); if (b != null && b.Length > 0) { await r.WriteAsync(b); r.Seek(0); }
            // the two headers in the middle let the page use several threads on one memory
            return core.Environment.CreateWebResourceResponse(r, code, word, "Content-Type: " + type + "\r\nContent-Length: " + (b?.Length ?? 0) + "\r\nCross-Origin-Opener-Policy: same-origin\r\nCross-Origin-Embedder-Policy: require-corp\r\nCross-Origin-Resource-Policy: same-origin\r\nCache-Control: " + keep);
        }

        // ---- when a part of the browser dies
        async void OnCrash(CoreWebView2 s, CoreWebView2ProcessFailedEventArgs e)
        {
            var why = ""; try { why = $"{e.ProcessFailedKind} {e.Reason} {e.ExitCode} {e.ProcessDescription}"; } catch { }
            Log.Line($"BROWSER PART DIED {why}, memory {MemoryManager.AppMemoryUsage >> 20} of {MemoryManager.AppMemoryUsageLimit >> 20} MB"); Log.Flush();
            if (e.ProcessFailedKind == CoreWebView2ProcessFailedKind.RenderProcessExited || e.ProcessFailedKind == CoreWebView2ProcessFailedKind.RenderProcessUnresponsive && false)
            {
                pageUp = false; pads.Stop();
                if (++crashes > 3) { Cover.Visibility = Visibility.Visible; web.Opacity = 0; Status.Text = "The page ended several times. Please start the app again. Your last automatic save is kept."; return; }
                await Task.Delay(500); core.Navigate(Site.Root + "?again=" + crashes);
            }
            else if (e.ProcessFailedKind == CoreWebView2ProcessFailedKind.BrowserProcessExited) await CoreApplication.RequestRestartAsync("");
            else Say("part", why);
        }

        async Task Update()
        {
            try { await Task.Delay(20000); var v = await site.UpdateAsync(); if (v != null) { Log.Line("newer page " + v + " is ready for the next start"); Say("update", v); } }
            catch (Exception e) { Log.Line("looking for a newer page: " + e.Message); }
        }
    }
}
