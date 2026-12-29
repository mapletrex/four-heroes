using System;
using Windows.ApplicationModel;
using Windows.ApplicationModel.Activation;
using Windows.ApplicationModel.Core;
using Windows.UI.ViewManagement;
using Windows.UI.Xaml;

namespace Vitro
{
    public sealed partial class App : Application
    {
        public App()
        {
            RequiresPointerMode = ApplicationRequiresPointerMode.WhenRequested; // no mouse arrow that follows the stick
            try { ApplicationViewScaling.TrySetDisableLayoutScaling(true); } catch (Exception e) { Log.Line("scaling: " + e.Message); } // one page point = one picture point
            InitializeComponent();
            UnhandledException += (s, e) => { Log.Line("UNHANDLED " + e.Exception); Log.Flush(); e.Handled = true; };
            System.Threading.Tasks.TaskScheduler.UnobservedTaskException += (s, e) => { Log.Line("unseen: " + e.Exception.GetBaseException().Message); e.SetObserved(); };
            Suspending += (s, e) => { Log.Line("going to sleep"); Log.Flush(); MainPage.Marker(false); }; Resuming += (s, e) => { Log.Line("back from sleep"); MainPage.Marker(true); Page?.Awake(); };
            CoreApplication.EnablePrelaunch(false);
        }
        static MainPage Page => Window.Current?.Content as MainPage;
        protected override void OnLaunched(LaunchActivatedEventArgs e) => Show(); protected override void OnActivated(IActivatedEventArgs e) => Show(); protected override void OnFileActivated(FileActivatedEventArgs e) => Show();
        void Show()
        {
            if (Page == null) { Window.Current.Content = new MainPage(); Window.Current.Activated += (s, a) => { if (a.WindowActivationState != Windows.UI.Core.CoreWindowActivationState.Deactivated) Page?.FocusWeb(); }; }
            try { ApplicationView.GetForCurrentView().SetDesiredBoundsMode(ApplicationViewBoundsMode.UseCoreWindow); } catch (Exception x) { Log.Line("bounds: " + x.Message); }
            Window.Current.Activate();
        }
    }
}
