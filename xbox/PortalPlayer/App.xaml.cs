using System;
using Windows.ApplicationModel;
using Windows.ApplicationModel.Activation;
using Windows.ApplicationModel.Core;
using Windows.UI.ViewManagement;
using Windows.UI.Xaml;

namespace PortalPlayer
{
    /// The shell around the web page. Everything of the game itself is the page's work.
    public sealed partial class App : Application
    {
        public App()
        {
            // the controller belongs to the game: no mouse arrow that follows the stick
            RequiresPointerMode = ApplicationRequiresPointerMode.WhenRequested;
            // one page point = one picture point of the 1080p picture (else the Xbox doubles everything)
            try { ApplicationViewScaling.TrySetDisableLayoutScaling(true); } catch (Exception e) { Log.Line("scaling: " + e.Message); }
            InitializeComponent();
            UnhandledException += (s, e) => { Log.Line("UNHANDLED " + e.Exception); Log.Flush(); e.Handled = true; };
            Suspending += OnSuspending;
            Resuming += (s, e) => { Log.Line("back from sleep"); Page?.Say("resume"); };
            CoreApplication.EnablePrelaunch(false);
        }

        static MainPage Page => Window.Current?.Content as MainPage;

        protected override void OnLaunched(LaunchActivatedEventArgs e) => Show();
        protected override void OnActivated(IActivatedEventArgs e) => Show();
        protected override void OnFileActivated(FileActivatedEventArgs e) => Show();

        void Show()
        {
            if (Page == null)
            {
                Window.Current.Content = new MainPage();
                Window.Current.Activated += (s, a) => Page?.Say(a.WindowActivationState == Windows.UI.Core.CoreWindowActivationState.Deactivated ? "away" : "here");
            }
            // the whole screen: the Xbox has its own setting for televisions that cut off the edges
            try { ApplicationView.GetForCurrentView().SetDesiredBoundsMode(ApplicationViewBoundsMode.UseCoreWindow); } catch (Exception x) { Log.Line("bounds: " + x.Message); }
            Window.Current.Activate();
        }

        async void OnSuspending(object sender, SuspendingEventArgs e)
        {
            var d = e.SuspendingOperation.GetDeferral();
            try { Log.Line("going to sleep"); if (Page != null) await Page.AskAndWait("suspend", 4000); }
            catch (Exception x) { Log.Line("sleep: " + x.Message); }
            Log.Flush();
            d.Complete();
        }
    }
}
