using System;
using System.IO;
using System.Text;
using Windows.Storage;

namespace Vitro
{
    /// Everything the shell does, in LocalState\logs (the Device Portal's File explorer shows it). The last six starts are kept.
    static class Log
    {
        static readonly object Lock = new object();
        static readonly StringBuilder Wait = new StringBuilder();
        static readonly DateTime T0 = DateTime.UtcNow;
        static string file;
        public static string Current => file; public static string Dir => Path.Combine(ApplicationData.Current.LocalFolder.Path, "logs");

        public static void Open()
        {
            try
            {
                Directory.CreateDirectory(Dir);
                var old = Directory.GetFiles(Dir, "shell-*.txt");
                Array.Sort(old);
                for (int i = 0; i < old.Length - 5; i++) File.Delete(old[i]);
                file = Path.Combine(Dir, "shell-" + DateTime.Now.ToString("yyyyMMdd-HHmmss") + ".txt");
            }
            catch { }
        }

        public static void Line(string s)
        {
            lock (Lock) Wait.Append((DateTime.UtcNow - T0).TotalSeconds.ToString("F2")).Append("  ").Append(s).Append("\r\n");
            if (file != null) Flush();
        }

        public static void Flush()
        {
            lock (Lock)
            {
                if (file == null || Wait.Length == 0) return;
                try { File.AppendAllText(file, Wait.ToString()); Wait.Clear(); } catch { }
            }
        }

        public static string All()
        {
            Flush();
            try { lock (Lock) { var s = File.ReadAllText(file); return s.Length > 200000 ? s.Substring(s.Length - 200000) : s; } } catch (Exception e) { return e.Message; }
        }
    }
}
